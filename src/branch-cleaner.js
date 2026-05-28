import {
  mapWithConcurrency,
  subtractDays,
  isBeforeDate,
  matchesAnyRegex
} from "./utils.js";

export const DEFAULT_PROTECTED_BRANCHES = [
  "master",
  "develop",
  "main"
];

export const DEFAULT_PROTECTED_PREFIXES = [
  "release/",
  "dependabot/"
];

export async function executeBranchCleanup({
  github,
  owner,
  repo,
  mode,
  targetBranch,
  days,
  dryRun,
  additionalProtectedBranches,
  protectedPrefixes,
  whitelistRegexes,
  blacklistRegexes,
  concurrency,
  logger,
  shouldConfirmDeletion
}) {
  const thresholdDate = subtractDays(new Date(), days);

  const protectedBranchSet = new Set([
    ...DEFAULT_PROTECTED_BRANCHES,
    ...additionalProtectedBranches
  ]);

  const allProtectedPrefixes = [
    ...DEFAULT_PROTECTED_PREFIXES,
    ...protectedPrefixes
  ];

  logger.info("Configuração carregada", {
    owner,
    repo,
    mode,
    targetBranch,
    dryRun,
    days,
    thresholdDate: thresholdDate.toISOString(),
    protectedBranches: [...protectedBranchSet],
    protectedPrefixes: allProtectedPrefixes,
    whitelistRegexes: whitelistRegexes.map((r) => r.toString()),
    blacklistRegexes: blacklistRegexes.map((r) => r.toString())
  });

  const branches = await github.listAllBranches(owner, repo);

  const summary = {
    repository: `${owner}/${repo}`,
    mode,
    targetBranch: targetBranch || null,
    dryRun,
    thresholdDate: thresholdDate.toISOString(),
    scanned: 0,
    protected: 0,
    eligible: 0,
    deleted: 0,
    kept: 0,
    errors: 0,
    cancelled: false,
    csvReportPath: null,
    items: []
  };

  for (const branch of branches) {
    summary.scanned += 1;

    if (isProtected(branch.name, protectedBranchSet, allProtectedPrefixes)) {
      summary.protected += 1;
      summary.items.push({
        branch: branch.name,
        action: "skip-protected"
      });
      logger.skipProtected(branch.name);
      continue;
    }

    if (matchesAnyRegex(branch.name, whitelistRegexes)) {
      summary.protected += 1;
      summary.items.push({
        branch: branch.name,
        action: "skip-whitelist-regex"
      });
      logger.skipRegexProtected(branch.name);
      continue;
    }

    if (!matchesMode(branch.name, mode, targetBranch)) {
      summary.kept += 1;
      summary.items.push({
        branch: branch.name,
        action: "skip-mode"
      });
      logger.skipByMode(branch.name, mode);
      continue;
    }

    try {
      const commitDate = await github.getBranchLastCommitDate(owner, repo, branch.commit.sha);

      if (!commitDate) {
        summary.kept += 1;
        summary.items.push({
          branch: branch.name,
          action: "skip-no-date"
        });
        logger.skipNoDate(branch.name);
        continue;
      }

      if (mode === "stale") {
        const stale = isBeforeDate(commitDate, thresholdDate);
        if (!stale) {
          summary.kept += 1;
          summary.items.push({
            branch: branch.name,
            action: "keep",
            lastUpdate: commitDate.toISOString()
          });
          logger.keep(branch.name, commitDate);
          continue;
        }
      }

      if (blacklistRegexes.length > 0 && !matchesAnyRegex(branch.name, blacklistRegexes)) {
        summary.kept += 1;
        summary.items.push({
          branch: branch.name,
          action: "skip-blacklist-no-match",
          lastUpdate: commitDate.toISOString()
        });
        logger.skipByMode(branch.name, "blacklist-no-match");
        continue;
      }

      summary.eligible += 1;
      summary.items.push({
        branch: branch.name,
        action: dryRun ? "dry-run-delete" : "candidate-delete",
        lastUpdate: commitDate.toISOString()
      });
      logger.candidate(branch.name, commitDate, mode);
    } catch (error) {
      summary.errors += 1;
      summary.items.push({
        branch: branch.name,
        action: "error",
        error: error.message
      });
      logger.error(branch.name, error);
    }
  }

  const candidates = summary.items.filter(
    (item) => item.action === "candidate-delete" || item.action === "dry-run-delete"
  );

  const confirmed = await shouldConfirmDeletion(candidates);
  if (!confirmed) {
    summary.cancelled = true;
    logger.info("Operação cancelada pelo usuário");
    return summary;
  }

  if (dryRun) {
    return summary;
  }

  const realCandidates = candidates.filter((item) => item.action === "candidate-delete");

  await mapWithConcurrency(realCandidates, concurrency, async (item) => {
    try {
      await github.deleteBranch(owner, repo, item.branch);
      item.action = "deleted";
      summary.deleted += 1;
      logger.deleted(item.branch);
    } catch (error) {
      item.action = "error";
      item.error = error.message;
      summary.errors += 1;
      logger.error(item.branch, error);
    }
  });

  return summary;
}

export function isProtected(branchName, protectedBranches, protectedPrefixes) {
  if (protectedBranches.has(branchName)) return true;
  return protectedPrefixes.some((prefix) => branchName.startsWith(prefix));
}

export function matchesMode(branchName, mode, targetBranch) {
  if (mode === "all") return true;
  if (mode === "stale") return true;
  if (mode === "branch") return branchName === targetBranch;
  return false;
}
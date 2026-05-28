import { Command } from "commander";
import { createGitHubClient } from "./github.js";
import { executeBranchCleanup } from "./branch-cleaner.js";
import { createLogger } from "./logger.js";
import { resolveGitHubToken } from "./auth.js";
import { writeCsvReport } from "./csv.js";
import {
  parseCsv,
  parseRepo,
  validatePositiveNumber,
  askForConfirmation,
  compileRegexList
} from "./utils.js";

export async function runCli() {
  const program = new Command();

  program
    .name("branch-cleaner")
    .description("Remove branches do GitHub")
    .requiredOption("--repo <owner/repo>", "Repositório no formato owner/repo")
    .option("--token <token>", "GitHub token. Se omitido, usa GITHUB_TOKEN ou gh auth token")
    .option("--host <url>", "URL do GitHub Enterprise. Ex: https://github.seudominio.com/api/v3")
    .option("--mode <type>", "Modo: stale | all | branch", "stale")
    .option("--branch <name>", "Nome da branch alvo quando --mode branch")
    .option("--days <number>", "Dias sem atualização para remoção no modo stale", "365")
    .option("--dry-run", "Apenas lista as branches que seriam removidas")
    .option("--protect <branches>", "Lista adicional de branches protegidas por nome, separadas por vírgula")
    .option("--protect-prefix <prefixes>", "Lista de prefixos protegidos, separados por vírgula")
    .option("--whitelist-regex <patterns>", "Regexes para nunca remover, separadas por vírgula")
    .option("--blacklist-regex <patterns>", "Regexes elegíveis para remoção, separadas por vírgula")
    .option("--json", "Saída em JSON")
    .option("--csv <file>", "Caminho do relatório CSV")
    .option("--concurrency <number>", "Quantidade de exclusões simultâneas", "5")
    .option("--yes", "Confirma automaticamente sem prompt interativo");

  program.parse(process.argv);
  const options = program.opts();

  if (!["stale", "all", "branch"].includes(options.mode)) {
    throw new Error("--mode deve ser stale, all ou branch.");
  }

  if (options.mode === "branch" && !options.branch) {
    throw new Error("Quando --mode branch for usado, informe também --branch <name>.");
  }

  const token = await resolveGitHubToken(options.token);
  const [owner, repo] = parseRepo(options.repo);
  const days = validatePositiveNumber(options.days, "--days");
  const concurrency = validatePositiveNumber(options.concurrency, "--concurrency");

  const protectedBranches = parseCsv(options.protect);
  const protectedPrefixes = parseCsv(options.protectPrefix);
  const whitelistRegexes = compileRegexList(parseCsv(options.whitelistRegex), "--whitelist-regex");
  const blacklistRegexes = compileRegexList(parseCsv(options.blacklistRegex), "--blacklist-regex");

  const logger = createLogger({ json: !!options.json });
  const github = createGitHubClient({
    token,
    baseUrl: options.host
  });

  const result = await executeBranchCleanup({
    github,
    owner,
    repo,
    mode: options.mode,
    targetBranch: options.branch || null,
    days,
    dryRun: !!options.dryRun,
    additionalProtectedBranches: protectedBranches,
    protectedPrefixes,
    whitelistRegexes,
    blacklistRegexes,
    concurrency,
    logger,
    shouldConfirmDeletion: async (candidates) => {
      if (options.dryRun) return true;
      if (options.yes) return true;
      if (!candidates.length) return true;
      return askForConfirmation(
        `Foram encontradas ${candidates.length} branches para exclusão. Deseja continuar? (y/N): `
      );
    }
  });

  if (options.csv) {
    await writeCsvReport(options.csv, result.items);
    result.csvReportPath = options.csv;
  }

  logger.summary(result);
}
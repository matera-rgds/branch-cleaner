import { executeBranchCleanup, isProtected, matchesMode } from "../branch-cleaner.js";

function createLoggerStub() {
  return {
    info: jest.fn(),
    skipProtected: jest.fn(),
    skipRegexProtected: jest.fn(),
    skipByMode: jest.fn(),
    skipNoDate: jest.fn(),
    keep: jest.fn(),
    candidate: jest.fn(),
    deleted: jest.fn(),
    error: jest.fn(),
    summary: jest.fn()
  };
}

describe("branch-cleaner", () => {
  test("isProtected deve respeitar nome exato", () => {
    expect(isProtected("main", new Set(["main"]), [])).toBe(true);
  });

  test("isProtected deve respeitar prefixo", () => {
    expect(isProtected("feature/teste", new Set(), ["feature/"])).toBe(true);
  });

  test("matchesMode deve respeitar modo branch", () => {
    expect(matchesMode("feature/x", "branch", "feature/x")).toBe(true);
    expect(matchesMode("feature/y", "branch", "feature/x")).toBe(false);
  });

  test("deve aplicar whitelist regex", async () => {
    const github = {
      listAllBranches: jest.fn().mockResolvedValue([
        { name: "feature/protegida", commit: { sha: "1" } }
      ]),
      getBranchLastCommitDate: jest.fn().mockResolvedValue(new Date("2020-01-01T00:00:00.000Z")),
      deleteBranch: jest.fn()
    };

    const logger = createLoggerStub();

    const result = await executeBranchCleanup({
      github,
      owner: "acme",
      repo: "project",
      mode: "all",
      targetBranch: null,
      days: 365,
      dryRun: false,
      additionalProtectedBranches: [],
      protectedPrefixes: [],
      whitelistRegexes: [/^feature\/protegida$/],
      blacklistRegexes: [],
      concurrency: 2,
      logger,
      shouldConfirmDeletion: async () => true
    });

    expect(result.protected).toBe(1);
    expect(github.deleteBranch).not.toHaveBeenCalled();
  });

  test("deve remover somente branch específica", async () => {
    const github = {
      listAllBranches: jest.fn().mockResolvedValue([
        { name: "feature/a", commit: { sha: "1" } },
        { name: "feature/b", commit: { sha: "2" } }
      ]),
      getBranchLastCommitDate: jest
        .fn()
        .mockResolvedValue(new Date("2020-01-01T00:00:00.000Z")),
      deleteBranch: jest.fn().mockResolvedValue(undefined)
    };

    const logger = createLoggerStub();

    const result = await executeBranchCleanup({
      github,
      owner: "acme",
      repo: "project",
      mode: "branch",
      targetBranch: "feature/a",
      days: 365,
      dryRun: false,
      additionalProtectedBranches: [],
      protectedPrefixes: [],
      whitelistRegexes: [],
      blacklistRegexes: [],
      concurrency: 2,
      logger,
      shouldConfirmDeletion: async () => true
    });

    expect(result.eligible).toBe(1);
    expect(result.deleted).toBe(1);
    expect(github.deleteBranch).toHaveBeenCalledWith("acme", "project", "feature/a");
  });
});
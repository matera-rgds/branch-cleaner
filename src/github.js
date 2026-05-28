import { Octokit } from "@octokit/rest";

export function createGitHubClient({ token, baseUrl }) {
  const octokit = new Octokit({
    auth: token,
    baseUrl: baseUrl || undefined,
    request: { timeout: 30000 }
  });

  return {
    async listAllBranches(owner, repo) {
      const result = [];
      let page = 1;

      while (true) {
        const response = await retry(() =>
          octokit.repos.listBranches({
            owner,
            repo,
            per_page: 100,
            page
          })
        );

        if (!response.data.length) break;
        result.push(...response.data);
        page += 1;
      }

      return result;
    },

    async getBranchLastCommitDate(owner, repo, sha) {
      const response = await retry(() =>
        octokit.repos.getCommit({
          owner,
          repo,
          ref: sha
        })
      );

      const rawDate =
        response.data?.commit?.committer?.date ||
        response.data?.commit?.author?.date;

      return rawDate ? new Date(rawDate) : null;
    },

    async deleteBranch(owner, repo, branchName) {
      return retry(() =>
        octokit.git.deleteRef({
          owner,
          repo,
          ref: `heads/${branchName}`
        })
      );
    }
  };
}

async function retry(fn, maxAttempts = 3, baseDelayMs = 500) {
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const retriable = [429, 500, 502, 503, 504].includes(error?.status);
      if (!retriable || attempt === maxAttempts) {
        throw error;
      }
      await sleep(baseDelayMs * attempt);
    }
  }

  throw lastError;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function resolveGitHubToken(explicitToken) {
  if (explicitToken && String(explicitToken).trim()) {
    return String(explicitToken).trim();
  }

  if (process.env.GITHUB_TOKEN && String(process.env.GITHUB_TOKEN).trim()) {
    return String(process.env.GITHUB_TOKEN).trim();
  }

  const tokenFilePath = path.join(os.homedir(), ".config", "branch-cleaner", "token");
  const tokenFromFile = await readTokenFromSecureFile(tokenFilePath);
  if (tokenFromFile) {
    return tokenFromFile;
  }

  const tokenFromGh = await readTokenFromGh();
  if (tokenFromGh) {
    return tokenFromGh;
  }

  throw new Error(
    `Não foi possível obter token. Use --token, GITHUB_TOKEN, ${tokenFilePath} ou 'gh auth login'.`
  );
}

async function readTokenFromSecureFile(filePath) {
  try {
    const stats = await fs.stat(filePath);
    const mode = stats.mode & 0o777;

    if ((mode & 0o077) !== 0) {
      throw new Error(
        `Arquivo de token com permissão insegura: ${filePath}. Use chmod 600.`
      );
    }

    const content = await fs.readFile(filePath, "utf8");
    const token = String(content).trim();
    return token || null;
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function readTokenFromGh() {
  try {
    const { stdout } = await execFileAsync("gh", ["auth", "token"]);
    const token = String(stdout).trim();
    return token || null;
  } catch {
    return null;
  }
}
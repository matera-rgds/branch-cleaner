import readline from "node:readline";

export function parseRepo(repoInput) {
  const parts = repoInput.split("/");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error("O parâmetro --repo deve estar no formato owner/repo.");
  }
  return parts;
}

export function parseCsv(value) {
  if (!value) return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function validatePositiveNumber(value, optionName) {
  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed <= 0) {
    throw new Error(`${optionName} deve ser um número positivo.`);
  }
  return parsed;
}

export function subtractDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

export function isBeforeDate(left, right) {
  return left.getTime() < right.getTime();
}

export function compileRegexList(values, optionName) {
  return values.map((value) => {
    try {
      return new RegExp(value);
    } catch {
      throw new Error(`Regex inválida em ${optionName}: ${value}`);
    }
  });
}

export function matchesAnyRegex(value, regexList) {
  return regexList.some((regex) => regex.test(value));
}

export async function askForConfirmation(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      const normalized = String(answer || "").trim().toLowerCase();
      resolve(
        normalized === "y" ||
        normalized === "yes" ||
        normalized === "s" ||
        normalized === "sim"
      );
    });
  });
}

export async function mapWithConcurrency(items, concurrency, worker) {
  const queue = [...items];
  const size = Math.min(concurrency, items.length || 1);

  const runners = Array.from({ length: size }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item) return;
      await worker(item);
    }
  });

  await Promise.all(runners);
}
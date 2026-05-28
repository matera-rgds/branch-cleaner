import fs from "node:fs/promises";

function escapeCsv(value) {
  const str = String(value ?? "");
  if (str.includes('"') || str.includes(",") || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(items) {
  const headers = ["branch", "action", "lastUpdate", "error"];
  const lines = [headers.join(",")];

  for (const item of items) {
    lines.push(
      [
        escapeCsv(item.branch),
        escapeCsv(item.action),
        escapeCsv(item.lastUpdate ?? ""),
        escapeCsv(item.error ?? "")
      ].join(",")
    );
  }

  return lines.join("\n");
}

export async function writeCsvReport(path, items) {
  const content = buildCsv(items);
  await fs.writeFile(path, content, "utf8");
}
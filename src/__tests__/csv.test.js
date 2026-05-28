import { buildCsv } from "../csv.js";

describe("csv", () => {
  test("deve gerar cabeçalho e linhas", () => {
    const csv = buildCsv([
      {
        branch: "feature/test",
        action: "deleted",
        lastUpdate: "2024-01-01T00:00:00.000Z",
        error: ""
      }
    ]);

    expect(csv).toContain("branch,action,lastUpdate,error");
    expect(csv).toContain("feature/test,deleted,2024-01-01T00:00:00.000Z,");
  });

  test("deve escapar aspas e vírgulas", () => {
    const csv = buildCsv([
      {
        branch: 'feature,"x"',
        action: "error",
        lastUpdate: "",
        error: "falha, inesperada"
      }
    ]);

    expect(csv).toContain('"feature,""x"""');
    expect(csv).toContain('"falha, inesperada"');
  });
});
import {
  parseRepo,
  parseCsv,
  validatePositiveNumber,
  subtractDays,
  isBeforeDate
} from "../utils.js";

describe("utils", () => {
  test("parseRepo deve separar owner/repo", () => {
    expect(parseRepo("acme/project")).toEqual(["acme", "project"]);
  });

  test("parseRepo deve falhar para formato inválido", () => {
    expect(() => parseRepo("invalido")).toThrow("--repo");
  });

  test("parseCsv deve transformar string em array", () => {
    expect(parseCsv("a,b, c")).toEqual(["a", "b", "c"]);
  });

  test("validatePositiveNumber deve aceitar valor positivo", () => {
    expect(validatePositiveNumber("5", "--x")).toBe(5);
  });

  test("validatePositiveNumber deve rejeitar zero", () => {
    expect(() => validatePositiveNumber("0", "--x")).toThrow("--x");
  });

  test("subtractDays deve subtrair dias", () => {
    const result = subtractDays(new Date("2026-01-10T00:00:00.000Z"), 10);
    expect(result.toISOString()).toBe("2025-12-31T00:00:00.000Z");
  });

  test("isBeforeDate deve comparar datas", () => {
    expect(
      isBeforeDate(
        new Date("2025-01-01T00:00:00.000Z"),
        new Date("2025-01-02T00:00:00.000Z")
      )
    ).toBe(true);
  });
});
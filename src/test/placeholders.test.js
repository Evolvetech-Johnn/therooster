import { describe, expect, it } from "vitest";

const sources = import.meta.glob(["../**/*.{js,jsx}", "!./**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

// Dados de exemplo que não podem chegar ao cliente
const FORBIDDEN = [/00\.000\.000/, /X{4,5}-X{4}/, /Rua Exemplo/i, /Rua do Galo/i, /Cidade Exemplo/i];

describe("conteúdo publicado", () => {
  it("não contém dados fictícios", () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    const offenders = Object.entries(sources)
      .filter(([, code]) => FORBIDDEN.some((pattern) => pattern.test(code)))
      .map(([file]) => file);
    expect(offenders).toEqual([]);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { getLocalDateKey, getNextStatus, sumRevenue } from "../utils/orders";
import { maskCep, maskPhone } from "../utils/masks";
import { calculateUnitPrice, getFreeSauceCount } from "../utils/pricing";
import { readStorage } from "../utils/storage";
import { refreshSeedImage } from "../utils/productImages";
import { products } from "../services/mockData";

const flow = (type) => {
  const steps = ["Recebido"];
  let next = getNextStatus("Recebido", type);
  while (next) {
    steps.push(next);
    next = getNextStatus(next, type);
  }
  return steps;
};

describe("pedidos", () => {
  it.each([
    ["delivery", ["Saiu p/ Entrega", "Entregue"]],
    ["pickup", ["Pronto p/ Retirada", "Retirado"]],
    ["dine_in", ["Servido"]],
  ])("fluxo de %s chega ao status final", (type, ending) => {
    expect(flow(type)).toEqual(["Recebido", "Preparando", "Pronto", ...ending]);
  });

  it("usa a data local, inclusive no fim da noite", () => {
    expect(getLocalDateKey(new Date(2026, 11, 3, 23, 30))).toBe("2026-12-03");
  });

  it("não soma pedidos cancelados na receita", () => {
    const orders = [
      { total: 50, status: "Entregue" },
      { total: 30, status: "Cancelado" },
    ];
    expect(sumRevenue(orders)).toBe(50);
  });
});

describe("máscaras", () => {
  it("formata celular, fixo e CEP", () => {
    expect(maskPhone("11912345678")).toBe("(11) 91234-5678");
    expect(maskPhone("1112345678")).toBe("(11) 1234-5678");
    expect(maskCep("13330000")).toBe("13330-000");
  });
});

describe("preço com adicionais", () => {
  const product = { price: 80, description: "Acompanha 2 molhos" };

  it("lê a quantidade de molhos grátis", () => {
    expect(getFreeSauceCount(product.description)).toBe(2);
    expect(getFreeSauceCount("leva um Molho de brinde")).toBe(1);
    expect(getFreeSauceCount("Famoso Molho de Alho")).toBe(0);
  });

  it("cobra apenas os molhos excedentes e os demais adicionais", () => {
    expect(calculateUnitPrice(product, { bbq: 2 })).toBe(80);
    expect(calculateUnitPrice(product, { bbq: 2, alho: 1, bacon: 2 })).toBe(91);
  });
});

describe("armazenamento", () => {
  beforeEach(() => localStorage.clear());

  it("devolve o padrão quando o dado está corrompido ou tem outro formato", () => {
    localStorage.setItem("x", "{quebrado");
    expect(readStorage("x", [])).toEqual([]);
    localStorage.setItem("x", '{"a":1}');
    expect(readStorage("x", [])).toEqual([]);
  });

  it("religa imagem de build antigo e preserva URL externa", () => {
    const seed = products[0];
    const stale = { id: seed.id, image: "/assets/antiga-abc.png" };
    expect(refreshSeedImage(stale).image).toBe(seed.image);
    const external = { id: seed.id, image: "https://exemplo.test/a.png" };
    expect(refreshSeedImage(external)).toBe(external);
  });
});

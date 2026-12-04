import { describe, expect, it } from "vitest";
import { fromProductRow, toProductRow } from "../services/catalogApi";
import { FALLBACK_IMAGE, getSeedImage } from "../utils/productImages";

const row = {
  id: 4,
  name: "Rooster Chicken",
  description: "",
  price: "33.50",
  original_price: null,
  category_id: "lanches",
  image_url: null,
  is_best_seller: false,
  available: true,
};

describe("conversão do cardápio", () => {
  it("usa a foto embutida enquanto o servidor não tem uma", () => {
    expect(fromProductRow(row)).toMatchObject({ price: 33.5, image: getSeedImage(4) });
    expect(fromProductRow({ ...row, id: 999 }).image).toBe(FALLBACK_IMAGE);
  });

  it("não grava no servidor o caminho de uma foto embutida", () => {
    expect(toProductRow({ price: 40, image: getSeedImage(4) })).toEqual({ price: 40 });
    expect(toProductRow({ image: "" })).toEqual({ image_url: null });
    expect(toProductRow({ image: "https://exemplo.test/a.png" })).toEqual({
      image_url: "https://exemplo.test/a.png",
    });
  });
});

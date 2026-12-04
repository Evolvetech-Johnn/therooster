import { describe, expect, it } from "vitest";
import { fromOrderRow, toOrderPayload } from "../services/orderApi";
import { findNewOrders, parseMoney } from "../utils/orders";
import { repriceCart } from "../utils/pricing";

describe("pedido entre a tela e o servidor", () => {
  it("envia só o que o servidor precisa, sem preços por item", () => {
    const payload = toOrderPayload({
      type: "pickup",
      paymentMethod: "cash",
      changeFor: "R$ 100,00",
      total: 88.700000001,
      itemsList: [
        { id: 11, quantity: 1, price: 0.01, selectedExtras: [{ id: "bbq", quantity: 3, price: 0 }] },
      ],
    });
    expect(payload).toMatchObject({ change_for: 100, expected_total: 88.7 });
    expect(payload.items[0]).toEqual({
      product_id: 11,
      quantity: 1,
      extras: [{ id: "bbq", quantity: 3 }],
      observation: "",
    });
  });

  it("monta o cartão da cozinha a partir do banco", () => {
    const order = fromOrderRow({
      id: "abc",
      daily_number: 7,
      type: "delivery",
      address: { street: "Rua A", number: "1", neighborhood: "Centro", cep: "13330-000", complement: "" },
      created_at: "2026-12-03T21:00:00Z",
      change_for: null,
      total: "20.00",
      delivery_fee: "5.00",
      discount: "0.00",
      status: "Recebido",
      order_items: [{ id: 1, product_name: "Balde", quantity: 2, unit_price: "7.50", extras: [] }],
    });
    expect(order).toMatchObject({
      uid: "abc",
      id: "#007",
      total: 20,
      items: "2x Balde",
      address: "Rua A, 1 - Centro (13330-000)",
    });
  });

  it("entende o valor do troco como o cliente digita", () => {
    expect(parseMoney("R$ 1.050,50")).toBe(1050.5);
    expect(parseMoney("50.00")).toBe(50);
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("cinquenta")).toBeNull();
  });

  it("alerta apenas pedidos novos aguardando preparo", () => {
    const orders = [
      { uid: "a", status: "Recebido" },
      { uid: "b", status: "Recebido" },
      { uid: "c", status: "Cancelado" },
    ];
    expect(findNewOrders(new Set(["a"]), orders).map((o) => o.uid)).toEqual(["b"]);
  });

  it("atualiza preços do carrinho e remove o que saiu do cardápio", () => {
    const cart = [
      { id: 1, price: 10, quantity: 2, selectedExtras: [{ id: "bacon", quantity: 1 }] },
      { id: 2, price: 10, quantity: 1 },
    ];
    const [item, ...rest] = repriceCart(cart, [{ id: 1, name: "Balde", price: 12, description: "" }]);
    expect(item).toMatchObject({ price: 16, quantity: 2 });
    expect(rest).toHaveLength(0);
  });
});

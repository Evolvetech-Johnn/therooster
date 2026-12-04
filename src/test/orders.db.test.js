// @vitest-environment node
// Fluxo cliente → cozinha → acompanhamento, direto no banco
import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadCatalog } from "../../scripts/catalog.mjs";
import { calculateUnitPrice, getFreeSauceCount } from "../utils/pricing";
import { createDatabase } from "./testDatabase";

const CLIENT = "00000000-0000-0000-0000-000000000003";
const OTHER = "00000000-0000-0000-0000-000000000004";
const ATTENDANT = "00000000-0000-0000-0000-000000000002";

let db;
let as;

// Balde p/ 3 pessoas (R$ 85,70, 2 molhos grátis) com 3 molhos: paga só 1
const order = (changes = {}) => ({
  request_id: randomUUID(),
  type: "delivery",
  payment_method: "pix",
  phone: "(19) 99999-0000",
  address: { cep: "13330-000", street: "Rua A", number: "1", neighborhood: "Centro" },
  items: [{ product_id: 11, quantity: 1, extras: [{ id: "bbq", quantity: 3 }] }],
  expected_total: 93.7,
  ...changes,
});

const create = async (payload, user = CLIENT) => {
  const { rows } = await as(user, "select public.create_order($1) as result", [payload]);
  return rows[0].result;
};

beforeAll(async () => {
  ({ db, as } = await createDatabase([
    { id: CLIENT, email: "cliente@teste.local" },
    { id: OTHER, email: "outro@teste.local" },
    { id: ATTENDANT, email: "atendente@teste.local", role: "attendant" },
  ]));
}, 60000);

beforeEach(async () => {
  await db.exec(`
    delete from public.orders;
    delete from public.order_counters;
    update public.store_settings set is_open = true;
    update public.coupons set uses = 0, max_uses = null, active = true;
  `);
});

describe("regra dos molhos grátis", () => {
  it("é a mesma no banco e na tela", async () => {
    const catalog = loadCatalog().products;
    for (const product of catalog) {
      const { rows } = await db.query("select public.free_sauce_count($1) as n", [product.description]);
      expect(rows[0].n, product.name).toBe(getFreeSauceCount(product.description));
    }
    const balde = catalog.find((p) => p.id === 11);
    expect(calculateUnitPrice(balde, { bbq: 3 }) + 5).toBeCloseTo(93.7);
  });
});

describe("fluxo do pedido", () => {
  it("cliente pede, a cozinha vê e avança, o link acompanha", async () => {
    const created = await create(order({ coupon: "rooster10", expected_total: 84.83 }));
    expect(created.daily_number).toBe(1);

    const queue = await as(ATTENDANT, "select * from public.orders");
    expect(queue.rows).toHaveLength(1);
    expect(queue.rows[0]).toMatchObject({
      status: "Recebido",
      subtotal: "88.70",
      discount: "8.87",
      delivery_fee: "5.00",
      total: "84.83",
    });
    const items = await as(ATTENDANT, "select * from public.order_items");
    expect(items.rows[0].extras[0]).toMatchObject({ id: "bbq", quantity: 3 });

    await as(ATTENDANT, "update public.orders set status = 'Preparando'");
    const tracked = await as(null, "select public.track_order($1) as result", [created.tracking_token]);
    expect(tracked.rows[0].result).toMatchObject({ status: "Preparando", daily_number: 1 });
    expect(JSON.stringify(tracked.rows[0].result)).not.toMatch(/99999|Rua A|cliente@/);
  });

  it("numera em sequência e não duplica o mesmo envio", async () => {
    const payload = order();
    const first = await create(payload);
    const repeated = await create(payload);
    const second = await create(order(), OTHER);
    expect(repeated.id).toBe(first.id);
    expect(second.daily_number).toBe(2);
  });

  it("não deixa pedido encerrado voltar para a fila", async () => {
    await create(order());
    await as(ATTENDANT, "update public.orders set status = 'Cancelado'");
    await expect(as(ATTENDANT, "update public.orders set status = 'Recebido'")).rejects.toThrow(/encerrado/);
    await as(ATTENDANT, "update public.orders set archived = true");
  });
});

describe("validações do servidor", () => {
  it("recusa total adulterado e valores inválidos", async () => {
    await expect(create(order({ expected_total: 1 }))).rejects.toThrow(/preços mudaram/);
    await expect(create(order({ items: [{ product_id: 11, quantity: -1 }] }))).rejects.toThrow(/Quantidade/);
    await expect(
      create(order({ items: [{ product_id: 11, quantity: 1, extras: [{ id: "bbq", quantity: -5 }] }] })),
    ).rejects.toThrow(/adicional inválida/);
    await expect(create(order({ items: [] }))).rejects.toThrow(/Carrinho/);
    await expect(create(order({ address: {} }))).rejects.toThrow(/endereço/);
    await expect(create(order({ phone: "123" }))).rejects.toThrow(/telefone/);
    await expect(create(order({ payment_method: "cash", change_for: 10 }))).rejects.toThrow(/troco/);
    await expect(create(order({ coupon: "INEXISTENTE" }))).rejects.toThrow(/Cupom/);
  });

  it("aplica pedido mínimo só na entrega", async () => {
    const small = { items: [{ product_id: 26, quantity: 1 }] };
    await expect(create(order({ ...small, expected_total: 12 }))).rejects.toThrow(/mínimo.*20,00/);
    await expect(create(order({ ...small, type: "pickup", expected_total: 7 }))).resolves.toBeTruthy();
  });

  it("respeita loja fechada, produto esgotado e limite do cupom", async () => {
    await db.exec("update public.coupons set max_uses = 1");
    await create(order({ coupon: "ROOSTER10", expected_total: 84.83 }));
    await expect(create(order({ coupon: "ROOSTER10", expected_total: 84.83 }), OTHER)).rejects.toThrow(/Cupom/);

    await db.exec("update public.products set available = false where id = 11");
    await expect(create(order())).rejects.toThrow(/disponível/);
    await db.exec("update public.products set available = true where id = 11");

    await db.exec("update public.store_settings set is_open = false");
    await expect(create(order())).rejects.toThrow(/fechada/);
  });

  it("limita pedidos em sequência", async () => {
    for (let i = 0; i < 5; i += 1) await create(order());
    await expect(create(order())).rejects.toThrow(/sequência/);
  });

  it("visitante não cria pedido nem lista cupons, só consulta um código", async () => {
    await expect(as(null, "select public.create_order($1)", [order()])).rejects.toThrow(/permission denied/);
    await expect(as(null, "select public.find_coupon('ROOSTER10')")).rejects.toThrow(/permission denied/);
    const { rows } = await as(null, "select public.validate_coupon('rooster10') as rate");
    expect(Number(rows[0].rate)).toBe(0.1);
  });
});

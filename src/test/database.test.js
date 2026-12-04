// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { buildSeedSql } from "../../scripts/catalog.mjs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

// Imita o que o Supabase já traz pronto, inclusive a concessão ampla padrão
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id serial primary key, bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  grant usage on all sequences in schema storage to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`;

const ADMIN = "00000000-0000-0000-0000-000000000001";
const ATTENDANT = "00000000-0000-0000-0000-000000000002";
const CLIENT = "00000000-0000-0000-0000-000000000003";
const OTHER = "00000000-0000-0000-0000-000000000004";

let db;

const as = async (userId, sql) => {
  await db.exec(`set role ${userId ? "authenticated" : "anon"}`);
  await db.query("select set_config('request.jwt.sub', $1, false)", [userId || ""]);
  try {
    return await db.query(sql);
  } finally {
    await db.exec("reset role");
  }
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  await db.exec(read("supabase/migrations/0001_base.sql"));
  await db.exec(read("supabase/seed.sql"));

  for (const [id, email] of [
    [ADMIN, "admin@teste.local"],
    [ATTENDANT, "atendente@teste.local"],
    [CLIENT, "cliente@teste.local"],
    [OTHER, "outro@teste.local"],
  ]) {
    await db.query("insert into auth.users values ($1, $2, $3)", [
      id,
      email,
      { name: email, role: "admin" },
    ]);
  }
  await db.exec(`
    update public.profiles set role = 'admin' where id = '${ADMIN}';
    update public.profiles set role = 'attendant' where id = '${ATTENDANT}';
    insert into public.orders (daily_number, customer_id, customer_name, type, payment_method, subtotal, total)
    values (1, '${CLIENT}', 'Cliente', 'pickup', 'pix', 10, 10);
    insert into public.order_items (order_id, product_name, unit_price, quantity)
    select id, 'Balde', 10, 1 from public.orders;
  `);
}, 60000);

describe("carga inicial", () => {
  it("está em dia com o cardápio do código", () => {
    expect(read("supabase/seed.sql")).toBe(buildSeedSql());
  });

  it("pode ser executada de novo sem sobrescrever o painel", async () => {
    await db.exec("update public.products set price = 99 where id = 1");
    await db.exec(read("supabase/seed.sql"));
    const { rows } = await db.query("select price from public.products where id = 1");
    expect(Number(rows[0].price)).toBe(99);
  });
});

describe("regras de acesso", () => {
  it("ignora o papel enviado no cadastro", async () => {
    const { rows } = await db.query(`select role from public.profiles where id = '${CLIENT}'`);
    expect(rows[0].role).toBe("client");
  });

  it("visitante lê o cardápio, mas não altera nem vê dados privados", async () => {
    expect((await as(null, "select * from public.products")).rows.length).toBeGreaterThan(40);
    await expect(as(null, "update public.products set price = 0")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from public.orders")).rejects.toThrow(/permission denied/);
    await expect(as(null, "select * from public.coupons")).rejects.toThrow(/permission denied/);
  });

  it("cliente não altera preço, loja nem o próprio papel", async () => {
    expect((await as(CLIENT, "update public.products set price = 0")).affectedRows).toBe(0);
    expect((await as(CLIENT, "update public.store_settings set is_open = true")).affectedRows).toBe(0);
    await expect(
      as(CLIENT, "update public.profiles set role = 'admin'"),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as(CLIENT, "select public.set_user_role('cliente@teste.local', 'admin')"),
    ).rejects.toThrow(/Apenas administradores/);
    expect((await as(CLIENT, "select * from public.coupons")).rows).toHaveLength(0);
    await expect(
      as(CLIENT, "insert into storage.objects (bucket_id, name) values ('product-images', 'x')"),
    ).rejects.toThrow(/row-level security/);
  });

  it("cada cliente vê só o próprio perfil e pedidos", async () => {
    expect((await as(CLIENT, "select * from public.profiles")).rows).toHaveLength(1);
    expect((await as(CLIENT, "select * from public.orders")).rows).toHaveLength(1);
    expect((await as(CLIENT, "select * from public.order_items")).rows).toHaveLength(1);
    expect((await as(OTHER, "select * from public.orders")).rows).toHaveLength(0);
    expect((await as(OTHER, "select * from public.order_items")).rows).toHaveLength(0);
  });

  it("cliente não cria nem altera pedidos direto", async () => {
    await expect(
      as(CLIENT, "insert into public.orders (daily_number, customer_name, type, payment_method, subtotal, total) values (2, 'x', 'pickup', 'pix', 1, 1)"),
    ).rejects.toThrow(/permission denied/);
    expect((await as(CLIENT, "update public.orders set status = 'Cancelado'")).affectedRows).toBe(0);
  });

  it("atendente anda com o pedido, mas não mexe em valores nem no cardápio", async () => {
    expect((await as(ATTENDANT, "update public.orders set status = 'Preparando'")).affectedRows).toBe(1);
    await expect(as(ATTENDANT, "update public.orders set total = 0")).rejects.toThrow(/permission denied/);
    expect((await as(ATTENDANT, "update public.products set price = 0")).affectedRows).toBe(0);
  });

  it("administrador altera preço, abre a loja, cria produto e define papéis", async () => {
    expect((await as(ADMIN, "update public.products set price = 30 where id = 4")).affectedRows).toBe(1);
    expect((await as(ADMIN, "update public.store_settings set is_open = true")).affectedRows).toBe(1);
    const created = await as(
      ADMIN,
      "insert into public.products (name, price, category_id) values ('Novo', 1, 'lanches') returning id",
    );
    expect(Number(created.rows[0].id)).toBe(43);
    await as(ADMIN, "select public.set_user_role('outro@teste.local', 'attendant')");
    const { rows } = await db.query(`select role from public.profiles where id = '${OTHER}'`);
    expect(rows[0].role).toBe("attendant");
  });
});

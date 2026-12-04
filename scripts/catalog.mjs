// Lê o cardápio de src/services/mockData.js fora do Vite (o Node não importa PNG).
import { readFileSync } from "node:fs";
import { EXTRAS_OPTIONS } from "../src/utils/pricing.js";

const root = new URL("../", import.meta.url);

export const loadCatalog = () => {
  const source = readFileSync(new URL("src/services/mockData.js", root), "utf8");
  const body = source
    .replace(/^import (\w+) from "\.\.\/(assets\/[^"]+)";.*$/gm, 'const $1 = "src/$2";')
    .replace(/^export const /gm, "const ");
  const { categories, products } = new Function(`${body}\nreturn { categories, products };`)();

  return {
    // "todos" é um filtro da tela, não uma categoria do banco
    categories: categories.filter((c) => c.id !== "todos"),
    products,
    extras: EXTRAS_OPTIONS,
    fileUrl: (path) => new URL(path, root),
  };
};

const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

const insert = (table, columns, rows, conflict) =>
  `insert into public.${table} (${columns.join(", ")}) values\n` +
  rows.map((row) => `  (${row.join(", ")})`).join(",\n") +
  `\non conflict (${conflict}) do nothing;\n`;

export const buildSeedSql = () => {
  const { categories, products, extras } = loadCatalog();
  return [
    "-- Gerado por `npm run db:seed`. Não edite à mão.",
    "-- Pode ser executado de novo: não sobrescreve o que foi alterado no painel.\n",
    insert(
      "categories",
      ["id", "name", "position"],
      categories.map((c, i) => [quote(c.id), quote(c.name), i + 1]),
      "id",
    ),
    insert(
      "products",
      ["id", "name", "description", "price", "original_price", "category_id", "is_best_seller"],
      products.map((p) => [
        p.id,
        quote(p.name),
        quote(p.description),
        p.price.toFixed(2),
        p.originalPrice ? p.originalPrice.toFixed(2) : "null",
        quote(p.category),
        Boolean(p.isBestSeller),
      ]),
      "id",
    ),
    "select setval(pg_get_serial_sequence('public.products', 'id'), (select max(id) from public.products));\n",
    insert(
      "extras",
      ["id", "name", "price", "type"],
      extras.map((e) => [quote(e.id), quote(e.name), e.price.toFixed(2), quote(e.type)]),
      "id",
    ),
    // A loja começa fechada: o administrador abre pelo painel
    insert(
      "store_settings",
      ["id", "is_open", "delivery_fee", "min_order", "wait_time"],
      [[1, false, "5.00", "20.00", quote("40-60 min")]],
      "id",
    ),
    insert("coupons", ["code", "rate"], [[quote("ROOSTER10"), "0.100"]], "code"),
  ].join("\n");
};

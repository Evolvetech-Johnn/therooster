import { supabase } from "./supabase";
import { FALLBACK_IMAGE, getSeedImage, isBundledAsset } from "../utils/productImages";

const ALL = { id: "todos", name: "Todos" };

// O supabase-js devolve o erro no resultado em vez de lançar
const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const fromProductRow = (row) => ({
  id: row.id,
  name: row.name,
  description: row.description,
  price: Number(row.price),
  originalPrice: row.original_price === null ? undefined : Number(row.original_price),
  category: row.category_id,
  image: row.image_url || getSeedImage(row.id) || FALLBACK_IMAGE,
  isBestSeller: row.is_best_seller,
  available: row.available,
});

const COLUMNS = {
  name: "name",
  description: "description",
  price: "price",
  originalPrice: "original_price",
  category: "category_id",
  image: "image_url",
  isBestSeller: "is_best_seller",
  available: "available",
};

// Converte só os campos informados, para permitir atualização parcial
export const toProductRow = (product) => {
  const row = {};
  Object.entries(COLUMNS).forEach(([field, column]) => {
    if (product[field] !== undefined) row[column] = product[field];
  });
  // Foto embutida no app não é URL do servidor: o hash muda a cada build
  if (row.image_url !== undefined) {
    if (isBundledAsset(row.image_url) || row.image_url === FALLBACK_IMAGE) delete row.image_url;
    else if (!row.image_url) row.image_url = null;
  }
  return row;
};

export const fetchCatalog = async () => {
  const [categories, products] = await Promise.all([
    supabase.from("categories").select("id, name").order("position"),
    supabase.from("products").select("*").order("id"),
  ]);
  return {
    categories: [ALL, ...unwrap(categories)],
    products: unwrap(products).map(fromProductRow),
  };
};

// ".single()" faz a operação falhar quando as regras de acesso não deixam gravar
export const insertProduct = async (product) =>
  fromProductRow(
    unwrap(await supabase.from("products").insert(toProductRow(product)).select().single()),
  );

export const patchProduct = async (id, changes) =>
  unwrap(
    await supabase.from("products").update(toProductRow(changes)).eq("id", id).select().single(),
  );

export const removeProduct = async (id) =>
  unwrap(await supabase.from("products").delete().eq("id", id).select().single());

export const fromSettingsRow = (row) => ({
  isOpen: row.is_open,
  deliveryFee: Number(row.delivery_fee),
  minOrder: Number(row.min_order),
  waitTime: row.wait_time,
});

const SETTINGS_COLUMNS = {
  isOpen: "is_open",
  deliveryFee: "delivery_fee",
  minOrder: "min_order",
  waitTime: "wait_time",
};

export const fetchSettings = async () =>
  fromSettingsRow(unwrap(await supabase.from("store_settings").select("*").eq("id", 1).single()));

export const saveSettings = async (changes) => {
  const row = Object.fromEntries(
    Object.entries(changes).map(([field, value]) => [SETTINGS_COLUMNS[field], value]),
  );
  return fromSettingsRow(
    unwrap(await supabase.from("store_settings").update(row).eq("id", 1).select().single()),
  );
};

// Chama onChange quando a tabela muda e ao reconectar, para não perder eventos
export const watchTable = (table, onChange) => {
  const channel = supabase
    .channel(`watch-${table}-${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "*", schema: "public", table }, onChange)
    .subscribe((status) => {
      if (status === "SUBSCRIBED") onChange();
    });
  return () => supabase.removeChannel(channel);
};

import { supabase } from "./supabase";
import { formatCurrency } from "../utils/formatters";
import { formatAddress, formatOrderNumber, parseMoney, summarizeItems } from "../utils/orders";

const PAGE_SIZE = 1000;

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const fromOrderRow = (row) => {
  const itemsList = [...(row.order_items || [])]
    .sort((a, b) => a.id - b.id)
    .map((item) => ({
      id: item.id,
      productId: item.product_id,
      name: item.product_name,
      quantity: item.quantity,
      price: Number(item.unit_price),
      selectedExtras: item.extras,
      observations: item.observation,
    }));

  return {
    uid: row.id,
    id: formatOrderNumber(row.daily_number),
    trackingToken: row.tracking_token,
    customerId: row.customer_id,
    customer: row.customer_name,
    phone: row.customer_phone,
    type: row.type,
    tableNumber: row.table_number,
    address: formatAddress(row.type, row.address, row.table_number),
    paymentMethod: row.payment_method,
    changeFor: row.change_for === null ? null : formatCurrency(Number(row.change_for)),
    status: row.status,
    date: row.created_at,
    time: new Date(row.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    deliveryFee: Number(row.delivery_fee),
    discount: Number(row.discount),
    coupon: row.coupon_code,
    total: Number(row.total),
    observations: row.notes,
    archived: row.archived,
    itemsList,
    items: summarizeItems(itemsList),
  };
};

// O servidor recalcula tudo; "expected_total" serve para recusar preço desatualizado
export const toOrderPayload = (draft) => ({
  type: draft.type,
  payment_method: draft.paymentMethod,
  phone: draft.phone,
  table_number: draft.tableNumber,
  address: draft.addressFields,
  change_for: parseMoney(draft.changeFor),
  notes: draft.observations,
  coupon: draft.coupon,
  expected_total: Math.round(draft.total * 100) / 100,
  items: draft.itemsList.map((item) => ({
    product_id: item.id,
    quantity: item.quantity,
    extras: (item.selectedExtras || []).map(({ id, quantity }) => ({ id, quantity })),
    observation: item.observations || "",
  })),
});

export const createOrder = async (payload) => {
  const data = unwrap(await supabase.rpc("create_order", { payload }));
  return {
    uid: data.id,
    id: formatOrderNumber(data.daily_number),
    trackingToken: data.tracking_token,
    total: Number(data.total),
  };
};

// As regras de acesso decidem: a equipe recebe tudo, o cliente só os próprios
export const fetchOrders = async () => {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = unwrap(
      await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false })
        .range(from, from + PAGE_SIZE - 1),
    );
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows.map(fromOrderRow);
  }
};

export const patchOrderRow = async (uid, changes) =>
  unwrap(await supabase.from("orders").update(changes).eq("id", uid).select("id").single());

// Retorna null quando o link não corresponde a nenhum pedido
export const trackOrder = async (token) => {
  const { data, error } = await supabase.rpc("track_order", { token });
  if (error?.code === "22P02") return null; // link com formato inválido
  if (error) throw error;
  if (!data) return null;
  return {
    id: formatOrderNumber(data.daily_number),
    status: data.status,
    type: data.type,
    total: Number(data.total),
    date: data.created_at,
    itemsList: data.items,
  };
};

export const fetchCouponRate = async (code) =>
  Number(unwrap(await supabase.rpc("validate_coupon", { code_input: code })) || 0);

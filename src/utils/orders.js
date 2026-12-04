export const FINAL_STATUSES = ["Entregue", "Retirado", "Servido", "Cancelado"];

export const ORDER_TYPE_LABELS = {
  delivery: "Entrega",
  pickup: "Retirada",
  dine_in: "Mesa",
};

export const PAYMENT_LABELS = {
  pix: "PIX",
  credit: "Cartão",
  cash: "Dinheiro",
};

export const getNextStatus = (status, type) => {
  switch (status) {
    case "Recebido":
      return "Preparando";
    case "Preparando":
      return "Pronto";
    case "Pronto":
      if (type === "dine_in") return "Servido";
      return type === "delivery" ? "Saiu p/ Entrega" : "Pronto p/ Retirada";
    case "Saiu p/ Entrega":
      return "Entregue";
    case "Pronto p/ Retirada":
      return "Retirado";
    default:
      return null;
  }
};

// Data no fuso local (toISOString usa UTC e "vira o dia" às 21h no Brasil)
export const getLocalDateKey = (value = new Date()) => {
  const date = new Date(value);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

export const sumRevenue = (orders) =>
  orders
    .filter((order) => order.status !== "Cancelado")
    .reduce((total, order) => total + order.total, 0);

export const formatOrderNumber = (number) => `#${String(number).padStart(3, "0")}`;

export const summarizeItems = (items) =>
  items.map((item) => `${item.quantity}x ${item.name}`).join(", ");

export const formatAddress = (type, address, tableNumber) => {
  if (type === "dine_in") return `Mesa ${tableNumber}`;
  if (type !== "delivery" || !address) return "Retirada no Local";
  const { street, number, neighborhood, cep, complement } = address;
  return `${street}, ${number} - ${neighborhood} (${cep})${complement ? ` - ${complement}` : ""}`;
};

// "R$ 1.050,50" → 1050.5; vazio ou inválido → null
export const parseMoney = (input) => {
  let value = String(input ?? "").replace(/[^\d.,]/g, "");
  if (!value) return null;
  if (value.includes(",")) value = value.replace(/\./g, "").replace(",", ".");
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const getStepFromStatus = (status) => {
  if (status === "Preparando") return 2;
  if (status === "Pronto") return 3;
  if (!status || status === "Recebido" || status === "Cancelado") return 1;
  return 4;
};

// Pedidos aguardando preparo que ainda não eram conhecidos
export const findNewOrders = (knownIds, orders) =>
  orders.filter((order) => order.status === "Recebido" && !knownIds.has(order.uid));

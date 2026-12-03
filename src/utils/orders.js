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

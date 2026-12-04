export const EXTRAS_OPTIONS = [
  { id: "bbq", name: "Molho BBQ", price: 3.0, type: "sauce" },
  { id: "alho", name: "Molho de Alho", price: 3.0, type: "sauce" },
  { id: "rose", name: "Molho Rosé", price: 3.0, type: "sauce" },
  { id: "verde", name: "Molho Verde", price: 3.0, type: "sauce" },
  { id: "batata", name: "Batata Frita Média", price: 8.0, type: "side" },
  { id: "bacon", name: "Bacon Extra", price: 4.0, type: "addon" },
];

// Lê da descrição quantos molhos o produto inclui ("2 molhos", "um molho")
export const getFreeSauceCount = (description = "") => {
  const match = description.match(/(?:(\d+)|um|uma)\s*molho/i);
  if (!match) return 0;
  return match[1] ? parseInt(match[1], 10) : 1;
};

export const countSauces = (selectedExtras) =>
  Object.entries(selectedExtras).reduce((total, [id, qty]) => {
    const extra = EXTRAS_OPTIONS.find((e) => e.id === id);
    return extra?.type === "sauce" ? total + qty : total;
  }, 0);

// selectedExtras: { idDoAdicional: quantidade }
export const calculateUnitPrice = (product, selectedExtras) => {
  let total = product.price;
  let freeSauces = getFreeSauceCount(product.description);

  Object.entries(selectedExtras).forEach(([id, qty]) => {
    const extra = EXTRAS_OPTIONS.find((e) => e.id === id);
    if (!extra) return;

    let charged = qty;
    if (extra.type === "sauce") {
      const free = Math.min(freeSauces, qty);
      freeSauces -= free;
      charged -= free;
    }
    total += extra.price * charged;
  });

  return total;
};

// Atualiza o carrinho com os preços atuais e remove o que saiu do cardápio
export const repriceCart = (items, products) =>
  items.flatMap((item) => {
    const product = products.find((p) => String(p.id) === String(item.id));
    if (!product || product.available === false) return [];
    const extras = Object.fromEntries((item.selectedExtras || []).map((e) => [e.id, e.quantity]));
    return [{ ...item, name: product.name, price: calculateUnitPrice(product, extras) }];
  });

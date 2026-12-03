import React, { createContext, useContext, useState, useEffect } from "react";
import { v4 as uuidv4 } from "uuid";
import { readStorage } from "../utils/storage";
import { FINAL_STATUSES, getLocalDateKey } from "../utils/orders";

const ORDERS_KEY = "rooster_orders";
const SEQUENCE_KEY = "rooster_order_sequence";

const OrderContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useOrder = () => {
  return useContext(OrderContext);
};

// O "id" é a senha diária (#001) e se repete entre dias; o "uid" é a chave única.
const loadOrders = () =>
  readStorage(ORDERS_KEY, []).map((order, index) =>
    order.uid
      ? order
      : { ...order, uid: `legacy-${order.date || index}-${order.id}` },
  );

const generateOrderId = () => {
  const today = getLocalDateKey();
  const sequence = readStorage(SEQUENCE_KEY, null);
  const count = sequence?.date === today ? sequence.lastCount + 1 : 1;

  localStorage.setItem(
    SEQUENCE_KEY,
    JSON.stringify({ date: today, lastCount: count }),
  );

  return `#${String(count).padStart(3, "0")}`;
};

export const OrderProvider = ({ children }) => {
  const [orders, setOrders] = useState(loadOrders);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  // Sincroniza abas abertas no mesmo navegador (ex.: cliente e painel)
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === ORDERS_KEY) setOrders(loadOrders());
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const addOrder = (newOrder) => {
    const now = new Date();
    const orderWithId = {
      ...newOrder,
      uid: uuidv4(),
      id: generateOrderId(),
      status: "Recebido",
      time: now.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      date: now.toISOString(),
    };
    setOrders((prevOrders) => [orderWithId, ...prevOrders]);
    return orderWithId;
  };

  const patchOrder = (uid, changes) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.uid === uid ? { ...order, ...changes } : order,
      ),
    );
  };

  const updateOrderStatus = (uid, status) => patchOrder(uid, { status });
  // Cancelar e arquivar preservam o histórico usado no financeiro e nas métricas
  const cancelOrder = (uid) => patchOrder(uid, { status: "Cancelado" });
  const archiveOrder = (uid) => patchOrder(uid, { archived: true });

  const getActiveOrders = () => {
    return orders.filter((order) => !FINAL_STATUSES.includes(order.status));
  };

  const value = {
    orders,
    addOrder,
    updateOrderStatus,
    cancelOrder,
    archiveOrder,
    getActiveOrders,
  };

  return (
    <OrderContext.Provider value={value}>{children}</OrderContext.Provider>
  );
};

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { v4 as uuidv4 } from "uuid";
import { readStorage } from "../utils/storage";
import { FINAL_STATUSES, formatOrderNumber, getLocalDateKey } from "../utils/orders";
import { isRemote } from "../services/supabase";
import { watchTable } from "../services/catalogApi";
import { createOrder, fetchOrders, patchOrderRow, toOrderPayload } from "../services/orderApi";
import { useAuth } from "./AuthContext";

const ORDERS_KEY = "rooster_orders";
const SEQUENCE_KEY = "rooster_order_sequence";
// Rede de segurança caso o tempo real falhe sem avisar
const REFRESH_MS = 30000;

const OrderContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useOrder = () => {
  return useContext(OrderContext);
};

const buildValue = ({ orders, patchOrder, ...rest }) => ({
  orders,
  ...rest,
  updateOrderStatus: (uid, status) => patchOrder(uid, { status }),
  // Cancelar e arquivar preservam o histórico usado no financeiro e nas métricas
  cancelOrder: (uid) => patchOrder(uid, { status: "Cancelado" }),
  archiveOrder: (uid) => patchOrder(uid, { archived: true }),
  getActiveOrders: () => orders.filter((order) => !FINAL_STATUSES.includes(order.status)),
});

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

  return formatOrderNumber(count);
};

const LocalOrderProvider = ({ children }) => {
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
      trackingToken: uuidv4(),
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

  return (
    <OrderContext.Provider
      value={buildValue({ orders, isLoaded: true, loadError: false, addOrder, patchOrder })}
    >
      {children}
    </OrderContext.Provider>
  );
};

// Marca cada carga para que respostas antigas não sobrescrevam as novas
const createRequestTracker = () => {
  let latest = 0;
  return () => {
    const request = ++latest;
    return () => request === latest;
  };
};

const EMPTY = { userId: null, orders: [], isLoaded: false, loadError: false };

const RemoteOrderProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id || null;
  const [state, setState] = useState(EMPTY);
  const [startRequest] = useState(createRequestTracker);

  const reload = useCallback(() => {
    if (!userId) return Promise.resolve();
    const isLatest = startRequest();
    return fetchOrders().then(
      (orders) => {
        if (isLatest()) setState({ userId, orders, isLoaded: true, loadError: false });
      },
      (error) => {
        console.error("Falha ao carregar os pedidos", error);
        if (!isLatest()) return;
        setState((previous) =>
          previous.userId === userId ? { ...previous, loadError: true } : { ...EMPTY, userId, loadError: true },
        );
      },
    );
  }, [userId, startRequest]);

  useEffect(() => {
    if (!userId) return undefined;
    reload();
    const unwatch = watchTable("orders", reload);
    const timer = setInterval(reload, REFRESH_MS);
    return () => {
      clearInterval(timer);
      unwatch();
    };
  }, [userId, reload]);

  // Nunca mostra pedidos carregados para outra conta
  const current = userId && state.userId === userId ? state : EMPTY;

  const addOrder = async (draft) => {
    const created = await createOrder({ ...toOrderPayload(draft), request_id: draft.requestId });
    reload();
    return { ...created, status: "Recebido" };
  };

  const patchOrder = async (uid, changes) => {
    await patchOrderRow(uid, changes);
    await reload();
  };

  return (
    <OrderContext.Provider
      value={buildValue({
        orders: current.orders,
        isLoaded: current.isLoaded,
        loadError: current.loadError,
        addOrder,
        patchOrder,
      })}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const OrderProvider = (props) =>
  isRemote ? <RemoteOrderProvider {...props} /> : <LocalOrderProvider {...props} />;

import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { createAlertSound } from "../../utils/alertSound";
import { useOrder } from "../../contexts/OrderContext";
import {
  CheckCircle,
  Truck,
  AlertCircle,
  ShoppingBag,
  ChefHat,
  Utensils,
  ArrowRight,
  XCircle,
  Archive,
  Bell,
  BellOff,
} from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import {
  FINAL_STATUSES,
  ORDER_TYPE_LABELS,
  PAYMENT_LABELS,
  findNewOrders,
  getNextStatus,
  sumRevenue,
} from "../../utils/orders";
import "./OrderManager.css";

const columns = [
  {
    id: "received",
    title: "Recebidos",
    statuses: ["Recebido"],
    icon: <AlertCircle size={20} />,
    color: "#3b82f6",
  },
  {
    id: "preparing",
    title: "Em Preparo",
    statuses: ["Preparando"],
    icon: <ChefHat size={20} />,
    color: "#f59e0b",
  },
  {
    id: "ready",
    title: "Pronto / Em Rota",
    statuses: ["Pronto", "Saiu p/ Entrega", "Pronto p/ Retirada"],
    icon: <CheckCircle size={20} />,
    color: "#10b981",
  },
  {
    id: "done",
    title: "Finalizados",
    statuses: ["Entregue", "Retirado", "Servido"],
    icon: <Truck size={20} />,
    color: "#6b7280",
  },
];

const typeIcons = {
  delivery: <Truck size={12} />,
  pickup: <ShoppingBag size={12} />,
  dine_in: <Utensils size={12} />,
};

const OrderCard = ({ order, onAdvance, onCancel, onArchive }) => {
  const isFinal = FINAL_STATUSES.includes(order.status);
  const nextStatus = getNextStatus(order.status, order.type);

  return (
    <div className="order-card">
      <div className="order-header">
        <span className="order-id">{order.id}</span>
        <span className="order-time">
          {new Date(order.date).toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
          })}{" "}
          {order.time}
        </span>
      </div>

      <div className="order-customer">
        <strong>{order.customer}</strong>
        <span className={`order-type type-${order.type}`}>
          {typeIcons[order.type]}
          {ORDER_TYPE_LABELS[order.type] || order.type}
          {order.tableNumber ? ` ${order.tableNumber}` : ""}
        </span>
      </div>

      {order.itemsList?.length ? (
        <ul className="order-items">
          {order.itemsList.map((item) => (
            <li key={item.cartId || item.id}>
              <span>
                {item.quantity}x {item.name}
              </span>
              {item.selectedExtras?.length > 0 && (
                <small>
                  +{" "}
                  {item.selectedExtras
                    .map((extra) => `${extra.quantity}x ${extra.name}`)
                    .join(", ")}
                </small>
              )}
              {item.observations && (
                <small className="order-note">Obs: {item.observations}</small>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="order-items">{order.items}</p>
      )}

      <div className="order-details">
        {order.observations && (
          <p className="order-note">Obs. do pedido: {order.observations}</p>
        )}
        {order.type === "delivery" && <p>{order.address}</p>}
        {order.phone && <p>Tel: {order.phone}</p>}
        {order.paymentMethod && (
          <p>
            Pagamento: {PAYMENT_LABELS[order.paymentMethod]}
            {order.changeFor ? ` (troco para ${order.changeFor})` : ""}
          </p>
        )}
      </div>

      <div className="order-footer">
        <span className="order-total">{formatCurrency(order.total)}</span>
        <div className="order-actions">
          {nextStatus && (
            <button
              className="action-btn btn-advance"
              onClick={() => onAdvance(order.uid, nextStatus)}
              title={`Avançar para: ${nextStatus}`}
              aria-label={`Avançar para: ${nextStatus}`}
            >
              <ArrowRight size={16} />
            </button>
          )}
          <button
            className="action-btn btn-delete"
            onClick={() => (isFinal ? onArchive(order) : onCancel(order))}
            title={isFinal ? "Arquivar" : "Cancelar"}
            aria-label={isFinal ? "Arquivar pedido" : "Cancelar pedido"}
          >
            {isFinal ? <Archive size={16} /> : <XCircle size={16} />}
          </button>
        </div>
      </div>
      <div className="status-badge-small">{order.status}</div>
    </div>
  );
};

const OrderManager = () => {
  const { orders, isLoaded, loadError, updateOrderStatus, cancelOrder, archiveOrder, getActiveOrders } =
    useOrder();
  const [soundOn, setSoundOn] = useState(false);
  const sound = useRef(null);
  const knownIds = useRef(null);

  // Avisa só o que chegar depois da primeira carga
  useEffect(() => {
    if (!isLoaded) return;
    if (knownIds.current) {
      const arrived = findNewOrders(knownIds.current, orders);
      if (arrived.length) {
        arrived.forEach((order) => toast(`Novo pedido ${order.id} - ${order.customer}`, { icon: "🔔" }));
        sound.current?.play();
      }
    }
    knownIds.current = new Set(orders.map((order) => order.uid));
  }, [orders, isLoaded]);

  // O navegador só libera áudio depois de um clique
  const toggleSound = () => {
    if (soundOn) {
      sound.current?.close();
      sound.current = null;
    } else {
      sound.current = createAlertSound();
      sound.current?.play();
      if (!sound.current) return toast.error("Este navegador não permite o alerta sonoro.");
    }
    setSoundOn(!soundOn);
  };

  useEffect(() => () => sound.current?.close(), []);

  const run = async (action) => {
    try {
      await action();
    } catch (error) {
      console.error("Falha ao atualizar o pedido", error);
      toast.error(error.code === "P0001" ? error.message : "Não foi possível atualizar o pedido.");
    }
  };

  const handleCancel = (order) => {
    if (window.confirm(`Cancelar o pedido ${order.id} de ${order.customer}?`)) {
      run(() => cancelOrder(order.uid));
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard de Pedidos</h1>
          <p>Gerencie o fluxo de produção e entrega</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={toggleSound} aria-pressed={soundOn}>
            {soundOn ? <Bell size={16} /> : <BellOff size={16} />}{" "}
            {soundOn ? "Alerta sonoro ligado" : "Ativar alerta sonoro"}
          </button>
          {loadError && <p role="alert">Sem conexão com o servidor. A lista pode estar desatualizada.</p>}
        </div>
        <div className="stats-container">
          <div className="stat-card">
            <span className="stat-label">Pedidos Ativos</span>
            <span className="stat-value">{getActiveOrders().length}</span>
          </div>
          <div className="stat-card">
            <span className="stat-label">Receita Total</span>
            <span className="stat-value">
              {formatCurrency(sumRevenue(orders))}
            </span>
          </div>
        </div>
      </div>

      <div className="kanban-board">
        {columns.map((col) => {
          const columnOrders = orders.filter(
            (order) => !order.archived && col.statuses.includes(order.status),
          );

          return (
            <div key={col.id} className="kanban-column">
              <div
                className="column-header"
                style={{ borderBottomColor: col.color }}
              >
                <div className="column-title">
                  {col.icon}
                  <span>{col.title}</span>
                </div>
                <span className="column-count">{columnOrders.length}</span>
              </div>

              <div className="column-content">
                {columnOrders.map((order) => (
                  <OrderCard
                    key={order.uid}
                    order={order}
                    onAdvance={(uid, status) => run(() => updateOrderStatus(uid, status))}
                    onCancel={handleCancel}
                    onArchive={(item) => run(() => archiveOrder(item.uid))}
                  />
                ))}
                {columnOrders.length === 0 && (
                  <div className="empty-column">Sem pedidos</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default OrderManager;

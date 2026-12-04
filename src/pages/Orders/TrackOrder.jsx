import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useOrder } from "../../contexts/OrderContext";
import OrderTracker from "../../components/order/OrderTracker";
import { isRemote } from "../../services/supabase";
import { trackOrder } from "../../services/orderApi";
import { formatCurrency } from "../../utils/formatters";
import { FINAL_STATUSES, getStepFromStatus } from "../../utils/orders";
import "./Orders.css";

const POLL_MS = 10000;

const OrderStatus = ({ order, isLoading, failed }) => (
  <div className="container orders-page">
    <div className="order-box">
      {order ? (
        <>
          <h1>Pedido {order.id}</h1>
          <p>{new Date(order.date).toLocaleString("pt-BR")}</p>
          <p role="status">
            <strong>{order.status}</strong>
          </p>
          {order.status !== "Cancelado" && (
            <OrderTracker orderType={order.type} currentStep={getStepFromStatus(order.status)} />
          )}
          <ul>
            {order.itemsList?.map((item, index) => (
              <li key={index}>
                {item.quantity}x {item.name}
              </li>
            ))}
          </ul>
          <p>Total: {formatCurrency(order.total)}</p>
          {failed && <p role="alert">Sem conexão. Tentando atualizar...</p>}
        </>
      ) : (
        <p role="status">
          {isLoading ? "Carregando o pedido..." : failed ? "Sem conexão. Tentando de novo..." : "Pedido não encontrado."}
        </p>
      )}
      <Link to="/catalogo" className="btn btn-secondary">
        Ver Cardápio
      </Link>
    </div>
  </div>
);

// No modo local o link só funciona no navegador que fez o pedido
const LocalTrackOrder = ({ token }) => {
  const { orders } = useOrder();
  return <OrderStatus order={orders.find((o) => o.trackingToken === token)} />;
};

const RemoteTrackOrder = ({ token }) => {
  const [state, setState] = useState({ order: null, isLoading: true, failed: false });

  useEffect(() => {
    let active = true;
    let timer;
    const load = async () => {
      let done = false;
      try {
        const order = await trackOrder(token);
        if (!active) return;
        setState({ order, isLoading: false, failed: false });
        done = !order || FINAL_STATUSES.includes(order.status);
      } catch (error) {
        console.error("Falha ao acompanhar o pedido", error);
        if (!active) return;
        setState((previous) => ({ ...previous, isLoading: false, failed: true }));
      }
      if (!done) timer = setTimeout(load, POLL_MS);
    };
    load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [token]);

  return <OrderStatus {...state} />;
};

const TrackOrder = () => {
  const { token } = useParams();
  const View = isRemote ? RemoteTrackOrder : LocalTrackOrder;
  return <View key={token} token={token} />;
};

export default TrackOrder;

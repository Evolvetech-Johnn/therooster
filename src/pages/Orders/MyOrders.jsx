import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useOrder } from "../../contexts/OrderContext";
import { formatCurrency } from "../../utils/formatters";
import "./Orders.css";

const MyOrders = () => {
  const { user } = useAuth();
  const { orders, isLoaded, loadError } = useOrder();
  // A equipe enxerga todos os pedidos; aqui aparecem só os da própria conta
  const mine = orders.filter((order) => order.customerId === user.id);

  return (
    <div className="container orders-page">
      <h1>Meus Pedidos</h1>
      {loadError && <p role="alert">Não foi possível atualizar a lista.</p>}
      {mine.length === 0 ? (
        <p>{isLoaded ? "Você ainda não fez pedidos." : loadError ? "" : "Carregando..."}</p>
      ) : (
        <ul className="orders-list">
          {mine.map((order) => (
            <li key={order.uid} className="order-box">
              <strong>
                {order.id} · {new Date(order.date).toLocaleDateString("pt-BR")}
              </strong>
              <span>{order.items}</span>
              <span>
                {order.status} · {formatCurrency(order.total)}
              </span>
              {order.trackingToken && <Link to={`/pedido/${order.trackingToken}`}>Acompanhar</Link>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyOrders;

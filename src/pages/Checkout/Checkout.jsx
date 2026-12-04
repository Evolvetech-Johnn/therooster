import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import {
  CreditCard,
  Banknote,
  QrCode,
  Truck,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useOrder } from "../../contexts/OrderContext";
import { useStore } from "../../contexts/StoreContext";
import { useProducts } from "../../contexts/ProductContext";
import { repriceCart } from "../../utils/pricing";
import { formatAddress, getStepFromStatus, parseMoney, summarizeItems } from "../../utils/orders";
import { formatCurrency } from "../../utils/formatters";
import OrderTracker from "../../components/order/OrderTracker";
import { STORE_INFO } from "../../config/storeInfo";
import { maskCep, maskPhone } from "../../utils/masks";
import "./Checkout.css";
import toast from "react-hot-toast";

const Checkout = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { cartItems, subtotal, discount, coupon, clearCart, replaceItems, refreshCoupon } = useCart();
  const { products } = useProducts();
  const { addOrder, orders } = useOrder();
  const { storeConfig } = useStore();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("pix");
  const [orderType, setOrderType] = useState("delivery"); // 'delivery' or 'pickup'
  const [createdOrder, setCreatedOrder] = useState(null);
  // Reenviar o mesmo pedido usa o mesmo identificador, para não duplicar
  const lastRequest = useRef({ key: "", id: "" });

  // Form States
  const [phoneInput, setPhone] = useState(null);
  const phone = phoneInput ?? user?.phone ?? "";
  const [address, setAddress] = useState({
    cep: "",
    street: "",
    number: "",
    neighborhood: "",
    complement: "",
    city: STORE_INFO.city, // Área de entrega atual
    state: STORE_INFO.state,
  });
  const [changeFor, setChangeFor] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [orderObservations, setOrderObservations] = useState("");

  const isOpen = storeConfig?.isOpen ?? true;

  useEffect(() => {
    if (isLoading) return; // sessão ainda sendo restaurada
    if (!isAuthenticated) {
      toast.error("Faça login para continuar");
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    if (cartItems.length === 0 && !success) {
      toast("Seu carrinho está vazio");
      navigate("/catalogo");
    }
  }, [isLoading, isAuthenticated, cartItems, navigate, success]);

  // A confirmação aparece no topo; o botão de envio fica no fim da página
  useEffect(() => {
    if (success) window.scrollTo(0, 0);
  }, [success]);

  const deliveryFee =
    orderType === "delivery" ? (storeConfig?.deliveryFee ?? 5.0) : 0;
  const total = subtotal - discount + deliveryFee;
  const belowMinimum = orderType === "delivery" && subtotal < (storeConfig?.minOrder ?? 0);

  // Input Masking
  const handlePhoneChange = (e) => setPhone(maskPhone(e.target.value));

  const handleCepChange = (e) =>
    setAddress({ ...address, cep: maskCep(e.target.value) });

  const handleFinishOrder = async (e) => {
    e.preventDefault();

    if (!isOpen) {
      toast.error("Desculpe, a loja está fechada no momento.");
      return;
    }

    // Validation
    if (!phone || phone.length < 14) {
      // (11) 91234-5678 is 15 chars, (11) 1234-5678 is 14 chars
      toast.error("Por favor, informe um telefone válido.");
      return;
    }

    if (orderType === "delivery") {
      if (
        !address.street ||
        !address.number ||
        !address.neighborhood ||
        !address.cep
      ) {
        toast.error(
          "Por favor, preencha todos os campos obrigatórios do endereço.",
        );
        return;
      }
    }

    if (orderType === "dine_in" && !tableNumber) {
      toast.error("Por favor, informe o número da mesa.");
      return;
    }

    if (belowMinimum) {
      toast.error(`Pedido mínimo para entrega: ${formatCurrency(storeConfig.minOrder)}`);
      return;
    }

    if (paymentMethod === "cash" && changeFor.trim()) {
      const amount = parseMoney(changeFor);
      if (amount === null || amount < total) {
        toast.error("Informe um valor para troco igual ou maior que o total.");
        return;
      }
    }

    const draft = {
      customerId: user.id,
      customer: user.name || "Cliente",
      phone,
      items: summarizeItems(cartItems),
      itemsList: cartItems,
      total,
      type: orderType,
      tableNumber: orderType === "dine_in" ? tableNumber : null,
      paymentMethod,
      changeFor: paymentMethod === "cash" ? changeFor : null,
      observations: orderObservations,
      addressFields: orderType === "delivery" ? address : null,
      address: formatAddress(orderType, address, tableNumber),
      deliveryFee,
      coupon: coupon || null,
      discount,
    };
    const key = JSON.stringify(draft);
    if (lastRequest.current.key !== key) lastRequest.current = { key, id: uuidv4() };

    setLoading(true);
    try {
      const created = await addOrder({ ...draft, requestId: lastRequest.current.id });
      setCreatedOrder(created);
      setSuccess(true);
      clearCart({ silent: true });
      toast.success("Pedido realizado com sucesso!");
    } catch (error) {
      console.error("Falha ao enviar o pedido", error);
      if (error.code === "RT001") {
        replaceItems(repriceCart(cartItems, products));
        refreshCoupon(coupon);
      }
      // Mensagens escritas pelo servidor para o cliente; o resto é falha técnica
      toast.error(
        ["P0001", "RT001"].includes(error.code)
          ? error.message
          : "Não foi possível enviar o pedido. Verifique a conexão e tente de novo.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Status em tempo real quando o pedido já está na lista
  const currentOrder = createdOrder
    ? orders.find((o) => o.uid === createdOrder.uid) || createdOrder
    : null;

  const currentStep = getStepFromStatus(currentOrder?.status);

  if (success) {
    return (
      <div className="container checkout-page success-view">
        <div className="success-card">
          <div className="success-icon">🎉</div>
          <h2>Pedido Confirmado!</h2>
          <p>Obrigado pela sua compra, {user?.name}.</p>
          <p>
            {currentOrder?.status === "Cancelado"
              ? "Este pedido foi cancelado. Fale com a loja."
              : "Seu pedido está sendo preparado com carinho."}
          </p>
          <p className="order-id-display">
            Pedido: <strong>{currentOrder?.id}</strong>
          </p>

          <OrderTracker orderType={orderType} currentStep={currentStep} />

          {currentOrder?.trackingToken && (
            <p>
              <Link to={`/pedido/${currentOrder.trackingToken}`}>
                Link para acompanhar este pedido
              </Link>
            </p>
          )}

          <div className="success-actions">
            <button
              className="btn btn-secondary"
              onClick={() => navigate("/catalogo")}
            >
              Fazer Novo Pedido
            </button>
            <button className="btn btn-primary" onClick={() => navigate("/")}>
              Voltar ao Início
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container checkout-page">
      <h1>Finalizar Pedido</h1>
      <div className="checkout-content">
        <form className="checkout-form" onSubmit={handleFinishOrder}>
          {/* Contact Info */}
          <section className="form-section">
            <h3>Contato</h3>
            <div className="form-group">
              <label>Telefone / WhatsApp</label>
              <input
                type="text"
                placeholder="(11) 99999-9999"
                value={phone}
                onChange={handlePhoneChange}
                maxLength={15}
                required
              />
            </div>
          </section>

          <section className="form-section">
            <h3>Tipo de Pedido</h3>
            <div className="order-type-grid">
              <div
                className={`payment-card ${orderType === "delivery" ? "selected" : ""}`}
                onClick={() => setOrderType("delivery")}
              >
                <Truck size={32} />
                <span>Entrega</span>
              </div>
              <div
                className={`payment-card ${orderType === "pickup" ? "selected" : ""}`}
                onClick={() => setOrderType("pickup")}
              >
                <ShoppingBag size={32} />
                <span>Retirada</span>
              </div>
              <div
                className={`payment-card ${orderType === "dine_in" ? "selected" : ""}`}
                onClick={() => setOrderType("dine_in")}
              >
                <Utensils size={32} />
                <span>Mesa</span>
              </div>
            </div>
          </section>

          {orderType === "dine_in" && (
            <section className="form-section">
              <h3>Informações da Mesa</h3>
              <div className="form-group">
                <label>Número da Mesa</label>
                <input
                  type="text"
                  placeholder="Ex: 05"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  required
                />
              </div>
            </section>
          )}

          {orderType === "delivery" && (
            <section className="form-section">
              <h3>Endereço de Entrega</h3>
              <div className="form-row">
                <div className="form-group" style={{ flex: "1" }}>
                  <label>CEP</label>
                  <input
                    type="text"
                    placeholder="00000-000"
                    value={address.cep}
                    onChange={handleCepChange}
                    maxLength={9}
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: "2" }}>
                  <label>Cidade</label>
                  <input type="text" value={address.city} disabled />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: "3" }}>
                  <label>Rua</label>
                  <input
                    type="text"
                    placeholder="Nome da rua"
                    value={address.street}
                    onChange={(e) =>
                      setAddress({ ...address, street: e.target.value })
                    }
                    required
                  />
                </div>
                <div className="form-group" style={{ flex: "1" }}>
                  <label>Número</label>
                  <input
                    type="text"
                    placeholder="123"
                    value={address.number}
                    onChange={(e) =>
                      setAddress({ ...address, number: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group" style={{ flex: "1" }}>
                  <label>Bairro</label>
                  <input
                    type="text"
                    placeholder="Bairro"
                    value={address.neighborhood}
                    onChange={(e) =>
                      setAddress({ ...address, neighborhood: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Complemento (Opcional)</label>
                <input
                  type="text"
                  placeholder="Apto, Bloco, Ponto de referência"
                  value={address.complement}
                  onChange={(e) =>
                    setAddress({ ...address, complement: e.target.value })
                  }
                />
              </div>
            </section>
          )}

          {orderType === "pickup" && (
            <section className="form-section">
              <h3>Retirada no Balcão</h3>
              <div className="pickup-info">
                {STORE_INFO.address && (
                  <p>
                    <strong>Endereço:</strong> {STORE_INFO.address}
                  </p>
                )}
                <p>
                  Seu pedido estará pronto em aproximadamente{" "}
                  {storeConfig?.waitTime || "30-40 min"}.
                </p>
              </div>
            </section>
          )}

          <section className="form-section">
            <h3>Pagamento</h3>
            <div className="payment-grid">
              <div
                className={`payment-card ${paymentMethod === "pix" ? "selected" : ""}`}
                onClick={() => setPaymentMethod("pix")}
              >
                <QrCode size={32} />
                <span>PIX</span>
              </div>
              <div
                className={`payment-card ${paymentMethod === "credit" ? "selected" : ""}`}
                onClick={() => setPaymentMethod("credit")}
              >
                <CreditCard size={32} />
                <span>Cartão</span>
              </div>
              <div
                className={`payment-card ${paymentMethod === "cash" ? "selected" : ""}`}
                onClick={() => setPaymentMethod("cash")}
              >
                <Banknote size={32} />
                <span>Dinheiro</span>
              </div>
            </div>

            {paymentMethod === "pix" && (
              <div
                className="payment-info-box"
                style={{
                  marginTop: "1rem",
                  padding: "1rem",
                  background: "var(--bg-input)",
                  borderRadius: "var(--radius-md)",
                }}
              >
                {STORE_INFO.pixKey && (
                  <p style={{ marginBottom: "0.5rem", fontWeight: "bold" }}>
                    Chave PIX: {STORE_INFO.pixKey}
                  </p>
                )}
                <small>O pagamento será confirmado na entrega/retirada.</small>
              </div>
            )}

            {paymentMethod === "cash" && (
              <div className="form-group" style={{ marginTop: "1rem" }}>
                <label>Troco para quanto? (Deixe vazio se não precisar)</label>
                <input
                  type="text"
                  placeholder="R$ 50,00"
                  value={changeFor}
                  onChange={(e) => setChangeFor(e.target.value)}
                />
              </div>
            )}
          </section>

          <section className="form-section">
            <h3>Observações do Pedido</h3>
            <div className="form-group">
              <label>Alguma observação geral para o pedido?</label>
              <textarea
                className="observations-input"
                placeholder="Ex: Campainha não funciona, deixar na portaria, etc."
                value={orderObservations}
                onChange={(e) => setOrderObservations(e.target.value)}
                rows={3}
                style={{
                  width: "100%",
                  padding: "0.8rem",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-color)",
                  background: "var(--bg-input)",
                  color: "var(--text-main)",
                  fontFamily: "inherit",
                  resize: "vertical",
                }}
              />
            </div>
          </section>

          <div className="order-summary-mini">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="summary-row">
                <span>Desconto ({coupon})</span>
                <span>- {formatCurrency(discount)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Entrega</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
            <div className="summary-row total">
              <span>Total a pagar</span>
              <strong>{formatCurrency(total)}</strong>
            </div>
          </div>

          {belowMinimum && (
            <p role="alert">
              Pedido mínimo para entrega: {formatCurrency(storeConfig.minOrder)}
            </p>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full btn-lg"
            disabled={loading}
          >
            {loading ? "Processando..." : "Confirmar Pedido"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Checkout;

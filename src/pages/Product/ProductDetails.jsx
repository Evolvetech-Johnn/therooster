import React, { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Minus, Plus, ArrowLeft } from "lucide-react";
import { useCart } from "../../contexts/CartContext";
import { useProducts } from "../../contexts/ProductContext";
import { formatCurrency } from "../../utils/formatters";
import {
  EXTRAS_OPTIONS,
  calculateUnitPrice,
  countSauces,
  getFreeSauceCount,
} from "../../utils/pricing";
import "./ProductDetails.css";

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { getProductById } = useProducts();
  const [quantity, setQuantity] = useState(1);
  const [selectedExtras, setSelectedExtras] = useState({}); // { id: quantity }
  const [observations, setObservations] = useState("");

  const product = useMemo(() => {
    return getProductById(id);
  }, [id, getProductById]);

  useEffect(() => {
    if (!product) {
      navigate("/catalogo");
    }
  }, [product, navigate]);

  const maxFreeSauces = product ? getFreeSauceCount(product.description) : 0;

  const handleExtraChange = (extraId, delta) => {
    setSelectedExtras((prev) => {
      const currentQty = prev[extraId] || 0;
      const newQty = Math.max(0, currentQty + delta);

      if (newQty === 0) {
        const { [extraId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [extraId]: newQty };
    });
  };

  const currentPrice = product
    ? calculateUnitPrice(product, selectedExtras)
    : 0;

  const handleAddToCart = () => {
    if (!product) return;

    // Transform selectedExtras map to array for cart
    const extrasList = [];
    Object.entries(selectedExtras).forEach(([id, qty]) => {
      const extra = EXTRAS_OPTIONS.find((e) => e.id === id);
      if (extra) {
        extrasList.push({ ...extra, quantity: qty });
      }
    });

    const finalProduct = {
      ...product,
      // Create unique cartId based on ID + Extras + Observations
      cartId: `${product.id}-${JSON.stringify(selectedExtras)}-${observations.trim()}`,
      selectedExtras: extrasList,
      observations: observations.trim(),
      price: currentPrice,
    };

    addToCart(finalProduct, quantity);
    navigate("/carrinho");
  };

  if (!product)
    return (
      <div className="container" style={{ padding: "2rem" }}>
        Carregando...
      </div>
    );

  const totalSelectedSauces = countSauces(selectedExtras);

  return (
    <div className="container product-page">
      <button className="back-btn" onClick={() => navigate(-1)}>
        <ArrowLeft size={24} /> Voltar
      </button>

      <div className="product-layout">
        <div className="product-img-large">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="product-details-content">
          <h1>{product.name}</h1>
          <p className="product-desc-large">{product.description}</p>
          <h2 className="product-price-large">
            {formatCurrency(currentPrice)}
          </h2>

          {/* Observations Section */}
          <div className="observations-section">
            <h3>Observações do Pedido</h3>
            <textarea
              className="observations-input"
              placeholder="Ex: Tirar a cebola, sem mostarda, ponto da carne..."
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              rows={3}
            />
          </div>

          {/* Extras Section - HIDDEN for BEBIDAS */}
          {product.category !== "bebidas" && (
            <div className="extras-section">
              <h3>
                Adicionar Extras{" "}
                {maxFreeSauces > 0 && (
                  <span className="highlight-free">
                    ({Math.max(0, maxFreeSauces - totalSelectedSauces)} Molhos
                    Restantes Grátis)
                  </span>
                )}
              </h3>
              <div className="extras-list">
                {EXTRAS_OPTIONS.map((extra) => {
                  const qty = selectedExtras[extra.id] || 0;
                  return (
                    <div
                      key={extra.id}
                      className={`extra-item ${qty > 0 ? "active" : ""}`}
                    >
                      <div className="extra-info">
                        <span className="extra-name">{extra.name}</span>
                        <span className="extra-price">
                          + {formatCurrency(extra.price)}
                        </span>
                      </div>

                      <div className="extra-controls">
                        <button
                          className="qty-btn-sm"
                          onClick={() => handleExtraChange(extra.id, -1)}
                          disabled={qty === 0}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="extra-qty">{qty}</span>
                        <button
                          className="qty-btn-sm"
                          onClick={() => handleExtraChange(extra.id, 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="product-actions">
            <div className="quantity-selector">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                <Minus size={20} />
              </button>
              <span>{quantity}</span>
              <button onClick={() => setQuantity(quantity + 1)}>
                <Plus size={20} />
              </button>
            </div>
            <button className="add-to-cart-btn" onClick={handleAddToCart}>
              Adicionar • {formatCurrency(currentPrice * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;

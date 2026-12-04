import React, { createContext, useState, useEffect, useContext, useCallback } from "react";
import toast from "react-hot-toast";
import { readStorage } from "../utils/storage";
import { refreshSeedImage } from "../utils/productImages";
import { isRemote } from "../services/supabase";
import { fetchCouponRate } from "../services/orderApi";

// No modo servidor os cupons vêm do banco; esta lista vale só no modo local
const LOCAL_COUPONS = { ROOSTER10: 0.1 };
const NO_COUPON = { code: "", rate: 0 };

const getCouponRate = async (code) =>
  isRemote ? fetchCouponRate(code) : LOCAL_COUPONS[code] || 0;

const readSavedCoupon = () => {
  const code = readStorage("theRoosterCoupon", "");
  if (!code) return NO_COUPON;
  if (isRemote) return { code, rate: 0 };
  return LOCAL_COUPONS[code] ? { code, rate: LOCAL_COUPONS[code] } : NO_COUPON;
};

const CartContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  return useContext(CartContext);
};

export const CartProvider = ({ children }) => {
  /* Safe initialization with validation */
  const [cartItems, setCartItems] = useState(() =>
    readStorage("theRoosterCart", [])
      .filter(
        (item) =>
          item &&
          (item.id || item.cartId) &&
          typeof item.price === "number" &&
          typeof item.quantity === "number",
      )
      .map(refreshSeedImage),
  );

  const [coupon, setCoupon] = useState(readSavedCoupon);

  // Confirma no servidor o cupom guardado de uma visita anterior
  const refreshCoupon = useCallback((code) => {
    if (!code) return Promise.resolve();
    return getCouponRate(code).then(
      (rate) =>
        setCoupon((current) => {
          if (current.code !== code) return current;
          return rate > 0 ? { code, rate } : NO_COUPON;
        }),
      (error) => console.error("Falha ao validar o cupom", error),
    );
  }, []);

  useEffect(() => {
    if (isRemote) refreshCoupon(readStorage("theRoosterCoupon", ""));
  }, [refreshCoupon]);

  useEffect(() => {
    try {
      localStorage.setItem("theRoosterCart", JSON.stringify(cartItems));
      localStorage.setItem("theRoosterCoupon", JSON.stringify(coupon.code));
    } catch (error) {
      console.error("Failed to save cart to localStorage", error);
    }
  }, [cartItems, coupon]);

  const addToCart = (product, quantity = 1) => {
    const lookupId = product.cartId || product.id;
    const existingItem = cartItems.find(
      (item) => (item.cartId || item.id) === lookupId,
    );

    if (existingItem) {
      toast.success(`Quantidade atualizada: ${product.name}`);
    } else {
      toast.success(`${product.name} adicionado ao carrinho! 🍗`);
    }

    setCartItems((prevItems) => {
      const existingItemIndex = prevItems.findIndex(
        (item) => (item.cartId || item.id) === lookupId,
      );

      if (existingItemIndex > -1) {
        const newItems = [...prevItems];
        newItems[existingItemIndex] = {
          ...newItems[existingItemIndex],
          quantity: newItems[existingItemIndex].quantity + quantity,
        };
        return newItems;
      } else {
        return [...prevItems, { ...product, quantity }];
      }
    });
  };

  const removeFromCart = (productId) => {
    const itemToRemove = cartItems.find(
      (item) => (item.cartId || item.id) === productId,
    );
    if (itemToRemove) {
      toast.error(`${itemToRemove.name} removido.`);
    }

    setCartItems((prevItems) => {
      return prevItems.filter((item) => (item.cartId || item.id) !== productId);
    });
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        (item.cartId || item.id) === productId ? { ...item, quantity } : item,
      ),
    );
  };

  const clearCart = ({ silent = false } = {}) => {
    setCartItems([]);
    setCoupon(NO_COUPON);
    if (!silent) toast.success("Carrinho esvaziado.");
  };

  const applyCoupon = async (input) => {
    const code = input.trim().toUpperCase();
    const rate = await getCouponRate(code);
    setCoupon(rate > 0 ? { code, rate } : NO_COUPON);
    return rate > 0;
  };

  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const totalItems = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  // Derivado do subtotal para acompanhar mudanças no carrinho
  const discount = Math.round(subtotal * coupon.rate * 100) / 100;

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    coupon: coupon.rate > 0 ? coupon.code : "",
    applyCoupon,
    refreshCoupon,
    replaceItems: setCartItems,
    discount,
    subtotal,
    totalItems,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

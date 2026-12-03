import React, { createContext, useState, useEffect, useContext } from "react";
import toast from "react-hot-toast";
import { readStorage } from "../utils/storage";
import { refreshSeedImage } from "../utils/productImages";

const COUPONS = { ROOSTER10: 0.1 };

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

  const [coupon, setCoupon] = useState(() => {
    const saved = readStorage("theRoosterCoupon", "");
    return COUPONS[saved] ? saved : "";
  });

  useEffect(() => {
    try {
      localStorage.setItem("theRoosterCart", JSON.stringify(cartItems));
      localStorage.setItem("theRoosterCoupon", JSON.stringify(coupon));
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
    setCoupon("");
    if (!silent) toast.success("Carrinho esvaziado.");
  };

  const applyCoupon = (code) => {
    const normalized = code.trim().toUpperCase();
    const isValid = Boolean(COUPONS[normalized]);
    setCoupon(isValid ? normalized : "");
    return isValid;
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
  const discount = Math.round(subtotal * (COUPONS[coupon] || 0) * 100) / 100;

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    coupon,
    applyCoupon,
    discount,
    subtotal,
    totalItems,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "../contexts/AuthContext";
import { CartProvider, useCart } from "../contexts/CartContext";
import { OrderProvider, useOrder } from "../contexts/OrderContext";
import { ProductProvider, useProducts } from "../contexts/ProductContext";

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("carrinho", () => {
  it("recalcula o desconto do cupom quando o carrinho muda", () => {
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });
    const item = { id: 1, name: "Balde", price: 100 };

    act(() => result.current.addToCart(item));
    act(() => {
      result.current.applyCoupon(" rooster10 ");
    });
    expect(result.current.discount).toBe(10);

    act(() => result.current.updateQuantity(1, 3));
    expect(result.current.discount).toBe(30);

    act(() => result.current.clearCart({ silent: true }));
    expect(result.current.coupon).toBe("");
  });
});

describe("cardápio", () => {
  it("edita um produto pelo id em texto vindo da URL", async () => {
    const { result } = renderHook(() => useProducts(), { wrapper: ProductProvider });

    await act(() => result.current.updateProduct("4", { price: 40 }));
    expect(result.current.getProductById(4).price).toBe(40);

    await act(() => result.current.deleteProduct("4"));
    expect(result.current.getProductById(4)).toBeUndefined();
  });
});

describe("pedidos", () => {
  it("repete a senha em outro dia sem misturar os pedidos", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useOrder(), { wrapper: OrderProvider });
    let first;
    let second;

    vi.setSystemTime(new Date(2026, 11, 1, 20, 0));
    act(() => {
      first = result.current.addOrder({ total: 10 });
    });
    vi.setSystemTime(new Date(2026, 11, 2, 20, 0));
    act(() => {
      second = result.current.addOrder({ total: 20 });
    });

    expect([first.id, second.id]).toEqual(["#001", "#001"]);
    expect(first.uid).not.toBe(second.uid);

    act(() => result.current.cancelOrder(first.uid));
    expect(result.current.orders.map((o) => o.status)).toEqual([
      "Recebido",
      "Cancelado",
    ]);
  });
});

describe("cadastro", () => {
  it("não grava a senha no navegador", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await act(async () => {
      const pending = result.current.register({
        name: "Teste",
        password: "valor-de-teste",
        confirmPassword: "valor-de-teste",
      });
      await vi.runAllTimersAsync();
      await pending;
    });

    expect(localStorage.getItem("theRoosterUser")).not.toContain("valor-de-teste");
  });
});

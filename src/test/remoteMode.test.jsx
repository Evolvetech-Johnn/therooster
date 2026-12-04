// Modo servidor com o supabase-js real e a rede simulada
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const requests = [];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const product = {
  id: 4,
  name: "Rooster Chicken",
  description: "",
  price: "33.50",
  original_price: null,
  category_id: "lanches",
  image_url: null,
  is_best_seller: false,
  available: true,
};

const authUser = { id: "u-1", email: "pessoa@teste.local" };

const fakeFetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  const method = init.method || "GET";
  requests.push({ method, path: url.pathname, body: init.body });

  if (url.pathname === "/auth/v1/token") {
    return json({ access_token: "t", refresh_token: "r", expires_in: 3600, token_type: "bearer", user: authUser });
  }
  if (url.pathname === "/rest/v1/profiles") return json([{ name: "Pessoa", phone: "", role: "attendant" }]);
  if (url.pathname === "/rest/v1/categories") return json([{ id: "lanches", name: "Lanches" }]);
  if (url.pathname === "/rest/v1/products") {
    // Simula as regras de acesso: nenhuma linha é alterada
    if (method === "PATCH") {
      return json({ code: "PGRST116", message: "0 rows" }, 406);
    }
    return json([product]);
  }
  return json({}, 404);
};

// O tempo real não faz parte deste teste
class FakeWebSocket {
  readyState = 0;
  send() {}
  close() {}
}

let ProductContext;
let AuthContext;

beforeAll(async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "http://supabase.teste");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "chave-de-teste");
  vi.stubGlobal("fetch", fakeFetch);
  vi.stubGlobal("WebSocket", FakeWebSocket);
  vi.resetModules();
  ProductContext = await import("../contexts/ProductContext");
  AuthContext = await import("../contexts/AuthContext");
});

afterEach(cleanup);
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("modo servidor", () => {
  it("carrega o cardápio do servidor e avisa quando a gravação é recusada", async () => {
    const { result } = renderHook(() => ProductContext.useProducts(), {
      wrapper: ProductContext.ProductProvider,
    });

    await waitFor(() => expect(result.current?.products).toHaveLength(1));
    expect(result.current.categories.map((c) => c.id)).toEqual(["todos", "lanches"]);
    expect(result.current.getProductById("4").price).toBe(33.5);

    await expect(act(() => result.current.updateProduct("4", { price: 1 }))).rejects.toBeTruthy();
  });

  it("usa o papel gravado no banco e não o login de teste", async () => {
    const { result } = renderHook(() => AuthContext.useAuth(), {
      wrapper: AuthContext.AuthProvider,
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();

    let response;
    await act(async () => {
      response = await result.current.login(authUser.email, "qualquer-senha");
    });

    expect(response.user).toMatchObject({ id: "u-1", role: "attendant", name: "Pessoa" });
    expect(requests.some((r) => r.path === "/auth/v1/token")).toBe(true);
    expect(localStorage.getItem("theRoosterUser")).toBeNull();
  });
});

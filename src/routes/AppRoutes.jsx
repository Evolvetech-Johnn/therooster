import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import Home from "../pages/Home/Home";
import Cart from "../pages/Cart/Cart";
import Login from "../pages/Login/Login";
import Checkout from "../pages/Checkout/Checkout";
import Admin from "../pages/Admin/Admin";
import Register from "../pages/Register/Register";
import ProductDetails from "../pages/Product/ProductDetails";
import Menu from "../pages/Menu/Menu";
import Promotions from "../pages/Promotions/Promotions";

import AdminLayout from "../pages/Admin/AdminLayout";
import OrderManager from "../pages/Admin/OrderManager";
import Financials from "../pages/Admin/Financials";
import Inventory from "../pages/Admin/Inventory";
import Metrics from "../pages/Admin/Metrics";
import ProductForm from "../pages/Admin/ProductForm";
import RawMaterials from "../pages/Admin/RawMaterials";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import PendingPage from "../pages/Legal/PendingPage";
import ForgotPassword from "../pages/Login/ForgotPassword";
import ResetPassword from "../pages/Login/ResetPassword";
import { STAFF_ROLES } from "../utils/roles";
import MyOrders from "../pages/Orders/MyOrders";
import TrackOrder from "../pages/Orders/TrackOrder";

const adminOnly = (page) => (
  <ProtectedRoute roles={["admin"]}>{page}</ProtectedRoute>
);

const AppRoutes = () => {
  return (
    <Routes>
      {/* Admin Routes - Protected. Fora do Layout público: o painel tem menu próprio */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute roles={STAFF_ROLES}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={adminOnly(<Admin />)} /> {/* Default Dashboard */}
        <Route path="produtos/novo" element={adminOnly(<ProductForm />)} />
        <Route path="produtos/editar/:id" element={adminOnly(<ProductForm />)} />
        <Route path="pedidos" element={<OrderManager />} />
        <Route path="financeiro" element={adminOnly(<Financials />)} />
        <Route path="cardapio" element={adminOnly(<Inventory />)} />
        <Route path="estoque" element={adminOnly(<RawMaterials />)} />
        <Route path="metricas" element={adminOnly(<Metrics />)} />
      </Route>

      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="catalogo" element={<Menu />} />
        <Route path="promocoes" element={<Promotions />} />
        <Route path="produto/:id" element={<ProductDetails />} />
        <Route path="carrinho" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="login" element={<Login />} />
        <Route path="cadastro" element={<Register />} />
        <Route path="pedido/:token" element={<TrackOrder />} />
        <Route
          path="meus-pedidos"
          element={
            <ProtectedRoute>
              <MyOrders />
            </ProtectedRoute>
          }
        />
        <Route path="recuperar-senha" element={<ForgotPassword />} />
        <Route path="redefinir-senha" element={<ResetPassword />} />

        <Route
          path="politica-de-privacidade"
          element={<PendingPage title="Política de Privacidade" />}
        />
        <Route
          path="termos-de-uso"
          element={<PendingPage title="Termos de Uso" />}
        />

        {/* Fallback for unknown routes */}
        <Route
          path="*"
          element={
            <div className="container" style={{ padding: "2rem" }}>
              <h2>Página não encontrada</h2>
            </div>
          }
        />
      </Route>
    </Routes>
  );
};

export default AppRoutes;

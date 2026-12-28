import { useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import { CustomerLayout } from "./components/CustomerLayout";
import { Layout } from "./components/Layout";
import { useAppContext } from "./context/AppContext";

import {
  mockOrders,
  mockUsers,
} from "./data/mockData";

import { CustomerCheckoutPage } from "./pages/CustomerCheckoutPage";
import CustomerExplorePage from "./pages/CustomerExplorePage";
import { CustomerLoginPage } from "./pages/CustomerLoginPage";
import { CustomerOrdersPage } from "./pages/CustomerOrdersPage";
import { CustomerProductsPage } from "./pages/CustomerProductsPage";
import { CustomerRegisterPage } from "./pages/CustomerRegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { OrdersPage } from "./pages/OrdersPage";
import { ProductsPage } from "./pages/ProductsPage";
import { RegisterPage } from "./pages/RegisterPage";
import { BusinessBrandingPage } from "./pages/BusinessBrandingPage";
import { UsersPage } from "./pages/UsersPage";
import StorePage from "./pages/StorePage";

import type { Order } from "./types";

function App() {
  const location = useLocation();

  const isOnboarding =
    new URLSearchParams(location.search).get("onboarding") === "1";

  const {
    isAuthenticated,
    currentUser,
    login,
    businessLogin,
    logout,
    cart,
    removeFromCart,
    updateCartQuantity,
    cartCount,
    loginError,
    isLoginLoading,
  } = useAppContext();

  const [orders] = useState<Order[]>(mockOrders);

  const handleLogin = async (email: string, password: string) => {
    return login(email, password);
  };

  const handleBusinessLogin = async (
    email: string,
    password: string,
    businessId?: string,
  ) => {
    return businessLogin(email, password, businessId);
  };

  const handleLogout = () => {
    logout();
  };

  const handleRemoveFromCart = (productId: string) => {
    removeFromCart(productId);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    updateCartQuantity(productId, quantity);
  };

  return (
    <Routes>
      {/* Página principal */}
      <Route path="/" element={<Navigate to="/explore" replace />} />

      {/* Rutas del negocio */}
      <Route
        path="/business/*"
        element={
          <Routes>
            {/* Login */}
            <Route
              path="login"
              element={
                isAuthenticated && currentUser?.business_id ? (
                  <Navigate
                    to={
                      isOnboarding
                        ? "/business/branding"
                        : "/business/dashboard"
                    }
                    replace
                  />
                ) : (
                  <LoginPage
                    onLogin={handleBusinessLogin}
                    loginError={loginError}
                    isLoginLoading={isLoginLoading}
                  />
                )
              }
            />

            {/* Registro */}
            <Route
              path="register"
              element={
                isAuthenticated ? (
                  <Navigate to="/business/dashboard" replace />
                ) : (
                  <RegisterPage />
                )
              }
            />

            {/* Rutas protegidas */}
            <Route
              path="*"
              element={
                isAuthenticated ? (
                  <Layout currentUser={currentUser} onLogout={handleLogout}>
                    <Routes>
                      {/* Dashboard */}
                      <Route
                        path="dashboard"
                        element={
                          <DashboardPage
                            products={[]}
                            orders={orders}
                            users={mockUsers}
                          />
                        }
                      />

                      {/* Productos */}
                      <Route
                        path="products"
                        element={<ProductsPage />}
                      />

                      {/* Pedidos */}
                      <Route
                        path="orders"
                        element={
                          <OrdersPage
                          />
                        }
                      />

                      {/* Usuarios */}
                      <Route
                        path="users"
                        element={<UsersPage />}
                      />

                      <Route
                        path="branding"
                        element={<BusinessBrandingPage businessId={currentUser?.business_id ?? ''} />}
                      />

                      {/* Ruta por defecto del negocio */}
                      <Route
                        path="*"
                        element={<Navigate to="/business/dashboard" replace />}
                      />
                    </Routes>
                  </Layout>
                ) : (
                  <Navigate to="/business/login" replace />
                )
              }
            />
          </Routes>
        }
      />

      {/* Rutas del cliente */}
      <Route
        path="/*"
        element={
          <CustomerLayout
            cartCount={cartCount}
            isAuthenticated={isAuthenticated}
          >
            <Routes>
              <Route
                path="login"
                element={
                  <CustomerLoginPage
                    onLogin={handleLogin}
                    loginError={loginError}
                    isLoginLoading={isLoginLoading}
                  />
                }
              />

              <Route path="register" element={<CustomerRegisterPage />} />

              {/* Explorar productos */}
              <Route path="explore" element={<CustomerExplorePage />} />

              {/* Lista de negocios */}
              <Route path="businesses" element={<StorePage />} />

              {/* Productos */}
              <Route
                path="businesses/:business_id/products"
                element={<CustomerProductsPage />}
              />

              {/* Checkout */}
              <Route
                path="checkout"
                element={
                  <CustomerCheckoutPage
                    cart={cart}
                    onRemoveFromCart={handleRemoveFromCart}
                    onUpdateQuantity={handleUpdateCartQuantity}
                  />
                }
              />

              {/* Mis pedidos */}
              <Route
                path="my-orders"
                element={isAuthenticated ? 
                  <CustomerOrdersPage  /> : 
                  <Navigate to="/explore" replace />
                }
              />

              {/* Ruta por defecto del cliente */}
              <Route path="*" element={<Navigate to="/explore" replace />} />
            </Routes>
          </CustomerLayout>
        }
      />
    </Routes>
  );
}

export default App;

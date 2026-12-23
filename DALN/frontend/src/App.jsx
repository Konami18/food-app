import React, { useState } from "react";

import {
  Route,
  Routes,
  useLocation
} from "react-router-dom";

import { ToastContainer } from "react-toastify";

import "react-toastify/dist/ReactToastify.css";

import Navbar from "./components/layout/Navbar/Navbar";

import Footer from "./components/layout/Footer/Footer";

import LoginPopup from "./components/common/LoginPopup/LoginPopup";

import PasswordPopup from "./components/common/LoginPopup/PasswordPopup";


import Home from "./pages/Home/Home";

import Cart from "./pages/Cart/Cart";

import PlaceOrder from "./pages/PlaceOrder/PlaceOrder";

import Verify from "./pages/Verify/Verify";

import MyOrders from "./pages/MyOrders/MyOrders";

import FoodDetail from "./pages/FoodDetail/FoodDetail";

import Favorites from "./pages/Favorites/Favorites";

import Addresses from "./pages/Addresses/Addresses";

import Rewards from "./pages/Rewards/Rewards";

import OrderTracking from "./pages/OrderTracking/OrderTracking";

import FlashSaleBanner from "./components/common/FlashSaleBanner/FlashSaleBanner";



import AdminLogin from "./admin/pages/AdminLogin/AdminLogin";

import AdminProtectedRoute from "./admin/AdminProtectedRoute";

import AdminLayout from "./admin/AdminLayout";

const App = () => {

  const [showLogin, setShowLogin] = useState(false);

  const location = useLocation();

  const isAdminPage =
    location.pathname.startsWith("/admin");

  return (

    <>

      {/* THÔNG BÁO KHÁCH HÀNG */}

      {!isAdminPage && (

        <ToastContainer

          position="top-right"

          autoClose={3000}

          theme="light"

        />

      )}

      {/* CỬA SỔ ĐĂNG NHẬP VÀ MẬT KHẨU */}

      {!isAdminPage && showLogin && (

        showLogin === "forgot" ||
          showLogin === "change"

          ? (

            <PasswordPopup

              mode={showLogin}

              setShowLogin={setShowLogin}

            />

          )

          : (

            <LoginPopup

              setShowLogin={setShowLogin}

            />

          )
      )}

      {/* NAVBAR KHÁCH HÀNG */}

      {!isAdminPage && (

        <Navbar

          setShowLogin={setShowLogin}

        />

      )}

      <div className="app">

        <Routes>

          {/* TRANG CHỦ */}

          <Route

            path="/"

            element={<Home />}

          />

          {/* GIỎ HÀNG */}

          <Route

            path="/cart"

            element={<Cart />}

          />

          {/* ĐẶT HÀNG */}

          <Route

            path="/order"

            element={<PlaceOrder />}

          />

          {/* XÁC MINH THANH TOÁN */}

          <Route

            path="/verify"

            element={<Verify />}

          />

          {/* ĐƠN HÀNG CỦA TÔI */}

          <Route

            path="/myorders"

            element={<MyOrders />}

          />

          {/* YÊU THÍCH */}

          <Route

            path="/favorites"

            element={

              <Favorites

                setShowLogin={setShowLogin}

              />

            }

          />

          {/* ĐỊA CHỈ */}

          <Route

            path="/addresses"

            element={<Addresses />}

          />

          {/* ĐIỂM THƯỞNG */}

          <Route

            path="/rewards"

            element={<Rewards />}

          />

          {/* THEO DÕI ĐƠN HÀNG */}

          <Route

            path="/order-tracking/:orderId"

            element={<OrderTracking />}

          />

          {/* CHI TIẾT MÓN ĂN */}

          <Route

            path="/food/:id"

            element={

              <FoodDetail

                setShowLogin={setShowLogin}

              />

            }

          />

          {/* FLASH SALE */}

          <Route

            path="/flash-sale"

            element={<FlashSaleBanner />}

          />

          {/* ĐĂNG NHẬP ADMIN */}

          <Route

            path="/admin/login"

            element={<AdminLogin />}

          />

          {/* TRANG QUẢN TRỊ */}

          <Route

            path="/admin/*"

            element={

              <AdminProtectedRoute>

                <AdminLayout />

              </AdminProtectedRoute>

            }

          />

        </Routes>

      </div>

      {/* FOOTER */}

      {!isAdminPage && <Footer />}

    </>
  );
};

export default App;
import React, {
  useContext,
  useState,
  useLayoutEffect,
  useRef
} from "react";

import {
  Routes,
  Route,
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
  Navigate
} from "react-router-dom";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { StoreContext } from "./context/StoreContext";

import Navbar from "./components/layout/Navbar/Navbar";
import Footer from "./components/layout/Footer/Footer";

import LoginPopup from "./components/common/LoginPopup/LoginPopup";
import PasswordPopup from "./components/common/LoginPopup/PasswordPopup";
import FlashSaleBanner from "./components/common/FlashSaleBanner/FlashSaleBanner";

import Home from "./pages/Home/Home";
import Cart from "./pages/Cart/Cart";
import PlaceOrder from "./pages/PlaceOrder/PlaceOrder";
import MyOrders from "./pages/MyOrders/MyOrders";
import FoodDetail from "./pages/FoodDetail/FoodDetail";
import Favorites from "./pages/Favorites/Favorites";
import Addresses from "./pages/Addresses/Addresses";
import Rewards from "./pages/Rewards/Rewards";
import OrderTracking from "./pages/OrderTracking/OrderTracking";

import AdminLogin from "./admin/pages/AdminLogin/AdminLogin";
import AdminLayout from "./admin/AdminLayout";
import AdminProtectedRoute from "./admin/AdminProtectedRoute";

export default function App() {
  const [login, setLogin] = useState(false);

  const location = useLocation();

  const { pathname, key, state } = location;

  const navigate = useNavigate();

  const navigationType = useNavigationType();

  const {
    cartItems,
    food_list,
    getTotalCartAmount,
    token
  } = useContext(StoreContext);

  const count = food_list.reduce(
    (total, food) =>
      total + Number(cartItems[food._id] || 0),
    0
  );

  const money = Math.round(
    getTotalCartAmount() * 1000
  ).toLocaleString("vi-VN");

  const isAdmin = pathname.startsWith("/admin");

  const isHome = pathname === "/";

  const isFoodDetail = pathname.startsWith("/food/");

  const [savedHome, setSavedHome] = useState(null);

  const scrollPosition = useRef({});

  useLayoutEffect(() => {
    const previousRestoration =
      window.history.scrollRestoration;

    window.history.scrollRestoration = "manual";

    return () => {
      window.history.scrollRestoration =
        previousRestoration;
    };
  }, []);

  useLayoutEffect(() => {
    if (isHome) {
      setSavedHome(location);
    } else if (!isFoodDetail) {
      setSavedHome(null);
    }
  }, [location, isHome, isFoodDetail]);

  useLayoutEffect(() => {
    const saved = scrollPosition.current;

    const shouldRestore =
      isHome &&
      navigationType === "POP" &&
      saved.key === key;

    if (shouldRestore || !isHome || !location.hash) {
      window.scrollTo({
        top: shouldRestore ? saved.y : 0,
        behavior: "instant"
      });
    }

    if (!isHome) {
      if (!isFoodDetail) {
        scrollPosition.current = {};
      }

      return;
    }

    const saveScrollPosition = () => {
      scrollPosition.current = {
        key,
        y: window.scrollY
      };
    };

    saveScrollPosition();

    window.addEventListener(
      "scroll",
      saveScrollPosition,
      { passive: true }
    );

    document.addEventListener(
      "click",
      saveScrollPosition,
      true
    );

    return () => {
      window.removeEventListener(
        "scroll",
        saveScrollPosition
      );

      document.removeEventListener(
        "click",
        saveScrollPosition,
        true
      );
    };
  }, [
    key,
    navigationType,
    isHome,
    isFoodDetail,
    location.hash
  ]);

  const handleGoBack = () => {
    if (state?.paid || !window.history.state?.idx) {
      navigate("/", { replace: true });
    } else {
      navigate(-1);
    }
  };

  return (
    <>
      {!isAdmin && (
        <>
          <ToastContainer
            position="top-right"
            autoClose={3000}
          />

          {login && (
            login === "forgot" || login === "change" ? (
              <PasswordPopup
                mode={login}
                setShowLogin={setLogin}
              />
            ) : (
              <LoginPopup
                setShowLogin={setLogin}
              />
            )
          )}

          <Navbar setShowLogin={setLogin} />

          {isHome && count > 0 && (
            <Link
              className="tf-basket"
              to="/cart"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 3h3l3 13h11l3-10H6" />

                <circle
                  cx="9"
                  cy="20"
                  r="1"
                />

                <circle
                  cx="18"
                  cy="20"
                  r="1"
                />
              </svg>

              <span>
                Giỏ hàng ({count})
              </span>

              <b>{money} ₫</b>
            </Link>
          )}
        </>
      )}

      <div className="app">
        {!isAdmin && !isHome && (
          <button
            type="button"
            className="tf-back"
            onClick={handleGoBack}
          >
            ← Quay lại
          </button>
        )}

        {(isHome || (isFoodDetail && savedHome)) && (
          <div hidden={!isHome}>
            <Routes
              location={
                isHome ? location : savedHome
              }
            >
              <Route
                path="/"
                element={<Home />}
              />
            </Routes>
          </div>
        )}

        <Routes>
          <Route
            path="/"
            element={null}
          />

          <Route
            path="/cart"
            element={<Cart />}
          />

          <Route
            path="/order"
            element={
              <PlaceOrder key={token} />
            }
          />

          <Route
            path="/verify"
            element={
              <Navigate
                replace
                to="/myorders"
              />
            }
          />

          <Route
            path="/myorders"
            element={<MyOrders />}
          />

          <Route
            path="/favorites"
            element={
              <Favorites
                setShowLogin={setLogin}
              />
            }
          />

          <Route
            path="/addresses"
            element={<Addresses />}
          />

          <Route
            path="/rewards"
            element={<Rewards />}
          />

          <Route
            path="/order-tracking/:orderId"
            element={<OrderTracking />}
          />

          <Route
            path="/food/:id"
            element={
              <FoodDetail
                setShowLogin={setLogin}
              />
            }
          />

          <Route
            path="/flash-sale"
            element={<FlashSaleBanner />}
          />

          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />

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

      {!isAdmin && <Footer />}
    </>
  );
}
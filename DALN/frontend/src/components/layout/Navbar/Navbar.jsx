import React, {
    useContext,
    useState
} from "react";

import {
    Link,
    useNavigate,
    useLocation
} from "react-router-dom";

import { useTranslation } from "react-i18next";

import { StoreContext } from "../../../context/StoreContext";
import { assets } from "../../../assets/assets";

import {
    focusSearch
} from "../../common/SearchFilter/SearchFilter";

import LanguageSwitcher from "../LanguageSwitcher/LanguageSwitcher";
import CustomerAccount from "./CustomerAccount";

import "./Navbar.css";

const Navbar = ({ setShowLogin }) => {
    const {
        token,
        setToken,
        getTotalCartAmount,
        loyaltyPoints,
        url
    } = useContext(StoreContext);

    const { t } = useTranslation();

    const navigate = useNavigate();
    const location = useLocation();

    const [menu, setMenu] = useState("home");

    const logout = () => {
        localStorage.removeItem("token");

        setToken("");

        navigate("/");
    };

    const handleSearchClick = () => {
        setMenu("menu");

        if (location.pathname === "/") {
            focusSearch();
        } else {
            navigate("/#tim-mon");
        }
    };

    return (
        <div className="navbar">

            <Link
                to="/"
                onClick={() => setMenu("home")}
            >
                <img
                    className="logo"
                    src={assets.logo}
                    alt="Tomato Food"
                />
            </Link>

            <ul className="navbar-menu">

                <Link
                    to="/"
                    onClick={() => setMenu("home")}
                    className={
                        menu === "home" ? "active" : ""
                    }
                >
                    {t("nav.home")}
                </Link>

                <a
                    href="#explore-menu"
                    onClick={() => setMenu("menu")}
                    className={
                        menu === "menu" ? "active" : ""
                    }
                >
                    {t("nav.menu")}
                </a>

                <a
                    href="#app-download"
                    onClick={() => setMenu("mobile-app")}
                    className={
                        menu === "mobile-app" ? "active" : ""
                    }
                >
                    {t("nav.mobile_app")}
                </a>

                <a
                    href="#footer"
                    onClick={() => setMenu("contact-us")}
                    className={
                        menu === "contact-us" ? "active" : ""
                    }
                >
                    {t("nav.contact")}
                </a>

            </ul>

            <div className="navbar-right">

                <LanguageSwitcher />

                <button
                    type="button"
                    className="tf-find"
                    aria-label="Tới thanh tìm kiếm"
                    title="Tìm kiếm món ăn"
                    onClick={handleSearchClick}
                >
                    <img
                        src={assets.search_icon}
                        alt=""
                    />
                </button>

                <div className="navbar-search-icon">

                    <Link to="/cart">

                        <img
                            src={assets.basket_icon}
                            alt="Giỏ hàng"
                        />

                    </Link>

                    {getTotalCartAmount() > 0 && (
                        <div className="dot"></div>
                    )}

                </div>

                {token && (
                    <>

                        <Link
                            to="/favorites"
                            aria-label="Món ăn yêu thích"
                            style={{
                                display: "flex",
                                alignItems: "center",
                                color: "#ff6347"
                            }}
                        >

                            <svg
                                width="26"
                                height="26"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" />
                            </svg>

                        </Link>

                        <Link
                            to="/rewards"
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "7px",
                                fontSize: "14px",
                                fontWeight: "600",
                                color: "#e34c2e",
                                whiteSpace: "nowrap"
                            }}
                        >

                            <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <rect
                                    x="3"
                                    y="8"
                                    width="18"
                                    height="13"
                                    rx="2"
                                />

                                <path d="M12 8v13M3 13h18" />

                                <path d="M12 8C7 8 5 6 6 4c1-3 6 0 6 4z" />

                                <path d="M12 8c5 0 7-2 6-4-1-3-6 0-6 4z" />
                            </svg>

                            {loyaltyPoints} điểm

                        </Link>

                    </>
                )}

                {!token ? (

                    <button
                        type="button"
                        onClick={() => setShowLogin(true)}
                    >
                        {t("nav.sign_in")}
                    </button>

                ) : (

                    <CustomerAccount
                        key={token}
                        token={token}
                        url={url}
                        points={loyaltyPoints}
                        logout={logout}
                        changePassword={() =>
                            setShowLogin("change")
                        }
                    />

                )}

            </div>

        </div>
    );
};

export default Navbar;
import React, {
    useContext,
    useState,
    useEffect
} from "react";

import "./Navbar.css";

import { assets } from "../../../assets/assets";

import {
    Link,
    useNavigate
} from "react-router-dom";

import { StoreContext } from "../../../context/StoreContext";

import axios from "axios";

import LanguageSwitcher from "../LanguageSwitcher/LanguageSwitcher";

import { useTranslation } from "react-i18next";

const Navbar = ({ setShowLogin }) => {

    const [menu, setMenu] = useState("home");

    const [userPoints, setUserPoints] = useState(0);

    const { t } = useTranslation();

    const {

        getTotalCartAmount,

        token,

        setToken,

        url

    } = useContext(StoreContext);

    const navigate = useNavigate();

    const logout = () => {

        localStorage.removeItem("token");

        setToken("");

        setUserPoints(0);

        navigate("/");
    };



    useEffect(() => {

        const fetchUserPoints = async () => {

            if (!token) {

                setUserPoints(0);

                return;
            }

            try {

                const response = await axios.post(

                    `${url}/api/loyalty/points`,

                    {},

                    {
                        headers: {
                            token: token
                        }
                    }
                );

                if (response.data.success) {

                    const points =

                        response.data.points ??

                        response.data.loyaltyPoints ??

                        response.data.data?.points ??

                        response.data.data?.loyaltyPoints ??

                        0;

                    setUserPoints(
                        Number(points) || 0
                    );
                }

            } catch (error) {

                

                if (

                    error.response?.status === 401 &&

                    localStorage.getItem("token") === token

                ) {

                    localStorage.removeItem("token");

                    setToken("");

                    return;
                }

                console.error(

                    "Lỗi khi lấy điểm thưởng:",

                    error.response?.data || error.message
                );
            }
        };

        fetchUserPoints();

    }, [token, url, setToken]);

    return (

        <div className="navbar">

            {/* LOGO */}

            <Link to="/">

                <img

                    src={assets.logo}

                    alt="Tomato Food"

                    className="logo"

                />

            </Link>

            {/* MENU */}

            <ul className="navbar-menu">

                <Link

                    to="/"

                    onClick={() => setMenu("home")}

                    className={
                        menu === "home"
                            ? "active"
                            : ""
                    }

                >
                    {t("nav.home")}
                </Link>

                <a

                    href="#explore-menu"

                    onClick={() => setMenu("menu")}

                    className={
                        menu === "menu"
                            ? "active"
                            : ""
                    }

                >
                    {t("nav.menu")}
                </a>

                <a

                    href="#app-download"

                    onClick={() => setMenu("mobile-app")}

                    className={
                        menu === "mobile-app"
                            ? "active"
                            : ""
                    }

                >
                    {t("nav.mobile_app")}
                </a>

                <a

                    href="#footer"

                    onClick={() => setMenu("contact-us")}

                    className={
                        menu === "contact-us"
                            ? "active"
                            : ""
                    }

                >
                    {t("nav.contact")}
                </a>

            </ul>

            <div className="navbar-right">

                {/* ĐỔI NGÔN NGỮ */}

                <LanguageSwitcher />

                {/* TÌM KIẾM */}

                <img
                    src={assets.search_icon}
                    alt=""
                />

                {/* GIỎ HÀNG */}

                <div className="navbar-search-icon">

                    <Link to="/cart">

                        <img
                            src={assets.basket_icon}
                            alt=""
                        />

                    </Link>

                    <div

                        className={
                            getTotalCartAmount() === 0
                                ? ""
                                : "dot"
                        }

                    ></div>

                </div>

                {/* YÊU THÍCH VÀ ĐIỂM THƯỞNG */}

                {token && (

                    <>

                        <Link

                            to="/favorites"

                            style={{
                                fontSize: "24px",
                                marginLeft: "15px",
                                cursor: "pointer"
                            }}

                        >
                            ❤️
                        </Link>

                        <Link

                            to="/rewards"

                            style={{
                                fontSize: "16px",
                                marginLeft: "15px",
                                cursor: "pointer",
                                fontWeight: "bold",
                                color: "#764ba2"
                            }}

                        >
                            🎁 {userPoints} điểm
                        </Link>

                    </>

                )}

                {/* ĐĂNG NHẬP */}

                {!token ? (

                    <button
                        onClick={() => setShowLogin(true)}
                    >

                        {t("nav.sign_in")}

                    </button>

                ) : (

                    <div className="navbar-profile">

                        <button

                            type="button"

                            className="pw-account"

                            aria-label="Tài khoản khách hàng"

                            onClick={(e) =>
                                e.currentTarget.focus()
                            }

                        >

                            <img
                                src={assets.profile_icon}
                                alt=""
                            />

                        </button>

                        <ul className="nav-profile-dropdown">

                            {/* ĐƠN HÀNG */}

                            <li
                                onClick={() =>
                                    navigate("/myorders")
                                }
                            >

                                <img
                                    src={assets.bag_icon}
                                    alt=""
                                />

                                <p>
                                    {t("nav.orders")}
                                </p>

                            </li>

                            <hr />

                            {/* YÊU THÍCH */}

                            <li
                                onClick={() =>
                                    navigate("/favorites")
                                }
                            >

                                <span
                                    style={{ fontSize: "18px" }}
                                >
                                    ❤️
                                </span>

                                <p>
                                    {t("nav.favorites")}
                                </p>

                            </li>

                            <hr />

                            {/* ĐỊA CHỈ */}

                            <li
                                onClick={() =>
                                    navigate("/addresses")
                                }
                            >

                                <span
                                    style={{ fontSize: "18px" }}
                                >
                                    📍
                                </span>

                                <p>
                                    {t("nav.addresses")}
                                </p>

                            </li>

                            <hr />

                            {/* ĐIỂM THƯỞNG */}

                            <li
                                onClick={() =>
                                    navigate("/rewards")
                                }
                            >

                                <span
                                    style={{ fontSize: "18px" }}
                                >
                                    🎁
                                </span>

                                <p>
                                    {t("nav.rewards")}
                                    {" "}({userPoints} pts)
                                </p>

                            </li>

                            <hr />

                            {/* ĐỔI MẬT KHẨU */}

                            <li>

                                <button

                                    type="button"

                                    className="pw-menu"

                                    onClick={() =>
                                        setShowLogin("change")
                                    }

                                >

                                    <span
                                        style={{ fontSize: "18px" }}
                                    >
                                        🔑
                                    </span>

                                    Đổi mật khẩu

                                </button>

                            </li>

                            <hr />

                            {/* ĐĂNG XUẤT */}

                            <li onClick={logout}>

                                <img
                                    src={assets.logout_icon}
                                    alt=""
                                />

                                <p>
                                    {t("nav.logout")}
                                </p>

                            </li>

                        </ul>

                    </div>

                )}

            </div>

        </div>
    );
};

export default Navbar;
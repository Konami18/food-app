import React from "react";

import "./Sidebar.css";

import { assets } from "../../../assets/assets";

import { NavLink } from "react-router-dom";

const Sidebar = () => {

    return (
        <div className="sidebar">

            <div className="sidebar-options">

                <NavLink
                    to="/admin"
                    end
                    className="sidebar-option"
                >

                    <img
                        src={assets.order_icon}
                        alt=""
                    />

                    <p>Tổng quan</p>

                </NavLink>

                <NavLink
                    to="/admin/add"
                    className="sidebar-option"
                >

                    <img
                        src={assets.add_icon}
                        alt=""
                    />

                    <p>Thêm món ăn</p>

                </NavLink>

                <NavLink
                    to="/admin/list"
                    className="sidebar-option"
                >

                    <img
                        src={assets.order_icon}
                        alt=""
                    />

                    <p>Danh sách món ăn</p>

                </NavLink>

                <NavLink
                    to="/admin/orders"
                    className="sidebar-option"
                >

                    <img
                        src={assets.order_icon}
                        alt=""
                    />

                    <p>Đơn hàng</p>

                </NavLink>

                <NavLink
                    to="/admin/customers"
                    className="sidebar-option"
                >

                    <svg
                        width="28"
                        height="28"
                        viewBox="0 0 24 24"

                        fill="none"

                        stroke="currentColor"

                        strokeWidth="1.7"

                        strokeLinecap="round"

                        style={{ flexShrink: 0 }}
                    >

                        <circle
                            cx="9"
                            cy="7"
                            r="3"
                        />

                        <path
                            d="M2 20v-2a7 7 0 0 1 14 0v2"
                        />

                        <path
                            d="M16 4a3 3 0 0 1 0 6"
                        />

                        <path
                            d="M19 20v-2a6 6 0 0 0-3-5"
                        />

                    </svg>

                    <p>Quản lý khách hàng</p>

                </NavLink>

                <NavLink
                    to="/admin/promo"
                    className="sidebar-option"
                >

                    <img
                        src={assets.add_icon}
                        alt=""
                    />

                    <p>Mã khuyến mãi</p>

                </NavLink>

                <NavLink
                    to="/admin/flashsale"
                    className="sidebar-option"
                >

                    <img
                        src={assets.order_icon}
                        alt=""
                    />

                    <p>Khuyến mãi chớp nhoáng</p>

                </NavLink>

                <NavLink
                    to="/admin/reviews"
                    className="sidebar-option"
                >

                    <img
                        src={assets.order_icon}
                        alt=""
                    />

                    <p>Đánh giá</p>

                </NavLink>

                <NavLink
                    to="/admin/analytics"
                    className="sidebar-option"
                >

                    <img
                        src={assets.order_icon}
                        alt=""
                    />

                    <p>Thống kê</p>

                </NavLink>

            </div>

        </div>
    );
};

export default Sidebar;
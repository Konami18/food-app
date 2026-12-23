import OrderReviews from "./OrderReviews";
import React, { useState, useEffect, useCallback } from "react";
import "./OrderTracking.css";
import { StoreContext } from "../../context/StoreContext";
import { useParams, useNavigate } from "react-router-dom";
import { useContext } from "react";
import axios from "axios";

const OrderTracking = () => {
    const { orderId } = useParams();
    const { url, token } = useContext(StoreContext);
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchOrderTracking = useCallback(async () => {
        try {
            const response = await axios.get(
                `${url}/api/order/tracking/${orderId}`,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                setOrder(response.data.data);
            } else {
                setOrder(null);
            }
        } catch (error) {
            console.error(
                "Lỗi tải thông tin theo dõi đơn hàng:",
                error
            );

            if (error.response?.status === 401) {
                navigate("/");
            }
        } finally {
            setLoading(false);
        }
    }, [orderId, token, url, navigate]);

    useEffect(() => {
        if (!token) {
            navigate("/");
            return;
        }

        fetchOrderTracking();

        const interval = setInterval(
            fetchOrderTracking,
            5000
        );

        return () => clearInterval(interval);
    }, [token, fetchOrderTracking, navigate]);

    const formatDate = (dateString) => {
        if (!dateString) return "";

        return new Date(dateString).toLocaleString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const getTimeRemaining = (estimatedDelivery) => {
        const diff =
            new Date(estimatedDelivery) - new Date();

        if (diff <= 0) return "Sắp đến nơi";

        const minutes = Math.floor(diff / 60000);

        if (minutes < 60) {
            return `${minutes} phút`;
        }

        const hours = Math.floor(minutes / 60);
        const remainingMins = minutes % 60;

        return `${hours} giờ ${remainingMins} phút`;
    };

    const statuses = [
        "Order Placed",
        "Food Processing",
        "Out for delivery",
        "Delivered"
    ];

    const getStatusIndex = (status) => {
        return statuses.indexOf(status);
    };

    const formatStatusLabel = (status) => {
        const labels = {
            "Order Placed": "Đã đặt hàng",
            "Payment Confirmed": "Đã xác nhận thanh toán",
            "Food Processing": "Đang chuẩn bị món",
            "Out for delivery": "Đang giao hàng",
            "Delivered": "Đã giao hàng thành công"
        };

        return labels[status] || status;
    };

    const formatNoteLabel = (note) => {
        const labels = {
            "Your order has been received":
                "Đơn hàng của bạn đã được tiếp nhận",

            "Payment confirmed successfully":
                "Thanh toán đã được xác nhận",

            "Restaurant is preparing your order":
                "Nhà hàng đang chuẩn bị đơn hàng",

            "Your order is on the way":
                "Đơn hàng đang trên đường giao đến bạn",

            "Order delivered successfully":
                "Đơn hàng đã được giao thành công"
        };

        return labels[note] || note;
    };

    const formatMoney = (amount) => {
        const value = (Number(amount) || 0) * 1000;

        return new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0
        }).format(value);
    };

    if (loading) {
        return (
            <div className="order-tracking">
                <h2>Đang tải thông tin đơn hàng...</h2>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="order-tracking">
                <h2>Không tìm thấy đơn hàng</h2>
            </div>
        );
    }

    const currentStatusIndex = getStatusIndex(order.status);

    return (
        <div className="order-tracking">

            <div className="tracking-header">
                <h2>Theo dõi đơn hàng</h2>

                <p>
                    Mã đơn hàng:{" "}
                    {orderId.slice(-8).toUpperCase()}
                </p>

                <div className="order-info">

                    <div className="info-item">
                        <span className="info-label">
                            Ngày đặt
                        </span>

                        <span className="info-value">
                            {formatDate(order.date)}
                        </span>
                    </div>

                    <div className="info-item">
                        <span className="info-label">
                            Tổng tiền
                        </span>

                        <span className="info-value">
                            {formatMoney(order.amount)}
                        </span>
                    </div>

                    <div className="info-item">
                        <span className="info-label">
                            Thanh toán
                        </span>

                        <span className="info-value">
                            {order.payment
                                ? "✓ Đã thanh toán"
                                : "Chờ thanh toán"}
                        </span>
                    </div>

                    <div className="info-item">
                        <span className="info-label">
                            Trạng thái đơn hàng
                        </span>

                        <span className="info-value">
                            {formatStatusLabel(order.status)}
                        </span>
                    </div>

                </div>

                {order.estimatedDelivery &&
                    order.status !== "Delivered" && (
                        <div className="estimated-time">
                            <div>Thời gian giao dự kiến</div>

                            <strong>
                                {getTimeRemaining(
                                    order.estimatedDelivery
                                )}
                            </strong>
                        </div>
                    )}
            </div>
            {/* ĐÁNH GIÁ SAU KHI GIAO HÀNG THÀNH CÔNG */}

            {order.status === "Delivered" && order.payment && (

                <OrderReviews

                    key={order._id}

                    order={order}

                />

            )}
            {order.deliveryPerson?.name && (
                <div className="delivery-person-card">
                    <h3>🛵 Người giao hàng</h3>

                    <div className="delivery-person-info">

                        <div className="info-item">
                            <span className="info-label">
                                Họ tên
                            </span>

                            <span className="info-value">
                                {order.deliveryPerson.name}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Số điện thoại
                            </span>

                            <span className="info-value">
                                {order.deliveryPerson.phone}
                            </span>
                        </div>

                        <div className="info-item">
                            <span className="info-label">
                                Phương tiện
                            </span>

                            <span className="info-value">
                                {order.deliveryPerson.vehicle}
                            </span>
                        </div>

                    </div>
                </div>
            )}

            <div className="timeline">

                <h3>Tiến trình đơn hàng</h3>

                <div className="timeline-track">

                    {order.statusHistory &&
                        order.statusHistory.length > 0 ? (

                        order.statusHistory.map((item, index) => {
                            const itemIndex =
                                getStatusIndex(item.status);

                            const isActive =
                                item.status === order.status;

                            const isCompleted =
                                itemIndex !== -1 &&
                                currentStatusIndex !== -1 &&
                                itemIndex < currentStatusIndex;

                            return (
                                <div
                                    key={`${item.status}-${item.timestamp}-${index}`}
                                    className={`timeline-item ${isActive ? "active" : ""
                                        } ${isCompleted ? "completed" : ""
                                        }`}
                                >
                                    <div className="timeline-dot"></div>

                                    <div className="timeline-content">

                                        <div className="timeline-status">
                                            {formatStatusLabel(
                                                item.status
                                            )}
                                        </div>

                                        <div className="timeline-note">
                                            {formatNoteLabel(item.note)}
                                        </div>

                                        <div className="timeline-time">
                                            {formatDate(item.timestamp)}
                                        </div>

                                    </div>
                                </div>
                            );
                        })

                    ) : (

                        <div className="timeline-item active">
                            <div className="timeline-dot"></div>

                            <div className="timeline-content">
                                {formatStatusLabel(order.status)}
                            </div>
                        </div>

                    )}

                </div>
            </div>

            <div className="order-items-section">

                <h3>Danh sách món</h3>

                {order.items.map((item, index) => (
                    <div
                        key={index}
                        className="order-item"
                    >
                        <div>
                            <span className="item-name">
                                {item.name}
                            </span>

                            <span className="item-quantity">
                                x {item.quantity}
                            </span>
                        </div>

                        <span className="item-price">
                            {formatMoney(
                                item.price * item.quantity
                            )}
                        </span>
                    </div>
                ))}

                <div className="order-total">
                    <span>Tổng cộng</span>

                    <span>
                        {formatMoney(order.amount)}
                    </span>
                </div>

            </div>

        </div>
    );
};

export default OrderTracking;

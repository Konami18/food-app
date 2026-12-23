import React, { useContext, useEffect, useState, useCallback } from 'react';
import './MyOrders.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { assets } from '../../assets/assets';
import { useNavigate } from 'react-router-dom';

const MyOrders = () => {
    const { url, token } = useContext(StoreContext);
    const [data, setData] = useState([]);
    const navigate = useNavigate();

    const fetchOrders = useCallback(async () => {
        try {
            const response = await axios.post(
                `${url}/api/order/userorders`,
                {},
                { headers: { token } }
            );
            if (response.data.success) {
                setData(response.data.data || []);
            }
        } catch (error) {
            console.error("Lỗi tải danh sách đơn hàng:", error);
        }
    }, [url, token]);

    useEffect(() => {
        if (token) {
            fetchOrders();
        }
    }, [token, fetchOrders]);

   
    const formatMoney = (amountInThousands) => {
        const value = (Number(amountInThousands) || 0) * 1000;
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(value);
    };

    const formatStatusLabel = (status) => {
        const labels = {
            "Order Placed": "Đã đặt hàng",
            "Payment Confirmed": "Đã xác nhận thanh toán",
            "Food Processing": "Đang chuẩn bị món",
            "Out for delivery": "Đang giao hàng",
            "Delivered": "Đã giao hàng"
        };
        return labels[status] || status;
    };

    return (
        <div className='my-orders'>
            <h2>Đơn hàng của tôi</h2>
            <div className="container">
                {data.map((order, index) => (
                    <div key={order._id || index} className='my-orders-order'>
                        <img src={assets.parcel_icon} alt="Đơn hàng" />
                        <p>
                            {order.items.map((item, itemIndex) =>
                                `${item.name} x ${item.quantity}${itemIndex < order.items.length - 1 ? ', ' : ''}`
                            )}
                        </p>
                        <p>{formatMoney(order.amount)}</p>
                        <p>Số món: {order.items.length}</p>
                        <p>
                            <span>&#x25cf;</span>
                            <b>{formatStatusLabel(order.status)}</b>
                        </p>
                        <button

                            onClick={() =>
                                navigate(`/order-tracking/${order._id}`)
                            }

                            style={

                                order.status === "Delivered" && order.payment

                                    ? {
                                        backgroundColor: "#d94728",
                                        color: "white",
                                        fontWeight: "600",
                                        padding: "12px 10px"
                                    }

                                    : {}
                            }

                        >

                            {order.status === "Delivered" && order.payment

                                ? "Xem đơn và đánh giá"

                                : "Theo dõi đơn"}

                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default MyOrders;

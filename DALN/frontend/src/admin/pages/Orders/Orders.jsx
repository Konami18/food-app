
import React, { useState, useEffect, useCallback } from "react";
import "./Orders.css";
import { toast } from "react-toastify";
import axios from "axios";
import { assets } from "../../assets/assets";

const Orders = ({ url }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingOrder, setUpdatingOrder] = useState(null);

  const fetchAllOrders = useCallback(async () => {
    try {
      const token = localStorage.getItem("adminToken");

      const response = await axios.get(
        `${url}/api/order/list`,
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        setOrders(response.data.data);
      } else {
        toast.error("Không thể tải danh sách đơn hàng");
      }
    } catch (error) {
      console.error(error);
      toast.error("Lỗi tải danh sách đơn hàng");
    } finally {
      setLoading(false);
    }
  }, [url]);

  const statusHandler = async (event, orderId) => {
    const newStatus = event.target.value;

    try {
      setUpdatingOrder(orderId);

      const token = localStorage.getItem("adminToken");

      const response = await axios.post(
        `${url}/api/order/status`,
        {
          orderId,
          status: newStatus
        },
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        toast.success(
          newStatus === "Delivered"
            ? `Đã giao hàng! Khách nhận ${response.data.pointsEarned || 0} điểm`
            : "Cập nhật trạng thái thành công"
        );

        await fetchAllOrders();
      } else {
        toast.error(
          response.data.message || "Cập nhật thất bại"
        );

        await fetchAllOrders();
      }
    } catch (error) {
      console.error(error);

      toast.error(
        error.response?.data?.message ||
        "Lỗi cập nhật trạng thái"
      );

      await fetchAllOrders();
    } finally {
      setUpdatingOrder(null);
    }
  };

  useEffect(() => {
    fetchAllOrders();

    
    const interval = setInterval(fetchAllOrders, 30000);

    return () => clearInterval(interval);
  }, [fetchAllOrders]);

  const formatMoney = (amount) => {
    return ((Number(amount) || 0) * 1000)
      .toLocaleString("vi-VN") + " ₫";
  };

  if (loading) {
    return <div className="order add">Đang tải đơn hàng...</div>;
  }

  return (
    <div className="order add">
      <h3>Quản lý đơn hàng</h3>

      <div className="order-list">
        {orders.length === 0 ? (
          <p>Chưa có đơn hàng nào.</p>
        ) : (
          orders.map((order) => (
            <div
              key={order._id}
              className="order-item"
            >
              <img
                src={assets.parcel_icon}
                alt="Đơn hàng"
              />

              <div>
                <p className="order-item-food">
                  {order.items.map((item, index) => (
                    <span key={index}>
                      {item.name} x {item.quantity}
                      {index < order.items.length - 1
                        ? ", "
                        : ""}
                    </span>
                  ))}
                </p>

                <p className="order-item-name">
                  {order.address.firstName}{" "}
                  {order.address.lastName}
                </p>

                <div className="order-item-address">
                  <p>{order.address.street}</p>
                  <p>
                    {order.address.city},{" "}
                    {order.address.state},{" "}
                    {order.address.country}
                  </p>
                </div>

                <p className="order-item-phone">
                  {order.address.phone}
                </p>

                <p>
                  Thanh toán:{" "}
                  {order.payment
                    ? "Đã thanh toán"
                    : "Chưa thanh toán"}
                </p>

                <p>
                  Điểm thưởng:{" "}
                  {order.pointsAwarded
                    ? "Đã cộng"
                    : "Chưa cộng"}
                </p>
              </div>

              <p>Số món: {order.items.length}</p>

              <p>{formatMoney(order.amount)}</p>

              <select
                value={order.status}
                disabled={
                  updatingOrder === order._id ||
                  order.status === "Delivered"
                }
                onChange={(event) =>
                  statusHandler(event, order._id)
                }
              >
                <option value="Order Placed">
                  Đã đặt hàng
                </option>

                <option value="Food Processing">
                  Đang chuẩn bị món
                </option>

                <option value="Out for delivery">
                  Đang giao hàng
                </option>

                <option
                  value="Delivered"
                  disabled={!order.payment}
                >
                  Đã giao hàng thành công
                </option>
              </select>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Orders;

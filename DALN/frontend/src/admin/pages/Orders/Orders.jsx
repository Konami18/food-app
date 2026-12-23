import React, {
  useCallback,
  useEffect,
  useState
} from "react";

import axios from "axios";
import { toast } from "react-toastify";

import { assets } from "../../assets/assets";

import "./Orders.css";

const statusLabels = {
  "Order Placed": "Đã đặt hàng",
  "Food Processing": "Đang chuẩn bị món",
  "Out for delivery": "Đang giao hàng",
  "Delivered": "Đã giao hàng thành công"
};

const Orders = ({ url }) => {
  const [orders, setOrders] = useState(null);
  const [busy, setBusy] = useState(false);

  const token =
    localStorage.getItem("adminToken");

  const api = `${url}/api/order`;

  const fetchOrders = useCallback(async () => {
    try {
      const response = await axios.get(
        `${api}/list`,
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        setOrders(response.data.data || []);
      } else {
        toast.error(
          response.data.message ||
          "Không thể tải danh sách đơn hàng"
        );
      }

    } catch (error) {
      toast.error("Không thể tải danh sách đơn hàng");
    }
  }, [api, token]);

  useEffect(() => {
    fetchOrders();

    const timer = setInterval(
      fetchOrders,
      30000
    );

    return () => clearInterval(timer);

  }, [fetchOrders]);

  const updateOrder = async (orderId, status) => {
    if (busy) return;

    if (!status) {
      const confirmed = window.confirm(
        "Bạn đã kiểm tra tài khoản ngân hàng và xác nhận nhận đủ tiền với đúng nội dung chuyển khoản chưa?"
      );

      if (!confirmed) return;
    }

    try {
      setBusy(true);

      const endpoint = status
        ? "/status"
        : "/confirm";

      const response = await axios.post(
        `${api}${endpoint}`,
        {
          orderId,
          status
        },
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        if (!status) {
          toast.success(
            "Đã xác nhận thanh toán"
          );
        } else if (status === "Delivered") {
          toast.success(
            `Giao hàng thành công! Khách nhận ${response.data.pointsEarned || 0
            } điểm`
          );
        } else {
          toast.success(
            "Đã cập nhật trạng thái đơn hàng"
          );
        }
      } else {
        toast.error(
          response.data.message ||
          "Không thể cập nhật đơn hàng"
        );
      }

    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        "Không thể cập nhật đơn hàng"
      );

    } finally {
      await fetchOrders();
      setBusy(false);
    }
  };

  const formatMoney = (amount) => {
    return `${Math.round(
      Number(amount || 0) * 1000
    ).toLocaleString("vi-VN")} ₫`;
  };

  return (
    <div className="order add">

      <h3>Quản lý đơn hàng</h3>

      {!orders && (
        <p>Đang tải đơn hàng...</p>
      )}

      {orders?.length === 0 && (
        <p>Chưa có đơn hàng nào.</p>
      )}

      <div className="order-list">

        {orders?.map(order => (

          <div
            className="order-item"
            key={order._id}
          >

            <img
              src={assets.parcel_icon}
              alt="Đơn hàng"
            />

            <div>

              <b>
                DALN{order._id.slice(-6)}
              </b>

              <p className="order-item-food">
                {order.items.map(item =>
                  `${item.name} × ${item.quantity}`
                ).join(", ")}
              </p>

              <p className="order-item-name">
                {order.address?.firstName}
                {" "}
                {order.address?.lastName}
              </p>

              <div className="order-item-address">

                <p>
                  {[
                    order.address?.street,
                    order.address?.state,
                    order.address?.city,
                    order.address?.country,
                    order.address?.zipcode
                  ]
                    .filter(Boolean)
                    .join(", ")}
                </p>

              </div>

              <p className="order-item-phone">
                {order.address?.phone}
              </p>

              <p>
                Thanh toán:{" "}

                <strong>
                  {order.payment
                    ? "Đã thanh toán"
                    : "Chưa thanh toán"}
                </strong>
              </p>

              <p>
                Điểm thưởng:{" "}

                {order.pointsAwarded
                  ? "Đã cộng"
                  : "Chưa cộng"}
              </p>

            </div>

            <p>
              Số món: {order.items.length}
            </p>

            <b>
              {formatMoney(order.amount)}
            </b>

            {order.payment ? (

              <select
                value={order.status}
                disabled={
                  busy ||
                  order.status === "Delivered"
                }
                onChange={(event) =>
                  updateOrder(
                    order._id,
                    event.target.value
                  )
                }
              >

                {Object.entries(statusLabels)
                  .map(([value, label]) => (

                    <option
                      key={value}
                      value={value}
                    >
                      {label}
                    </option>

                  ))}

              </select>

            ) : (

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  updateOrder(order._id)
                }
                style={{
                  background: "#e34c2e",
                  color: "#ffffff",
                  padding: "12px 15px",
                  border: "none",
                  borderRadius: "9px",
                  fontFamily: "inherit",
                  fontSize: "13px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Xác nhận đã nhận tiền
              </button>

            )}

          </div>

        ))}

      </div>

    </div>
  );
};

export default Orders;
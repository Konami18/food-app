import React, {
  useCallback,
  useEffect,
  useState,
  useRef
} from "react";

import axios from "axios";
import { toast } from "react-toastify";
import { assets } from "../../assets/assets";

import "./Orders.css";

const labels = {
  "Order Placed": "Đã đặt hàng",
  "Food Processing": "Đang chuẩn bị món",
  "Out for delivery": "Đang giao hàng",
  "Delivered": "Đã giao hàng thành công"
};

const money = (amount) =>
  Math.round(amount * 1000)
    .toLocaleString("vi-VN") + " ₫";

export default function Orders({ url }) {

  const [orders, setOrders] = useState(null);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);

  const dialog = useRef(null);
  const lock = useRef(false);

  const token = localStorage.getItem("adminToken");

  const api = url + "/api/order";

  useEffect(() => {
    if (selected && !dialog.current.open) {
      dialog.current.showModal();
    }

    if (!selected && dialog.current?.open) {
      dialog.current.close();
    }
  }, [selected]);

  const close = () => {
    if (!lock.current) {
      setSelected(null);
    }
  };

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(
        api + "/list",
        {
          headers: { token }
        }
      );

      if (data.success) {
        setOrders(data.data);
      } else {
        toast.error(data.message);
      }

    } catch {
      toast.error("Không tải được đơn hàng");
    }
  }, [api, token]);

  useEffect(() => {
    load();

    const timer = setInterval(load, 30000);

    return () => clearInterval(timer);

  }, [load]);

  async function update(orderId, status) {

    if (lock.current) return;

    lock.current = true;
    setBusy(true);

    try {
      const { data } = await axios.post(
        api + (status ? "/status" : "/confirm"),
        {
          orderId,
          status
        },
        {
          headers: { token }
        }
      );

      if (data.success) {

        setSelected(null);

        toast.success(
          status
            ? "Đã cập nhật trạng thái đơn hàng"
            : "Đã xác nhận thanh toán",
          {
            theme: "light",
            toastId:
              "order-" +
              orderId +
              "-" +
              (status || "paid")
          }
        );

      } else {
        toast.error(data.message);
      }

    } catch (err) {

      toast.error(
        err.response?.data?.message ||
        "Không cập nhật được đơn hàng"
      );

    } finally {
      await load();

      setBusy(false);

      lock.current = false;
    }
  }

  return (
    <div className="order add">

      <h3>Quản lý đơn hàng</h3>

      {!orders && <p>Đang tải...</p>}

      {orders?.length === 0 && (
        <p>Chưa có đơn hàng</p>
      )}

      <div className="order-list">

        {orders?.map(o => (
          <div
            className="order-item"
            key={o._id}
          >
            <img
              src={assets.parcel_icon}
              alt="Đơn hàng"
            />

            <div>
              <b>DALN{o._id.slice(-6)}</b>

              <p className="order-item-food">
                {o.items.map(i =>
                  i.name + " × " + i.quantity
                ).join(", ")}
              </p>

              <p className="order-item-name">
                {o.address.firstName}
                {" "}
                {o.address.lastName}
              </p>

              <p className="order-item-address">
                {[
                  o.address.street,
                  o.address.state,
                  o.address.city,
                  o.address.country,
                  o.address.zipcode
                ].filter(Boolean).join(", ")}
              </p>

              <p>{o.address.phone}</p>

              <p>
                Thanh toán:{" "}

                <b>
                  {o.payment
                    ? "Đã thanh toán"
                    : "Chưa thanh toán"}
                </b>
              </p>

              <p>
                Điểm thưởng:{" "}

                <b>
                  {o.pointsAwarded
                    ? "Đã cộng"
                    : "Chưa cộng"}
                </b>
              </p>
            </div>

            <p>Số món: {o.items.length}</p>

            <b>{money(o.amount)}</b>

            {o.payment ? (
              <select
                disabled={
                  busy ||
                  o.status === "Delivered"
                }

                value={o.status}

                onChange={e =>
                  update(o._id, e.target.value)
                }
              >
                {Object.entries(labels).map(
                  ([value, label]) => (
                    <option
                      key={value}
                      value={value}
                    >
                      {label}
                    </option>
                  )
                )}
              </select>

            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setSelected(o)}
              >
                Xác nhận đã nhận tiền
              </button>
            )}

          </div>
        ))}

      </div>

      <dialog
        ref={dialog}
        className="payment-confirm"
        aria-labelledby="payment-title"

        onCancel={e => {
          e.preventDefault();
          close();
        }}
      >
        {selected && (
          <>
            <div className="pc-heading">

              <span className="pc-symbol">
                ✓
              </span>

              <button
                type="button"
                className="pc-close"
                disabled={busy}
                onClick={close}
                aria-label="Đóng"
              >
                ×
              </button>

            </div>

            <h2 id="payment-title">
              Xác nhận đã nhận tiền
            </h2>

            <p>
              Vui lòng đối chiếu số tiền và
              nội dung chuyển khoản trong
              tài khoản ngân hàng trước khi
              xác nhận.
            </p>

            <div className="pc-details">

              <div>
                <span>Mã đơn hàng</span>

                <b>
                  {selected._id.slice(-6)}
                </b>
              </div>

              <div>
                <span>Số tiền cần nhận</span>

                <strong>
                  {money(selected.amount)}
                </strong>
              </div>

            </div>

            <p className="pc-note">
              Đơn hàng sẽ được đánh dấu đã
              thanh toán sau khi xác nhận.
            </p>

            <div className="pc-actions">

              <button
                type="button"
                disabled={busy}
                onClick={close}
              >
                Hủy
              </button>

              <button
                type="button"
                disabled={busy}

                onClick={() =>
                  update(selected._id)
                }
              >
                {busy
                  ? "Đang xác nhận..."
                  : "Đã nhận đủ tiền"}
              </button>

            </div>
          </>
        )}
      </dialog>

    </div>
  );
}
import React, {
  useContext,
  useState,
  useRef
} from "react";

import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";

import { StoreContext } from "../../context/StoreContext";

import "./Cart.css";

const formatMoney = (amount) => {
  return `${Math.round(
    Number(amount || 0) * 1000
  ).toLocaleString("vi-VN")} ₫`;
};

const Cart = () => {
  const {
    token,
    url,
    cartItems,
    food_list,
    addToCart,
    removeFromCart,
    getTotalCartAmount
  } = useContext(StoreContext);

  const navigate = useNavigate();

  const [code, setCode] = useState("");
  const [promo, setPromo] = useState(null);
  const [busy, setBusy] = useState(false);

  const lock = useRef(false);

  const foods = food_list.filter(
    food => cartItems[food._id] > 0
  );

  const subtotal = getTotalCartAmount();

  const applied =
    promo?.subtotal === subtotal
      ? promo
      : null;

  const discount = applied?.discount || 0;

  const deliveryFee = subtotal > 0 ? 10 : 0;

  const total = subtotal + deliveryFee - discount;

  const totalQuantity = foods.reduce(
    (sum, food) =>
      sum + Number(cartItems[food._id] || 0),
    0
  );

  const changeQuantity = async (id, step) => {
    if (lock.current || busy) return;

    lock.current = true;
    setBusy(true);

    setPromo(null);

    try {
      if (step > 0) {
        await addToCart(id);
      } else {
        await removeFromCart(id);
      }
    } catch (error) {
      toast.error("Không thể cập nhật số lượng");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const applyPromoCode = async (event) => {
    event.preventDefault();

    if (!token) {
      toast.info(
        "Vui lòng đăng nhập để sử dụng mã giảm giá"
      );

      return;
    }

    if (!code.trim() || busy) return;

    try {
      setBusy(true);

      const response = await axios.post(
        `${url}/api/promo/validate`,
        {
          code: code.trim(),
          orderAmount: subtotal
        },
        {
          headers: { token }
        }
      );

      if (!response.data.success) {
        setPromo(null);

        toast.error(
          response.data.message ||
          "Mã giảm giá không hợp lệ"
        );

        return;
      }

      setPromo({
        code: code.trim(),
        subtotal,
        discount: response.data.discount
      });

      toast.success("Áp dụng mã giảm giá thành công!");

    } catch (error) {
      toast.error("Không thể kiểm tra mã giảm giá");
    } finally {
      setBusy(false);
    }
  };

  const handleCheckout = () => {
    if (!token) {
      toast.info("Vui lòng đăng nhập để đặt hàng");
      return;
    }

    if (subtotal <= 0) {
      toast.error("Giỏ hàng đang trống");
      return;
    }

    navigate("/order", {
      state: {
        subtotal,
        discount,
        promoCode: applied?.code || "",
        delivery: deliveryFee
      }
    });
  };

  return (
    <main className="tf-cart">

      <div className="tc-heading">
        <h2>Giỏ hàng của bạn</h2>

        <span>
          {totalQuantity} món ăn
        </span>
      </div>

      {foods.length === 0 ? (

        <div className="tc-empty">

          <div className="tc-empty-icon">
            <svg
              width="52"
              height="52"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M2 3h3l3 13h11l3-10H6" />
              <circle cx="9" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>
          </div>

          <h3>Giỏ hàng đang trống</h3>

          <p>
            Hãy lựa chọn những món ăn yêu thích của bạn.
          </p>

          <button
            type="button"
            onClick={() => navigate("/")}
          >
            Khám phá thực đơn
          </button>

        </div>

      ) : (

        <>

          <div className="tc-products">

            {foods.map(food => (

              <article key={food._id}>

                <img
                  src={`${url}/images/${food.image}`}
                  alt={food.name}
                />

                <div className="tc-product-info">

                  <h3>{food.name}</h3>

                  <small>
                    {formatMoney(food.price)} / phần
                  </small>

                </div>

                <div className="tc-qty">

                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Giảm ${food.name}`}
                    onClick={() =>
                      changeQuantity(food._id, -1)
                    }
                  >
                    −
                  </button>

                  <b>
                    {cartItems[food._id]}
                  </b>

                  <button
                    type="button"
                    disabled={
                      busy ||
                      cartItems[food._id] >= 999
                    }
                    aria-label={`Tăng ${food.name}`}
                    onClick={() =>
                      changeQuantity(food._id, 1)
                    }
                  >
                    +
                  </button>

                </div>

                <strong>
                  {formatMoney(
                    food.price *
                    cartItems[food._id]
                  )}
                </strong>

              </article>

            ))}

          </div>

          <div className="tc-bottom">

            <form onSubmit={applyPromoCode}>

              <h3>Mã khuyến mãi</h3>

              <p>
                Nhập mã giảm giá để nhận ưu đãi.
              </p>

              <div>

                <input
                  placeholder="Nhập mã giảm giá"
                  disabled={busy}
                  value={code}
                  onChange={(event) => {
                    setCode(
                      event.target.value.toUpperCase()
                    );

                    setPromo(null);
                  }}
                />

                <button
                  type="submit"
                  disabled={
                    busy ||
                    !code.trim()
                  }
                >
                  Áp dụng
                </button>

              </div>

              {applied && (
                <small className="tc-discount">
                  Đã giảm {formatMoney(discount)}
                </small>
              )}

              {!applied && code && (
                <small>
                  Nhấn Áp dụng để kiểm tra mã theo
                  giá trị giỏ hàng hiện tại.
                </small>
              )}

            </form>

            <section>

              <h3>Tổng tiền giỏ hàng</h3>

              <p>
                Tạm tính
                <b>{formatMoney(subtotal)}</b>
              </p>

              <p>
                Phí giao hàng
                <b>{formatMoney(deliveryFee)}</b>
              </p>

              <p>
                Giảm giá
                <b>−{formatMoney(discount)}</b>
              </p>

              <hr />

              <p className="tc-total">
                Tổng cộng
                <strong>{formatMoney(total)}</strong>
              </p>

              <button
                type="button"
                disabled={busy || total <= 0}
                onClick={handleCheckout}
              >
                Tiến hành đặt hàng
              </button>

            </section>

          </div>

        </>

      )}

    </main>
  );
};

export default Cart;
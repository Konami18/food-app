import React, {
    useContext,
    useEffect,
    useState,
    useRef
} from "react";

import {
    useLocation,
    useNavigate,
    Link
} from "react-router-dom";

import { toast } from "react-toastify";
import axios from "axios";

import { StoreContext } from "../../context/StoreContext";

import "./PlaceOrder.css";

const formatMoney = (amount) => {
    return `${Math.round(
        Number(amount || 0) * 1000
    ).toLocaleString("vi-VN")} ₫`;
};

const addressFields = {
    label: "Tên địa chỉ",
    firstName: "Họ",
    lastName: "Tên",
    phone: "Số điện thoại",
    street: "Số nhà, đường, phường/xã",
    city: "Tỉnh/Thành phố",
    state: "Quận/Huyện (tùy chọn)",
    zipcode: "Mã bưu điện (tùy chọn)",
    country: "Quốc gia"
};

const PlaceOrder = () => {
    const {
        url,
        token,
        food_list,
        cartItems,
        setCartItems,
        getTotalCartAmount
    } = useContext(StoreContext);

    const { state } = useLocation();

    const navigate = useNavigate();

    const [addresses, setAddresses] = useState(null);

    const [selectedId, setSelectedId] = useState("");

    const [editing, setEditing] = useState(false);

    const [profile, setProfile] = useState({});

    const [payment, setPayment] = useState(null);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");

    const [retry, setRetry] = useState(0);

    const lock = useRef(false);

    const subtotal = getTotalCartAmount();

    const discount =
        state?.subtotal === subtotal
            ? Number(state.discount || 0)
            : 0;

    const deliveryFee =
        subtotal > 0 ? 10 : 0;

    const total =
        subtotal + deliveryFee - discount;

    const items = food_list
        .filter(food => cartItems[food._id] > 0)
        .map(food => ({
            _id: food._id,
            quantity: Number(cartItems[food._id])
        }));

    const post = async (path, body) => {
        const response = await axios.post(
            `${url}/api/${path}`,
            body,
            {
                headers: { token }
            }
        );

        return response.data;
    };

    useEffect(() => {
        if (!token) return;

        let active = true;

        setError("");

        const fetchAddresses = async () => {
            try {
                const response = await axios.post(
                    `${url}/api/address/list`,
                    {},
                    {
                        headers: { token }
                    }
                );

                if (!active) return;

                if (!response.data.success) {
                    throw new Error();
                }

                const savedAddresses =
                    response.data.data || [];

                setAddresses(savedAddresses);

                const defaultAddress =
                    savedAddresses.find(
                        address => address.isDefault
                    ) || savedAddresses[0];

                setSelectedId(
                    defaultAddress?._id || ""
                );

                setEditing(
                    savedAddresses.length === 0
                );

            } catch (error) {
                if (active) {
                    setError(
                        "Không thể tải sổ địa chỉ giao hàng"
                    );
                }
            }
        };

        const fetchProfile = async () => {
            try {
                const response = await axios.get(
                    `${url}/api/user/profile`,
                    {
                        headers: { token }
                    }
                );

                if (active && response.data.success) {
                    setProfile(response.data.data);
                }

            } catch (error) {
                console.error("Không tải được hồ sơ");
            }
        };

        fetchAddresses();
        fetchProfile();

        return () => {
            active = false;
        };

    }, [url, token, retry]);

    const run = async (callback) => {
        if (lock.current) return;

        lock.current = true;
        setBusy(true);

        try {
            await callback();

        } catch (error) {
            toast.error(
                error.response?.data?.message ||
                error.message ||
                "Có lỗi xảy ra"
            );
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };

    const saveAddress = (event) => {
        event.preventDefault();

        const address = Object.fromEntries(
            new FormData(event.currentTarget)
        );

        address.isDefault =
            address.isDefault === "on";

        for (const key of Object.keys(addressFields)) {
            address[key] = address[key].trim();

            if (
                !address[key] &&
                !["state", "zipcode"].includes(key)
            ) {
                toast.error(
                    `Vui lòng nhập ${addressFields[key]}`
                );

                return;
            }
        }

        address.phone =
            address.phone.replace(/[\s.-]/g, "");

        if (!/^(0|\+84)\d{9,10}$/.test(address.phone)) {
            toast.error("Số điện thoại không hợp lệ");
            return;
        }

        run(async () => {
            const response = await post(
                "address/add",
                { address }
            );

            if (!response.success) {
                throw new Error(
                    response.message ||
                    "Không thể lưu địa chỉ"
                );
            }

            const updatedAddresses = response.data;

            setAddresses(updatedAddresses);

            setSelectedId(
                updatedAddresses.at(-1)._id
            );

            setEditing(false);

            toast.success(
                "Đã lưu và chọn địa chỉ giao hàng mới"
            );
        });
    };

    const placeOrder = () => {
        if (!selectedId) {
            toast.error(
                "Vui lòng chọn địa chỉ giao hàng"
            );

            return;
        }

        if (items.length === 0) {
            toast.error("Giỏ hàng đang trống");
            return;
        }

        run(async () => {
            const response = await post(
                "order/place",
                {
                    items,
                    addressId: selectedId,
                    amount: total,

                    promoCode: discount
                        ? state?.promoCode
                        : ""
                }
            );

            if (!response.success) {
                throw new Error(
                    response.message ||
                    "Không thể tạo đơn hàng"
                );
            }

            setPayment(response);
        });
    };

    const verifyPayment = (action) => {
        if (!payment) return;

        run(async () => {
            const response = await post(
                "order/verify",
                {
                    orderId: payment.orderId,
                    action
                }
            );

            if (response.cancelled) {
                setPayment(null);

                toast.info(
                    "Đã hủy đơn hàng. Giỏ hàng được giữ nguyên."
                );

                return;
            }

            if (!response.success) {
                toast.info(
                    response.message ||
                    "Đang chờ xác nhận thanh toán"
                );

                return;
            }

            setCartItems(response.cartData || {});

            navigate("/myorders", {
                replace: true,
                state: {
                    paid: true
                }
            });

            toast.success(
                "Thanh toán thành công!"
            );
        });
    };

    useEffect(() => {
        if (!payment || payment.demo || !token) {
            return;
        }

        let active = true;

        const timer = setInterval(async () => {
            if (lock.current) return;

            try {
                const response = await axios.post(
                    `${url}/api/order/verify`,
                    {
                        orderId: payment.orderId,
                        action: "check"
                    },
                    {
                        headers: { token }
                    }
                );

                if (
                    active &&
                    !lock.current &&
                    response.data.success
                ) {
                    clearInterval(timer);

                    setCartItems(
                        response.data.cartData || {}
                    );

                    navigate("/myorders", {
                        replace: true,
                        state: { paid: true }
                    });

                    toast.success(
                        "Đơn hàng đã được xác nhận thanh toán!"
                    );
                }

            } catch (error) {
                if (
                    error.response?.status === 401 ||
                    error.response?.status === 400
                ) {
                    clearInterval(timer);
                }
            }
        }, 5000);

        return () => {
            active = false;
            clearInterval(timer);
        };

    }, [
        payment,
        token,
        url,
        navigate,
        setCartItems
    ]);

    if (!token) {
        return (
            <div className="tf-pay">
                <h2>Vui lòng đăng nhập</h2>

                <p>
                    Bạn cần đăng nhập để tiến hành đặt hàng.
                </p>

                <Link to="/cart">
                    Quay lại giỏ hàng
                </Link>
            </div>
        );
    }

    if (payment) {
        return (
            <section className="tf-pay">

                <h2>
                    {payment.demo
                        ? "Thanh toán"
                        : "Thanh toán chuyển khoản"}
                </h2>

                <h3>
                    {formatMoney(payment.amount)}
                </h3>

                {payment.demo ? (
                    <>
                        <img
                            width="200"
                            src={payment.qrCode}
                            alt="Mã QR mô phỏng"
                        />

                        <p>
                            Quét mã QR để thanh toán đơn hàng.
                        </p>
                    </>
                ) : (
                    <>

                        <div className="tf-bank">

                            <p>
                                Ngân hàng
                                <b>{payment.bank}</b>
                            </p>

                            <p>
                                Số tài khoản
                                <b>{payment.accountNumber}</b>
                            </p>

                            <p>
                                Chủ tài khoản
                                <b>{payment.accountName}</b>
                            </p>

                        </div>

                        <p>
                            Hệ thống sẽ tự kiểm tra trạng thái
                            thanh toán mỗi 5 giây.
                        </p>

                    </>
                )}

                <p>
                    Nội dung chuyển khoản
                    {" "}
                    <b>{payment.content}</b>
                </p>

                <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                        verifyPayment(
                            payment.demo ? "demo" : "check"
                        )
                    }
                >
                    {busy
                        ? "Đang xử lý..."
                        : payment.demo
                            ? "Xác nhận thanh toán"
                            : "Kiểm tra thanh toán"}
                </button>

                <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                        verifyPayment("cancel")
                    }
                >
                    Hủy đơn 
                </button>

            </section>
        );
    }

    return (
        <main className="tf-checkout">

            <section>

                <div className="tf-checkout-heading">

                    <h2>Thông tin giao hàng</h2>

                    <p>
                        Lựa chọn địa chỉ nhận món ăn của bạn.
                    </p>

                </div>

                {error && (
                    <div className="tf-address-error">

                        <p>{error}</p>

                        <button
                            type="button"
                            onClick={() =>
                                setRetry(prev => prev + 1)
                            }
                        >
                            Thử lại
                        </button>

                    </div>
                )}

                {!addresses && !error && (
                    <p>Đang tải địa chỉ giao hàng...</p>
                )}

                {addresses && !editing && (
                    <>

                        {addresses.map(address => (
                            <label
                                className="tf-address"
                                key={address._id}
                            >

                                <input
                                    type="radio"
                                    name="destination"
                                    checked={
                                        selectedId === address._id
                                    }
                                    onChange={() =>
                                        setSelectedId(address._id)
                                    }
                                />

                                <span>

                                    <strong>
                                        {address.label}
                                    </strong>

                                    {address.isDefault && (
                                        <em>Mặc định</em>
                                    )}

                                    <b>
                                        {address.firstName}
                                        {" "}
                                        {address.lastName}
                                        {" · "}
                                        {address.phone}
                                    </b>

                                    {[
                                        address.street,
                                        address.state,
                                        address.city,
                                        address.country,
                                        address.zipcode
                                    ]
                                        .filter(Boolean)
                                        .join(", ")}

                                </span>

                            </label>
                        ))}

                        <button
                            type="button"
                            className="tf-new"
                            onClick={() => setEditing(true)}
                        >
                            + Thêm địa chỉ giao hàng mới
                        </button>

                    </>
                )}

                {editing && (

                    <form onSubmit={saveAddress}>

                        <h3>Thêm địa chỉ mới</h3>

                        {Object.entries(addressFields).map(
                            ([key, label]) => (

                                <label key={key}>

                                    {label}

                                    <input
                                        name={key}
                                        type={
                                            key === "phone"
                                                ? "tel"
                                                : "text"
                                        }
                                        required={
                                            !["state", "zipcode"]
                                                .includes(key)
                                        }
                                        defaultValue={
                                            key === "country"
                                                ? "Việt Nam"
                                                : key === "phone"
                                                    ? profile.phone || ""
                                                    : ""
                                        }
                                        placeholder={
                                            key === "label"
                                                ? "Nhà riêng, Công ty..."
                                                : label
                                        }
                                    />

                                </label>

                            )
                        )}

                        <label>

                            <input
                                type="checkbox"
                                name="isDefault"
                                defaultChecked={
                                    addresses?.length === 0
                                }
                            />

                            {" "}Đặt làm địa chỉ mặc định

                        </label>

                        <button
                            type="submit"
                            disabled={busy}
                        >
                            {busy
                                ? "Đang lưu..."
                                : "Lưu và chọn địa chỉ"}
                        </button>

                        {addresses?.length > 0 && (

                            <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                    setEditing(false)
                                }
                            >
                                Hủy bỏ
                            </button>

                        )}

                    </form>

                )}

                {profile.email && (
                    <div className="tf-checkout-email">

                        <span>
                            Email nhận thông tin đơn hàng
                        </span>

                        <b>{profile.email}</b>

                    </div>
                )}

            </section>

            <aside>

                <h2>Đơn hàng của bạn</h2>

                {items.map(item => {
                    const food = food_list.find(
                        food => food._id === item._id
                    );

                    return (
                        <div
                            className="tf-checkout-product"
                            key={item._id}
                        >

                            <img
                                src={`${url}/images/${food.image}`}
                                alt={food.name}
                            />

                            <span>
                                {food.name}
                                <small>
                                    Số lượng: {item.quantity}
                                </small>
                            </span>

                            <b>
                                {formatMoney(
                                    food.price * item.quantity
                                )}
                            </b>

                        </div>
                    );
                })}

                {items.length === 0 && (
                    <Link to="/cart">
                        Kiểm tra giỏ hàng
                    </Link>
                )}

                <hr />

                <div>
                    Tạm tính
                    <b>{formatMoney(subtotal)}</b>
                </div>

                <div>
                    Phí giao hàng
                    <b>{formatMoney(deliveryFee)}</b>
                </div>

                <div>
                    Giảm giá
                    <b>−{formatMoney(discount)}</b>
                </div>

                <hr />

                <div className="tf-final-total">

                    Tổng thanh toán

                    <strong>
                        {formatMoney(total)}
                    </strong>

                </div>

                <button
                    type="button"
                    disabled={
                        busy ||
                        editing ||
                        !selectedId ||
                        total <= 0
                    }
                    onClick={placeOrder}
                >
                    {busy
                        ? "Đang xử lý..."
                        : "Tiến hành thanh toán"}
                </button>

            </aside>

        </main>
    );
};

export default PlaceOrder;
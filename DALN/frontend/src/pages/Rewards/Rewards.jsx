import React, {
    useContext,
    useEffect,
    useState,
    useCallback,
    useRef
} from "react";

import axios from "axios";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import { StoreContext } from "../../context/StoreContext";

import "./Rewards.css";

const money = (n) =>
    Math.round(n * 1000).toLocaleString("vi-VN") + " ₫";

const number = (n) =>
    Number(n || 0).toLocaleString("vi-VN");

const status = (v) =>
    !v.isActive
        ? "Đã khóa"
        : v.usedCount >= v.usageLimit
            ? "Đã dùng / giữ cho đơn"
            : new Date(v.validUntil) < new Date()
                ? "Hết hạn"
                : "Có thể sử dụng";

export default function Rewards() {
    const {
        url,
        token,
        refreshLoyaltyPoints
    } = useContext(StoreContext);

    const navigate = useNavigate();

    const [data, setData] = useState(null);

    const [tab, setTab] = useState("rewards");

    const [selected, setSelected] = useState(null);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");

    const lock = useRef(false);

    const load = useCallback(async () => {
        try {
            const { data } = await axios.post(
                url + "/api/loyalty/rewards",
                {},
                {
                    headers: { token }
                }
            );

            if (!data.success) {
                throw new Error(data.message);
            }

            setData(data);
            setError("");

        } catch (e) {
            setError(
                e.response?.data?.message ||
                "Không tải được phần thưởng"
            );
        }
    }, [url, token]);

    useEffect(() => {
        setData(null);
        setSelected(null);

        if (token) {
            load();
        }
    }, [token, load]);

    async function redeem() {
        if (lock.current || !selected) {
            return;
        }

        lock.current = true;

        setBusy(true);

        try {
            const { data } = await axios.post(
                url + "/api/loyalty/redeem",
                {
                    points: selected.pointsRequired
                },
                {
                    headers: { token }
                }
            );

            if (!data.success) {
                throw new Error(data.message);
            }

            toast.success("Đổi voucher thành công!");

            setSelected(null);

            setTab("mine");

            await Promise.all([
                load(),
                refreshLoyaltyPoints()
            ]);

        } catch (e) {
            toast.error(
                e.response?.data?.message ||
                e.message ||
                "Không thể đổi voucher"
            );

            await load();

        } finally {
            lock.current = false;
            setBusy(false);
        }
    }

    async function copy(code) {
        try {
            await navigator.clipboard.writeText(code);

            toast.success("Đã sao chép mã");

        } catch {
            toast.info(
                "Bạn có thể bôi đen mã và sao chép thủ công"
            );
        }
    }

    if (!token) {
        return (
            <main className="tf-rewards">
                <h2>
                    Vui lòng đăng nhập để đổi điểm thưởng
                </h2>
            </main>
        );
    }

    const points = data?.currentPoints || 0;

    return (
        <main className="tf-rewards">

            <header>
                <h2>Đổi điểm nhận ưu đãi</h2>

                <p>
                    Tích điểm mỗi đơn hàng, đổi voucher
                    cho lần mua tiếp theo.
                </p>
            </header>

            <section className="tr-balance">
                <div>
                    <p>Điểm thưởng của bạn</p>

                    <strong>
                        {data ? number(points) : "—"}
                    </strong>

                    <span> điểm</span>
                </div>

                <div className="tr-rule">
                    1.000 ₫ chi tiêu = 1 điểm

                    <br />

                    Điểm được cộng khi giao hàng thành công.
                </div>
            </section>

            <nav className="tr-tabs">
                <button
                    className={
                        tab === "rewards" ? "active" : ""
                    }

                    onClick={() => setTab("rewards")}
                >
                    Đổi voucher
                </button>

                <button
                    className={
                        tab === "mine" ? "active" : ""
                    }

                    onClick={() => {
                        setTab("mine");
                        load();
                    }}
                >
                    Voucher của tôi (
                    {data?.vouchers.length || 0})
                </button>
            </nav>

            {error && (
                <p role="alert">
                    {error}

                    <button onClick={load}>
                        Thử lại
                    </button>
                </p>
            )}

            {!data && !error && (
                <p>Đang tải phần thưởng...</p>
            )}

            {data && tab === "rewards" && (
                <div className="tr-grid">

                    {data.rewards.map(r => {
                        const enough =
                            points >= r.pointsRequired;

                        return (
                            <article
                                key={r.pointsRequired}
                                className="tr-ticket"
                            >
                                <div className="tr-ticket-head">

                                    <span>
                                        VOUCHER 
                                    </span>

                                    <h3>
                                        {money(r.discount)}
                                    </h3>

                                    <p>
                                        Giảm trực tiếp tiền món ăn
                                    </p>
                                </div>

                                <div className="tr-ticket-body">

                                    <b>
                                        {number(r.pointsRequired)}
                                        {" "}điểm
                                    </b>

                                    <p>
                                        Hạn dùng 30 ngày · 1 lượt dùng
                                    </p>

                                    <p>
                                        Đơn từ {money(r.discount)}
                                    </p>

                                    <div className="tr-progress">
                                        <span
                                            style={{
                                                width:
                                                    Math.min(
                                                        100,
                                                        points /
                                                        r.pointsRequired *
                                                        100
                                                    ) + "%"
                                            }}
                                        />
                                    </div>

                                    <button
                                        type="button"

                                        disabled={!enough || busy}

                                        onClick={() =>
                                            setSelected(r)
                                        }
                                    >
                                        {enough
                                            ? "Đổi ngay"
                                            : "Còn thiếu " +
                                            number(
                                                r.pointsRequired -
                                                points
                                            ) +
                                            " điểm"
                                        }
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {data && tab === "mine" && (
                <div className="tr-grid">

                    {!data.vouchers.length && (
                        <p>
                            Bạn chưa có voucher.
                            Hãy đổi điểm để nhận ưu đãi.
                        </p>
                    )}

                    {data.vouchers.map(v => (
                        <article
                            key={v._id}
                            className="tr-ticket"
                        >
                            <div className="tr-ticket-head">

                                <span>{status(v)}</span>

                                <h3>
                                    {money(v.discountValue)}
                                </h3>

                                <p>
                                    Đơn từ {money(v.minOrderAmount)}
                                </p>

                            </div>

                            <div className="tr-ticket-body">

                                <code>{v.code}</code>

                                <p>
                                    Đã đổi {number(v.pointsCost)} điểm
                                </p>

                                <p>
                                    HSD{" "}
                                    {new Date(v.validUntil)
                                        .toLocaleDateString("vi-VN")}
                                </p>

                                <button
                                    disabled={
                                        status(v) !==
                                        "Có thể sử dụng"
                                    }

                                    onClick={() => copy(v.code)}
                                >
                                    Sao chép mã
                                </button>

                                <button
                                    className="tr-secondary"

                                    onClick={() => navigate("/cart")}
                                >
                                    Đến giỏ hàng
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {selected && (
                <div
                    className="tr-overlay"

                    onClick={() =>
                        !busy && setSelected(null)
                    }
                >
                    <section
                        className="tr-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Xác nhận đổi voucher"

                        onClick={e => e.stopPropagation()}
                    >
                        <h3>Xác nhận đổi voucher</h3>

                        <strong>
                            {money(selected.discount)}
                        </strong>

                        <p>
                            Bạn sẽ dùng{" "}
                            {number(selected.pointsRequired)}
                            {" "}điểm để nhận voucher có hạn 30 ngày.
                        </p>

                        <p>
                            Điểm còn lại:{" "}

                            <b>
                                {number(
                                    points -
                                    selected.pointsRequired
                                )}
                            </b>
                        </p>

                        <div>
                            <button
                                className="tr-secondary"

                                disabled={busy}

                                onClick={() => setSelected(null)}
                            >
                                Hủy
                            </button>

                            <button
                                disabled={busy}
                                onClick={redeem}
                            >
                                {busy
                                    ? "Đang đổi..."
                                    : "Xác nhận đổi"
                                }
                            </button>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}
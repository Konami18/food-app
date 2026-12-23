import React, {
    useEffect,
    useState,
    useRef
} from "react";

import axios from "axios";

import "./Customers.css";

const money = n =>
    Math.round(Number(n || 0) * 1000)
        .toLocaleString("vi-VN") + " ₫";

const num = n =>
    Number(n || 0).toLocaleString("vi-VN");

const date = value =>
    value
        ? new Date(value).toLocaleDateString("vi-VN")
        : "—";

const statuses = {
    "Order Placed": "Đã đặt hàng",
    "Food Processing": "Đang chuẩn bị",
    "Out for delivery": "Đang giao",
    "Delivered": "Đã giao thành công"
};

function Pagination({
    page,
    total,
    size,
    onChange
}) {

    const pages = Math.max(
        1,
        Math.ceil(total / size)
    );

    return (
        <div className="cm-pagination">

            <span>
                Trang {page} / {pages}
            </span>

            <button
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
            >
                Trước
            </button>

            <button
                disabled={page >= pages}
                onClick={() => onChange(page + 1)}
            >
                Sau
            </button>

        </div>
    );
}

function CustomerDetails({
    customer,
    url,
    token,
    onClose
}) {

    const dialog = useRef(null);

    const [page, setPage] = useState(1);

    const [result, setResult] = useState(null);

    const [error, setError] = useState("");

    const [retry, setRetry] = useState(0);

    useEffect(() => {
        if (!dialog.current.open) {
            dialog.current.showModal();
        }
    }, []);

    useEffect(() => {

        const controller = new AbortController();

        setResult(null);

        setError("");

        axios.get(
            url +
            "/api/user/customers/" +
            customer._id +
            "/orders",

            {
                params: { page },

                headers: { token },

                signal: controller.signal
            }

        ).then(({ data }) => {

            if (!data.success) {
                throw Error(data.message);
            }

            setResult(data);

        }).catch(e => {

            if (!controller.signal.aborted) {

                setError(
                    e.response?.data?.message ||
                    "Không tải được lịch sử đơn hàng"
                );
            }
        });

        return () => controller.abort();

    }, [
        url,
        token,
        customer._id,
        page,
        retry
    ]);

    return (
        <dialog
            ref={dialog}
            className="cm-dialog"
            aria-labelledby="cm-customer-name"

            onCancel={e => {
                e.preventDefault();
                onClose();
            }}
        >

            <div className="cm-dialog-heading">

                <div>
                    <p>Thông tin khách hàng</p>

                    <h2 id="cm-customer-name">
                        {customer.name}
                    </h2>
                </div>

                <button
                    className="cm-close"
                    onClick={onClose}
                    aria-label="Đóng"
                >
                    ×
                </button>

            </div>

            <div className="cm-profile">

                <div>
                    <small>Email</small>

                    <b>{customer.email}</b>
                </div>

                <div>
                    <small>Số điện thoại</small>

                    <b>
                        {customer.phone ||
                            "Chưa cập nhật"}
                    </b>
                </div>

                <div>
                    <small>Ngày đăng ký</small>

                    <b>{date(customer.createdAt)}</b>
                </div>

                <div>
                    <small>Điểm thưởng</small>

                    <b>
                        {num(customer.loyaltyPoints)} điểm
                    </b>
                </div>

                <div>
                    <small>Đơn đã giao</small>

                    <b>
                        {num(customer.completed)}
                        {" / "}
                        {num(customer.orders)}
                    </b>
                </div>

                <div>
                    <small>Chi tiêu đơn đã giao</small>

                    <b className="cm-price">
                        {money(customer.spent)}
                    </b>
                </div>

            </div>

            <h3>Lịch sử đơn hàng</h3>

            {error && (
                <p className="cm-message">
                    {error}

                    <button
                        onClick={() => setRetry(r => r + 1)}
                    >
                        Thử lại
                    </button>
                </p>
            )}

            {!result && !error && (
                <p className="cm-message">
                    Đang tải...
                </p>
            )}

            {result && (
                <>

                    {result.data.length === 0 ? (

                        <p className="cm-message">
                            Khách hàng chưa có đơn hàng.
                        </p>

                    ) : (

                        result.data.map(order => (

                            <article
                                className="cm-order"
                                key={order._id}
                            >

                                <div>
                                    <b>
                                        #{order._id.slice(-6)
                                            .toUpperCase()}
                                    </b>

                                    <small>
                                        {date(order.date)}
                                    </small>
                                </div>

                                <p>
                                    {order.items?.map(
                                        item =>
                                            item.name +
                                            " × " +
                                            item.quantity
                                    ).join(", ") || "—"}
                                </p>

                                <div>

                                    <strong>
                                        {money(order.amount)}
                                    </strong>

                                    <small>
                                        {order.payment

                                            ? "Đã thanh toán"

                                            : "Chưa thanh toán"}

                                        {" · "}

                                        {statuses[order.status]
                                            || order.status}
                                    </small>

                                </div>

                            </article>
                        ))
                    )}

                    <Pagination

                        page={page}

                        total={result.total}

                        size={result.pageSize}

                        onChange={setPage}

                    />

                </>
            )}

        </dialog>
    );
}

export default function Customers({ url }) {

    const token =
        localStorage.getItem("adminToken");

    const [draft, setDraft] = useState("");

    const [search, setSearch] = useState("");

    const [page, setPage] = useState(1);

    const [result, setResult] = useState(null);

    const [error, setError] = useState("");

    const [retry, setRetry] = useState(0);

    const [selected, setSelected] = useState(null);

    useEffect(() => {

        const controller = new AbortController();

        setError("");

        setResult(null);

        axios.get(
            url + "/api/user/customers",

            {
                params: {
                    search,
                    page
                },

                headers: { token },

                signal: controller.signal
            }

        ).then(({ data }) => {

            if (!data.success) {

                throw Error(data.message);
            }

            setResult(data);

        }).catch(e => {

            if (!controller.signal.aborted) {

                setError(
                    e.response?.data?.message ||
                    "Không tải được danh sách khách hàng"
                );
            }
        });

        return () => controller.abort();

    }, [
        url,
        token,
        search,
        page,
        retry
    ]);

    function find(e) {

        e.preventDefault();

        setPage(1);

        setSearch(draft.trim());
    }

    return (
        <section className="cm-page">

            <header className="cm-header">

                <div>
                    <h2>Quản lý khách hàng</h2>

                    <p>
                        Tra cứu thông tin, điểm thưởng
                        và lịch sử mua hàng.
                    </p>
                </div>

                <button
                    onClick={() => setRetry(r => r + 1)}
                >
                    Làm mới
                </button>

            </header>

            <div className="cm-stats">

                <div>

                    <span>Tổng khách hàng</span>

                    <strong>
                        {result
                            ? num(result.total)
                            : "—"}
                    </strong>

                    <small>
                        Tài khoản khách hàng đã đăng ký
                    </small>

                </div>

                <div>

                    <span>Kết quả tìm kiếm</span>

                    <strong>
                        {result
                            ? num(result.matched)
                            : "—"}
                    </strong>

                    <small>
                        {search
                            ? "Từ khóa: " + search
                            : "Tất cả khách hàng"}
                    </small>

                </div>

            </div>

            <section className="cm-card">

                <div className="cm-card-head">

                    <h3>Danh sách khách hàng</h3>

                    <form onSubmit={find}>

                        <input
                            aria-label="Tìm khách hàng"

                            placeholder="Tên, email hoặc số điện thoại"

                            value={draft}

                            onChange={e =>
                                setDraft(e.target.value)
                            }
                        />

                        <button type="submit">
                            Tìm kiếm
                        </button>

                        {search && (

                            <button
                                type="button"

                                className="cm-reset"

                                onClick={() => {

                                    setDraft("");

                                    setSearch("");

                                    setPage(1);
                                }}
                            >
                                Xóa lọc
                            </button>

                        )}

                    </form>

                </div>

                {error && (

                    <p className="cm-message">

                        {error}

                        <button
                            onClick={() =>
                                setRetry(r => r + 1)
                            }
                        >
                            Thử lại
                        </button>

                    </p>

                )}

                {!result && !error && (

                    <p className="cm-message">
                        Đang tải danh sách...
                    </p>

                )}

                {result && (
                    <>

                        <div className="cm-table-wrap">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Khách hàng</th>

                                        <th>Điện thoại</th>

                                        <th>Điểm thưởng</th>

                                        <th>Đơn đã giao / tổng</th>

                                        <th>Chi tiêu đã giao</th>

                                        <th>Ngày đăng ký</th>

                                        <th>Thao tác</th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {result.data.map(c => (

                                        <tr key={c._id}>

                                            <td>

                                                <div className="cm-person">

                                                    <span className="cm-avatar">

                                                        {(c.name || "?")
                                                            .trim()
                                                            .charAt(0)
                                                            .toUpperCase()}

                                                    </span>

                                                    <div>

                                                        <b>
                                                            {c.name}
                                                        </b>

                                                        <small>
                                                            {c.email}
                                                        </small>

                                                    </div>

                                                </div>

                                            </td>

                                            <td>
                                                {c.phone || "—"}
                                            </td>

                                            <td>

                                                <span className="cm-points">

                                                    {num(c.loyaltyPoints)}
                                                    {" "}điểm

                                                </span>

                                            </td>

                                            <td>
                                                {num(c.completed)}
                                                {" / "}
                                                {num(c.orders)}
                                            </td>

                                            <td className="cm-price">

                                                {money(c.spent)}

                                            </td>

                                            <td>

                                                {date(c.createdAt)}

                                            </td>

                                            <td>

                                                <button
                                                    className="cm-view"

                                                    onClick={() =>
                                                        setSelected(c)
                                                    }
                                                >
                                                    Xem chi tiết
                                                </button>

                                            </td>

                                        </tr>

                                    ))}

                                    {!result.data.length && (

                                        <tr>

                                            <td
                                                colSpan={7}
                                                className="cm-message"
                                            >
                                                Không tìm thấy khách hàng.
                                            </td>

                                        </tr>

                                    )}

                                </tbody>

                            </table>

                        </div>

                        <Pagination

                            page={page}

                            total={result.matched}

                            size={result.pageSize}

                            onChange={setPage}

                        />

                    </>
                )}

            </section>

            {selected && (

                <CustomerDetails

                    customer={selected}

                    url={url}

                    token={token}

                    onClose={() => setSelected(null)}

                />

            )}

        </section>
    );
}
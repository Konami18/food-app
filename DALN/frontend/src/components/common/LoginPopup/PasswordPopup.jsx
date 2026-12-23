import {
    useContext,
    useEffect,
    useRef,
    useState
} from "react";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import axios from "axios";

import { StoreContext } from "../../../context/StoreContext";

import "./LoginPopup.css";

const PasswordPopup = ({ mode, setShowLogin }) => {

    const {
        url,
        token,
        setToken
    } = useContext(StoreContext);

    const navigate = useNavigate();

    const dialog = useRef(null);

    const change = mode === "change";

    const [ready, setReady] = useState(false);

    const [email, setEmail] = useState("");

    const [current, setCurrent] = useState("");

    const [otp, setOtp] = useState("");

    const [error, setError] = useState("");

    const [busy, setBusy] = useState(false);

    const [wait, setWait] = useState(0);

    const [show, setShow] = useState(false);

    const title = change

        ? "Đổi mật khẩu"

        : ready

            ? "Đặt lại mật khẩu"

            : "Quên mật khẩu?";


    useEffect(() => {

        const el = dialog.current;

        el.showModal();

        return () => el.close();

    }, []);


    useEffect(() => {

        if (!wait) return;

        const id = setTimeout(() => {

            setWait(wait - 1);

        }, 1000);

        return () => clearTimeout(id);

    }, [wait]);


    function login() {

        localStorage.removeItem("token");

        setToken("");

        navigate("/", {
            replace: true
        });

        setShowLogin(true);
    }

  
    async function request(send, fields = {}) {

        if (busy) return;

        setError("");

        setBusy(true);

        const path = change

            ? "change-password"

            : send

                ? "forgot-password"

                : "reset-password";

        const body = change

            ? {

                currentPassword: current,

                action: send
                    ? "send-otp"
                    : "confirm"
            }

            : {
                email: email.trim()
            };

        try {

            const { data } = await axios.post(

                `${url}/api/user/${path}`,

                {
                    ...body,
                    ...fields
                },

                {
                    headers: change
                        ? { token }
                        : {},

                    timeout: 60000
                }
            );

            if (!data.success) {

                setError(data.message);

                return;
            }

            if (send) {

                setOtp("");

                setReady(true);

                setWait(60);

            } else {

                login();

                toast.success(data.message);
            }

        } catch (error) {

            if (

                change &&

                error.response?.status === 401

            ) {

                login();

                toast.info(
                    "Vui lòng đăng nhập lại."
                );

            } else {

                setError(

                    error.response?.data?.message ||

                    "Không kết nối được máy chủ."
                );
            }

        } finally {

            setBusy(false);
        }
    }

   

    function submit(event) {

        event.preventDefault();

        if (!ready) {

            if (

                !change &&

                event.nativeEvent.submitter?.name === "hasCode"

            ) {

                setError("");

                setReady(true);

                return;
            }

            return request(true);
        }

        const form = new FormData(
            event.currentTarget
        );

        const newPassword = form.get("newPassword");

        const confirmPassword =
            form.get("confirmPassword");

        if (newPassword !== confirmPassword) {

            setError(
                "Mật khẩu xác nhận không khớp."
            );

            return;
        }

        if (change && newPassword === current) {

            setError(
                "Mật khẩu mới phải khác mật khẩu hiện tại."
            );

            return;
        }

        return request(false, {

            otp,

            newPassword,

            confirmPassword
        });
    }

    return (

        <dialog

            ref={dialog}

            className="pw-dialog"

            aria-labelledby="pw-title"

            onCancel={(event) => {

                event.preventDefault();

                if (!busy) {

                    setShowLogin(false);
                }
            }}
        >

            <form

                className="login-popup-container pw-form"

                onSubmit={submit}

            >

                {/* TIÊU ĐỀ */}

                <div className="login-popup-title">

                    <h2 id="pw-title">
                        {title}
                    </h2>

                    <button

                        type="button"

                        className="pw-link pw-close"

                        disabled={busy}

                        aria-label="Đóng"

                        onClick={() => setShowLogin(false)}

                    >
                        ×
                    </button>

                </div>

                {/* ĐỔI MẬT KHẨU */}

                {change ? (

                    <label>

                        Mật khẩu hiện tại

                        <input

                            type="password"

                            name="currentPassword"

                            placeholder="Nhập mật khẩu hiện tại"

                            autoComplete="current-password"

                            value={current}

                            onChange={(e) =>
                                setCurrent(e.target.value)
                            }

                            disabled={busy}

                            required
                        />

                    </label>

                ) : (


                    <label>

                        Email đã đăng ký

                        <input

                            type="email"

                            name="email"

                            placeholder="Nhập email của bạn"

                            autoComplete="email"

                            value={email}

                            onChange={(e) =>
                                setEmail(e.target.value)
                            }

                            readOnly={ready}

                            disabled={busy}

                            required
                        />

                    </label>

                )}

                {!ready && change && (

                    <p>
                        Mã OTP sẽ được gửi tới email
                        đăng ký của tài khoản này.
                    </p>

                )}

                {/* SAU KHI GỬI OTP */}

                {ready && (

                    <>

                        <p>
                            Kiểm tra hộp thư và thư rác.
                            OTP có hiệu lực 10 phút,
                            tối đa 5 lượt thử.
                        </p>

                        <label>

                            Mã xác nhận OTP

                            <input

                                name="otp"

                                type="text"

                                placeholder="Nhập mã OTP gồm 6 số"

                                inputMode="numeric"

                                autoComplete="one-time-code"

                                pattern="[0-9]{6}"

                                maxLength={6}

                                value={otp}

                                onChange={(e) =>

                                    setOtp(
                                        e.target.value.replace(
                                            /\D/g,
                                            ""
                                        )
                                    )
                                }

                                required
                            />

                        </label>

                        <div className="pw-actions">

                            <button

                                type="button"

                                className="pw-link"

                                disabled={busy || wait > 0}

                                onClick={() => request(true)}

                            >

                                {wait

                                    ? `Gửi lại sau ${wait}s`

                                    : "Gửi lại mã"}

                            </button>

                            {!change && (

                                <button

                                    type="button"

                                    className="pw-link"

                                    disabled={busy}

                                    onClick={() => {

                                        setReady(false);

                                        setError("");

                                        setOtp("");

                                        setShow(false);
                                    }}

                                >

                                    Sửa email

                                </button>

                            )}

                        </div>

                        {/* MẬT KHẨU MỚI */}

                        <label>

                            Mật khẩu mới

                            <input

                                name="newPassword"

                                type={show
                                    ? "text"
                                    : "password"
                                }

                                minLength={8}

                                placeholder="Ít nhất 8 ký tự"

                                autoComplete="new-password"

                                required
                            />

                        </label>

                        <label>

                            Xác nhận mật khẩu mới

                            <input

                                name="confirmPassword"

                                type={show
                                    ? "text"
                                    : "password"
                                }

                                minLength={8}

                                placeholder="Nhập lại mật khẩu mới"

                                autoComplete="new-password"

                                required
                            />

                        </label>

                        <label className="pw-check">

                            <input

                                type="checkbox"

                                checked={show}

                                onChange={(e) =>
                                    setShow(e.target.checked)
                                }
                            />

                            Hiện mật khẩu mới

                        </label>

                    </>

                )}

                {/* HIỂN THỊ LỖI */}

                {error && (

                    <p

                        role="alert"

                        className="pw-error"

                    >
                        {error}
                    </p>

                )}

                {/* NÚT XÁC NHẬN */}

                <button

                    type="submit"

                    disabled={busy}

                >

                    {busy

                        ? "Đang xử lý..."

                        : ready

                            ? title

                            : "Gửi mã xác nhận"}

                </button>

                {/* QUAY LẠI ĐĂNG NHẬP */}

                {!change && (

                    <div className="pw-actions">

                        <button

                            type="button"

                            className="pw-link"

                            disabled={busy}

                            onClick={() => setShowLogin(true)}

                        >

                            Quay lại đăng nhập

                        </button>

                        {!ready && (

                            <button

                                type="submit"

                                className="pw-link"

                                name="hasCode"

                                disabled={busy}

                            >

                                Tôi đã có mã

                            </button>

                        )}

                    </div>

                )}

            </form>

        </dialog>
    );
};

export default PasswordPopup;
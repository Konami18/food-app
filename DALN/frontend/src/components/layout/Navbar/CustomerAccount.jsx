import React, {
    useEffect,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import axios from "axios";

import { assets } from "../../../admin/assets/assets";
import "./CustomerAccount.css";

const CustomerAccount = ({
    url,
    token,
    points,
    logout,
    changePassword
}) => {
    const { t } = useTranslation();

    const menu = useRef(null);
    const dialog = useRef(null);

    const [profile, setProfile] = useState(null);
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [remove, setRemove] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    const api = `${url}/api/user/profile`;

    useEffect(() => {
        const controller = new AbortController();

        const fetchProfile = async () => {
            try {
                const response = await axios.get(api, {
                    headers: { token },
                    signal: controller.signal
                });

                if (response.data.success) {
                    setProfile(response.data.data);
                } else {
                    setError(
                        response.data.message ||
                        "Không thể tải thông tin cá nhân"
                    );
                }

            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(
                        error.response?.data?.message ||
                        "Không thể tải thông tin cá nhân"
                    );
                }
            }
        };

        fetchProfile();

        return () => controller.abort();

    }, [api, token, retry]);

    useEffect(() => {
        if (!file) return;

        const objectUrl = URL.createObjectURL(file);

        setPreview(objectUrl);

        return () => {
            URL.revokeObjectURL(objectUrl);
        };

    }, [file]);

    useEffect(() => {
        const handleOutside = (event) => {
            if (
                menu.current &&
                !menu.current.contains(event.target)
            ) {
                menu.current.open = false;
            }
        };

        document.addEventListener(
            "pointerdown",
            handleOutside
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutside
            );
        };

    }, []);

    const openProfile = () => {
        setFile(null);
        setPreview("");
        setRemove(false);

        if (profile) {
            setError("");
        }

        dialog.current?.showModal();
    };

    const closeProfile = () => {
        if (saving) return;

        dialog.current?.close();
    };

    const handleImageChange = (event) => {
        const image = event.target.files?.[0];

        event.target.value = "";

        if (!image) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(image.type)) {
            setError("Chỉ hỗ trợ ảnh JPG, PNG và WebP");
            return;
        }

        if (image.size > 5 * 1024 * 1024) {
            setError("Ảnh đại diện không được vượt quá 5MB");
            return;
        }

        setError("");
        setRemove(false);
        setFile(image);
    };

    const removeAvatar = () => {
        setFile(null);
        setPreview("");
        setRemove(true);
        setError("");
    };

    const saveProfile = async (event) => {
        event.preventDefault();

        if (saving) return;

        const formData = new FormData(
            event.currentTarget
        );

        const name = String(
            formData.get("name") || ""
        ).trim();

        const phone = String(
            formData.get("phone") || ""
        ).replace(/[\s.-]/g, "");

        if (!name) {
            setError("Vui lòng nhập họ và tên");
            return;
        }

        if (phone && !/^(0|\+84)\d{9,10}$/.test(phone)) {
            setError("Số điện thoại không hợp lệ");
            return;
        }

        formData.set("name", name);
        formData.set("phone", phone);

        if (file) {
            formData.set("avatar", file);
        }

        if (remove) {
            formData.set("removeAvatar", "1");
        }

        try {
            setSaving(true);
            setError("");

            const response = await axios.put(
                api,
                formData,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                setProfile(response.data.data);

                dialog.current?.close();

                toast.success(
                    "Cập nhật thông tin cá nhân thành công!"
                );
            } else {
                setError(
                    response.data.message ||
                    "Không thể cập nhật thông tin"
                );
            }

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Không thể cập nhật thông tin cá nhân"
            );
        } finally {
            setSaving(false);
        }
    };

    const avatar =
        profile?.avatar || assets.profile_icon;

    return (
        <>
            <details
                className="tf-account"
                ref={menu}
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        menu.current.open = false;
                    }
                }}
            >

                <summary aria-label="Tài khoản khách hàng">

                    <img
                        src={avatar}
                        alt="Ảnh đại diện"
                        className="tf-navbar-avatar"
                    />

                </summary>

                <div
                    className="tf-links"
                    onClick={() => {
                        menu.current.open = false;
                    }}
                >

                    <div className="tf-menu-header">

                        <img
                            src={avatar}
                            alt=""
                        />

                        <div>
                            <strong>
                                {profile?.name || "Khách hàng"}
                            </strong>

                            <p>
                                {profile?.email || ""}
                            </p>
                        </div>

                    </div>

                    <button
                        type="button"
                        onClick={openProfile}
                    >

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <circle cx="12" cy="7" r="4" />
                            <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
                        </svg>

                        Thông tin cá nhân

                    </button>

                    <Link to="/myorders">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <path d="M3 7l9-5 9 5v10l-9 5-9-5z" />
                            <path d="M3 7l9 5 9-5" />
                            <path d="M12 12v10" />
                        </svg>

                        {t("nav.orders")}

                    </Link>

                    <Link to="/favorites">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z" />
                        </svg>

                        {t("nav.favorites")}

                    </Link>

                    <Link to="/addresses">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z" />
                            <circle cx="12" cy="10" r="3" />
                        </svg>

                        {t("nav.addresses")}

                    </Link>

                    <Link to="/rewards">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <rect x="3" y="8" width="18" height="13" rx="2" />
                            <path d="M12 8v13M3 13h18" />
                            <path d="M12 8C7 8 5 6 6 4c1-3 6 0 6 4z" />
                            <path d="M12 8c5 0 7-2 6-4-1-3-6 0-6 4z" />
                        </svg>

                        {t("nav.rewards")} ({points} điểm)

                    </Link>

                    <button
                        type="button"
                        onClick={changePassword}
                    >

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <rect x="4" y="10" width="16" height="12" rx="2" />
                            <path d="M8 10V6a4 4 0 0 1 8 0v4" />
                            <path d="M12 15v3" />
                        </svg>

                        Đổi mật khẩu

                    </button>

                    <div className="tf-menu-divider"></div>

                    <button
                        type="button"
                        className="tf-logout"
                        onClick={logout}
                    >

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                        >
                            <path d="M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5" />
                            <path d="M16 17l5-5-5-5" />
                            <path d="M21 12H9" />
                        </svg>

                        {t("nav.logout")}

                    </button>

                </div>

            </details>

            {createPortal(

                <dialog
                    ref={dialog}
                    className="tf-profile"
                    aria-labelledby="tf-title"

                    onCancel={(event) => {
                        if (saving) {
                            event.preventDefault();
                        }
                    }}

                    onClose={() => {
                        dialog.current
                            ?.querySelector("form")
                            ?.reset();

                        setFile(null);
                        setPreview("");
                        setRemove(false);
                    }}

                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            closeProfile();
                        }
                    }}
                >

                    <div className="tf-profile-content">

                        <div className="tf-profile-heading">

                            <div>
                                <h2 id="tf-title">
                                    Thông tin cá nhân
                                </h2>

                                <p>
                                    Quản lý thông tin tài khoản của bạn.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="tf-close"
                                onClick={closeProfile}
                                disabled={saving}
                                aria-label="Đóng"
                            >
                                ×
                            </button>

                        </div>

                        {error && (
                            <p
                                className="tf-error"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        {profile ? (

                            <form
                                key={JSON.stringify([
                                    profile.name,
                                    profile.phone
                                ])}
                                onSubmit={saveProfile}
                                onInput={() => setError("")}
                            >

                                <fieldset disabled={saving}>

                                    <div className="tf-photo">

                                        <img
                                            src={
                                                remove
                                                    ? assets.profile_icon
                                                    : preview || avatar
                                            }
                                            alt="Ảnh đại diện"
                                        />

                                        <div className="tf-photo-info">

                                            <h3>Ảnh đại diện</h3>

                                            <div className="tf-photo-buttons">

                                                <label className="tf-picker">

                                                    Đổi ảnh

                                                    <input
                                                        type="file"
                                                        accept="image/jpeg,image/png,image/webp"
                                                        onChange={handleImageChange}
                                                    />

                                                </label>

                                                <button
                                                    type="button"
                                                    className="tf-remove"
                                                    onClick={removeAvatar}
                                                >
                                                    Gỡ ảnh
                                                </button>

                                            </div>

                                            <small>
                                                JPG, PNG, WebP · Tối đa 5MB
                                            </small>

                                        </div>

                                    </div>

                                    <label className="tf-field">

                                        Họ và tên

                                        <input
                                            type="text"
                                            name="name"
                                            defaultValue={profile.name}
                                            placeholder="Nhập họ và tên"
                                            maxLength={80}
                                            autoComplete="name"
                                            required
                                        />

                                    </label>

                                    <label className="tf-field">

                                        Email đăng nhập

                                        <input
                                            type="email"
                                            value={profile.email}
                                            readOnly
                                        />

                                        <small>
                                            Email được sử dụng để đăng nhập và nhận mã OTP.
                                        </small>

                                    </label>

                                    <label className="tf-field">

                                        Số điện thoại

                                        <input
                                            type="tel"
                                            name="phone"
                                            defaultValue={profile.phone}
                                            placeholder="Nhập số điện thoại"
                                            autoComplete="tel"
                                            maxLength={18}
                                        />

                                    </label>

                                    <div className="tf-form-actions">

                                        <button
                                            type="button"
                                            className="tf-cancel"
                                            onClick={closeProfile}
                                        >
                                            Hủy bỏ
                                        </button>

                                        <button
                                            type="submit"
                                            className="tf-save"
                                        >
                                            {saving
                                                ? "Đang lưu..."
                                                : "Lưu thay đổi"}
                                        </button>

                                    </div>

                                </fieldset>

                            </form>

                        ) : (

                            <div className="tf-loading">

                                {error ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setError("");
                                            setRetry(prev => prev + 1);
                                        }}
                                    >
                                        Thử lại
                                    </button>
                                ) : (
                                    <p>Đang tải thông tin...</p>
                                )}

                            </div>

                        )}

                    </div>

                </dialog>,

                document.body
            )}
        </>
    );
};

export default CustomerAccount;
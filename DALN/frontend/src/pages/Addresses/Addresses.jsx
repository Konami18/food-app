
import React, {
    useState,
    useEffect,
    useContext,
    useCallback
} from "react";

import "./Addresses.css";
import { StoreContext } from "../../context/StoreContext";
import axios from "axios";
import { toast } from "react-toastify";

const initialAddress = {
    label: "",
    firstName: "",
    lastName: "",
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: "Việt Nam",
    phone: "",
    isDefault: false
};

const Addresses = () => {

    const { url, token } = useContext(StoreContext);

    const [addresses, setAddresses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [actionLoading, setActionLoading] = useState("");

    const [formData, setFormData] = useState(initialAddress);

  

    const fetchAddresses = useCallback(async () => {

        if (!token) {
            setAddresses([]);
            setLoading(false);
            return;
        }

        try {

            setLoading(true);

            const response = await axios.post(
                `${url}/api/address/list`,
                {},
                {
                    headers: {
                        token
                    }
                }
            );

            if (response.data.success) {

                setAddresses(
                    Array.isArray(response.data.data)
                        ? response.data.data
                        : []
                );

            } else {

                toast.error(
                    response.data.message ||
                    "Không thể tải danh sách địa chỉ"
                );

            }

        } catch (error) {

            console.error(
                "Lỗi tải địa chỉ:",
                error.response?.data || error.message
            );

            toast.error(
                error.response?.data?.message ||
                "Lỗi khi tải danh sách địa chỉ"
            );

        } finally {

            setLoading(false);

        }

    }, [url, token]);

    useEffect(() => {
        fetchAddresses();
    }, [fetchAddresses]);




    const handleInputChange = (e) => {

        const { name, value, type, checked } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: type === "checkbox"
                ? checked
                : value
        }));

    };


    

    const handleAdd = () => {

        setEditingId(null);

        setFormData({
            ...initialAddress,
            isDefault: addresses.length === 0
        });

        setShowForm(true);

    };


  

    const handleEdit = (address) => {

        setEditingId(address._id);

        setFormData({
            label: address.label || "",
            firstName: address.firstName || "",
            lastName: address.lastName || "",
            street: address.street || "",
            city: address.city || "",
            state: address.state || "",
            zipcode: address.zipcode || "",
            country: address.country || "Việt Nam",
            phone: address.phone || "",
            isDefault: Boolean(address.isDefault)
        });

        setShowForm(true);

    };


   

    const resetForm = () => {

        setFormData(initialAddress);
        setEditingId(null);
        setShowForm(false);

    };


 

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!token) {
            toast.error("Vui lòng đăng nhập để lưu địa chỉ!");
            return;
        }

        if (saving) return;

        
        const requiredFields = [
            "label",
            "firstName",
            "lastName",
            "street",
            "city",
            "state",
            "zipcode",
            "country",
            "phone"
        ];

        for (const field of requiredFields) {

            if (!String(formData[field] || "").trim()) {

                toast.warning("Vui lòng nhập đầy đủ thông tin địa chỉ!");

                return;

            }

        }

        try {

            setSaving(true);

            let response;

            if (editingId) {

           
                response = await axios.post(
                    `${url}/api/address/update`,
                    {
                        addressId: editingId,
                        addressData: formData
                    },
                    {
                        headers: {
                            token
                        }
                    }
                );

            } else {

               
                response = await axios.post(
                    `${url}/api/address/add`,
                    {
                        address: formData
                    },
                    {
                        headers: {
                            token
                        }
                    }
                );

            }

            if (response.data.success) {

                toast.success(
                    editingId
                        ? " Cập nhật địa chỉ thành công!"
                        : " Thêm địa chỉ mới thành công!"
                );

                resetForm();

                await fetchAddresses();

            } else {

                toast.error(
                    response.data.message ||
                    "Không thể lưu địa chỉ!"
                );

            }

        } catch (error) {

            console.error(
                "Lỗi lưu địa chỉ:",
                error.response?.data || error.message
            );

            toast.error(
                error.response?.data?.message ||
                "Không thể lưu địa chỉ. Vui lòng thử lại!"
            );

        } finally {

            setSaving(false);

        }

    };



    const handleDelete = async (addressId) => {

        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn xóa địa chỉ này không?"
        );

        if (!confirmed) return;

        try {

            setActionLoading(addressId);

            const response = await axios.post(
                `${url}/api/address/delete`,
                {
                    addressId
                },
                {
                    headers: {
                        token
                    }
                }
            );

            if (response.data.success) {

                toast.success(" Xóa địa chỉ thành công!");

                await fetchAddresses();

            } else {

                toast.error(
                    response.data.message ||
                    "Không thể xóa địa chỉ!"
                );

            }

        } catch (error) {

            console.error(
                "Lỗi xóa địa chỉ:",
                error.response?.data || error.message
            );

            toast.error(
                error.response?.data?.message ||
                "Lỗi khi xóa địa chỉ!"
            );

        } finally {

            setActionLoading("");

        }

    };



    const handleSetDefault = async (addressId) => {

        try {

            setActionLoading(addressId);

            const response = await axios.post(
                `${url}/api/address/setdefault`,
                {
                    addressId
                },
                {
                    headers: {
                        token
                    }
                }
            );

            if (response.data.success) {

                toast.success(
                    " Đã đặt địa chỉ mặc định thành công!"
                );

                await fetchAddresses();

            } else {

                toast.error(
                    response.data.message ||
                    "Không thể đặt địa chỉ mặc định!"
                );

            }

        } catch (error) {

            console.error(
                "Lỗi đặt địa chỉ mặc định:",
                error.response?.data || error.message
            );

            toast.error(
                error.response?.data?.message ||
                "Lỗi khi đặt địa chỉ mặc định!"
            );

        } finally {

            setActionLoading("");

        }

    };


   
    if (!token) {

        return (
            <div className="addresses-page">

                <div className="no-addresses">

                    <div className="empty-icon">📍</div>

                    <h2>Vui lòng đăng nhập</h2>

                    <p>
                        Bạn cần đăng nhập để quản lý địa chỉ giao hàng.
                    </p>

                </div>

            </div>
        );

    }


  

    if (loading) {

        return (
            <div className="addresses-page">

                <div className="address-loading">
                    <div className="address-spinner"></div>
                    <p>Đang tải danh sách địa chỉ...</p>
                </div>

            </div>
        );

    }



    return (

        <div className="addresses-page">

            {/* HEADER */}

            <div className="addresses-header">

                <div>

                    <h2>📍 Địa chỉ của tôi</h2>

                    <p>
                        Quản lý địa chỉ giao hàng của bạn
                    </p>

                </div>

                <button
                    className="add-address-btn"
                    onClick={handleAdd}
                >
                    + Thêm địa chỉ mới
                </button>

            </div>


            {/* DANH SÁCH ĐỊA CHỈ */}

            {addresses.length > 0 ? (

                <div className="addresses-list">

                    {addresses.map((address) => (

                        <div
                            key={address._id}
                            className={`address-card ${address.isDefault ? "default" : ""
                                }`}
                        >

                            <div className="address-card-top">

                                <div className="address-label">

                                    <span className="location-icon">
                                        📍
                                    </span>

                                    {address.label}

                                </div>

                                {address.isDefault && (

                                    <span className="default-badge">
                                        ✓ MẶC ĐỊNH
                                    </span>

                                )}

                            </div>


                            <div className="address-details">

                                <p>
                                    <strong>
                                        {address.firstName} {address.lastName}
                                    </strong>
                                </p>

                                <p>
                                    {address.street}
                                </p>

                                <p>
                                    {address.city}, {address.state}
                                </p>

                                <p>
                                    {address.zipcode
                                        ? `Mã bưu điện: ${address.zipcode}`
                                        : ""}
                                </p>

                                <p>
                                    {address.country}
                                </p>

                                <p>
                                    {address.phone}
                                </p>

                            </div>


                            {/* ACTIONS */}

                            <div className="address-actions">

                                {!address.isDefault && (

                                    <button
                                        className="set-default-btn"
                                        onClick={() =>
                                            handleSetDefault(address._id)
                                        }
                                        disabled={actionLoading === address._id}
                                    >
                                        {actionLoading === address._id
                                            ? "Đang xử lý..."
                                            : " Đặt mặc định"}
                                    </button>

                                )}

                                <button
                                    className="edit-btn"
                                    onClick={() => handleEdit(address)}
                                    disabled={actionLoading === address._id}
                                >
                                    Chỉnh sửa
                                </button>

                                <button
                                    className="delete-btn"
                                    onClick={() => handleDelete(address._id)}
                                    disabled={actionLoading === address._id}
                                >
                                    Xóa
                                </button>

                            </div>

                        </div>

                    ))}

                </div>

            ) : (

                <div className="no-addresses">

                    <div className="empty-icon">
                        📍
                    </div>

                    <h3>Bạn chưa lưu địa chỉ nào</h3>

                    <p>
                        Hãy thêm địa chỉ giao hàng để đặt hàng
                        nhanh chóng và thuận tiện hơn!
                    </p>

                    <button
                        className="add-address-btn"
                        onClick={handleAdd}
                    >
                        + Thêm địa chỉ đầu tiên
                    </button>

                </div>

            )}


            {/* FORM MODAL */}

            {showForm && (

                <div
                    className="address-form-modal"
                    onClick={resetForm}
                >

                    <div
                        className="address-form"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="address-form-header">

                            <h3>
                                {editingId
                                    ? " Chỉnh sửa địa chỉ"
                                    : "📍 Thêm địa chỉ mới"}
                            </h3>

                            <button
                                type="button"
                                className="close-form-btn"
                                onClick={resetForm}
                                disabled={saving}
                            >
                                ×
                            </button>

                        </div>


                        <form onSubmit={handleSubmit}>

                            <div className="form-grid">


                                {/* TÊN ĐỊA CHỈ */}

                                <div className="form-field full-width">

                                    <label>Tên địa chỉ *</label>

                                    <input
                                        type="text"
                                        name="label"
                                        value={formData.label}
                                        onChange={handleInputChange}
                                        placeholder="Ví dụ: Nhà riêng, Công ty..."
                                        required
                                    />

                                </div>


                                {/* TÊN */}

                                <div className="form-field">

                                    <label>Tên *</label>

                                    <input
                                        type="text"
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleInputChange}
                                        placeholder="Nhập tên"
                                        required
                                    />

                                </div>


                                {/* HỌ */}

                                <div className="form-field">

                                    <label>Họ *</label>

                                    <input
                                        type="text"
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleInputChange}
                                        placeholder="Nhập họ"
                                        required
                                    />

                                </div>


                                {/* ĐƯỜNG */}

                                <div className="form-field full-width">

                                    <label>Địa chỉ đường phố *</label>

                                    <input
                                        type="text"
                                        name="street"
                                        value={formData.street}
                                        onChange={handleInputChange}
                                        placeholder="Số nhà, tên đường..."
                                        required
                                    />

                                </div>


                                {/* THÀNH PHỐ */}

                                <div className="form-field">

                                    <label>Thành phố *</label>

                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleInputChange}
                                        placeholder="Nhập thành phố"
                                        required
                                    />

                                </div>


                                {/* TỈNH / QUẬN */}

                                <div className="form-field">

                                    <label>Tỉnh / Quận / Huyện *</label>

                                    <input
                                        type="text"
                                        name="state"
                                        value={formData.state}
                                        onChange={handleInputChange}
                                        placeholder="Nhập tỉnh hoặc quận/huyện"
                                        required
                                    />

                                </div>


                                {/* MÃ BƯU ĐIỆN */}

                                <div className="form-field">

                                    <label>Mã bưu điện *</label>

                                    <input
                                        type="text"
                                        name="zipcode"
                                        value={formData.zipcode}
                                        onChange={handleInputChange}
                                        placeholder="Nhập mã bưu điện"
                                        required
                                    />

                                </div>


                                {/* QUỐC GIA */}

                                <div className="form-field">

                                    <label>Quốc gia *</label>

                                    <input
                                        type="text"
                                        name="country"
                                        value={formData.country}
                                        onChange={handleInputChange}
                                        required
                                    />

                                </div>


                                {/* SỐ ĐIỆN THOẠI */}

                                <div className="form-field full-width">

                                    <label>Số điện thoại *</label>

                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        placeholder="Nhập số điện thoại"
                                        required
                                    />

                                </div>

                            </div>


                            {/* MẶC ĐỊNH */}

                            <div className="checkbox-field">

                                <input
                                    type="checkbox"
                                    id="isDefault"
                                    name="isDefault"
                                    checked={formData.isDefault}
                                    onChange={handleInputChange}
                                />

                                <label htmlFor="isDefault">
                                    Đặt làm địa chỉ mặc định
                                </label>

                            </div>


                            {/* BUTTON */}

                            <div className="form-actions">

                                <button
                                    type="submit"
                                    className="save-btn"
                                    disabled={saving}
                                >

                                    {saving
                                        ? "Đang lưu..."
                                        : editingId
                                            ? "Cập nhật địa chỉ"
                                            : "Lưu địa chỉ"}

                                </button>


                                <button
                                    type="button"
                                    className="cancel-btn"
                                    onClick={resetForm}
                                    disabled={saving}
                                >
                                    Hủy
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    );

};

export default Addresses;

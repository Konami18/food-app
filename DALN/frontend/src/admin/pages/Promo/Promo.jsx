import React, {
    useState,
    useEffect,
    useCallback,
    useRef
} from 'react';
import './Promo.css';
import axios from 'axios';
import { toast } from 'react-toastify';

const initialFormData = {
    code: '',
    discountType: 'percentage',
    discountValue: '',
    minOrderAmount: '',
    maxDiscount: '',
    usageLimit: '',
    validFrom: '',
    validUntil: '',
    description: ''
};

const Promo = ({ url }) => {
    const [promos, setPromos] = useState([]);
    const [activeTab, setActiveTab] = useState('create');
    const [formData, setFormData] = useState(initialFormData);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedPromo, setSelectedPromo] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const deleteDialogRef = useRef(null);
    const fetchPromos = useCallback(async () => {
        try {
            setLoading(true);
            setLoadError(false);

            const token = localStorage.getItem("adminToken");

            const response = await axios.get(
                `${url}/api/promo/list`,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                setPromos(response.data.data || []);
            } else {
                setLoadError(true);
                toast.error("Không thể tải danh sách mã khuyến mãi");
            }
        } catch (error) {
            setLoadError(true);

            toast.error(
                error.response?.data?.message ||
                "Lỗi khi tải danh sách mã khuyến mãi"
            );
        } finally {
            setLoading(false);
        }
    }, [url]);

    useEffect(() => {
        fetchPromos();
    }, [fetchPromos]);

    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: name === 'code'
                ? value.toUpperCase()
                : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (submitting) return;

        if (!formData.code.trim()) {
            toast.error("Vui lòng nhập mã khuyến mãi");
            return;
        }

        if (Number(formData.discountValue) <= 0) {
            toast.error("Giá trị giảm giá phải lớn hơn 0");
            return;
        }

        if (
            formData.discountType === 'percentage' &&
            Number(formData.discountValue) > 100
        ) {
            toast.error("Phần trăm giảm giá không được vượt quá 100%");
            return;
        }

        if (
            new Date(formData.validUntil) <=
            new Date(formData.validFrom)
        ) {
            toast.error("Thời gian kết thúc phải sau thời gian bắt đầu");
            return;
        }

        try {
            setSubmitting(true);

            const token = localStorage.getItem("adminToken");

            const promoData = {
                ...formData,
                code: formData.code.trim().toUpperCase(),
                discountValue: Number(formData.discountValue),
                minOrderAmount: Number(formData.minOrderAmount || 0),

                maxDiscount:
                    formData.discountType === 'percentage' &&
                        formData.maxDiscount !== ''
                        ? Number(formData.maxDiscount)
                        : null,

                usageLimit:
                    formData.usageLimit !== ''
                        ? Number(formData.usageLimit)
                        : null,

                validFrom: new Date(formData.validFrom).toISOString(),
                validUntil: new Date(formData.validUntil).toISOString()
            };

            const response = await axios.post(
                `${url}/api/promo/add`,
                promoData,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                toast.success("Tạo mã khuyến mãi thành công!");

                setFormData(initialFormData);
                setSearchTerm('');
                setActiveTab('list');

                await fetchPromos();
            } else {
                if (
                    response.data.message ===
                    "Promo code already exists"
                ) {
                    toast.error("Mã khuyến mãi đã tồn tại");
                } else {
                    toast.error(
                        response.data.message ||
                        "Không thể tạo mã khuyến mãi"
                    );
                }
            }
        } catch (error) {
            console.error(error);

            toast.error(
                error.response?.data?.message ||
                "Không thể tạo mã khuyến mãi"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const openDeleteDialog = (promo) => {
        setSelectedPromo(promo);
        deleteDialogRef.current?.showModal();
    };

    const closeDeleteDialog = () => {
        if (deleting) return;

        deleteDialogRef.current?.close();
        setSelectedPromo(null);
    };

    const deletePromo = async () => {
        if (!selectedPromo || deleting) return;

        try {
            setDeleting(true);

            const token = localStorage.getItem("adminToken");

            const response = await axios.post(
                `${url}/api/promo/delete`,
                {
                    id: selectedPromo._id
                },
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                toast.success(
                    `Đã xóa mã khuyến mãi ${selectedPromo.code}`
                );

                deleteDialogRef.current?.close();
                setSelectedPromo(null);

                await fetchPromos();
            } else {
                toast.error("Không thể xóa mã khuyến mãi");
            }
        } catch (error) {
            console.error(error);

            toast.error(
                error.response?.data?.message ||
                "Không thể xóa mã khuyến mãi"
            );
        } finally {
            setDeleting(false);
        }
    };

    const getPromoStatus = (promo) => {
        const now = new Date();

        if (!promo.isActive) {
            return 'inactive';
        }

        if (now > new Date(promo.validUntil)) {
            return 'expired';
        }

        if (now < new Date(promo.validFrom)) {
            return 'upcoming';
        }

        if (
            promo.usageLimit != null &&
            promo.usedCount >= promo.usageLimit
        ) {
            return 'soldout';
        }

        return 'active';
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatCurrency = (amount) => {
        return `${(
            Number(amount || 0) * 1000
        ).toLocaleString('vi-VN')} ₫`;
    };

    const filteredPromos = promos.filter((promo) =>
        promo.code.toLowerCase().includes(
            searchTerm.trim().toLowerCase()
        )
    );

    return (
        <div className="promo add flex-col">

            <h3>Quản lý mã khuyến mãi</h3>
            <dialog
                ref={deleteDialogRef}
                className="promo-delete-dialog"
                aria-labelledby="promo-delete-title"
                aria-describedby="promo-delete-description"
                onCancel={(e) => {
                    if (deleting) {
                        e.preventDefault();
                    } else {
                        setSelectedPromo(null);
                    }
                }}
                onClick={(e) => {
                    if (e.target === e.currentTarget) {
                        closeDeleteDialog();
                    }
                }}
            >
                <div className="promo-dialog-content">

                    <button
                        type="button"
                        className="promo-dialog-close"
                        onClick={closeDeleteDialog}
                        disabled={deleting}
                        aria-label="Đóng thông báo"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        >
                            <path d="M18 6L6 18" />
                            <path d="M6 6L18 18" />
                        </svg>
                    </button>

                    <div className="promo-dialog-icon">
                        <svg
                            width="28"
                            height="28"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M3 6h18" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                            <path d="M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                        </svg>
                    </div>

                    <h3 id="promo-delete-title">
                        Xóa mã khuyến mãi?
                    </h3>

                    <p
                        id="promo-delete-description"
                        className="promo-dialog-description"
                    >
                        Bạn có chắc chắn muốn xóa mã khuyến mãi
                        {' '}
                        <strong>{selectedPromo?.code}</strong>
                        {' '}
                        không?
                    </p>

                    <p className="promo-dialog-warning">
                        Thao tác này không thể hoàn tác.
                    </p>

                    <div className="promo-dialog-actions">

                        <button
                            type="button"
                            className="promo-dialog-cancel"
                            onClick={closeDeleteDialog}
                            disabled={deleting}
                            autoFocus
                        >
                            Hủy bỏ
                        </button>

                        <button
                            type="button"
                            className="promo-dialog-confirm"
                            onClick={deletePromo}
                            disabled={deleting}
                        >
                            {deleting ? (
                                <>
                                    <span className="promo-dialog-spinner"></span>
                                    Đang xóa...
                                </>
                            ) : (
                                'Xác nhận xóa'
                            )}
                        </button>

                    </div>

                </div>
            </dialog>

            <div className="promo-tabs">

                <button
                    type="button"
                    className={`promo-tab ${activeTab === 'create' ? 'active' : ''
                        }`}
                    onClick={() => setActiveTab('create')}
                >
                    + Tạo mã khuyến mãi
                </button>

                <button
                    type="button"
                    className={`promo-tab ${activeTab === 'list' ? 'active' : ''
                        }`}
                    onClick={() => {
                        setActiveTab('list');
                        fetchPromos();
                    }}
                >
                    Danh sách đã tạo

                    <span className="promo-tab-count">
                        {promos.length}
                    </span>
                </button>

            </div>

            {activeTab === 'create' && (
                <div className="add-promo-form">

                    <h4>Tạo mã khuyến mãi mới</h4>

                    <form onSubmit={handleSubmit}>

                        <div className="promo-form-grid">

                            <div className="promo-form-field">
                                <label>Mã khuyến mãi *</label>

                                <input
                                    type="text"
                                    name="code"
                                    value={formData.code}
                                    onChange={handleInputChange}
                                    placeholder="GIAM20"
                                    required
                                />
                            </div>

                            <div className="promo-form-field">
                                <label>Loại giảm giá *</label>

                                <select
                                    name="discountType"
                                    value={formData.discountType}
                                    onChange={handleInputChange}
                                >
                                    <option value="percentage">
                                        Theo phần trăm (%)
                                    </option>

                                    <option value="fixed">
                                        Số tiền cố định (nghìn đồng)
                                    </option>
                                </select>
                            </div>

                            <div className="promo-form-field">
                                <label>
                                    {formData.discountType === 'percentage'
                                        ? 'Giá trị giảm giá (%) *'
                                        : 'Số tiền giảm (nghìn đồng) *'}
                                </label>

                                <input
                                    type="number"
                                    name="discountValue"
                                    value={formData.discountValue}
                                    onChange={handleInputChange}
                                    placeholder={
                                        formData.discountType === 'percentage'
                                            ? '20'
                                            : '10'
                                    }
                                    min="1"
                                    max={
                                        formData.discountType === 'percentage'
                                            ? 100
                                            : undefined
                                    }
                                    required
                                />
                            </div>

                            <div className="promo-form-field">
                                <label>
                                    Đơn hàng tối thiểu (nghìn đồng)
                                </label>

                                <input
                                    type="number"
                                    name="minOrderAmount"
                                    value={formData.minOrderAmount}
                                    onChange={handleInputChange}
                                    placeholder="50"
                                    min="0"
                                />
                            </div>

                            {formData.discountType === 'percentage' && (
                                <div className="promo-form-field">
                                    <label>
                                        Mức giảm tối đa (nghìn đồng)
                                    </label>

                                    <input
                                        type="number"
                                        name="maxDiscount"
                                        value={formData.maxDiscount}
                                        onChange={handleInputChange}
                                        placeholder="Không giới hạn"
                                        min="1"
                                    />
                                </div>
                            )}

                            <div className="promo-form-field">
                                <label>Giới hạn lượt sử dụng</label>

                                <input
                                    type="number"
                                    name="usageLimit"
                                    value={formData.usageLimit}
                                    onChange={handleInputChange}
                                    placeholder="Không giới hạn"
                                    min="1"
                                />
                            </div>

                            <div className="promo-form-field">
                                <label>Thời gian bắt đầu *</label>

                                <input
                                    type="datetime-local"
                                    name="validFrom"
                                    value={formData.validFrom}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="promo-form-field">
                                <label>Thời gian kết thúc *</label>

                                <input
                                    type="datetime-local"
                                    name="validUntil"
                                    value={formData.validUntil}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="promo-form-field full-width">
                                <label>Mô tả</label>

                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Giảm 20% cho đơn hàng từ 50.000đ"
                                    rows="4"
                                />
                            </div>

                        </div>

                        <button
                            type="submit"
                            className="promo-submit-btn"
                            disabled={submitting}
                        >
                            {submitting
                                ? 'Đang tạo mã...'
                                : 'Tạo mã khuyến mãi'}
                        </button>

                    </form>
                </div>
            )}

            {activeTab === 'list' && (
                <div className="promo-list">

                    <div className="promo-list-title">

                        <h4>Danh sách mã khuyến mãi</h4>

                        <span>
                            Tổng cộng {promos.length} mã
                        </span>

                    </div>

                    <div className="promo-search">
                        <input
                            type="text"
                            placeholder="Tìm kiếm mã khuyến mãi..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />
                    </div>

                    {loading ? (
                        <div className="promo-empty">
                            <p>Đang tải danh sách mã khuyến mãi...</p>
                        </div>
                    ) : loadError ? (
                        <div className="promo-empty">
                            <p>Không thể tải danh sách mã khuyến mãi.</p>

                            <button
                                type="button"
                                onClick={fetchPromos}
                            >
                                Thử lại
                            </button>
                        </div>
                    ) : promos.length === 0 ? (
                        <div className="promo-empty">

                            <p>Chưa có mã khuyến mãi nào.</p>

                            <button
                                type="button"
                                onClick={() => setActiveTab('create')}
                            >
                                + Tạo mã đầu tiên
                            </button>

                        </div>
                    ) : filteredPromos.length === 0 ? (
                        <div className="promo-empty">
                            <p>Không tìm thấy mã khuyến mãi phù hợp.</p>
                        </div>
                    ) : (
                        <div className="promo-table-wrapper">

                            <div className="promo-list-header">
                                <div>Mã khuyến mãi</div>
                                <div>Mức giảm</div>
                                <div>Đơn tối thiểu</div>
                                <div>Hạn sử dụng</div>
                                <div>Lượt dùng</div>
                                <div>Trạng thái</div>
                                <div>Thao tác</div>
                            </div>

                            {filteredPromos.map((promo) => {
                                const status = getPromoStatus(promo);

                                return (
                                    <div
                                        key={promo._id}
                                        className="promo-list-item"
                                    >

                                        <div>
                                            <span className="promo-code">
                                                {promo.code}
                                            </span>
                                        </div>

                                        <div>
                                            {promo.discountType === 'percentage'
                                                ? `${promo.discountValue}%`
                                                : formatCurrency(
                                                    promo.discountValue
                                                )}
                                        </div>

                                        <div>
                                            {formatCurrency(
                                                promo.minOrderAmount
                                            )}
                                        </div>

                                        <div>
                                            {formatDate(promo.validUntil)}
                                        </div>

                                        <div className="promo-used-count">
                                            {promo.usedCount || 0}
                                            {' / '}
                                            {promo.usageLimit ?? '∞'}
                                        </div>

                                        <div>
                                            <span
                                                className={`promo-status ${status}`}
                                            >
                                                {{
                                                    inactive: 'Đã tắt',
                                                    expired: 'Hết hạn',
                                                    upcoming: 'Sắp diễn ra',
                                                    soldout: 'Hết lượt',
                                                    active: 'Đang hoạt động'
                                                }[status]}
                                            </span>
                                        </div>

                                        <div>
                                            <button
                                                type="button"
                                                className="promo-delete-btn"
                                                onClick={() => openDeleteDialog(promo)}
                                            >
                                                Xóa
                                            </button>
                                        </div>

                                    </div>
                                );
                            })}

                        </div>
                    )}

                </div>
            )}

        </div>

    );
};

export default Promo;
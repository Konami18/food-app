import React, {
    useState,
    useEffect,
    useCallback
} from 'react';
import './FlashSale.css';
import axios from 'axios';
import { toast } from 'react-toastify';

const initialFormData = {
    title: '',
    description: '',
    discountPercent: '',
    startTime: '',
    endTime: '',
    foodItems: [],
    priority: 0
};

const FlashSale = ({ url }) => {
    const [flashSales, setFlashSales] = useState([]);
    const [activeTab, setActiveTab] = useState('create');
    const [foodList, setFoodList] = useState([]);
    const [formData, setFormData] = useState(initialFormData);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [foodSearch, setFoodSearch] = useState('');
    const [now, setNow] = useState(Date.now());

    const fetchFlashSales = useCallback(async () => {
        try {
            setLoading(true);
            setLoadError(false);

            const token = localStorage.getItem("adminToken");

            const response = await axios.get(
                `${url}/api/flashsale/all`,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                setFlashSales(response.data.data || []);
            } else {
                setLoadError(true);
                toast.error("Không thể tải danh sách Flash Sale");
            }
        } catch (error) {
            console.error(error);
            setLoadError(true);
            toast.error("Không thể tải danh sách Flash Sale");
        } finally {
            setLoading(false);
        }
    }, [url]);

    const fetchFoodList = useCallback(async () => {
        try {
            const response = await axios.get(
                `${url}/api/food/list`
            );

            if (response.data.success) {
                setFoodList(response.data.data || []);
            } else {
                toast.error("Không thể tải danh sách món ăn");
            }
        } catch (error) {
            console.error(error);
            toast.error("Không thể tải danh sách món ăn");
        }
    }, [url]);

    useEffect(() => {
        fetchFlashSales();
        fetchFoodList();
    }, [fetchFlashSales, fetchFoodList]);

    useEffect(() => {
        const timer = setInterval(() => {
            setNow(Date.now());
        }, 10000);

        return () => clearInterval(timer);
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleFoodItemToggle = (foodId) => {
        setFormData(prev => ({
            ...prev,
            foodItems: prev.foodItems.includes(foodId)
                ? prev.foodItems.filter(id => id !== foodId)
                : [...prev.foodItems, foodId]
        }));
    };

    const handleSelectAll = () => {
        setFormData(prev => ({
            ...prev,
            foodItems:
                prev.foodItems.length === foodList.length
                    ? []
                    : foodList.map(food => food._id)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (submitting) return;

        if (!formData.title.trim()) {
            toast.error("Vui lòng nhập tên chương trình");
            return;
        }

        if (
            !formData.discountPercent ||
            !formData.startTime ||
            !formData.endTime
        ) {
            toast.error("Vui lòng nhập đầy đủ thông tin");
            return;
        }

        if (
            Number(formData.discountPercent) < 1 ||
            Number(formData.discountPercent) > 100
        ) {
            toast.error("Mức giảm giá phải từ 1% đến 100%");
            return;
        }

        if (
            new Date(formData.endTime) <=
            new Date(formData.startTime)
        ) {
            toast.error(
                "Thời gian kết thúc phải sau thời gian bắt đầu"
            );
            return;
        }

        if (new Date(formData.endTime).getTime() <= Date.now()) {
            toast.error("Thời gian kết thúc phải lớn hơn hiện tại");
            return;
        }

        if (formData.foodItems.length === 0) {
            toast.error("Vui lòng chọn ít nhất một món ăn");
            return;
        }

        try {
            setSubmitting(true);

            const token = localStorage.getItem("adminToken");

            const saleData = {
                ...formData,
                title: formData.title.trim(),
                description: formData.description.trim(),
                discountPercent: Number(formData.discountPercent),
                priority: Number(formData.priority || 0),
                startTime: new Date(formData.startTime).toISOString(),
                endTime: new Date(formData.endTime).toISOString()
            };

            const response = await axios.post(
                `${url}/api/flashsale/create`,
                saleData,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                toast.success(
                    "Tạo chương trình Flash Sale thành công!"
                );

                setFormData(initialFormData);
                setSearchTerm('');
                setFoodSearch('');
                setActiveTab('list');
                setNow(Date.now());

                await fetchFlashSales();
            } else {
                toast.error("Không thể tạo chương trình Flash Sale");
            }
        } catch (error) {
            console.error(error);

            toast.error(
                error.response?.data?.message ||
                "Không thể tạo chương trình Flash Sale"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleStatus = async (sale) => {
        try {
            const token = localStorage.getItem("adminToken");

            const response = await axios.patch(
                `${url}/api/flashsale/toggle/${sale._id}`,
                {},
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                toast.success(
                    sale.isActive
                        ? "Đã tắt chương trình Flash Sale"
                        : "Đã bật chương trình Flash Sale"
                );

                await fetchFlashSales();
            } else {
                toast.error("Không thể thay đổi trạng thái");
            }
        } catch (error) {
            console.error(error);
            toast.error("Không thể thay đổi trạng thái Flash Sale");
        }
    };

    const handleDelete = async (id) => {
        const confirmDelete = window.confirm(
            "Bạn có chắc chắn muốn xóa chương trình Flash Sale này không?"
        );

        if (!confirmDelete) return;

        try {
            const token = localStorage.getItem("adminToken");

            const response = await axios.delete(
                `${url}/api/flashsale/delete/${id}`,
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                toast.success("Xóa chương trình Flash Sale thành công!");

                await fetchFlashSales();
            } else {
                toast.error("Không thể xóa chương trình Flash Sale");
            }
        } catch (error) {
            console.error(error);
            toast.error("Không thể xóa chương trình Flash Sale");
        }
    };

    const getFlashSaleStatus = (sale) => {
        const start = new Date(sale.startTime).getTime();
        const end = new Date(sale.endTime).getTime();

        if (!sale.isActive) return 'inactive';
        if (now < start) return 'upcoming';
        if (now >= end) return 'expired';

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
        return `${Math.round(
            Number(amount || 0) * 1000
        ).toLocaleString('vi-VN')} ₫`;
    };

    const filteredFlashSales = flashSales.filter((sale) =>
        (sale.title || '').toLowerCase().includes(
            searchTerm.trim().toLowerCase()
        )
    );

    const filteredFoods = foodList.filter((food) =>
        (food.name || '').toLowerCase().includes(
            foodSearch.trim().toLowerCase()
        )
    );

    const activeCount = flashSales.filter(
        sale => getFlashSaleStatus(sale) === 'active'
    ).length;

    const upcomingCount = flashSales.filter(
        sale => getFlashSaleStatus(sale) === 'upcoming'
    ).length;

    const expiredCount = flashSales.filter(
        sale => getFlashSaleStatus(sale) === 'expired'
    ).length;

    return (
        <div className="flash-sale-admin">

            <h2> Quản lý Flash Sale</h2>

            <div className="flash-admin-tabs">

                <button
                    type="button"
                    className={`flash-admin-tab ${activeTab === 'create' ? 'active' : ''
                        }`}
                    onClick={() => setActiveTab('create')}
                >
                    + Tạo Flash Sale
                </button>

                <button
                    type="button"
                    className={`flash-admin-tab ${activeTab === 'list' ? 'active' : ''
                        }`}
                    onClick={() => {
                        setActiveTab('list');
                        setNow(Date.now());
                        fetchFlashSales();
                    }}
                >
                    Danh sách đã tạo

                    <span className="flash-admin-count">
                        {flashSales.length}
                    </span>
                </button>

            </div>

            {activeTab === 'create' && (
                <div className="create-flash-sale-form">

                    <h3>Tạo chương trình Flash Sale mới</h3>

                    <form onSubmit={handleSubmit}>

                        <div className="form-grid">

                            <div className="form-group">
                                <label>Tên chương trình *</label>

                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    placeholder="Ví dụ: Ưu đãi cuối tuần"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Phần trăm giảm giá (%) *</label>

                                <input
                                    type="number"
                                    name="discountPercent"
                                    value={formData.discountPercent}
                                    onChange={handleInputChange}
                                    min="1"
                                    max="100"
                                    placeholder="Ví dụ: 30"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Thời gian bắt đầu *</label>

                                <input
                                    type="datetime-local"
                                    name="startTime"
                                    value={formData.startTime}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Thời gian kết thúc *</label>

                                <input
                                    type="datetime-local"
                                    name="endTime"
                                    value={formData.endTime}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Mức độ ưu tiên (0 - 10)</label>

                                <input
                                    type="number"
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleInputChange}
                                    min="0"
                                    max="10"
                                    placeholder="0"
                                />
                            </div>

                            <div className="form-group full-width">
                                <label>Mô tả chương trình</label>

                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleInputChange}
                                    placeholder="Nhập mô tả chương trình Flash Sale"
                                    rows="4"
                                />
                            </div>

                            <div className="form-group full-width">

                                <div className="flash-food-header">

                                    <label>
                                        Chọn món ăn áp dụng *
                                        ({formData.foodItems.length} món)
                                    </label>

                                    <button
                                        type="button"
                                        className="flash-select-all"
                                        onClick={handleSelectAll}
                                        disabled={foodList.length === 0}
                                    >
                                        {foodList.length > 0 &&
                                            formData.foodItems.length === foodList.length
                                            ? 'Bỏ chọn tất cả'
                                            : 'Chọn tất cả'}
                                    </button>

                                </div>

                                <div className="flash-food-search">

                                    <input
                                        type="text"
                                        placeholder="Tìm kiếm món ăn..."
                                        value={foodSearch}
                                        onChange={(e) =>
                                            setFoodSearch(e.target.value)
                                        }
                                    />

                                </div>

                                <div className="food-items-selector">

                                    {filteredFoods.map((food) => (
                                        <label
                                            key={food._id}
                                            className={`food-item-checkbox ${formData.foodItems.includes(food._id)
                                                    ? 'selected'
                                                    : ''
                                                }`}
                                        >
                                            <img
                                                src={`${url}/images/${food.image}`}
                                                alt={food.name}
                                            />

                                            <span>{food.name}</span>

                                            <input
                                                type="checkbox"
                                                checked={formData.foodItems.includes(
                                                    food._id
                                                )}
                                                onChange={() =>
                                                    handleFoodItemToggle(food._id)
                                                }
                                            />
                                        </label>
                                    ))}

                                    {filteredFoods.length === 0 && (
                                        <p>Không tìm thấy món ăn.</p>
                                    )}

                                </div>

                            </div>

                        </div>

                        <button
                            type="submit"
                            className="submit-btn"
                            disabled={submitting}
                        >
                            {submitting
                                ? 'Đang tạo chương trình...'
                                : 'Tạo Flash Sale'}
                        </button>

                    </form>

                </div>
            )}

            {activeTab === 'list' && (
                <div className="flash-sales-list">

                    <div className="flash-admin-list-title">

                        <h3>Danh sách Flash Sale</h3>

                        <span>
                            Tổng cộng {flashSales.length} chương trình
                        </span>

                    </div>

                    <div className="flash-statistics">

                        <div className="flash-stat-card total">
                            <p>Tổng chương trình</p>
                            <h3>{flashSales.length}</h3>
                        </div>

                        <div className="flash-stat-card running">
                            <p>Đang diễn ra</p>
                            <h3>{activeCount}</h3>
                        </div>

                        <div className="flash-stat-card upcoming">
                            <p>Sắp diễn ra</p>
                            <h3>{upcomingCount}</h3>
                        </div>

                        <div className="flash-stat-card expired">
                            <p>Đã kết thúc</p>
                            <h3>{expiredCount}</h3>
                        </div>

                    </div>

                    <div className="flash-admin-search">

                        <input
                            type="text"
                            placeholder="Tìm kiếm chương trình Flash Sale..."
                            value={searchTerm}
                            onChange={(e) =>
                                setSearchTerm(e.target.value)
                            }
                        />

                    </div>

                    {loading ? (
                        <div className="flash-admin-empty">
                            <p>Đang tải danh sách Flash Sale...</p>
                        </div>
                    ) : loadError ? (
                        <div className="flash-admin-empty">

                            <p>Không thể tải danh sách Flash Sale.</p>

                            <button
                                type="button"
                                onClick={fetchFlashSales}
                            >
                                Thử lại
                            </button>

                        </div>
                    ) : flashSales.length === 0 ? (
                        <div className="flash-admin-empty">

                            <p>Chưa có chương trình Flash Sale nào.</p>

                            <button
                                type="button"
                                onClick={() => setActiveTab('create')}
                            >
                                + Tạo Flash Sale đầu tiên
                            </button>

                        </div>
                    ) : filteredFlashSales.length === 0 ? (
                        <div className="flash-admin-empty">
                            <p>Không tìm thấy chương trình phù hợp.</p>
                        </div>
                    ) : (
                        filteredFlashSales.map((sale) => {
                            const status = getFlashSaleStatus(sale);

                            const foods = (sale.foodItems || []).filter(
                                item => item && typeof item === 'object'
                            );

                            return (
                                <div
                                    key={sale._id}
                                    className="flash-sale-card"
                                >

                                    <div className="flash-sale-card-header">

                                        <div className="flash-sale-info">

                                            <h3>{sale.title}</h3>

                                            {sale.description && (
                                                <p>{sale.description}</p>
                                            )}

                                            <p>
                                                <strong>Mức giảm giá: </strong>

                                                <span className="flash-discount">
                                                    {sale.discountPercent}%
                                                </span>
                                            </p>

                                            <p>
                                                <strong>Bắt đầu: </strong>
                                                {formatDate(sale.startTime)}
                                            </p>

                                            <p>
                                                <strong>Kết thúc: </strong>
                                                {formatDate(sale.endTime)}
                                            </p>

                                            <p>
                                                <strong>Mức độ ưu tiên: </strong>
                                                {sale.priority}
                                            </p>

                                            <p>
                                                <strong>Số món áp dụng: </strong>
                                                {foods.length} món
                                            </p>

                                        </div>

                                        <span
                                            className={`flash-sale-status ${status}`}
                                        >
                                            {{
                                                inactive: 'Đã tắt',
                                                upcoming: 'Sắp diễn ra',
                                                expired: 'Đã kết thúc',
                                                active: 'Đang diễn ra'
                                            }[status]}
                                        </span>

                                    </div>

                                    {foods.length > 0 && (
                                        <div className="flash-admin-products">

                                            {foods.map((item) => {
                                                const discountedPrice =
                                                    item.price *
                                                    (1 - sale.discountPercent / 100);

                                                return (
                                                    <div
                                                        key={item._id}
                                                        className="flash-admin-product"
                                                    >

                                                        <img
                                                            src={`${url}/images/${item.image}`}
                                                            alt={item.name}
                                                        />

                                                        <div className="flash-product-info">

                                                            <h4>{item.name}</h4>

                                                            <p className="flash-old-price">
                                                                {formatCurrency(item.price)}
                                                            </p>

                                                            <p className="flash-new-price">
                                                                {formatCurrency(discountedPrice)}
                                                            </p>

                                                        </div>

                                                    </div>
                                                );
                                            })}

                                        </div>
                                    )}

                                    <div className="flash-sale-actions">

                                        <button
                                            type="button"
                                            className="action-btn toggle-btn"
                                            onClick={() =>
                                                handleToggleStatus(sale)
                                            }
                                        >
                                            {sale.isActive
                                                ? 'Tắt chương trình'
                                                : 'Bật chương trình'}
                                        </button>

                                        <button
                                            type="button"
                                            className="action-btn delete-btn"
                                            onClick={() =>
                                                handleDelete(sale._id)
                                            }
                                        >
                                            Xóa
                                        </button>

                                    </div>

                                </div>
                            );
                        })
                    )}

                </div>
            )}

        </div>
    );
};

export default FlashSale;
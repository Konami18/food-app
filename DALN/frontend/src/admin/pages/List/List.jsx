import React, {
  useEffect,
  useState,
  useCallback,
  useRef
} from "react";

import "./List.css";
import axios from "axios";
import { toast } from "react-toastify";

const categoryMap = {
  Salad: "Salad",
  Rolls: "Món Cuốn",
  Deserts: "Tráng Miệng",
  Desserts: "Tráng Miệng",
  Sandwich: "Sandwich",
  Cake: "Bánh Ngọt",
  "Pure Veg": "Món Chay",
  Pasta: "Mì Ý",
  Noodles: "Mì"
};

const getCategoryName = (category) => {
  const value = String(category || "").trim();

  return categoryMap[value] || value || "Chưa phân loại";
};

const formatCurrency = (price) => {
  return `${Math.round(
    Number(price || 0) * 1000
  ).toLocaleString("vi-VN")} ₫`;
};

const normalizeText = (text) => {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
};

const List = ({ url }) => {
  const [list, setList] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedFood, setSelectedFood] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const deleteDialogRef = useRef(null);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(false);

      const response = await axios.get(
        `${url}/api/food/list`
      );

      if (response.data.success) {
        const foods = Array.isArray(response.data.data)
          ? response.data.data
          : [];

        setList([...foods].reverse());
      } else {
        setLoadError(true);
        toast.error("Không thể tải danh sách món ăn");
      }
    } catch (error) {
      console.error(error);
      setLoadError(true);

      toast.error(
        error.response?.data?.message ||
        "Lỗi khi tải danh sách món ăn"
      );
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openDeleteDialog = (food) => {
    setSelectedFood(food);
    deleteDialogRef.current?.showModal();
  };

  const closeDeleteDialog = () => {
    if (deleting) return;

    deleteDialogRef.current?.close();
    setSelectedFood(null);
  };

  const removeFood = async () => {
    if (!selectedFood || deleting) return;

    try {
      setDeleting(true);

      const token = localStorage.getItem("adminToken");

      const response = await axios.post(
        `${url}/api/food/remove`,
        {
          id: selectedFood._id
        },
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        toast.success(
          `Đã xóa món ${selectedFood.name}`
        );

        deleteDialogRef.current?.close();

        setSelectedFood(null);

        await fetchList();
      } else {
        toast.error(
          response.data.message ||
          "Không thể xóa món ăn"
        );
      }
    } catch (error) {
      console.error(error);

      toast.error(
        error.response?.data?.message ||
        "Lỗi khi xóa món ăn"
      );
    } finally {
      setDeleting(false);
    }
  };

  const categories = [
    ...new Set(
      list.map(item => getCategoryName(item.category))
    )
  ];

  const filteredList = list.filter((item) => {
    const foodName = normalizeText(item.name);

    const categoryName = getCategoryName(item.category);

    const keyword = normalizeText(searchTerm);

    const matchesSearch =
      foodName.includes(keyword) ||
      normalizeText(categoryName).includes(keyword);

    const matchesCategory =
      category === "All" ||
      categoryName === category;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="admin-food-list">

      <div className="admin-food-heading">

        <h2>Danh sách món ăn</h2>

        <p>
          Quản lý thông tin và hình ảnh các món ăn
          trong thực đơn.
        </p>

      </div>

      <div className="admin-food-card">

        <div className="admin-food-card-header">

          <h3>Tất cả món ăn</h3>

          <span className="admin-food-total">
            {list.length} món ăn
          </span>

        </div>

        <div className="admin-food-toolbar">

          <div className="admin-food-search">

            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
              />
              <path d="M16 16L21 21" />
            </svg>

            <input
              type="text"
              placeholder="Tìm kiếm món ăn..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />

          </div>

          <select
            className="admin-food-filter"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value)
            }
          >
            <option value="All">
              Tất cả danh mục
            </option>

            {categories.map((item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}
          </select>

        </div>

        <div className="admin-food-result">

          Hiển thị {filteredList.length} trong tổng số{" "}
          {list.length} món ăn

        </div>

        {loading ? (
          <div className="admin-food-empty">
            Đang tải danh sách món ăn...
          </div>
        ) : loadError ? (
          <div className="admin-food-empty">

            <p>Không thể tải danh sách món ăn.</p>

            <button
              type="button"
              onClick={fetchList}
            >
              Thử lại
            </button>

          </div>
        ) : filteredList.length === 0 ? (
          <div className="admin-food-empty">

            <p>Không tìm thấy món ăn phù hợp.</p>

            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                setCategory("All");
              }}
            >
              Đặt lại bộ lọc
            </button>

          </div>
        ) : (
          <div className="admin-food-table-wrapper">

            <table className="admin-food-table">

              <thead>
                <tr>
                  <th>STT</th>
                  <th>Hình ảnh</th>
                  <th>Tên món ăn</th>
                  <th>Danh mục</th>
                  <th>Giá bán</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>

                {filteredList.map((item, index) => (
                  <tr key={item._id}>

                    <td className="admin-food-index">
                      {index + 1}
                    </td>

                    <td>
                      <img
                        className="admin-food-image"
                        src={`${url}/images/${item.image}`}
                        alt={item.name}
                        loading="lazy"
                      />
                    </td>

                    <td>
                      <div className="admin-food-name">
                        {item.name}
                      </div>
                    </td>

                    <td>
                      <span className="admin-food-category">
                        {getCategoryName(item.category)}
                      </span>
                    </td>

                    <td>
                      <span className="admin-food-price">
                        {formatCurrency(item.price)}
                      </span>
                    </td>

                    <td>

                      <button
                        type="button"
                        className="admin-food-delete"
                        onClick={() =>
                          openDeleteDialog(item)
                        }
                      >

                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 6h18" />
                          <path d="M9 6V4h6v2" />
                          <path d="M5 6l1 15h12l1-15" />
                          <path d="M10 11v6" />
                          <path d="M14 11v6" />
                        </svg>

                        Xóa

                      </button>

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

      <dialog
        ref={deleteDialogRef}
        className="food-delete-dialog"
        aria-labelledby="food-dialog-title"
        onCancel={(e) => {
          if (deleting) {
            e.preventDefault();
          } else {
            setSelectedFood(null);
          }
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            closeDeleteDialog();
          }
        }}
      >

        <div className="food-dialog-content">

          <button
            type="button"
            className="food-dialog-close"
            onClick={closeDeleteDialog}
            disabled={deleting}
            aria-label="Đóng"
          >
            ×
          </button>

          {selectedFood && (
            <img
              className="food-dialog-image"
              src={`${url}/images/${selectedFood.image}`}
              alt={selectedFood.name}
            />
          )}

          <h3 id="food-dialog-title">
            Xóa món ăn?
          </h3>

          <p>
            Bạn có chắc chắn muốn xóa món
            {" "}
            <strong>
              {selectedFood?.name}
            </strong>
            {" "}
            khỏi thực đơn không?
          </p>

          <span className="food-dialog-warning">
            Thao tác này không thể hoàn tác.
          </span>

          <div className="food-dialog-actions">

            <button
              type="button"
              className="food-dialog-cancel"
              onClick={closeDeleteDialog}
              disabled={deleting}
              autoFocus
            >
              Hủy bỏ
            </button>

            <button
              type="button"
              className="food-dialog-confirm"
              onClick={removeFood}
              disabled={deleting}
            >
              {deleting
                ? "Đang xóa..."
                : "Xác nhận xóa"}
            </button>

          </div>

        </div>

      </dialog>

    </div>
  );
};

export default List;
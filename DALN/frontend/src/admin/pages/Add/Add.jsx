import React, {
  useEffect,
  useRef,
  useState
} from "react";

import "./Add.css";
import axios from "axios";
import { toast } from "react-toastify";

const initialData = {
  name: "",
  description: "",
  category: "Salad",
  price: ""
};

const WIDTH = 800;
const HEIGHT = 600;

const clamp = (value, min, max) => {
  return Math.min(Math.max(value, min), max);
};

const Add = ({ url }) => {
  const [data, setData] = useState(initialData);
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);

  const [position, setPosition] = useState({
    x: 0,
    y: 0
  });

  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const canvasRef = useRef(null);
  const inputRef = useRef(null);
  const dragRef = useRef(null);

  const onChangeHandler = (event) => {
    const { name, value } = event.target;

    setData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const getImageSize = (img, zoomValue) => {
    const scale = Math.max(
      WIDTH / img.naturalWidth,
      HEIGHT / img.naturalHeight
    ) * zoomValue;

    return {
      width: img.naturalWidth * scale,
      height: img.naturalHeight * scale
    };
  };

  const limitPosition = (x, y, img, zoomValue) => {
    const size = getImageSize(img, zoomValue);

    const maxX = Math.max(
      0,
      (size.width - WIDTH) / 2
    );

    const maxY = Math.max(
      0,
      (size.height - HEIGHT) / 2
    );

    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY)
    };
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    event.target.value = "";

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Chỉ hỗ trợ ảnh JPG, PNG và WebP");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Dung lượng ảnh không được vượt quá 10MB");
      return;
    }

    setReading(true);

    const objectUrl = URL.createObjectURL(file);

    try {
      const img = new Image();

      img.src = objectUrl;

      await img.decode();

      if (
        img.naturalWidth * img.naturalHeight >
        40000000
      ) {
        toast.error("Độ phân giải ảnh quá lớn");
        return;
      }

      setImage(img);

      setZoom(1);

      setPosition({
        x: 0,
        y: 0
      });

      dragRef.current = null;
      setDragging(false);

    } catch (error) {
      console.error(error);
      toast.error("Không thể đọc ảnh đã chọn");
    } finally {
      URL.revokeObjectURL(objectUrl);
      setReading(false);
    }
  };

  useEffect(() => {
    if (!image || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    const size = getImageSize(image, zoom);

    const x = (WIDTH - size.width) / 2 + position.x;
    const y = (HEIGHT - size.height) / 2 + position.y;

    ctx.clearRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#ffffff";

    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.drawImage(
      image,
      x,
      y,
      size.width,
      size.height
    );

  }, [image, zoom, position]);

  const handlePointerDown = (event) => {
    if (!image || loading) return;

    if (event.button !== 0) return;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originalX: position.x,
      originalY: position.y
    };

    setDragging(true);
  };

  const handlePointerMove = (event) => {
    if (
      !dragRef.current ||
      !image ||
      loading ||
      dragRef.current.pointerId !== event.pointerId
    ) {
      return;
    }

    const canvas = canvasRef.current;

    const rect = canvas.getBoundingClientRect();

    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;

    const deltaX =
      (event.clientX - dragRef.current.startX) *
      scaleX;

    const deltaY =
      (event.clientY - dragRef.current.startY) *
      scaleY;

    const nextPosition = limitPosition(
      dragRef.current.originalX + deltaX,
      dragRef.current.originalY + deltaY,
      image,
      zoom
    );

    setPosition(nextPosition);
  };

  const handlePointerUp = (event) => {
    if (
      dragRef.current &&
      dragRef.current.pointerId === event.pointerId
    ) {
      dragRef.current = null;
      setDragging(false);
    }
  };

  const handleZoomChange = (event) => {
    if (!image) return;

    const newZoom = Number(event.target.value);

    const nextPosition = limitPosition(
      position.x * newZoom / zoom,
      position.y * newZoom / zoom,
      image,
      newZoom
    );

    setZoom(newZoom);
    setPosition(nextPosition);
  };

  const resetImage = () => {
    setZoom(1);

    setPosition({
      x: 0,
      y: 0
    });
  };

  const removeImage = () => {
    setImage(null);

    setZoom(1);

    setPosition({
      x: 0,
      y: 0
    });

    dragRef.current = null;
    setDragging(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const getCroppedImage = () => {
    return new Promise((resolve, reject) => {
      const canvas = canvasRef.current;

      if (!canvas) {
        reject(new Error("Không tìm thấy ảnh"));
        return;
      }

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Không thể xử lý ảnh"));
            return;
          }

          resolve(blob);
        },
        "image/png"
      );
    });
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    if (loading || reading) return;

    if (!image) {
      toast.error("Vui lòng chọn ảnh món ăn");
      return;
    }

    if (!data.name.trim()) {
      toast.error("Vui lòng nhập tên món ăn");
      return;
    }

    if (!data.description.trim()) {
      toast.error("Vui lòng nhập mô tả món ăn");
      return;
    }

    if (
      data.price === "" ||
      Number(data.price) < 0
    ) {
      toast.error("Giá món ăn không hợp lệ");
      return;
    }

    try {
      setLoading(true);

      const croppedImage = await getCroppedImage();

      const formData = new FormData();

      formData.append("name", data.name.trim());

      formData.append(
        "description",
        data.description.trim()
      );

      formData.append("price", Number(data.price));

      formData.append("category", data.category);

      formData.append(
        "image",
        croppedImage,
        "food.png"
      );

      const token = localStorage.getItem("adminToken");

      const response = await axios.post(
        `${url}/api/food/add`,
        formData,
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        toast.success("Thêm món ăn thành công!");

        setData(initialData);

        removeImage();
      } else {
        toast.error(
          response.data.message ||
          "Không thể thêm món ăn"
        );
      }

    } catch (error) {
      console.error(error);

      toast.error(
        error.response?.data?.message ||
        "Không thể thêm món ăn"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="food-add-page">

      <div className="food-add-heading">
        <h2>Thêm món ăn</h2>

        <p>
          Cập nhật thông tin và hình ảnh món ăn mới.
        </p>
      </div>

      <form
        className="food-add-form"
        onSubmit={onSubmitHandler}
      >

        <div className="food-add-layout">

          <section className="food-add-panel">

            <h3>Thông tin món ăn</h3>

            <div className="food-add-field">

              <label htmlFor="food-name">
                Tên món ăn *
              </label>

              <input
                id="food-name"
                type="text"
                name="name"
                value={data.name}
                onChange={onChangeHandler}
                placeholder="Ví dụ: Gà rán sốt cay"
                disabled={loading}
                required
              />

            </div>

            <div className="food-add-field">

              <label htmlFor="food-category">
                Danh mục món ăn
              </label>

              <select
                id="food-category"
                name="category"
                value={data.category}
                onChange={onChangeHandler}
                disabled={loading}
              >
                <option value="Salad">
                  Salad
                </option>

                <option value="Tráng Miệng">
                  Tráng Miệng
                </option>

                <option value="Món Cuốn">
                  Món Cuốn
                </option>

                <option value="Sandwich">
                  Sandwich
                </option>

                <option value="Bánh Ngọt">
                  Bánh Ngọt
                </option>

                <option value="Món Chay">
                  Món Chay
                </option>

                <option value="Mì Ý">
                  Mì Ý
                </option>

                <option value="Mì">
                  Mì
                </option>
              </select>
            </div>

            <div className="food-add-field">

              <label htmlFor="food-price">
                Giá món ăn (nghìn đồng) *
              </label>

              <input
                id="food-price"
                type="number"
                name="price"
                value={data.price}
                onChange={onChangeHandler}
                placeholder="Ví dụ: 50"
                min="0"
                step="any"
                disabled={loading}
                required
              />

              {data.price !== "" && (
                <span className="food-price-preview">
                  Giá hiển thị:{" "}
                  {(Number(data.price) * 1000)
                    .toLocaleString("vi-VN")} ₫
                </span>
              )}

            </div>

            <div className="food-add-field">

              <label htmlFor="food-description">
                Mô tả món ăn *
              </label>

              <textarea
                id="food-description"
                name="description"
                value={data.description}
                onChange={onChangeHandler}
                rows="6"
                placeholder="Nhập thành phần, hương vị và thông tin món ăn..."
                disabled={loading}
                required
              />

            </div>

          </section>

          <section className="food-add-panel">

            <div className="food-image-heading">

              <h3>Hình ảnh món ăn</h3>

              <span className="food-image-ratio">
                4:3
              </span>

            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={loading || reading}
              hidden
            />

            {!image ? (
              <button
                type="button"
                className="food-upload-area"
                onClick={() => inputRef.current?.click()}
                disabled={reading || loading}
              >

                <div className="food-upload-icon">

                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 16V3" />
                    <path d="M7 8l5-5 5 5" />
                    <path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
                  </svg>

                </div>

                <strong>
                  {reading
                    ? "Đang đọc ảnh..."
                    : "Chọn ảnh món ăn"}
                </strong>

                <span>
                  JPG, PNG hoặc WebP
                </span>

                <span>
                  Dung lượng tối đa 10MB
                </span>

              </button>
            ) : (
              <>

                <div className="food-crop-container">

                  <canvas
                    ref={canvasRef}
                    width={800}
                    height={600}
                    className={
                      dragging
                        ? "food-crop-canvas dragging"
                        : "food-crop-canvas"
                    }
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onLostPointerCapture={handlePointerUp}
                  />

                  {dragging && (
                    <div className="food-crop-grid">
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  )}

                </div>

                <p className="food-crop-hint">
                  Kéo ảnh để điều chỉnh vị trí hiển thị.
                </p>

                <div className="food-zoom-section">

                  <div className="food-zoom-heading">

                    <label htmlFor="food-zoom">
                      Thu phóng
                    </label>

                    <span>
                      {Math.round(zoom * 100)}%
                    </span>

                  </div>

                  <input
                    id="food-zoom"
                    type="range"
                    min="1"
                    max="3"
                    step="0.01"
                    value={zoom}
                    onChange={handleZoomChange}
                    disabled={loading}
                  />

                </div>

                <div className="food-image-actions">

                  <button
                    type="button"
                    onClick={resetImage}
                    disabled={loading}
                  >
                    Đặt lại
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      inputRef.current?.click()
                    }
                    disabled={loading || reading}
                  >
                    Đổi ảnh
                  </button>

                  <button
                    type="button"
                    className="food-remove-image"
                    onClick={removeImage}
                    disabled={loading || reading}
                  >
                    Xóa ảnh
                  </button>

                </div>

              </>
            )}

            <div className="food-image-note">

              <p>
                Kích thước lưu ảnh
              </p>

              <strong>
                800 × 600 px · WebP
              </strong>

            </div>

          </section>

        </div>

        <div className="food-add-footer">

          <button
            type="submit"
            className="food-add-submit"
            disabled={loading || reading}
          >
            {loading
              ? "Đang thêm món ăn..."
              : "+ Thêm món ăn"}
          </button>

        </div>

      </form>

    </div>
  );
};

export default Add;
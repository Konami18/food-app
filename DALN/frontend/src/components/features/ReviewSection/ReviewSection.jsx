import React, {
    useState,
    useEffect,
    useContext,
    useCallback
} from "react";

import "./ReviewSection.css";

import { StoreContext } from "../../../context/StoreContext";

import axios from "axios";

const ReviewSection = ({
    foodId,
    setShowLogin
}) => {

    const {
        url,
        token
    } = useContext(StoreContext);

    const [reviews, setReviews] = useState([]);

    const [averageRating, setAverageRating] = useState(0);

    const [totalReviews, setTotalReviews] = useState(0);

    const [sortBy, setSortBy] = useState("newest");

    const [filterRating, setFilterRating] = useState("all");

    const [loadingReviews, setLoadingReviews] =
        useState(true);

    const [error, setError] = useState("");



    const fetchReviews = useCallback(async () => {

        if (!foodId) return;

        try {

            setLoadingReviews(true);

            setError("");

            const response = await axios.get(

                `${url}/api/review/food/${foodId}/filtered`,

                {
                    params: {
                        sortBy,
                        rating: filterRating
                    }
                }
            );

            if (response.data.success) {

                setReviews(
                    response.data.data || []
                );

                setAverageRating(
                    Number(response.data.averageRating) || 0
                );

                setTotalReviews(
                    Number(response.data.totalReviews) || 0
                );

            } else {

                setError("Không thể tải đánh giá.");
            }

        } catch (error) {

            console.error(error);

            setError("Không thể tải đánh giá.");

        } finally {

            setLoadingReviews(false);
        }

    }, [url, foodId, sortBy, filterRating]);

    useEffect(() => {

        fetchReviews();

    }, [fetchReviews]);

    

    const renderStars = (count) => {

        const safeCount = Math.max(

            0,

            Math.min(
                5,
                Math.round(Number(count) || 0)
            )
        );

        return (

            "★".repeat(safeCount) +

            "☆".repeat(5 - safeCount)
        );
    };

    const formatDate = (dateString) => {

        if (!dateString) return "";

        return new Date(dateString)
            .toLocaleDateString("vi-VN");
    };

   

    const handleMarkHelpful = async (reviewId) => {

        if (!token) {

            if (setShowLogin) {

                setShowLogin(true);
            }

            return;
        }

        try {

            const response = await axios.post(

                `${url}/api/review/helpful/${reviewId}`,

                {},

                {
                    headers: { token }
                }
            );

            if (response.data.success) {

                setReviews(prev =>

                    prev.map(review =>

                        review._id === reviewId

                            ? {
                                ...review,

                                helpfulVotes:
                                    response.data.helpfulVotes
                            }

                            : review
                    )
                );
            }

        } catch (error) {

            alert(

                error.response?.data?.message ||

                "Không thể thực hiện thao tác."
            );
        }
    };

    return (

        <div className="review-section">

            <h3>Đánh giá và nhận xét</h3>

            {/* ĐIỂM TRUNG BÌNH */}

            {totalReviews > 0 && (

                <div className="rating-summary">

                    <div className="avg-rating">

                        {averageRating.toFixed(1)}

                    </div>

                    <div>

                        <div className="stars">

                            {renderStars(averageRating)}

                        </div>

                        <div className="total-reviews">

                            {totalReviews} lượt đánh giá

                        </div>

                    </div>

                </div>

            )}

            {/* BỘ LỌC */}

            <div className="review-filters">

                <select

                    value={sortBy}

                    onChange={(e) =>
                        setSortBy(e.target.value)
                    }

                >

                    <option value="newest">
                        Mới nhất
                    </option>

                    <option value="helpful">
                        Hữu ích nhất
                    </option>

                    <option value="rating-high">
                        Đánh giá cao nhất
                    </option>

                    <option value="rating-low">
                        Đánh giá thấp nhất
                    </option>

                </select>

                <select

                    value={filterRating}

                    onChange={(e) =>
                        setFilterRating(e.target.value)
                    }

                >

                    <option value="all">
                        Tất cả đánh giá
                    </option>

                    <option value="5">5 sao</option>
                    <option value="4">4 sao</option>
                    <option value="3">3 sao</option>
                    <option value="2">2 sao</option>
                    <option value="1">1 sao</option>

                </select>

            </div>

            {/* THÔNG BÁO QUYỀN ĐÁNH GIÁ */}

            <p style={{

                padding: "15px",

                backgroundColor: "#fff4ef",

                borderRadius: "8px",

                color: "#a43a20",

                marginBottom: "20px",

                fontSize: "14px"

            }}>

                Bạn có thể đánh giá món ăn trong mục
                đơn hàng của tôi sau khi giao hàng thành công.

            </p>

            {/* DANH SÁCH ĐÁNH GIÁ */}

            <div className="review-list">

                {loadingReviews ? (

                    <div className="loading-reviews">

                        Đang tải đánh giá...

                    </div>

                ) : error ? (

                    <p>{error}</p>

                ) : reviews.length > 0 ? (

                    reviews.map(review => (

                        <div

                            key={review._id}

                            className="review-item"

                        >

                            <div className="review-header">

                                <div className="review-user-info">

                                    <span className="review-user-name">

                                        {review.userName || "Khách hàng"}

                                    </span>

                                    {review.verified && (

                                        <span style={{

                                            color: "#15803d",

                                            fontSize: "12px",

                                            fontWeight: "500"

                                        }}>

                                            ✓ Đã mua hàng

                                        </span>

                                    )}

                                    <span className="review-date">

                                        {formatDate(review.createdAt)}

                                    </span>

                                </div>

                                <div className="review-rating">

                                    {renderStars(review.rating)}

                                </div>

                            </div>

                            <p className="review-comment">

                                {review.comment}

                            </p>

                            {/* ẢNH ĐÁNH GIÁ */}

                            {review.images?.length > 0 && (

                                <div className="review-images">

                                    {review.images.map((img, idx) => {

                                        const src =

                                            `${url}/images/reviews/${encodeURIComponent(img)}`;

                                        return (

                                            <a

                                                key={idx}

                                                href={src}

                                                target="_blank"

                                                rel="noreferrer"

                                            >

                                                <img

                                                    src={src}

                                                    alt={`Ảnh đánh giá ${idx + 1}`}

                                                    loading="lazy"

                                                    style={{

                                                        width: "100px",

                                                        height: "100px",

                                                        objectFit: "cover",

                                                        borderRadius: "8px"

                                                    }}

                                                />

                                            </a>
                                        );
                                    })}

                                </div>

                            )}

                            {/* NÚT HỮU ÍCH */}

                            <div className="review-actions">

                                <button

                                    type="button"

                                    onClick={() =>
                                        handleMarkHelpful(review._id)
                                    }

                                >

                                    👍 Hữu ích ({review.helpfulVotes || 0})

                                </button>

                            </div>

                            {/* PHẢN HỒI ADMIN */}

                            {review.adminReply?.message && (

                                <div className="admin-reply">

                                    <strong>

                                        Phản hồi từ Tomato Food

                                    </strong>

                                    <p>

                                        {review.adminReply.message}

                                    </p>

                                    <small>

                                        {formatDate(
                                            review.adminReply.repliedAt
                                        )}

                                    </small>

                                </div>

                            )}

                        </div>

                    ))

                ) : (

                    <div className="no-reviews">

                        Chưa có đánh giá phù hợp.

                    </div>

                )}

            </div>

        </div>
    );
};

export default ReviewSection;
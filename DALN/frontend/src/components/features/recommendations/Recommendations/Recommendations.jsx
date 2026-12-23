
import React, { useState, useEffect, useContext } from 'react';
import './Recommendations.css';
import { StoreContext } from '../../../../context/StoreContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { assets } from '../../../../assets/assets.js';
import FavoriteButton from '../../FavoriteButton/FavoriteButton';

const Recommendations = ({ type = 'personalized', foodId = null }) => {
    const {
        food_list,
        url,
        token,
        cartItems,
        addToCart,
        removeFromCart
    } = useContext(StoreContext);

    const navigate = useNavigate();

    const [recommendations, setRecommendations] = useState([]);
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRecommendations();
    }, [type, foodId, token]);

    const fetchRecommendations = async () => {
        setLoading(true);

        try {
            let response;

            switch (type) {
                case 'personalized':
                    if (!token) {
                        response = await axios.get(
                            `${url}/api/recommendation/trending`
                        );
                    } else {
                        response = await axios.post(
                            `${url}/api/recommendation/personalized`,
                            {},
                            { headers: { token } }
                        );
                    }
                    break;

                case 'trending':
                    response = await axios.get(
                        `${url}/api/recommendation/trending`
                    );
                    break;

                case 'similar':
                    if (foodId) {
                        response = await axios.get(
                            `${url}/api/recommendation/similar/${foodId}`
                        );
                    }
                    break;

                case 'frequently-bought':
                    if (foodId) {
                        response = await axios.get(
                            `${url}/api/recommendation/frequently-bought/${foodId}`
                        );
                    }
                    break;

                default:
                    response = await axios.get(
                        `${url}/api/recommendation/trending`
                    );
            }

            if (response?.data.success) {
                setRecommendations(response.data.data);
                setReason(response.data.reason || '');
            } else {
                setRecommendations([]);
            }

        } catch (error) {
            console.error('Lỗi khi tải danh sách gợi ý:', error);
            setRecommendations([]);
        } finally {
            setLoading(false);
        }
    };

    const handleItemClick = (id) => {
        navigate(`/food/${id}`);
    };

    const getTitle = () => {
        switch (type) {
            case 'personalized':
                return token ? 'Gợi ý dành cho bạn' : 'Món ăn thịnh hành';

            case 'trending':
                return 'Món ăn thịnh hành';

            case 'similar':
                return 'Có thể bạn cũng thích';

            case 'frequently-bought':
                return 'Thường được mua cùng nhau';

            default:
                return 'Gợi ý món ăn';
        }
    };

    if (loading) {
        return (
            <div className='recommendations-section'>
                <h3>{getTitle()}</h3>

                <div className='loading-recommendations'>
                    Đang tải danh sách gợi ý...
                </div>
            </div>
        );
    }

    if (recommendations.length === 0) {
        return null;
    }

    return (
        <div className='recommendations-section'>

            <h3>
                {getTitle()}

                {reason && (
                    <span className='recommendation-reason'>
                        ({reason})
                    </span>
                )}
            </h3>

            <div className='recommendations-grid'>

                {recommendations.map((item) => (

                    <div
                        key={item._id}
                        className='recommendation-card'
                    >

                        {/* Khu vực hình ảnh và nút thao tác */}
                        <div className='recommendation-image-container'>

                            <img
                                src={`${url}/images/${item.image}`}
                                alt={item.name}
                                className='recommendation-image'
                                onClick={() => handleItemClick(item._id)}
                            />

                            {/* Nút yêu thích */}
                            <FavoriteButton foodId={item._id} />

                            {/* Nút thêm giỏ hàng */}
                            {!cartItems[item._id] ? (

                                <img
                                    className='recommendation-add'
                                    onClick={() => addToCart(item._id)}
                                    src={assets.add_icon_white}
                                    alt='Thêm vào giỏ hàng'
                                    title='Thêm vào giỏ hàng'
                                />

                            ) : (

                                <div className='recommendation-counter'>

                                    <img
                                        onClick={() => removeFromCart(item._id)}
                                        src={assets.remove_icon_red}
                                        alt='Giảm số lượng'
                                        title='Giảm số lượng'
                                    />

                                    <p>{cartItems[item._id]}</p>

                                    <img
                                        onClick={() => addToCart(item._id)}
                                        src={assets.add_icon_green}
                                        alt='Tăng số lượng'
                                        title='Tăng số lượng'
                                    />

                                </div>

                            )}

                        </div>

                        {/* Thông tin món ăn */}
                        <div className='recommendation-info'>

                            <div
                                className='recommendation-name'
                                onClick={() => handleItemClick(item._id)}
                            >
                                {item.name}
                            </div>

                            <div className='recommendation-category'>
                                {item.category}
                            </div>

                            <div className="recommendation-price">
                                {Math.round(
                                    (
                                        food_list.find(f => f._id === item._id)?.price
                                        ?? item.price
                                    ) * 1000
                                ).toLocaleString("vi-VN")}₫
                            </div>

                            {Number(item.averageRating) > 0 && (

                                <div className="recommendation-rating">

                                    ⭐ {Number(item.averageRating).toFixed(1)}

                                    {" "}({item.totalReviews || 0} đánh giá)

                                </div>

                            )}

                        </div>

                    </div>

                ))}

            </div>

        </div>
    );
};

export default Recommendations;

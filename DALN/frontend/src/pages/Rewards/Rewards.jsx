
import React, { useContext, useEffect, useState } from 'react';
import './Rewards.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';

const Rewards = () => {

    const {
        url,
        token,
        loyaltyPoints,
        refreshLoyaltyPoints
    } = useContext(StoreContext);

    const [rewardsInfo, setRewardsInfo] = useState([]);
    const [loading, setLoading] = useState(true);

   
    const fetchRewardsData = async () => {

        try {
            const response = await axios.post(
                `${url}/api/loyalty/rewards`,
                {},
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                setRewardsInfo(response.data.rewards || []);
            }

        } catch (error) {
            console.error(
                "Lỗi tải phần thưởng:",
                error.response?.data || error.message
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {

        if (token) {
            setLoading(true);
            fetchRewardsData();
            refreshLoyaltyPoints();
        }

    }, [token]);

 
    const handleRedeem = async (pointsRequired, discount) => {

        if (loyaltyPoints < pointsRequired) {
            return;
        }

        try {

            const response = await axios.post(
                `${url}/api/loyalty/redeem`,
                {
                    points: pointsRequired
                },
                {
                    headers: { token }
                }
            );

            if (response.data.success) {

                alert(
                    `Đổi thành công ${pointsRequired} điểm! ` +
                    `Mã giảm giá: ${response.data.promoCode}`
                );

                await refreshLoyaltyPoints();

            }

        } catch (error) {

            console.error("Lỗi đổi điểm:", error);

            alert(
                error.response?.data?.message ||
                "Không thể đổi điểm thưởng"
            );

        }
    };

    if (!token) {
        return (
            <div className="rewards-page">
                <h2>Vui lòng đăng nhập để xem phần thưởng</h2>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="rewards-page">
                <h2>Đang tải...</h2>
            </div>
        );
    }

    return (

        <div className="rewards-page">

            <h2>🎁 Phần thưởng khách hàng thân thiết</h2>

            {/* Tổng điểm */}
            <div className="points-banner">

                <h3>Điểm thưởng hiện tại của bạn</h3>

                <div className="points-value">
                    {loyaltyPoints.toLocaleString('vi-VN')}
                </div>

                <div className="points-equivalent">
                    {loyaltyPoints >= 100
                        ? `Bạn đã tích lũy ${loyaltyPoints} điểm thưởng!`
                        : `Bạn cần thêm ${100 - loyaltyPoints} điểm để đạt mốc thưởng đầu tiên.`
                    }
                </div>

            </div>

            {/* Cách tích điểm */}
            <div className="how-it-works">

                <h3>Cách thức hoạt động</h3>

                <ul>
                    <li>Nhận 1 điểm cho mỗi 1.000đ chi tiêu hợp lệ.</li>
                    <li>Điểm chỉ được cộng sau khi Admin xác nhận đơn hàng đã giao thành công.</li>
                    <li>Mỗi đơn hàng chỉ được cộng điểm một lần.</li>
                    <li>Đổi điểm thưởng để nhận mã giảm giá.</li>
                    <li>Mã giảm giá có hiệu lực trong 30 ngày (theo cấu hình hệ thống).</li>
                </ul>

            </div>

            {/* Danh sách phần thưởng */}
            <div className="rewards-grid">

                {rewardsInfo.map((reward) => {

                    const isAvailable =
                        loyaltyPoints >= reward.pointsRequired;

                    const progress = Math.min(
                        (loyaltyPoints / reward.pointsRequired) * 100,
                        100
                    );

                    return (

                        <div
                            key={reward.pointsRequired}
                            className={`reward-card ${isAvailable ? 'available' : 'unavailable'
                                }`}
                        >

                            {!isAvailable && (
                                <div className="lock-icon">🔒</div>
                            )}

                            <div className="reward-points">
                                {reward.pointsRequired}
                            </div>

                            <div className="reward-points-label">
                                POINTS
                            </div>

                            <div className="reward-discount">
                                ${reward.discount}
                            </div>

                            <div className={`reward-status ${isAvailable ? 'available' : 'locked'
                                }`}>
                                {isAvailable ? '✓ Available' : 'Locked'}
                            </div>

                            {!isAvailable && (

                                <div className="progress-indicator">

                                    <div className="progress-bar">

                                        <div
                                            className="progress-fill"
                                            style={{
                                                width: `${progress}%`
                                            }}
                                        />

                                    </div>

                                    <div className="progress-text">
                                        Còn {reward.pointsRequired - loyaltyPoints} điểm
                                    </div>

                                </div>

                            )}

                            <button
                                className="redeem-btn"
                                onClick={() => handleRedeem(
                                    reward.pointsRequired,
                                    reward.discount
                                )}
                                disabled={!isAvailable}
                            >
                                {isAvailable ? 'Redeem Now' : 'Not Yet'}
                            </button>

                        </div>

                    );

                })}

            </div>

        </div>

    );
};

export default Rewards;

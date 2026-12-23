import React, { useState, useEffect, useCallback } from 'react';
import './QRPayment.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const QRPayment = ({ qrCode, paymentInfo, orderId, url, token }) => {
    const [countdown, setCountdown] = useState(600); // 10 phút
    const navigate = useNavigate();

    const handleCancel = useCallback(async () => {
        try {
            await axios.post(
                `${url}/api/order/verify`,
                { orderId, success: "false" },
                { headers: { token } }
            );
            navigate('/cart');
        } catch (error) {
            console.error("Lỗi hủy đơn hàng:", error);
            navigate('/cart');
        }
    }, [url, orderId, token, navigate]);

    useEffect(() => {
        const timer = setInterval(() => {
            setCountdown(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    handleCancel();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [handleCancel]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const formatVND = (amountInThousands) => {
        const amountVND = (Number(amountInThousands) || 0) * 1000;
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            maximumFractionDigits: 0
        }).format(amountVND);
    };

    const handleConfirmPayment = async () => {
        try {
            const response = await axios.post(
                `${url}/api/order/verify`,
                {
                    orderId,
                    success: "true"
                },
                {
                    headers: { token }
                }
            );

            if (response.data.success) {
                navigate(
                    `/verify?success=true&orderId=${orderId}&pointsEarned=${response.data.pointsEarned ?? 0}`
                );
            }
        } catch (error) {
            console.error("Lỗi xác nhận thanh toán:", error);
            alert("Lỗi xác nhận thanh toán");
        }
    };

    return (
        <div className='qr-payment-modal'>
            <div className='qr-payment-container'>
                <div className='qr-header'>
                    <h2>🏦 Quét mã QR để thanh toán</h2>
                    <div className='countdown'>
                        <span>⏱️ Thời gian còn lại: </span>
                        <strong>{formatTime(countdown)}</strong>
                    </div>
                </div>

                <div className='qr-body'>
                    <div className='qr-code-section'>
                        <img src={qrCode} alt="Mã QR thanh toán" className='qr-image' />
                        <p className='qr-instruction'>
                            Mở ứng dụng ngân hàng của bạn và quét mã QR
                        </p>
                    </div>

                    <div className='payment-details'>
                        <h3>📋 Thông tin thanh toán</h3>
                        <div className='detail-row'>
                            <span className='label'>Ngân hàng:</span>
                            <span className='value'>{paymentInfo.bankName}</span>
                        </div>
                        <div className='detail-row'>
                            <span className='label'>Số tài khoản:</span>
                            <span className='value'>{paymentInfo.accountNumber}</span>
                        </div>
                        <div className='detail-row'>
                            <span className='label'>Chủ tài khoản:</span>
                            <span className='value'>{paymentInfo.accountName}</span>
                        </div>
                        <div className='detail-row highlight'>
                            <span className='label'>Số tiền:</span>
                            <span className='value amount'>{formatVND(paymentInfo.amount)}</span>
                        </div>
                        <div className='detail-row'>
                            <span className='label'>Nội dung:</span>
                            <span className='value'>{paymentInfo.content}</span>
                        </div>
                    </div>

                    <div className='qr-note'>
                        <p>⚠️ <strong>Lưu ý:</strong> Vui lòng ghi đúng nội dung chuyển khoản để đơn hàng được xử lý nhanh nhất!</p>
                    </div>
                </div>


                <div className='qr-actions'>
                    <button
                        type="button"
                        className='btn-confirm'
                        onClick={handleConfirmPayment}
                    >
                        ✅ Đã thanh toán
                    </button>

                    <button
                        type="button"
                        className='btn-cancel'
                        onClick={handleCancel}
                    >
                        ❌ Hủy đơn hàng
                    </button>
                </div>

            </div>
        </div>
    );
};

export default QRPayment;

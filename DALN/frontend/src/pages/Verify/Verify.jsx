import React, { useEffect } from 'react';
import './Verify.css';
import { useNavigate, useSearchParams } from 'react-router-dom';

const Verify = () => {
    const [searchParams] = useSearchParams();

    const success = searchParams.get("success") === "true";
    const pointsEarned = Number(
        searchParams.get("pointsEarned") || 0
    );

    const navigate = useNavigate();

    useEffect(() => {
        const timer = setTimeout(() => {
            navigate(success ? "/myorders" : "/");
        }, 3000);

        return () => clearTimeout(timer);
    }, [navigate, success]);

    return (
        <div className='verify'>
            <div className="spinner"></div>

            <div style={{
                textAlign: "center",
                marginTop: "16px"
            }}>
                {success ? (
                    <>
                        <h3>Thanh toán thành công!</h3>

                        <p>
                            Cảm ơn bạn đã đặt hàng.
                        </p>

                        <p>
                            🎁 Bạn nhận được
                            <strong> {pointsEarned} điểm thưởng </strong>
                        </p>
                    </>
                ) : (
                    <p>Thanh toán không thành công!</p>
                )}
            </div>
        </div>
    );
};

export default Verify;
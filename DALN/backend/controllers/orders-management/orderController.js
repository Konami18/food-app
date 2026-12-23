
import orderModel from "../../models/order/orderModel.js";
import userModel from "../../models/user/userModel.js";
import QRCode from "qrcode";

import {
    sendOrderConfirmation,
    sendOrderStatusUpdate
} from "../../config/emailService.js";

// ==========================================
// KHÁCH HÀNG ĐẶT HÀNG
// ==========================================
const placeOrder = async (req, res) => {
    try {
        const { items, amount, address } = req.body;
        const userId = req.body.userId;

        if (!items || items.length === 0 || !address || amount == null) {
            return res.status(400).json({
                success: false,
                message: "Missing order information"
            });
        }

        const estimatedDelivery = new Date();
        estimatedDelivery.setMinutes(
            estimatedDelivery.getMinutes() + 45
        );

        const newOrder = new orderModel({
            userId,
            items,
            amount,
            address,

            // Chưa giao hàng khi khách vừa đặt
            status: "Order Placed",

            payment: false,
            pointsAwarded: false,

            estimatedDelivery,

            statusHistory: [{
                status: "Order Placed",
                timestamp: new Date(),
                note: "Your order has been received"
            }]
        });

        await newOrder.save();

        await userModel.findByIdAndUpdate(
            userId,
            { cartData: {} }
        );

        // Tạo mã QR thanh toán
        const accountNumber =
            process.env.BANK_ACCOUNT_NUMBER || "0123456789";

        const accountName =
            process.env.BANK_ACCOUNT_NAME || "PHAM VAN DUY";

        const bankCode = "VIETQR";

        const amountVND = Math.round(Number(amount) * 1000);

        const description =
            `DALN${newOrder._id.toString().slice(-6)}`;

        const qrContent =
            `2|99|${accountNumber}|${accountName}|${amountVND}|${description}|${bankCode}`;

        const qrCodeImage = await QRCode.toDataURL(qrContent, {
            errorCorrectionLevel: "M",
            type: "image/png",
            width: 300,
            margin: 1
        });

        return res.json({
            success: true,
            orderId: newOrder._id,
            qrCode: qrCodeImage,

            paymentInfo: {
                bankName: bankCode,
                accountNumber,
                accountName,
                amount: Number(amount),
                content: description
            }
        });

    } catch (error) {
        console.error("Place order error:", error);

        return res.status(500).json({
            success: false,
            message: "Error placing order"
        });
    }
};


// ==========================================
// XÁC NHẬN THANH TOÁN
// ==========================================
const verifyOrder = async (req, res) => {
    try {
        const { orderId, success } = req.body;
        const userId = req.body.userId;

        if (!orderId) {
            return res.status(400).json({
                success: false,
                message: "Order ID is required"
            });
        }

        const order = await orderModel.findOne({
            _id: orderId,
            userId
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        // Khách hủy đơn: chỉ xóa đơn chưa thanh toán
        if (success === "false" || success === false) {

            if (order.payment) {
                return res.status(400).json({
                    success: false,
                    message: "Paid orders cannot be cancelled this way"
                });
            }

            await orderModel.findOneAndDelete({
                _id: orderId,
                userId,
                payment: false
            });

            return res.json({
                success: false,
                message: "Order cancelled"
            });
        }

        // Đơn đã thanh toán trước đó
        if (order.payment) {
            return res.json({
                success: true,
                message: "Order was already paid",
                pointsEarned: 0
            });
        }

        // Chỉ xác nhận thanh toán, KHÔNG cộng điểm
        const paidOrder = await orderModel.findOneAndUpdate(
            {
                _id: orderId,
                userId,
                payment: false
            },
            {
                $set: {
                    payment: true
                },
                $push: {
                    statusHistory: {
                        status: "Payment Confirmed",
                        timestamp: new Date(),
                        note: "Payment confirmed successfully"
                    }
                }
            },
            {
                new: true
            }
        );

        if (!paidOrder) {
            return res.json({
                success: true,
                message: "Order was already paid",
                pointsEarned: 0
            });
        }

        const user = await userModel.findById(userId);

        if (user && user.email) {
            try {
                await sendOrderConfirmation(
                    paidOrder,
                    user.email,
                    user.name
                );
            } catch (emailError) {
                console.error("Confirmation email error:", emailError);
            }
        }

        return res.json({
            success: true,
            message: "Payment confirmed successfully",
            pointsEarned: 0
        });

    } catch (error) {
        console.error("Verify order error:", error);

        return res.status(500).json({
            success: false,
            message: "Error verifying order"
        });
    }
};


// ==========================================
// KHÁCH HÀNG XEM ĐƠN HÀNG CỦA MÌNH
// ==========================================
const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({
            userId: req.body.userId
        }).sort({ date: -1 });

        return res.json({
            success: true,
            data: orders
        });

    } catch (error) {
        console.error("User orders error:", error);

        return res.status(500).json({
            success: false,
            message: "Error fetching orders"
        });
    }
};


// ==========================================
// ADMIN XEM TẤT CẢ ĐƠN HÀNG
// ==========================================
const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({})
            .sort({ date: -1 });

        return res.json({
            success: true,
            data: orders
        });

    } catch (error) {
        console.error("List orders error:", error);

        return res.status(500).json({
            success: false,
            message: "Error fetching orders"
        });
    }
};


// ==========================================
// NỘI DUNG THÔNG BÁO TRẠNG THÁI
// ==========================================
const getStatusNote = (status) => {
    const statusNotes = {
        "Order Placed": "Your order has been received",

        "Food Processing":
            "Restaurant is preparing your order",

        "Out for delivery":
            "Your order is on the way",

        "Delivered":
            "Order delivered successfully"
    };

    return statusNotes[status] || "Status updated";
};


// ==========================================
// ADMIN CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG
// ==========================================
const updateStatus = async (req, res) => {
    try {
        const { orderId, status, deliveryPerson } = req.body;

        const allowedStatuses = [
            "Order Placed",
            "Food Processing",
            "Out for delivery",
            "Delivered"
        ];

        if (!orderId || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID or status"
            });
        }

        const order = await orderModel.findById(orderId);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        // Không thể giao đơn hàng chưa thanh toán
        if (status === "Delivered" && !order.payment) {
            return res.status(400).json({
                success: false,
                message: "Cannot deliver an unpaid order"
            });
        }

        // Không cập nhật lại trạng thái Delivered
        if (order.status === "Delivered") {
            return res.json({
                success: true,
                message: "Order already delivered",
                pointsEarned: 0
            });
        }

        if (order.status === status) {
            return res.json({
                success: true,
                message: "Order already has this status",
                pointsEarned: 0
            });
        }

        const statusUpdate = {
            status,
            timestamp: new Date(),
            note: getStatusNote(status)
        };

        const setData = {
            status
        };

        if (deliveryPerson) {
            setData.deliveryPerson = deliveryPerson;
        }

        // --------------------------------------
        // ADMIN XÁC NHẬN ĐÃ GIAO HÀNG
        // --------------------------------------
        if (status === "Delivered") {

            // Đánh dấu đơn hàng đã được xử lý tích điểm
            // Điều kiện này ngăn việc cộng điểm hai lần
            const deliveredOrder =
                await orderModel.findOneAndUpdate(
                    {
                        _id: orderId,
                        status: { $ne: "Delivered" },
                        payment: true,
                        pointsAwarded: { $ne: true }
                    },
                    {
                        $set: {
                            ...setData,
                            pointsAwarded: true
                        },
                        $push: {
                            statusHistory: statusUpdate
                        }
                    },
                    {
                        new: true
                    }
                );

            if (!deliveredOrder) {
                return res.status(400).json({
                    success: false,
                    message: "Order already processed or not eligible"
                });
            }

            // amount được lưu theo đơn vị nghìn đồng
            // 150 tương đương 150.000 VNĐ = 150 điểm
            const pointsToAdd = Math.floor(
                Number(deliveredOrder.amount || 0)
            );

            try {
                const user = await userModel.findByIdAndUpdate(
                    deliveredOrder.userId,
                    {
                        $inc: {
                            loyaltyPoints: pointsToAdd
                        }
                    },
                    {
                        new: true
                    }
                );

                if (!user) {
                    throw new Error("Customer not found");
                }

                // Gửi email thông báo
                if (user.email) {
                    try {
                        await sendOrderStatusUpdate(
                            orderId,
                            status,
                            user.email,
                            user.name
                        );
                    } catch (emailError) {
                        console.error(
                            "Delivery email error:",
                            emailError
                        );
                    }
                }

                return res.json({
                    success: true,
                    message: "Order delivered successfully",
                    pointsEarned: pointsToAdd,
                    totalPoints: user.loyaltyPoints
                });

            } catch (userError) {
                // Cho phép thử lại nếu việc cộng điểm thất bại
                await orderModel.findByIdAndUpdate(orderId, {
                    $set: {
                        status: order.status,
                        pointsAwarded: false
                    },
                    $pull: {
                        statusHistory: {
                            status: "Delivered"
                        }
                    }
                });

                throw userError;
            }
        }

        // --------------------------------------
        // CẬP NHẬT CÁC TRẠNG THÁI KHÁC
        // --------------------------------------
        const updatedOrder = await orderModel.findByIdAndUpdate(
            orderId,
            {
                $set: setData,
                $push: {
                    statusHistory: statusUpdate
                }
            },
            {
                new: true
            }
        );

        const user = await userModel.findById(updatedOrder.userId);

        if (user && user.email) {
            try {
                await sendOrderStatusUpdate(
                    orderId,
                    status,
                    user.email,
                    user.name
                );
            } catch (emailError) {
                console.error("Status email error:", emailError);
            }
        }

        return res.json({
            success: true,
            message: "Status updated successfully",
            data: updatedOrder
        });

    } catch (error) {
        console.error("Update status error:", error);

        return res.status(500).json({
            success: false,
            message: "Error updating order status"
        });
    }
};


// ==========================================
// KHÁCH HÀNG THEO DÕI ĐƠN HÀNG
// ==========================================
const getOrderTracking = async (req, res) => {
    try {
        const { orderId } = req.params;

        const order = await orderModel.findOne({
            _id: orderId,
            userId: req.body.userId
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        return res.json({
            success: true,
            data: order
        });

    } catch (error) {
        console.error("Order tracking error:", error);

        return res.status(500).json({
            success: false,
            message: "Error fetching order tracking"
        });
    }
};


export {
    placeOrder,
    verifyOrder,
    userOrders,
    listOrders,
    updateStatus,
    getOrderTracking
};

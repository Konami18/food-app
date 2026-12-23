import express from "express";
import mongoose from "mongoose";
import QRCode from "qrcode";
import "dotenv/config";

import auth from "../../middleware/auth.js";
import admin from "../../middleware/authAdmin.js";

import User from "../../models/user/userModel.js";
import Order from "../../models/order/orderModel.js";
import Food from "../../models/product/foodModel.js";
import Promo from "../../models/product/promoModel.js";

import {
    sendOrderConfirmation
} from "../../config/emailService.js";

import {
    userOrders,
    listOrders,
    updateStatus,
    getOrderTracking
} from "../../controllers/orders-management/orderController.js";

const router = express.Router();

const demo =
    process.env.DEMO_PAYMENT === "true" &&
    process.env.NODE_ENV !== "production";

const validId = (id) => {
    return (
        typeof id === "string" &&
        /^[a-f0-9]{24}$/.test(id)
    );
};

function check(condition, message) {
    if (!condition) {
        throw Object.assign(
            new Error(message),
            { status: 400 }
        );
    }
}

router.post("/place", auth, async (req, res) => {
    const {
        items,
        addressId,
        promoCode,
        amount
    } = req.body;

    const user = await User.findById(req.userId);

    check(user, "Không tìm thấy tài khoản");

    check(
        validId(addressId),
        "Vui lòng chọn địa chỉ giao hàng"
    );

    const address = user.addresses.id(addressId);

    check(
        address,
        "Địa chỉ giao hàng không còn tồn tại"
    );

    check(
        Array.isArray(items) &&
        items.length > 0 &&
        items.length <= 200,
        "Giỏ hàng không hợp lệ"
    );

    const ids = items.map(item => item?._id);

    check(
        ids.every(validId) &&
        new Set(ids).size === ids.length,
        "Mã món ăn không hợp lệ"
    );

    const foods = await Food.find({
        _id: { $in: ids }
    }).lean();

    const orderItems = items.map(({ _id, quantity }) => {
        const food = foods.find(
            item => String(item._id) === _id
        );

        check(
            food &&
            Number.isSafeInteger(quantity) &&
            quantity > 0 &&
            quantity <= 999,
            "Vui lòng kiểm tra lại món ăn trong giỏ"
        );

        return {
            ...food,
            _id,
            quantity
        };
    });

    const subtotal = orderItems.reduce(
        (sum, item) => {
            return sum + item.price * item.quantity;
        },
        0
    );

    let discount = 0;

    if (promoCode) {
        const promo = await Promo.findOne({
            code: String(promoCode)
                .trim()
                .toUpperCase()
        });

        const now = new Date();

        check(
            promo?.isActive &&
            now >= promo.validFrom &&
            now <= promo.validUntil &&
            subtotal >= promo.minOrderAmount &&
            (
                !promo.usageLimit ||
                promo.usedCount < promo.usageLimit
            ),
            "Mã giảm giá không còn hợp lệ"
        );

        if (promo.discountType === "fixed") {
            discount = promo.discountValue;
        } else {
            discount = Math.min(
                subtotal * promo.discountValue / 100,
                promo.maxDiscount || Infinity
            );
        }
    }

    const deliveryFee = 10;

    const amountVND = Math.round(
        (subtotal + deliveryFee - discount) * 1000
    );

    check(
        amountVND > 0 &&
        amountVND === Math.round(Number(amount) * 1000),
        "Giá đơn hàng đã thay đổi. Vui lòng kiểm tra lại giỏ hàng."
    );

    const order = new Order({
        userId: req.userId,

        items: orderItems,

        amount: amountVND / 1000,

        address: {
            ...address.toObject(),
            email: user.email
        },

        payment: false,

        pointsAwarded: false,

        date: new Date(),

        status: "Order Placed",

        estimatedDelivery: new Date(
            Date.now() + 45 * 60 * 1000
        ),

        statusHistory: [{
            status: "Order Placed",
            timestamp: new Date(),
            note: "Đã tiếp nhận đơn hàng"
        }]
    });

    const content = `KNM${order.id.slice(-6)}`;

    const accountNumber =
        process.env.BANK_ACCOUNT_NUMBER;

    const accountName =
        process.env.BANK_ACCOUNT_NAME;

    const bank = process.env.BANK_NAME;

    check(
        demo || (accountNumber && accountName && bank),
        "Chưa cấu hình tài khoản nhận tiền"
    );

    const qrCode = demo
        ? await QRCode.toDataURL(
            `DEMO|${content}|${amountVND}`,
            {
                width: 300,
                margin: 1
            }
        )
        : null;

    await order.save();

    return res.json({
        success: true,
        orderId: order.id,
        content,
        amount: order.amount,
        demo,
        qrCode,
        accountNumber,
        accountName,
        bank
    });
});

const confirmPayment = async (orderId, owner) => {

    const result = await mongoose.connection.transaction(
        async (session) => {

            const order = await Order.findOne({
                _id: orderId,
                ...owner
            }).session(session);

            check(order, "Không tìm thấy đơn hàng");

            const user = await User.findById(
                order.userId
            ).session(session);

            check(user, "Không tìm thấy khách hàng");

            if (order.payment) {
                return {
                    cartData: user.cartData || {}
                };
            }

            const cart = {
                ...(user.cartData || {})
            };

            for (const item of order.items) {
                const quantity =
                    Number(cart[item._id] || 0);

                const remaining =
                    quantity - Number(item.quantity);

                if (remaining > 0) {
                    cart[item._id] = remaining;
                } else {
                    delete cart[item._id];
                }
            }

            await User.updateOne(
                {
                    _id: user._id
                },
                {
                    $set: {
                        cartData: cart
                    }
                },
                {
                    session
                }
            );

            order.payment = true;

            order.statusHistory.push({
                status: "Payment Confirmed",
                timestamp: new Date(),
                note: "Đã xác nhận thanh toán"
            });

            await order.save({ session });

            return {
                cartData: cart,

                order: {
                    ...order.toObject(),
                    _id: order.id
                },

                email: user.email,
                name: user.name
            };
        }
    );

    if (result.order && result.email) {
        sendOrderConfirmation(
            result.order,
            result.email,
            result.name
        ).catch(error => {
            console.error(
                "Lỗi gửi email xác nhận đơn hàng:",
                error.message
            );
        });
    }

    return result.cartData;
};

router.post("/confirm", admin, async (req, res) => {
    const { orderId } = req.body;

    check(
        validId(orderId),
        "Mã đơn hàng không hợp lệ"
    );

    await confirmPayment(orderId, {});

    return res.json({
        success: true,
        message: "Đã xác nhận thanh toán"
    });
});

router.post("/verify", auth, async (req, res) => {
    const {
        orderId,
        action
    } = req.body;

    check(
        validId(orderId),
        "Mã đơn hàng không hợp lệ"
    );

    const filter = {
        _id: orderId,
        userId: req.userId
    };

    if (action === "cancel") {
        const removed = await Order.findOneAndDelete({
            ...filter,
            payment: false,
            status: "Order Placed"
        });

        if (removed) {
            return res.json({
                success: false,
                cancelled: true,
                message: "Đã hủy đơn hàng"
            });
        }
    }

    if (action === "demo" && demo) {
        const cartData = await confirmPayment(
            orderId,
            {
                userId: req.userId
            }
        );

        return res.json({
            success: true,
            cartData
        });
    }

    const order = await Order.findOne(filter);

    check(order, "Đơn hàng không còn tồn tại");

    if (!order.payment) {
        return res.json({
            success: false,
            message: "Đang chờ xác nhận thanh toán"
        });
    }

    const user = await User.findById(req.userId);

    check(user, "Không tìm thấy tài khoản");

    return res.json({
        success: true,
        cartData: user.cartData || {}
    });
});

router.post(
    "/userorders",
    auth,
    userOrders
);

router.get(
    "/list",
    admin,
    listOrders
);

router.post(
    "/status",
    admin,
    updateStatus
);

router.get(
    "/tracking/:orderId",
    auth,
    getOrderTracking
);

router.use((error, req, res, next) => {
    console.error("Lỗi xử lý đơn hàng:", error.message);

    return res.status(error.status || 500).json({
        success: false,

        message: error.status
            ? error.message
            : "Không thể xử lý đơn hàng. Vui lòng thử lại."
    });
});

export default router;
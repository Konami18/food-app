import {
    getSalePrices
} from "../../utils/flashSalePricing.js";
import "dotenv/config";

import express from "express";
import mongoose from "mongoose";
import QRCode from "qrcode";

import auth from "../../middleware/auth.js";
import admin from "../../middleware/authAdmin.js";

import User from "../../models/user/userModel.js";
import Order from "../../models/order/orderModel.js";
import Food from "../../models/product/foodModel.js";
import Promo from "../../models/product/promoModel.js";

import { getValidPromo } from "../../utils/promoService.js";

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

const valid = (id) =>
    typeof id === "string" &&
    /^[a-f0-9]{24}$/.test(id);

function check(ok, message) {
    if (!ok) {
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

    check(valid(addressId), "Hãy chọn địa chỉ");

    const address = user.addresses.id(addressId);

    check(address, "Địa chỉ không còn tồn tại");

    check(
        Array.isArray(items) &&
        items.length &&
        items.length <= 200,
        "Giỏ hàng không hợp lệ"
    );

    const ids = items.map(i => i?._id);

    check(
        ids.every(valid) &&
        new Set(ids).size === ids.length,
        "Mã món không hợp lệ"
    );

    const foods = await getSalePrices(
        await Food.find({
            _id: { $in: ids }
        }).lean()
    );

    const lines = items.map(({ _id, quantity }) => {
        const food = foods.find(
            f => String(f._id) === _id
        );

        check(
            food &&
            Number.isSafeInteger(quantity) &&
            quantity > 0 &&
            quantity <= 999,
            "Kiểm tra lại giỏ hàng"
        );

        return {
            ...food,
            _id,
            quantity
        };
    });

    const subtotal = lines.reduce(
        (s, i) => s + i.quantity * i.price,
        0
    );

    const accountNumber =
        process.env.BANK_ACCOUNT_NUMBER;

    const accountName =
        process.env.BANK_ACCOUNT_NAME;

    check(
        demo || (accountNumber && accountName),
        "Chưa cấu hình tài khoản nhận tiền"
    );

    const order = await mongoose.connection.transaction(
        async (session) => {
            let discount = 0;

            let promoId = null;

            if (promoCode) {
                const applied = await getValidPromo(
                    promoCode,
                    subtotal,
                    req.userId,
                    session
                );

                discount = applied.discount;

                promoId = applied.promo.id;

                await Promo.updateOne(
                    { _id: promoId },
                    { $inc: { usedCount: 1 } },
                    { session }
                );
            }

            const vnd = Math.round(
                (subtotal + 10 - discount) * 1000
            );

            check(
                vnd > 0 &&
                vnd === Math.round(amount * 1000),
                "Giá đã thay đổi, vui lòng kiểm tra giỏ"
            );

            const [created] = await Order.create(
                [
                    {
                        userId: req.userId,
                        items: lines,
                        amount: vnd / 1000,
                        promoId,

                        address: {
                            ...address.toObject(),
                            email: user.email
                        },

                        payment: false,
                        date: new Date(),
                        status: "Order Placed",

                        estimatedDelivery: new Date(
                            Date.now() + 2700000
                        ),

                        statusHistory: [
                            {
                                status: "Order Placed",
                                note: "Đã nhận đơn"
                            }
                        ]
                    }
                ],
                { session }
            );

            return created;
        }
    );

    const vnd = Math.round(order.amount * 1000);

    const content = "TOMATO" + order.id.slice(-6);

    const qrCode = demo
        ? await QRCode.toDataURL(
            "DEMO|" + content + "|" + vnd
        )
        : null;

    res.json({
        success: true,
        orderId: order.id,
        content,
        amount: order.amount,
        demo,
        qrCode,
        accountNumber,
        accountName,
        bank: process.env.BANK_NAME
    });
});

async function confirm(id, owner) {
    const result = await mongoose.connection.transaction(
        async (session) => {

            const order = await Order.findOne({
                _id: id,
                ...owner
            }).session(session);

            check(order, "Không tìm thấy đơn");

            const user = await User.findById(
                order.userId
            ).session(session);

            check(user, "Không tìm thấy tài khoản");

            if (order.payment) {
                return {
                    cartData: user.cartData
                };
            }

            const cart = {
                ...user.cartData
            };

            for (const item of order.items) {
                const left =
                    Number(cart[item._id] || 0) -
                    Number(item.quantity);

                if (left > 0) {
                    cart[item._id] = left;
                } else {
                    delete cart[item._id];
                }
            }

            await User.updateOne(
                { _id: user._id },
                {
                    $set: {
                        cartData: cart
                    }
                },
                { session }
            );

            order.payment = true;

            order.statusHistory.push({
                status: "Payment Confirmed",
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

    if (result.order) {
        sendOrderConfirmation(
            result.order,
            result.email,
            result.name
        ).catch(console.error);
    }

    return result.cartData;
}

router.post("/confirm", admin, async (req, res) => {
    check(
        valid(req.body.orderId),
        "Mã đơn không hợp lệ"
    );

    await confirm(req.body.orderId, {});

    res.json({
        success: true
    });
});

router.post("/verify", auth, async (req, res) => {
    const {
        orderId,
        action
    } = req.body;

    check(
        valid(orderId),
        "Mã đơn không hợp lệ"
    );

    const filter = {
        _id: orderId,
        userId: req.userId
    };

    if (action === "cancel") {
        const removed =
            await mongoose.connection.transaction(
                async (session) => {

                    const order =
                        await Order.findOneAndDelete(
                            {
                                ...filter,
                                payment: false,
                                status: "Order Placed"
                            },
                            { session }
                        );

                    if (order?.promoId) {
                        await Promo.updateOne(
                            {
                                _id: order.promoId,
                                usedCount: { $gt: 0 }
                            },
                            {
                                $inc: {
                                    usedCount: -1
                                }
                            },
                            { session }
                        );
                    }

                    return order;
                }
            );

        if (removed) {
            return res.json({
                cancelled: true
            });
        }
    }

    if (action === "demo" && demo) {
        const cartData = await confirm(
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

    check(order, "Đơn không còn tồn tại");

    if (!order.payment) {
        return res.json({
            success: false,
            message: "Đang chờ xác nhận"
        });
    }

    const user = await User.findById(req.userId);

    res.json({
        success: true,
        cartData: user.cartData
    });
});

router.post("/userorders", auth, userOrders);

router.get("/list", admin, listOrders);

router.post("/status", admin, updateStatus);

router.get(
    "/tracking/:orderId",
    auth,
    getOrderTracking
);

router.use((err, req, res, next) => {
    console.error(err.message);

    res.status(err.status || 500).json({
        success: false,

        message: err.status
            ? err.message
            : "Lỗi xử lý đơn hàng"
    });
});

export default router;
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";

import User from "../../models/user/userModel.js";
import Promo from "../../models/product/promoModel.js";

const rewards = [
    {
        pointsRequired: 100,
        discount: 5
    },
    {
        pointsRequired: 200,
        discount: 10
    },
    {
        pointsRequired: 500,
        discount: 30
    },
    {
        pointsRequired: 1000,
        discount: 70
    }
];

const owner = (req) => req.userId || req.body.userId;

export const getPoints = async (req, res) => {
    const user = await User.findById(
        owner(req)
    ).select("loyaltyPoints");

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "Không tìm thấy tài khoản"
        });
    }

    res.json({
        success: true,
        points: user.loyaltyPoints
    });
};

export const getRewardsInfo = async (req, res) => {
    const user = await User.findById(
        owner(req)
    ).select("loyaltyPoints");

    if (!user) {
        return res.status(404).json({
            success: false,
            message: "Không tìm thấy tài khoản"
        });
    }

    const vouchers = await Promo.find({
        ownerId: user.id,
        pointsCost: { $gt: 0 }
    })
        .sort({ createdAt: -1 })
        .lean();

    res.json({
        success: true,
        currentPoints: user.loyaltyPoints,
        rewards,
        vouchers
    });
};

export const redeemPoints = async (req, res) => {
    const reward = rewards.find(
        (r) => r.pointsRequired === req.body.points
    );

    if (!reward) {
        return res.status(400).json({
            success: false,
            message: "Mốc thưởng không hợp lệ"
        });
    }

    const code =
        "TF-" + randomBytes(8).toString("hex").toUpperCase();

    const result = await mongoose.connection.transaction(
        async (session) => {

            const user = await User.findOneAndUpdate(
                {
                    _id: owner(req),
                    loyaltyPoints: {
                        $gte: reward.pointsRequired
                    }
                },
                {
                    $inc: {
                        loyaltyPoints: -reward.pointsRequired
                    }
                },
                {
                    new: true,
                    session
                }
            );

            if (!user) {
                return null;
            }

            const [voucher] = await Promo.create(
                [
                    {
                        ownerId: user.id,
                        pointsCost: reward.pointsRequired,

                        code: code,

                        discountType: "fixed",
                        discountValue: reward.discount,

                        minOrderAmount: reward.discount,

                        usageLimit: 1,

                        validFrom: new Date(),

                        validUntil: new Date(
                            Date.now() + 30 * 86400000
                        ),

                        description: "Voucher đổi điểm TomatoFood"
                    }
                ],
                { session }
            );

            return {
                voucher,
                remainingPoints: user.loyaltyPoints
            };
        }
    );

    if (!result) {
        return res.status(400).json({
            success: false,
            message: "Bạn chưa đủ điểm"
        });
    }

    res.json({
        success: true,
        promoCode: code,
        ...result
    });
};
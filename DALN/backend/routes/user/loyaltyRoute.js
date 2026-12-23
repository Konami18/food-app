import express from "express";

import {
    getPoints,
    getRewardsInfo,
    redeemPoints
} from "../../controllers/user-management/loyaltyController.js";

import auth from "../../middleware/auth.js";

const router = express.Router();

router.post("/points", auth, getPoints);

router.post("/rewards", auth, getRewardsInfo);

router.post("/redeem", auth, redeemPoints);

router.use((err, req, res, next) => {
    console.error(err.message);

    res.status(500).json({
        success: false,
        message: "Không thể xử lý điểm thưởng"
    });
});

export default router;
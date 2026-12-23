import customerAdminRouter from "./customerAdminRoute.js";
import express from "express";
import { rateLimit } from "express-rate-limit";

import authMiddleware from "../../middleware/auth.js";

import {
    loginUser,
    registerUser
} from "../../controllers/user-management/userControllers.js";

import {
    changePassword,
    forgotPassword,
    resetPassword
} from "../../controllers/user-management/passwordController.js";

import profileRouter from "./profileRoute.js";

const userRouter = express.Router();

function limit(requests, keyGenerator) {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: requests,

        ...(keyGenerator && {
            keyGenerator
        }),

        standardHeaders: "draft-7",
        legacyHeaders: false,

        message: {
            success: false,
            message: "Quá nhiều yêu cầu. Hãy thử lại sau 15 phút."
        }
    });
}

const byEmail = (req) => {
    return typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase().slice(0, 254) || "empty"
        : "invalid";
};

function handle(action) {
    return async (req, res) => {
        try {
            await action(req, res);
        } catch (error) {
            console.error(
                "Lỗi xử lý mật khẩu:",
                error.code || error.name
            );

            res.status(500).json({
                success: false,
                message: "Chưa thể cập nhật. Hãy thử lại sau."
            });
        }
    };
}

userRouter.post(
    "/register",
    registerUser
);

userRouter.post(
    "/login",
    loginUser
);

userRouter.post(
    "/change-password",
    authMiddleware,
    limit(20, req => String(req.userId)),
    handle(changePassword)
);

userRouter.post(
    "/forgot-password",
    limit(20),
    limit(4, byEmail),
    handle(forgotPassword)
);

userRouter.post(
    "/reset-password",
    limit(30),
    handle(resetPassword)
);

userRouter.use(
    "/profile",
    authMiddleware,
    profileRouter
);

userRouter.use("/customers", customerAdminRouter);

export default userRouter;
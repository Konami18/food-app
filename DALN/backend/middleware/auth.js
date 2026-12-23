import jwt from "jsonwebtoken";

import userModel from "../models/user/userModel.js";

const authMiddleware = async (req, res, next) => {

    const unauthorized = () => {

        return res.status(401).json({

            success: false,

            message:
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
        });
    };

    let decoded;

    try {

        decoded = jwt.verify(

            req.headers.token,

            process.env.JWT_SECRET,

            {
                algorithms: ["HS256"]
            }
        );

    } catch {

        return unauthorized();
    }

    const userId = decoded.id || decoded._id;

    if (

        typeof userId !== "string" ||

        !/^[a-f0-9]{24}$/i.test(userId)

    ) {

        return unauthorized();
    }

    try {

        const user = await userModel

            .findById(userId)

            .select("tokenVersion")

            .lean();

        if (

            !user ||

            (decoded.tokenVersion ?? 0) !==
            (user.tokenVersion ?? 0)

        ) {

            return unauthorized();
        }

    } catch {

        return res.status(503).json({

            success: false,

            message:
                "Không thể kiểm tra phiên đăng nhập."
        });
    }

    req.userId = userId;


    req.body = req.body || {};

    req.body.userId = userId;

    next();
};

export default authMiddleware;
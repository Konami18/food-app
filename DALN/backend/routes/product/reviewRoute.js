import express from "express";

import multer from "multer";

import { rateLimit } from "express-rate-limit";

import auth from "../../middleware/auth.js";

import admin from "../../middleware/authAdmin.js";

import Review from "../../models/product/reviewModel.js";

import {

    addReview,

    getFoodReviews,

    getAllReviews,

    deleteReview,

    markHelpful,

    addAdminReply,

    getReviewsFiltered

} from "../../controllers/products-management/reviewController.js";

const router = express.Router();


const upload = multer({

    storage: multer.memoryStorage(),

    limits: {

        files: 5,

        fileSize: 5 * 1024 * 1024,

        fields: 6,

        fieldSize: 8192
    }

}).array("images", 5);



router.post(

    "/add",

    auth,

    rateLimit({

        windowMs: 60000,

        limit: 12,

        keyGenerator: req => String(req.userId),

        message: {

            success: false,

            message: "Vui lòng thử lại sau một phút."
        }
    }),

    (req, res, next) => {

        upload(req, res, error => {

            if (error) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Tối đa 5 ảnh, mỗi ảnh không quá 5 MB."
                });
            }

            next();
        });
    },

    addReview
);


router.get(

    "/mine/:orderId",

    auth,

    async (req, res) => {

        try {

            const { orderId } = req.params;

            if (!/^[a-f\d]{24}$/i.test(orderId)) {

                return res.status(400).json({

                    success: false,

                    message: "Mã đơn hàng không hợp lệ."
                });
            }

            const data = await Review.find({

                orderId,

                userId: req.userId

            }).select(

                "foodId rating comment images adminReply"
            );

            return res.json({

                success: true,

                data
            });

        } catch (error) {

            return res.status(500).json({

                success: false,

                message: "Không thể lấy đánh giá."
            });
        }
    }
);



router.get(
    "/food/:foodId",
    getFoodReviews
);

router.get(
    "/food/:foodId/filtered",
    getReviewsFiltered
);


router.post(
    "/helpful/:reviewId",
    auth,
    markHelpful
);


router.get(
    "/all",
    admin,
    getAllReviews
);

router.post(
    "/reply/:reviewId",
    admin,
    addAdminReply
);

router.post(
    "/delete",
    admin,
    deleteReview
);

export default router;
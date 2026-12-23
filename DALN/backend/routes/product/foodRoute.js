import express from "express";
import multer from "multer";

import {
    addFood,
    listFood,
    removeFood
} from "../../controllers/products-management/foodControllers.js";

import authAdmin from "../../middleware/authAdmin.js";

const foodRouter = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
        fields: 8
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(
                new Error("Chỉ hỗ trợ ảnh JPG, PNG và WebP")
            );
        }

        cb(null, true);
    }
}).single("image");

const uploadFoodImage = (req, res, next) => {
    upload(req, res, (error) => {
        if (error) {
            if (
                error instanceof multer.MulterError &&
                error.code === "LIMIT_FILE_SIZE"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Dung lượng ảnh không được vượt quá 10MB"
                });
            }

            return res.status(400).json({
                success: false,
                message: error.message || "Không thể tải ảnh lên"
            });
        }

        next();
    });
};

foodRouter.post(
    "/add",
    authAdmin,
    uploadFoodImage,
    addFood
);

foodRouter.get("/list", listFood);

foodRouter.post(
    "/remove",
    authAdmin,
    removeFood
);

export default foodRouter;
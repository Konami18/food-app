import express from "express";
import multer from "multer";
import sharp from "sharp";
import User from "../../models/user/userModel.js";

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 5
    }
}).single("avatar");

const sendProfile = (res, user) => {
    if (!user) {
        return res.status(404).json({
            success: false,
            message: "Không tìm thấy tài khoản"
        });
    }

    const {
        name,
        email,
        phone = "",
        avatar = ""
    } = user;

    res.set("Cache-Control", "no-store");

    return res.json({
        success: true,
        data: {
            name,
            email,
            phone,
            avatar
        }
    });
};

router.get("/", async (req, res) => {
    try {
        const user = await User.findOne({
            _id: req.userId,
            role: "user"
        })
            .select("name email +phone +avatar")
            .lean();

        return sendProfile(res, user);

    } catch (error) {
        console.error("Lỗi tải thông tin cá nhân:", error.name);

        return res.status(500).json({
            success: false,
            message: "Không thể tải thông tin cá nhân"
        });
    }
});

const uploadAvatar = (req, res, next) => {
    upload(req, res, (error) => {
        if (error) {
            return res.status(400).json({
                success: false,
                message: "Chỉ được tải một ảnh tối đa 5MB"
            });
        }

        next();
    });
};

router.put("/", uploadAvatar, async (req, res) => {
    try {
        const body = req.body || {};

        const name =
            typeof body.name === "string"
                ? body.name.trim()
                : "";

        if (!name || name.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Họ tên phải có từ 1 đến 80 ký tự"
            });
        }

        if (typeof body.phone !== "string") {
            return res.status(400).json({
                success: false,
                message: "Số điện thoại không hợp lệ"
            });
        }

        const phone = body.phone.replace(/[\s.-]/g, "");

        if (phone && !/^(0|\+84)\d{9,10}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Số điện thoại không hợp lệ"
            });
        }

        const changes = {
            name,
            phone
        };

        if (req.file) {
            try {
                const image = sharp(req.file.buffer, {
                    limitInputPixels: 25000000
                });

                const metadata = await image.metadata();

                const allowedFormats = [
                    "jpeg",
                    "png",
                    "webp"
                ];

                if (
                    !allowedFormats.includes(metadata.format) ||
                    metadata.pages > 1
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP tĩnh"
                    });
                }

                const processedImage = await image
                    .rotate()
                    .resize(256, 256, {
                        fit: "cover",
                        position: "centre"
                    })
                    .webp({
                        quality: 85
                    })
                    .toBuffer();

                changes.avatar =
                    "data:image/webp;base64," +
                    processedImage.toString("base64");

            } catch (error) {
                return res.status(400).json({
                    success: false,
                    message: "Ảnh không hợp lệ hoặc vượt quá 25 megapixel"
                });
            }
        } else if (body.removeAvatar === "1") {
            changes.avatar = "";
        }

        const updatedUser = await User.findOneAndUpdate(
            {
                _id: req.userId,
                role: "user"
            },
            {
                $set: changes
            },
            {
                new: true,
                runValidators: true
            }
        )
            .select("name email +phone +avatar")
            .lean();

        return sendProfile(res, updatedUser);

    } catch (error) {
        console.error("Lỗi cập nhật hồ sơ:", error.name);

        return res.status(500).json({
            success: false,
            message: "Không thể cập nhật thông tin cá nhân"
        });
    }
});

export default router;
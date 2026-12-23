import foodModel from "../../models/product/foodModel.js";
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const uploadDirectory = path.resolve("uploads");

const addFood = async (req, res) => {
    const {
        name,
        description,
        price,
        category
    } = req.body;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof description !== "string" ||
        !description.trim() ||
        typeof category !== "string" ||
        !category.trim() ||
        price === undefined ||
        price === ""
    ) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng nhập đầy đủ thông tin món ăn"
        });
    }

    const foodPrice = Number(price);

    if (!Number.isFinite(foodPrice) || foodPrice < 0) {
        return res.status(400).json({
            success: false,
            message: "Giá món ăn không hợp lệ"
        });
    }

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Vui lòng chọn ảnh món ăn"
        });
    }

    let processedImage;

    try {
        const image = sharp(req.file.buffer, {
            limitInputPixels: 40000000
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
                message: "Định dạng ảnh không được hỗ trợ"
            });
        }

        processedImage = await image
            .rotate()
            .resize(800, 600, {
                fit: "cover",
                position: "centre"
            })
            .flatten({
                background: "#ffffff"
            })
            .webp({
                quality: 85
            })
            .toBuffer();

    } catch (error) {
        console.error("Lỗi xử lý ảnh:", error);

        return res.status(400).json({
            success: false,
            message: "Ảnh bị lỗi hoặc có kích thước quá lớn"
        });
    }

    const imageFilename = `${randomUUID()}.webp`;

    const imagePath = path.join(
        uploadDirectory,
        imageFilename
    );

    try {
        await fs.mkdir(uploadDirectory, {
            recursive: true
        });

        await fs.writeFile(
            imagePath,
            processedImage,
            { flag: "wx" }
        );

        let food;

        try {
            food = await foodModel.create({
                name: name.trim(),
                description: description.trim(),
                price: foodPrice,
                category: category.trim(),
                image: imageFilename
            });
        } catch (error) {
            await fs.unlink(imagePath).catch(console.error);
            throw error;
        }

        return res.json({
            success: true,
            message: "Thêm món ăn thành công!",
            data: food
        });

    } catch (error) {
        console.error("Lỗi thêm món ăn:", error);

        return res.status(500).json({
            success: false,
            message: "Không thể thêm món ăn"
        });
    }
};

const listFood = async (req, res) => {
    try {
        const foods = await foodModel.find({});

        return res.json({
            success: true,
            data: foods
        });

    } catch (error) {
        console.error("Lỗi lấy danh sách món ăn:", error);

        return res.status(500).json({
            success: false,
            message: "Không thể tải danh sách món ăn"
        });
    }
};

const removeFood = async (req, res) => {
    try {
        const food = await foodModel.findByIdAndDelete(
            req.body.id
        );

        if (!food) {
            return res.status(404).json({
                success: false,
                message: "Không tìm thấy món ăn"
            });
        }

        if (food.image) {
            const imagePath = path.join(
                uploadDirectory,
                path.basename(food.image)
            );

            try {
                await fs.unlink(imagePath);
            } catch (error) {
                if (error.code !== "ENOENT") {
                    console.error("Lỗi xóa ảnh:", error);
                }
            }
        }

        return res.json({
            success: true,
            message: "Xóa món ăn thành công!"
        });

    } catch (error) {
        console.error("Lỗi xóa món ăn:", error);

        return res.status(500).json({
            success: false,
            message: "Không thể xóa món ăn"
        });
    }
};

export {
    addFood,
    listFood,
    removeFood
};
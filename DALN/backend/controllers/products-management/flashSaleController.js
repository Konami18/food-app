import flashSaleModel from "../../models/product/flashSaleModel.js";
import foodModel from "../../models/product/foodModel.js";

import {
    activeFlashSales,
    flashPrice
} from "../../utils/flashSalePricing.js";

function parseDate(value) {
    if (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(value)
    ) {
        return new Date(value + "+07:00");
    }

    return new Date(value);
}

const getActiveFlashSales = async (req, res) => {
    try {
        const flashSales = (
            await activeFlashSales()

                .populate({
                    path: "foodItems",
                    model: foodModel,
                    select: "name price image category"
                })

                .lean()
        ).filter(sale =>
            sale.foodItems.length > 0
        );

        res.set("Cache-Control", "no-store");

        res.json({
            success: true,
            data: flashSales
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không tải được Flash Sale"
        });
    }
};

const getAllFlashSales = async (req, res) => {
    try {
        const flashSales =
            await flashSaleModel.find()

                .populate({
                    path: "foodItems",
                    model: foodModel,
                    select: "name price image"
                })

                .sort({
                    createdAt: -1
                });

        res.json({
            success: true,
            data: flashSales
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không tải được danh sách Flash Sale"
        });
    }
};

const createFlashSale = async (req, res) => {
    try {
        const {
            title,
            description,
            discountPercent,
            startTime,
            endTime,
            foodItems,
            bannerImage,
            priority
        } = req.body;

        const start = parseDate(startTime);
        const end = parseDate(endTime);

        if (
            !startTime ||
            !endTime ||
            !Number.isFinite(+start) ||
            !Number.isFinite(+end) ||
            end <= start
        ) {
            return res.json({
                success: false,
                message:
                    "Thời gian kết thúc phải sau thời gian bắt đầu"
            });
        }

        if (
            !Array.isArray(foodItems) ||
            !foodItems.length ||
            await foodModel.countDocuments({
                _id: {
                    $in: [...new Set(foodItems)]
                }
            }) !== new Set(foodItems).size
        ) {
            return res.json({
                success: false,
                message: "Vui lòng chọn món ăn còn tồn tại"
            });
        }

        const newFlashSale = new flashSaleModel({
            title,
            description,

            discountPercent,

            startTime: start,
            endTime: end,

            foodItems,

            bannerImage,

            priority: priority || 0,

            isActive: true
        });

        await newFlashSale.save();

        res.json({
            success: true,

            message:
                "Tạo chương trình Flash Sale thành công",

            data: newFlashSale
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể tạo Flash Sale"
        });
    }
};

const updateFlashSale = async (req, res) => {
    try {
        const { id } = req.params;

        const updateData = {
            ...req.body
        };

        const existing =
            await flashSaleModel.findById(id);

        if (!existing) {
            return res.json({
                success: false,
                message: "Không tìm thấy Flash Sale"
            });
        }

        if (updateData.startTime || updateData.endTime) {

            const start = updateData.startTime
                ? parseDate(updateData.startTime)
                : existing.startTime;

            const end = updateData.endTime
                ? parseDate(updateData.endTime)
                : existing.endTime;

            if (
                !Number.isFinite(+start) ||
                !Number.isFinite(+end) ||
                end <= start
            ) {
                return res.json({
                    success: false,
                    message: "Thời gian không hợp lệ"
                });
            }

            updateData.startTime = start;
            updateData.endTime = end;
        }

        const flashSale =
            await flashSaleModel.findByIdAndUpdate(
                id,
                updateData,
                {
                    new: true,
                    runValidators: true
                }
            ).populate({
                path: "foodItems",
                model: foodModel
            });

        res.json({
            success: true,
            message: "Cập nhật Flash Sale thành công",
            data: flashSale
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể cập nhật Flash Sale"
        });
    }
};

const deleteFlashSale = async (req, res) => {
    try {
        const flashSale =
            await flashSaleModel.findByIdAndDelete(
                req.params.id
            );

        if (!flashSale) {
            return res.json({
                success: false,
                message: "Không tìm thấy Flash Sale"
            });
        }

        res.json({
            success: true,
            message: "Xóa Flash Sale thành công"
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể xóa Flash Sale"
        });
    }
};

const toggleFlashSaleStatus = async (req, res) => {
    try {
        const flashSale =
            await flashSaleModel.findById(req.params.id);

        if (!flashSale) {
            return res.json({
                success: false,
                message: "Không tìm thấy Flash Sale"
            });
        }

        flashSale.isActive = !flashSale.isActive;

        await flashSale.save();

        res.json({
            success: true,

            message: flashSale.isActive
                ? "Đã kích hoạt Flash Sale"
                : "Đã tạm dừng Flash Sale",

            data: flashSale
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể thay đổi trạng thái"
        });
    }
};

const getFlashSalePrice = async (req, res) => {
    try {
        const { foodId } = req.params;

        const flashSale =
            await activeFlashSales().findOne({
                foodItems: foodId
            });

        if (!flashSale) {
            return res.json({
                success: true,
                hasFlashSale: false
            });
        }

        const food = await foodModel.findById(foodId);

        if (!food) {
            return res.json({
                success: false,
                message: "Không tìm thấy món ăn"
            });
        }

        const discountedPrice = flashPrice(
            food.price,
            flashSale.discountPercent
        );

        res.json({
            success: true,

            hasFlashSale: true,

            originalPrice: food.price,

            discountedPrice,

            discountPercent: flashSale.discountPercent,

            flashSaleTitle: flashSale.title,

            endTime: flashSale.endTime
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể lấy giá Flash Sale"
        });
    }
};

export {
    getActiveFlashSales,
    getAllFlashSales,
    createFlashSale,
    updateFlashSale,
    deleteFlashSale,
    toggleFlashSaleStatus,
    getFlashSalePrice
};
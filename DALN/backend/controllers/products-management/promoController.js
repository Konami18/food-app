import promoModel from "../../models/product/promoModel.js";
import { getValidPromo } from "../../utils/promoService.js";

const addPromo = async (req, res) => {
    try {
        const {
            code,
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscount,
            usageLimit,
            validFrom,
            validUntil,
            description
        } = req.body;

        const existingPromo = await promoModel.findOne({
            code: code.trim().toUpperCase()
        });

        if (existingPromo) {
            return res.json({
                success: false,
                message: "Mã khuyến mãi đã tồn tại"
            });
        }

        const newPromo = new promoModel({
            code: code.trim().toUpperCase(),
            discountType,
            discountValue,
            minOrderAmount: minOrderAmount || 0,
            maxDiscount: maxDiscount || null,
            usageLimit: usageLimit || null,
            validFrom: new Date(validFrom),
            validUntil: new Date(validUntil),
            description: description || ""
        });

        await newPromo.save();

        res.json({
            success: true,
            message: "Tạo mã khuyến mãi thành công",
            data: newPromo
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể tạo mã khuyến mãi"
        });
    }
};

const validatePromo = async (req, res) => {
    try {
        const {
            promo,
            discount
        } = await getValidPromo(
            req.body.code,
            Number(req.body.orderAmount),
            req.userId || req.body.userId
        );

        res.json({
            success: true,
            message: "Áp dụng mã thành công",
            discount,
            promoData: {
                code: promo.code,
                discountType: promo.discountType,
                discountValue: promo.discountValue,
                description: promo.description
            }
        });

    } catch (error) {
        res.json({
            success: false,
            message: error.status
                ? error.message
                : "Không kiểm tra được mã"
        });
    }
};

const applyPromo = (req, res) => {
    res.status(400).json({
        success: false,
        message: "Mã được sử dụng tự động khi đặt hàng"
    });
};

const getAllPromos = async (req, res) => {
    try {
        const promos = await promoModel.find({})
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: promos
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không tải được mã khuyến mãi"
        });
    }
};

const updatePromo = async (req, res) => {
    try {
        const { id, ...updateData } = req.body;

        if (updateData.code) {
            updateData.code =
                updateData.code.trim().toUpperCase();
        }

        const updatedPromo =
            await promoModel.findByIdAndUpdate(
                id,
                updateData,
                { new: true }
            );

        if (!updatedPromo) {
            return res.json({
                success: false,
                message: "Không tìm thấy mã khuyến mãi"
            });
        }

        res.json({
            success: true,
            message: "Cập nhật thành công",
            data: updatedPromo
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể cập nhật mã"
        });
    }
};

const deletePromo = async (req, res) => {
    try {
        const { id } = req.body;

        await promoModel.findByIdAndDelete(id);

        res.json({
            success: true,
            message: "Xóa mã khuyến mãi thành công"
        });

    } catch (error) {
        console.error(error);

        res.json({
            success: false,
            message: "Không thể xóa mã khuyến mãi"
        });
    }
};

export {
    addPromo,
    validatePromo,
    applyPromo,
    getAllPromos,
    updatePromo,
    deletePromo
};
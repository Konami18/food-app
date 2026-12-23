import Promo from "../models/product/promoModel.js";

export async function getValidPromo(
    code,
    subtotal,
    userId,
    session = null
) {
    const fail = (message) => {
        throw Object.assign(
            new Error(message),
            { status: 400 }
        );
    };

    if (
        typeof code !== "string" ||
        !Number.isFinite(subtotal) ||
        subtotal <= 0
    ) {
        fail("Mã hoặc giỏ hàng không hợp lệ");
    }

    const promo = await Promo.findOne({
        code: code.trim().toUpperCase()
    }).session(session);

    const now = new Date();

    if (
        !promo ||
        (
            promo.ownerId &&
            promo.ownerId !== String(userId)
        )
    ) {
        fail("Mã giảm giá không hợp lệ");
    }

    if (
        !promo.isActive ||
        now < promo.validFrom ||
        now > promo.validUntil
    ) {
        fail("Mã chưa có hiệu lực hoặc đã hết hạn");
    }

    if (
        promo.usageLimit != null &&
        promo.usedCount >= promo.usageLimit
    ) {
        fail("Mã đã hết lượt sử dụng");
    }

    if (subtotal < promo.minOrderAmount) {
        fail(
            "Đơn tối thiểu " +
            (promo.minOrderAmount * 1000)
                .toLocaleString("vi-VN") +
            " ₫"
        );
    }

    let discount =
        promo.discountType === "fixed"
            ? promo.discountValue
            : subtotal * promo.discountValue / 100;

    if (
        promo.discountType === "percentage" &&
        promo.maxDiscount != null
    ) {
        discount = Math.min(
            discount,
            promo.maxDiscount
        );
    }

    discount =
        Math.round(
            Math.max(
                0,
                Math.min(subtotal, discount)
            ) * 1000
        ) / 1000;

    return {
        promo,
        discount
    };
}
import FlashSale from "../models/product/flashSaleModel.js";

export const activeFlashSales = (now = new Date()) =>
    FlashSale.find({
        isActive: true,

        startTime: {
            $lte: now
        },

        endTime: {
            $gt: now
        }

    }).sort({
        priority: -1,
        startTime: -1,
        _id: -1
    });

export function flashPrice(price, percent) {
    return Math.round(
        Number(price) *
        (100 - Number(percent)) *
        10
    ) / 1000;
}

export async function getSalePrices(foods) {
    const sales = await activeFlashSales()
        .where("foodItems")
        .in(foods.map(f => f._id))
        .lean();

    return foods.map(food => {

        const sale = sales.find(s =>
            s.foodItems.some(id =>
                String(id) === String(food._id)
            )
        );

        if (!sale) {
            return food;
        }

        return {
            ...food,

            originalPrice: food.price,

            price: flashPrice(
                food.price,
                sale.discountPercent
            )
        };
    });
}
import orderModel from '../../models/order/orderModel.js';
import foodModel from '../../models/product/foodModel.js';

// Lấy gợi ý cá nhân hóa dựa trên lịch sử đặt hàng
const getPersonalizedRecommendations = async (req, res) => {
    try {
        const userId = req.body.userId;

        // Lấy lịch sử đơn hàng của người dùng
        const userOrders = await orderModel.find({ userId, payment: true });

        if (userOrders.length === 0) {
            // Người dùng mới - trả về các món đang thịnh hành
            return getTrendingItems(req, res);
        }

        // Trích xuất tất cả các món người dùng đã đặt
        const orderedFoodIds = new Set();
        const categoryPreferences = {};

        userOrders.forEach(order => {
            order.items.forEach(item => {
                orderedFoodIds.add(item._id || item.id);
                const category = item.category;
                if (category) {
                    categoryPreferences[category] = (categoryPreferences[category] || 0) + 1;
                }
            });
        });

        // Tìm danh mục yêu thích nhất
        const favoriteCategory = Object.keys(categoryPreferences).sort(
            (a, b) => categoryPreferences[b] - categoryPreferences[a]
        )[0];

        // Lấy gợi ý từ danh mục yêu thích (loại trừ các món đã đặt)
        const recommendations = await foodModel.find({
            category: favoriteCategory,
            _id: { $nin: Array.from(orderedFoodIds) }
        }).limit(8);

        // Nếu không đủ số lượng, bổ sung thêm các món phổ biến từ danh mục khác
        if (recommendations.length < 8) {
            const additionalItems = await foodModel.find({
                _id: { $nin: Array.from(orderedFoodIds) }
            })
                .sort({ totalReviews: -1 })
                .limit(8 - recommendations.length);

            recommendations.push(...additionalItems);
        }

        res.json({
            success: true,
            data: recommendations,
            reason: `Dựa trên sở thích của bạn về món ${favoriteCategory}`
        });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách gợi ý" });
    }
};

// Lấy các món đang thịnh hành / phổ biến
const getTrendingItems = async (req, res) => {
    try {
        // Tìm các món xuất hiện nhiều nhất trong các đơn hàng gần đây
        const recentOrders = await orderModel.find({ payment: true })
            .sort({ date: -1 })
            .limit(100);

        const itemCounts = {};

        recentOrders.forEach(order => {
            order.items.forEach(item => {
                const itemId = item._id || item.id;
                if (itemId) {
                    itemCounts[itemId] = (itemCounts[itemId] || 0) + item.quantity;
                }
            });
        });

        // Sắp xếp theo số lượng và lấy các món hàng đầu
        const trendingIds = Object.entries(itemCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(entry => entry[0]);

        const trendingItems = await foodModel.find({
            _id: { $in: trendingIds }
        });

        res.json({
            success: true,
            data: trendingItems,
            reason: "Đang thịnh hành"
        });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách món thịnh hành" });
    }
};

// Lấy các món tương tự dựa trên danh mục và khoảng giá
const getSimilarItems = async (req, res) => {
    try {
        const { foodId } = req.params;

        const food = await foodModel.findById(foodId);
        if (!food) {
            return res.json({ success: false, message: "Không tìm thấy món ăn" });
        }

        // Tìm các món tương tự cùng danh mục, khoảng giá tương đương
        const priceRange = food.price * 0.3; // Khoảng giá +/- 30%

        const similarItems = await foodModel.find({
            _id: { $ne: foodId },
            category: food.category,
            price: {
                $gte: food.price - priceRange,
                $lte: food.price + priceRange
            }
        }).limit(6);

        res.json({
            success: true,
            data: similarItems,
            reason: `Các món ăn tương tự ${food.name}`
        });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách món tương tự" });
    }
};

// Lấy các món thường được mua cùng nhau
const getFrequentlyBoughtTogether = async (req, res) => {
    try {
        const { foodId } = req.params;

        // Tìm các đơn hàng có chứa món ăn này
        const orders = await orderModel.find({
            payment: true,
            'items._id': foodId
        }).limit(50);

        const itemCounts = {};

        orders.forEach(order => {
            order.items.forEach(item => {
                const itemId = (item._id || item.id)?.toString();
                if (itemId && itemId !== foodId) {
                    itemCounts[itemId] = (itemCounts[itemId] || 0) + 1;
                }
            });
        });

        // Lấy 4 món thường được mua cùng nhau nhất
        const frequentIds = Object.entries(itemCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(entry => entry[0]);

        const frequentItems = await foodModel.find({
            _id: { $in: frequentIds }
        });

        res.json({
            success: true,
            data: frequentItems,
            reason: "Thường được mua cùng nhau"
        });

    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Lỗi khi lấy danh sách món thường mua cùng" });
    }
};

export {
    getPersonalizedRecommendations,
    getTrendingItems,
    getSimilarItems,
    getFrequentlyBoughtTogether
};

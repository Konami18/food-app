import Order from "../../models/order/orderModel.js";

import sharp from "sharp";

import { randomUUID } from "node:crypto";

import {
    mkdir,
    writeFile,
    unlink
} from "node:fs/promises";
import reviewModel from "../../models/product/reviewModel.js";
import foodModel from "../../models/product/foodModel.js";
import userModel from "../../models/user/userModel.js";

const updateFoodRating = async (foodId) => {
    try {
        const reviews = await reviewModel.find({ foodId });

        const totalReviews = reviews.length;

        const averageRating = totalReviews > 0
            ? reviews.reduce(
                (sum, review) => sum + Number(review.rating),
                0
            ) / totalReviews
            : 0;

        await foodModel.findByIdAndUpdate(foodId, {
            averageRating: averageRating.toFixed(1),
            totalReviews
        });

    } catch (error) {
        console.log("Error updating food rating:", error);
    }
};



const addReview = async (req, res) => {

    const {

        orderId,

        foodId,

        rating,

        comment

    } = req.body || {};

    const userId = req.userId;

    const fail = (status, message) => {

        return res.status(status).json({
            success: false,
            message
        });
    };

    const valid = id =>

        typeof id === "string" &&

        /^[a-f\d]{24}$/i.test(id);

   
    if (

        !valid(orderId) ||

        !valid(foodId) ||

        typeof rating !== "string" ||

        !/^[1-5]$/.test(rating) ||

        typeof comment !== "string" ||

        !comment.trim() ||

        comment.length > 1000

    ) {

        return fail(
            400,
            "Vui lòng chọn số sao và nhập nội dung đánh giá hợp lệ."
        );
    }

    const images = [];

    const dir = "uploads/reviews";

    try {

      
        const order = await Order.findOne({

            _id: orderId,

            userId,

            payment: true,

            status: "Delivered"

        }).select("items").lean();

        

        const item = order?.items.find(

            i =>

                String(i?._id) === foodId &&

                Number(i.quantity) > 0
        );

        if (!item) {

            return fail(
                403,
                "Bạn chỉ được đánh giá món ăn trong đơn đã giao của mình."
            );
        }


        const user = await userModel.findOne({

            _id: userId,

            role: "user"

        }).select("name");

        if (!user) {

            return fail(
                403,
                "Chỉ khách hàng mới được đánh giá."
            );
        }

    

        const exists = await reviewModel.exists({

            orderId,

            foodId
        });

        if (exists) {

            return fail(
                409,
                "Bạn đã đánh giá món này trong đơn hàng."
            );
        }

        

        const buffers = [];

        for (const file of req.files || []) {

            try {

                const image = sharp(

                    file.buffer,

                    {
                        limitInputPixels: 25000000
                    }
                );

                const meta = await image.metadata();

                if (

                    !["jpeg", "png", "webp"]
                        .includes(meta.format)

                ) {

                    throw new Error("Invalid image");
                }

                const buffer = await image

                    .rotate()

                    .resize({

                        width: 1600,

                        height: 1600,

                        fit: "inside",

                        withoutEnlargement: true
                    })

                    .webp({
                        quality: 83
                    })

                    .toBuffer();

                buffers.push(buffer);

            } catch {

                return fail(
                    400,
                    "Ảnh không hợp lệ. Hãy sử dụng JPG, PNG hoặc WebP tối đa 25 megapixel."
                );
            }
        }

  

        await mkdir(dir, {
            recursive: true
        });

        

        for (const buffer of buffers) {

            const name = randomUUID() + ".webp";

            await writeFile(

                dir + "/" + name,

                buffer,

                {
                    flag: "wx"
                }
            );

            images.push(name);
        }

       

        const newReview = await reviewModel.create({

            orderId,

            foodId,

            userId,

            userName: user.name,

            foodName: item.name,

            rating: Number(rating),

            comment: comment.trim(),

            verified: true,

            images
        });

       

        await updateFoodRating(foodId);

        return res.status(201).json({

            success: true,

            message: "Đánh giá món ăn thành công!",

            data: newReview
        });

    } catch (error) {

        

        await Promise.allSettled(

            images.map(name =>
                unlink(dir + "/" + name)
            )
        );

        if (error.code === 11000) {

            return fail(
                409,
                "Món ăn này đã được đánh giá."
            );
        }

        console.error(
            "Lỗi đánh giá:",
            error.message
        );

        return fail(
            500,
            "Không thể lưu đánh giá."
        );
    }
};

// Lấy đánh giá của một món ăn
const getFoodReviews = async (req, res) => {
    try {
        const { foodId } = req.params;

        const reviews = await reviewModel.find({ foodId })
            .sort({ createdAt: -1 });

        const totalReviews = reviews.length;

        const averageRating = totalReviews > 0
            ? reviews.reduce(
                (sum, review) => sum + Number(review.rating),
                0
            ) / totalReviews
            : 0;

        return res.json({
            success: true,
            data: reviews,
            averageRating: averageRating.toFixed(1),
            totalReviews
        });

    } catch (error) {
        console.log("Lỗi lấy đánh giá:", error);

        return res.status(500).json({
            success: false,
            message: "Error fetching reviews"
        });
    }
};

// Lấy tất cả đánh giá cho Admin
const getAllReviews = async (req, res) => {
    try {
        const reviews = await reviewModel.find({})
            .populate("foodId", "name")
            .sort({ createdAt: -1 });

        return res.json({
            success: true,
            data: reviews
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Error fetching reviews"
        });
    }
};

// Xóa đánh giá
const deleteReview = async (req, res) => {
    try {
        const { reviewId } = req.body;

        const review = await reviewModel.findByIdAndDelete(reviewId);

        if (!review) {
            return res.json({
                success: false,
                message: "Review not found"
            });
        }

        await updateFoodRating(review.foodId);

        return res.json({
            success: true,
            message: "Review deleted successfully"
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Error deleting review"
        });
    }
};

// Đánh dấu đánh giá hữu ích
const markHelpful = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const userId = req.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Not authorized"
            });
        }

        const review = await reviewModel.findById(reviewId);

        if (!review) {
            return res.json({
                success: false,
                message: "Review not found"
            });
        }

        const alreadyVoted = review.votedBy.some(
            id => id.toString() === userId.toString()
        );

        if (alreadyVoted) {
            review.votedBy = review.votedBy.filter(
                id => id.toString() !== userId.toString()
            );

            review.helpfulVotes = Math.max(
                0,
                review.helpfulVotes - 1
            );

        } else {
            review.votedBy.push(userId);
            review.helpfulVotes += 1;
        }

        await review.save();

        return res.json({
            success: true,
            message: alreadyVoted
                ? "Vote removed"
                : "Marked as helpful",
            helpfulVotes: review.helpfulVotes,
            voted: !alreadyVoted
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Error marking helpful"
        });
    }
};

// Admin phản hồi đánh giá
const addAdminReply = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { message, adminName } = req.body;

        if (!message?.trim()) {
            return res.json({
                success: false,
                message: "Vui lòng nhập nội dung phản hồi"
            });
        }

        const review = await reviewModel.findByIdAndUpdate(
            reviewId,
            {
                adminReply: {
                    message: message.trim(),
                    repliedAt: new Date(),
                    repliedBy: adminName || "Admin"
                }
            },
            { new: true }
        );

        if (!review) {
            return res.json({
                success: false,
                message: "Review not found"
            });
        }

        return res.json({
            success: true,
            message: "Reply added successfully",
            data: review
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Error adding reply"
        });
    }
};

// Lấy đánh giá có lọc và sắp xếp
const getReviewsFiltered = async (req, res) => {
    try {
        const { foodId } = req.params;
        const { sortBy, rating } = req.query;

        const query = { foodId };

        if (rating && rating !== "all") {
            const ratingNumber = Number(rating);

            if (ratingNumber >= 1 && ratingNumber <= 5) {
                query.rating = ratingNumber;
            }
        }

        const sortOptions = {
            newest: { createdAt: -1 },
            helpful: { helpfulVotes: -1, createdAt: -1 },
            "rating-high": { rating: -1, createdAt: -1 },
            "rating-low": { rating: 1, createdAt: -1 }
        };

        const reviews = await reviewModel.find(query)
            .sort(sortOptions[sortBy] || sortOptions.newest);

        // Tính điểm trung bình trên toàn bộ đánh giá
        const allReviews = await reviewModel.find({ foodId });

        const totalReviews = allReviews.length;

        const averageRating = totalReviews > 0
            ? allReviews.reduce(
                (sum, review) => sum + Number(review.rating),
                0
            ) / totalReviews
            : 0;

        return res.json({
            success: true,
            data: reviews,
            averageRating: averageRating.toFixed(1),
            totalReviews
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Error fetching reviews"
        });
    }
};

export {
    addReview,
    getFoodReviews,
    getAllReviews,
    deleteReview,
    updateFoodRating,
    markHelpful,
    addAdminReply,
    getReviewsFiltered
};

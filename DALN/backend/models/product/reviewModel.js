import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema({

    // Mã đơn hàng

    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "order",
        select: false
    },

    // Mã món ăn

    foodId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "foods",
        required: true
    },

    // Tên món ăn tại thời điểm mua

    foodName: {
        type: String
    },

    // Người đánh giá

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
        required: true
    },

    userName: {
        type: String,
        required: true
    },

    // Số sao

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },

    // Nội dung đánh giá

    comment: {
        type: String,
        required: true,
        maxlength: 1000
    },

    // Hình ảnh

    images: [
        {
            type: String
        }
    ],

    // Lượt đánh giá hữu ích

    helpfulVotes: {
        type: Number,
        default: 0
    },

    votedBy: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user"
        }
    ],

    // Phản hồi của Admin

    adminReply: {

        message: {
            type: String
        },

        repliedAt: {
            type: Date
        },

        repliedBy: {
            type: String
        }
    },

    // Xác minh đã mua hàng

    verified: {
        type: Boolean,
        default: false
    },

    createdAt: {
        type: Date,
        default: Date.now
    },

    updatedAt: {
        type: Date,
        default: Date.now
    }

});

// Mỗi món chỉ được đánh giá một lần trong một đơn hàng

reviewSchema.index(

    {
        orderId: 1,
        foodId: 1
    },

    {
        unique: true,

        partialFilterExpression: {
            orderId: {
                $type: "objectId"
            }
        }
    }
);

const reviewModel =
    mongoose.models.review ||
    mongoose.model("review", reviewSchema);

export default reviewModel;
import mongoose from "mongoose";

const promoSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true
    },

    ownerId: {
        type: String,
        default: null,
        index: true
    },

    pointsCost: {
        type: Number,
        default: 0
    },

    discountType: {
        type: String,
        enum: ["percentage", "fixed"],
        required: true
    },

    discountValue: {
        type: Number,
        required: true
    },

    minOrderAmount: {
        type: Number,
        default: 0
    },

    maxDiscount: {
        type: Number
    },

    usageLimit: {
        type: Number,
        default: null
    },

    usedCount: {
        type: Number,
        default: 0
    },

    validFrom: {
        type: Date,
        required: true
    },

    validUntil: {
        type: Date,
        required: true
    },

    isActive: {
        type: Boolean,
        default: true
    },

    description: {
        type: String
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});

const promoModel =
    mongoose.models.promo ||
    mongoose.model("promo", promoSchema);

export default promoModel;
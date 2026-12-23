import mongoose from "mongoose";

const flashSaleSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },

    description: {
        type: String
    },

    discountPercent: {
        type: Number,
        required: true,
        min: 1,
        max: 100
    },

    startTime: {
        type: Date,
        required: true
    },

    endTime: {
        type: Date,
        required: true
    },

    foodItems: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "foods"
        }
    ],

    isActive: {
        type: Boolean,
        default: true
    },

    bannerImage: {
        type: String
    },

    priority: {
        type: Number,
        default: 0
    }

}, {
    timestamps: true
});

flashSaleSchema.index({
    startTime: 1,
    endTime: 1,
    isActive: 1
});

flashSaleSchema.virtual("isLive").get(function () {
    const now = new Date();

    return (
        this.isActive &&
        now >= this.startTime &&
        now < this.endTime
    );
});

const flashSaleModel =
    mongoose.models.flashSale ||
    mongoose.model("flashSale", flashSaleSchema);

export default flashSaleModel;
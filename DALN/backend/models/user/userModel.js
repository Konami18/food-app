import mongoose from "mongoose";

const addressSchema = new mongoose.Schema({
    label: {
        type: String,
        required: true,
        trim: true
    },

    firstName: {
        type: String,
        required: true,
        trim: true
    },

    lastName: {
        type: String,
        required: true,
        trim: true
    },

    street: {
        type: String,
        required: true,
        trim: true
    },

    city: {
        type: String,
        required: true,
        trim: true
    },

    state: {
        type: String,
        default: ""
    },

    zipcode: {
        type: String,
        default: ""
    },

    country: {
        type: String,
        required: true,
        trim: true
    },

    phone: {
        type: String,
        required: true,
        trim: true
    },

    isDefault: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        default: "",
        trim: true,
        select: false
    },

    avatar: {
        type: String,
        default: "",
        select: false
    },

    tokenVersion: {
        type: Number,
        default: 0
    },

    passwordReset: {
        type: new mongoose.Schema({
            hash: String,
            purpose: String,
            sentAt: Date,
            expiresAt: Date,
            attempts: Number
        }, {
            _id: false
        }),

        select: false
    },

    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },

    cartData: {
        type: Object,
        default: {}
    },

    addresses: {
        type: [addressSchema],
        default: []
    },

    loyaltyPoints: {
        type: Number,
        default: 0
    }

}, {
    minimize: false,
    timestamps: true
});

const userModel =
    mongoose.models.user ||
    mongoose.model("user", userSchema);

export default userModel;
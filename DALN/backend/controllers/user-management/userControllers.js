import userModel from "../../models/user/userModel.js";

import jwt from "jsonwebtoken";

import bcrypt from "bcrypt";

import validator from "validator";

// ==========================================
// TẠO TOKEN ĐĂNG NHẬP
// ==========================================

const createToken = (id, tokenVersion = 0) => {

    return jwt.sign(

        {
            id,
            tokenVersion
        },

        process.env.JWT_SECRET
    );
};

// ==========================================
// ĐĂNG NHẬP
// ==========================================

const loginUser = async (req, res) => {

    try {

        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {

            return res.json({
                success: false,
                message: "Vui lòng nhập email và mật khẩu."
            });
        }

        const user = await userModel.findOne({
            email: email.trim()
        });

        if (!user) {

            return res.json({
                success: false,
                message: "Email hoặc mật khẩu không đúng."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {

            return res.json({
                success: false,
                message: "Email hoặc mật khẩu không đúng."
            });
        }

        const token = createToken(
            user._id,
            user.tokenVersion
        );

        return res.json({

            success: true,

            token,

            role: user.role

        });

    } catch (error) {

        console.error("Lỗi đăng nhập:", error.name);

        return res.json({
            success: false,
            message: "Có lỗi xảy ra khi đăng nhập."
        });
    }
};

// ==========================================
// ĐĂNG KÝ
// ==========================================

const registerUser = async (req, res) => {

    try {

        const { name, email, password } = req.body || {};

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {

            return res.json({
                success: false,
                message: "Vui lòng nhập đầy đủ thông tin."
            });
        }

        const cleanEmail = email.trim();

        if (!validator.isEmail(cleanEmail)) {

            return res.json({
                success: false,
                message: "Email không hợp lệ."
            });
        }

        const exists = await userModel.findOne({
            email: cleanEmail
        });

        if (exists) {

            return res.json({
                success: false,
                message: "Email này đã được sử dụng."
            });
        }

        if (
            [...password].length < 8 ||
            !password.trim() ||
            Buffer.byteLength(password, "utf8") > 72
        ) {

            return res.json({
                success: false,
                message:
                    "Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte."
            });
        }

        const hashedPassword = await bcrypt.hash(
            password,
            10
        );

        const newUser = new userModel({

            name: name.trim(),

            email: cleanEmail,

            password: hashedPassword,

            role: "user"

        });

        const user = await newUser.save();

        const token = createToken(
            user._id,
            user.tokenVersion
        );

        return res.json({

            success: true,

            token,

            role: user.role

        });

    } catch (error) {

        console.error("Lỗi đăng ký:", error.name);

        return res.json({
            success: false,
            message: "Có lỗi xảy ra khi đăng ký."
        });
    }
};

export {
    loginUser,
    registerUser
};
import {
    createHmac,
    randomInt,
    timingSafeEqual
} from "node:crypto";

import bcrypt from "bcrypt";

import nodemailer from "nodemailer";

import validator from "validator";

import User from "../../models/user/userModel.js";

const invalid =
    "OTP sai, đã hết hạn hoặc đã hết 5 lượt thử.";

// ==========================================
// TRẢ VỀ THÔNG BÁO LỖI
// ==========================================

const fail = (res, message, status = 400) => {

    return res.status(status).json({

        success: false,

        message

    });
};

// ==========================================
// KIỂM TRA CẤU HÌNH EMAIL
// ==========================================

function configured() {

    const {
        EMAIL_USER,
        EMAIL_PASSWORD,
        OTP_SECRET
    } = process.env;

    return (
        EMAIL_USER &&
        EMAIL_PASSWORD &&
        /^[a-f0-9]{64}$/i.test(OTP_SECRET || "")
    );
}

// ==========================================
// GỬI EMAIL
// ==========================================

function mail(to, subject, text) {

    const user = process.env.EMAIL_USER;

    const transport = nodemailer.createTransport({

        service: "gmail",

        auth: {
            user,
            pass: process.env.EMAIL_PASSWORD
        },

        connectionTimeout: 10000,

        greetingTimeout: 10000,

        socketTimeout: 15000
    });

    return transport.sendMail({

        from: user,

        to,

        subject,

        text
    });
}

// ==========================================
// BẢO VỆ MÃ OTP
// ==========================================

function digest(email, purpose, otp) {

    return createHmac(
        "sha256",
        process.env.OTP_SECRET
    )
        .update(JSON.stringify([
            email,
            purpose,
            otp
        ]))
        .digest();
}

// ==========================================
// TẠO VÀ GỬI OTP
// ==========================================

async function issue(filter, purpose) {

    // Tạo OTP gồm 6 chữ số

    const otp = String(
        randomInt(1000000)
    ).padStart(6, "0");

    const hash = digest(
        filter.email,
        purpose,
        otp
    ).toString("hex");

    const sentAt = new Date();

    // Chỉ được gửi lại sau 60 giây

    const user = await User.findOneAndUpdate(

        {
            ...filter,

            role: "user",

            $or: [

                {
                    "passwordReset.sentAt": {
                        $exists: false
                    }
                },

                {
                    "passwordReset.sentAt": {
                        $lte: new Date(
                            Date.now() - 60000
                        )
                    }
                }
            ]
        },

        {
            $set: {

                passwordReset: {

                    hash,

                    purpose,

                    sentAt,

                    attempts: 0,

                    // OTP có hiệu lực 10 phút

                    expiresAt: new Date(
                        Date.now() + 600000
                    )
                }
            }
        }

    ).select("email");

    if (!user) {

        return false;
    }

    const name = purpose === "change"

        ? "đổi mật khẩu"

        : "đặt lại mật khẩu";

    try {

        await mail(

            user.email,

            "Tomato Food - Mã " + name,

            `Xin chào,

Mã xác nhận ${name} của bạn là:

${otp}

Mã có hiệu lực trong 10 phút.

Vui lòng không chia sẻ mã OTP này với bất kỳ ai.

Nếu bạn không thực hiện yêu cầu này,
hãy bỏ qua email.

Trân trọng,
Tomato Food`
        );

        return true;

    } catch (error) {

        // Xóa mã nếu gửi email thất bại

        await User.updateOne(

            {
                _id: user._id,

                "passwordReset.hash": hash,

                "passwordReset.sentAt": sentAt
            },

            {
                $unset: {
                    passwordReset: 1
                }
            }
        );

        throw error;
    }
}

// ==========================================
// KIỂM TRA OTP VÀ ĐỔI MẬT KHẨU
// ==========================================

async function finish(req, res, filter, purpose) {

    const {

        otp,

        newPassword: pw,

        confirmPassword

    } = req.body || {};

    // Kiểm tra mật khẩu mới

    if (
        typeof pw !== "string" ||
        [...pw].length < 8 ||
        !pw.trim() ||
        Buffer.byteLength(pw) > 72
    ) {

        return fail(
            res,
            "Mật khẩu cần ít nhất 8 ký tự, tối đa 72 byte."
        );
    }

    if (pw !== confirmPassword) {

        return fail(
            res,
            "Mật khẩu xác nhận không khớp."
        );
    }

    if (
        typeof otp !== "string" ||
        !/^\d{6}$/.test(otp)
    ) {

        return fail(res, invalid);
    }

    // Kiểm tra thời gian và số lần nhập OTP

    const user = await User.findOneAndUpdate(

        {
            ...filter,

            role: "user",

            "passwordReset.purpose": purpose,

            "passwordReset.expiresAt": {
                $gt: new Date()
            },

            "passwordReset.attempts": {
                $lt: 5
            }
        },

        {
            $inc: {
                "passwordReset.attempts": 1
            }
        },

        {
            new: true
        }

    ).select("email password +passwordReset");

    const reset = user?.passwordReset;

    // Đối chiếu mã OTP

    if (

        !reset?.hash ||

        !timingSafeEqual(

            digest(
                user.email,
                purpose,
                otp
            ),

            Buffer.from(reset.hash, "hex")
        )

    ) {

        return fail(res, invalid);
    }

    // Kiểm tra mật khẩu mới có trùng mật khẩu cũ

    const samePassword = await bcrypt.compare(

        pw,

        user.password
    );

    if (samePassword) {

        return fail(
            res,
            "Mật khẩu mới phải khác mật khẩu hiện tại."
        );
    }

    // Băm mật khẩu mới

    const password = await bcrypt.hash(pw, 10);

    // Cập nhật mật khẩu và xóa OTP

    const result = await User.updateOne(

        {
            _id: user._id,

            email: user.email,

            role: "user",

            password: user.password,

            "passwordReset.hash": reset.hash,

            "passwordReset.sentAt": reset.sentAt,

            "passwordReset.expiresAt": {
                $gt: new Date()
            }
        },

        {
            $set: {
                password
            },

            $inc: {
                tokenVersion: 1
            },

            $unset: {
                passwordReset: 1
            }
        }
    );

    if (!result.modifiedCount) {

        return fail(res, invalid, 409);
    }

    // Gửi email thông báo sau khi đổi thành công

    void mail(

        user.email,

        "Tomato Food - Mật khẩu đã thay đổi",

        "Mật khẩu của bạn đã thay đổi. " +
        "Nếu bạn không thực hiện, hãy liên hệ hỗ trợ ngay."

    ).catch(error => {

        console.error(
            "Lỗi gửi thông báo:",
            error.code
        );
    });

    return res.json({

        success: true,

        message:
            "Đổi mật khẩu thành công. Vui lòng đăng nhập lại."
    });
}

// ==========================================
// ĐỔI MẬT KHẨU KHI ĐÃ ĐĂNG NHẬP
// ==========================================

export async function changePassword(req, res) {

    const {

        currentPassword,

        action

    } = req.body || {};

    // Tự động lấy email tài khoản đang đăng nhập

    const user = await User.findOne({

        _id: req.userId,

        role: "user"

    }).select("email password");

    if (!user) {

        return fail(
            res,
            "Chức năng chỉ dành cho khách hàng.",
            403
        );
    }

    // Kiểm tra mật khẩu hiện tại

    if (

        typeof currentPassword !== "string" ||

        !await bcrypt.compare(
            currentPassword,
            user.password
        )

    ) {

        return fail(
            res,
            "Mật khẩu hiện tại không đúng."
        );
    }

    if (!configured()) {

        return fail(
            res,
            "Chưa cấu hình hệ thống OTP.",
            503
        );
    }

    const filter = {

        _id: user._id,

        email: user.email,

        password: user.password
    };

    // Gửi OTP

    if (action === "send-otp") {

        const sent = await issue(filter, "change");

        if (!sent) {

            return fail(
                res,
                "Vui lòng đợi 60 giây để gửi lại mã.",
                429
            );
        }

        return res.json({

            success: true,

            message:
                "Đã gửi OTP về email đăng ký của bạn."
        });
    }

    // Xác nhận OTP và đổi mật khẩu

    return finish(
        req,
        res,
        filter,
        "change"
    );
}

// ==========================================
// KIỂM TRA EMAIL
// ==========================================

function emailOf(req) {

    const value = req.body?.email;

    return (

        typeof value === "string" &&

        validator.isEmail(value.trim())

    )

        ? value.trim()

        : "";
}

// ==========================================
// QUÊN MẬT KHẨU - GỬI OTP
// ==========================================

export function forgotPassword(req, res) {

    const email = emailOf(req);

    if (!email) {

        return fail(
            res,
            "Email không hợp lệ."
        );
    }

    if (!configured()) {

        return fail(
            res,
            "Chưa cấu hình hệ thống OTP.",
            503
        );
    }

    res.status(202).json({

        success: true,

        message:
            "Nếu email thuộc tài khoản khách hàng, bạn sẽ nhận được OTP."
    });

    void issue(

        { email },

        "reset"

    ).catch(error => {

        console.error(
            "Lỗi gửi OTP:",
            error.code || error.name
        );
    });
}

// ==========================================
// QUÊN MẬT KHẨU - XÁC NHẬN OTP
// ==========================================

export function resetPassword(req, res) {

    const email = emailOf(req);

    if (!email) {

        return fail(res, invalid);
    }

    if (!configured()) {

        return fail(
            res,
            "Chưa cấu hình hệ thống OTP.",
            503
        );
    }

    return finish(

        req,

        res,

        { email },

        "reset"
    );
}
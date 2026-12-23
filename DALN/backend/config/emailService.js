import nodemailer from 'nodemailer';

// Create email transporter
const createTransporter = () => {

    return nodemailer.createTransport({

        service: "gmail",

        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASSWORD
        },

        connectionTimeout: 15000,

        greetingTimeout: 10000,

        socketTimeout: 30000
    });
};

// Send order confirmation email
export const sendOrderConfirmation = async (orderData, userEmail, userName) => {
    try {
        const transporter = createTransporter();

        const itemsList = orderData.items.map(item =>
            `<li>${item.name} x ${item.quantity} - $${(item.price * item.quantity).toFixed(2)}</li>`
        ).join('');

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: '✅ Order Confirmation - Your Order Has Been Received!',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
                    <div style="text-align: center; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 10px 10px 0 0;">
                        <h1 style="margin: 0;">🎉 Order Confirmed!</h1>
                    </div>
                    
                    <div style="padding: 30px 20px;">
                        <p style="font-size: 16px; color: #333;">Hi <strong>${userName}</strong>,</p>
                        
                        <p style="font-size: 16px; color: #333;">Thank you for your order! We've received it and are preparing your delicious meal.</p>
                        
                        <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
                            <h2 style="color: #667eea; margin-top: 0;">Order Details</h2>
                            <p><strong>Order ID:</strong> #${orderData._id.slice(-8).toUpperCase()}</p>
                            <p><strong>Order Date:</strong> ${new Date(orderData.date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })}</p>
                        </div>
                        
                        <h3 style="color: #333;">Items Ordered:</h3>
                        <ul style="list-style: none; padding: 0;">
                            ${itemsList}
                        </ul>
                        
                        <div style="background: #f0f8ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                            <h3 style="color: #333; margin-top: 0;">Delivery Address:</h3>
                            <p style="margin: 5px 0;">${orderData.address.firstName} ${orderData.address.lastName}</p>
                            <p style="margin: 5px 0;">${orderData.address.street}</p>
                            <p style="margin: 5px 0;">${orderData.address.city}, ${orderData.address.state} ${orderData.address.zipcode}</p>
                            <p style="margin: 5px 0;">${orderData.address.country}</p>
                            <p style="margin: 5px 0;">📞 ${orderData.address.phone}</p>
                        </div>
                        
                        <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
                            <h3 style="color: #333; margin-top: 0;">Payment Summary:</h3>
                            <p style="margin: 5px 0;">Subtotal: $${(orderData.amount - 2).toFixed(2)}</p>
                            <p style="margin: 5px 0;">Delivery Fee: $2.00</p>
                            <h2 style="color: #667eea; margin: 10px 0;">Total: $${orderData.amount.toFixed(2)}</h2>
                        </div>
                        
                        <p style="font-size: 14px; color: #666; margin-top: 30px;">
                            Your order is currently being prepared. You'll receive another email when it's out for delivery.
                        </p>
                        
                        <div style="text-align: center; margin-top: 30px;">
                            <a href="http://localhost:5173/myorders" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; display: inline-block;">
                                Track Your Order
                            </a>
                        </div>
                    </div>
                    
                    <div style="text-align: center; padding: 20px; background: #f5f5f5; color: #999; font-size: 12px; border-radius: 0 0 10px 10px;">
                        <p>Thank you for choosing our service!</p>
                        <p>If you have any questions, please contact us at support@fooddelivery.com</p>
                    </div>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Email sent:', info.messageId);
        return { success: true, messageId: info.messageId };

    } catch (error) {
        console.error('Error sending email:', error);
        return { success: false, error: error.message };
    }
};



export const sendOrderStatusUpdate = async (
    orderId,
    status,
    userEmail,
    userName
) => {

    try {

        const transporter = createTransporter();

        const baseUrl = (
            process.env.CUSTOMER_URL ||
            "http://localhost:5173"
        ).replace(/\/+$/, "");

        const orderCode = String(orderId)
            .slice(-8)
            .toUpperCase();

        const trackingUrl =
            `${baseUrl}/order-tracking/${orderId}`;

        const statusMessages = {

            "Order Placed":
                "Đơn hàng của bạn đã được tiếp nhận.",

            "Food Processing":
                "Nhà hàng đang chuẩn bị món ăn cho bạn.",

            "Out for delivery":
                "Đơn hàng của bạn đang được giao.",

            "Out For Delivery":
                "Đơn hàng của bạn đang được giao.",

            "Delivered":
                "Đơn hàng của bạn đã được giao thành công."
        };

        const statusMessage =
            statusMessages[status] ||
            "Trạng thái đơn hàng của bạn đã được cập nhật.";

        const delivered = status === "Delivered";

        const safeName = String(userName || "bạn")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

        const mailOptions = {

            from: `"Tomato Food" <${process.env.EMAIL_USER}>`,

            to: userEmail,

            subject: delivered

                ? `Tomato Food - Giao hàng thành công #${orderCode}`

                : `Tomato Food - Cập nhật đơn hàng #${orderCode}`,

            text: `Chào ${userName || "bạn"},

${statusMessage}

Mã đơn hàng: #${orderCode}

${delivered
                    ? "Hãy đánh giá các món ăn trong đơn hàng của bạn."
                    : "Bạn có thể theo dõi đơn hàng tại đường dẫn bên dưới."}

${trackingUrl}

Cảm ơn bạn đã lựa chọn Tomato Food.`,

            html: `

            <div style="
                background:#f6f6f6;
                padding:30px 10px;
                font-family:Arial,sans-serif;
            ">

                <div style="
                    max-width:600px;
                    margin:auto;
                    background:white;
                    border-radius:16px;
                    overflow:hidden;
                ">

                    <div style="
                        background:#ff6347;
                        color:white;
                        padding:28px;
                        text-align:center;
                    ">

                        <h1 style="margin:0;">
                            Tomato Food
                        </h1>

                        <p style="margin-bottom:0;">
                            Cảm ơn bạn đã lựa chọn chúng tôi
                        </p>

                    </div>

                    <div style="
                        padding:30px;
                        color:#333;
                        line-height:1.7;
                    ">

                        <h2>
                            Xin chào ${safeName}!
                        </h2>

                        <div style="
                            background:#fff3ef;
                            padding:18px;
                            border-radius:10px;
                            margin:20px 0;
                        ">

                            <strong>
                                Mã đơn hàng: #${orderCode}
                            </strong>

                            <p style="
                                color:${delivered ? "#16803c" : "#bf3b22"};
                                font-size:18px;
                                font-weight:bold;
                            ">

                                ${statusMessage}

                            </p>

                        </div>

                        ${delivered ? `

                            <p>
                                Chúc bạn có một bữa ăn ngon miệng!
                            </p>

                            <p>
                                Hãy dành một chút thời gian
                                để đánh giá các món ăn bạn vừa nhận.
                                Ý kiến của bạn sẽ giúp Tomato Food
                                cải thiện chất lượng dịch vụ.
                            </p>

                        ` : ""}

                        <div style="
                            text-align:center;
                            margin:30px 0;
                        ">

                            <a
                                href="${trackingUrl}"

                                style="
                                    background:#e94c31;
                                    color:white;
                                    padding:15px 24px;
                                    text-decoration:none;
                                    border-radius:8px;
                                    font-weight:bold;
                                    display:inline-block;
                                "
                            >

                                ${delivered

                    ? "Xem đơn hàng và đánh giá"

                    : "Theo dõi đơn hàng"}

                            </a>

                        </div>

                        <p>
                            Trân trọng,<br>
                            <strong>Tomato Food</strong>
                        </p>

                    </div>

                    <div style="
                        background:#fafafa;
                        padding:18px;
                        text-align:center;
                        color:#777;
                        font-size:13px;
                    ">

                        Đây là email tự động từ hệ thống Tomato Food.

                    </div>

                </div>

            </div>
            `
        };

        const info = await transporter.sendMail(
            mailOptions
        );

        console.log(
            "Gửi email đơn hàng thành công:",
            info.messageId
        );

        return {
            success: true,
            messageId: info.messageId
        };

    } catch (error) {

        console.error(
            "Lỗi gửi email đơn hàng:",
            error.code || error.name
        );

        return {
            success: false,
            error: error.message
        };
    }
};

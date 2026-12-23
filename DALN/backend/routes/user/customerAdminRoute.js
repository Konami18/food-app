import express from "express";

import User from "../../models/user/userModel.js";
import Order from "../../models/order/orderModel.js";

import auth from "../../middleware/auth.js";
import authAdmin from "../../middleware/authAdmin.js";

const router = express.Router();

const customerFilter = {
    role: {
        $in: ["user", null]
    }
};

const pageSize = 10;

const getPage = value =>
    Math.min(
        100000,
        Math.max(1, Math.trunc(Number(value) || 1))
    );

const escapeRegex = value =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.use(auth, authAdmin);

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.get("/", async (req, res) => {

    const search = String(req.query.search || "")
        .trim()
        .slice(0, 100);

    const page = getPage(req.query.page);

    const filter = {
        ...customerFilter
    };

    if (search) {

        const regex = new RegExp(
            escapeRegex(search),
            "i"
        );

        filter.$or = [
            { name: regex },
            { email: regex },
            { phone: regex }
        ];
    }

    const [total, matched, customers] = await Promise.all([

        User.countDocuments(customerFilter),

        User.countDocuments(filter),

        User.aggregate([
            {
                $match: filter
            },
            {
                $sort: {
                    createdAt: -1,
                    _id: -1
                }
            },
            {
                $skip: (page - 1) * pageSize
            },
            {
                $limit: pageSize
            },
            {
                $project: {
                    name: 1,
                    email: 1,
                    phone: 1,
                    loyaltyPoints: 1,
                    createdAt: 1
                }
            }
        ])
    ]);

    const stats = await Order.aggregate([
        {
            $match: {
                userId: {
                    $in: customers.map(
                        c => String(c._id)
                    )
                }
            }
        },
        {
            $group: {

                _id: "$userId",

                orders: {
                    $sum: 1
                },

                completed: {
                    $sum: {
                        $cond: [
                            {
                                $and: [
                                    {
                                        $eq: ["$payment", true]
                                    },
                                    {
                                        $eq: ["$status", "Delivered"]
                                    }
                                ]
                            },
                            1,
                            0
                        ]
                    }
                },

                spent: {
                    $sum: {
                        $cond: [
                            {
                                $and: [
                                    {
                                        $eq: ["$payment", true]
                                    },
                                    {
                                        $eq: ["$status", "Delivered"]
                                    }
                                ]
                            },
                            "$amount",
                            0
                        ]
                    }
                }
            }
        }
    ]);

    const map = new Map(
        stats.map(s => [s._id, s])
    );

    const data = customers.map(customer => {

        const info = map.get(
            String(customer._id)
        );

        return {
            ...customer,

            orders: info?.orders || 0,

            completed: info?.completed || 0,

            spent: info?.spent || 0
        };
    });

    res.json({
        success: true,
        total,
        matched,
        page,
        pageSize,
        data
    });
});

router.get("/:id/orders", async (req, res) => {

    const id = req.params.id;

    if (
        !/^[a-f0-9]{24}$/i.test(id) ||

        !await User.exists({
            ...customerFilter,
            _id: id
        })
    ) {
        return res.status(404).json({
            success: false,
            message: "Không tìm thấy khách hàng"
        });
    }

    const page = getPage(req.query.page);

    const filter = {
        userId: id
    };

    const [total, orders] = await Promise.all([

        Order.countDocuments(filter),

        Order.find(filter)

            .sort({
                date: -1,
                _id: -1
            })

            .skip(
                (page - 1) * pageSize
            )

            .limit(pageSize)

            .select(
                "date amount status payment items.name items.quantity"
            )

            .lean()
    ]);

    res.json({
        success: true,

        total,

        page,

        pageSize,

        data: orders
    });
});

router.use((err, req, res, next) => {

    console.error(
        "Customer management:",
        err.message
    );

    res.status(500).json({
        success: false,
        message: "Không thể tải dữ liệu khách hàng"
    });
});

export default router;
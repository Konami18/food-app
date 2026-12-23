
import express from "express";

import authMiddleware from "../../middleware/auth.js";
import authAdmin from "../../middleware/authAdmin.js";

import {
    placeOrder,
    verifyOrder,
    userOrders,
    listOrders,
    updateStatus,
    getOrderTracking
} from "../../controllers/orders-management/orderController.js";

const orderRoute = express.Router();

orderRoute.post(
    "/place",
    authMiddleware,
    placeOrder
);

orderRoute.post(
    "/verify",
    authMiddleware,
    verifyOrder
);

orderRoute.post(
    "/userorders",
    authMiddleware,
    userOrders
);

orderRoute.get(
    "/list",
    authAdmin,
    listOrders
);

orderRoute.post(
    "/status",
    authAdmin,
    updateStatus
);

orderRoute.get(
    "/tracking/:orderId",
    authMiddleware,
    getOrderTracking
);

export default orderRoute;




import express from "express";
import {
    addPromo,
    validatePromo,
    applyPromo,
    getAllPromos,
    updatePromo,
    deletePromo
} from "../../controllers/products-management/promoController.js";

import authMiddleware from "../../middleware/auth.js";
import authAdmin from "../../middleware/authAdmin.js";

const promoRouter = express.Router();

promoRouter.post("/add", authAdmin, addPromo);

promoRouter.post("/validate", authMiddleware, validatePromo);

promoRouter.post("/apply", authMiddleware, applyPromo);

promoRouter.get("/list", authAdmin, getAllPromos);

promoRouter.post("/update", authAdmin, updatePromo);

promoRouter.post("/delete", authAdmin, deletePromo);

export default promoRouter;
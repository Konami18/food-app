


import express from 'express';

import {
    getActiveFlashSales,
    getAllFlashSales,
    createFlashSale,
    updateFlashSale,
    deleteFlashSale,
    toggleFlashSaleStatus,
    getFlashSalePrice
} from '../../controllers/products-management/flashSaleController.js';

import authAdmin from '../../middleware/authAdmin.js';

const flashSaleRouter = express.Router();

flashSaleRouter.get('/active', getActiveFlashSales);

flashSaleRouter.get('/price/:foodId', getFlashSalePrice);

flashSaleRouter.get('/all', authAdmin, getAllFlashSales);
flashSaleRouter.post('/create', authAdmin, createFlashSale);
flashSaleRouter.put('/update/:id', authAdmin, updateFlashSale);
flashSaleRouter.delete('/delete/:id', authAdmin, deleteFlashSale);
flashSaleRouter.patch('/toggle/:id', authAdmin, toggleFlashSaleStatus);

export default flashSaleRouter;
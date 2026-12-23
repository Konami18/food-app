


import express from 'express';

import {
    getOverallStats,
    getRevenueByDate,
    getTopSellingProducts,
    getCustomerAnalytics,
    exportToCSV
} from '../../controllers/analytics-reports/analyticsController.js';

import authAdmin from '../../middleware/authAdmin.js';

const analyticsRouter = express.Router();

analyticsRouter.get('/stats', authAdmin, getOverallStats);

analyticsRouter.get('/revenue', authAdmin, getRevenueByDate);

analyticsRouter.get('/top-products', authAdmin, getTopSellingProducts);

analyticsRouter.get('/customers', authAdmin, getCustomerAnalytics);

analyticsRouter.get('/export/:type', authAdmin, exportToCSV);

export default analyticsRouter;

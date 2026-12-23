    import express from 'express';
    import {
        getPersonalizedRecommendations,
        getTrendingItems,
        getSimilarItems,
        getFrequentlyBoughtTogether
    } from '../../controllers/analytics-reports/recommendationController.js';
    import authMiddleware from '../../middleware/auth.js';

    const recommendationRouter = express.Router();

    recommendationRouter.post('/personalized', authMiddleware, getPersonalizedRecommendations);
    recommendationRouter.get('/trending', getTrendingItems);
    recommendationRouter.get('/similar/:foodId', getSimilarItems);
    recommendationRouter.get('/frequently-bought/:foodId', getFrequentlyBoughtTogether);

    export default recommendationRouter;

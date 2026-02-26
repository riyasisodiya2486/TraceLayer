import { Router } from 'express';
import { AnalyticsService } from '../services/analytics.service';
import { requireAuth } from '../middleware/auth.middleware';

export const analyticsRouter = Router();

// Dashboard Summary - typically Supervisors and Admins view this but we allow all authenticated users for hackathon
// Integration point: Frontend Engineer 1 (Dashboard) consumes this for the main stats cards
analyticsRouter.get('/summary', requireAuth, async (req, res, next) => {
    try {
        const summary = await AnalyticsService.getSummary();
        res.json(summary);
    } catch (e) {
        next(e);
    }
});

export const mapRouter = Router();

mapRouter.get('/heatmap', async (req, res, next) => {
    try {
        const heatmap = await AnalyticsService.getHeatmap();
        res.json(heatmap);
    } catch (e) {
        next(e);
    }
});

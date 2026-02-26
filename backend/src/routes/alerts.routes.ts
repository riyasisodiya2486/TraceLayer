import { Router } from 'express';
import { prisma } from '../prisma/client';
import { requireAuth } from '../middleware/auth.middleware';

export const alertsRouter = Router();

// GET /alerts ?limit=20 -> Alert[]
alertsRouter.get('/', requireAuth, async (req, res, next) => {
    try {
        const limit = parseInt(req.query.limit as string) || 20;
        const alerts = await prisma.alert.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                zone: true,
            }
        });
        res.json(alerts);
    } catch (e) {
        next(e);
    }
});

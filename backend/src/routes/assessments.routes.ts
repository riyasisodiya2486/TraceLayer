import { Router } from 'express';
import { prisma } from '../prisma/client';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { z } from 'zod';
import { AnalyticsService } from '../services/analytics.service';
import { getIO } from '../ws/socket.gateway';
import { redisPublisher as pub, CHANNELS } from '../services/alert.service';

export const assessmentsRouter = Router();

const createAssessmentSchema = z.object({
    zoneId: z.string(),
    lat: z.number(),
    lng: z.number(),
    damageType: z.string(),
    severity: z.number().min(0).max(100), // maps to damageSeverity in calculation
    structureDamage: z.number().min(0).max(100).default(0),
    personsDamage: z.number().min(0).max(100).default(0),
    infraDamage: z.number().min(0).max(100).default(0),
    photoUrl: z.string().optional(),
    notes: z.string().optional()
});

const patchAssessmentSchema = z.object({
    status: z.enum(['PENDING', 'VERIFIED', 'REJECTED'])
});

const calculateSeverity = (structure: number, severity: number, persons: number, infra: number) => {
    return (structure * 0.30) + (severity * 0.35) + (persons * 0.20) + (infra * 0.15);
};

// GET /assessments ?zone&severity&page -> paginated Assessment[]
// Integration point: Frontend Engineer 1 (Dashboard) should call this to populate the main table
assessmentsRouter.get('/', requireAuth, async (req, res, next) => {
    try {
        const { zone, severity, page = '1', limit = '10' } = req.query;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const where: any = {};
        if (zone) where.zoneId = String(zone);
        if (severity) {
            if (severity === 'low') where.severityScore = { lte: 30 };
            if (severity === 'medium') where.severityScore = { gt: 30, lte: 70 };
            if (severity === 'high') where.severityScore = { gt: 70, lte: 90 };
            if (severity === 'critical') where.severityScore = { gt: 90 };
        }

        const take = parseInt(String(limit), 10);
        const skip = (parseInt(String(page), 10) - 1) * take;

        const assessments = await prisma.assessment.findMany({
            where,
            take,
            skip,
            orderBy: { createdAt: 'desc' }
        });

        res.json(assessments);
    } catch (e) {
        next(e);
    }
});

// GET /assessments/:id -> Assessment
assessmentsRouter.get('/:id', requireAuth, async (req, res, next) => {
    try {
        const assessment = await prisma.assessment.findUnique({
            where: { id: req.params.id as string },
            include: { zone: true, user: { select: { id: true, name: true, role: true } } }
        });
        if (!assessment) return res.status(404).json({ error: 'Not found' });
        res.json(assessment);
    } catch (e) {
        next(e);
    }
});

// POST /assessments
// Integration point: Frontend Engineer 2 (Form) should call this after Ai classification
assessmentsRouter.post('/', requireAuth, async (req, res, next) => {
    try {
        const data = createAssessmentSchema.parse(req.body);
        const severityScore = calculateSeverity(data.structureDamage, data.severity, data.personsDamage, data.infraDamage);

        const assessment = await prisma.assessment.create({
            data: {
                zoneId: data.zoneId,
                userId: (req as any).user!.userId,
                lat: data.lat,
                lng: data.lng,
                damageType: data.damageType,
                severityScore,
                structureDamage: data.structureDamage,
                personsDamage: data.personsDamage,
                infraDamage: data.infraDamage,
                photoUrl: data.photoUrl,
                notes: data.notes
            }
        });

        // Websocket Emit
        const io = getIO();
        io.emit('newAssessment', assessment);

        // Redis PubSub
        pub.publish(CHANNELS.ASSESSMENT_CREATED, JSON.stringify(assessment));

        // Cache invalidation
        await AnalyticsService.invalidateMapCache();
        io.emit('mapUpdate', { type: 'invalidate' });

        res.status(201).json(assessment);
    } catch (e) {
        next(e);
    }
});

// PATCH /assessments/:id/verify
assessmentsRouter.patch('/:id/verify', requireAuth, requireRole(['ADMIN', 'SUPERVISOR']), async (req, res, next) => {
    try {
        const data = patchAssessmentSchema.parse(req.body);
        const assessment = await prisma.assessment.update({
            where: { id: req.params.id as string },
            data: { status: data.status as any }
        });

        // Also invalidate cache since stats might change based on verification
        await AnalyticsService.invalidateMapCache();

        res.json(assessment);
    } catch (e) {
        next(e);
    }
});

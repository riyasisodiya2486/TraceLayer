import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { ZodError } from 'zod';

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Uploads static directory
app.use('/uploads', express.static('src/uploads'));

import { authRouter } from './routes/auth.routes';
import { aiRouter } from './routes/ai.routes';
import { analyticsRouter, mapRouter } from './routes/analytics.routes';
import { assessmentsRouter } from './routes/assessments.routes';
import { alertsRouter } from './routes/alerts.routes';
import { uploadsRouter } from './routes/uploads.routes';

app.use('/auth', authRouter);
app.use('/ai', aiRouter);
app.use('/analytics', analyticsRouter);
app.use('/map', mapRouter);
app.use('/assessments', assessmentsRouter);
app.use('/alerts', alertsRouter);
app.use('/uploads', uploadsRouter);

app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('[Error]:', err);
    if (err instanceof ZodError) {
        return res.status(400).json({ error: 'Validation Error', details: (err as any).errors });
    }
    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({ error: 'Unauthorized', message: err.message });
    }
    res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

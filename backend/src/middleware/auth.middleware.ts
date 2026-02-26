import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthRequest extends Request {
    user?: {
        userId: string;
        role: string;
    };
}

export const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return next({ name: 'UnauthorizedError', message: 'Missing or invalid token' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const payload = jwt.verify(token, env.JWT_SECRET) as { userId: string; role: string };
        req.user = payload;
        next();
    } catch (error) {
        return next({ name: 'UnauthorizedError', message: 'Token verification failed' });
    }
};

export const requireRole = (roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Forbidden: insufficient privileges' });
        }
        next();
    };
};

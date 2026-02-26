import { Router } from 'express';
import { AuthService } from '../services/auth.service';
import { z } from 'zod';
import { Role } from '@prisma/client';

export const authRouter = Router();

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(2),
    role: z.nativeEnum(Role).optional(),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string(),
});

authRouter.post('/register', async (req, res, next) => {
    try {
        const data = registerSchema.parse(req.body);
        const result = await AuthService.register(data);
        res.status(201).json(result);
    } catch (e) {
        next(e);
    }
});

authRouter.post('/login', async (req, res, next) => {
    try {
        const data = loginSchema.parse(req.body);
        const result = await AuthService.login(data);
        res.json(result);
    } catch (e) {
        if (e instanceof Error && e.message === 'Invalid credentials') {
            return res.status(401).json({ error: e.message });
        }
        next(e);
    }
});

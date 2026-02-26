import { Router } from 'express';
import { AiService } from '../services/ai.service';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.middleware';

export const aiRouter = Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'src/uploads/'),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

// POST /ai/classify
// Integration point: Frontend Engineer 2 (Form) sends the image here before creating an assessment
aiRouter.post('/classify', requireAuth, upload.single('photo'), async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Photo is required' });
        }

        const { damageClass, confidence } = await AiService.classifyDamage(req.file.path);
        res.json({ damageClass, confidence, photoUrl: `/uploads/${req.file.filename}` });
    } catch (e) {
        next(e);
    }
});

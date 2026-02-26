import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/auth.middleware';

export const uploadsRouter = Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'src/uploads/'),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage });

uploadsRouter.post('/photo', requireAuth, upload.single('photo'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'Photo is required' });
    }
    res.json({ url: `/uploads/${req.file.filename}` });
});

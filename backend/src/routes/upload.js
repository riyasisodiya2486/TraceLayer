import express from "express";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { query } from "../config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadsDir = path.join(__dirname, "..", "..", "uploads");

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({ storage });

const router = express.Router();

router.post("/", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const { assessment_id } = req.body;

    if (assessment_id) {
      await query(
        "UPDATE assessments SET photo_url = $1 WHERE id = $2;",
        [fileUrl, assessment_id]
      );
    }

    return res.status(201).json({
      filename: req.file.filename,
      url: fileUrl,
      assessment_id: assessment_id || null
    });
  } catch (err) {
    console.error("Error handling upload", err);
    return res.status(500).json({ error: "Failed to upload file" });
  }
});

export default router;


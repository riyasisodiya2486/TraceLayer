import express from "express";
import { query } from "../config/db.js";
import { cacheGet, cacheSet } from "../config/redis.js";

const router = express.Router();

router.get("/heatmap", async (req, res) => {
  try {
    const cacheKey = "map:heatmap";
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const sql = `
      SELECT id, zone, severity_score, latitude, longitude
      FROM assessments
      WHERE latitude IS NOT NULL
        AND longitude IS NOT NULL
      LIMIT 2000;
    `;
    const { rows } = await query(sql, []);

    const features = rows.map((row) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [Number(row.longitude), Number(row.latitude)]
      },
      properties: {
        id: row.id,
        severity_score: row.severity_score,
        zone: row.zone,
        weight:
          typeof row.severity_score === "number"
            ? Math.max(0.1, Math.min(1, row.severity_score / 100))
            : 0.5
      }
    }));

    const payload = {
      type: "FeatureCollection",
      features
    };

    await cacheSet(cacheKey, payload, 60);

    return res.json(payload);
  } catch (err) {
    console.error("Error generating heatmap", err);
    return res.status(500).json({ error: "Failed to generate heatmap" });
  }
});

export default router;


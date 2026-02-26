import express from "express";
import { query } from "../config/db.js";
import { cacheGet, cacheSet } from "../config/redis.js";

const router = express.Router();

router.get("/summary", async (_req, res) => {
  try {
    const cacheKey = "analytics:summary";
    const cached = await cacheGet(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    const summarySql = `
      SELECT
        COUNT(*)::int AS total_assessments,
        COUNT(*) FILTER (WHERE severity_score > 70)::int AS critical_count,
        COUNT(*) FILTER (WHERE severity_score BETWEEN 0 AND 30)::int AS low_count,
        COUNT(*) FILTER (WHERE severity_score BETWEEN 31 AND 70)::int AS medium_count,
        COUNT(*) FILTER (WHERE severity_score BETWEEN 71 AND 100)::int AS high_count
      FROM assessments;
    `;

    const topZonesSql = `
      SELECT zone, COUNT(*)::int AS count
      FROM assessments
      WHERE zone IS NOT NULL AND zone <> ''
        AND severity_score > 70
      GROUP BY zone
      ORDER BY count DESC
      LIMIT 5;
    `;

    const structureDistSql = `
      SELECT structure_type, COUNT(*)::int AS count
      FROM assessments
      WHERE structure_type IS NOT NULL AND structure_type <> ''
      GROUP BY structure_type
      ORDER BY count DESC;
    `;

    const [summaryRes, topZonesRes, structureRes] = await Promise.all([
      query(summarySql, []),
      query(topZonesSql, []),
      query(structureDistSql, [])
    ]);

    const summaryRow = summaryRes.rows[0] || {
      total_assessments: 0,
      critical_count: 0,
      low_count: 0,
      medium_count: 0,
      high_count: 0
    };

    const payload = {
      totalAssessments: summaryRow.total_assessments,
      criticalCount: summaryRow.critical_count,
      severityBreakdown: {
        low: summaryRow.low_count,
        medium: summaryRow.medium_count,
        high: summaryRow.high_count
      },
      topZones: topZonesRes.rows,
      structureTypeDistribution: structureRes.rows
    };

    await cacheSet(cacheKey, payload, 60);

    return res.json(payload);
  } catch (err) {
    console.error("Error building analytics summary", err);
    return res.status(500).json({ error: "Failed to build analytics summary" });
  }
});

export default router;


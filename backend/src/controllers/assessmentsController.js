import { query } from "../config/db.js";

const validateAssessmentPayload = (body) => {
  const errors = [];

  if (!body.zone) errors.push("zone is required");
  if (!body.structure_type) errors.push("structure_type is required");
  if (!body.damage_type) errors.push("damage_type is required");
  if (
    body.severity_score === undefined ||
    body.severity_score === null ||
    Number.isNaN(Number(body.severity_score))
  ) {
    errors.push("severity_score is required and must be a number");
  }

  return errors;
};

export const createAssessment = async (req, res) => {
  try {
    const validationErrors = validateAssessmentPayload(req.body);
    if (validationErrors.length) {
      return res.status(400).json({ errors: validationErrors });
    }

    const {
      user_id,
      zone,
      structure_type,
      damage_type,
      persons_affected = 0,
      infrastructure_impact = 0,
      latitude,
      longitude,
      severity_score,
      status = "pending",
      photo_url
    } = req.body;

    const effectiveUserId = req.user?.id || user_id || null;

    const insertQuery = `
      INSERT INTO assessments (
        user_id, zone, structure_type, damage_type,
        persons_affected, infrastructure_impact,
        latitude, longitude,
        severity_score, status, photo_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *;
    `;

    const values = [
      effectiveUserId,
      zone,
      structure_type,
      damage_type,
      persons_affected,
      infrastructure_impact,
      latitude,
      longitude,
      Number(severity_score),
      status,
      photo_url || null
    ];

    const { rows } = await query(insertQuery, values);
    const created = rows[0];

    const io = req.app.get("io");
    if (io) {
      io.emit("newAssessment", created);
    }

    return res.status(201).json(created);
  } catch (err) {
    console.error("Error creating assessment", err);
    return res.status(500).json({ error: "Failed to create assessment" });
  }
};

export const listAssessments = async (req, res) => {
  try {
    const { zone, severityMin, severityMax } = req.query;
    const conditions = [];
    const params = [];

    if (zone) {
      params.push(zone);
      conditions.push(`zone = $${params.length}`);
    }
    if (severityMin) {
      params.push(Number(severityMin));
      conditions.push(`severity_score >= $${params.length}`);
    }
    if (severityMax) {
      params.push(Number(severityMax));
      conditions.push(`severity_score <= $${params.length}`);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = `
      SELECT *
      FROM assessments
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT 500;
    `;

    const { rows } = await query(sql, params);
    return res.json(rows);
  } catch (err) {
    console.error("Error listing assessments", err);
    return res.status(500).json({ error: "Failed to list assessments" });
  }
};

export const getAssessmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      "SELECT * FROM assessments WHERE id = $1;",
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Assessment not found" });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error("Error getting assessment", err);
    return res.status(500).json({ error: "Failed to get assessment" });
  }
};

export const verifyAssessment = async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      "UPDATE assessments SET status = 'verified' WHERE id = $1 RETURNING *;",
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Assessment not found" });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error("Error verifying assessment", err);
    return res.status(500).json({ error: "Failed to verify assessment" });
  }
};


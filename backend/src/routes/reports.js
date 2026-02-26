import express from "express";
import PDFDocument from "pdfkit";
import { query } from "../config/db.js";

const router = express.Router();

router.get("/generate", async (req, res) => {
  try {
    const { assessmentId } = req.query;
    if (!assessmentId) {
      return res.status(400).json({ error: "assessmentId is required" });
    }

    const { rows } = await query(
      `
      SELECT a.*, u.name AS user_name, u.email AS user_email
      FROM assessments a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE a.id = $1;
      `,
      [assessmentId]
    );

    if (!rows.length) {
      return res.status(404).json({ error: "Assessment not found" });
    }

    const assessment = rows[0];

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="assessment-${assessment.id}.pdf"`
    );

    const doc = new PDFDocument();
    doc.pipe(res);

    doc.fontSize(20).text("Disaster Damage Assessment Report", { underline: true });
    doc.moveDown();

    doc.fontSize(12).text(`Assessment ID: ${assessment.id}`);
    doc.text(`Zone: ${assessment.zone || "-"}`);
    doc.text(`Structure Type: ${assessment.structure_type || "-"}`);
    doc.text(`Damage Type: ${assessment.damage_type || "-"}`);
    doc.text(`Severity Score: ${assessment.severity_score ?? "-"}`);
    doc.text(`Status: ${assessment.status}`);
    doc.text(`Persons Affected: ${assessment.persons_affected ?? 0}`);
    doc.text(`Infrastructure Impact: ${assessment.infrastructure_impact ?? 0}`);
    doc.text(`Latitude: ${assessment.latitude ?? "-"}`);
    doc.text(`Longitude: ${assessment.longitude ?? "-"}`);
    doc.moveDown();

    doc.text(
      `Reported By: ${assessment.user_name || "N/A"} (${assessment.user_email || "N/A"})`
    );
    doc.text(`Created At: ${assessment.created_at}`);

    if (assessment.photo_url) {
      doc.moveDown();
      doc.text(`Photo URL: ${assessment.photo_url}`);
    }

    doc.end();
  } catch (err) {
    console.error("Error generating PDF report", err);
    return res.status(500).json({ error: "Failed to generate report" });
  }
});

export default router;


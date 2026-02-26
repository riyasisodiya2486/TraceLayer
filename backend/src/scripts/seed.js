import dotenv from "dotenv";
import { query } from "../config/db.js";

dotenv.config();

const run = async () => {
  try {
    console.log("Seeding demo data...");

    const usersRes = await query(
      `
      INSERT INTO users (name, email, role)
      VALUES 
        ('Admin User', 'admin@example.com', 'admin'),
        ('Field Agent 1', 'agent1@example.com', 'agent'),
        ('Field Agent 2', 'agent2@example.com', 'agent')
      ON CONFLICT (email) DO NOTHING
      RETURNING *;
      `,
      []
    );

    const userId =
      usersRes.rows[0]?.id ||
      (
        await query("SELECT id FROM users ORDER BY id LIMIT 1;", [])
      ).rows[0]?.id;

    const assessmentsRes = await query(
      `
      INSERT INTO assessments (
        user_id, zone, structure_type, damage_type,
        persons_affected, infrastructure_impact,
        latitude, longitude,
        severity_score, status, photo_url
      ) VALUES
        ($1, 'Zone A', 'Residential', 'Flood', 3, 2, 12.9716, 77.5946, 82, 'pending', '/uploads/sample1.jpg'),
        ($1, 'Zone B', 'Commercial', 'Earthquake', 10, 5, 13.0827, 80.2707, 65, 'verified', '/uploads/sample2.jpg'),
        ($1, 'Zone C', 'Hospital', 'Cyclone', 50, 8, 17.3850, 78.4867, 90, 'pending', '/uploads/sample3.jpg')
      RETURNING *;
      `,
      [userId || null]
    );

    const assessment = assessmentsRes.rows[0];

    if (assessment) {
      await query(
        `
        INSERT INTO alerts (assessment_id, alert_type, message)
        VALUES
          ($1, 'CRITICAL', 'Critical damage reported in Zone A'),
          ($1, 'EVACUATION', 'Evacuation recommended for nearby residents');
        `,
        [assessment.id]
      );
    }

    console.log("Seeding completed.");
    process.exit(0);
  } catch (err) {
    console.error("Error seeding data", err);
    process.exit(1);
  }
};

run();


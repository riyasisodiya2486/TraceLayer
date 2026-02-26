CREATE TABLE IF NOT EXISTS assessments (
  id SERIAL PRIMARY KEY,
  user_id INT,
  zone VARCHAR(100),
  structure_type VARCHAR(50),
  damage_type VARCHAR(50),
  persons_affected INT DEFAULT 0,
  infrastructure_impact INT DEFAULT 0,
  latitude DECIMAL(10,6),
  longitude DECIMAL(10,6),
  severity_score INT,
  status VARCHAR(20) DEFAULT 'pending',
  photo_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_assessments_latitude ON assessments (latitude);
CREATE INDEX IF NOT EXISTS idx_assessments_longitude ON assessments (longitude);
CREATE INDEX IF NOT EXISTS idx_assessments_severity_score ON assessments (severity_score);
CREATE INDEX IF NOT EXISTS idx_assessments_zone ON assessments (zone);


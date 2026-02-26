# Disaster Damage Assessment Backend

Node.js + Express + PostgreSQL backend for a 24-hour hackathon disaster damage assessment platform.

## Stack

- Node.js
- Express.js
- PostgreSQL (`pg`)
- Socket.io
- Multer
- dotenv
- CORS

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and adjust values:

```bash
cp .env.example .env
```

3. Create the database and run migration:

```bash
createdb disaster_db
psql -d disaster_db -f backend/migrations/001_create_assessments.sql
```

4. Start the server:

```bash
npm start
```

Server defaults to `http://localhost:4000`.

## Key Endpoints

### Create Assessment

**POST** `/assessments`

Request body:

```json
{
  "user_id": 1,
  "zone": "Zone A",
  "structure_type": "Residential",
  "damage_type": "Flood",
  "persons_affected": 3,
  "infrastructure_impact": 2,
  "latitude": 12.9716,
  "longitude": 77.5946,
  "severity_score": 82,
  "status": "pending",
  "photo_url": "/uploads/example.jpg"
}
```

Sample response:

```json
{
  "id": 1,
  "user_id": 1,
  "zone": "Zone A",
  "structure_type": "Residential",
  "damage_type": "Flood",
  "persons_affected": 3,
  "infrastructure_impact": 2,
  "latitude": "12.971600",
  "longitude": "77.594600",
  "severity_score": 82,
  "status": "pending",
  "photo_url": "/uploads/example.jpg",
  "created_at": "2026-02-26T10:00:00.000Z"
}
```

Also broadcasts a `newAssessment` Socket.io event with the created row.

### List Assessments

**GET** `/assessments?zone=Zone%20A&severityMin=50&severityMax=90`

Returns an array of assessments, optionally filtered by `zone`, `severityMin`, and `severityMax`.

### Get Assessment by ID

**GET** `/assessments/:id`

### Verify Assessment

**PATCH** `/assessments/:id/verify`

Marks the assessment status as `"verified"`.

### File Upload

**POST** `/upload`

Form-data:

- `file`: the file to upload

Sample response:

```json
{
  "filename": "file-1700000000000-123456789.jpg",
  "url": "/uploads/file-1700000000000-123456789.jpg"
}
```

The uploads are served statically at `/uploads/...`.

### Heatmap GeoJSON

**GET** `/map/heatmap`

Sample response:

```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Point",
        "coordinates": [77.5946, 12.9716]
      },
      "properties": {
        "id": 1,
        "severity_score": 82,
        "zone": "Zone A"
      }
    }
  ]
}
```

### Analytics Summary

**GET** `/analytics/summary`

Sample response:

```json
{
  "totalAssessments": 42,
  "criticalCount": 10,
  "severityBreakdown": {
    "low": 5,
    "medium": 27,
    "high": 10
  },
  "topZones": [
    { "zone": "Zone A", "count": 15 },
    { "zone": "Zone B", "count": 12 }
  ],
  "structureTypeDistribution": [
    { "structure_type": "Residential", "count": 25 },
    { "structure_type": "Commercial", "count": 10 }
  ]
}
```


# DDA Platform API Contracts

## Base URL
`http://localhost:3000`

---

## 🔐 Auth

### `POST /auth/register`
**Body**:
```json
{
  "name": "Jane Assessor",
  "email": "jane@example.com",
  "password": "password123",
  "role": "ASSESSOR" // Optional, default is ASSESSOR. Valid: ADMIN | SUPERVISOR | ASSESSOR
}
```
**Response (201)**:
```json
{
  "token": "eyJhbG...",
  "user": { "id": "...", "email": "jane@...", "name": "Jane", "role": "ASSESSOR", "createdAt": "..." }
}
```

### `POST /auth/login`
**Body**:
```json
{
  "email": "jane@example.com",
  "password": "password123"
}
```
**Response (200)**: Same as register.

---

## 📝 Assessments (Requires `Authorization: Bearer <token>`)

### `GET /assessments`
**Query Params**: `?zone=uuid&severity=high&page=1&limit=10`
**Response (200)**: Array of Assessments.

### `GET /assessments/:id`
**Response (200)**: Single Assessment with populated `zone` and `user`.

### `POST /assessments`
**Body**:
```json
{
  "zoneId": "uuid-of-zone",
  "lat": 34.05,
  "lng": -118.25,
  "damageType": "high",
  "severity": 85,
  "structureDamage": 90,
  "personsDamage": 40,
  "infraDamage": 60,
  "photoUrl": "/uploads/123.jpg",
  "notes": "Building collapsed"
}
```
**Response (201)**: Trigger server to create an assessment, computes `severityScore`, emits `newAssessment` WebSocket event.

### `PATCH /assessments/:id/verify` (Admin/Supervisor Only)
**Body**:
```json
{ "status": "VERIFIED" } // PENDING | VERIFIED | REJECTED
```

---

## 🧠 AI Integration

### `POST /ai/classify`
**Multipart Form-Data**:
- `photo`: File buffer (jpg/png)

**Response (200)**:
```json
{
  "damageClass": "high",
  "confidence": 0.89,
  "photoUrl": "/uploads/1629...-photo.jpg"
}
```

---

## 🗺️ Map & Analytics

### `GET /map/heatmap`
**Response (200)**: (Cached TTL 30s)
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": { "type": "Point", "coordinates": [-118.25, 34.05] },
      "properties": { "id": "...", "severityScore": 85, "damageType": "high" }
    }
  ]
}
```

### `GET /analytics/summary`
**Response (200)**: (Cached TTL 60s)
```json
{
  "totalAssessments": 54,
  "severityBreakdown": { "low": 10, "medium": 20, "high": 15, "critical": 9 },
  "top5CriticalZones": [
    { "zoneId": "...", "zoneName": "North District", "avgSeverity": 82.5 }
  ],
  "structuresByType": {
    "residential": 10,
    "commercial": 5
  }
}
```

---

## 🚨 Alerts

### `GET /alerts?limit=20`
**Response (200)**: Array of Alert objects with populated `zone`.

---

## 🔌 WebSocket Events (Socket.io)
**Connect URL**: `http://localhost:3000`
- **Listen**: `newAssessment` -> Yields full `Assessment` payload.
- **Listen**: `alertFired` -> Yields `{ alertId, zone, severityScore, message, timestamp }`
- **Listen**: `mapUpdate` -> Yields `{ type: 'invalidate' }` (Trigger map refetch)

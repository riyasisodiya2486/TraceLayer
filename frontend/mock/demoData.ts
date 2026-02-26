import type {
  DisasterReport,
  Zone,
  Facility,
  AuditLog,
  AlertRule,
  User,
  DashboardStats,
} from "@/types"

export const demoUsers: User[] = [
  { id: "u1", email: "admin@demo.com", name: "Sarah Chen", role: "admin", avatar: "" },
  { id: "u2", email: "supervisor@demo.com", name: "Marcus Rivera", role: "supervisor", avatar: "" },
  { id: "u3", email: "assessor@demo.com", name: "Priya Sharma", role: "assessor", avatar: "" },
]

export const demoZones: Zone[] = [
  { id: "z1", name: "Downtown Metro", boundaries: [[34.05, -118.26], [34.06, -118.25], [34.06, -118.24], [34.05, -118.24]], riskLevel: "critical", activeIncidents: 12 },
  { id: "z2", name: "Riverside District", boundaries: [[34.04, -118.22], [34.05, -118.21], [34.05, -118.20], [34.04, -118.20]], riskLevel: "high", activeIncidents: 8 },
  { id: "z3", name: "Harbor Industrial", boundaries: [[33.74, -118.28], [33.75, -118.27], [33.75, -118.26], [33.74, -118.26]], riskLevel: "moderate", activeIncidents: 4 },
  { id: "z4", name: "Hillside Residential", boundaries: [[34.10, -118.35], [34.11, -118.34], [34.11, -118.33], [34.10, -118.33]], riskLevel: "low", activeIncidents: 2 },
]

export const demoFacilities: Facility[] = [
  { id: "f1", name: "Central General Hospital", type: "hospital", location: { lat: 34.052, lng: -118.255, address: "1200 N State St, LA" }, status: "operational", capacity: 500 },
  { id: "f2", name: "LAFD Station 9", type: "fire_station", location: { lat: 34.048, lng: -118.248, address: "430 E 7th St, LA" }, status: "operational", capacity: 30 },
  { id: "f3", name: "Emergency Shelter Alpha", type: "shelter", location: { lat: 34.055, lng: -118.242, address: "800 Maple Ave, LA" }, status: "operational", capacity: 200 },
  { id: "f4", name: "LAPD Central Division", type: "police", location: { lat: 34.053, lng: -118.240, address: "251 E 6th St, LA" }, status: "operational", capacity: 80 },
  { id: "f5", name: "Disaster Command Center", type: "command_center", location: { lat: 34.058, lng: -118.250, address: "500 E Temple St, LA" }, status: "operational", capacity: 60 },
]

const structureTypes = ["Residential", "Commercial", "Industrial", "Government", "Infrastructure", "Mixed-use"]
const categories: DisasterReport["category"][] = ["structural", "flooding", "fire", "landslide", "wind", "earthquake", "infrastructure", "environmental"]
const severities: DisasterReport["severity"][] = ["critical", "high", "moderate", "low"]
const statuses: DisasterReport["status"][] = ["pending", "verified", "in_progress", "resolved", "dismissed"]
const infraImpacts = ["Power Grid", "Water Supply", "Roads", "Bridges", "Communications", "Gas Lines", "Sewage", "Transit"]

const reportTitles: Record<string, string[]> = {
  structural: ["Multi-story Building Partial Collapse", "Foundation Failure at Commercial Complex", "Roof Collapse After Tremor", "Wall Fractures in Residential Block", "Parking Garage Structural Damage"],
  flooding: ["Flash Flood Damage on 5th Avenue", "Basement Flooding in Residential Area", "Storm Drain Overflow", "River Embankment Breach", "Underground Tunnel Flooding"],
  fire: ["Warehouse Fire Aftermath", "Wildfire Encroachment Zone", "Electrical Fire Damage Assessment", "Multi-unit Residential Fire", "Industrial Fire Containment"],
  landslide: ["Hillside Landslide Blocking Road", "Mudflow Damage to Properties", "Slope Failure Near School", "Retaining Wall Collapse", "Debris Flow Assessment"],
  wind: ["High Wind Structural Damage", "Tornado Debris Assessment", "Roof Damage from Wind Gusts", "Fallen Tree Infrastructure Damage", "Wind Damage to Power Lines"],
  earthquake: ["Seismic Damage to Bridge Supports", "Earthquake Foundation Cracks", "Liquefaction Zone Assessment", "Post-quake Building Inspection", "Seismic Retrofit Failure"],
  infrastructure: ["Highway Overpass Damage", "Water Main Break", "Power Substation Failure", "Telecommunications Tower Down", "Rail Track Displacement"],
  environmental: ["Chemical Spill Near Waterway", "Hazardous Material Exposure", "Contaminated Groundwater Alert", "Air Quality Emergency Zone", "Oil Pipeline Leak"],
}

function generateReports(): DisasterReport[] {
  const reports: DisasterReport[] = []
  const baseDate = new Date("2026-02-20")

  for (let i = 0; i < 30; i++) {
    const cat = categories[i % categories.length]
    const sev = severities[Math.floor(i / 8) % 4]
    const titles = reportTitles[cat]
    const title = titles[i % titles.length]
    const dayOffset = Math.floor(i / 3)
    const reportDate = new Date(baseDate)
    reportDate.setDate(reportDate.getDate() - dayOffset)
    const lat = 34.02 + Math.random() * 0.1
    const lng = -118.3 + Math.random() * 0.1

    reports.push({
      id: `RPT-${String(1000 + i)}`,
      title,
      description: `Assessment report for ${title.toLowerCase()}. Field team confirmed damage in the ${demoZones[i % 4].name} zone. Immediate ${sev === "critical" ? "evacuation and response" : "assessment"} required.`,
      location: {
        lat,
        lng,
        address: `${100 + i * 12} ${["Main St", "Oak Ave", "Broadway", "Elm St", "Wilshire Blvd", "Sunset Blvd"][i % 6]}, Los Angeles, CA`,
        zone: demoZones[i % 4].name,
      },
      severity: sev,
      status: statuses[i % 5],
      category: cat,
      structureType: structureTypes[i % structureTypes.length],
      images: [],
      aiClassification: {
        category: cat,
        severity: sev,
        confidence: 0.72 + Math.random() * 0.26,
        tags: [cat, sev, structureTypes[i % structureTypes.length].toLowerCase()],
      },
      peopleAffected: Math.floor(Math.random() * 500) + 10,
      infrastructureImpact: infraImpacts.slice(0, 1 + Math.floor(Math.random() * 4)),
      emergencyRequired: sev === "critical" || sev === "high",
      reportedBy: demoUsers[i % 3].name,
      reportedAt: reportDate.toISOString(),
      updatedAt: new Date(reportDate.getTime() + 3600000 * (1 + Math.random() * 12)).toISOString(),
      timeline: [
        { id: `t${i}-1`, action: "Report Created", user: demoUsers[i % 3].name, timestamp: reportDate.toISOString(), details: "Initial field assessment submitted" },
        { id: `t${i}-2`, action: "AI Classification", user: "System", timestamp: new Date(reportDate.getTime() + 60000).toISOString(), details: `Classified as ${sev} ${cat}` },
        { id: `t${i}-3`, action: "Status Updated", user: demoUsers[1].name, timestamp: new Date(reportDate.getTime() + 3600000).toISOString(), details: `Status changed to ${statuses[i % 5]}` },
      ],
    })
  }
  return reports
}

export const demoReports: DisasterReport[] = generateReports()

export const demoAlertRules: AlertRule[] = [
  { id: "ar1", name: "Critical Severity Auto-Escalate", condition: "severity == critical", severity: "critical", enabled: true, createdBy: "Sarah Chen", createdAt: "2026-01-15T10:00:00Z" },
  { id: "ar2", name: "Mass Casualty Threshold", condition: "peopleAffected > 100", severity: "critical", enabled: true, createdBy: "Sarah Chen", createdAt: "2026-01-16T10:00:00Z" },
  { id: "ar3", name: "Infrastructure Failure Alert", condition: "category == infrastructure", severity: "high", enabled: true, createdBy: "Marcus Rivera", createdAt: "2026-01-18T10:00:00Z" },
  { id: "ar4", name: "Flooding Zone Monitor", condition: "category == flooding AND zone == Downtown", severity: "high", enabled: false, createdBy: "Marcus Rivera", createdAt: "2026-02-01T10:00:00Z" },
]

export const demoAuditLogs: AuditLog[] = Array.from({ length: 20 }, (_, i) => ({
  id: `al${i + 1}`,
  action: ["Login", "Report Created", "Status Updated", "User Added", "Alert Configured", "Zone Modified", "Report Exported", "Bulk Update"][i % 8],
  user: demoUsers[i % 3].name,
  target: i % 3 === 0 ? `RPT-${1000 + i}` : i % 3 === 1 ? `Zone: ${demoZones[i % 4].name}` : "System",
  timestamp: new Date(Date.now() - i * 3600000 * 3).toISOString(),
  details: `Performed ${["Login", "Report Created", "Status Updated", "User Added", "Alert Configured", "Zone Modified", "Report Exported", "Bulk Update"][i % 8].toLowerCase()} operation`,
}))

export const dashboardStats: DashboardStats = {
  totalIncidents: demoReports.length,
  criticalAlerts: demoReports.filter(r => r.severity === "critical").length,
  peopleAffected: demoReports.reduce((sum, r) => sum + r.peopleAffected, 0),
  activeZones: demoZones.filter(z => z.activeIncidents > 0).length,
  trendsIncidents: 12,
  trendsCritical: -3,
  trendsPeople: 8,
  trendsZones: 0,
}

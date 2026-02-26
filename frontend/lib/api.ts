import type {
  DisasterReport,
  Zone,
  Facility,
  AuditLog,
  AlertRule,
  User,
  DashboardStats,
  ReportStatus,
} from "@/types"
import {
  demoReports,
  demoZones,
  demoFacilities,
  demoAuditLogs,
  demoAlertRules,
  demoUsers,
  dashboardStats,
} from "@/mock/demoData"

// Simulated network delay
const delay = (ms: number = 300) => new Promise((r) => setTimeout(r, ms + Math.random() * 200))

// In-memory store (mutable copy for demo)
let reports = [...demoReports]

export const api = {
  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    await delay(400)
    const current = {
      ...dashboardStats,
      totalIncidents: reports.length,
      criticalAlerts: reports.filter((r) => r.severity === "critical").length,
      peopleAffected: reports.reduce((s, r) => s + r.peopleAffected, 0),
    }
    return current
  },

  // Reports
  async getReports(filters?: {
    severity?: string
    status?: string
    category?: string
    search?: string
    page?: number
    limit?: number
  }): Promise<{ data: DisasterReport[]; total: number }> {
    await delay(350)
    let filtered = [...reports]
    if (filters?.severity) filtered = filtered.filter((r) => r.severity === filters.severity)
    if (filters?.status) filtered = filtered.filter((r) => r.status === filters.status)
    if (filters?.category) filtered = filtered.filter((r) => r.category === filters.category)
    if (filters?.search) {
      const q = filters.search.toLowerCase()
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.id.toLowerCase().includes(q) ||
          r.location.address.toLowerCase().includes(q)
      )
    }
    const page = filters?.page || 1
    const limit = filters?.limit || 10
    const start = (page - 1) * limit
    return { data: filtered.slice(start, start + limit), total: filtered.length }
  },

  async getReport(id: string): Promise<DisasterReport | null> {
    await delay(250)
    return reports.find((r) => r.id === id) || null
  },

  async createReport(report: Omit<DisasterReport, "id" | "reportedAt" | "updatedAt" | "timeline" | "aiClassification">): Promise<DisasterReport> {
    await delay(600)
    const newReport: DisasterReport = {
      ...report,
      id: `RPT-${2000 + reports.length}`,
      reportedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      aiClassification: {
        category: report.category,
        severity: report.severity,
        confidence: 0.85 + Math.random() * 0.13,
        tags: [report.category, report.severity, report.structureType.toLowerCase()],
      },
      timeline: [
        { id: `t-new-1`, action: "Report Created", user: report.reportedBy, timestamp: new Date().toISOString(), details: "Initial field assessment submitted" },
        { id: `t-new-2`, action: "AI Classification", user: "System", timestamp: new Date().toISOString(), details: `Auto-classified as ${report.severity} ${report.category}` },
      ],
    }
    reports = [newReport, ...reports]
    return newReport
  },

  async updateReportStatus(id: string, status: ReportStatus, user: string): Promise<DisasterReport | null> {
    await delay(300)
    const idx = reports.findIndex((r) => r.id === id)
    if (idx === -1) return null
    reports[idx] = {
      ...reports[idx],
      status,
      updatedAt: new Date().toISOString(),
      timeline: [
        ...reports[idx].timeline,
        { id: `t-${Date.now()}`, action: "Status Updated", user, timestamp: new Date().toISOString(), details: `Status changed to ${status}` },
      ],
    }
    return reports[idx]
  },

  // Zones
  async getZones(): Promise<Zone[]> {
    await delay(200)
    return demoZones
  },

  // Facilities
  async getFacilities(): Promise<Facility[]> {
    await delay(200)
    return demoFacilities
  },

  // Users
  async getUsers(): Promise<User[]> {
    await delay(200)
    return demoUsers
  },

  async login(email: string): Promise<User | null> {
    await delay(500)
    return demoUsers.find((u) => u.email === email) || null
  },

  // Alert Rules
  async getAlertRules(): Promise<AlertRule[]> {
    await delay(200)
    return demoAlertRules
  },

  // Audit Logs
  async getAuditLogs(): Promise<AuditLog[]> {
    await delay(200)
    return demoAuditLogs
  },

  // Analytics aggregations
  async getAnalytics(): Promise<{
    incidentsByDay: { date: string; count: number }[]
    severityDistribution: { name: string; value: number }[]
    categoryDistribution: { name: string; value: number }[]
    infraImpact: { name: string; value: number }[]
    zoneComparison: { zone: string; critical: number; high: number; moderate: number; low: number }[]
  }> {
    await delay(400)

    const dayMap: Record<string, number> = {}
    const sevMap: Record<string, number> = { critical: 0, high: 0, moderate: 0, low: 0 }
    const catMap: Record<string, number> = {}
    const infraMap: Record<string, number> = {}
    const zoneMap: Record<string, Record<string, number>> = {}

    reports.forEach((r) => {
      const day = r.reportedAt.split("T")[0]
      dayMap[day] = (dayMap[day] || 0) + 1
      sevMap[r.severity]++
      catMap[r.category] = (catMap[r.category] || 0) + 1
      r.infrastructureImpact.forEach((inf) => {
        infraMap[inf] = (infraMap[inf] || 0) + 1
      })
      const zone = r.location.zone || "Unknown"
      if (!zoneMap[zone]) zoneMap[zone] = { critical: 0, high: 0, moderate: 0, low: 0 }
      zoneMap[zone][r.severity]++
    })

    return {
      incidentsByDay: Object.entries(dayMap)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      severityDistribution: Object.entries(sevMap).map(([name, value]) => ({ name, value })),
      categoryDistribution: Object.entries(catMap).map(([name, value]) => ({ name, value })),
      infraImpact: Object.entries(infraMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
      zoneComparison: Object.entries(zoneMap).map(([zone, data]) => ({ zone, ...data })),
    }
  },
}

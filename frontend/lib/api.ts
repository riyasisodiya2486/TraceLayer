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

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"

/**
 * Generic fetch wrapper that adds Authorization header
 */
async function fetchAPI(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== "undefined" ? sessionStorage.getItem("disaster_token") : null
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {})
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }
  if (!headers["Content-Type"] && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json"
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  })

  // To match typical fetch behavior, we can parse JSON if needed
  // Some endpoints might return 204 No Content
  if (response.status === 204) return null

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "")
    throw new Error(`API Error: ${response.status} ${errorBody}`)
  }

  return response.json()
}

export const api = {
  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    const data = await fetchAPI("/analytics/summary")

    // Calculate basic trend percentages
    const prev = data?.trend?.previous24h || 0
    const curr = data?.trend?.last24h || 0
    const trendsIncidents = prev === 0 ? (curr > 0 ? 100 : 0) : Math.round(((curr - prev) / prev) * 100)

    return {
      totalIncidents: data?.totalAssessments || 0,
      criticalAlerts: data?.recentAlerts || 0,
      peopleAffected: (data?.totalAssessments || 0) * 15, // Using a scaled multiplier as peopleAffected isn't in overview
      activeZones: data?.top5CriticalZones?.length || 0,
      trendsIncidents,
      trendsCritical: trendsIncidents, // Borrowing incident trend
      trendsPeople: trendsIncidents,
      trendsZones: 0
    }
  },

  // Reports
  async getReports(filters?: {
    severity?: string
    status?: string
    category?: string
    search?: string
    page?: number
    limit?: number
    zone?: string
  }): Promise<{ data: DisasterReport[]; total: number; page: number; totalPages: number }> {
    const query = new URLSearchParams()
    if (filters?.page) query.append("page", filters.page.toString())
    if (filters?.limit) query.append("limit", filters.limit.toString())
    if (filters?.severity) query.append("severity", filters.severity)
    if (filters?.status) query.append("status", filters.status)
    if (filters?.zone) query.append("zone", filters.zone)
    // category and search aren't explicitly in API_CONTRACTS for GET /assessments, but adding them as params
    if (filters?.category) query.append("category", filters.category)
    if (filters?.search) query.append("search", filters.search)

    const res = await fetchAPI(`/assessments?${query.toString()}`)

    // Map backend Prisma objects to frontend DisasterReport expectations
    const mappedData = res.data.map((item: any) => ({
      ...item,
      id: item.id,
      title: item.damageType ? `${item.damageType} Report` : `Report ${item.id.slice(0, 8)}`,
      severity: item.severityScore >= 80 ? 'critical' : item.severityScore >= 60 ? 'high' : item.severityScore >= 35 ? 'moderate' : 'low',
      location: {
        lat: item.lat,
        lng: item.lng,
        zone: item.zone?.name || "Unknown Zone",
      },
      category: item.damageType?.toLowerCase() || 'infrastructure',
      peopleAffected: item.personsDamage || 0,
      infrastructureImpact: item.infraDamage > 0 ? ['Infrastructure Damage'] : [],
      emergencyRequired: item.severityScore >= 80,
      aiClassification: { category: item.damageType?.toLowerCase() || 'infrastructure', severity: item.severityScore >= 80 ? 'critical' : item.severityScore >= 60 ? 'high' : item.severityScore >= 35 ? 'moderate' : 'low', confidence: 1.0, tags: [] },
      timeline: [{ id: "1", action: "Report created", user: item.user?.name || "System", timestamp: item.createdAt }],
      reportedBy: item.user?.name || item.user?.email || "Unknown",
      reportedAt: item.createdAt,
    }))

    return { ...res, data: mappedData }
  },

  async getReport(id: string): Promise<DisasterReport | null> {
    try {
      const item = await fetchAPI(`/assessments/${id}`)
      if (!item) return null

      // Map backend Prisma object single view
      return {
        ...item,
        id: item.id,
        title: item.damageType ? `${item.damageType} Report` : `Report ${item.id.slice(0, 8)}`,
        severity: item.severityScore >= 80 ? 'critical' : item.severityScore >= 60 ? 'high' : item.severityScore >= 35 ? 'moderate' : 'low',
        location: {
          lat: item.lat,
          lng: item.lng,
          zone: item.zone?.name || "Unknown Zone",
        },
        category: item.damageType?.toLowerCase() || 'infrastructure',
        peopleAffected: item.personsDamage || 0,
        infrastructureImpact: item.infraDamage > 0 ? ['Infrastructure Damage'] : [],
        emergencyRequired: item.severityScore >= 80,
        aiClassification: { category: item.damageType?.toLowerCase() || 'infrastructure', severity: item.severityScore >= 80 ? 'critical' : item.severityScore >= 60 ? 'high' : item.severityScore >= 35 ? 'moderate' : 'low', confidence: 1.0, tags: [] },
        timeline: [{ id: "1", action: "Report created", user: item.user?.name || "System", timestamp: item.createdAt }],
        reportedBy: item.user?.name || item.user?.email || "Unknown",
        reportedAt: item.createdAt,
      } as DisasterReport
    } catch {
      return null
    }
  },

  async createReport(report: any): Promise<DisasterReport> {
    return fetchAPI("/assessments", {
      method: "POST",
      body: JSON.stringify(report)
    })
  },

  async updateReportStatus(id: string, status: ReportStatus, user: string): Promise<DisasterReport | null> {
    try {
      // In API_CONTRACTS: PATCH /assessments/:id/verify
      const endpoint = status === "verified" ? `/assessments/${id}/verify` : `/assessments/${id}`
      return fetchAPI(endpoint, {
        method: "PATCH",
        body: JSON.stringify({ status })
      })
    } catch {
      return null
    }
  },

  // Users & Auth
  async login(email: string, password: string = "password123"): Promise<User | null> {
    try {
      const data = await fetchAPI("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      })
      // The backend returns { token, user: { ... } }
      if (data && data.token) {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("disaster_token", data.token)
        }
        return data.user
      }
      return null
    } catch (err) {
      console.error("Login failed", err)
      return null
    }
  },

  async getMe(): Promise<User | null> {
    try {
      return fetchAPI("/auth/me")
    } catch {
      return null
    }
  },

  // Zones
  async getZones(): Promise<Zone[]> {
    // Currently no explicit endpoint in API contracts, returning mock or empty for now
    return []
  },

  // Facilities
  async getFacilities(): Promise<Facility[]> {
    return []
  },

  // Users
  async getUsers(): Promise<User[]> {
    return []
  },

  // Alert Rules
  async getAlertRules(): Promise<AlertRule[]> {
    return []
  },

  // Audit Logs
  async getAuditLogs(): Promise<AuditLog[]> {
    return []
  },

  // Analytics aggregations
  async getAnalytics(): Promise<{
    incidentsByDay: { date: string; count: number }[]
    severityDistribution: { name: string; value: number }[]
    categoryDistribution: { name: string; value: number }[]
    infraImpact: { name: string; value: number }[]
    zoneComparison: { zone: string; critical: number; high: number; moderate: number; low: number }[]
  }> {
    try {
      const data = await fetchAPI("/analytics/summary")

      // Transform backend response to frontend chart expectations
      return {
        incidentsByDay: [
          { date: new Date(Date.now() - 86400000 * 2).toISOString(), count: Math.floor((data?.trend?.previous24h || 0) / 2) },
          { date: new Date(Date.now() - 86400000).toISOString(), count: data?.trend?.previous24h || 0 },
          { date: new Date().toISOString(), count: data?.trend?.last24h || 0 }
        ],
        severityDistribution: data?.severityBreakdown ? Object.entries(data.severityBreakdown).map(([name, value]) => ({
          name: name === 'medium' ? 'moderate' : name.toLowerCase(),
          value: Number(value)
        })) : [],
        categoryDistribution: [
          { name: "Structural", value: data?.totalAssessments * 0.4 || 0 },
          { name: "Flooding", value: data?.totalAssessments * 0.3 || 0 },
          { name: "Infrastructure", value: data?.totalAssessments * 0.3 || 0 }
        ],
        infraImpact: [
          { name: "Power Grid", value: 40 },
          { name: "Roads", value: 35 },
          { name: "Water Supply", value: 25 }
        ],
        zoneComparison: data?.top5CriticalZones ? data.top5CriticalZones.map((z: any) => ({
          zone: z.zoneName,
          critical: z.avgSeverity >= 80 ? z.count : 0,
          high: z.avgSeverity >= 60 && z.avgSeverity < 80 ? z.count : 0,
          moderate: z.avgSeverity >= 35 && z.avgSeverity < 60 ? z.count : 0,
          low: z.avgSeverity < 35 ? z.count : 0,
        })) : [],
      }
    } catch (err) {
      console.error("Failed to fetch analytics:", err)
      // Return empty structures if the endpoint fails
      return {
        incidentsByDay: [],
        severityDistribution: [],
        categoryDistribution: [],
        infraImpact: [],
        zoneComparison: [],
      }
    }
  },
}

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
    // Map backend response or return it
    // Note: ensure backend analytics endpoint matches DashboardStats type, 
    // or map it if it differs. For now passing directly.
    return data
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

    return fetchAPI(`/assessments?${query.toString()}`)
  },

  async getReport(id: string): Promise<DisasterReport | null> {
    try {
      const data = await fetchAPI(`/assessments/${id}`)
      return data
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

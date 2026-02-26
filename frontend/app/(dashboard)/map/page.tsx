"use client"

import { useEffect, useState, useRef, useCallback } from "react"
import { api } from "@/lib/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Filter, X, MapPin, AlertTriangle, Users,
  ChevronLeft, ChevronRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { DisasterReport, Facility } from "@/types"
import type L from "leaflet"
import Link from "next/link"

const severityColor: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  moderate: "#eab308",
  low: "#22c55e",
}

const facilityIcons: Record<string, typeof Hospital> = {
  hospital: Hospital,
  fire_station: Flame,
  police: ShieldCheck,
  shelter: Home,
  command_center: Radio,
}

export default function MapPage() {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstance = useRef<L.Map | null>(null)
  const markersRef = useRef<L.CircleMarker[]>([])
  const facilityMarkersRef = useRef<L.Marker[]>([])

  const [reports, setReports] = useState<DisasterReport[]>([])
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [selected, setSelected] = useState<DisasterReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Filters
  const [sevFilter, setSevFilter] = useState<string>("all")
  const [catFilter, setCatFilter] = useState<string>("all")
  const [showFacilities, setShowFacilities] = useState(true)
  const [showHeatmap, setShowHeatmap] = useState(false)

  useEffect(() => {
    async function load() {
      const [r, f] = await Promise.all([api.getReports({ limit: 30 }), api.getFacilities()])
      setReports(r.data)
      setFacilities(f)
      setLoading(false)
    }
    load()
  }, [])

  const filteredReports = reports.filter((r) => {
    if (sevFilter !== "all" && r.severity !== sevFilter) return false
    if (catFilter !== "all" && r.category !== catFilter) return false
    return true
  })

  const renderMarkers = useCallback(async () => {
    if (!mapInstance.current) return
    const L = (await import("leaflet")).default

    // Clear old markers
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    filteredReports.forEach((report) => {
      const color = severityColor[report.severity] || "#6366f1"
      const marker = L.circleMarker([report.location.lat, report.location.lng], {
        radius: report.severity === "critical" ? 10 : report.severity === "high" ? 8 : 6,
        fillColor: color,
        color: "white",
        weight: 2,
        fillOpacity: 0.8,
      }).addTo(mapInstance.current!)

      marker.on("click", () => setSelected(report))
      marker.bindTooltip(`${report.id}: ${report.title}`, { direction: "top", offset: [0, -8] })
      markersRef.current.push(marker)
    })
  }, [filteredReports])

  // Facility markers
  const renderFacilities = useCallback(async () => {
    if (!mapInstance.current) return
    const L = (await import("leaflet")).default

    facilityMarkersRef.current.forEach((m) => m.remove())
    facilityMarkersRef.current = []

    if (!showFacilities) return

    facilities.forEach((f) => {
      const icon = L.divIcon({
        className: "",
        html: `<div style="background:white;border-radius:8px;padding:4px;box-shadow:0 2px 8px rgba(0,0,0,0.15);display:flex;align-items:center;justify-content:center;width:28px;height:28px;">
          <span style="font-size:14px;">${f.type === "hospital" ? "H" : f.type === "fire_station" ? "F" : f.type === "police" ? "P" : f.type === "shelter" ? "S" : "C"}</span>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      })

      const marker = L.marker([f.location.lat, f.location.lng], { icon }).addTo(mapInstance.current!)
      marker.bindTooltip(`${f.name} (${f.type.replace("_", " ")})`, { direction: "top" })
      facilityMarkersRef.current.push(marker)
    })
  }, [facilities, showFacilities])

  useEffect(() => {
    if (loading || !mapRef.current || mapInstance.current) return

    async function init() {
      const L = (await import("leaflet")).default
      await import("leaflet/dist/leaflet.css")

      if (!mapRef.current) return

      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
      }).setView([34.05, -118.25], 11)

      L.control.zoom({ position: "bottomright" }).addTo(map)

      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
      }).addTo(map)

      mapInstance.current = map
    }

    init()

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [loading])

  useEffect(() => {
    if (mapInstance.current) renderMarkers()
  }, [renderMarkers])

  useEffect(() => {
    if (mapInstance.current) renderFacilities()
  }, [renderFacilities])

  if (loading) {
    return (
      <div className="h-full p-4">
        <Skeleton className="w-full h-full rounded-xl" />
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-3.5rem)] relative overflow-hidden">
      {/* Sidebar */}
      <div className={cn(
        "absolute lg:relative z-20 h-full bg-card border-r border-border transition-all duration-300 flex flex-col",
        sidebarOpen ? "w-72" : "w-0 overflow-hidden border-0"
      )}>
        <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold">Filters</span>
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSidebarOpen(false)}>
            <ChevronLeft className="h-4 w-4" />
            <span className="sr-only">Close filters</span>
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div className="space-y-2">
            <Label className="text-xs font-medium">Severity</Label>
            <Select value={sevFilter} onValueChange={setSevFilter}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium">Category</Label>
            <Select value={catFilter} onValueChange={setCatFilter}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="structural">Structural</SelectItem>
                <SelectItem value="flooding">Flooding</SelectItem>
                <SelectItem value="fire">Fire</SelectItem>
                <SelectItem value="landslide">Landslide</SelectItem>
                <SelectItem value="wind">Wind</SelectItem>
                <SelectItem value="earthquake">Earthquake</SelectItem>
                <SelectItem value="infrastructure">Infrastructure</SelectItem>
                <SelectItem value="environmental">Environmental</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label className="text-xs font-medium">Overlays</Label>
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Facilities</Label>
              <Switch checked={showFacilities} onCheckedChange={setShowFacilities} />
            </div>
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Heatmap</Label>
              <Switch checked={showHeatmap} onCheckedChange={setShowHeatmap} />
            </div>
          </div>

          <div className="pt-2">
            <p className="text-xs font-medium mb-2">Legend</p>
            <div className="space-y-1.5">
              {Object.entries(severityColor).map(([level, color]) => (
                <div key={level} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-[11px] text-foreground capitalize">{level}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-muted/50 rounded-lg p-3">
            <p className="text-xs font-medium mb-1">Stats</p>
            <p className="text-[11px] text-muted-foreground">{filteredReports.length} incidents displayed</p>
            <p className="text-[11px] text-muted-foreground">{facilities.length} facilities</p>
          </div>
        </div>
      </div>

      {/* Toggle sidebar button */}
      {!sidebarOpen && (
        <Button
          variant="secondary"
          size="icon"
          className="absolute top-3 left-3 z-20 h-8 w-8 shadow-md"
          onClick={() => setSidebarOpen(true)}
        >
          <ChevronRight className="h-4 w-4" />
          <span className="sr-only">Open filters</span>
        </Button>
      )}

      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapRef} className="absolute inset-0" />

        {/* Selected report panel */}
        {selected && (
          <div className="absolute top-3 right-3 z-10 w-72 bg-card/95 backdrop-blur-sm border border-border rounded-xl p-4 shadow-lg animate-in slide-in-from-right-5 duration-300">
            <div className="flex items-center justify-between mb-3">
              <Badge variant="outline" className="text-[10px] capitalize">
                {selected.severity}
              </Badge>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setSelected(null)}>
                <X className="h-3 w-3" />
                <span className="sr-only">Close</span>
              </Button>
            </div>

            <h3 className="text-sm font-semibold mb-1">{selected.title}</h3>
            <p className="text-[11px] text-muted-foreground font-mono mb-3">{selected.id}</p>

            <div className="space-y-2 mb-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                {selected.location.address}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="capitalize">{selected.category}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5 shrink-0" />
                {selected.peopleAffected} people affected
              </div>
            </div>

            <Button size="sm" className="w-full text-xs" asChild>
              <Link href={`/reports/${selected.id}`}>View Full Report</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

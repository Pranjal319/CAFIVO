import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import { ArrowUpRight, Navigation, X, Maximize2, Layers, Crosshair } from 'lucide-react'
import type { Cafe } from '../../types/cafe'
import { useTheme } from '../../context/ThemeContext'
import { resolveCafePhoto } from '../../utils/cafePhotos'
import { cn } from '../../utils/cn'

interface InteractiveMapProps {
  cafes: Cafe[]
  selectedCafeId?: string | null
  hoveredCafeId?: string | null
  onSelectCafe?: (cafe: Cafe) => void
  onHoverMarker?: (id: string | null) => void
  className?: string
  zoom?: number
}

type MapStyle = 'dark' | 'street' | 'satellite'

const TILE_LAYERS: Record<
  MapStyle,
  { url: string; attribution: string; label: string; className?: string }
> = {
  dark: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    label: 'Dark',
    className: 'cafivo-tiles-dark',
  },
  street: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    label: 'Street',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
    label: 'Satellite',
  },
}

function createMarkerIcon(active: boolean, isOpen?: boolean) {
  const size = active ? 34 : 22
  const bg = active
    ? 'linear-gradient(135deg,#e09c6c,#b86a41)'
    : isOpen === true
      ? '#10b981'
      : '#f3eee8'
  const ring = active
    ? 'box-shadow:0 0 0 6px rgba(201,130,89,0.32),0 6px 18px rgba(0,0,0,0.48);'
    : 'box-shadow:0 3px 10px rgba(0,0,0,0.42);'
  const dot = active
    ? '<span style="width:8px;height:8px;border-radius:9999px;background:#14110f;display:block;"></span>'
    : '<span style="width:6px;height:6px;border-radius:9999px;background:#181513;display:block;"></span>'

  return L.divIcon({
    className: 'cafivo-pin',
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};border:2.5px solid #181513;${ring}display:flex;align-items:center;justify-content:center;transition:transform 160ms ease,box-shadow 160ms ease;cursor:pointer;">${dot}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

export function InteractiveMap({
  cafes,
  selectedCafeId,
  hoveredCafeId,
  onSelectCafe,
  onHoverMarker,
  className,
  zoom = 15,
}: InteractiveMapProps) {
  const { theme } = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const markersRef = useRef<Map<string, L.Marker>>(new Map())
  const lastBoundsKeyRef = useRef<string>('')

  const [mapStyle, setMapStyle] = useState<MapStyle>(theme === 'dark' ? 'dark' : 'street')
  const [clickedCafeId, setClickedCafeId] = useState<string | null>(null)
  const [closedId, setClosedId] = useState<string | null>(null)

  const activeCafeId =
    clickedCafeId && clickedCafeId !== closedId
      ? clickedCafeId
      : selectedCafeId && selectedCafeId !== closedId
        ? selectedCafeId
        : null

  const activeCafe = activeCafeId ? cafes.find((c) => c.id === activeCafeId) || null : null

  const fitAllMarkers = () => {
    const map = mapRef.current
    if (!map) return
    const valid = cafes.filter(
      (c) =>
        typeof c.latitude === 'number' &&
        typeof c.longitude === 'number' &&
        !Number.isNaN(c.latitude) &&
        !Number.isNaN(c.longitude),
    )
    if (valid.length === 0) return
    if (valid.length === 1) {
      map.setView([valid[0].latitude, valid[0].longitude], zoom, { animate: true })
    } else {
      map.fitBounds(
        L.latLngBounds(valid.map((c) => [c.latitude, c.longitude] as [number, number])),
        { padding: [44, 44], maxZoom: 15, animate: true },
      )
    }
  }

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const initialStyle: MapStyle = theme === 'dark' ? 'dark' : 'street'
    const map = L.map(containerRef.current, {
      center: [28.6169, 77.3735],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
    })

    const cfg = TILE_LAYERS[initialStyle]
    const tiles = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
      className: cfg.className || '',
    }).addTo(map)

    mapRef.current = map
    tileLayerRef.current = tiles

    const t1 = window.setTimeout(() => map.invalidateSize(), 120)
    const t2 = window.setTimeout(() => map.invalidateSize(), 450)
    const markers = markersRef.current

    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      markers.clear()
      lastBoundsKeyRef.current = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileLayerRef.current) {
      tileLayerRef.current.remove()
    }
    const cfg = TILE_LAYERS[mapStyle]
    const nextLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 19,
      className: cfg.className || '',
    }).addTo(map)
    tileLayerRef.current = nextLayer
  }, [mapStyle])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    const existing = markersRef.current
    const validIds = new Set(cafes.map((c) => c.id))

    for (const [id, marker] of existing.entries()) {
      if (!validIds.has(id)) {
        marker.remove()

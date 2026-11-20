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
        existing.delete(id)
      }
    }

    const coords: [number, number][] = []

    for (const cafe of cafes) {
      if (
        typeof cafe.latitude !== 'number' ||
        typeof cafe.longitude !== 'number' ||
        Number.isNaN(cafe.latitude) ||
        Number.isNaN(cafe.longitude)
      ) {
        continue
      }

      coords.push([cafe.latitude, cafe.longitude])
      const isActive = cafe.id === activeCafeId || cafe.id === hoveredCafeId
      const icon = createMarkerIcon(isActive, cafe.isOpen)

      if (existing.has(cafe.id)) {
        const marker = existing.get(cafe.id)!
        marker.setLatLng([cafe.latitude, cafe.longitude])
        marker.setIcon(icon)
        marker.setZIndexOffset(isActive ? 1000 : 0)
      } else {
        const marker = L.marker([cafe.latitude, cafe.longitude], {
          icon,
          title: cafe.name,
          zIndexOffset: isActive ? 1000 : 0,
        })
          .on('click', () => {
            setClosedId(null)
            setClickedCafeId(cafe.id)
            onSelectCafe?.(cafe)
            map.flyTo([cafe.latitude, cafe.longitude], Math.max(map.getZoom(), 14), {
              duration: 0.45,
            })
          })
          .on('mouseover', () => onHoverMarker?.(cafe.id))
          .on('mouseout', () => onHoverMarker?.(null))
          .addTo(map)
        existing.set(cafe.id, marker)
      }
    }

    const boundsKey = cafes
      .map((c) => `${c.id}:${c.latitude.toFixed(3)},${c.longitude.toFixed(3)}`)
      .join('|')

    if (coords.length > 0 && boundsKey !== lastBoundsKeyRef.current) {
      lastBoundsKeyRef.current = boundsKey
      map.invalidateSize()
      if (coords.length === 1) {
        map.setView(coords[0], zoom, { animate: false })
      } else {
        map.fitBounds(L.latLngBounds(coords), {
          padding: [44, 44],
          maxZoom: 15,
          animate: false,
        })
      }
    }
  }, [cafes, activeCafeId, hoveredCafeId, onSelectCafe, onHoverMarker, zoom])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !containerRef.current) return
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [])

  const cycleStyle = () => {
    setMapStyle((prev) =>
      prev === 'dark' ? 'street' : prev === 'street' ? 'satellite' : 'dark',
    )
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-medium',
        className,
      )}
      style={{ minHeight: '360px' }}
    >
      <div ref={containerRef} className="h-full w-full z-0" style={{ minHeight: '360px' }} />

      {/* Top-right floating map controls */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5">
        <button
          type="button"
          onClick={cycleStyle}
          title="Switch map style"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface/92 px-2.5 text-[11px] font-medium text-text shadow-sm backdrop-blur-md hover:bg-surface cursor-pointer"
        >
          <Layers className="h-3.5 w-3.5 text-accent" />
          <span>{TILE_LAYERS[mapStyle].label}</span>
        </button>

        {cafes.length > 0 ? (
          <button
            type="button"
            onClick={fitAllMarkers}
            title="Fit all cafes"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface/92 text-text shadow-sm backdrop-blur-md hover:bg-surface cursor-pointer"
            aria-label="Fit all markers"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <div className="rounded-lg border border-border bg-surface/92 px-2.5 py-1.5 font-mono text-[11px] font-medium text-text shadow-sm backdrop-blur-md tabular-nums">
          {cafes.length}
        </div>
      </div>

      {/* Selected pin photo preview card */}
      {activeCafe && cafes.length > 1 ? (
        <div className="absolute bottom-7 left-3 right-3 sm:right-auto sm:w-80 z-[400] overflow-hidden rounded-2xl border border-border bg-surface/96 shadow-strong backdrop-blur-xl animate-enter">
          <div className="flex gap-3 p-3">
            <img
              src={resolveCafePhoto(activeCafe).src}
              alt={activeCafe.name}
              className="h-20 w-20 rounded-xl object-cover shrink-0 border border-border"
            />
            <div className="min-w-0 flex-1 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    {activeCafe.isOpen === true ? (
                      <span className="font-medium text-success">Open now</span>
                    ) : activeCafe.isOpen === false ? (
                      <span className="font-medium text-danger">Closed</span>
                    ) : (
                      <span className="text-text-subtle">Listed</span>
                    )}
                    <span className="text-text-subtle">·</span>
                    <span className="font-mono text-text-muted tabular-nums">
                      {activeCafe.distance.toFixed(1)} km
                    </span>
                  </div>
                  <h4 className="mt-0.5 font-display text-sm font-semibold text-text truncate">
                    {activeCafe.name}
                  </h4>
                  <p className="text-[11px] text-text-muted truncate">
                    {activeCafe.address || activeCafe.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setClosedId(activeCafe.id)
                    setClickedCafeId(null)
                  }}
                  aria-label="Close preview"
                  className="rounded-md p-1 text-text-subtle hover:bg-surface-muted hover:text-text cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activeCafe.latitude},${activeCafe.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-text-muted hover:text-text"
                >
                  <Navigation className="h-3 w-3" /> Route
                </a>
                <Link
                  to={`/cafe/${activeCafe.id}`}
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  Details <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {cafes.length === 1 ? (
        <a
          href={`https://www.openstreetmap.org/?mlat=${cafes[0].latitude}&mlon=${cafes[0].longitude}#map=17/${cafes[0].latitude}/${cafes[0].longitude}`}
          target="_blank"
          rel="noreferrer"
          className="absolute bottom-7 left-3 z-[400] inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface/92 px-2.5 py-1 text-[11px] font-medium text-text shadow-sm backdrop-blur-md hover:bg-surface"
        >
          <Maximize2 className="h-3 w-3 text-accent" /> Open OSM
        </a>
      ) : null}
    </div>
  )
}

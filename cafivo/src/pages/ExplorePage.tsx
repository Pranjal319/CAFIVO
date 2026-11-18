import { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Search,
  SlidersHorizontal,
  Grid,
  List,
  RotateCcw,
  Sparkles,
  X,
  MapPin,
  Loader2,
  Send,
  Coffee,
  Check,
  ChevronDown,
  LocateFixed,
  ArrowUpRight,
} from 'lucide-react'
import {
  filterCafes,
  sortCafes,
  searchCafesByLocation,
  searchCafesByCoordinates,
} from '../services/cafeService'
import { getAiRecommendation, type AiRecommendationResponse } from '../services/aiService'
import type { Cafe, CafeFilters, SortOption } from '../types/cafe'
import { sortOptions } from '../constants/filters'
import { DEFAULT_CITY, DEFAULT_RADIUS_METERS, PREF_CITY_KEY, PREF_RADIUS_KEY } from '../constants/preferences'
import { CafeCard } from '../components/common/CafeCard'
import { InteractiveMap } from '../components/common/InteractiveMap'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { cn } from '../utils/cn'

const CAFE_FEATURES = [
  { id: 'WiFi', label: 'WiFi' },
  { id: 'Outdoor Seating', label: 'Outdoor seating' },
  { id: 'Indoor Seating', label: 'Indoor seating' },
  { id: 'Air Conditioning', label: 'Air conditioning' },
  { id: 'Wheelchair Accessible', label: 'Wheelchair accessible' },
  { id: 'Takeaway', label: 'Takeaway' },
  { id: 'Delivery', label: 'Delivery' },
]

const RADIUS_OPTIONS = [
  { label: '2 km', value: 2000 },
  { label: '4 km', value: 4000 },
  { label: '7 km', value: 7000 },
  { label: '10 km', value: 10000 },
  { label: '15 km', value: 15000 },
]

function filtersFromParams(params: URLSearchParams): CafeFilters {
  return {
    query: params.get('keyword') || '',
    city: params.get('city') || '',
    budget: 'All',
    distance: (params.get('distance') as CafeFilters['distance']) || 'All',
    rating: 'All',
    foodType: '',
    viewType: '',
    facilities: [],
    openNow: params.get('openNow') === '1',
    instagramWorthy: false,
    outdoorSeating: params.get('outdoorSeating') === '1',
    studyFriendly: false,
    workFriendly: params.get('workFriendly') === '1',
    petFriendly: params.get('petFriendly') === '1',
    sortBy: (params.get('sort') as SortOption) || 'recommended',
    hiddenGemOnly: params.get('hiddenGem') === '1',
  }
}

export function ExplorePage() {
  useDocumentTitle('Explore Cafes — Cafivo')
  const [searchParams, setSearchParams] = useSearchParams()
  const [preferredCity] = useLocalStorage<string>(PREF_CITY_KEY, DEFAULT_CITY)
  const [defaultRadius] = useLocalStorage<number>(PREF_RADIUS_KEY, DEFAULT_RADIUS_METERS)

  const paramLocation = searchParams.get('location')
  const paramLat = searchParams.get('lat')
  const paramLon = searchParams.get('lon')
  const paramRadius = Number(searchParams.get('radius'))

  const effectiveLocation = paramLocation || preferredCity || DEFAULT_CITY
  const effectiveCoords =
    paramLat && paramLon && !Number.isNaN(Number(paramLat)) && !Number.isNaN(Number(paramLon))
      ? { lat: Number(paramLat), lon: Number(paramLon) }
      : null
  const radiusMeters = paramRadius > 0 ? paramRadius : defaultRadius || DEFAULT_RADIUS_METERS

  const [locationDraft, setLocationDraft] = useState<string | null>(null)
  const locationInput = locationDraft ?? effectiveLocation
  const setLocationInput = (val: string) => setLocationDraft(val)

  const [realCafes, setRealCafes] = useState<Cafe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [hoveredCafeId, setHoveredCafeId] = useState<string | null>(null)
  const [selectedCafeId, setSelectedCafeId] = useState<string | null>(null)

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [mobileTab, setMobileTab] = useState<'results' | 'map'>('results')
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false)

  const [isAiOpen, setIsAiOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResponse, setAiResponse] = useState<AiRecommendationResponse | null>(null)

  const [localFacilities, setLocalFacilities] = useState<string[]>([])
  const [localQuery, setLocalQuery] = useState<string | null>(null)

  const filters = useMemo<CafeFilters>(() => {
    const base = filtersFromParams(searchParams)
    return {
      ...base,
      facilities: localFacilities,
      query: localQuery ?? base.query,
    }
  }, [searchParams, localFacilities, localQuery])

  const setFilters = (updater: (prev: CafeFilters) => CafeFilters) => {
    const next = updater(filters)
    setLocalFacilities(next.facilities)
    if (next.query !== filters.query) setLocalQuery(next.query)
  }

  const abortControllerRef = useRef<AbortController | null>(null)

  // Fetch live cafes from Overpass API whenever location, coords, radius, or retry trigger changes
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }
    const controller = new AbortController()
    abortControllerRef.current = controller
    let ignore = false

    const loadData = async () => {
      setIsLoading(true)
      setLoadError(null)
      setAiResponse(null)

      try {
        if (effectiveCoords) {
          const cafes = await searchCafesByCoordinates(
            effectiveCoords.lat,
            effectiveCoords.lon,
            radiusMeters,
            paramLocation || 'Nearby',
            controller.signal,
          )
          if (!ignore) {
            setRealCafes(cafes)
            setIsLoading(false)
          }
        } else {
          const { cafes } = await searchCafesByLocation(
            effectiveLocation,
            radiusMeters,
            controller.signal,
          )
          if (!ignore) {
            setRealCafes(cafes)
            setIsLoading(false)
          }
        }
      } catch (err: unknown) {
        if (!ignore && !controller.signal.aborted) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to reach OpenStreetMap right now. Check your connection and try again.',
          )
          setIsLoading(false)
        }
      }
    }

    loadData()

    return () => {
      ignore = true
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveLocation, paramLat, paramLon, radiusMeters, reloadNonce])

  const updateUrlParam = (key: string, value: string | null) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) {
          next.set(key, value)
        } else {
          next.delete(key)
        }
        return next
      },
      { replace: true },
    )
  }

  const handleLocationSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const target = locationInput.trim()
    if (!target) return
    setGeoError(null)
    setLocationDraft(null)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('location', target)
      next.delete('lat')
      next.delete('lon')
      return next
    })
  }

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported in this browser.')
      return
    }
    setGeoLoading(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false)
        setLocationDraft(null)
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev)
          next.set('lat', pos.coords.latitude.toFixed(5))
          next.set('lon', pos.coords.longitude.toFixed(5))
          next.set('location', 'Near me')
          return next
        })
      },
      () => {
        setGeoLoading(false)
        setGeoError('Location permission denied. Type a neighborhood instead.')
      },
      { timeout: 8000 },
    )
  }

  const handleRadiusChange = (nextRadius: number) => {
    updateUrlParam('radius', String(nextRadius))
  }

  const handleAiAsk = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!aiPrompt.trim() || realCafes.length === 0) return

    setAiLoading(true)
    try {
      const res = await getAiRecommendation(realCafes, aiPrompt.trim())
      setAiResponse(res)
    } catch {
      setAiResponse({
        recommendation: 'Unable to evaluate recommendations right now. Please try again.',
        recommendedCafeIds: [],
        matches: [],
        isAiGenerated: false,
        sourceNote: 'Unavailable',
      })
    } finally {
      setAiLoading(false)
    }
  }

  const filteredCafes = useMemo(() => {
    const list = filterCafes(realCafes, filters)
    return sortCafes(list, filters.sortBy)
  }, [realCafes, filters])

  const activeChips = useMemo(() => {
    const chips: Array<{ label: string; onRemove: () => void }> = []
    if (filters.openNow) {
      chips.push({
        label: 'Open now',
        onRemove: () => {
          setFilters((p) => ({ ...p, openNow: false }))
          updateUrlParam('openNow', null)
        },
      })
    }
    if (filters.workFriendly) {
      chips.push({
        label: 'Work friendly',
        onRemove: () => {
          setFilters((p) => ({ ...p, workFriendly: false }))
          updateUrlParam('workFriendly', null)
        },
      })
    }
    if (filters.outdoorSeating) {
      chips.push({
        label: 'Outdoor seating',
        onRemove: () => {
          setFilters((p) => ({ ...p, outdoorSeating: false }))
          updateUrlParam('outdoorSeating', null)
        },
      })
    }
    if (filters.petFriendly) {
      chips.push({
        label: 'Pet friendly',
        onRemove: () => {
          setFilters((p) => ({ ...p, petFriendly: false }))
          updateUrlParam('petFriendly', null)
        },
      })
    }
    if (filters.hiddenGemOnly) {
      chips.push({
        label: 'Hidden gems',
        onRemove: () => {
          setFilters((p) => ({ ...p, hiddenGemOnly: false }))
          updateUrlParam('hiddenGem', null)
        },
      })
    }
    if (filters.distance !== 'All') {
      chips.push({
        label: `Within ${filters.distance} km`,
        onRemove: () => {
          setFilters((p) => ({ ...p, distance: 'All' }))
          updateUrlParam('distance', null)
        },
      })
    }
    for (const f of filters.facilities) {
      chips.push({
        label: f,
        onRemove: () =>
          setFilters((p) => ({ ...p, facilities: p.facilities.filter((x) => x !== f) })),
      })
    }
    return chips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters])

  const handleResetFilters = () => {
    setLocalFacilities([])
    setLocalQuery(null)
    setSearchParams((prev) => {
      const next = new URLSearchParams()
      if (prev.get('location')) next.set('location', prev.get('location')!)
      if (prev.get('lat')) next.set('lat', prev.get('lat')!)
      if (prev.get('lon')) next.set('lon', prev.get('lon')!)
      if (prev.get('radius')) next.set('radius', prev.get('radius')!)
      return next
    })
  }

  const toggleFacility = (facilityId: string) => {
    setFilters((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(facilityId)
        ? prev.facilities.filter((f) => f !== facilityId)
        : [...prev.facilities, facilityId],
    }))
  }

  const radiusLabel =
    RADIUS_OPTIONS.find((r) => r.value === radiusMeters)?.label || `${radiusMeters / 1000} km`

  return (
    <div className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px] py-6 sm:py-8 space-y-6">
      {/* 1. LOCATION SEARCH BAR */}
      <section className="rounded-xl border border-border bg-surface p-4 sm:p-5 space-y-3">
        <form onSubmit={handleLocationSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-accent" />
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Neighborhood, area, or city"
              className="h-10 w-full rounded-lg border border-border bg-surface-muted pl-10 pr-4 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={geoLoading}
              className="h-10 px-3.5 rounded-lg border border-border bg-surface-muted text-xs font-medium text-text hover:bg-surface-elevated transition-colors inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-60"
            >
              {geoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LocateFixed className="h-3.5 w-3.5 text-text-muted" />
              )}
              <span>Near me</span>
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="h-10 px-5 rounded-lg bg-primary text-primary-foreground font-medium text-xs inline-flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90 shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>Search</span>
            </button>
          </div>
        </form>

        {geoError ? <p className="text-xs text-danger">{geoError}</p> : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-text-subtle mr-1">Radius</span>
            {RADIUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleRadiusChange(opt.value)}
                className={cn(
                  'rounded-md px-2.5 py-1 font-mono text-xs tabular-nums transition-colors cursor-pointer',
                  radiusMeters === opt.value
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'bg-surface-muted text-text-muted hover:text-text',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-subtle" />
            <input
              type="text"
              value={filters.query}
              onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
              placeholder="Filter results by name"
              className="h-8 w-full rounded-lg border border-border bg-surface-muted pl-8 pr-7 text-xs text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
            />
            {filters.query ? (
              <button
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, query: '' }))}
                aria-label="Clear filter text"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* 2. SUMMARY & TOOLBAR */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-text tracking-tight">
            {effectiveCoords ? 'Cafes near your location' : `Cafes near ${effectiveLocation}`}
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            {isLoading ? (
              'Querying OpenStreetMap places'
            ) : (
              <>
                <span className="font-mono font-medium text-text tabular-nums">
                  {filteredCafes.length}
                </span>{' '}
                {filteredCafes.length === 1 ? 'listing' : 'listings'} within {radiusLabel}
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsAiOpen((prev) => !prev)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
              isAiOpen
                ? 'border-accent/40 bg-accent/15 text-accent'
                : 'border-border bg-surface text-text-muted hover:text-text',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Help me choose</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFilterDrawerOpen(true)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer',
              activeChips.length > 0
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-surface text-text hover:bg-surface-muted',
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeChips.length > 0 ? (
              <span className="font-mono text-[11px] tabular-nums">({activeChips.length})</span>
            ) : null}
          </button>

          <div className="relative flex items-center">
            <select
              value={filters.sortBy}
              onChange={(e) => {
                const next = e.target.value as SortOption
                setFilters((prev) => ({ ...prev, sortBy: next }))
                updateUrlParam('sort', next === 'recommended' ? null : next)
              }}
              aria-label="Sort cafes"
              className="h-9 appearance-none rounded-lg border border-border bg-surface pl-3 pr-8 text-xs font-medium text-text focus:border-accent focus:outline-none cursor-pointer"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-text-subtle" />
          </div>

          <div className="hidden sm:flex items-center rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer',
                viewMode === 'grid'
                  ? 'bg-surface-muted text-text'
                  : 'text-text-subtle hover:text-text',
              )}
            >
              <Grid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer',
                viewMode === 'list'
                  ? 'bg-surface-muted text-text'
                  : 'text-text-subtle hover:text-text',
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex sm:hidden items-center rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setMobileTab('results')}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium cursor-pointer',
                mobileTab === 'results' ? 'bg-surface-muted text-text' : 'text-text-subtle',
              )}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setMobileTab('map')}
              className={cn(
                'rounded-md px-3 py-1 text-xs font-medium cursor-pointer',
                mobileTab === 'map' ? 'bg-surface-muted text-text' : 'text-text-subtle',
              )}
            >
              Map
            </button>
          </div>
        </div>
      </section>

      {/* Active filter chips */}
      {activeChips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {activeChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 py-1 text-xs text-text hover:bg-surface-muted transition-colors cursor-pointer"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3 text-text-subtle" />
            </button>
          ))}
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-xs text-text-muted hover:text-text underline underline-offset-4 ml-1 cursor-pointer"
          >
            Clear all
          </button>
        </div>
      ) : null}

      {/* 3. CONCIERGE ASSISTANT */}
      {isAiOpen ? (
        <section className="rounded-xl border border-border bg-surface p-5 space-y-4 animate-enter">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-medium text-text">Help me choose</h2>
              <p className="text-xs text-text-muted mt-0.5">
                Matches your request strictly against verified tags in the current {realCafes.length} listings. Add an optional OpenRouter key in Profile for LLM summaries.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAiOpen(false)}
              aria-label="Close assistant"
              className="rounded-md p-1 text-text-subtle hover:bg-surface-muted hover:text-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleAiAsk} className="flex gap-2">
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Quiet cafe with WiFi and outdoor seating nearby"
              className="h-10 flex-1 rounded-lg border border-border bg-surface-muted px-3.5 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiLoading || realCafes.length === 0}
              className="h-10 rounded-lg bg-accent px-4 text-xs font-medium text-accent-foreground hover:opacity-90 transition-opacity shrink-0 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>Recommend</span>
            </button>
          </form>

          {aiResponse ? (
            <div className="rounded-lg border border-border bg-surface-muted p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-text-subtle">
                <span>{aiResponse.sourceNote}</span>
              </div>
              <p className="text-sm text-text leading-relaxed whitespace-pre-line">
                {aiResponse.recommendation}
              </p>

              {aiResponse.matches.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {aiResponse.matches.map((match) => (
                    <Link
                      key={match.cafeId}
                      to={`/cafe/${match.cafeId}`}
                      onMouseEnter={() => setHoveredCafeId(match.cafeId)}
                      onMouseLeave={() => setHoveredCafeId(null)}
                      className="group rounded-lg border border-border bg-surface p-3 hover:border-accent/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-text group-hover:text-accent truncate">
                          {match.name}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-text-subtle shrink-0" />
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-text-subtle tabular-nums">
                        {match.distance.toFixed(1)} km
                      </p>
                      <p className="mt-1 text-xs text-text-muted line-clamp-2">{match.reason}</p>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* 4. SPLIT RESULTS + LEAFLET MAP */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={cn(
            'lg:col-span-7 space-y-4',
            mobileTab === 'map' ? 'hidden lg:block' : 'block',
          )}
        >
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div key={idx} className="rounded-xl border border-border bg-surface overflow-hidden">
                  <div className="aspect-[16/10] bg-surface-muted" />
                  <div className="p-4 space-y-2.5">
                    <div className="h-4 w-3/4 rounded bg-surface-muted" />
                    <div className="h-3 w-1/2 rounded bg-surface-muted" />
                    <div className="h-3 w-1/3 rounded bg-surface-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-border bg-surface p-10 text-center space-y-3">
              <Coffee className="h-6 w-6 text-text-subtle mx-auto stroke-[1.5]" />
              <h2 className="font-display text-lg font-medium text-text">Could not load cafes</h2>
              <p className="text-xs text-text-muted max-w-sm mx-auto">{loadError}</p>
              <div className="flex justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocationInput('Connaught Place Delhi')
                    setSearchParams({ location: 'Connaught Place Delhi' })
                  }}
                  className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-muted cursor-pointer"
                >
                  Search Connaught Place
                </button>
              </div>
            </div>
          ) : filteredCafes.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-10 text-center space-y-3">
              <Coffee className="h-6 w-6 text-text-subtle mx-auto stroke-[1.5]" />
              <h2 className="font-display text-lg font-medium text-text">No matching cafes</h2>
              <p className="text-xs text-text-muted max-w-sm mx-auto">
                Try clearing a filter or expanding the search radius around this area.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {activeChips.length > 0 || filters.query ? (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
                  >
                    Clear filters
                  </button>
                ) : null}
                {radiusMeters < 10000 ? (
                  <button
                    type="button"
                    onClick={() => handleRadiusChange(Math.min(radiusMeters + 3000, 15000))}
                    className="rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-text hover:bg-surface-muted cursor-pointer"
                  >
                    Expand radius
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <div
              className={cn(
                viewMode === 'list'
                  ? 'flex flex-col gap-3'
                  : 'grid grid-cols-1 sm:grid-cols-2 gap-4',
              )}
            >
              {filteredCafes.map((cafe) => (
                <CafeCard
                  key={cafe.id}
                  cafe={cafe}
                  layout={viewMode}
                  isHighlighted={hoveredCafeId === cafe.id || selectedCafeId === cafe.id}
                  onHover={(hovered) => setHoveredCafeId(hovered ? cafe.id : null)}
                />
              ))}
            </div>
          )}
        </div>

        <div
          className={cn(
            'lg:col-span-5 lg:sticky lg:top-20',
            mobileTab === 'results' ? 'hidden lg:block' : 'block',
          )}
        >
          <InteractiveMap
            cafes={filteredCafes}
            selectedCafeId={selectedCafeId}
            hoveredCafeId={hoveredCafeId}
            onSelectCafe={(cafe) => setSelectedCafeId(cafe.id)}
            onHoverMarker={(id) => setHoveredCafeId(id)}
            className="h-[calc(100vh-140px)] min-h-[440px] max-h-[700px] w-full"
          />
        </div>
      </section>

      {/* 5. FILTER MODAL */}
      {isFilterDrawerOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter cafes"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-enter"
        >
          <div className="fixed inset-0" onClick={() => setIsFilterDrawerOpen(false)} />

          <div className="relative z-10 flex w-full max-w-lg max-h-[85vh] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-strong">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <h2 className="font-display text-lg font-medium text-text">Filters</h2>
                <p className="text-xs text-text-muted">Only verified attributes are matched</p>
              </div>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setIsFilterDrawerOpen(false)}
                className="rounded-lg p-1.5 text-text-subtle hover:bg-surface-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-6 text-xs">
              <div>
                <h3 className="font-medium text-text mb-2.5">Availability</h3>
                <button
                  type="button"
                  onClick={() => {
                    const next = !filters.openNow
                    setFilters((p) => ({ ...p, openNow: next }))
                    updateUrlParam('openNow', next ? '1' : null)
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border px-3.5 py-2 font-medium transition-colors cursor-pointer',
                    filters.openNow
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-border bg-surface-muted text-text-muted hover:text-text',
                  )}
                >
                  <Check className={cn('h-3.5 w-3.5', !filters.openNow && 'opacity-30')} />
                  <span>Open now only</span>
                </button>
              </div>

              <div>
                <h3 className="font-medium text-text mb-2.5">Max distance</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'Any', val: 'All' },
                    { label: '2 km', val: '2' },
                    { label: '4 km', val: '4' },
                    { label: '7 km', val: '7' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => {
                        setFilters((p) => ({ ...p, distance: opt.val as CafeFilters['distance'] }))
                        updateUrlParam('distance', opt.val === 'All' ? null : opt.val)
                      }}
                      className={cn(
                        'rounded-lg border py-2 font-mono text-xs tabular-nums transition-colors cursor-pointer',
                        filters.distance === opt.val
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-surface-muted text-text-muted hover:text-text',
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-medium text-text mb-2.5">Amenities</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {CAFE_FEATURES.map((feat) => {
                    const checked = filters.facilities.includes(feat.id)
                    return (
                      <button
                        key={feat.id}
                        type="button"
                        onClick={() => toggleFacility(feat.id)}
                        className={cn(
                          'flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer',
                          checked
                            ? 'border-accent bg-accent/15 text-accent font-medium'
                            : 'border-border bg-surface-muted text-text-muted hover:text-text',
                        )}
                      >
                        <Check className={cn('h-3.5 w-3.5 shrink-0', !checked && 'opacity-25')} />
                        <span>{feat.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-medium text-text mb-2.5">Experience</h3>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'workFriendly', param: 'workFriendly', label: 'Work friendly' },
                    { key: 'outdoorSeating', param: 'outdoorSeating', label: 'Outdoor seating' },
                    { key: 'petFriendly', param: 'petFriendly', label: 'Pet friendly' },
                    { key: 'hiddenGemOnly', param: 'hiddenGem', label: 'Hidden gems' },
                  ].map((exp) => {
                    const active = filters[exp.key as keyof CafeFilters] === true
                    return (
                      <button
                        key={exp.key}
                        type="button"
                        onClick={() => {
                          setFilters((p) => ({ ...p, [exp.key]: !active }))
                          updateUrlParam(exp.param, !active ? '1' : null)
                        }}
                        className={cn(
                          'flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer',
                          active
                            ? 'border-accent bg-accent/15 text-accent font-medium'
                            : 'border-border bg-surface-muted text-text-muted hover:text-text',
                        )}
                      >
                        <Check className={cn('h-3.5 w-3.5 shrink-0', !active && 'opacity-25')} />
                        <span>{exp.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border bg-surface-muted/50 px-6 py-4">
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset all
              </button>
              <button
                type="button"
                onClick={() => setIsFilterDrawerOpen(false)}
                className="rounded-lg bg-primary px-5 py-2 text-xs font-medium text-primary-foreground hover:opacity-90 cursor-pointer"
              >
                Show {filteredCafes.length} results
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

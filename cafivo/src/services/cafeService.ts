import type { Cafe, CafeFilters, GeocodingResult, SortOption } from '../types/cafe'
import { geocodeLocation } from './geocodingService'
import { calculateHaversineDistance, fetchOsmCafes } from './osmService'
import { getCafeCompleteness } from '../utils/cafeCompleteness'
import { computeIsOpenNow } from '../utils/openingHours'
import { STARTER_CAFES } from '../data/starterCafes'

const REGISTRY_STORAGE_KEY = 'cafivo:cafe-registry:v3'
const COMMUNITY_STORAGE_KEY = 'cafivo:community-cafes:v1'

// In-memory cache of discovered real cafes across sessions
const inMemoryRegistry = new Map<string, Cafe>()

function hydrateCafe(cafe: Cafe): Cafe {
  const sanitizedImages = (cafe.images || []).filter(
    (img) => !img.includes('images.unsplash.com/photo-1517256673644'),
  )
  const isOpen =
    typeof cafe.openingHours === 'string'
      ? computeIsOpenNow(cafe.openingHours)
      : cafe.isOpen
  return { ...cafe, images: sanitizedImages, isOpen }
}

function initRegistry(): void {
  for (const starter of STARTER_CAFES) {
    inMemoryRegistry.set(starter.id, hydrateCafe(starter))
  }
  try {
    const raw = localStorage.getItem(REGISTRY_STORAGE_KEY)
    if (raw) {
      const items: Cafe[] = JSON.parse(raw)
      for (const cafe of items) {
        inMemoryRegistry.set(cafe.id, hydrateCafe(cafe))
      }
    }
    const community = getCommunityCafes()
    for (const cafe of community) {
      inMemoryRegistry.set(cafe.id, cafe)
    }
  } catch {
    // Ignore storage parse issues
  }
}

export function getCommunityCafes(): Cafe[] {
  try {
    const raw = localStorage.getItem(COMMUNITY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export interface CommunityCafeInput {
  name: string
  city: string
  address: string
  vibe: string
  description: string
  facilities?: string[]
  openingHours?: string
  website?: string
  phone?: string
}

export async function addCommunityCafe(input: CommunityCafeInput): Promise<Cafe> {
  const cleanName = input.name.trim()
  const cleanCity = input.city.trim()
  const cleanAddress = input.address.trim()

  // Resolve real coordinates via Nominatim or preset fallback
  const geocoded =
    (await geocodeLocation(`${cleanAddress}, ${cleanCity}`).catch(() => null)) ||
    (await geocodeLocation(cleanCity).catch(() => null))

  const lat = geocoded?.lat ?? 28.6139
  const lon = geocoded?.lon ?? 77.209

  const facilities = input.facilities ? [...input.facilities] : []
  if (input.vibe === 'Outdoor Seating' && !facilities.includes('Outdoor Seating')) {
    facilities.push('Outdoor Seating')
  }
  if (
    (input.vibe === 'Work Friendly' || input.vibe === 'Study Friendly') &&
    !facilities.includes('WiFi')
  ) {
    facilities.push('WiFi')
  }

  const newCafe: Cafe = {
    id: `community-${Date.now()}`,
    name: cleanName,
    city: cleanCity,
    distance: 0,
    description:
      input.description.trim() ||
      `Community-suggested ${input.vibe.toLowerCase()} space in ${cleanCity}.`,
    categories: [input.vibe],
    viewType: input.vibe === 'Outdoor Seating' ? 'Outdoor Garden' : 'Street View',
    foodType: 'Coffee & Bites',
    facilities,
    openingHours: input.openingHours?.trim() || undefined,
    isOpen: input.openingHours ? computeIsOpenNow(input.openingHours) : undefined,
    images: [],
    featured: false,
    hiddenGem: input.vibe === 'Hidden Gem',
    latitude: lat,
    longitude: lon,
    address: cleanAddress || cleanCity,
    website: input.website?.trim() || undefined,
    phone: input.phone?.trim() || undefined,
    outdoorSeating: facilities.includes('Outdoor Seating'),
    indoorSeating: facilities.includes('Indoor Seating'),
    internetAccess: facilities.includes('WiFi') ? 'wlan' : undefined,
    source: 'Community',
  }

  const existing = getCommunityCafes()
  const updated = [newCafe, ...existing]
  try {
    localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage quota issues
  }

  inMemoryRegistry.set(newCafe.id, newCafe)
  registerCafes([newCafe])
  return newCafe
}

export function removeCommunityCafe(id: string): void {
  const updated = getCommunityCafes().filter((c) => c.id !== id)
  try {
    localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage errors
  }
  inMemoryRegistry.delete(id)
}

initRegistry()

export function getAllRegisteredCafes(): Cafe[] {
  return Array.from(inMemoryRegistry.values())
}

export function registerCafes(cafes: Cafe[]): void {
  for (const cafe of cafes) {
    inMemoryRegistry.set(cafe.id, cafe)
  }

  try {
    const array = Array.from(inMemoryRegistry.values()).slice(-250)
    localStorage.setItem(REGISTRY_STORAGE_KEY, JSON.stringify(array))
  } catch {
    // Ignore quota issues
  }
}

export function getCafeById(id: string, list?: Cafe[]): Cafe | undefined {
  if (list) {
    const found = list.find((c) => c.id === id)
    if (found) return found
  }

  const registered = inMemoryRegistry.get(id)
  if (registered) return hydrateCafe(registered)

  const community = getCommunityCafes().find((c) => c.id === id)
  if (community) {
    inMemoryRegistry.set(community.id, community)
    return community
  }

  try {
    const raw = localStorage.getItem(REGISTRY_STORAGE_KEY)
    if (raw) {
      const items: Cafe[] = JSON.parse(raw)
      const match = items.find((c) => c.id === id)
      if (match) {
        const hydrated = hydrateCafe(match)
        inMemoryRegistry.set(hydrated.id, hydrated)
        return hydrated
      }
    }
  } catch {
    // Ignore
  }

  return undefined
}

function mergeWithNearbyCommunity(
  osmCafes: Cafe[],
  lat: number,
  lon: number,
  radiusMeters: number,
): Cafe[] {
  const radiusKm = radiusMeters / 1000
  const nearbyCommunity = getCommunityCafes()
    .map((cafe) => ({
      ...cafe,
      distance: calculateHaversineDistance(lat, lon, cafe.latitude, cafe.longitude),
    }))
    .filter((cafe) => cafe.distance <= radiusKm)

  const seen = new Set(osmCafes.map((c) => c.id))
  const merged = [...nearbyCommunity.filter((c) => !seen.has(c.id)), ...osmCafes]
  return merged.sort((a, b) => a.distance - b.distance)
}

export async function searchCafesByCoordinates(
  lat: number,
  lon: number,
  radiusMeters = 4000,
  defaultCity?: string,
  signal?: AbortSignal,
): Promise<Cafe[]> {
  const osmCafes = await fetchOsmCafes(lat, lon, radiusMeters, defaultCity, signal)
  const merged = mergeWithNearbyCommunity(osmCafes, lat, lon, radiusMeters)
  registerCafes(merged)
  return merged
}

export async function searchCafesByLocation(
  query: string,
  radiusMeters = 4000,
  signal?: AbortSignal,
): Promise<{ location: GeocodingResult; cafes: Cafe[] }> {
  const location = await geocodeLocation(query, signal)
  if (!location) {
    throw new Error(`Could not find coordinates for "${query}". Try adding a city name.`)
  }

  try {
    const osmCafes = await fetchOsmCafes(
      location.lat,
      location.lon,
      radiusMeters,
      location.city,
      signal,
    )
    const cafes = mergeWithNearbyCommunity(osmCafes, location.lat, location.lon, radiusMeters)
    if (cafes.length > 0) {
      registerCafes(cafes)
      return { location, cafes }
    }
  } catch (err) {
    if (signal?.aborted) throw err
  }

  // Fallback: return community listings + starter directory positioned around searched hub
  const fallback = mergeWithNearbyCommunity(
    STARTER_CAFES.map((c, idx) => {
      const offsetLat = ((idx % 3) - 1) * 0.008
      const offsetLon = (Math.floor(idx / 3) - 0.5) * 0.011
      const lat = location.lat + offsetLat
      const lon = location.lon + offsetLon
      return {
        ...c,
        city: location.city || c.city,
        latitude: lat,
        longitude: lon,
        distance: calculateHaversineDistance(location.lat, location.lon, lat, lon),
        source: 'Preview Directory',
      }
    }),
    location.lat,
    location.lon,
    Math.max(radiusMeters, 5000),
  )
  registerCafes(fallback)
  return { location, cafes: fallback }
}

const priceRanking: Record<string, number> = {
  $: 1,
  '$$': 2,
  '$$$': 3,
  '$$$$': 4,
}

export function getFeaturedCafes(cafes: Cafe[]): Cafe[] {
  const featured = cafes.filter((c) => c.featured)
  if (featured.length >= 6) return featured.slice(0, 6)
  // Fill remaining slots with most complete real listings
  const rest = cafes
    .filter((c) => !c.featured)
    .sort((a, b) => getCafeCompleteness(b).percent - getCafeCompleteness(a).percent)
  return [...featured, ...rest].slice(0, 6)
}

export function getHiddenGems(cafes: Cafe[]): Cafe[] {
  const gems = cafes.filter((c) => c.hiddenGem)
  return gems.length > 0
    ? gems
    : cafes.filter((c) => !c.name.toLowerCase().includes('starbucks')).slice(0, 4)
}

export function getTrendingCafes(cafes: Cafe[]): Cafe[] {
  return [...cafes]
    .sort((a, b) => {
      const ratingA = a.rating ?? 0
      const ratingB = b.rating ?? 0
      if (ratingB !== ratingA) return ratingB - ratingA
      return a.distance - b.distance
    })
    .slice(0, 6)
}

function matchesText(cafe: Cafe, query: string): boolean {
  if (!query) return true

  const normalizedQuery = query.toLowerCase().trim()
  const haystack = [
    cafe.name,
    cafe.city,
    cafe.address,
    cafe.description,
    cafe.cuisine,
    cafe.foodType,
    cafe.viewType,
    ...cafe.categories,
    ...cafe.facilities,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return haystack.includes(normalizedQuery)
}

function matchesDistance(cafe: Cafe, distance: CafeFilters['distance']): boolean {
  if (distance === 'All') return true
  return cafe.distance <= Number(distance)
}

function matchesFacilities(cafe: Cafe, filters: CafeFilters): boolean {
  const selectedFacilities = filters?.facilities || []
  if (selectedFacilities.length === 0) return true

  return selectedFacilities.every((facility) =>
    cafe.facilities?.some((f) => f.toLowerCase() === facility.toLowerCase()),
  )
}

function matchesToggles(cafe: Cafe, filters: CafeFilters): boolean {
  if (!filters) return true

  if (filters.openNow && cafe.isOpen !== true) {
    return false
  }

  if (filters.outdoorSeating && !cafe.outdoorSeating && !cafe.facilities.includes('Outdoor Seating')) {
    return false
  }

  if (
    filters.workFriendly &&
    !cafe.categories.includes('Work Friendly') &&
    !cafe.facilities.includes('WiFi')
  ) {
    return false
  }

  if (
    filters.studyFriendly &&
    !cafe.categories.includes('Study Friendly') &&
    !cafe.facilities.includes('WiFi')
  ) {
    return false
  }

  if (filters.petFriendly && !cafe.facilities.includes('Pet Friendly') && !cafe.categories.includes('Pet Friendly')) {
    return false
  }

  return true
}

export function filterCafes(cafes: Cafe[], filters: CafeFilters): Cafe[] {
  return cafes.filter((cafe) => {
    const matchesBudget =
      filters.budget === 'All' || !cafe.priceRange || cafe.priceRange === filters.budget

    const matchesRating =
      filters.rating === 'All' || (cafe.rating !== undefined && cafe.rating >= Number(filters.rating))

    const matchesCity =
      !filters.city ||
      cafe.city.toLowerCase().includes(filters.city.toLowerCase()) ||
      filters.city.toLowerCase().includes(cafe.city.toLowerCase())

    const matchesHiddenGem = !filters.hiddenGemOnly || cafe.hiddenGem

    return (
      matchesBudget &&
      matchesRating &&
      matchesCity &&
      matchesDistance(cafe, filters.distance) &&
      matchesText(cafe, filters.query) &&
      matchesFacilities(cafe, filters) &&
      matchesToggles(cafe, filters) &&
      matchesHiddenGem
    )
  })
}

export function sortCafes(cafes: Cafe[], sortBy: SortOption): Cafe[] {
  const sorted = [...cafes]

  switch (sortBy) {
    case 'rating':
      return sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
    case 'distance':
      return sorted.sort((a, b) => a.distance - b.distance)
    case 'name':
      return sorted.sort((a, b) => a.name.localeCompare(b.name))
    case 'open-now':
      return sorted.sort((a, b) => {
        const rank = (c: Cafe) => (c.isOpen === true ? 2 : c.isOpen === undefined ? 1 : 0)
        const diff = rank(b) - rank(a)
        if (diff !== 0) return diff
        return a.distance - b.distance
      })
    case 'completeness':
      return sorted.sort(
        (a, b) => getCafeCompleteness(b).percent - getCafeCompleteness(a).percent,
      )
    case 'price-low':
      return sorted.sort((a, b) => {
        const pA = a.priceRange ? priceRanking[a.priceRange] || 2 : 2
        const pB = b.priceRange ? priceRanking[b.priceRange] || 2 : 2
        return pA - pB
      })
    case 'price-high':
      return sorted.sort((a, b) => {
        const pA = a.priceRange ? priceRanking[a.priceRange] || 2 : 2
        const pB = b.priceRange ? priceRanking[b.priceRange] || 2 : 2
        return pB - pA
      })
    case 'featured':
      return sorted.sort((a, b) => Number(b.featured) - Number(a.featured))
    case 'recommended':
    default:
      return sorted.sort((a, b) => {
        const scoreA =
          (a.rating ? a.rating * 1.5 : 3.0) +
          a.facilities.length * 0.6 +
          (a.isOpen === true ? 0.8 : 0) +
          (a.featured ? 1.0 : 0) -
          a.distance * 0.2
        const scoreB =
          (b.rating ? b.rating * 1.5 : 3.0) +
          b.facilities.length * 0.6 +
          (b.isOpen === true ? 0.8 : 0) +
          (b.featured ? 1.0 : 0) -
          b.distance * 0.2
        return scoreB - scoreA
      })
  }
}

export function paginateCafes(cafes: Cafe[], page: number, perPage: number): Cafe[] {
  const startIndex = (page - 1) * perPage
  return cafes.slice(startIndex, startIndex + perPage)
}

export function getNearbyCafes(cafes: Cafe[], currentCafe: Cafe, limit = 4): Cafe[] {
  return cafes
    .filter((cafe) => cafe.id !== currentCafe.id)
    .sort((a, b) => {
      const distA =
        Math.abs(a.latitude - currentCafe.latitude) +
        Math.abs(a.longitude - currentCafe.longitude)
      const distB =
        Math.abs(b.latitude - currentCafe.latitude) +
        Math.abs(b.longitude - currentCafe.longitude)
      return distA - distB
    })
    .slice(0, limit)
}

export function searchSuggestions(cafes: Cafe[], query: string): string[] {
  const normalizedQuery = query.toLowerCase().trim()
  if (!normalizedQuery) return []

  return cafes
    .flatMap((cafe) => [cafe.name, cafe.city, cafe.foodType, ...cafe.categories])
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .filter((value) => value.toLowerCase().includes(normalizedQuery))
    .slice(0, 6)
}

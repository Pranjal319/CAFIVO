import type { Cafe, PriceRange } from '../types/cafe'
import { parseOpeningHours } from '../utils/openingHours'

// Overpass API endpoints with automatic fallback
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]

const CACHE_PREFIX = 'cafivo:osm:v3:'
const CACHE_TTL_MS = 1000 * 60 * 60 * 2 // 2 hours



interface OverpassTags {
  name?: string
  'name:en'?: string
  brand?: string
  amenity?: string
  shop?: string
  cuisine?: string
  'addr:street'?: string
  'addr:housenumber'?: string
  'addr:suburb'?: string
  'addr:city'?: string
  'addr:place'?: string
  'addr:postcode'?: string
  'addr:state'?: string
  phone?: string
  'contact:phone'?: string
  website?: string
  'contact:website'?: string
  opening_hours?: string
  internet_access?: string
  wheelchair?: string
  outdoor_seating?: string
  indoor_seating?: string
  takeaway?: string
  delivery?: string
  air_conditioning?: string
  stars?: string
  rating?: string
  image?: string
  'image:0'?: string
  wikimedia_commons?: string
  fee?: string
}

interface OverpassElement {
  id: number
  type: 'node' | 'way' | 'relation'
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: OverpassTags
}

interface OverpassResponse {
  elements: OverpassElement[]
}

// Haversine formula to compute great-circle distance in kilometers
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371 // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return parseFloat((R * c).toFixed(1))
}

function buildOverpassQuery(lat: number, lon: number, radiusMeters: number): string {
  return `
[out:json][timeout:25];
(
  node["amenity"="cafe"](around:${radiusMeters},${lat},${lon});
  way["amenity"="cafe"](around:${radiusMeters},${lat},${lon});
  node["shop"="coffee"](around:${radiusMeters},${lat},${lon});
  way["shop"="coffee"](around:${radiusMeters},${lat},${lon});
  node["amenity"="fast_food"]["cuisine"~"coffee|tea|cafe",i](around:${radiusMeters},${lat},${lon});
  way["amenity"="fast_food"]["cuisine"~"coffee|tea|cafe",i](around:${radiusMeters},${lat},${lon});
);
out center tags;
`.trim()
}

function normalizeOsmCafe(
  element: OverpassElement,
  centerLat: number,
  centerLon: number,
  defaultCity?: string,
): Cafe | null {
  const tags = element.tags || {}
  const rawName = tags.name || tags['name:en'] || tags.brand
  if (!rawName) {
    return null // Exclude unnamed elements
  }

  const lat = element.lat || element.center?.lat
  const lon = element.lon || element.center?.lon
  if (lat === undefined || lon === undefined) {
    return null
  }

  const distance = calculateHaversineDistance(centerLat, centerLon, lat, lon)
  const city = tags['addr:city'] || defaultCity || 'Local Area'

  // Build clean address
  const addressParts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:place'] || tags['addr:suburb'],
    tags['addr:city'] || city,
  ].filter(Boolean)

  const address =
    addressParts.length > 0 ? addressParts.join(', ') : `${city} area (${lat.toFixed(4)}, ${lon.toFixed(4)})`

  // Amenities and facilities detection
  const facilities: string[] = []
  const hasWifi = tags.internet_access === 'wlan' || tags.internet_access === 'yes'
  if (hasWifi) facilities.push('WiFi')

  const hasOutdoor = tags.outdoor_seating === 'yes' || tags.outdoor_seating === 'limited'
  if (hasOutdoor) facilities.push('Outdoor Seating')

  if (tags.indoor_seating === 'yes') facilities.push('Indoor Seating')
  if (tags.air_conditioning === 'yes') facilities.push('Air Conditioning')
  if (tags.wheelchair === 'yes') facilities.push('Wheelchair Accessible')
  if (tags.takeaway === 'yes') facilities.push('Takeaway')
  if (tags.delivery === 'yes') facilities.push('Delivery')

  // Categories
  const categories: string[] = []
  const cuisine = tags.cuisine?.toLowerCase() || ''
  const isSpecialty =
    tags.shop === 'coffee' ||
    cuisine.includes('coffee') ||
    rawName.toLowerCase().includes('coffee') ||
    rawName.toLowerCase().includes('roasters')

  if (isSpecialty) categories.push('Specialty Coffee')
  if (hasWifi) categories.push('Work Friendly', 'Study Friendly')
  if (hasOutdoor) categories.push('Outdoor Space')
  if (categories.length === 0) categories.push('Local Cafe')

  // View type & food type
  const viewType = hasOutdoor ? 'Outdoor Garden' : 'Street View'
  const foodType = cuisine ? cuisine.replace(/_/g, ' ') : 'Coffee & Bites'

  // Optional rating (NEVER FABRICATED)
  let rating: number | undefined
  if (tags.stars) {
    const parsedStars = parseFloat(tags.stars)
    if (!isNaN(parsedStars) && parsedStars > 0 && parsedStars <= 5) {
      rating = parsedStars
    }
  } else if (tags.rating) {
    const parsedRating = parseFloat(tags.rating)
    if (!isNaN(parsedRating) && parsedRating > 0 && parsedRating <= 5) {
      rating = parsedRating
    }
  }

  // Price range if tags specify fee/price level
  let priceRange: PriceRange | undefined
  if (tags.fee === 'yes' || tags.fee === 'high') {
    priceRange = '$$$'
  } else if (tags.fee === 'no') {
    priceRange = '$'
  }

  // Construct description based on verified real data
  const descParts: string[] = []
  if (cuisine) descParts.push(`Serves ${cuisine.replace(/_/g, ' ')}.`)
  if (hasWifi) descParts.push('Equipped with WiFi for workspace use.')
  if (hasOutdoor) descParts.push('Offers outdoor seating.')
  if (tags.takeaway === 'yes') descParts.push('Takeaway available.')
  if (tags.opening_hours) descParts.push(`Operating hours: ${tags.opening_hours}`)

  const description =
    descParts.length > 0
      ? descParts.join(' ')
      : `Verified coffee space located at ${address}. Verified via OpenStreetMap.`

  const openingInfo = parseOpeningHours(tags.opening_hours)

  // Only use real photo if legitimately tagged in OpenStreetMap
  const realImage = tags.image || tags['image:0'] || undefined
  const images = realImage ? [realImage] : []

  return {
    id: `osm-${element.type}-${element.id}`,
    name: rawName,
    city,
    rating,
    priceRange,
    distance,
    description,
    categories,
    viewType,
    foodType,
    facilities,
    openingHours: tags.opening_hours || undefined,
    images,
    featured: isSpecialty && hasWifi,
    hiddenGem: !tags.brand && hasWifi,
    latitude: lat,
    longitude: lon,
    address,
    isOpen: openingInfo.isOpen,
    phone: tags.phone || tags['contact:phone'] || undefined,
    website: tags.website || tags['contact:website'] || undefined,
    cuisine: tags.cuisine || undefined,
    wheelchair: tags.wheelchair || undefined,
    outdoorSeating: hasOutdoor,
    indoorSeating: tags.indoor_seating === 'yes',
    takeaway: tags.takeaway === 'yes',
    delivery: tags.delivery === 'yes',
    internetAccess: hasWifi ? 'wlan' : undefined,
    source: 'OpenStreetMap',
    sourceUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`,
    osmId: element.id,
    osmType: element.type,
  }
}

// Remove duplicate cafes within 50m with identical or near-identical names
function deduplicateCafes(cafes: Cafe[]): Cafe[] {
  const unique: Cafe[] = []

  for (const cafe of cafes) {
    const isDuplicate = unique.some((existing) => {
      const sameName = existing.name.toLowerCase().trim() === cafe.name.toLowerCase().trim()
      const distKm = calculateHaversineDistance(
        existing.latitude,
        existing.longitude,
        cafe.latitude,
        cafe.longitude,
      )
      return sameName && distKm < 0.08
    })

    if (!isDuplicate) {
      unique.push(cafe)
    }
  }

  return unique
}

export async function fetchOsmCafes(
  lat: number,
  lon: number,
  radiusMeters = 3500,
  defaultCity?: string,
  signal?: AbortSignal,
): Promise<Cafe[]> {
  const cacheKey = `${CACHE_PREFIX}${lat.toFixed(3)}:${lon.toFixed(3)}:${radiusMeters}`

  // 1. Check local cache
  try {
      const cachedItem = localStorage.getItem(cacheKey)
      if (cachedItem) {
        const { timestamp, data } = JSON.parse(cachedItem)
        if (Date.now() - timestamp < CACHE_TTL_MS && Array.isArray(data)) {
          // Recompute isOpen dynamically against current local time
          return (data as Cafe[]).map((cafe) => ({
            ...cafe,
            isOpen:
              typeof cafe.openingHours === 'string'
                ? parseOpeningHours(cafe.openingHours).isOpen
                : cafe.isOpen,
          }))
        }
      }
  } catch {
    // Ignore cache read errors
  }

  const query = buildOverpassQuery(lat, lon, radiusMeters)
  let lastError: Error | null = null

  // 2. Try endpoints with automatic failover
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      })

      if (!response.ok) {
        throw new Error(`Overpass API returned status ${response.status}`)
      }

      const json: OverpassResponse = await response.json()
      if (!json || !Array.isArray(json.elements)) {
        throw new Error('Invalid Overpass JSON response')
      }

      const normalizedCafes = json.elements
        .map((el) => normalizeOsmCafe(el, lat, lon, defaultCity))
        .filter((c): c is Cafe => c !== null)

      const deduplicated = deduplicateCafes(normalizedCafes).sort(
        (a, b) => a.distance - b.distance,
      )

      // Save to cache
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ timestamp: Date.now(), data: deduplicated }),
        )
      } catch {
        // Cache quota exceeded or storage disabled
      }

      return deduplicated
    } catch (err: unknown) {
      if (signal?.aborted) {
        throw err
      }
      lastError = err instanceof Error ? err : new Error(String(err))
      console.warn(`Overpass endpoint ${endpoint} failed, trying next mirror:`, lastError.message)
    }
  }

  throw lastError || new Error('All Overpass API endpoints failed. Please try again.')
}

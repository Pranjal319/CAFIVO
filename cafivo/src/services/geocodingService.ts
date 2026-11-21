import type { GeocodingResult } from '../types/cafe'

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/search'
const USER_AGENT = 'CAFIVO-Cafe-Discovery/1.0 (OpenStreetMap integration; contact: info@cafivo.app)'
const CACHE_PREFIX = 'cafivo:geocode:'
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7 // 7 days

// Built-in fallback coordinates for major Indian metro hubs (zero-cost safety guarantee)
const PRESET_COORDINATES: Record<string, GeocodingResult> = {
  'noida sector 62': {
    displayName: 'Sector 62, Noida, Gautam Buddha Nagar, Uttar Pradesh, India',
    lat: 28.6169861,
    lon: 77.3735885,
    city: 'Noida',
    state: 'Uttar Pradesh',
    country: 'India',
  },
  noida: {
    displayName: 'Noida, Gautam Buddha Nagar, Uttar Pradesh, India',
    lat: 28.5355161,
    lon: 77.3910265,
    city: 'Noida',
    state: 'Uttar Pradesh',
    country: 'India',
  },
  delhi: {
    displayName: 'New Delhi, Delhi, India',
    lat: 28.6139,
    lon: 77.209,
    city: 'Delhi',
    state: 'Delhi',
    country: 'India',
  },
  'connaught place': {
    displayName: 'Connaught Place, New Delhi, Delhi, India',
    lat: 28.6328,
    lon: 77.2197,
    city: 'Delhi',
    state: 'Delhi',
    country: 'India',
  },
  bangalore: {
    displayName: 'Bengaluru, Karnataka, India',
    lat: 12.9716,
    lon: 77.5946,
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
  },
  bengaluru: {
    displayName: 'Bengaluru, Karnataka, India',
    lat: 12.9716,
    lon: 77.5946,
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
  },
  koramangala: {
    displayName: 'Koramangala, Bengaluru, Karnataka, India',
    lat: 12.9352,
    lon: 77.6245,
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
  },
  mumbai: {
    displayName: 'Mumbai, Maharashtra, India',
    lat: 19.076,
    lon: 72.8777,
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
  },
  bandra: {
    displayName: 'Bandra West, Mumbai, Maharashtra, India',
    lat: 19.0596,
    lon: 72.8295,
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
  },
  gurgaon: {
    displayName: 'Gurugram, Haryana, India',
    lat: 28.4595,
    lon: 77.0266,
    city: 'Gurgaon',
    state: 'Haryana',
    country: 'India',
  },
  gurugram: {
    displayName: 'Gurugram, Haryana, India',
    lat: 28.4595,
    lon: 77.0266,
    city: 'Gurgaon',
    state: 'Haryana',
    country: 'India',
  },
  pune: {
    displayName: 'Pune, Maharashtra, India',
    lat: 18.5204,
    lon: 73.8567,
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
  },
  hyderabad: {
    displayName: 'Hyderabad, Telangana, India',
    lat: 17.385,
    lon: 78.4867,
    city: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
  },
  chennai: {
    displayName: 'Chennai, Tamil Nadu, India',
    lat: 13.0827,
    lon: 80.2707,
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
  },
  kolkata: {
    displayName: 'Kolkata, West Bengal, India',
    lat: 22.5726,
    lon: 88.3639,
    city: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
  },
  jaipur: {
    displayName: 'Jaipur, Rajasthan, India',
    lat: 26.9124,
    lon: 75.7873,
    city: 'Jaipur',
    state: 'Rajasthan',
    country: 'India',
  },
  chandigarh: {
    displayName: 'Chandigarh, India',
    lat: 30.7333,
    lon: 76.7794,
    city: 'Chandigarh',
    state: 'Punjab / Haryana',
    country: 'India',
  },
}

let lastRequestTime = 0

// Throttle helper to respect Nominatim 1 req/sec policy
async function throttleNominatim(): Promise<void> {
  const now = Date.now()
  const timeSinceLast = now - lastRequestTime
  if (timeSinceLast < 1100) {
    await new Promise((resolve) => setTimeout(resolve, 1100 - timeSinceLast))
  }
  lastRequestTime = Date.now()
}

interface NominatimAddress {
  city?: string
  town?: string
  village?: string
  suburb?: string
  state?: string
  country?: string
}

interface NominatimItem {
  display_name: string
  lat: string
  lon: string
  address?: NominatimAddress
  boundingbox?: [string, string, string, string]
}

export async function geocodeLocation(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodingResult | null> {
  const cleanQuery = query.trim()
  if (!cleanQuery) return null

  const normalizedKey = cleanQuery.toLowerCase()

  // 1. Check in-memory preset matches
  if (PRESET_COORDINATES[normalizedKey]) {
    return PRESET_COORDINATES[normalizedKey]
  }

  // 2. Check LocalStorage cache
  try {
    const cachedItem = localStorage.getItem(`${CACHE_PREFIX}${normalizedKey}`)
    if (cachedItem) {
      const { timestamp, data } = JSON.parse(cachedItem)
      if (Date.now() - timestamp < CACHE_TTL_MS) {
        return data as GeocodingResult
      }
    }
  } catch {
    // Ignore localStorage errors
  }

  // 3. Query OpenStreetMap Nominatim with rate limiting
  try {
    await throttleNominatim()

    const url = new URL(NOMINATIM_BASE)
    url.searchParams.set('q', cleanQuery)
    url.searchParams.set('format', 'json')
    url.searchParams.set('addressdetails', '1')
    url.searchParams.set('limit', '3')

    const response = await fetch(url.toString(), {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
      },
      signal,
    })

    if (!response.ok) {
      throw new Error(`Nominatim error: ${response.status}`)
    }

    const items: NominatimItem[] = await response.json()
    if (!items || items.length === 0) {
      // Check partial match in presets
      for (const [key, preset] of Object.entries(PRESET_COORDINATES)) {
        if (normalizedKey.includes(key) || key.includes(normalizedKey)) {
          return preset
        }
      }
      return null
    }

    const first = items[0]
    const addr = first.address || {}
    const city = addr.city || addr.town || addr.village || addr.suburb || cleanQuery.split(',')[0]

    const result: GeocodingResult = {
      displayName: first.display_name,
      lat: parseFloat(first.lat),
      lon: parseFloat(first.lon),
      city,
      state: addr.state,
      country: addr.country,
      boundingBox: first.boundingbox
        ? [
            parseFloat(first.boundingbox[0]),
            parseFloat(first.boundingbox[1]),
            parseFloat(first.boundingbox[2]),
            parseFloat(first.boundingbox[3]),
          ]
        : undefined,
    }

    // Save to cache
    try {
      localStorage.setItem(
        `${CACHE_PREFIX}${normalizedKey}`,
        JSON.stringify({ timestamp: Date.now(), data: result }),
      )
    } catch {
      // Ignore cache write issues
    }

    return result
  } catch (err: unknown) {
    if (signal?.aborted) {
      throw err
    }

    // Fallback: check if query matches any known city presets
    for (const [key, preset] of Object.entries(PRESET_COORDINATES)) {
      if (normalizedKey.includes(key) || key.includes(normalizedKey)) {
        return preset
      }
    }

    console.warn('Geocoding service unavailable or rate limited, could not resolve:', cleanQuery)
    return null
  }
}

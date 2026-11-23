export type PriceRange = '$' | '$$' | '$$$' | '$$$$'

export type SortOption =
  | 'recommended'
  | 'rating'
  | 'distance'
  | 'price-low'
  | 'price-high'
  | 'featured'
  | 'name'
  | 'open-now'
  | 'completeness'

export interface CafeOpeningHour {
  day: string
  hours: string
}

export interface CafeReview {
  id: string
  author: string
  title: string
  rating: number
  date: string
  comment: string
  avatar: string
}

export interface Cafe {
  id: string
  name: string
  city: string
  rating?: number
  reviewCount?: number
  priceRange?: PriceRange
  averageCost?: number
  distance: number
  description: string
  categories: string[]
  viewType: string
  foodType: string
  facilities: string[]
  openingHours?: CafeOpeningHour[] | string
  images: string[] | readonly string[]
  featured: boolean
  hiddenGem: boolean
  latitude: number
  longitude: number
  address: string
  isOpen?: boolean
  popularDishes?: string[]
  phone?: string
  website?: string
  cuisine?: string
  wheelchair?: string
  outdoorSeating?: boolean
  indoorSeating?: boolean
  takeaway?: boolean
  delivery?: boolean
  internetAccess?: 'wlan' | 'yes' | 'no' | 'unknown'
  source?: 'OpenStreetMap' | 'Curated' | 'Community' | string
  sourceUrl?: string
  osmId?: string | number
  osmType?: 'node' | 'way' | 'relation'
}

export interface GeocodingResult {
  displayName: string
  lat: number
  lon: number
  city?: string
  state?: string
  country?: string
  boundingBox?: [number, number, number, number]
}

export interface LocationSearchState {
  query: string
  location?: GeocodingResult
  radiusMeters: number
  loading: boolean
  error: string | null
}

export interface CafeFilters {
  query: string
  city: string
  budget: PriceRange | 'All'
  distance: 'All' | '1' | '3' | '5' | '10'
  rating: 'All' | '4' | '4.5'
  foodType: string
  viewType: string
  facilities: string[]
  openNow: boolean
  instagramWorthy: boolean
  outdoorSeating: boolean
  studyFriendly: boolean
  workFriendly: boolean
  petFriendly: boolean
  sortBy: SortOption
  hiddenGemOnly: boolean
}

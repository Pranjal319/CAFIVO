import { describe, it, expect } from 'vitest'
import { filterCafes, sortCafes } from './cafeService'
import { calculateHaversineDistance } from './osmService'
import { getCafeCompleteness } from '../utils/cafeCompleteness'
import { initialFilters } from '../constants/filters'
import type { Cafe } from '../types/cafe'

const sampleCafes: Cafe[] = [
  {
    id: 'cafe-a',
    name: 'Alpha Roasters',
    city: 'Noida',
    distance: 2.5,
    description: 'Specialty coffee shop with WiFi and hours.',
    categories: ['Specialty Coffee', 'Work Friendly'],
    viewType: 'Street View',
    foodType: 'coffee',
    facilities: ['WiFi', 'Indoor Seating'],
    openingHours: 'Mo-Su 08:00-22:00',
    isOpen: true,
    phone: '+91-1234567890',
    website: 'https://alpha.example',
    images: [],
    featured: true,
    hiddenGem: true,
    latitude: 28.62,
    longitude: 77.37,
    address: 'Sector 62, Noida',
    indoorSeating: true,
    source: 'OpenStreetMap',
  },
  {
    id: 'cafe-b',
    name: 'Garden Brew',
    city: 'Noida',
    distance: 0.8,
    description: 'Patio cafe.',
    categories: ['Outdoor Space'],
    viewType: 'Outdoor Garden',
    foodType: 'Coffee & Bites',
    facilities: ['Outdoor Seating'],
    isOpen: false,
    outdoorSeating: true,
    images: [],
    featured: false,
    hiddenGem: false,
    latitude: 28.617,
    longitude: 77.374,
    address: 'Sector 63, Noida',
    source: 'OpenStreetMap',
  },
  {
    id: 'cafe-c',
    name: 'Basic Corner',
    city: 'Delhi',
    distance: 1.2,
    description: 'Simple neighborhood cafe.',
    categories: ['Local Cafe'],
    viewType: 'Street View',
    foodType: 'Coffee & Bites',
    facilities: [],
    images: [],
    featured: false,
    hiddenGem: false,
    latitude: 28.63,
    longitude: 77.22,
    address: 'Connaught Place, Delhi',
    source: 'OpenStreetMap',
  },
]

describe('calculateHaversineDistance', () => {
  it('computes zero for identical coordinates', () => {
    expect(calculateHaversineDistance(28.6169, 77.3735, 28.6169, 77.3735)).toBe(0)
  })

  it('computes reasonable km distance between Noida Sector 62 and Connaught Place', () => {
    const km = calculateHaversineDistance(28.6169, 77.3735, 28.6328, 77.2197)
    expect(km).toBeGreaterThan(13)
    expect(km).toBeLessThan(18)
  })
})

describe('getCafeCompleteness', () => {
  it('scores richer listings higher than minimal ones', () => {
    const rich = getCafeCompleteness(sampleCafes[0])
    const bare = getCafeCompleteness(sampleCafes[2])
    expect(rich.percent).toBeGreaterThan(bare.percent)
    expect(rich.totalCount).toBe(8)
  })
})

describe('filterCafes', () => {
  it('filters strictly to open now cafes', () => {
    const result = filterCafes(sampleCafes, { ...initialFilters, openNow: true })
    expect(result.map((c) => c.id)).toEqual(['cafe-a'])
  })

  it('filters by outdoor seating and work friendly attributes', () => {
    const outdoor = filterCafes(sampleCafes, { ...initialFilters, outdoorSeating: true })
    expect(outdoor.map((c) => c.id)).toEqual(['cafe-b'])

    const work = filterCafes(sampleCafes, { ...initialFilters, workFriendly: true })
    expect(work.map((c) => c.id)).toEqual(['cafe-a'])
  })

  it('filters by max distance and text query', () => {
    const close = filterCafes(sampleCafes, { ...initialFilters, distance: '1' })
    expect(close.map((c) => c.id)).toEqual(['cafe-b'])

    const byName = filterCafes(sampleCafes, { ...initialFilters, query: 'connaught' })
    expect(byName.map((c) => c.id)).toEqual(['cafe-c'])
  })
})

describe('sortCafes', () => {
  it('sorts by distance, open-now, name, and completeness', () => {
    expect(sortCafes(sampleCafes, 'distance').map((c) => c.id)).toEqual([
      'cafe-b',
      'cafe-c',
      'cafe-a',
    ])
    expect(sortCafes(sampleCafes, 'name').map((c) => c.name)).toEqual([
      'Alpha Roasters',
      'Basic Corner',
      'Garden Brew',
    ])
    expect(sortCafes(sampleCafes, 'open-now')[0].id).toBe('cafe-a')
    expect(sortCafes(sampleCafes, 'completeness')[0].id).toBe('cafe-a')
  })
})

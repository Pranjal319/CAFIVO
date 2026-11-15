import type { PriceRange, SortOption } from '../types/cafe'

export const budgetOptions: Array<{ label: string; value: PriceRange | 'All' }> = [
  { label: 'Any budget', value: 'All' },
  { label: '$', value: '$' },
  { label: '$$', value: '$$' },
  { label: '$$$', value: '$$$' },
  { label: '$$$$', value: '$$$$' },
]

export const distanceOptions: Array<{ label: string; value: 'All' | '1' | '3' | '5' | '10' }> = [
  { label: 'Any distance', value: 'All' },
  { label: 'Within 1 km', value: '1' },
  { label: 'Within 3 km', value: '3' },
  { label: 'Within 5 km', value: '5' },
  { label: 'Within 10 km', value: '10' },
]

export const ratingOptions: Array<{ label: string; value: 'All' | '4' | '4.5' }> = [
  { label: 'Any rating', value: 'All' },
  { label: '4.0+', value: '4' },
  { label: '4.5+', value: '4.5' },
]

export const sortOptions: Array<{ label: string; value: SortOption }> = [
  { label: 'Recommended', value: 'recommended' },
  { label: 'Nearest', value: 'distance' },
  { label: 'Name (A–Z)', value: 'name' },
  { label: 'Open now first', value: 'open-now' },
  { label: 'Most complete', value: 'completeness' },
]

export const filterToggles = [
  { key: 'openNow', label: 'Open now' },
  { key: 'instagramWorthy', label: 'Instagram worthy' },
  { key: 'outdoorSeating', label: 'Outdoor seating' },
  { key: 'studyFriendly', label: 'Study friendly' },
  { key: 'workFriendly', label: 'Work friendly' },
  { key: 'petFriendly', label: 'Pet friendly' },
] as const

export const initialFilters: import('../types/cafe').CafeFilters = {
  query: '',
  city: '',
  budget: 'All',
  distance: 'All',
  rating: 'All',
  foodType: '',
  viewType: '',
  facilities: [],
  openNow: false,
  instagramWorthy: false,
  outdoorSeating: false,
  studyFriendly: false,
  workFriendly: false,
  petFriendly: false,
  sortBy: 'recommended',
  hiddenGemOnly: false,
}


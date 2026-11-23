import type { Cafe } from '../types/cafe'

export interface CompletenessCheck {
  label: string
  verified: boolean
}

export function getCafeCompleteness(cafe: Cafe): {
  items: CompletenessCheck[]
  verifiedCount: number
  totalCount: number
  percent: number
} {
  const items: CompletenessCheck[] = [
    { label: 'Name and coordinates', verified: Boolean(cafe.name && cafe.latitude && cafe.longitude) },
    { label: 'Street address', verified: Boolean(cafe.address && cafe.address.trim()) },
    {
      label: 'Opening hours',
      verified: Boolean(
        typeof cafe.openingHours === 'string'
          ? cafe.openingHours.trim()
          : Array.isArray(cafe.openingHours) && cafe.openingHours.length > 0,
      ),
    },
    { label: 'Contact (phone or website)', verified: Boolean(cafe.phone || cafe.website) },
    { label: 'Amenity tags', verified: Boolean(cafe.facilities && cafe.facilities.length > 0) },
    { label: 'Seating availability', verified: Boolean(cafe.outdoorSeating || cafe.indoorSeating) },
    {
      label: 'Cuisine or specialty',
      verified: Boolean(cafe.cuisine || (cafe.popularDishes && cafe.popularDishes.length > 0)),
    },
    { label: 'Category tags', verified: Boolean(cafe.categories && cafe.categories.length > 0) },
  ]

  const verifiedCount = items.filter((i) => i.verified).length
  const totalCount = items.length
  const percent = Math.round((verifiedCount / totalCount) * 100)

  return { items, verifiedCount, totalCount, percent }
}

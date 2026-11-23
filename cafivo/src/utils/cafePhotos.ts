import type { Cafe } from '../types/cafe'

export const CAFE_PHOTO_SET = {
  work: '/cafes/work.jpg',
  espresso: '/cafes/espresso.jpg',
  garden: '/cafes/garden.jpg',
  rooftop: '/cafes/rooftop.jpg',
  hidden: '/cafes/hidden.jpg',
  brunch: '/cafes/brunch.jpg',
} as const

const ALL_PHOTOS = Object.values(CAFE_PHOTO_SET)

function hashString(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

/**
 * Returns a cafe's real photo when available, or a deterministic local editorial
 * photograph matched to the cafe's atmosphere so cards never render broken or blank.
 */
export function resolveCafePhoto(cafe: Cafe): { src: string; isRepresentative: boolean } {
  const realImage = (cafe.images || []).find(
    (img) => Boolean(img) && !img.includes('images.unsplash.com/photo-'),
  )
  if (realImage) {
    return { src: realImage, isRepresentative: false }
  }

  const text = [
    cafe.name,
    cafe.viewType,
    cafe.foodType,
    ...(cafe.categories || []),
    ...(cafe.facilities || []),
  ]
    .join(' ')
    .toLowerCase()

  if (text.includes('rooftop') || text.includes('terrace') || text.includes('sky')) {
    return { src: CAFE_PHOTO_SET.rooftop, isRepresentative: true }
  }
  if (text.includes('outdoor') || text.includes('garden') || text.includes('patio')) {
    return { src: CAFE_PHOTO_SET.garden, isRepresentative: true }
  }
  if (text.includes('brunch') || text.includes('bakery') || text.includes('breakfast') || text.includes('bistro')) {
    return { src: CAFE_PHOTO_SET.brunch, isRepresentative: true }
  }
  if (text.includes('hidden') || text.includes('book') || text.includes('quiet') || text.includes('cozy')) {
    return { src: CAFE_PHOTO_SET.hidden, isRepresentative: true }
  }
  if (text.includes('specialty') || text.includes('roaster') || text.includes('espresso')) {
    return { src: CAFE_PHOTO_SET.espresso, isRepresentative: true }
  }
  if (text.includes('work') || text.includes('study') || text.includes('wifi')) {
    return { src: CAFE_PHOTO_SET.work, isRepresentative: true }
  }

  const idx = hashString(cafe.id || cafe.name) % ALL_PHOTOS.length
  return { src: ALL_PHOTOS[idx], isRepresentative: true }
}

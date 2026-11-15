export const navigationLinks = [
  { label: 'Explore', href: '/explore' },
  { label: 'Hidden Gems', href: '/explore?hiddenGem=1' },
  { label: 'Nearby', href: '/explore?sort=distance' },
  { label: 'Saved', href: '/favorites' },
  { label: 'About', href: '/#about' },
] as const

export const mobileNavigationLinks = [
  { label: 'Home', href: '/' },
  { label: 'Explore', href: '/explore' },
  { label: 'Hidden Gems', href: '/explore?hiddenGem=1' },
  { label: 'Nearby', href: '/explore?sort=distance' },
  { label: 'Favorites', href: '/favorites' },
  { label: 'Profile', href: '/profile' },
] as const

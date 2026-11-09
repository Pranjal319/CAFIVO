import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X, MapPin, Coffee, ArrowRight, Laptop, Sun, Sparkles, Clock } from 'lucide-react'
import { getAllRegisteredCafes, searchSuggestions, filterCafes } from '../../services/cafeService'
import { POPULAR_HUBS } from '../../constants/cities'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { initialFilters } from '../../constants/filters'
import { resolveCafePhoto } from '../../utils/cafePhotos'

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
}

const quickFilters = [
  { label: 'Work friendly', href: '/explore?workFriendly=1', icon: Laptop },
  { label: 'Outdoor seating', href: '/explore?outdoorSeating=1', icon: Sun },
  { label: 'Open now', href: '/explore?openNow=1', icon: Clock },
  { label: 'Hidden gems', href: '/explore?hiddenGem=1', icon: Sparkles },
  { label: 'Nearest first', href: '/explore?sort=distance', icon: MapPin },
  { label: 'All cafes', href: '/explore', icon: Coffee },
]

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebouncedValue(query, 180)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const handleClose = useCallback(() => {
    setQuery('')
    onClose()
  }, [onClose])

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, handleClose])

  if (!isOpen) return null

  const registeredCafes = getAllRegisteredCafes()
  const cafeSuggestions = searchSuggestions(registeredCafes, debouncedQuery)
  const locationMatches = POPULAR_HUBS.filter(
    (hub) =>
      hub.name.toLowerCase().includes(debouncedQuery.toLowerCase()) ||
      hub.query.toLowerCase().includes(debouncedQuery.toLowerCase()),
  )

  const matchingCafes = debouncedQuery.trim()
    ? filterCafes(registeredCafes, { ...initialFilters, query: debouncedQuery }).slice(0, 5)
    : []

  const goToLocation = (text: string) => {
    handleClose()
    navigate(`/explore?location=${encodeURIComponent(text)}`)
  }

  const goToCafe = (id: string) => {
    handleClose()
    navigate(`/cafe/${id}`)
  }

  const goToHref = (href: string) => {
    handleClose()
    navigate(href)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search cafes"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-sm animate-enter"
    >
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-strong">
        <div className="flex items-center gap-3 border-b border-border px-4 h-14">
          <Search className="h-4 w-4 text-text-subtle shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                goToLocation(query.trim())
              }
            }}
            placeholder="Search a neighborhood, city, or cafe name"
            className="w-full bg-transparent text-sm text-text placeholder:text-text-subtle focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="text-text-subtle hover:text-text p-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-text-subtle">
              Esc
            </kbd>
          )}

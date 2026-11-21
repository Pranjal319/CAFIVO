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
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-5">
          {debouncedQuery && locationMatches.length > 0 ? (
            <div>
              <p className="text-xs text-text-subtle mb-2">Places</p>
              <div className="flex flex-wrap gap-2">
                {locationMatches.slice(0, 5).map((hub) => (
                  <button
                    key={hub.query}
                    type="button"
                    onClick={() => goToLocation(hub.query)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-text hover:border-text-subtle/40 transition-colors cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-text-subtle" />
                    {hub.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {matchingCafes.length > 0 ? (
            <div>
              <p className="text-xs text-text-subtle mb-2">
                Cached cafes ({matchingCafes.length})
              </p>
              <div className="space-y-1">
                {matchingCafes.map((cafe) => {
                  const photo = resolveCafePhoto(cafe).src
                  const meta = [cafe.city, cafe.foodType, cafe.priceRange].filter(Boolean).join(' · ')
                  return (
                    <button
                      key={cafe.id}
                      type="button"
                      onClick={() => goToCafe(cafe.id)}
                      className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface-muted transition-colors group cursor-pointer"
                    >
                      <img
                        src={photo}
                        alt=""
                        className="h-11 w-11 rounded-lg object-cover border border-border shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-text truncate">{cafe.name}</h4>
                        <p className="text-xs text-text-muted truncate">{meta}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-text-subtle group-hover:text-text transition-colors shrink-0" />
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {debouncedQuery && matchingCafes.length === 0 && cafeSuggestions.length > 0 ? (
            <div>
              <p className="text-xs text-text-subtle mb-2">Suggestions</p>
              <div className="flex flex-wrap gap-2">
                {cafeSuggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => goToLocation(item)}
                    className="rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs text-text hover:border-text-subtle/40 cursor-pointer"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {!debouncedQuery ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-text-subtle mb-2">Quick filters</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {quickFilters.map(({ label, href, icon: Icon }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => goToHref(href)}
                      className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-muted/60 px-3 py-2.5 text-left text-xs font-medium text-text hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      <Icon className="h-4 w-4 text-text-muted shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-text-subtle mb-2">Popular areas</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_HUBS.slice(0, 6).map((hub) => (
                    <button
                      key={hub.name}
                      type="button"
                      onClick={() => goToLocation(hub.query)}
                      className="rounded-lg border border-border px-2.5 py-1 text-xs text-text-muted hover:text-text hover:bg-surface-muted transition-colors cursor-pointer"
                    >
                      {hub.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {query.trim() ? (
            <div className="pt-3 border-t border-border flex justify-end">
              <button
                type="button"
                onClick={() => goToLocation(query.trim())}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline cursor-pointer"
              >
                Search cafes near &ldquo;{query.trim()}&rdquo;
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

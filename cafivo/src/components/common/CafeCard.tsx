import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MapPin, ArrowUpRight, Star } from 'lucide-react'
import type { Cafe } from '../../types/cafe'
import { useFavorites } from '../../context/FavoritesContext'
import { resolveCafePhoto, CAFE_PHOTO_SET } from '../../utils/cafePhotos'
import { cn } from '../../utils/cn'

interface CafeCardProps {
  cafe: Cafe
  className?: string
  layout?: 'grid' | 'list'
  isHighlighted?: boolean
  onHover?: (hovered: boolean) => void
  onFavoriteClick?: (cafe: Cafe) => void
}

export function CafeCard({
  cafe,
  className,
  layout = 'grid',
  isHighlighted = false,
  onHover,
  onFavoriteClick,
}: CafeCardProps) {
  const { isFavorite, toggleFavorite } = useFavorites()
  const [imageError, setImageError] = useState(false)
  const isFav = isFavorite(cafe.id)

  const resolved = resolveCafePhoto(cafe)
  const displayImage = imageError ? CAFE_PHOTO_SET.espresso : resolved.src

  const handleFavorite = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (onFavoriteClick) {
      onFavoriteClick(cafe)
    } else {
      toggleFavorite(cafe.id)
    }
  }

  const factualBadges: string[] = []
  if (cafe.facilities.includes('WiFi') || cafe.internetAccess === 'wlan' || cafe.internetAccess === 'yes') {
    factualBadges.push('WiFi')
  }
  if (cafe.outdoorSeating || cafe.facilities.includes('Outdoor Seating')) {
    factualBadges.push('Outdoor')
  }
  if (cafe.takeaway) {
    factualBadges.push('Takeaway')
  } else if (cafe.facilities.includes('Air Conditioning')) {
    factualBadges.push('AC')
  } else if (cafe.categories?.[0]) {
    factualBadges.push(cafe.categories[0])
  }

  const statusText =
    cafe.isOpen === true ? 'Open now' : cafe.isOpen === false ? 'Closed' : null

  if (layout === 'list') {
    return (
      <article
        onMouseEnter={() => onHover?.(true)}
        onMouseLeave={() => onHover?.(false)}
        className={cn(
          'group relative flex flex-col sm:flex-row overflow-hidden rounded-2xl border border-border bg-surface transition-[border-color,box-shadow,transform] duration-200 hover:border-accent/45 hover:shadow-medium',
          isHighlighted && 'border-accent ring-1 ring-accent/50 shadow-medium',
          className,
        )}
      >
        <Link
          to={`/cafe/${cafe.id}`}
          className="relative aspect-[16/10] sm:aspect-auto w-full sm:w-48 shrink-0 overflow-hidden bg-surface-muted block"
        >
          <img
            src={displayImage}
            alt={cafe.name}
            onError={() => setImageError(true)}
            className="h-full w-full min-h-[140px] object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
        </Link>

        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-text-subtle mb-1">
                {statusText ? (
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 font-medium',
                      cafe.isOpen ? 'text-success' : 'text-danger',
                    )}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        cafe.isOpen ? 'bg-success' : 'bg-danger',
                      )}
                    />
                    {statusText}
                  </span>
                ) : (
                  <span>{cafe.source || 'OpenStreetMap'}</span>
                )}
                <span>·</span>
                <span className="font-mono tabular-nums">{cafe.distance.toFixed(1)} km</span>
              </div>

              <Link to={`/cafe/${cafe.id}`} className="focus:outline-none">
                <h3 className="font-display text-lg font-semibold text-text group-hover:text-accent transition-colors truncate">
                  {cafe.name}
                </h3>
              </Link>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-text-muted truncate">
                <MapPin className="h-3.5 w-3.5 text-accent/80 shrink-0" />
                <span className="truncate">{cafe.address || cafe.city}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {cafe.rating !== undefined ? (
                <span className="inline-flex items-center gap-1 rounded-lg border border-accent/25 bg-accent/10 px-2 py-0.5 font-mono text-xs font-semibold text-accent tabular-nums">
                  <Star className="h-3 w-3 fill-accent" />
                  {cafe.rating.toFixed(1)}
                </span>
              ) : null}
              <button
                type="button"
                onClick={handleFavorite}
                aria-label={isFav ? `Remove ${cafe.name} from saved` : `Save ${cafe.name}`}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-xl border border-border transition-colors cursor-pointer',
                  isFav
                    ? 'border-accent/50 bg-accent text-accent-foreground'
                    : 'bg-surface-muted text-text-subtle hover:text-text',
                )}
              >
                <Heart className={cn('h-4 w-4 stroke-[1.75]', isFav && 'fill-current')} />
              </button>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {factualBadges.slice(0, 3).map((badge) => (
                <span
                  key={badge}
                  className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] text-text-muted"
                >
                  {badge}
                </span>
              ))}
            </div>

            <Link
              to={`/cafe/${cafe.id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-text hover:text-accent transition-colors shrink-0"
            >
              Details <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-[border-color,box-shadow,transform] duration-250 hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-[0_14px_32px_-12px_rgba(0,0,0,0.42)]',
        isHighlighted && 'border-accent ring-1 ring-accent/50 shadow-medium',
        className,
      )}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted">
        <Link to={`/cafe/${cafe.id}`} className="block h-full w-full">
          <img
            src={displayImage}
            alt={cafe.name}
            title={resolved.isRepresentative ? 'Representative atmosphere photo' : cafe.name}
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-black/20 pointer-events-none" />
        </Link>

        {/* Top-left status badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
          {statusText ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  cafe.isOpen ? 'bg-emerald-400' : 'bg-rose-400',
                )}
              />
              {statusText}
            </span>
          ) : cafe.hiddenGem ? (
            <span className="rounded-full border border-amber-300/30 bg-black/55 px-2.5 py-1 text-[11px] font-medium text-amber-200 backdrop-blur-md">
              Hidden gem
            </span>
          ) : null}
        </div>

        {/* Save button */}
        <button
          type="button"
          onClick={handleFavorite}
          aria-label={isFav ? `Remove ${cafe.name} from saved` : `Save ${cafe.name}`}
          className={cn(
            'absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-150 cursor-pointer active:scale-90',
            isFav
              ? 'border-accent bg-accent text-accent-foreground'
              : 'border-white/20 bg-black/45 text-white hover:bg-black/70',
          )}
        >
          <Heart className={cn('h-4 w-4 stroke-[1.8]', isFav && 'fill-current')} />
        </button>

        {/* Bottom-right distance pill over photo */}
        <div className="absolute bottom-3 right-3 pointer-events-none">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 font-mono text-[11px] text-white backdrop-blur-md tabular-nums">
            <MapPin className="h-3 w-3 text-[#e09c6c]" />
            {cafe.distance.toFixed(1)} km
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/cafe/${cafe.id}`} className="flex-1 min-w-0 focus:outline-none">
            <h3 className="font-display text-base font-semibold text-text group-hover:text-accent transition-colors truncate">
              {cafe.name}
            </h3>
          </Link>
          {cafe.rating !== undefined ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-accent/25 bg-accent/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-accent tabular-nums shrink-0">
              <Star className="h-3 w-3 fill-accent" />
              {cafe.rating.toFixed(1)}
            </span>
          ) : null}
        </div>

        <p className="mt-1 flex items-center gap-1 text-xs text-text-muted truncate">
          <MapPin className="h-3.5 w-3.5 text-text-subtle shrink-0" />
          <span className="truncate">{cafe.address || cafe.city}</span>
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 min-h-[24px]">
          {factualBadges.slice(0, 3).map((badge) => (
            <span
              key={badge}
              className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-[11px] text-text-muted"
            >
              {badge}
            </span>
          ))}
        </div>

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
          <span className="text-text-subtle truncate">{cafe.city}</span>
          <Link
            to={`/cafe/${cafe.id}`}
            className="inline-flex items-center gap-1 font-semibold text-text hover:text-accent transition-colors"
          >
            View cafe <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </article>
  )
}

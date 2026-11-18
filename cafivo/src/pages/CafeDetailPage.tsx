import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Star,
  MapPin,
  Heart,
  Sparkles,
  Clock,
  Coffee,
  Wifi,
  Share2,
  Check,
  Navigation,
  MessageSquarePlus,
  ArrowLeft,
  Calendar,
  Globe,
  Phone,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Laptop,
  X,
  Volume2,
  Zap,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { getCafeById } from '../services/cafeService'
import { askAboutSingleCafe } from '../services/aiService'
import { useFavorites } from '../context/FavoritesContext'
import { parseOpeningHours } from '../utils/openingHours'
import { getCafeCompleteness } from '../utils/cafeCompleteness'
import { resolveCafePhoto } from '../utils/cafePhotos'
import { Button } from '../components/ui/Button'
import { InteractiveMap } from '../components/common/InteractiveMap'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import type { CafeReview } from '../types/cafe'

function loadReviewsForCafe(cafeId: string | undefined): CafeReview[] {
  if (!cafeId) return []
  try {
    const stored = localStorage.getItem(`cafivo:reviews:${cafeId}`)
    return stored ? JSON.parse(stored) : []
  } catch {
    return []
  }
}

export function CafeDetailPage() {
  const { id } = useParams<{ id: string }>()
  return <CafeDetailContent key={id} id={id} />
}

function CafeDetailContent({ id }: { id: string | undefined }) {
  const navigate = useNavigate()
  const cafe = id ? getCafeById(id) : undefined

  useDocumentTitle(cafe ? `${cafe.name} — Cafivo` : 'Cafe Not Found · Cafivo')

  const { isFavorite, toggleFavorite, isVisited, toggleVisited, recordRecent } = useFavorites()
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [userReviews, setUserReviews] = useState<CafeReview[]>(() => loadReviewsForCafe(id))

  const [copiedAddress, setCopiedAddress] = useState(false)
  const [shared, setShared] = useState(false)
  const [isReviewFormOpen, setIsReviewFormOpen] = useState(false)
  const [isSourceInfoOpen, setIsSourceInfoOpen] = useState(false)

  const [newAuthor, setNewAuthor] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newRating, setNewRating] = useState(5)
  const [newComment, setNewComment] = useState('')
  const [reviewError, setReviewError] = useState('')

  const [isAiModalOpen, setIsAiModalOpen] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiAnswer, setAiAnswer] = useState<{ text: string; source: string } | null>(null)
  const [aiLoading, setAiLoading] = useState(false)

  useEffect(() => {
    if (cafe) {
      recordRecent(cafe.id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cafe?.id])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false)
        setIsAiModalOpen(false)
        setIsReviewFormOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (!cafe) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-text-muted">
          <Coffee className="h-5 w-5 stroke-[1.5]" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-medium text-text">Cafe not found</h1>
          <p className="text-sm text-text-muted leading-relaxed">
            This listing is not cached in your current session. Run a search in Explore to reload nearby OpenStreetMap data.
          </p>
        </div>
        <div className="pt-2">
          <Button onClick={() => navigate('/explore')}>Back to explore</Button>
        </div>
      </div>
    )
  }

  const fav = isFavorite(cafe.id)
  const visited = isVisited(cafe.id)

  const legitimateImages = (cafe.images || []).filter(
    (img) => img && !img.includes('images.unsplash.com/photo-'),
  )
  const fallbackPhoto = resolveCafePhoto(cafe)
  const activeImage = legitimateImages[activeImageIndex] || legitimateImages[0] || fallbackPhoto.src
  const isRepresentativePhoto = legitimateImages.length === 0 && fallbackPhoto.isRepresentative

  const completeness = getCafeCompleteness(cafe)
  const parsedHours =
    typeof cafe.openingHours === 'string' ? parseOpeningHours(cafe.openingHours) : null
  const scheduleRows = parsedHours?.schedule?.length
    ? parsedHours.schedule
    : Array.isArray(cafe.openingHours)
      ? cafe.openingHours
      : []
  const todayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date())

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(`${cafe.name}, ${cafe.address}`)
    setCopiedAddress(true)
    setTimeout(() => setCopiedAddress(false), 2000)
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: cafe.name, url: window.location.href }).catch(() => {})
    } else {
      navigator.clipboard.writeText(window.location.href)
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    }
  }

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault()
    setReviewError('')
    if (!newAuthor.trim() || !newComment.trim()) {
      setReviewError('Name and note are required.')
      return
    }

    const added: CafeReview = {
      id: `rev-${Date.now()}`,
      author: newAuthor.trim(),
      title: newTitle.trim(),
      rating: Number(newRating),
      date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date()),
      comment: newComment.trim(),
      avatar: newAuthor.trim().charAt(0).toUpperCase(),
    }

    const updated = [added, ...userReviews]
    setUserReviews(updated)
    try {
      localStorage.setItem(`cafivo:reviews:${cafe.id}`, JSON.stringify(updated))
    } catch {
      // Ignore quota errors
    }

    setNewAuthor('')
    setNewTitle('')
    setNewRating(5)
    setNewComment('')
    setIsReviewFormOpen(false)
  }

  const handleDeleteReview = (reviewId: string) => {
    const updated = userReviews.filter((r) => r.id !== reviewId)
    setUserReviews(updated)
    try {
      localStorage.setItem(`cafivo:reviews:${cafe.id}`, JSON.stringify(updated))
    } catch {
      // Ignore errors
    }
  }

  const handleAiQuestion = async (promptText: string) => {
    setAiLoading(true)
    setAiPrompt(promptText)
    try {
      const res = await askAboutSingleCafe(cafe, promptText)
      setAiAnswer({ text: res.answer, source: res.sourceNote })
    } catch {
      setAiAnswer({ text: 'Unable to answer right now. Please try again.', source: 'Unavailable' })
    } finally {
      setAiLoading(false)
    }
  }

  const openStatus =
    parsedHours?.isOpen !== undefined ? parsedHours.isOpen : cafe.isOpen

  return (
    <div className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1200px] py-6 sm:py-8 space-y-8">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-text-muted">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/explore'))}
            className="inline-flex items-center gap-1.5 font-medium text-text hover:text-accent transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <span className="text-text-subtle">/</span>
          <Link to={`/explore?location=${encodeURIComponent(cafe.city)}`} className="hover:text-text">
            {cafe.city}
          </Link>
          <span className="text-text-subtle">/</span>
          <span className="text-text truncate max-w-[180px] sm:max-w-xs">{cafe.name}</span>
        </nav>

        <span className="inline-flex items-center gap-1.5 text-xs text-text-subtle">
          <ShieldCheck className="h-3.5 w-3.5 text-success" />
          {cafe.source === 'Community' ? 'Community listing' : 'OpenStreetMap record'}
        </span>
      </div>

      {/* Hero Photo */}
      <div className="space-y-3">
        <div className="relative aspect-[16/9] sm:aspect-[21/9] max-h-[460px] w-full overflow-hidden rounded-2xl border border-border bg-surface-muted shadow-medium">
          <img
            src={activeImage}
            alt={cafe.name}
            onClick={() => setLightboxOpen(true)}
            className="h-full w-full object-cover cursor-zoom-in transition-transform duration-500 hover:scale-[1.02]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          {isRepresentativePhoto ? (
            <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] text-white/85 backdrop-blur-md">
              Representative cafe photography
            </span>
          ) : null}
        </div>

        {legitimateImages.length > 1 ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {legitimateImages.map((img, idx) => (
              <button
                key={img}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border cursor-pointer ${
                  idx === activeImageIndex ? 'border-accent' : 'border-border opacity-60 hover:opacity-100'
                }`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Title & Primary Actions */}
      <div className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              {openStatus === true ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  {parsedHours?.statusLabel || 'Open now'}
                </span>
              ) : openStatus === false ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-danger">
                  <span className="h-1.5 w-1.5 rounded-full bg-danger" />
                  {parsedHours?.statusLabel || 'Closed'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-text-subtle">
                  <Clock className="h-3.5 w-3.5" /> Hours unlisted
                </span>
              )}

              <span className="text-text-subtle">·</span>
              <span className="font-mono text-text-muted tabular-nums">
                {cafe.distance.toFixed(1)} km away
              </span>
              <span className="text-text-subtle">·</span>
              <span className="text-text-muted">{cafe.city}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-medium text-text tracking-tight">
              {cafe.name}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
              <MapPin className="h-4 w-4 text-text-subtle shrink-0" />
              <span>{cafe.address}</span>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="text-xs font-medium text-accent hover:underline cursor-pointer"
              >
                {copiedAddress ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 rounded-xl border border-border bg-surface px-4 py-3">
            <div>
              <p className="text-[11px] text-text-subtle">Rating</p>
              <p className="mt-0.5 font-mono text-sm font-medium text-text tabular-nums">
                {cafe.rating !== undefined ? `${cafe.rating.toFixed(1)} / 5.0` : 'Unrated'}
              </p>
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <p className="text-[11px] text-text-subtle">Data score</p>
              <p className="mt-0.5 font-mono text-sm font-medium text-text tabular-nums">
                {completeness.percent}%
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${cafe.latitude},${cafe.longitude}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <Navigation className="h-3.5 w-3.5" /> Directions
          </a>

          <Button
            variant={fav ? 'primary' : 'outline'}
            size="sm"
            className={fav ? 'bg-accent text-accent-foreground border-accent' : ''}
            onClick={() => toggleFavorite(cafe.id)}
          >
            <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
            {fav ? 'Saved' : 'Save'}
          </Button>

          <Button
            variant="outline"
            size="sm"
            className={visited ? 'border-success/40 bg-success/10 text-success' : ''}
            onClick={() => toggleVisited(cafe.id)}
          >
            <Check className="h-3.5 w-3.5" />
            {visited ? 'Visited' : 'Mark visited'}
          </Button>

          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="h-3.5 w-3.5" />
            {shared ? 'Link copied' : 'Share'}
          </Button>

          {cafe.website ? (
            <a
              href={cafe.website.startsWith('http') ? cafe.website : `https://${cafe.website}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              <Globe className="h-3.5 w-3.5 text-text-muted" /> Website
            </a>
          ) : null}

          {cafe.phone ? (
            <a
              href={`tel:${cafe.phone}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              <Phone className="h-3.5 w-3.5 text-text-muted" /> Call
            </a>
          ) : null}

          <button
            type="button"
            onClick={() => setIsAiModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent/30 bg-accent/10 px-3.5 text-xs font-medium text-accent hover:bg-accent/15 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" /> Ask about this cafe
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Overview */}
          <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-text">About</h2>
            <p className="text-sm text-text-muted leading-relaxed">
              {cafe.description?.trim()
                ? cafe.description
                : 'No description is recorded in the available place data.'}
            </p>

            {(cafe.cuisine || (cafe.popularDishes && cafe.popularDishes.length > 0)) ? (
              <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
                {cafe.cuisine ? (
                  <div className="rounded-lg border border-border bg-surface-muted p-3">
                    <p className="text-xs text-text-subtle">Cuisine</p>
                    <p className="mt-0.5 text-sm font-medium text-text capitalize">
                      {cafe.cuisine.replace(/_/g, ' ')}
                    </p>
                  </div>
                ) : null}
                {cafe.popularDishes?.map((dish) => (
                  <div key={dish} className="rounded-lg border border-border bg-surface-muted p-3">
                    <p className="text-xs text-text-subtle">Specialty</p>
                    <p className="mt-0.5 text-sm font-medium text-text">{dish}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* Verified Amenities */}
          <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-text">Verified amenities</h2>
            {cafe.facilities.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {cafe.facilities.map((facility) => (
                  <div
                    key={facility}
                    className="flex items-center gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2.5 text-xs font-medium text-text"
                  >
                    <Check className="h-3.5 w-3.5 text-success shrink-0" />
                    <span>{facility}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-border bg-surface-muted p-4 text-xs text-text-muted">
                No specific amenity tags are recorded for this listing yet.
              </p>
            )}
          </section>

          {/* Work setup */}
          <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
            <div>
              <h2 className="font-display text-xl font-medium text-text flex items-center gap-2">
                <Laptop className="h-4 w-4 text-text-muted" /> Work setup
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                Unlisted fields stay unmarked rather than guessed.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                {
                  icon: Wifi,
                  label: 'WiFi',
                  value: cafe.facilities.includes('WiFi') ? 'Verified' : 'Not listed',
                  verified: cafe.facilities.includes('WiFi'),
                },
                {
                  icon: Zap,
                  label: 'Power outlets',
                  value: 'Not listed',
                  verified: false,
                },
                {
                  icon: Volume2,
                  label: 'Noise level',
                  value: 'Not listed',
                  verified: false,
                },
                {
                  icon: Coffee,
                  label: 'Indoor seating',
                  value:
                    cafe.indoorSeating || cafe.facilities.includes('Indoor Seating')
                      ? 'Verified'
                      : 'Not listed',
                  verified: Boolean(
                    cafe.indoorSeating || cafe.facilities.includes('Indoor Seating'),
                  ),
                },
              ].map((row) => {
                const Icon = row.icon
                return (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface-muted px-3.5 py-3 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 text-text">
                      <Icon className="h-3.5 w-3.5 text-text-subtle" />
                      {row.label}
                    </span>
                    <span className={row.verified ? 'font-medium text-success' : 'text-text-subtle'}>
                      {row.value}
                    </span>
                  </div>
                )
              })}
            </div>
          </section>

          {/* Community Notes */}
          <section className="rounded-xl border border-border bg-surface p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-medium text-text">
                  Personal notes ({userReviews.length})
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Stored locally in your browser on this device.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsReviewFormOpen((prev) => !prev)}
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                {isReviewFormOpen ? 'Cancel' : 'Write a note'}
              </Button>
            </div>

            {isReviewFormOpen ? (
              <form
                onSubmit={handleAddReview}
                className="rounded-xl border border-border bg-surface-muted p-4 space-y-3"
              >
                {reviewError ? (
                  <p className="text-xs text-danger">{reviewError}</p>
                ) : null}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="rev-author" className="block text-xs text-text-muted mb-1">
                      Name
                    </label>
                    <input
                      id="rev-author"
                      required
                      value={newAuthor}
                      onChange={(e) => setNewAuthor(e.target.value)}
                      placeholder="Maya R."
                      className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-text focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="rev-title" className="block text-xs text-text-muted mb-1">
                      Headline (optional)
                    </label>
                    <input
                      id="rev-title"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Calm morning seating"
                      className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-xs text-text focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="rev-rating" className="block text-xs text-text-muted mb-1">
                    Rating
                  </label>
                  <select
                    id="rev-rating"
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                    className="h-9 rounded-lg border border-border bg-surface px-3 text-xs text-text focus:border-accent focus:outline-none"
                  >
                    <option value={5}>5 / 5</option>
                    <option value={4}>4 / 5</option>
                    <option value={3}>3 / 5</option>
                    <option value={2}>2 / 5</option>
                    <option value={1}>1 / 5</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="rev-comment" className="block text-xs text-text-muted mb-1">
                    Note
                  </label>
                  <textarea
                    id="rev-comment"
                    required
                    rows={3}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Seating comfort, plugs, noise, coffee quality"
                    className="w-full rounded-lg border border-border bg-surface p-3 text-xs text-text focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setIsReviewFormOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm">
                    Save note
                  </Button>
                </div>
              </form>
            ) : null}

            {userReviews.length > 0 ? (
              <div className="space-y-3">
                {userReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-border bg-surface-muted p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-surface text-xs font-medium text-text">
                          {rev.avatar}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-text">{rev.author}</p>
                          <p className="text-[11px] text-text-subtle">{rev.date}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-text tabular-nums">
                          <Star className="h-3 w-3 text-accent fill-accent" />
                          {rev.rating}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          aria-label="Delete note"
                          className="text-text-subtle hover:text-danger p-1 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {rev.title ? <p className="text-xs font-medium text-text">{rev.title}</p> : null}
                    <p className="text-xs text-text-muted leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-subtle py-4 text-center">
                No personal notes recorded for this cafe yet.
              </p>
            )}
          </section>

          {/* Source Info */}
          <section className="rounded-xl border border-border bg-surface p-5">
            <button
              type="button"
              onClick={() => setIsSourceInfoOpen((prev) => !prev)}
              className="flex w-full items-center justify-between text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 text-sm font-medium text-text">
                <ShieldCheck className="h-4 w-4 text-success" />
                Source metadata
              </span>
              {isSourceInfoOpen ? (
                <ChevronUp className="h-4 w-4 text-text-muted" />
              ) : (
                <ChevronDown className="h-4 w-4 text-text-muted" />
              )}
            </button>

            {isSourceInfoOpen ? (
              <div className="mt-4 pt-4 border-t border-border space-y-3 text-xs text-text-muted">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-text-subtle">Provider:</span>{' '}
                    {cafe.source || 'OpenStreetMap'}
                  </div>
                  <div className="font-mono">
                    <span className="font-sans text-text-subtle">ID:</span> {cafe.osmId || cafe.id}
                  </div>
                  <div className="font-mono tabular-nums">
                    <span className="font-sans text-text-subtle">Coords:</span>{' '}
                    {cafe.latitude.toFixed(5)}, {cafe.longitude.toFixed(5)}
                  </div>
                  <div>
                    <span className="text-text-subtle">Type:</span> {cafe.osmType || 'community'}
                  </div>
                </div>
                {cafe.sourceUrl ? (
                  <a
                    href={cafe.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> View on OpenStreetMap
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Opening Hours */}
          <div className="rounded-xl border border-border bg-surface p-5 space-y-4">
            <h3 className="font-display text-base font-medium text-text flex items-center gap-2">
              <Calendar className="h-4 w-4 text-text-muted" /> Opening hours
            </h3>

            {scheduleRows.length > 0 ? (
              <div className="divide-y divide-border text-xs">
                {scheduleRows.map((item) => {
                  const isToday = item.day.toLowerCase().startsWith(todayName.toLowerCase().slice(0, 3))
                  return (
                    <div
                      key={item.day}
                      className={`flex justify-between items-center py-2 ${
                        isToday ? 'text-accent font-medium' : 'text-text-muted'
                      }`}
                    >
                      <span>{item.day}</span>
                      <span className="font-mono text-[11px] tabular-nums">{item.hours}</span>
                    </div>
                  )
                })}
              </div>
            ) : typeof cafe.openingHours === 'string' && cafe.openingHours.trim() ? (
              <p className="rounded-lg border border-border bg-surface-muted p-3 font-mono text-xs text-text">
                {cafe.openingHours}
              </p>
            ) : (
              <p className="rounded-lg border border-border bg-surface-muted p-3 text-xs text-text-subtle">
                Opening hours are not listed in the available place data.
              </p>
            )}
          </div>

          {/* Map */}
          <div className="rounded-xl border border-border bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-medium text-text">Location</h3>
              <span className="font-mono text-xs text-text-muted tabular-nums">
                {cafe.distance.toFixed(1)} km
              </span>
            </div>
            <p className="text-xs text-text-muted leading-relaxed">{cafe.address}</p>
            <div className="h-64 w-full overflow-hidden rounded-xl border border-border">
              <InteractiveMap
                cafes={[cafe]}
                selectedCafeId={cafe.id}
                zoom={16}
                className="h-full w-full min-h-0 rounded-none border-none"
              />
            </div>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${cafe.latitude},${cafe.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-xs font-medium text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <Navigation className="h-3.5 w-3.5" /> Open in Google Maps
            </a>
          </div>

          {/* Data Completeness */}
          <div className="rounded-xl border border-border bg-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-medium text-text">Data completeness</h3>
              <span className="font-mono text-xs font-medium text-accent tabular-nums">
                {completeness.percent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300"
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
            <ul className="space-y-1.5 pt-1 text-xs">
              {completeness.items.map((item) => (
                <li key={item.label} className="flex items-center justify-between">
                  <span className={item.verified ? 'text-text-muted' : 'text-text-subtle'}>
                    {item.label}
                  </span>
                  <span className={item.verified ? 'text-success font-medium' : 'text-text-subtle'}>
                    {item.verified ? 'Listed' : 'Missing'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && activeImage ? (
        <div
          role="dialog"
          aria-label="Photo viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <img src={activeImage} alt={cafe.name} className="max-h-[85vh] max-w-full rounded-xl object-contain" />
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo"
              className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-surface text-text border border-border cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Ask About This Cafe Modal */}
      {isAiModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ask about this cafe"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm animate-enter"
          onClick={() => setIsAiModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-strong space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-lg font-medium text-text">
                Ask about {cafe.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-text-subtle hover:bg-surface-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {[
                'Is this place suitable for laptop work?',
                'Does it have outdoor seating?',
                'What are the opening hours?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAiQuestion(q)}
                  className="text-left rounded-lg border border-border bg-surface-muted px-3 py-2 text-xs text-text hover:border-accent/50 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (aiPrompt.trim()) handleAiQuestion(aiPrompt.trim())
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Ask a question"
                className="h-9 flex-1 rounded-lg border border-border bg-surface-muted px-3 text-xs text-text focus:border-accent focus:outline-none"
              />
              <Button type="submit" size="sm" disabled={aiLoading}>
                {aiLoading ? 'Checking' : 'Ask'}
              </Button>
            </form>

            {aiAnswer ? (
              <div className="rounded-lg border border-border bg-surface-muted p-3.5 space-y-1.5">
                <p className="text-[11px] text-text-subtle">{aiAnswer.source}</p>
                <p className="text-xs text-text leading-relaxed whitespace-pre-line">
                  {aiAnswer.text}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

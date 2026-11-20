import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  User,
  Coffee,
  Heart,
  Sparkles,
  Award,
  Plus,
  SlidersHorizontal,
  Download,
  Trash2,
  KeyRound,
  ArrowUpRight,
  Check,
} from 'lucide-react'
import { useFavorites } from '../context/FavoritesContext'
import { useTheme } from '../context/ThemeContext'
import { cafeCities } from '../constants/cities'
import {
  DEFAULT_CITY,
  DEFAULT_RADIUS_METERS,
  PREF_CITY_KEY,
  PREF_RADIUS_KEY,
} from '../constants/preferences'
import {
  getCommunityCafes,
  removeCommunityCafe,
} from '../services/cafeService'
import {
  getStoredOpenRouterKey,
  setStoredOpenRouterKey,
} from '../services/aiService'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { Button } from '../components/ui/Button'
import { SuggestCafeModal } from '../components/common/SuggestCafeModal'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import type { Cafe } from '../types/cafe'

function countLocalReviews(): number {
  let count = 0
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith('cafivo:reviews:')) {
        const parsed = JSON.parse(localStorage.getItem(key) || '[]')
        if (Array.isArray(parsed)) count += parsed.length
      }
    }
  } catch {
    // Ignore storage issues
  }
  return count
}

export function ProfilePage() {
  useDocumentTitle('Profile & Data — Cafivo')
  const { favoriteIds, visitedIds, clearFavorites, clearHistory } = useFavorites()
  const { theme, toggleTheme } = useTheme()

  const [preferredCity, setPreferredCity] = useLocalStorage<string>(PREF_CITY_KEY, DEFAULT_CITY)
  const [defaultRadius, setDefaultRadius] = useLocalStorage<number>(
    PREF_RADIUS_KEY,
    DEFAULT_RADIUS_METERS,
  )
  const [communityCafes, setCommunityCafes] = useState<Cafe[]>(() => getCommunityCafes())
  const [isSuggestOpen, setIsSuggestOpen] = useState(false)

  const [apiKeyInput, setApiKeyInput] = useState(() => getStoredOpenRouterKey())
  const [keySaved, setKeySaved] = useState(false)
  const [exported, setExported] = useState(false)

  const reviewCount = useMemo(() => countLocalReviews(), [])

  const milestones = [
    {
      title: 'Shortlist builder',
      detail: 'Save 3 cafes',
      current: favoriteIds.length,
      target: 3,
      icon: Heart,
    },
    {
      title: 'Field explorer',
      detail: 'Mark 3 cafes visited',
      current: visitedIds.length,
      target: 3,
      icon: Coffee,
    },
    {
      title: 'Local contributor',
      detail: 'Add 1 community listing',
      current: communityCafes.length,
      target: 1,
      icon: Sparkles,
    },
  ]

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault()
    setStoredOpenRouterKey(apiKeyInput)
    setKeySaved(true)
    setTimeout(() => setKeySaved(false), 2500)
  }

  const handleRemoveCommunity = (id: string) => {
    removeCommunityCafe(id)
    setCommunityCafes(getCommunityCafes())
  }

  const handleExportData = () => {
    const notes = JSON.parse(localStorage.getItem('cafivo-notes') || '{}')
    const payload = {
      exportedAt: new Date().toISOString(),
      preferences: { preferredCity, defaultRadius, theme },
      favoriteIds,
      visitedIds,
      notes,
      communityCafes,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `cafivo-backup-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
    setExported(true)
    setTimeout(() => setExported(false), 2500)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header Card */}
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-surface-muted text-accent">
              <User className="h-6 w-6 stroke-[1.75]" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-medium text-text">Local profile</h1>
              <p className="text-xs text-text-muted mt-0.5">
                Stored in browser localStorage · Default city: {preferredCity}
              </p>
            </div>
          </div>

          <Button onClick={() => setIsSuggestOpen(true)} size="sm">
            <Plus className="h-4 w-4" /> Add a cafe
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-border">
          {[
            { label: 'Saved', value: favoriteIds.length },
            { label: 'Visited', value: visitedIds.length },
            { label: 'Community listings', value: communityCafes.length },
            { label: 'Personal notes', value: reviewCount },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border bg-surface-muted p-4">
              <p className="font-mono text-2xl font-medium text-text tabular-nums">{stat.value}</p>
              <p className="text-xs text-text-muted mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Real Progress Milestones */}
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <h2 className="font-display text-lg font-medium text-text flex items-center gap-2">
          <Award className="h-4 w-4 text-text-muted" /> Progress
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {milestones.map((m) => {
            const Icon = m.icon
            const unlocked = m.current >= m.target
            const pct = Math.min(100, Math.round((m.current / m.target) * 100))
            return (
              <div
                key={m.title}
                className="rounded-xl border border-border bg-surface-muted p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-text-muted">
                    <Icon className={`h-4 w-4 ${unlocked ? 'text-accent' : ''}`} />
                  </div>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      unlocked ? 'text-success font-medium' : 'text-text-subtle'
                    }`}
                  >
                    {Math.min(m.current, m.target)}/{m.target}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-text">{m.title}</p>
                  <p className="text-xs text-text-subtle">{m.detail}</p>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-surface">
                  <div
                    className={`h-full rounded-full ${unlocked ? 'bg-success' : 'bg-accent'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Community Listings Added */}
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-medium text-text">Your community listings</h2>
            <p className="text-xs text-text-muted mt-0.5">
              Cafes you added locally appear in Explore alongside OpenStreetMap results.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setIsSuggestOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>

        {communityCafes.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-subtle">
            No custom listings added yet.
          </p>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-surface-muted">
            {communityCafes.map((cafe) => (
              <div key={cafe.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <Link
                    to={`/cafe/${cafe.id}`}
                    className="inline-flex items-center gap-1 text-sm font-medium text-text hover:text-accent"
                  >
                    <span className="truncate">{cafe.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                  <p className="text-xs text-text-muted truncate">
                    {cafe.address} · {cafe.city}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveCommunity(cafe.id)}
                  aria-label={`Delete ${cafe.name}`}
                  className="rounded-lg p-2 text-text-subtle hover:bg-surface hover:text-danger transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Preferences */}
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <h2 className="font-display text-lg font-medium text-text flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-text-muted" /> Preferences
        </h2>

        <div className="divide-y divide-border text-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3">
            <div>
              <p className="font-medium text-text">Default city</p>
              <p className="text-xs text-text-subtle">Used as the starting location on Home and Explore</p>
            </div>
            <select
              value={preferredCity}
              onChange={(e) => setPreferredCity(e.target.value)}
              className="h-9 rounded-lg border border-border bg-surface-muted px-3 text-xs font-medium text-text focus:border-accent focus:outline-none"
            >
              <option value={DEFAULT_CITY}>{DEFAULT_CITY}</option>
              {cafeCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3">
            <div>
              <p className="font-medium text-text">Default search radius</p>
              <p className="text-xs text-text-subtle">Starting Overpass query radius in kilometers</p>
            </div>
            <select
              value={defaultRadius}
              onChange={(e) => setDefaultRadius(Number(e.target.value))}
              className="h-9 rounded-lg border border-border bg-surface-muted px-3 font-mono text-xs text-text focus:border-accent focus:outline-none"
            >
              <option value={2000}>2 km</option>
              <option value={4000}>4 km</option>
              <option value={7000}>7 km</option>
              <option value={10000}>10 km</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-2 py-3">
            <div>
              <p className="font-medium text-text">Appearance</p>
              <p className="text-xs text-text-subtle">Currently using {theme} mode</p>
            </div>
            <Button variant="outline" size="sm" onClick={toggleTheme}>
              Switch to {theme === 'dark' ? 'light' : 'dark'}
            </Button>
          </div>
        </div>
      </section>

      {/* Optional OpenRouter AI Key */}
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-medium text-text flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-text-muted" /> Optional AI concierge key
          </h2>
          <p className="text-xs text-text-muted mt-1">
            By default, recommendations use a local rule matcher with zero cost or keys. You may optionally supply an OpenRouter API key stored only in your browser.
          </p>
        </div>

        <form onSubmit={handleSaveApiKey} className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="sk-or-v1-..."
            className="h-9 flex-1 rounded-lg border border-border bg-surface-muted px-3 font-mono text-xs text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
          />
          <Button type="submit" size="sm" variant="outline">
            {keySaved ? <Check className="h-3.5 w-3.5 text-success" /> : null}
            {keySaved ? 'Saved' : 'Save key'}
          </Button>
        </form>
      </section>

      {/* Data Backup & Reset */}
      <section className="rounded-2xl border border-border bg-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-medium text-text">Data controls</h2>
          <p className="text-xs text-text-muted mt-0.5">
            Download a JSON backup of your saved cafes, check-ins, notes, and custom listings.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExportData}>
            {exported ? <Check className="h-3.5 w-3.5 text-success" /> : <Download className="h-3.5 w-3.5" />}
            {exported ? 'Exported' : 'Export JSON'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-danger hover:bg-danger/10"
            onClick={() => {
              clearFavorites()
              clearHistory()
            }}
          >
            Reset saved & history
          </Button>
        </div>
      </section>

      <SuggestCafeModal
        isOpen={isSuggestOpen}
        onClose={() => setIsSuggestOpen(false)}
        onAdded={() => setCommunityCafes(getCommunityCafes())}
      />
    </div>
  )
}

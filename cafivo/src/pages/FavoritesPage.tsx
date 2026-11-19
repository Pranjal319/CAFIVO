import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Heart,
  History,
  Trash2,
  Share2,
  Check,
  Search,
  Compass,
  Coffee,
  X,
  RotateCcw,
  ArrowUpDown,
  Edit2,
  Plus,
  Clock,
} from 'lucide-react'
import type { Cafe } from '../types/cafe'
import { getCafeById } from '../services/cafeService'
import { useFavorites } from '../context/FavoritesContext'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { CafeCard } from '../components/common/CafeCard'
import { Button } from '../components/ui/Button'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

type CollectionTab = 'favorites' | 'visited' | 'recent'
type SortMode = 'recent' | 'name' | 'distance'

export function FavoritesPage() {
  useDocumentTitle('My Cafes — Saved & Visited · Cafivo')
  const navigate = useNavigate()
  const { favoriteIds, visitedIds, recentIds, toggleFavorite, clearHistory } = useFavorites()

  const [activeTab, setActiveTab] = useState<CollectionTab>('favorites')
  const [notes, setNotes] = useLocalStorage<Record<string, string>>('cafivo-notes', {})
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortMode>('recent')

  const [editingNoteCafeId, setEditingNoteCafeId] = useState<string | null>(null)
  const [tempNoteText, setTempNoteText] = useState('')
  const [recentlyRemoved, setRecentlyRemoved] = useState<Cafe | null>(null)
  const [undoTimer, setUndoTimer] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [isClearModalOpen, setIsClearModalOpen] = useState(false)
  const [shared, setShared] = useState(false)

  const resolveList = (ids: string[]) =>
    ids.map((id) => getCafeById(id)).filter((c): c is Cafe => Boolean(c))

  const savedCafes = useMemo(() => resolveList(favoriteIds), [favoriteIds])
  const visitedCafes = useMemo(() => resolveList(visitedIds), [visitedIds])
  const recentCafes = useMemo(() => resolveList(recentIds), [recentIds])

  const citySummary = useMemo(() => {
    if (savedCafes.length === 0) return ''
    const counts: Record<string, number> = {}
    for (const c of savedCafes) {
      const city = c.city || 'Other'
      counts[city] = (counts[city] || 0) + 1
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([city, n]) => `${n} in ${city}`)
      .join(' · ')
  }, [savedCafes])

  const filteredSavedCafes = useMemo(() => {
    let list = [...savedCafes]
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          (notes[c.id] && notes[c.id].toLowerCase().includes(q)),
      )
    }
    if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
    else if (sortBy === 'distance') list.sort((a, b) => a.distance - b.distance)
    return list
  }, [savedCafes, searchQuery, sortBy, notes])

  const filteredSecondary = useMemo(() => {
    const base = activeTab === 'visited' ? visitedCafes : recentCafes
    if (!searchQuery.trim()) return base
    const q = searchQuery.toLowerCase().trim()
    return base.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q),
    )
  }, [activeTab, visitedCafes, recentCafes, searchQuery])

  const handleSaveNote = (cafeId: string) => {
    if (tempNoteText.trim()) {
      setNotes((prev) => ({ ...prev, [cafeId]: tempNoteText.trim() }))
    } else {
      setNotes((prev) => {
        const copy = { ...prev }
        delete copy[cafeId]
        return copy
      })
    }
    setEditingNoteCafeId(null)
  }

  const handleRemoveFavorite = (cafe: Cafe) => {
    toggleFavorite(cafe.id)
    setRecentlyRemoved(cafe)
    if (undoTimer) clearTimeout(undoTimer)
    setUndoTimer(setTimeout(() => setRecentlyRemoved(null), 6000))
  }

  const handleUndoRemove = () => {
    if (!recentlyRemoved) return
    toggleFavorite(recentlyRemoved.id)
    setRecentlyRemoved(null)
    if (undoTimer) clearTimeout(undoTimer)
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: 'My Cafivo Saved Cafes', url: window.location.href }).catch(() => {})
    } else {
      navigator.clipboard.writeText(window.location.href)
      setShared(true)
      setTimeout(() => setShared(false), 2000)
    }
  }

  const tabs: Array<{ id: CollectionTab; label: string; count: number; icon: typeof Heart }> = [
    { id: 'favorites', label: 'Saved', count: savedCafes.length, icon: Heart },
    { id: 'visited', label: 'Visited', count: visitedCafes.length, icon: History },
    { id: 'recent', label: 'Recently viewed', count: recentCafes.length, icon: Clock },
  ]

  return (
    <div className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px] py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-text tracking-tight">
            My cafes
          </h1>
          <p className="text-sm text-text-muted mt-1">
            Saved places, check-ins, and personal notes stored locally on this device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleShare}>
            {shared ? <Check className="h-3.5 w-3.5 text-success" /> : <Share2 className="h-3.5 w-3.5" />}
            {shared ? 'Link copied' : 'Share'}
          </Button>
          {activeTab !== 'favorites' && (visitedCafes.length > 0 || recentCafes.length > 0) ? (
            <Button
              variant="outline"
              size="sm"
              className="text-danger border-danger/30 hover:bg-danger/10"
              onClick={() => setIsClearModalOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear history
            </Button>
          ) : null}
        </div>
      </div>

      {/* Undo banner */}
      {recentlyRemoved ? (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3 text-xs animate-enter">
          <span className="text-text-muted">
            Removed <strong className="font-medium text-text">{recentlyRemoved.name}</strong> from saved.
          </span>
          <button
            type="button"
            onClick={handleUndoRemove}
            className="inline-flex items-center gap-1 font-medium text-accent hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Undo
          </button>
        </div>
      ) : null}

      {/* Tabs + Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-surface text-text-muted hover:text-text'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] opacity-75 tabular-nums">{tab.count}</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-text-subtle pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter list"
              className="h-9 w-48 sm:w-56 rounded-lg border border-border bg-surface pl-8 pr-7 text-xs text-text focus:border-accent focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-text-subtle hover:text-text cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {activeTab === 'favorites' && savedCafes.length > 0 ? (
            <div className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs text-text-muted">
              <ArrowUpDown className="h-3.5 w-3.5 text-text-subtle" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortMode)}
                aria-label="Sort saved cafes"
                className="bg-transparent text-xs font-medium text-text focus:outline-none cursor-pointer"
              >
                <option value="recent">Recently saved</option>
                <option value="name">Name (A–Z)</option>
                <option value="distance">Distance</option>
              </select>
            </div>
          ) : null}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'favorites' ? (
        savedCafes.length === 0 ? (
          <div className="mx-auto max-w-md py-16 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-text-subtle">
              <Heart className="h-5 w-5 stroke-[1.5]" />
            </div>
            <h2 className="font-display text-2xl font-medium text-text">No saved cafes yet</h2>
            <p className="text-sm text-text-muted">
              Save any listing from the explorer to build a personal shortlist with private notes.
            </p>
            <div className="pt-2">
              <Button onClick={() => navigate('/explore')}>
                <Compass className="h-4 w-4" /> Explore cafes
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {citySummary ? (
              <p className="text-xs text-text-subtle">{citySummary}</p>
            ) : null}

            {filteredSavedCafes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-text-muted">
                No saved cafes match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredSavedCafes.map((cafe) => {
                  const isEditing = editingNoteCafeId === cafe.id
                  const existingNote = notes[cafe.id]
                  return (
                    <div key={cafe.id} className="flex flex-col gap-2.5">
                      <CafeCard cafe={cafe} onFavoriteClick={handleRemoveFavorite} />

                      <div className="rounded-xl border border-border bg-surface p-3 text-xs">
                        {isEditing ? (
                          <div className="space-y-2">
                            <textarea
                              rows={2}
                              value={tempNoteText}
                              onChange={(e) => setTempNoteText(e.target.value)}
                              placeholder="Good window seats, bring adapter..."
                              className="w-full rounded-lg border border-border bg-surface-muted p-2 text-xs text-text focus:border-accent focus:outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => setEditingNoteCafeId(null)}
                                className="h-7 px-2.5 text-xs"
                              >
                                Cancel
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleSaveNote(cafe.id)}
                                className="h-7 px-2.5 text-xs"
                              >
                                Save
                              </Button>
                            </div>
                          </div>
                        ) : existingNote ? (
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs text-text-muted leading-snug line-clamp-2">
                              {existingNote}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteCafeId(cafe.id)
                                setTempNoteText(existingNote)
                              }}
                              aria-label="Edit note"
                              className="text-text-subtle hover:text-text p-0.5 cursor-pointer shrink-0"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteCafeId(cafe.id)
                              setTempNoteText('')
                            }}
                            className="flex w-full items-center justify-center gap-1.5 text-xs text-text-subtle hover:text-text cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" /> Add personal note
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      ) : filteredSecondary.length === 0 ? (
        <div className="mx-auto max-w-md py-16 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-text-subtle">
            <Coffee className="h-5 w-5 stroke-[1.5]" />
          </div>
          <h2 className="font-display text-2xl font-medium text-text">
            {activeTab === 'visited' ? 'No check-ins yet' : 'No recently viewed cafes'}
          </h2>
          <p className="text-sm text-text-muted">
            {activeTab === 'visited'
              ? 'Use "Mark visited" on any cafe detail page to track places you have been.'
              : 'Cafes you open in the explorer will show up here for quick access.'}
          </p>
          <div className="pt-2">
            <Button onClick={() => navigate('/explore')}>
              <Compass className="h-4 w-4" /> Explore cafes
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSecondary.map((cafe) => (
            <CafeCard key={cafe.id} cafe={cafe} />
          ))}
        </div>
      )}

      {/* Clear History Modal */}
      {isClearModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Clear history"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => setIsClearModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-strong space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-medium text-text">Clear visit history?</h3>
            <p className="text-xs text-text-muted leading-relaxed">
              This removes your visited check-ins and recently viewed trail. Saved cafes and personal notes stay intact.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" onClick={() => setIsClearModalOpen(false)}>
                Cancel
              </Button>
              <button
                type="button"
                onClick={() => {
                  clearHistory()
                  setIsClearModalOpen(false)
                }}
                className="rounded-lg bg-danger px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

import { createContext, useContext, useMemo, useCallback } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

interface FavoritesContextValue {
  favoriteIds: string[]
  visitedIds: string[]
  recentIds: string[]
  isFavorite: (id: string) => boolean
  isVisited: (id: string) => boolean
  toggleFavorite: (id: string) => void
  toggleVisited: (id: string) => void
  markVisited: (id: string) => void
  recordRecent: (id: string) => void
  clearFavorites: () => void
  clearHistory: () => void
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useLocalStorage<string[]>('cafivo-favorites', [])
  const [visitedIds, setVisitedIds] = useLocalStorage<string[]>('cafivo-visited', [])
  const [recentIds, setRecentIds] = useLocalStorage<string[]>('cafivo-recent', [])

  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds])
  const isVisited = useCallback((id: string) => visitedIds.includes(id), [visitedIds])

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavoriteIds((current) =>
        current.includes(id) ? current.filter((item) => item !== id) : [id, ...current],
      )
    },
    [setFavoriteIds],
  )

  const toggleVisited = useCallback(
    (id: string) => {
      setVisitedIds((current) =>
        current.includes(id)
          ? current.filter((item) => item !== id)
          : [id, ...current].slice(0, 50),
      )
    },
    [setVisitedIds],
  )

  const markVisited = useCallback(
    (id: string) => {
      setVisitedIds((current) => [id, ...current.filter((item) => item !== id)].slice(0, 50))
    },
    [setVisitedIds],
  )

  const recordRecent = useCallback(
    (id: string) => {
      setRecentIds((current) => [id, ...current.filter((item) => item !== id)].slice(0, 20))
    },
    [setRecentIds],
  )

  const clearFavorites = useCallback(() => setFavoriteIds([]), [setFavoriteIds])
  const clearHistory = useCallback(() => {
    setVisitedIds([])
    setRecentIds([])
  }, [setVisitedIds, setRecentIds])

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favoriteIds,
      visitedIds,
      recentIds,
      isFavorite,
      isVisited,
      toggleFavorite,
      toggleVisited,
      markVisited,
      recordRecent,
      clearFavorites,
      clearHistory,
    }),
    [
      favoriteIds,
      visitedIds,
      recentIds,
      isFavorite,
      isVisited,
      toggleFavorite,
      toggleVisited,
      markVisited,
      recordRecent,
      clearFavorites,
      clearHistory,
    ],
  )

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useFavorites() {
  const context = useContext(FavoritesContext)
  if (!context) {
    throw new Error('useFavorites must be used inside FavoritesProvider')
  }
  return context
}

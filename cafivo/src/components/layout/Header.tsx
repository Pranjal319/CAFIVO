import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, useScroll, useSpring, AnimatePresence } from 'framer-motion'
import {
  Coffee,
  Search,
  Heart,
  Sun,
  Moon,
  Menu,
  X,
  Plus,
} from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useFavorites } from '../../context/FavoritesContext'
import { navigationLinks } from '../../constants/navigation'
import { SearchModal } from '../common/SearchModal'
import { SuggestCafeModal } from '../common/SuggestCafeModal'
import { cn } from '../../utils/cn'

export function Header() {
  const { theme, toggleTheme } = useTheme()
  const { favoriteIds } = useFavorites()
  const location = useLocation()
  const navigate = useNavigate()

  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isSuggestOpen, setIsSuggestOpen] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  })

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const isLinkActive = (href: string) => {
    const current = location.pathname + location.search + location.hash
    if (href === '/explore') {
      return (
        location.pathname === '/explore' &&
        !location.search.includes('hiddenGem=1') &&
        !location.search.includes('sort=distance')
      )
    }
    if (href === '/#about') {
      return location.hash === '#about'
    }
    return current === href || location.pathname === href
  }

  return (
    <>
      {/* Subtle scroll progress bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-[#d48b57] via-[#e9b68b] to-[#c98259] pointer-events-none"
      />

      <header className="sticky top-0 z-40 w-full px-3 sm:px-5 pt-3 pb-2 pointer-events-none">
        <div
          className={cn(
            'pointer-events-auto mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 rounded-2xl border px-3 sm:px-4 transition-[background-color,border-color,box-shadow] duration-300',
            scrolled
              ? 'border-white/14 bg-surface/82 shadow-[0_12px_40px_-10px_rgba(0,0,0,0.45)] backdrop-blur-2xl'
              : 'border-border/80 bg-surface/70 shadow-[0_8px_28px_-12px_rgba(0,0,0,0.28)] backdrop-blur-xl',
          )}
        >
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0 pl-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#c98259] to-[#7c472c] text-white shadow-[0_4px_14px_-2px_rgba(201,130,89,0.5)] transition-transform duration-200 group-hover:scale-105">
              <Coffee className="h-4 w-4 stroke-[2]" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-lg font-semibold tracking-tight text-text">
                Cafivo
              </span>
              <span className="hidden sm:inline text-[10px] font-mono text-accent/90 tracking-wide">
                atlas
              </span>
            </div>
          </Link>

          {/* Center Floating Pill Nav with Animated layoutId */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-xl border border-border/70 bg-bg/50 p-1"
          >
            {navigationLinks.map((link) => {
              const active = isLinkActive(link.href)
              return (
                <Link
                  key={link.label}
                  to={link.href}
                  className={cn(
                    'relative rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap',
                    active ? 'text-text' : 'text-text-muted hover:text-text',
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg border border-border bg-surface-elevated shadow-sm"
                    />
                  ) : null}
                  <span className="relative z-10">{link.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-xl border border-border/80 bg-bg/60 px-3 text-xs text-text-muted transition-colors hover:border-accent/45 hover:text-text cursor-pointer"
              aria-label="Search cafes"
            >
              <Search className="h-3.5 w-3.5 shrink-0 text-text-subtle" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline-flex items-center rounded-md border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-text-subtle">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/favorites"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-bg/60 text-text-muted transition-colors hover:border-accent/45 hover:text-text"
              aria-label="Saved cafes"
            >
              <Heart className="h-4 w-4 stroke-[1.75]" />
              {favoriteIds.length > 0 ? (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-foreground tabular-nums shadow">
                  {favoriteIds.length}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-bg/60 text-text-muted transition-colors hover:border-accent/45 hover:text-text cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 stroke-[1.75]" />
              ) : (
                <Moon className="h-4 w-4 stroke-[1.75]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSuggestOpen(true)}
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#d38d5e] to-[#b56a41] px-3.5 text-xs font-semibold text-[#150f0c] shadow-[0_6px_20px_-6px_rgba(201,130,89,0.75)] transition-transform duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.25]" />
              <span>Add cafe</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((p) => !p)}
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-border/80 bg-bg/60 text-text"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen ? (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto lg:hidden mx-auto mt-2 max-w-[1280px] rounded-2xl border border-border bg-surface/95 p-4 backdrop-blur-2xl shadow-strong space-y-3"
            >
              <div className="grid grid-cols-2 gap-2">
                {navigationLinks.map((link) => (
                  <Link
                    key={link.label}
                    to={link.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      'rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors',
                      isLinkActive(link.href)
                        ? 'border-accent/40 bg-accent/12 text-accent'
                        : 'border-border bg-surface-muted/70 text-text',
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="rounded-xl border border-border bg-surface-muted/70 px-3 py-2.5 text-xs font-medium text-text"
                >
                  Profile
                </Link>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    navigate('/explore')
                  }}
                  className="flex-1 rounded-xl border border-border bg-bg py-2.5 text-xs font-medium text-text"
                >
                  Open map
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    setIsSuggestOpen(true)
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-xs font-semibold text-accent-foreground"
                >
                  <Plus className="h-3.5 w-3.5" /> Add cafe
                </button>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <SuggestCafeModal isOpen={isSuggestOpen} onClose={() => setIsSuggestOpen(false)} />
    </>
  )
}

import { useState, useEffect, lazy, Suspense } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin,
  Coffee,
  Laptop,
  Sun,
  Clock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  LocateFixed,
  Loader2,
  ShieldCheck,
  Database,
  Map as MapIcon,
  Star,
} from 'lucide-react'
import type { Cafe } from '../types/cafe'
import { POPULAR_HUBS } from '../constants/cities'
import { DEFAULT_CITY, DEFAULT_RADIUS_METERS, PREF_CITY_KEY } from '../constants/preferences'
import {
  getFeaturedCafes,
  getAllRegisteredCafes,
  searchCafesByLocation,
} from '../services/cafeService'
import { STARTER_CAFES } from '../data/starterCafes'
import { CAFE_PHOTO_SET, resolveCafePhoto } from '../utils/cafePhotos'
import { CafeCard } from '../components/common/CafeCard'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useLocalStorage } from '../hooks/useLocalStorage'

const InteractiveMap = lazy(() =>
  import('../components/common/InteractiveMap').then((m) => ({ default: m.InteractiveMap })),
)

const vibeTiles = [
  {
    label: 'Work friendly',
    subtitle: 'WiFi & laptop tables',
    href: '/explore?workFriendly=1',
    image: CAFE_PHOTO_SET.work,
    icon: Laptop,
    span: 'lg:col-span-2',
  },
  {
    label: 'Specialty coffee',
    subtitle: 'Pour-overs & roasters',
    href: '/explore?keyword=coffee',
    image: CAFE_PHOTO_SET.espresso,
    icon: Coffee,
    span: 'lg:col-span-1',
  },
  {
    label: 'Outdoor seating',
    subtitle: 'Patios & green corners',
    href: '/explore?outdoorSeating=1',
    image: CAFE_PHOTO_SET.garden,
    icon: Sun,
    span: 'lg:col-span-1',
  },
  {
    label: 'Hidden gems',
    subtitle: 'Quiet neighborhood spots',
    href: '/explore?hiddenGem=1',
    image: CAFE_PHOTO_SET.hidden,
    icon: Sparkles,
    span: 'lg:col-span-1',
  },
  {
    label: 'Rooftop views',
    subtitle: 'Evenings & skyline air',
    href: '/explore?keyword=rooftop',
    image: CAFE_PHOTO_SET.rooftop,
    icon: Clock,
    span: 'lg:col-span-1',
  },
]

const methodologyPoints = [
  {
    title: 'Live OpenStreetMap data',
    description:
      'Queries real cafes around any neighborhood or GPS location through Overpass API mirrors with local caching and automatic failover.',
    icon: MapIcon,
  },
  {
    title: 'Real hours & honest tags',
    description:
      'Parses OSM opening_hours rules for live open status and highlights only attributes that actually exist in source records.',
    icon: ShieldCheck,
  },
  {
    title: 'Local-first personal atlas',
    description:
      'Save favorites, log visited check-ins, write private notes, add community cafes, and export your full JSON backup anytime.',
    icon: Database,
  },
]

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } },
}

export function HomePage() {
  useDocumentTitle('Cafivo — Discover Cafes Around You')
  const navigate = useNavigate()
  const [preferredCity] = useLocalStorage<string>(PREF_CITY_KEY, DEFAULT_CITY)
  const [searchLocation, setSearchLocation] = useState('')
  const [geoLoading, setGeoLoading] = useState(false)
  const [geoError, setGeoError] = useState('')
  const [cafes, setCafes] = useState<Cafe[]>(() => {
    const existing = getAllRegisteredCafes()
    return existing.length >= 3 ? existing : STARTER_CAFES
  })
  const [activeSlide, setActiveSlide] = useState(0)

  useEffect(() => {
    let ignore = false
    const refreshLive = async () => {
      try {
        const { cafes: fetched } = await searchCafesByLocation(
          preferredCity || DEFAULT_CITY,
          DEFAULT_RADIUS_METERS,
        )
        if (!ignore && fetched.length > 0) {
          setCafes(fetched)
        }
      } catch {
        // Keep starter/cached cafes silently visible so the homepage never looks broken
      }
    }
    refreshLive()
    return () => {
      ignore = true
    }
  }, [preferredCity])

  const featuredCafes = getFeaturedCafes(cafes)
  const spotlightPool = featuredCafes.slice(0, 4)

  // Gentle auto-rotation for hero spotlight card
  useEffect(() => {
    if (spotlightPool.length < 2) return
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % spotlightPool.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [spotlightPool.length])

  const activeCafe = spotlightPool[activeSlide % Math.max(spotlightPool.length, 1)] || STARTER_CAFES[0]
  const activePhoto = resolveCafePhoto(activeCafe).src

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const target = searchLocation.trim() || preferredCity || DEFAULT_CITY
    navigate(`/explore?location=${encodeURIComponent(target)}`)
  }

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by this browser.')
      return
    }
    setGeoLoading(true)
    setGeoError('')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoLoading(false)
        const { latitude, longitude } = position.coords
        navigate(
          `/explore?lat=${latitude.toFixed(5)}&lon=${longitude.toFixed(5)}&location=Near%20me`,
        )
      },
      () => {
        setGeoLoading(false)
        setGeoError('Location permission denied. Enter a neighborhood instead.')
      },
      { timeout: 8000 },
    )
  }

  return (
    <div className="space-y-24 pb-16 -mt-[76px]">
      {/* 1. FULL-VIEWPORT ANIMATED HERO */}
      <section className="relative min-h-[100svh] flex items-center overflow-hidden border-b border-border bg-[#0f0c0a] pt-24 pb-12">
        {/* Background photography */}
        <img
          src="/hero-cafe.jpg"
          alt="Sunlit specialty coffee bar"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-75 scale-[1.02]"
        />
        {/* Layered atmospheric gradient for crisp readability */}
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0e0b09]/96 via-[#140f0c]/82 to-[#0e0b09]/58"
          aria-hidden="true"
        />
        {/* Subtle warm ambient light accent */}
        <motion.div
          animate={{ opacity: [0.35, 0.55, 0.35], scale: [1, 1.06, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 left-1/4 h-[420px] w-[520px] rounded-full bg-[#c98259]/18 blur-[120px]"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy & Search */}
            <div className="lg:col-span-7 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs text-[#e8dfd5] backdrop-blur-md"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>Live map &amp; verified cafe discovery</span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="font-display text-4xl sm:text-6xl xl:text-[4.25rem] font-semibold tracking-[-0.025em] leading-[1.06] text-[#faf6f1] text-balance"
              >
                Find cafes built for{' '}
                <span className="bg-gradient-to-r from-[#f0c5a0] via-[#e09c6c] to-[#f4d8be] bg-clip-text text-transparent">
                  how you actually spend time.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="text-base sm:text-lg text-[#cfc5ba] max-w-xl leading-relaxed"
              >
                Discover coffee shops around you with interactive maps, parsed opening hours, real photography, and filters for WiFi, patios, and quiet corners.
              </motion.p>

              {/* Floating Glass Search */}
              <motion.form
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                onSubmit={handleHeroSearch}
                className="flex flex-col sm:flex-row gap-2 max-w-xl rounded-2xl border border-white/18 bg-[#181310]/85 p-2 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
              >
                <div className="flex flex-1 items-center gap-2.5 px-3 h-11">
                  <MapPin className="h-4 w-4 text-[#e09c6c] shrink-0" />
                  <input
                    type="text"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    placeholder="Search neighborhood, metro or city..."
                    className="w-full bg-transparent text-sm text-[#faf6f1] placeholder:text-[#9c9186] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#e0a274] to-[#bd7145] px-6 text-sm font-semibold text-[#150f0c] shadow-[0_8px_24px_-6px_rgba(201,130,89,0.75)] transition-transform duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer"
                >
                  <span>Explore cafes</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.form>

              {/* Near me + popular hubs */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.34 }}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#bdb3a8]"
              >
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={geoLoading}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 font-medium text-[#faf6f1] hover:bg-white/14 transition-colors cursor-pointer"
                >
                  {geoLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LocateFixed className="h-3.5 w-3.5 text-[#e09c6c]" />
                  )}
                  <span>Use my location</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {POPULAR_HUBS.slice(0, 4).map((hub) => (
                    <button
                      key={hub.name}
                      type="button"
                      onClick={() => navigate(`/explore?location=${encodeURIComponent(hub.query)}`)}
                      className="rounded-full px-2.5 py-1 text-xs text-[#cfc5ba] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {hub.name}
                    </button>
                  ))}
                </div>
              </motion.div>

              {geoError ? <p className="text-xs text-rose-300">{geoError}</p> : null}

              {/* Quiet stats bar */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
                className="flex flex-wrap gap-8 pt-4 border-t border-white/10 max-w-lg"
              >
                {[
                  { value: '12+', label: 'Indian cities indexed' },
                  { value: 'Live', label: 'OpenStreetMap map pins' },
                  { value: '0%', label: 'Paid APIs required' },
                ].map((stat) => (
                  <div key={stat.label}>
                    <p className="font-mono text-lg font-semibold text-[#f5ece2] tabular-nums">
                      {stat.value}
                    </p>
                    <p className="text-xs text-[#a59b91]">{stat.label}</p>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Right Animated Spotlight Card */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-3xl border border-white/15 bg-[#191411]/85 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
                <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#120e0b]">
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={activeCafe.id}
                      src={activePhoto}
                      alt={activeCafe.name}
                      initial={{ opacity: 0, scale: 1.05 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full w-full object-cover"
                    />
                  </AnimatePresence>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-black/20" />

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {activeCafe.isOpen === false ? 'Closed' : 'Spotlight'}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
                    <div className="min-w-0">
                      <p className="font-display text-lg font-semibold truncate">
                        {activeCafe.name}
                      </p>
                      <p className="text-xs text-white/75 truncate">
                        {activeCafe.address || activeCafe.city}
                      </p>
                    </div>
                    {activeCafe.rating !== undefined ? (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/55 px-2 py-1 font-mono text-xs font-semibold backdrop-blur-md tabular-nums shrink-0">
                        <Star className="h-3 w-3 text-[#e09c6c] fill-[#e09c6c]" />
                        {activeCafe.rating.toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Card footer + slide indicators */}
                <div className="flex items-center justify-between px-2 pt-3 pb-1">
                  <div className="flex items-center gap-1.5">
                    {spotlightPool.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSlide(idx)}
                        aria-label={`Show ${item.name}`}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          idx === activeSlide % spotlightPool.length
                            ? 'w-6 bg-[#e09c6c]'
                            : 'w-1.5 bg-white/25 hover:bg-white/45'
                        }`}
                      />
                    ))}
                  </div>

                  <Link
                    to={`/cafe/${activeCafe.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#f3eee8] hover:text-[#e09c6c] transition-colors"
                  >
                    Inspect place <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. PHOTO-BACKED DISCOVERY BENTO GRID */}
      <section className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px]">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={fadeUp}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8"
        >
          <div>
            <p className="text-xs font-mono text-accent mb-1.5">Curated discovery</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-text tracking-tight">
              Browse by atmosphere
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-text hover:text-accent transition-colors"
          >
            All filters <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {vibeTiles.map((tile, i) => {
            const Icon = tile.icon
            return (
              <motion.div
                key={tile.label}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                className={tile.span}
              >
                <Link
                  to={tile.href}
                  className="group relative flex h-56 sm:h-64 w-full flex-col justify-end overflow-hidden rounded-2xl border border-border bg-surface-muted p-5 transition-colors hover:border-accent/50"
                >
                  <img
                    src={tile.image}
                    alt={tile.label}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/28 to-black/10" />

                  <div className="relative z-10 flex items-end justify-between gap-3">
                    <div>
                      <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/45 text-[#e8b38a] backdrop-blur-md">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="font-display text-xl font-semibold text-white">
                        {tile.label}
                      </h3>
                      <p className="text-xs text-white/75">{tile.subtitle}</p>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* 3. FEATURED PLACES WITH REAL PHOTOS */}
      <section className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px]">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={fadeUp}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8"
        >
          <div>
            <p className="text-xs font-mono text-accent mb-1.5">Featured nearby</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-text tracking-tight">
              Places worth visiting
            </h2>
            <p className="mt-1.5 text-sm text-text-muted">
              Around {preferredCity || DEFAULT_CITY} — click any card for hours, notes, and live map route.
            </p>
          </div>
          <Link
            to={`/explore?location=${encodeURIComponent(preferredCity || DEFAULT_CITY)}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-text hover:bg-surface-muted transition-colors"
          >
            Explore all cafes <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredCafes.slice(0, 6).map((cafe, i) => (
            <motion.div
              key={cafe.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.42, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            >
              <CafeCard cafe={cafe} />
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. LIVE INTERACTIVE MAP PREVIEW STRIP */}
      <section className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px]">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-3xl border border-border bg-surface p-5 sm:p-7 items-center"
        >
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-mono text-accent">Interactive map</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-text tracking-tight">
              Switch between dark, street, and satellite maps instantly
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">
              Every search plots verified cafe coordinates onto a live Leaflet map powered by OpenStreetMap and Esri satellite imagery with photo popups and instant route links.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                'Zoom & pan freely',
                'Photo preview cards',
                'GPS Near Me search',
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs text-text"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  {item}
                </span>
              ))}
            </div>
            <div className="pt-2">
              <Link
                to="/explore"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-[#d38d5e] to-[#b56a41] px-5 text-xs font-semibold text-[#150f0c] shadow-[0_6px_20px_-6px_rgba(201,130,89,0.7)] hover:brightness-110 transition-all"
              >
                Launch full map explorer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <Suspense
              fallback={
                <div className="h-[360px] rounded-2xl border border-border bg-surface-muted animate-pulse" />
              }
            >
              <InteractiveMap
                cafes={featuredCafes.slice(0, 6)}
                className="h-[360px] w-full"
              />
            </Suspense>
          </div>
        </motion.div>
      </section>

      {/* 5. ABOUT / METHODOLOGY */}
      <section
        id="about"
        className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px] scroll-mt-28"
      >
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="rounded-3xl border border-border bg-surface p-6 sm:p-10"
        >
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-mono text-accent mb-1.5">How Cafivo works</p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-text tracking-tight">
              Built for reliability and honest cafe discovery
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {methodologyPoints.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-border bg-surface-muted/55 p-5 space-y-2.5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface text-accent">
                    <Icon className="h-4 w-4 stroke-[1.75]" />
                  </div>
                  <h3 className="text-sm font-semibold text-text">{item.title}</h3>
                  <p className="text-xs text-text-muted leading-relaxed">{item.description}</p>
                </div>
              )
            })}
          </div>
        </motion.div>
      </section>
    </div>
  )
}

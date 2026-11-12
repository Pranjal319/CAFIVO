import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Coffee, Check } from 'lucide-react'
import { cafeCities } from '../../constants/cities'

const footerFilters = [
  { label: 'Work friendly', href: '/explore?workFriendly=1' },
  { label: 'Outdoor seating', href: '/explore?outdoorSeating=1' },
  { label: 'Hidden gems', href: '/explore?hiddenGem=1' },
  { label: 'Open now', href: '/explore?openNow=1' },
  { label: 'Nearest first', href: '/explore?sort=distance' },
  { label: 'Most complete', href: '/explore?sort=completeness' },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    if (email.trim()) {
      setSubscribed(true)
      setEmail('')
      setTimeout(() => setSubscribed(false), 3500)
    }
  }

  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="mx-auto w-[calc(100%-32px)] sm:w-[calc(100%-48px)] max-w-[1280px] py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface-muted text-accent">
                <Coffee className="h-4 w-4 stroke-[1.75]" />
              </div>
              <span className="font-display text-lg font-medium text-text">Cafivo</span>
            </Link>
            <p className="text-sm text-text-muted max-w-sm leading-relaxed">
              Cafe discovery built on open, verifiable place data. Search by WiFi, outdoor seating, opening hours, and distance without invented ratings.
            </p>

            <div className="pt-1">
              <p className="text-xs font-medium text-text mb-2">Weekly neighborhood notes</p>
              {subscribed ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-success/25 bg-success/10 px-3 py-2 text-xs font-medium text-success">
                  <Check className="h-3.5 w-3.5" /> Subscribed locally for demo
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2 max-w-sm">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-9 flex-1 rounded-lg border border-border bg-surface-muted px-3 text-xs text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    Join
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Filters */}
          <div>
            <h4 className="text-xs font-medium text-text mb-3">Browse by attribute</h4>
            <ul className="space-y-2 text-sm text-text-muted">
              {footerFilters.map((item) => (
                <li key={item.label}>
                  <Link to={item.href} className="hover:text-text transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Cities */}
          <div>
            <h4 className="text-xs font-medium text-text mb-3">Cities</h4>
            <ul className="space-y-2 text-sm text-text-muted">
              {cafeCities.slice(0, 6).map((city) => (
                <li key={city}>
                  <Link
                    to={`/explore?location=${encodeURIComponent(city)}`}
                    className="hover:text-text transition-colors"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-xs font-medium text-text mb-3">Directory</h4>
            <ul className="space-y-2 text-sm text-text-muted">
              <li>
                <Link to="/explore" className="hover:text-text transition-colors">
                  Explore map
                </Link>
              </li>
              <li>
                <Link to="/favorites" className="hover:text-text transition-colors">
                  Saved cafes
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-text transition-colors">
                  Profile and data
                </Link>
              </li>
              <li>
                <Link to="/#about" className="hover:text-text transition-colors">
                  Data methodology
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-text-subtle">
          <p>© {new Date().getFullYear()} Cafivo</p>
          <p>
            Place & map data ©{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-text"
            >
              OpenStreetMap contributors
            </a>
            {' · '}Satellite © Esri
          </p>
        </div>
      </div>
    </footer>
  )
}

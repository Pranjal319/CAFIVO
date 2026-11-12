import { Link, useLocation } from 'react-router-dom'
import { Home, Compass, Sparkles, Heart, User } from 'lucide-react'
import { useFavorites } from '../../context/FavoritesContext'
import { cn } from '../../utils/cn'

export function MobileNav() {
  const location = useLocation()
  const { favoriteIds } = useFavorites()

  const tabs = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Explore', href: '/explore', icon: Compass },
    { label: 'Gems', href: '/explore?hiddenGem=1', icon: Sparkles },
    { label: 'Saved', href: '/favorites', icon: Heart, count: favoriteIds.length },
    { label: 'Profile', href: '/profile', icon: User },
  ]

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-border bg-bg/95 backdrop-blur-md px-2 py-2"
    >
      <div className="flex items-center justify-around">
        {tabs.map((tab) => {
          const isActive =
            tab.href === '/'
              ? location.pathname === '/'
              : tab.href === '/explore?hiddenGem=1'
                ? location.pathname === '/explore' && location.search.includes('hiddenGem=1')
                : tab.href === '/explore'
                  ? location.pathname === '/explore' && !location.search.includes('hiddenGem=1')
                  : location.pathname === tab.href
          const Icon = tab.icon

          return (
            <Link
              key={tab.label}
              to={tab.href}
              className={cn(
                'relative flex flex-col items-center gap-1 rounded-lg px-3 py-1 transition-colors',
                isActive ? 'text-text font-medium' : 'text-text-subtle hover:text-text',
              )}
            >
              <div className="relative">
                <Icon className="h-[18px] w-[18px] stroke-[1.75]" />
                {tab.count ? (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-medium text-accent-foreground tabular-nums">
                    {tab.count}
                  </span>
                ) : null}
              </div>
              <span className="text-[11px]">{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

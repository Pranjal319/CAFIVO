import { Link } from 'react-router-dom'
import { Coffee, Compass } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('404 — Page Not Found · Cafivo')

  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center space-y-5">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface text-text-muted">
        <Coffee className="h-5 w-5 stroke-[1.5]" />
      </div>

      <div className="space-y-2">
        <p className="font-mono text-xs text-text-subtle">404</p>
        <h1 className="font-display text-3xl font-medium text-text">Page not found</h1>
        <p className="text-sm text-text-muted leading-relaxed">
          That route or cafe profile does not exist in this session. Head back to the explorer to search nearby places.
        </p>
      </div>

      <div className="pt-2 flex items-center justify-center gap-3">
        <Link to="/explore">
          <Button>
            <Compass className="h-4 w-4" /> Explore cafes
          </Button>
        </Link>
        <Link to="/">
          <Button variant="outline">Home</Button>
        </Link>
      </div>
    </div>
  )
}

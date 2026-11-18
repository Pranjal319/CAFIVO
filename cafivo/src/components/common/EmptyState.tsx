import type { ReactNode } from 'react'
import { MapPinOff } from 'lucide-react'
import { Button } from '../ui/Button'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  icon?: ReactNode
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="rounded-[var(--radius-2xl)] border border-border bg-surface p-8 text-center shadow-soft sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon ?? <MapPinOff className="h-6 w-6" />}
      </div>
      <h3 className="mt-5 text-heading-md text-text">{title}</h3>
      <p className="mx-auto mt-3 max-w-md text-body text-text-muted">{description}</p>
      {actionLabel && onAction ? (
        <Button className="mt-6" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  )
}

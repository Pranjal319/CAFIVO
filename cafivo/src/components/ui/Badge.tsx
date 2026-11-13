import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'default' | 'muted' | 'accent' | 'success'
}

const toneStyles = {
  default: 'bg-surface text-text border border-border',
  muted: 'bg-surface-muted text-text-muted border border-border',
  accent: 'bg-accent/15 text-accent border border-accent/25',
  success: 'bg-success/12 text-success border border-success/25',
} as const

export function Badge({ className, tone = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium',
        toneStyles[tone],
        className,
      )}
      {...props}
    />
  )
}

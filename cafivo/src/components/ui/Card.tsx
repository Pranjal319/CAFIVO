import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

type CardProps = HTMLAttributes<HTMLDivElement>

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-2xl)] border border-border bg-surface shadow-soft transition-theme',
        className,
      )}
      {...props}
    />
  )
}

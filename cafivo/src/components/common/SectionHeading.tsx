import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  description?: string
  align?: 'left' | 'center'
  action?: ReactNode
  className?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4',
        align === 'center' ? 'items-center text-center' : 'items-start',
        className,
      )}
    >
      <div className="flex w-full items-center justify-between gap-4">
        <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
          {eyebrow ? <p className="text-caption text-text-muted">{eyebrow}</p> : null}
          <h2 className="mt-2 font-display text-heading-xl text-text text-balance">
            {title}
          </h2>
          {description ? (
            <p className="mt-3 text-body text-text-muted text-balance">{description}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  )
}

import type { HTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

type ContainerProps = HTMLAttributes<HTMLDivElement>

export function Container({ className, ...props }: ContainerProps) {
  return (
    <div className={cn('mx-auto w-[calc(100%-48px)] max-w-[1280px]', className)} {...props} />
  )
}

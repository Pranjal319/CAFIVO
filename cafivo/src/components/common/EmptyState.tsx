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

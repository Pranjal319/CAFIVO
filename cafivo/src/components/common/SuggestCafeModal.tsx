import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Check, Loader2, ArrowRight } from 'lucide-react'
import { addCommunityCafe } from '../../services/cafeService'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import type { Cafe } from '../../types/cafe'

interface SuggestCafeModalProps {
  isOpen: boolean
  onClose: () => void
  onAdded?: (cafe: Cafe) => void
}

const FACILITY_CHOICES = ['WiFi', 'Outdoor Seating', 'Indoor Seating', 'Air Conditioning', 'Takeaway', 'Pet Friendly']

export function SuggestCafeModal({ isOpen, onClose, onAdded }: SuggestCafeModalProps) {
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)
  const [createdCafe, setCreatedCafe] = useState<Cafe | null>(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    city: '',
    address: '',
    vibe: 'Specialty Coffee',
    description: '',
    openingHours: '',
    website: '',
    facilities: [] as string[],
  })

  if (!isOpen) return null

  const toggleFacility = (label: string) => {
    setFormData((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(label)
        ? prev.facilities.filter((f) => f !== label)
        : [...prev.facilities, label],
    }))
  }

  const handleClose = () => {
    setCreatedCafe(null)
    setError('')
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.name.trim() || !formData.city.trim() || !formData.address.trim()) {
      setError('Name, city, and address are required.')
      return
    }

    setSubmitting(true)
    try {
      const added = await addCommunityCafe(formData)
      setCreatedCafe(added)
      onAdded?.(added)
      setFormData({
        name: '',
        city: '',
        address: '',
        vibe: 'Specialty Coffee',
        description: '',
        openingHours: '',
        website: '',
        facilities: [],
      })
    } catch {
      setError('Unable to save this cafe right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Suggest a cafe"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-enter"
    >
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="relative z-10 w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-surface p-6 sm:p-7 shadow-strong">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 rounded-lg p-1.5 text-text-subtle hover:bg-surface-muted hover:text-text cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {createdCafe ? (
          <div className="py-6 space-y-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-success/30 bg-success/10 text-success">
              <Check className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-medium text-text">Added to Cafivo</h3>
              <p className="mt-1.5 text-sm text-text-muted leading-relaxed">
                {createdCafe.name} is saved locally on this device and appears in Explore results near {createdCafe.city} and under your profile.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                onClick={() => {
                  const id = createdCafe.id
                  handleClose()
                  navigate(`/cafe/${id}`)
                }}
              >
                View cafe <ArrowRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" onClick={handleClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="font-display text-2xl font-medium text-text">Add a cafe</h3>
            <p className="mt-1 text-sm text-text-muted">
              Saved locally as a community listing alongside OpenStreetMap results.
            </p>

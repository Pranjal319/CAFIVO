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

            {error ? (
              <p className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {error}
              </p>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="suggest-name" className="block text-xs font-medium text-text mb-1.5">
                  Cafe name
                </label>
                <Input
                  id="suggest-name"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Solace Roastery"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="suggest-city" className="block text-xs font-medium text-text mb-1.5">
                    City
                  </label>
                  <Input
                    id="suggest-city"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Noida"
                  />
                </div>
                <div>
                  <label htmlFor="suggest-vibe" className="block text-xs font-medium text-text mb-1.5">
                    Category
                  </label>
                  <select
                    id="suggest-vibe"
                    value={formData.vibe}
                    onChange={(e) => setFormData({ ...formData, vibe: e.target.value })}
                    className="h-10 w-full rounded-lg border border-border bg-surface-muted px-3 text-sm text-text focus:border-accent focus:outline-none"
                  >
                    <option value="Specialty Coffee">Specialty Coffee</option>
                    <option value="Work Friendly">Work Friendly</option>
                    <option value="Study Friendly">Study Friendly</option>
                    <option value="Outdoor Seating">Outdoor Seating</option>
                    <option value="Pet Friendly">Pet Friendly</option>
                    <option value="Hidden Gem">Hidden Gem</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="suggest-address" className="block text-xs font-medium text-text mb-1.5">
                  Street address or neighborhood
                </label>
                <Input
                  id="suggest-address"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Sector 62, Noida"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="suggest-hours" className="block text-xs font-medium text-text mb-1.5">
                    Opening hours (optional)
                  </label>
                  <Input
                    id="suggest-hours"
                    value={formData.openingHours}
                    onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                    placeholder="Mo-Su 09:00-22:00"
                  />
                </div>
                <div>
                  <label htmlFor="suggest-web" className="block text-xs font-medium text-text mb-1.5">
                    Website (optional)
                  </label>
                  <Input
                    id="suggest-web"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-text mb-1.5">
                  Verified amenities
                </span>
                <div className="flex flex-wrap gap-2">
                  {FACILITY_CHOICES.map((label) => {
                    const active = formData.facilities.includes(label)
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => toggleFacility(label)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                          active
                            ? 'border-accent bg-accent/15 text-accent font-medium'
                            : 'border-border bg-surface-muted text-text-muted hover:text-text'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="suggest-desc" className="block text-xs font-medium text-text mb-1.5">
                  Short note (optional)
                </label>
                <textarea
                  id="suggest-desc"
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Seating, light, coffee style, or what makes it worth visiting"
                  className="w-full rounded-lg border border-border bg-surface-muted p-3 text-sm text-text placeholder:text-text-subtle focus:border-accent focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button variant="ghost" onClick={handleClose} type="button">
                  Cancel
                </Button>
                <Button variant="primary" type="submit" disabled={submitting}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {submitting ? 'Saving' : 'Save cafe'}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

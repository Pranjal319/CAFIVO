import { describe, it, expect } from 'vitest'
import { parseOpeningHours } from './openingHours'

describe('parseOpeningHours', () => {
  it('handles 24/7 as always open with full week schedule', () => {
    const result = parseOpeningHours('24/7', new Date('2026-05-04T03:00:00'))
    expect(result.isOpen).toBe(true)
    expect(result.is24x7).toBe(true)
    expect(result.schedule).toHaveLength(7)
    expect(result.statusLabel).toBe('Open 24 hours')
  })

  it('returns undefined status for missing or empty hours', () => {
    expect(parseOpeningHours(undefined).isOpen).toBeUndefined()
    expect(parseOpeningHours('   ').isOpen).toBeUndefined()
  })

  it('evaluates standard weekday and weekend rules accurately', () => {
    // Monday 10:00 AM -> open
    const mondayMorning = new Date('2026-05-04T10:00:00')
    const openRes = parseOpeningHours('Mo-Fr 08:00-20:00; Sa-Su 09:00-22:00', mondayMorning)
    expect(openRes.isOpen).toBe(true)
    expect(openRes.schedule).toHaveLength(7)

    // Monday 21:00 PM -> closed
    const mondayNight = new Date('2026-05-04T21:00:00')
    const closedRes = parseOpeningHours('Mo-Fr 08:00-20:00; Sa-Su 09:00-22:00', mondayNight)
    expect(closedRes.isOpen).toBe(false)

    // Sunday 21:00 PM -> open
    const sundayNight = new Date('2026-05-03T21:00:00')
    const sunRes = parseOpeningHours('Mo-Fr 08:00-20:00; Sa-Su 09:00-22:00', sundayNight)
    expect(sunRes.isOpen).toBe(true)
  })

  it('handles closed days and overnight ranges', () => {
    // Tuesday off
    const tuesdayNoon = new Date('2026-05-05T12:00:00')
    const offRes = parseOpeningHours('Mo-Su 09:00-21:00; Tu off', tuesdayNoon)
    expect(offRes.isOpen).toBe(false)
    expect(offRes.statusLabel).toBe('Closed today')

    // Overnight spill: Tuesday 01:00 AM should be open for Mo 18:00-02:00
    const tuesday1am = new Date('2026-05-05T01:00:00')
    const overnightRes = parseOpeningHours('Mo 18:00-02:00', tuesday1am)
    expect(overnightRes.isOpen).toBe(true)
  })

  it('preserves unrecognized strings gracefully without throwing', () => {
    const res = parseOpeningHours('by appointment only')
    expect(res.isOpen).toBeUndefined()
    expect(res.statusLabel).toBe('by appointment only')
    expect(res.schedule).toHaveLength(0)
  })
})

import type { Cafe } from '../types/cafe'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const FREE_MODEL = 'meta-llama/llama-3.2-3b-instruct:free'
const OPENROUTER_KEY_STORAGE = 'cafivo:openrouter-api-key'

export interface AiRecommendationMatch {
  cafeId: string
  name: string
  distance: number
  reason: string
}

export interface AiRecommendationResponse {
  recommendation: string
  recommendedCafeIds: string[]
  matches: AiRecommendationMatch[]
  isAiGenerated: boolean
  sourceNote: string
}

export function getStoredOpenRouterKey(): string {
  try {
    return localStorage.getItem(OPENROUTER_KEY_STORAGE) || ''
  } catch {
    return ''
  }
}

export function setStoredOpenRouterKey(key: string): void {
  try {
    if (key.trim()) {
      localStorage.setItem(OPENROUTER_KEY_STORAGE, key.trim())
    } else {
      localStorage.removeItem(OPENROUTER_KEY_STORAGE)
    }
  } catch {
    // Ignore storage errors
  }
}

function generateHeuristicRecommendation(
  cafes: Cafe[],
  userPrompt: string,
): AiRecommendationResponse {
  const prompt = userPrompt.toLowerCase()
  const scored = cafes.map((cafe) => {
    let score = 0
    const reasons: string[] = []

    if (
      prompt.includes('work') ||
      prompt.includes('laptop') ||
      prompt.includes('focus') ||
      prompt.includes('study') ||
      prompt.includes('code') ||
      prompt.includes('coding') ||
      prompt.includes('wifi')
    ) {
      if (cafe.facilities.includes('WiFi')) {
        score += 4
        reasons.push('Verified WiFi')
      }
      if (cafe.indoorSeating || cafe.facilities.includes('Indoor Seating')) {
        score += 2
        reasons.push('Indoor seating')
      }
      if (cafe.facilities.includes('Air Conditioning')) {
        score += 1
        reasons.push('Air conditioning')
      }
    }

    if (prompt.includes('quiet') || prompt.includes('calm') || prompt.includes('peaceful')) {
      if (cafe.hiddenGem) {
        score += 2
        reasons.push('Independent listing')
      }
      if (cafe.facilities.includes('WiFi') && !cafe.name.toLowerCase().includes('bar')) {
        score += 2
        reasons.push('Work-oriented cafe')
      }
    }

    if (
      prompt.includes('outdoor') ||
      prompt.includes('patio') ||
      prompt.includes('garden') ||
      prompt.includes('open air') ||
      prompt.includes('terrace')
    ) {
      if (cafe.outdoorSeating || cafe.facilities.includes('Outdoor Seating')) {
        score += 5
        reasons.push('Outdoor seating')
      }
    }

    if (prompt.includes('open') || prompt.includes('now') || prompt.includes('late')) {
      if (cafe.isOpen === true) {
        score += 4
        reasons.push('Open now')
      }
    }

    if (
      prompt.includes('coffee') ||
      prompt.includes('espresso') ||
      prompt.includes('brew') ||
      prompt.includes('specialty')
    ) {
      if (cafe.categories.includes('Specialty Coffee')) {
        score += 3
        reasons.push('Specialty coffee tag')
      }
    }

    if (prompt.includes('takeaway') || prompt.includes('quick') || prompt.includes('grab')) {
      if (cafe.takeaway) {
        score += 3
        reasons.push('Takeaway available')
      }
    }

    if (cafe.distance <= 2.0) {
      score += 2
      reasons.push(`${cafe.distance} km away`)
    }

    return { cafe, score, reasons }
  })

  scored.sort((a, b) => b.score - a.score || a.cafe.distance - b.cafe.distance)
  const topMatches = scored.slice(0, 3).filter((s) => s.score > 0)

  if (topMatches.length === 0) {
    const nearest = [...cafes].sort((a, b) => a.distance - b.distance).slice(0, 3)
    return {
      recommendation:
        'No specific amenity tags matched that phrasing, so here are the nearest verified listings in this search area. Attributes not tagged in OpenStreetMap are left blank rather than guessed.',
      recommendedCafeIds: nearest.map((c) => c.id),
      matches: nearest.map((c) => ({
        cafeId: c.id,
        name: c.name,
        distance: c.distance,
        reason: c.facilities.length > 0 ? c.facilities.join(', ') : 'Nearest listing',
      })),
      isAiGenerated: false,
      sourceNote: 'Local rule matcher (verified OSM tags)',
    }
  }

  return {
    recommendation: `Matched ${topMatches.length} ${topMatches.length === 1 ? 'cafe' : 'cafes'} against verified OpenStreetMap tags for "${userPrompt}". Unlisted attributes may still exist in person.`,
    recommendedCafeIds: topMatches.map((m) => m.cafe.id),
    matches: topMatches.map((m) => ({
      cafeId: m.cafe.id,
      name: m.cafe.name,
      distance: m.cafe.distance,
      reason: m.reasons.length > 0 ? m.reasons.join(' · ') : 'Verified cafe listing',
    })),
    isAiGenerated: false,
    sourceNote: 'Local rule matcher (verified OSM tags)',
  }
}

export async function getAiRecommendation(
  cafes: Cafe[],
  userPrompt: string,
  signal?: AbortSignal,
): Promise<AiRecommendationResponse> {
  const apiKey = getStoredOpenRouterKey()
  if (!apiKey) {
    return generateHeuristicRecommendation(cafes, userPrompt)
  }

  const placesContext = cafes.slice(0, 12).map((c, i) => ({
    index: i + 1,
    id: c.id,
    name: c.name,
    distanceKm: c.distance,
    address: c.address,
    cuisine: c.cuisine || 'Not specified',
    facilities: c.facilities.length > 0 ? c.facilities.join(', ') : 'None listed',
    outdoorSeating: c.outdoorSeating ? 'Yes' : 'Not listed',
    wifi: c.facilities.includes('WiFi') ? 'Yes' : 'Not listed',
    openNow: c.isOpen === true ? 'Open' : c.isOpen === false ? 'Closed' : 'Unknown',
    openingHours: typeof c.openingHours === 'string' ? c.openingHours : 'Not listed',
  }))

  const systemMessage = [
    'You are Cafivo, a concise cafe concierge.',
    'Rules:',
    '1. Recommend only cafes from the provided JSON list.',
    '2. Never invent ratings, WiFi, power outlets, or noise levels that are not listed.',
    '3. Keep output plain text (no markdown bold/asterisks), concise, and practical.',
  ].join('\n')

  const userMessage = `Question: "${userPrompt}"\n\nCafes:\n${JSON.stringify(placesContext, null, 2)}`

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Cafivo Cafe Discovery',
      },
      body: JSON.stringify({
        model: FREE_MODEL,
        messages: [
          { role: 'system', content: systemMessage },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.3,
        max_tokens: 450,
      }),
      signal,
    })

    if (!response.ok) {
      return generateHeuristicRecommendation(cafes, userPrompt)
    }

    const data = await response.json()
    const rawContent: string | undefined = data.choices?.[0]?.message?.content
    if (!rawContent) {
      return generateHeuristicRecommendation(cafes, userPrompt)
    }

    const cleanContent = rawContent.replace(/\*\*/g, '').replace(/^#+\s*/gm, '').trim()
    const mentioned = cafes.filter((c) =>
      cleanContent.toLowerCase().includes(c.name.toLowerCase()),
    )
    const fallbackMatches = mentioned.length > 0 ? mentioned.slice(0, 3) : cafes.slice(0, 2)

    return {
      recommendation: cleanContent,
      recommendedCafeIds: fallbackMatches.map((c) => c.id),
      matches: fallbackMatches.map((c) => ({
        cafeId: c.id,
        name: c.name,
        distance: c.distance,
        reason: c.facilities.length > 0 ? c.facilities.slice(0, 3).join(' · ') : 'Mentioned match',
      })),
      isAiGenerated: true,
      sourceNote: `OpenRouter (${FREE_MODEL})`,
    }
  } catch (err) {
    if (signal?.aborted) throw err
    return generateHeuristicRecommendation(cafes, userPrompt)
  }
}

export async function askAboutSingleCafe(
  cafe: Cafe,
  question: string,
  signal?: AbortSignal,
): Promise<{ answer: string; isAiGenerated: boolean; sourceNote: string }> {
  const apiKey = getStoredOpenRouterKey()
  if (apiKey) {
    const res = await getAiRecommendation([cafe], question, signal)
    return {
      answer: res.recommendation,
      isAiGenerated: res.isAiGenerated,
      sourceNote: res.sourceNote,
    }
  }

  const p = question.toLowerCase()
  const lines: string[] = []

  if (p.includes('work') || p.includes('laptop') || p.includes('study')) {
    const hasWifi = cafe.facilities.includes('WiFi')
    const hasIndoor = cafe.indoorSeating || cafe.facilities.includes('Indoor Seating')
    lines.push(`WiFi: ${hasWifi ? 'Verified in place data' : 'Not listed'}`)
    lines.push(`Indoor seating: ${hasIndoor ? 'Verified in place data' : 'Not listed'}`)
    lines.push('Power outlets: Not listed in OpenStreetMap')
    lines.push('Noise level: Not measured in OpenStreetMap')
    lines.push(
      hasWifi
        ? 'Summary: Tagged with WiFi, suitable for laptop sessions. Bring backup power if staying long.'
        : 'Summary: WiFi is unlisted, so bring a hotspot if working remotely.',
    )
  } else if (p.includes('outdoor') || p.includes('patio') || p.includes('terrace')) {
    lines.push(
      cafe.outdoorSeating || cafe.facilities.includes('Outdoor Seating')
        ? `Outdoor seating is verified in OpenStreetMap for ${cafe.name}.`
        : `Outdoor seating is not listed for ${cafe.name} in current OpenStreetMap records.`,
    )
  } else if (p.includes('hour') || p.includes('open') || p.includes('close')) {
    const status =
      cafe.isOpen === true ? 'Open now' : cafe.isOpen === false ? 'Closed now' : 'Status unknown'
    lines.push(`Current status: ${status}`)
    lines.push(
      `Opening hours: ${typeof cafe.openingHours === 'string' ? cafe.openingHours : 'Not listed in OpenStreetMap'}`,
    )
  } else if (p.includes('food') || p.includes('coffee') || p.includes('menu')) {
    lines.push(
      `Cuisine: ${cafe.cuisine ? cafe.cuisine.replace(/_/g, ' ') : 'Not specified in place data'}`,
    )
    if (cafe.popularDishes?.length) {
      lines.push(`Specialties: ${cafe.popularDishes.join(', ')}`)
    }
    if (cafe.takeaway) lines.push('Takeaway: Available')
  } else {
    lines.push(`Address: ${cafe.address}`)
    lines.push(
      `Status: ${cafe.isOpen === true ? 'Open now' : cafe.isOpen === false ? 'Closed now' : 'Hours unlisted'}`,
    )
    lines.push(
      `Tagged amenities: ${cafe.facilities.length > 0 ? cafe.facilities.join(', ') : 'None tagged'}`,
    )
  }

  return {
    answer: lines.join('\n'),
    isAiGenerated: false,
    sourceNote: 'Verified place data summary',
  }
}

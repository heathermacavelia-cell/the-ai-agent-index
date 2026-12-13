// THE AGENCY LIST PAGE RULES (hub redesign 2026-12-13, after Clutch's directory page):
// pages of 25, the sort menu, and the service-focus bar on Verified cards.
import type { Agency } from '@/types/agency'
import { isPaidAgency } from '@/lib/agencyTier'

export const AGENCIES_PER_PAGE = 25

// ?page= from the address: a whole number from 1, anything else is page 1.
export function pageParam(raw: string | string[] | undefined): number {
  const v = Array.isArray(raw) ? raw[0] : raw
  const n = v && /^\d{1,4}$/.test(v) ? parseInt(v, 10) : 1
  return n >= 1 ? n : 1
}
export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / AGENCIES_PER_PAGE))
}
// The address of page n of a list. Page 1 is the plain address.
export function pageHref(basePath: string, n: number): string {
  return n > 1 ? `${basePath}?page=${n}` : basePath
}
// The page numbers to draw: first, last, and two either side of the current one. 0 = a gap.
export function pageNumbers(current: number, last: number): number[] {
  const out: number[] = []
  for (let n = 1; n <= last; n++) {
    if (n === 1 || n === last || Math.abs(n - current) <= 2) out.push(n)
    else if (out[out.length - 1] !== 0) out.push(0)
  }
  return out
}

// SORT MENU. 'recommended' is the ruled hub order (lib/agencySearch.ts compareAgencies) and the default.
export type AgencySort = 'recommended' | 'rating' | 'newest'
export const AGENCY_SORTS: { value: AgencySort; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'newest', label: 'Newest' },
]
// Highest rated: reviews on this site first, then the Clutch rating; unrated agencies keep the hub order below them.
export function ratingValue(a: Agency): number {
  if (a.rating_avg > 0 && a.rating_count > 0) return 10 + a.rating_avg
  if (a.clutch_rating && a.clutch_rating > 0) return a.clutch_rating
  return 0
}
// Newest: by the DAY a listing went live, and inside a day by when it was submitted (141 listings were
// approved together on 2026-12-11 and share one go-live time).
export function compareNewest(a: Agency, b: Agency): number {
  const day = (x: Agency) => (x.went_live_at ?? x.created_at ?? '').slice(0, 10)
  return day(b).localeCompare(day(a)) || (b.created_at ?? '').localeCompare(a.created_at ?? '')
}

// SERVICE FOCUS (Verified only): how an agency says its work splits across up to four services,
// e.g. {"ai-agent-building": 50, "workflow-automation": 30, "voice-agents": 20}. Supplied by the agency,
// stored by SQL in agencies.service_focus. Shown only when it is complete: 2-4 services the listing
// carries, whole numbers, adding up to 100. Anything else and the card keeps the plain list.
export type FocusPart = { tag: string; pct: number }
export function serviceFocus(a: Agency): FocusPart[] | null {
  if (!isPaidAgency(a)) return null
  const raw = a.service_focus
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const parts: FocusPart[] = []
  for (const [tag, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > 100) return null
    if (!a.service_tags.includes(tag)) return null
    parts.push({ tag, pct: v })
  }
  if (parts.length < 2 || parts.length > 4) return null
  if (parts.reduce((s, p) => s + p.pct, 0) !== 100) return null
  return parts.sort((x, y) => y.pct - x.pct)
}
export const FOCUS_COLORS = ['#047857', '#34D399', '#0891B2', '#93C5FD']

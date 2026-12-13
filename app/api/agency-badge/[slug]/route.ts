// The Verified Agency badge an agency places on its own site (plan doc 4b item e, built 2026-12-13).
// An SVG served from here, so it is always current: while the agency is a Verified Agency it shows the
// badge; once the year lapses, or the listing is gone, it serves an invisible 1x1 image - never a false
// badge on someone's site (same policy as the agent badges, app/api/badge).
export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { isVerified } from '@/lib/agencyTier'
import type { Agency } from '@/types/agency'

const THEMES = {
  dark:    { bg: '#0F172A', border: '#1F2937', sub: '#94A3B8', main: '#F9FAFB', accent: '#34D399' },
  light:   { bg: '#FFFFFF', border: '#D1D5DB', sub: '#6B7280', main: '#111827', accent: '#047857' },
  outline: { bg: 'none',    border: '#9CA3AF', sub: '#6B7280', main: '#374151', accent: '#047857' },
} as const
type Theme = keyof typeof THEMES

const TRANSPARENT = '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>'
const AGENCY_BADGE_WIDTH = 214

function render(theme: Theme, year: string): string {
  const t = THEMES[theme]
  const w = AGENCY_BADGE_WIDTH
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="54" role="img" aria-label="Verified Agency on The AI Agent Index">'
    + '<rect x="0.5" y="0.5" width="' + (w - 1) + '" height="53" rx="6" fill="' + t.bg + '" stroke="' + t.border + '"/>'
    + '<g transform="translate(13,15)">'
    + '<circle cx="12" cy="12" r="11" fill="none" stroke="' + t.accent + '" stroke-width="1.8"/>'
    + '<path d="M7 12.4l3.4 3.4L17.2 9" fill="none" stroke="' + t.accent + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
    + '</g>'
    + '<text x="48" y="22" font-family="system-ui, -apple-system, sans-serif" font-size="9" letter-spacing="0.08em" fill="' + t.sub + '">THE AI AGENT INDEX</text>'
    + '<text x="48" y="39" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" fill="' + t.main + '">Verified Agency ' + year + '</text>'
    + '</svg>'
}

function svg(body: string, maxAge: number) {
  return new NextResponse(body, { status: 200, headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, s-maxage=' + maxAge + ', must-revalidate' } })
}

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  const themeParam = new URL(req.url).searchParams.get('theme') ?? ''
  const theme: Theme = themeParam in THEMES ? (themeParam as Theme) : 'light'
  const { data } = await createClient()
    .from('agencies')
    .select('listing_tier, verified_until, last_verified_at, is_active')
    .eq('slug', params.slug)
    .maybeSingle()
  if (!data || !data.is_active || !isVerified(data as Pick<Agency, 'listing_tier'> & { verified_until?: string | null })) return svg(TRANSPARENT, 300)
  // The year we last checked the agency against its site (the date on the profile's badge).
  const checked = data.last_verified_at ? new Date(data.last_verified_at) : new Date()
  return svg(render(theme, String(checked.getUTCFullYear())), 3600)
}

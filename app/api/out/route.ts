import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { cleanTrackPath } from '@/lib/trackPath'

// Records one click on a link that sends a reader to a vendor's site.
// Called by components/OutboundClickTracker.tsx with navigator.sendBeacon, so
// the reader's click is never delayed or changed. The link itself is untouched.
//
// Stored in traffic_logs as path /out/{slug}/{from}, visitor_type 'human',
// with from_path = the page the click happened on.

export const dynamic = 'force-dynamic'

// banner = the listing's own premium banner; sponsor = a paid banner on a
// competitor's listing; category = the category page sponsor slot;
// consider = the "Also consider" box on a competitor's listing;
// pricing-section = the "See {name} pricing" link in the listing's pricing section;
// tip-listing / tip-category / tip-hub = the PartnerTip box (components/PartnerTip.tsx).
const SOURCES = new Set(['listing', 'pricing', 'compare', 'stack', 'banner', 'sponsor', 'category', 'consider', 'pricing-section', 'tip-listing', 'tip-category', 'tip-hub'])
const BOT_UA = /bot|crawler|spider|scraper|fetcher|curl|wget|python-requests|axios|node-fetch|Go-http-client|Java\/|HeadlessChrome/i

export async function POST(request: NextRequest) {
  try {
    const ua = request.headers.get('user-agent') ?? ''
    if (!ua || BOT_UA.test(ua)) return new NextResponse(null, { status: 204 })

    // Only the live site is counted. Preview builds share this database, so
    // without this check our own test loads on a preview became vendor numbers.
    const host = (request.headers.get('host') ?? '').toLowerCase().replace(/^www\./, '')
    if (host !== 'theaiagentindex.com') return new NextResponse(null, { status: 204 })

    const body = JSON.parse(await request.text())
    const slug = typeof body?.slug === 'string' ? body.slug : ''
    const from = typeof body?.from === 'string' && SOURCES.has(body.from) ? body.from : 'listing'
    if (!/^[a-z0-9-]{1,100}$/.test(slug)) return new NextResponse(null, { status: 204 })

    const supabase = createServiceClient()
    const { data: agent } = await supabase
      .from('agents')
      .select('slug')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
    if (!agent) return new NextResponse(null, { status: 204 })

    const windowStart = new Date()
    windowStart.setSeconds(0, 0)
    const row = {
      window_start: windowStart.toISOString(),
      path: '/out/' + slug + '/' + from,
      visitor_type: 'human',
      bot_name: null,
      referrer_domain: null,
      hit_count: 1,
    }
    const { error } = await supabase.from('traffic_logs').insert({ ...row, from_path: cleanTrackPath(body?.page) })
    // If the from_path column is ever missing, the click is still counted.
    if (error) await supabase.from('traffic_logs').insert(row)
  } catch {
    // Never let tracking break anything for the reader.
  }
  return new NextResponse(null, { status: 204 })
}

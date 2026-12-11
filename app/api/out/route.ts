import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { cleanTrackPath } from '@/lib/trackPath'

// Records one click on a link that sends a reader to a vendor's site.
// Called by components/OutboundClickTracker.tsx with navigator.sendBeacon, so
// the reader's click is never delayed or changed. The link itself is untouched.
//
// Stored in traffic_logs as path /out/{slug}/{from}, visitor_type 'human',
// with from_path = the page the click happened on.
//
// Agency clicks (body.agency instead of body.slug, since 2026-12-11) are stored
// as /out/agency/{slug}/{from}. They need their own path because an agency and an
// agent may share a slug. The vendor stats rollup maps /out/ rows to an agent by
// the second part of the path and drops any that match no agent, so these rows
// never reach an agent's numbers (no agent may be given the slug 'agency').

export const dynamic = 'force-dynamic'

// banner = the listing's own premium banner; sponsor = a paid banner on a
// competitor's listing; category = the category page sponsor slot;
// consider = the "Also consider" box on a competitor's listing;
// pricing-section = the "See {name} pricing" link in the listing's pricing section;
// tip-listing / tip-category / tip-hub = the PartnerTip box (components/PartnerTip.tsx).
const SOURCES = new Set(['listing', 'pricing', 'compare', 'stack', 'banner', 'sponsor', 'category', 'consider', 'pricing-section', 'tip-listing', 'tip-category', 'tip-hub'])
// profile = the Visit Website button on the agency's own page; hub = the Visit
// website link on a Verified card on /ai-automation-agencies.
const AGENCY_SOURCES = new Set(['profile', 'hub'])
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

    if (typeof body?.agency === 'string') {
      const agencySlug = body.agency
      const agencyFrom = typeof body?.from === 'string' && AGENCY_SOURCES.has(body.from) ? body.from : 'profile'
      if (!/^[a-z0-9-]{1,100}$/.test(agencySlug)) return new NextResponse(null, { status: 204 })
      const svc = createServiceClient()
      const { data: agency } = await svc
        .from('agencies')
        .select('slug')
        .eq('slug', agencySlug)
        .eq('is_active', true)
        .maybeSingle()
      if (!agency) return new NextResponse(null, { status: 204 })
      const at = new Date()
      at.setSeconds(0, 0)
      await svc.from('traffic_logs').insert({
        window_start: at.toISOString(),
        path: '/out/agency/' + agencySlug + '/' + agencyFrom,
        visitor_type: 'human',
        bot_name: null,
        referrer_domain: null,
        hit_count: 1,
        from_path: cleanTrackPath(body?.page),
      })
      return new NextResponse(null, { status: 204 })
    }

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

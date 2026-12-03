import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

// Records one click on a /find result card: which search it came from, which
// agent, and its position in the list. Called with navigator.sendBeacon from
// app/find/FindClient.tsx, so the visitor's click is never delayed or changed.
// Stored in match_clicks. Added 2026-12-03 so we can tell whether /find sends
// people on to listings.

export const dynamic = 'force-dynamic'

const BOT_UA = /bot|crawler|spider|scraper|fetcher|curl|wget|python-requests|axios|node-fetch|Go-http-client|Java\/|HeadlessChrome/i
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function POST(request: NextRequest) {
  try {
    const ua = request.headers.get('user-agent') ?? ''
    if (!ua || BOT_UA.test(ua)) return new NextResponse(null, { status: 204 })

    const body = JSON.parse(await request.text())
    const id = typeof body?.id === 'string' ? body.id : ''
    const slug = typeof body?.slug === 'string' ? body.slug : ''
    const position = typeof body?.position === 'number' && body.position >= 1 && body.position <= 50 ? Math.round(body.position) : null
    if (!UUID.test(id) || !/^[a-z0-9-]{1,100}$/.test(slug)) return new NextResponse(null, { status: 204 })

    const supabase = createServiceClient()
    await supabase.from('match_clicks').insert({ match_query_id: id, slug, position })
  } catch {
    // Never let tracking break anything for the visitor.
  }
  return new NextResponse(null, { status: 204 })
}

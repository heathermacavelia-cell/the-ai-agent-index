import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { currentPlacements, summarise, syncPlacements } from '@/lib/placements'

// Admin only (the box on /admin/stats-email).
//   action 'plan' - works out where listings are shown right now and returns
//                   COUNTS ONLY. Saves nothing. On a preview build it runs
//                   without the password, so a build can be checked before it
//                   is merged; it never returns a listing or a page name there.
//   action 'sync' - the same list, saved: what the nightly run does
//                   (/api/cron/vendor-placements). Password always required.
//                   Use it after changing a sponsor or a guide's cards if the
//                   numbers should pick the change up before tomorrow.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const authed = !!process.env.ADMIN_PASSWORD && req.headers.get('x-admin-password') === process.env.ADMIN_PASSWORD
  try {
    const body = await req.json()
    const supabase = createServiceClient()

    if (body?.action === 'plan') {
      if (!authed && process.env.VERCEL_ENV === 'production') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      const rows = await currentPlacements(supabase)
      const { count } = await supabase.from('vendor_placements').select('id', { count: 'exact', head: true }).is('to_day', null)
      const slug = typeof body?.slug === 'string' && /^[a-z0-9-]{1,100}$/.test(body.slug) ? body.slug : ''
      return NextResponse.json({
        now: summarise(rows),
        saved_open: count ?? null,
        // With the password, one listing's own placements can be listed.
        ...(authed && slug ? { listing: rows.filter((r) => r.slug === slug) } : {}),
        ...(slug && !authed ? { listing_counts: summarise(rows.filter((r) => r.slug === slug)) } : {}),
      })
    }

    if (body?.action === 'sync') {
      if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      return NextResponse.json({ ok: true, ...(await syncPlacements(supabase)) })
    }

    if (!authed) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Failed' }, { status: 500 })
  }
}

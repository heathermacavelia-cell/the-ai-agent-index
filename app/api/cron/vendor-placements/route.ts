import { createServiceClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { syncPlacements } from '@/lib/placements'

// Nightly: record where each listing is shown on pages other than its own
// (guide cards, category spotlights, sponsor strips, the homepage). The list is
// worked out by lib/placements.ts from the same rules the pages use and saved
// to vendor_placements with the day each placement began and ended. The vendor
// stats panel and the two-week email count views of those pages from it
// (vendor_shown). This route changes nothing a visitor sees.
//
// If the list cannot be worked out in full, nothing is saved: the database
// function also refuses a list that is suddenly less than half the size.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  try {
    const out = await syncPlacements(createServiceClient())
    return NextResponse.json({ ok: true, ...out })
  } catch (err: any) {
    console.error('vendor placements sync failed:', err?.message)
    return NextResponse.json({ error: err?.message ?? 'Placements sync failed' }, { status: 500 })
  }
}

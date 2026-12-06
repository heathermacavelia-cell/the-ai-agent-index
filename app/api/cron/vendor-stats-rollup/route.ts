import { createServiceClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'

// Nightly: copy the last three finished days of traffic for every listing from
// the raw traffic log (traffic_logs) to the per-listing daily summary table
// (vendor_stats_daily). The vendor stats panel and the vendor emails read the
// summary, so a long window no longer scans the whole log.
//
// Days are Toronto calendar days. Only finished days are written: today's
// numbers are read live from the log by vendor_stats(). Re-running a day
// replaces it, so three days back covers a missed night or a late correction.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const torontoDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(d)

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const now = Date.now()
  const to = torontoDay(new Date(now))
  const from = torontoDay(new Date(now - 3 * 86400000))
  const supabase = createServiceClient()
  const { error } = await supabase.rpc('vendor_stats_rollup', { p_from: from, p_to: to })
  if (error) {
    console.error('vendor stats rollup failed:', error.message)
    return NextResponse.json({ error: error.message, from, to }, { status: 500 })
  }
  return NextResponse.json({ ok: true, from, to })
}

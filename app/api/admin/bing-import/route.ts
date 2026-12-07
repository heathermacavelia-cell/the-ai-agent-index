import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'

// Stores one reading of Bing Webmaster Tools' AI Performance report (Microsoft
// Copilot citations per page, and the searches behind them).
//
// Bing has no API for that report, so a scheduled task reads it in Heather's
// browser once a week and posts the rows here (Heather 2026-12-06: "you need
// to automate pulling the numbers until we have API access").
//
// This is the ONE write the task may make without her. It is deliberately
// narrow: its own token (BING_IMPORT_TOKEN, not the admin password), and all
// it can do is replace the rows of one reading in one table (vendor_bing_ai).
// It cannot touch a listing, a claim, an email or anything else.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DAY = /^\d{4}-\d{2}-\d{2}$/
const PATH_OK = /^\/(agents|compare|alternatives)\/[a-z0-9-]+$/
const MAX_ROWS = 3000

function tokenOk(given: string | null): boolean {
  const want = process.env.BING_IMPORT_TOKEN ?? ''
  if (want.length < 32 || !given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(want)
  return a.length === b.length && timingSafeEqual(a, b)
}

function pathOf(v: unknown): string | null {
  if (typeof v !== 'string') return null
  let p = v.trim()
  try { if (/^https?:\/\//i.test(p)) { const u = new URL(p); if (u.hostname !== 'theaiagentindex.com') return null; p = u.pathname } } catch { return null }
  p = p.replace(/\/+$/, '')
  return PATH_OK.test(p) ? p : null
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '')

export async function POST(req: NextRequest) {
  if (!tokenOk(req.headers.get('x-import-token'))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const body = await req.json()
    const pulledOn = String(body?.pulled_on ?? '')
    const windowDays = Number(body?.window_days)
    const today = new Date().toISOString().slice(0, 10)
    if (!DAY.test(pulledOn) || pulledOn > today || Date.parse(today) - Date.parse(pulledOn) > 3 * 86400000) {
      return NextResponse.json({ error: 'pulled_on must be today or one of the last three days, YYYY-MM-DD' }, { status: 400 })
    }
    if (![7, 30].includes(windowDays)) return NextResponse.json({ error: 'window_days must be 7 or 30' }, { status: 400 })
    const input: unknown[] = Array.isArray(body?.rows) ? body.rows : []
    if (input.length === 0 || input.length > MAX_ROWS) return NextResponse.json({ error: 'rows: between 1 and ' + MAX_ROWS + ' at a time' }, { status: 400 })

    // p = page, q = the AI's search ('' on a page's total row), n = citations.
    const rows: { p: string; q: string; intent: string; topic: string; n: number }[] = []
    let skipped = 0
    for (const r of input as Record<string, unknown>[]) {
      const p = pathOf(r?.p)
      const n = Math.round(Number(r?.n))
      if (!p || !Number.isFinite(n) || n < 0 || n > 10000000) { skipped++; continue }
      rows.push({ p, q: text(r?.q, 300), intent: text(r?.intent, 60), topic: text(r?.topic, 120), n })
    }
    if (rows.length === 0) return NextResponse.json({ error: 'No usable rows (listing, comparison and alternatives pages only)', skipped }, { status: 400 })

    const supabase = createServiceClient()
    const { data, error } = await supabase.rpc('bing_store', { p_pulled_on: pulledOn, p_window: windowDays, p_rows: rows, p_clear: body?.clear === true })
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, pulled_on: pulledOn, window_days: windowDays, received: input.length, skipped, stored: Number(data) || 0 })
  } catch (err: any) {
    console.error('bing import failed:', err?.message)
    return NextResponse.json({ error: err?.message ?? 'Failed' }, { status: 500 })
  }
}

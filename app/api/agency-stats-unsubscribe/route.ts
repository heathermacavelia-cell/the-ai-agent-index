import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { agencyStatsUnsubSignature } from '@/lib/agencyStats'

export const dynamic = 'force-dynamic'

// Stops the monthly agency stats email for one agency. It changes nothing on
// the listing: the quote form, the badge and the stats page all still work.
// (Our other unsubscribe link, queue-unsubscribe, also removes the quote form,
// which a paying agency must never lose by turning a report off.)
function valid(req: NextRequest): string | null {
  const params = new URL(req.url).searchParams
  const slug = params.get('s') ?? ''
  if (!/^[a-z0-9-]{1,100}$/.test(slug) || params.get('t') !== agencyStatsUnsubSignature(slug)) return null
  return slug
}

async function optOut(slug: string): Promise<boolean> {
  const supabase = createServiceClient()
  const { data } = await supabase.from('agencies').select('id').eq('slug', slug).maybeSingle()
  if (!data?.id) return false
  const { error } = await supabase.from('agency_stats_emails').upsert({ agency_id: data.id, opted_out: true, updated_at: new Date().toISOString() }, { onConflict: 'agency_id' })
  return !error
}

const page = (message: string) =>
  new NextResponse(
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>The AI Agent Index</title></head>' +
    '<body style="font-family:Helvetica,Arial,sans-serif;max-width:480px;margin:6rem auto;padding:0 1.5rem;text-align:center;color:#334155"><p style="font-size:16px;line-height:1.6">' + message + '</p></body></html>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  )

const INVALID = 'This link is not valid. Reply to our email and we will remove you by hand.'

// GET only shows a confirm button. Company email scanners open every link in an
// email to check it, and a GET that opted people out would unsubscribe them
// without anyone clicking (same rule as /api/stats-unsubscribe).
export async function GET(req: NextRequest) {
  const slug = valid(req)
  if (!slug) return page(INVALID)
  const action = '/api/agency-stats-unsubscribe?s=' + encodeURIComponent(slug) + '&t=' + encodeURIComponent(new URL(req.url).searchParams.get('t') ?? '')
  return page(
    'Stop the monthly stats email about your agency listing?</p>' +
    '<form method="post" action="' + action + '" style="margin-top:1.25rem">' +
    '<button type="submit" style="font:inherit;font-size:15px;padding:0.6rem 1.25rem;border-radius:6px;border:1px solid #334155;background:#334155;color:#fff;cursor:pointer">Yes, stop these emails</button>' +
    '</form><p style="font-size:13px;color:#64748B;margin-top:1rem">Your listing and your quote requests are not affected either way.'
  )
}

export async function POST(req: NextRequest) {
  const slug = valid(req)
  const ok = slug ? await optOut(slug) : false
  // A mail app's one-click unsubscribe posts "List-Unsubscribe=One-Click"; it only needs a 200.
  const type = req.headers.get('content-type') || ''
  const body = type.includes('application/x-www-form-urlencoded') ? await req.text() : ''
  if (body.includes('List-Unsubscribe=One-Click')) return NextResponse.json({ success: ok })
  return ok
    ? page("Done. We won't send you the monthly stats email again. Your listing and your quote requests are not affected.")
    : page(INVALID)
}

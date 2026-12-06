import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { statsEmailSignature } from '@/lib/vendorStatsEmail'

export const dynamic = 'force-dynamic'

// Stops the vendor stats emails for every claim held by the same address.
// It changes nothing on the listing, and the stats page itself still works.
async function optOut(req: NextRequest): Promise<boolean> {
  const params = new URL(req.url).searchParams
  const claimId = params.get('c') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(claimId) || params.get('t') !== statsEmailSignature(claimId)) return false
  const supabase = createServiceClient()
  const { data } = await supabase.from('agent_claims').select('claimant_email').eq('id', claimId).maybeSingle()
  await supabase.from('agent_claims').update({ stats_frequency: 'off' }).eq('id', claimId)
  const email = String(data?.claimant_email ?? '').trim()
  if (email) await supabase.from('agent_claims').update({ stats_frequency: 'off' }).ilike('claimant_email', email.replace(/[%_\\]/g, '\\$&'))
  return true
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
// without anyone clicking (same rule as /api/outreach-unsubscribe, 2026-11-17).
export async function GET(req: NextRequest) {
  const params = new URL(req.url).searchParams
  const claimId = params.get('c') ?? ''
  if (!/^[0-9a-f-]{36}$/i.test(claimId) || params.get('t') !== statsEmailSignature(claimId)) return page(INVALID)
  const action = '/api/stats-unsubscribe?c=' + encodeURIComponent(claimId) + '&t=' + encodeURIComponent(params.get('t') ?? '')
  return page(
    'Stop the stats emails about your listing?</p>' +
    '<form method="post" action="' + action + '" style="margin-top:1.25rem">' +
    '<button type="submit" style="font:inherit;font-size:15px;padding:0.6rem 1.25rem;border-radius:6px;border:1px solid #334155;background:#334155;color:#fff;cursor:pointer">Yes, stop these emails</button>' +
    '</form><p style="font-size:13px;color:#64748B;margin-top:1rem">Your listing is not affected either way.'
  )
}

export async function POST(req: NextRequest) {
  const ok = await optOut(req)
  // A mail app's one-click unsubscribe posts "List-Unsubscribe=One-Click"; it only needs a 200.
  const type = req.headers.get('content-type') || ''
  const body = type.includes('application/x-www-form-urlencoded') ? await req.text() : ''
  if (body.includes('List-Unsubscribe=One-Click')) return NextResponse.json({ success: ok })
  return ok
    ? page("Done. We won't send you stats emails again. Your listing is not affected, and your stats page still works.")
    : page(INVALID)
}

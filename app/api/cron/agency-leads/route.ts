// DAILY: settles held quote requests (ruled 2026-12-11, Heather).
//   - the agency has since become Verified -> send the request, tell the buyer
//   - otherwise, past its hold date          -> tell the buyer, blank their details
// Release is checked first, so an agency that verifies on the last day still gets it.
// Add ?dry=1 to see what a run would do without sending or changing anything.
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { agencyEmail } from '@/lib/privateContacts'
import { notifyAdmin } from '@/lib/adminNotify'
import { isPaidAgency } from '@/lib/agencyTier'
import { leadToAgency, buyerReleased, buyerExpired, sendMail, type LeadRow } from '@/lib/agencyLeads'
import type { Agency } from '@/types/agency'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

type AgencyBits = Pick<Agency, 'id' | 'name' | 'slug' | 'listing_tier' | 'contact_email'> & { verified_until: string | null }

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const dry = new URL(req.url).searchParams.get('dry') === '1'
  const db = createServiceClient()

  const { data, error } = await db.from('agency_leads').select('*').eq('status', 'held').eq('source', 'direct').limit(500)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const held = (data ?? []) as LeadRow[]
  if (held.length === 0) return NextResponse.json({ held: 0, released: [], expired: [] })

  const ids = Array.from(new Set(held.map(l => l.agency_id)))
  const { data: agencyRows } = await db.from('agencies').select('id, name, slug, listing_tier, verified_until, contact_email, is_active').in('id', ids)
  const agencies = new Map(((agencyRows ?? []) as (AgencyBits & { is_active: boolean })[]).map(a => [a.id, a]))

  const released: string[] = []
  const expired: string[] = []
  const failed: string[] = []
  const now = Date.now()

  for (const l of held) {
    const a = agencies.get(l.agency_id)
    if (!a) continue // the agency row was deleted; the cascade removes its requests
    const ref = { name: a.name, slug: a.slug }

    if (a.is_active && isPaidAgency(a)) {
      released.push(a.slug + ' <- ' + (l.buyer_email ?? '?'))
      if (dry) continue
      const to = await agencyEmail(db, a.id, a.contact_email)
      const sent = to ? await sendMail(leadToAgency(to, ref, l as LeadRow & { created_at: string }, 'released')) : false
      if (!sent) { failed.push(a.slug + ' (release: ' + (to ? 'send failed' : 'no address') + ')'); continue }
      const at = new Date().toISOString()
      await db.from('agency_leads').update({ status: 'released', delivered_at: at, agency_notified_at: at }).eq('id', l.id)
      await sendMail(buyerReleased(l, ref))
      continue
    }

    if (l.expires_at && Date.parse(l.expires_at) <= now) {
      expired.push(a.slug)
      if (dry) continue
      await sendMail(buyerExpired(l, ref))
      await db.from('agency_leads').update({ status: 'expired', buyer_name: null, buyer_email: null, buyer_company: null, need: null }).eq('id', l.id)
    }
  }

  if (!dry && (released.length || failed.length)) {
    await notifyAdmin('Held quote requests: ' + released.length + ' released' + (failed.length ? ', ' + failed.length + ' FAILED' : ''),
      [['Released', released.join('; ')], ['Expired', expired.join('; ')], ['Failed - forward by hand', failed.join('; ')]], null)
  }
  return NextResponse.json({ dry, held: held.length, released, expired, failed })
}

// DAILY: settles held quote requests (ruled 2026-12-11, Heather).
//   - the agency has since become Verified -> send the request, tell the buyer
//   - otherwise, past its hold date          -> tell the buyer, blank their details
// Release is checked first, so an agency that verifies on the last day still gets it.
// Then (2026-12-12): three days after a request reached an agency (directly, as a
// copy, or through Get matched), the buyer is asked "did an agency reply?"; replies
// come to hello@. A Get matched brief is one request: its first agency's row is the
// parent (source 'matched', no parent_id) and the other agencies' rows point at it.
// Add ?dry=1 to see what a run would do without sending or changing anything.
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { agencyEmail } from '@/lib/privateContacts'
import { notifyAdmin } from '@/lib/adminNotify'
import { isPaidAgency } from '@/lib/agencyTier'
import { leadToAgency, buyerReleased, buyerExpired, buyerCheckin, sendMail, type LeadRow } from '@/lib/agencyLeads'
import type { Agency } from '@/types/agency'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DAY = 86400000
const CHECKIN_DAYS = 3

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

  const ids = Array.from(new Set(held.map(l => l.agency_id)))
  const { data: agencyRows } = ids.length ? await db.from('agencies').select('id, name, slug, listing_tier, verified_until, contact_email, is_active').in('id', ids) : { data: [] }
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
      await db.from('agency_leads').update({ status: 'released', delivered_at: at, agency_notified_at: at, delivery_reason: 'released' }).eq('id', l.id)
      await sendMail(buyerReleased(l, ref))
      continue
    }

    if (l.expires_at && Date.parse(l.expires_at) <= now) {
      expired.push(a.slug)
      if (dry) continue
      await sendMail(buyerExpired(l, ref))
      await db.from('agency_leads').update({ status: 'expired', buyer_name: null, buyer_email: null, buyer_company: null, buyer_phone: null, need: null }).eq('id', l.id)
    }
  }

  // ---- 3-day check-in. One email per request, naming every agency it reached
  // at least three days ago. Flagged and expired requests are left out.
  const checkins: string[] = []
  const cutoff = new Date(now - CHECKIN_DAYS * DAY).toISOString()
  const oldest = new Date(now - 30 * DAY).toISOString()
  const { data: due } = await db.from('agency_leads').select('*')
    .in('source', ['direct', 'matched']).is('parent_id', null).in('status', ['delivered', 'released', 'held'])
    .is('checkin_sent_at', null).not('buyer_email', 'is', null)
    .lte('created_at', cutoff).gte('created_at', oldest).limit(200)
  const parents = (due ?? []) as LeadRow[]
  if (parents.length > 0) {
    const { data: copyRows } = await db.from('agency_leads').select('parent_id, agency_id, delivered_at').in('source', ['shared', 'matched']).in('parent_id', parents.map(p => p.id))
    const copies = (copyRows ?? []) as Pick<LeadRow, 'parent_id' | 'agency_id' | 'delivered_at'>[]
    const nameIds = Array.from(new Set([...parents.map(p => p.agency_id), ...copies.map(c => c.agency_id)]))
    const { data: nameRows } = await db.from('agencies').select('id, name').in('id', nameIds)
    const names = new Map(((nameRows ?? []) as { id: string; name: string }[]).map(r => [r.id, r.name]))
    const reached = (at: string | null) => !!at && at <= cutoff
    for (const p of parents) {
      const list: string[] = []
      if (p.status !== 'held' && reached(p.delivered_at) && names.has(p.agency_id)) list.push(names.get(p.agency_id)!)
      for (const c of copies) if (c.parent_id === p.id && reached(c.delivered_at) && names.has(c.agency_id)) list.push(names.get(c.agency_id)!)
      if (list.length === 0) continue // released or copied less than three days ago: a later run
      checkins.push((p.buyer_email ?? '?') + ' -> ' + list.join(', '))
      if (dry) continue
      const ok = await sendMail(buyerCheckin(p, Array.from(new Set(list))))
      if (ok) await db.from('agency_leads').update({ checkin_sent_at: new Date().toISOString() }).eq('id', p.id)
    }
  }

  if (!dry && (released.length || failed.length)) {
    await notifyAdmin('Held quote requests: ' + released.length + ' released' + (failed.length ? ', ' + failed.length + ' FAILED' : ''),
      [['Released', released.join('; ')], ['Expired', expired.join('; ')], ['Failed - forward by hand', failed.join('; ')]], null)
  }
  return NextResponse.json({ dry, held: held.length, released, expired, failed, checkins })
}

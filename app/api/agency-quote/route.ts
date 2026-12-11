// A buyer's quote request to an agency (ruled 2026-12-11, Heather).
// Verified agency: delivered at once. Any other live agency: held for
// LEAD_HOLD_DAYS while the agency is invited to verify; the buyer may also send
// it now to up to three Verified agencies (only if they ticked the box).
// The daily cron app/api/cron/agency-leads releases or expires held requests.
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { agencyEmail } from '@/lib/privateContacts'
import { notifyAdmin } from '@/lib/adminNotify'
import { isRelayAddress } from '@/lib/queueReminders'
import { isPaidAgency, pickSimilarAgencies, SIMILAR_AGENCY_COLUMNS, type SimilarAgency } from '@/lib/agencyTier'
import { cleanTrackPath } from '@/lib/trackPath'
import { cleanLead, validateLead, looksAutomated, LEAD_HOLD_DAYS } from '@/lib/agencyLeadForm'
import { leadToAgency, heldNoticeToAgency, buyerConfirmation, sendMail as sendLive, toPreview, type Mail, type LeadRow } from '@/lib/agencyLeads'
import type { Agency } from '@/types/agency'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const DAY = 86400000
const MAX_PER_EMAIL_PER_DAY = 5

export async function POST(req: NextRequest) {
  let f
  try { f = cleanLead(await req.json()) } catch { return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 400 }) }

  const problem = validateLead(f)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })
  if (!/^[a-z0-9-]{1,100}$/.test(f.agency)) return NextResponse.json({ error: 'Unknown agency.' }, { status: 400 })

  // Scripts and blocked senders get the same answer as a person, and nothing is stored or sent.
  const fake = NextResponse.json({ ok: true, held: false, shared: [] })
  if (looksAutomated(f) || isRelayAddress(f.email)) return fake

  // A preview build shares the live database: every email it sends goes to hello@ instead.
  const host = (req.headers.get('host') ?? '').toLowerCase().replace(/^www\./, '')
  const sendMail = (m: Mail) => sendLive(host === 'theaiagentindex.com' ? m : toPreview(m))

  const db = createServiceClient()
  const domain = f.email.split('@')[1] ?? ''
  const { data: blocked } = await db.from('blocked_submitter_domains').select('domain').eq('domain', domain).maybeSingle()
  if (blocked) return fake

  const { data: agencyRow } = await db
    .from('agencies')
    .select('id, name, slug, listing_tier, verified_until, queue_emails_opt_out, primary_service, service_tags, contact_email')
    .eq('slug', f.agency)
    .eq('is_active', true)
    .maybeSingle()
  const agency = agencyRow as (Pick<Agency, 'id' | 'name' | 'slug' | 'listing_tier' | 'service_tags' | 'contact_email'> & { verified_until: string | null; queue_emails_opt_out: boolean | null; primary_service: string | null }) | null
  if (!agency) return NextResponse.json({ error: 'This agency is not listed.' }, { status: 404 })
  if (agency.queue_emails_opt_out) return NextResponse.json({ error: 'This agency does not take quote requests through The AI Agent Index.' }, { status: 400 })

  // Limits per sender: no repeat to the same agency within a day, a few requests a day in all.
  const since = new Date(Date.now() - DAY).toISOString()
  const { data: recent } = await db.from('agency_leads').select('agency_id').eq('buyer_email', f.email).eq('source', 'direct').gte('created_at', since)
  if ((recent ?? []).some(r => r.agency_id === agency.id)) {
    return NextResponse.json({ error: 'You already sent a request to this agency today. We will email you about it.' }, { status: 429 })
  }
  if ((recent ?? []).length >= MAX_PER_EMAIL_PER_DAY) {
    return NextResponse.json({ error: 'You have sent several requests today. Please try again tomorrow.' }, { status: 429 })
  }

  const paid = isPaidAgency(agency)
  const now = new Date()
  const buyer = {
    buyer_name: f.name,
    buyer_email: f.email,
    buyer_company: f.company || null,
    need: f.need,
    budget: f.budget,
    timeline: f.timeline || null,
  }
  const fromPath = cleanTrackPath(f.page)
  const { data: inserted, error } = await db.from('agency_leads').insert({
    agency_id: agency.id,
    source: 'direct',
    status: paid ? 'delivered' : 'held',
    ...buyer,
    share_ok: !paid && f.share,
    from_path: fromPath,
    delivered_at: paid ? now.toISOString() : null,
    expires_at: paid ? null : new Date(now.getTime() + LEAD_HOLD_DAYS * DAY).toISOString(),
  }).select('*').single()
  if (error || !inserted) {
    console.error('[agency-quote] insert failed:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
  const lead = inserted as LeadRow
  const ref = { name: agency.name, slug: agency.slug }
  const to = await agencyEmail(db, agency.id, agency.contact_email)

  // 1. The agency.
  let agencyMailed = false
  if (to) {
    agencyMailed = await sendMail(paid ? leadToAgency(to, ref, lead, 'direct') : heldNoticeToAgency(to, ref, lead))
    if (agencyMailed) await db.from('agency_leads').update({ agency_notified_at: new Date().toISOString() }).eq('id', lead.id)
  }

  // 2. Copies to Verified agencies, only when the buyer ticked the box.
  const sharedNames: string[] = []
  if (!paid && f.share) {
    const { data: paidRows } = await db.from('agencies').select(SIMILAR_AGENCY_COLUMNS).eq('is_active', true).in('listing_tier', ['verified', 'reviewed'])
    const picks = pickSimilarAgencies(agency, (paidRows ?? []) as unknown as SimilarAgency[])
    for (const p of picks) {
      const pTo = await agencyEmail(db, p.id)
      if (!pTo) continue
      const { data: copy } = await db.from('agency_leads').insert({
        agency_id: p.id,
        parent_id: lead.id,
        source: 'shared',
        status: 'delivered',
        ...buyer,
        share_ok: true,
        from_path: fromPath,
        delivered_at: new Date().toISOString(),
      }).select('id, created_at').single()
      if (!copy) continue
      const ok = await sendMail(leadToAgency(pTo, { name: p.name, slug: p.slug }, { ...buyer, created_at: copy.created_at }, 'shared', agency.name))
      if (ok) {
        await db.from('agency_leads').update({ agency_notified_at: new Date().toISOString() }).eq('id', copy.id)
        sharedNames.push(p.name)
      }
    }
  }

  // 3. The buyer.
  await sendMail(buyerConfirmation(lead, ref, !paid, sharedNames))

  // 4. Heather.
  await notifyAdmin(
    (paid ? 'Quote request delivered: ' : 'Quote request HELD: ') + agency.name,
    [
      ['Agency', agency.name + ' (' + agency.listing_tier + ')'],
      ['Page', '/agencies/' + agency.slug],
      ['Status', paid ? 'Delivered to the agency' : 'Held until ' + (lead.expires_at ?? '').slice(0, 10) + ' (agency invited to verify)'],
      ['Agency email sent', to ? (agencyMailed ? 'yes' : 'FAILED - forward it by hand') : 'NO ADDRESS ON FILE'],
      ['Also sent to', sharedNames.join(', ') || (f.share ? 'none (no Verified match with an address)' : 'buyer did not ask')],
      ['Buyer', f.name + ' <' + f.email + '>' + (f.company ? ', ' + f.company : '')],
      ['Budget', f.budget],
      ['Timeline', f.timeline],
      ['Request', f.need],
      ['Came from', fromPath],
    ],
    null,
  )

  return NextResponse.json({ ok: true, held: !paid, shared: sharedNames })
}

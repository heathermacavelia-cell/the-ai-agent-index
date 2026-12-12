// A buyer's quote request to an agency. Rules: ruled 2026-12-11, changed 2026-12-12
// (Heather; claude/agency-monetization-plan.md, s153):
//   1. Looks like the agency writing to itself -> FLAGGED: no agency is emailed,
//      hello@ is told, the buyer hears "we check some requests by hand".
//   2. Verified agency                        -> delivered at once.
//   3. A free listing's FIRST request         -> delivered at once, "this one is on us".
//   4. No Verified agency serves the buyer    -> delivered at once (country region +
//      (country region + budget)                 budget; "Global / Remote" alone does not count).
//   5. Otherwise                              -> HELD for LEAD_HOLD_DAYS while the agency
//                                                is invited to verify; if the buyer ticked
//                                                the box, copies go now to the matching
//                                                Verified agencies (up to three).
// The daily cron app/api/cron/agency-leads releases or expires held requests and
// sends the 3-day "did an agency reply?" email.
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { agencyEmail } from '@/lib/privateContacts'
import { notifyAdmin } from '@/lib/adminNotify'
import { isRelayAddress } from '@/lib/queueReminders'
import { isPaidAgency, pickSimilarAgencies, type SimilarAgency } from '@/lib/agencyTier'
import { cleanTrackPath } from '@/lib/trackPath'
import { cleanLead, validateLead, looksAutomated, servesBuyer, selfTestReason, LEAD_HOLD_DAYS, LEAD_MATCH_COLUMNS } from '@/lib/agencyLeadForm'
import { leadToAgency, heldNoticeToAgency, buyerConfirmation, countryName, sendMail as sendLive, toPreview, type Mail, type LeadRow, type LeadKind } from '@/lib/agencyLeads'
import type { Agency } from '@/types/agency'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const DAY = 86400000
const MAX_PER_EMAIL_PER_DAY = 5
type MatchRow = SimilarAgency & { regions_served: string[] | null; minimum_project_budget: string | null }

export async function POST(req: NextRequest) {
  let f
  try { f = cleanLead(await req.json()) } catch { return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 400 }) }

  const problem = validateLead(f)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })
  if (!/^[a-z0-9-]{1,100}$/.test(f.agency)) return NextResponse.json({ error: 'Unknown agency.' }, { status: 400 })

  // Scripts and blocked senders get the same answer as a person, and nothing is stored or sent.
  const fake = NextResponse.json({ ok: true, outcome: 'delivered', shared: [] })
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
    .select('id, name, slug, website_url, listing_tier, verified_until, queue_emails_opt_out, primary_service, service_tags, contact_email')
    .eq('slug', f.agency)
    .eq('is_active', true)
    .maybeSingle()
  const agency = agencyRow as (Pick<Agency, 'id' | 'name' | 'slug' | 'website_url' | 'listing_tier' | 'service_tags' | 'contact_email'> & { verified_until: string | null; queue_emails_opt_out: boolean | null; primary_service: string | null }) | null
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

  const to = await agencyEmail(db, agency.id, agency.contact_email)
  const paid = isPaidAgency(agency)

  // ---- Decide what happens to the request.
  let outcome: 'flagged' | 'delivered' | 'held'
  let reason: Exclude<LeadKind, 'direct' | 'shared'> | 'verified' | null = null
  let matches: MatchRow[] = []
  const flag = selfTestReason(f.email, f.company, { name: agency.name, website_url: agency.website_url, contact: to })
  if (flag) {
    outcome = 'flagged'
  } else if (paid) {
    outcome = 'delivered'; reason = 'verified'
  } else {
    const { count: freeUsed } = await db.from('agency_leads').select('id', { count: 'exact', head: true }).eq('agency_id', agency.id).eq('delivery_reason', 'first_free')
    if (!freeUsed) {
      outcome = 'delivered'; reason = 'first_free'
    } else {
      const { data: paidRows } = await db.from('agencies').select(LEAD_MATCH_COLUMNS).eq('is_active', true).in('listing_tier', ['verified', 'reviewed'])
      matches = pickSimilarAgencies(agency, servesBuyer((paidRows ?? []) as unknown as MatchRow[], f.country, f.budget)) as MatchRow[]
      if (matches.length === 0) { outcome = 'delivered'; reason = 'no_match' }
      else outcome = 'held'
    }
  }

  const now = new Date()
  const buyer = {
    buyer_name: f.name,
    buyer_email: f.email,
    buyer_company: f.company || null,
    buyer_phone: f.phone || null,
    buyer_country: f.country,
    need: f.need,
    budget: f.budget,
    timeline: f.timeline || null,
  }
  const fromPath = cleanTrackPath(f.page)
  const share = outcome === 'held' && f.share
  const { data: inserted, error } = await db.from('agency_leads').insert({
    agency_id: agency.id,
    source: 'direct',
    status: outcome,
    ...buyer,
    share_ok: share,
    from_path: fromPath,
    delivered_at: outcome === 'delivered' ? now.toISOString() : null,
    expires_at: outcome === 'held' ? new Date(now.getTime() + LEAD_HOLD_DAYS * DAY).toISOString() : null,
    delivery_reason: outcome === 'delivered' ? reason : null,
    flag_reason: flag,
  }).select('*').single()
  if (error || !inserted) {
    console.error('[agency-quote] insert failed:', error)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
  const lead = inserted as LeadRow
  const ref = { name: agency.name, slug: agency.slug }

  // 1. The agency (never for a flagged request).
  let agencyMailed = false
  if (to && outcome !== 'flagged') {
    const kind: LeadKind = reason === 'first_free' ? 'first_free' : reason === 'no_match' ? 'no_match' : 'direct'
    agencyMailed = await sendMail(outcome === 'delivered' ? leadToAgency(to, ref, lead, kind) : heldNoticeToAgency(to, ref, lead))
    if (agencyMailed) await db.from('agency_leads').update({ agency_notified_at: new Date().toISOString() }).eq('id', lead.id)
  }

  // 2. Copies to the matching Verified agencies, only on a held request whose buyer ticked the box.
  const sharedNames: string[] = []
  if (share) {
    for (const p of matches) {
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
  await sendMail(buyerConfirmation(lead, ref, outcome, sharedNames))

  // 4. Heather.
  const status =
    outcome === 'flagged' ? 'FLAGGED, sent to no agency: ' + flag + '. If it is real, forward it by hand.'
    : outcome === 'held' ? 'Held until ' + (lead.expires_at ?? '').slice(0, 10) + ' (agency invited to verify; Verified match: ' + matches.map(m => m.name).join(', ') + ')'
    : reason === 'verified' ? 'Delivered to the agency (Verified)'
    : reason === 'first_free' ? 'Delivered to the agency: its first request, free'
    : 'Delivered to the agency: no Verified agency serves ' + (countryName(f.country) ?? f.country) + ' at this budget'
  await notifyAdmin(
    (outcome === 'flagged' ? 'Quote request FLAGGED: ' : outcome === 'held' ? 'Quote request HELD: ' : 'Quote request delivered: ') + agency.name,
    [
      ['Agency', agency.name + ' (' + agency.listing_tier + ')'],
      ['Page', '/agencies/' + agency.slug],
      ['Status', status],
      ['Agency email sent', outcome === 'flagged' ? 'no (flagged)' : to ? (agencyMailed ? 'yes' : 'FAILED - forward it by hand') : 'NO ADDRESS ON FILE'],
      ['Also sent to', sharedNames.join(', ') || (outcome !== 'held' ? 'not offered' : f.share ? 'none (no address on file)' : 'buyer did not ask')],
      ['Buyer', f.name + ' <' + f.email + '>' + (f.company ? ', ' + f.company : '')],
      ['Country', countryName(f.country) ?? f.country],
      ['Phone', f.phone],
      ['Budget', f.budget],
      ['Timeline', f.timeline],
      ['Request', f.need],
      ['Came from', fromPath],
    ],
    null,
  )

  return NextResponse.json({ ok: true, outcome, shared: sharedNames })
}

// GET MATCHED: one brief from a buyer, sent to up to three agencies that fit it
// (ruled 2026-12-12, Heather; claude/agency-monetization-plan.md, s155).
// Who receives it and in what order: lib/agencyMatch.ts (Verified agencies that fit
// first, then free listings, closest fit first, so a buyer is not left with no match).
//   1. The buyer looks like a listed agency (its own address or domain) -> FLAGGED:
//      no agency is emailed, hello@ is told, the buyer hears "we check some by hand".
//   2. No agency fits -> no agency is emailed and nothing is stored; the buyer is told
//      so plainly and hello@ gets the whole brief.
//   3. Otherwise each matched agency is emailed the brief. One agency_leads row per
//      agency that was actually emailed (source 'matched'): the first row is the parent,
//      the others carry its id in parent_id, so the daily cron sends ONE "did an agency
//      reply?" email naming them all. A free listing's first request from us has
//      delivery_reason 'first_free', which is what uses up its free request (the quote
//      form counts it too); a later one has 'no_match' (too few Verified agencies fit).
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { loadAgencyContacts } from '@/lib/privateContacts'
import { notifyAdmin } from '@/lib/adminNotify'
import { isRelayAddress } from '@/lib/queueReminders'
import { cleanTrackPath } from '@/lib/trackPath'
import { looksAutomated, selfTestReason } from '@/lib/agencyLeadForm'
import { cleanMatch, validateMatch, matchAgencies, matchServiceLabel, MATCH_COLUMNS, type MatchAgency, type MatchKind } from '@/lib/agencyMatch'
import { leadToAgency, buyerMatched, buyerNoMatch, countryName, sendMail as sendLive, toPreview, type Mail } from '@/lib/agencyLeads'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const DAY = 86400000
type Row = MatchAgency & { contact_email: string | null }

export async function POST(req: NextRequest) {
  let f
  try { f = cleanMatch(await req.json()) } catch { return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 400 }) }

  const problem = validateMatch(f)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })

  // Scripts and blocked senders get the same answer as a person, and nothing is stored or sent.
  const fake = NextResponse.json({ ok: true, outcome: 'flagged', agencies: [] })
  if (looksAutomated(f) || isRelayAddress(f.email)) return fake

  // A preview build shares the live database: every email it sends goes to hello@ instead.
  const host = (req.headers.get('host') ?? '').toLowerCase().replace(/^www\./, '')
  const sendMail = (m: Mail) => sendLive(host === 'theaiagentindex.com' ? m : toPreview(m))

  const db = createServiceClient()
  const domain = f.email.split('@')[1] ?? ''
  const { data: blocked } = await db.from('blocked_submitter_domains').select('domain').eq('domain', domain).maybeSingle()
  if (blocked) return fake

  // One brief a day per sender: a brief already reaches up to three agencies.
  const since = new Date(Date.now() - DAY).toISOString()
  const { data: recent } = await db.from('agency_leads').select('id').eq('buyer_email', f.email).eq('source', 'matched').gte('created_at', since).limit(1)
  if ((recent ?? []).length > 0) {
    return NextResponse.json({ error: 'You already sent a Get matched request today. The agencies we matched will reply to you by email.' }, { status: 429 })
  }

  const [{ data: agencyRows, error: readError }, contacts, { data: usedRows }] = await Promise.all([
    db.from('agencies').select(MATCH_COLUMNS + ', contact_email').eq('is_active', true),
    loadAgencyContacts(db),
    db.from('agency_leads').select('agency_id').in('status', ['delivered', 'released']).limit(5000),
  ])
  if (readError || !agencyRows) {
    console.error('[agency-match] could not read the agencies:', readError)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
  const all = agencyRows as unknown as Row[]
  const addressOf = (a: Row) => (a.contact_email ?? '').trim() || contacts.get(a.id) || null
  const reachable = new Set(all.filter(a => addressOf(a)).map(a => a.id))
  const received = new Map<string, number>()
  for (const r of (usedRows ?? []) as { agency_id: string }[]) received.set(r.agency_id, (received.get(r.agency_id) ?? 0) + 1)

  const buyer = {
    buyer_name: f.name,
    buyer_email: f.email,
    buyer_company: f.company || null,
    buyer_phone: f.phone || null,
    buyer_country: f.country,
    need: f.need,
    budget: f.budget,
    timeline: f.timeline || null,
    service: f.service || null,
  }
  const fromPath = cleanTrackPath(f.page)
  const adminLines = (extra: [string, unknown][]): [string, unknown][] => [
    ...extra,
    ['Buyer', f.name + ' <' + f.email + '>' + (f.company ? ', ' + f.company : '')],
    ['Service', matchServiceLabel(f.service) ?? 'Not sure'],
    ['Country', countryName(f.country) ?? f.country],
    ['Phone', f.phone],
    ['Budget', f.budget],
    ['Timeline', f.timeline],
    ['Request', f.need],
    ['Came from', fromPath],
  ]

  // 1. A listed agency writing in as a buyer: nothing goes out until Heather has looked.
  let flag: string | null = null
  for (const a of all) {
    const why = selfTestReason(f.email, f.company, { name: a.name, website_url: a.website_url, contact: addressOf(a) })
    if (why) { flag = a.name + ': ' + why; break }
  }
  if (flag) {
    await sendMail(buyerNoMatch(buyer, 'flagged'))
    await notifyAdmin('Get matched FLAGGED: ' + f.name, adminLines([['Status', 'FLAGGED, sent to no agency. The buyer looks like a listed agency (' + flag + '). If it is real, forward it by hand.']]), null)
    return NextResponse.json({ ok: true, outcome: 'flagged', agencies: [] })
  }

  // 2. Match.
  const picks = matchAgencies(all, { service: f.service, country: f.country, budget: f.budget }, reachable, received)
  if (picks.length === 0) {
    await sendMail(buyerNoMatch(buyer, 'none'))
    await notifyAdmin('Get matched: NO AGENCY FITS, ' + f.name, adminLines([['Status', 'No agency we can email works in this buyer\'s part of the world. Nothing was sent to an agency and nothing was stored. The buyer was told, and invited to reply if they want us to look by hand.']]), null)
    return NextResponse.json({ ok: true, outcome: 'none', agencies: [] })
  }

  // 3. Email each agency, then record the ones that were emailed.
  const sent: { name: string; slug: string; kind: MatchKind }[] = []
  const failed: string[] = []
  let parentId: string | null = null
  for (const p of picks) {
    const a = p.agency
    const to = addressOf(a)
    if (!to) continue
    const at = new Date().toISOString()
    const ok = await sendMail(leadToAgency(to, { name: a.name, slug: a.slug }, { ...buyer, created_at: at }, p.kind === 'verified' ? 'matched' : p.kind === 'first_free' ? 'matched_free' : 'matched_fill'))
    if (!ok) { failed.push(a.name); continue }
    const saved = await db.from('agency_leads').insert({
      agency_id: a.id,
      parent_id: parentId,
      source: 'matched',
      status: 'delivered',
      ...buyer,
      share_ok: false,
      from_path: fromPath,
      delivered_at: at,
      agency_notified_at: at,
      delivery_reason: p.kind === 'fill' ? 'no_match' : p.kind,
    }).select('id').single()
    const row = saved.data as { id: string } | null
    if (saved.error || !row) {
      console.error('[agency-match] insert failed for ' + a.slug + ':', saved.error)
      failed.push(a.name + ' (emailed, NOT recorded)')
    } else if (!parentId) {
      parentId = row.id
    }
    sent.push({ name: a.name, slug: a.slug, kind: p.kind })
  }

  if (sent.length === 0) {
    await sendMail(buyerNoMatch(buyer, 'flagged'))
    await notifyAdmin('Get matched: EVERY EMAIL FAILED, ' + f.name, adminLines([['Status', 'Matched ' + picks.map(p => p.agency.name).join(', ') + ' but no email could be sent. The buyer was told we check by hand: forward it by hand.']]), null)
    return NextResponse.json({ ok: true, outcome: 'flagged', agencies: [] })
  }

  await sendMail(buyerMatched(buyer, sent))
  await notifyAdmin('Get matched: sent to ' + sent.length + (sent.length === 1 ? ' agency' : ' agencies'), adminLines([
    ['Sent to', sent.map(s => s.name + (s.kind === 'verified' ? ' (Verified)' : s.kind === 'first_free' ? ' (free listing, its first request from us)' : ' (free listing, has had requests before)')).join('; ')],
    ['Failed', failed.join('; ')],
  ]), null)

  return NextResponse.json({ ok: true, outcome: 'matched', agencies: sent.map(s => ({ name: s.name, slug: s.slug })) })
}

import { createServiceClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { loadAgentContacts } from '@/lib/privateContacts'
import { getEligibleBadges } from '@/lib/badges'
import { displayRating } from '@/lib/rating'
import { isRelayAddress } from '@/lib/queueReminders'
import { SLUG_TO_CATEGORY } from '@/lib/taxonomy'
import { isPayingListing } from '@/lib/vendorStats'
import {
  CHECK_IN_AFTER_DAYS, EXCLUDED_DOMAINS, EXCLUDED_SLUGS, FOLLOW_UP_AFTER_DAYS, OutreachListing,
  buildCheckIn, buildFollowUp, buildOutreach, outreachUnsubscribeUrl,
} from '@/lib/linkOutreach'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DAY = 86400000
const MAX_PER_RUN = 20 // small daily batches protect the sending domain
const PAUSE_MS = 600

// Does the vendor's homepage already link to us (badge or any other link)?
// Checked just before sending, so a vendor who added the badge without
// replying never gets the reminder. A page that will not load, or that builds
// its footer in the browser, reads as "no link" - the worst case is one
// reminder email, never a missed opt-out.
async function linksToUs(siteUrl: string | null): Promise<boolean> {
  if (!siteUrl) return false
  try {
    const res = await fetch(siteUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TheAIAgentIndexBot/1.0; +https://theaiagentindex.com/about)' },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return false
    return (await res.text()).toLowerCase().includes('theaiagentindex.com')
  } catch {
    return false
  }
}

const domainOf = (s: string) => s.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0].toLowerCase()

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  // Off until Heather sets LINK_OUTREACH_ENABLED=true in Vercel.
  if (process.env.LINK_OUTREACH_ENABLED !== 'true') {
    return NextResponse.json({ skipped: 'LINK_OUTREACH_ENABLED is not true' })
  }
  if (!process.env.MAILING_ADDRESS) {
    return NextResponse.json({ error: 'MAILING_ADDRESS is not set' }, { status: 500 })
  }

  const supabase = createServiceClient()
  const resend = new Resend(process.env.RESEND_API_KEY)
  const now = Date.now()

  const { data, error } = await supabase
    .from('agents')
    .select('id, slug, name, website_url, contact_email, submitter_email, is_active, primary_category, mcp_status, pricing_transparency, editorial_rating, editorial_rating_notes, rating_avg, rating_count, last_verified_at, created_at, submitted_tier, is_affiliate, queue_emails_opt_out, link_outreach_opt_out, link_outreach_sent_at, link_outreach_followup_sent_at, link_outreach_linked_at, vendor_checkin_sent_at')
    .eq('is_active', true)
    .limit(2000)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  // Live rows keep no address: it is in the private table.
  const contacts = await loadAgentContacts(supabase)

  // Group listings by vendor address: one email per address, never one per listing.
  const byEmail = new Map<string, any[]>()
  for (const a of data ?? []) {
    const priv = contacts.get(a.id)
    const email = String(a.contact_email || priv?.contact_email || a.submitter_email || priv?.submitter_email || '').trim().toLowerCase()
    if (!email || !email.includes('@') || isRelayAddress(email)) continue
    // Rows that link to us stay in: they get the 60-day check-in, never the badge emails.
    if (a.queue_emails_opt_out || a.link_outreach_opt_out) continue
    if (EXCLUDED_SLUGS.has(a.slug)) continue
    const site = domainOf(a.website_url ?? '')
    const mailDomain = email.split('@')[1]
    if (EXCLUDED_DOMAINS.has(mailDomain) || EXCLUDED_DOMAINS.has(site)) continue
    byEmail.set(email, [...(byEmail.get(email) ?? []), a])
  }

  const toListing = async (a: any): Promise<OutreachListing> => ({
    slug: a.slug,
    name: a.name,
    rating: displayRating(a),
    verifiedAt: a.last_verified_at,
    createdAt: a.created_at,
    badgeLabels: (await getEligibleBadges(a)).map((b) => b.label),
    category: SLUG_TO_CATEGORY[a.primary_category] ?? null,
  })

  // Follow-ups first (they are the oldest conversations), then the 60-day
  // check-ins, then first emails.
  const followUps: [string, any[]][] = []
  const firsts: [string, any[]][] = []
  const checkIns: { email: string; rows: any[]; emailedBefore: boolean; last: number }[] = []
  const latest = (xs: (string | null)[]) => Math.max(0, ...xs.filter(Boolean).map((x) => Date.parse(x as string)))
  for (const [email, rows] of Array.from(byEmail.entries())) {
    // The badge emails are only about listings that do not link to us yet.
    const open = rows.filter((r) => !r.link_outreach_linked_at)
    if (open.length && !open.some((r) => r.link_outreach_followup_sent_at)) {
      const sent = open.map((r) => r.link_outreach_sent_at).filter(Boolean).sort()[0]
      if (sent) {
        if (now - Date.parse(sent) >= FOLLOW_UP_AFTER_DAYS * DAY) followUps.push([email, open])
      } else {
        firsts.push([email, open])
      }
      continue
    }
    // The first email and follow-up are done, or every listing here links to
    // us: the 60-day check-in. Free listings only (Heather 2026-12-15).
    const free = rows.filter((r) => !r.is_affiliate && !isPayingListing(r))
    if (!free.length) continue
    // Counted from the last email this address got from us; for a vendor we
    // never wrote to (they linked first), from the day we saw their link.
    const lastEmail = latest(rows.flatMap((r) => [r.link_outreach_sent_at, r.link_outreach_followup_sent_at, r.vendor_checkin_sent_at]))
    const last = lastEmail || latest(rows.map((r) => r.link_outreach_linked_at))
    if (last && now - last >= CHECK_IN_AFTER_DAYS * DAY) {
      checkIns.push({ email, rows: free, emailedBefore: rows.some((r) => r.link_outreach_sent_at), last })
    }
  }
  checkIns.sort((a, b) => a.last - b.last) // longest wait first
  // Audited listings first, best rated first.
  firsts.sort((a, b) => (displayRating(b[1][0]) ?? 0) - (displayRating(a[1][0]) ?? 0))

  let sentFirst = 0, sentFollow = 0, sentCheckIn = 0
  const failed: string[] = []
  const alreadyLinking: string[] = []
  const queue = [
    ...followUps.map(([email, rows]) => ({ kind: 'follow' as const, email, rows, emailedBefore: true })),
    ...checkIns.map((c) => ({ kind: 'checkin' as const, email: c.email, rows: c.rows, emailedBefore: c.emailedBefore })),
    ...firsts.map(([email, rows]) => ({ kind: 'first' as const, email, rows, emailedBefore: false })),
  ]
  const batch = queue.slice(0, MAX_PER_RUN)

  // Look at each vendor's homepage once, all at the same time (8 seconds at most).
  // Not for check-ins: they ask about the listing, not for a link.
  const linked = await Promise.all(batch.map(({ kind, rows }) => kind === 'checkin' ? false :
    Promise.all(Array.from(new Set(rows.map((r) => r.website_url).filter(Boolean))).map(linksToUs)).then((r) => r.some(Boolean))))

  for (let i = 0; i < batch.length; i++) {
    const { kind, email, rows, emailedBefore } = batch[i]
    if (linked[i]) {
      // They link to us already: say thank you by leaving them alone.
      await supabase.from('agents').update({ link_outreach_linked_at: new Date().toISOString() }).in('id', rows.map((r) => r.id))
      alreadyLinking.push(rows[0].slug)
      continue
    }
    rows.sort((a, b) => (displayRating(b) ?? 0) - (displayRating(a) ?? 0))
    const listings = await Promise.all(rows.map(toListing))
    const main = listings[0]
    const unsub = outreachUnsubscribeUrl(main.slug)
    const first = buildOutreach(main, listings.slice(1), unsub)
    const msg = kind === 'first' ? first
      : kind === 'follow' ? buildFollowUp(main, first.subject, unsub)
      : buildCheckIn(main, listings.slice(1), first.subject, emailedBefore, unsub)
    const { error: sendError } = await resend.emails.send({
      from: 'Heather at The AI Agent Index <hello@theaiagentindex.com>',
      to: email,
      replyTo: 'hello@theaiagentindex.com',
      subject: msg.subject,
      html: msg.html,
      headers: {
        'List-Unsubscribe': `<${unsub}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
    })
    if (sendError) {
      failed.push(main.slug)
    } else {
      // Stamped only after a successful send, so a failure retries tomorrow.
      const stamp = new Date().toISOString()
      const update = kind === 'first' ? { link_outreach_sent_at: stamp }
        : kind === 'follow' ? { link_outreach_followup_sent_at: stamp }
        : { vendor_checkin_sent_at: stamp }
      await supabase.from('agents').update(update).in('id', rows.map((r) => r.id))
      if (kind === 'first') sentFirst++; else if (kind === 'follow') sentFollow++; else sentCheckIn++
    }
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
  }

  return NextResponse.json({
    sentFirst, sentFollow, sentCheckIn, failed, alreadyLinking,
    waitingCheckIn: Math.max(0, checkIns.length - Math.max(0, MAX_PER_RUN - followUps.length)),
    waitingFirst: Math.max(0, firsts.length - Math.max(0, MAX_PER_RUN - followUps.length - checkIns.length)),
    addresses: byEmail.size,
  })
}

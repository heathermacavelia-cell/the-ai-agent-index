import { createHmac } from 'crypto'
import { createServiceClient } from '@/lib/supabase'
import { isRelayAddress } from '@/lib/queueReminders'
import { AI_EPOCH, HUMAN_HISTORY_FROM, STATS_EPOCH, aiSystem, isPayingListing, readShown, type Shown } from '@/lib/vendorStats'
import { EDITORIAL_REVIEW_PAYMENT_LINK } from '@/lib/vendorPlans'

// THE VENDOR STATS EMAILS, ruled by Heather 2026-12-06.
//  - A paying listing (submitted_tier 'managed' or 'legacy') gets the full
//    email EVERY TWO WEEKS (Heather 2026-12-07; it was weekly): headline numbers
//    for the last fourteen finished days. Two weeks gives bigger numbers and
//    puts one 14-day re-check inside every email.
//  - Every other approved claim, affiliates included, gets the MONTHLY teaser:
//    three real numbers for the last four weeks, the same three the locked
//    panel shows. What the teaser offers depends on the listing (Heather
//    2026-12-06): a listing that has NOT had an editorial audit is offered the
//    $39 Editorial Review, with the measured difference in AI reads between
//    audited and unaudited listings; an audited listing is offered the
//    Upgraded Listing only.
//  - The button opens the stats-only link (agent_claims.stats_token). That link
//    cannot edit a listing, so a forwarded email is harmless.
//  - Each claim can switch to monthly or off (agent_claims.stats_frequency).
//    The stored value for the two-week email is 'biweekly'. An older stored
//    'weekly' is read as 'biweekly'.
// These are commercial emails sent from Canada: approved claims only, the
// mailing address in the footer, an unsubscribe link from the first send.
// Every number comes from the daily summary table through ONE database call
// (vendor_stats_email_batch), never from one call per vendor.
// One exception (2026-12-10): the full email also says how often OTHER pages
// that show the listing were viewed (a guide card, the category spotlight, its
// banner on other listings, the homepage). That is one extra call per PAYING
// listing (vendor_shown), for the same finished days. If the call fails or the
// listing has no such placement, the email goes out exactly as before.

export const SITE_URL = 'https://theaiagentindex.com'
export const FULL_DAYS = 14
export const MONTHLY_DAYS = 28
export const TEST_ADDRESS = 'hello@theaiagentindex.com'

export type Frequency = 'biweekly' | 'monthly' | 'off'
export const FREQUENCIES: Frequency[] = ['biweekly', 'monthly', 'off']
export type EmailKind = 'biweekly' | 'monthly'

// What a claim receives. Nothing stored means the default for its tier.
// A listing that does not pay can never get the two-week email.
export function effectiveFrequency(stored: string | null | undefined, paying: boolean): Frequency {
  if (stored === 'off') return 'off'
  if (!paying) return 'monthly'
  return stored === 'monthly' ? 'monthly' : 'biweekly'
}

// The unsubscribe link carries no email address. The signature stops anyone
// switching off a claim they do not own by guessing its id.
export function statsEmailSignature(claimId: string): string {
  return createHmac('sha256', process.env.CRON_SECRET ?? '').update('stats-email:' + claimId).digest('hex').slice(0, 32)
}

export function statsUnsubscribeUrl(claimId: string): string {
  return SITE_URL + '/api/stats-unsubscribe?c=' + encodeURIComponent(claimId) + '&t=' + statsEmailSignature(claimId)
}

export interface BatchRow {
  slug: string
  ai: number
  ai_prev: number
  human: number
  human_prev: number
  clicks: number
  clicks_prev: number
  page_count: number
  bots: { bot: string; n: number }[]
  through: string // last finished Toronto day in the summary table, YYYY-MM-DD
}

type Supa = ReturnType<typeof createServiceClient>

// One call for every claimed listing.
export async function readBatch(svc: Supa, days: number): Promise<Map<string, BatchRow>> {
  const { data, error } = await svc.rpc('vendor_stats_email_batch', { p_days: days, p_history_from: HUMAN_HISTORY_FROM })
  if (error) throw new Error(error.message)
  const out = new Map<string, BatchRow>()
  for (const r of (data ?? []) as any[]) {
    out.set(r.slug, {
      slug: r.slug,
      ai: Number(r.ai), ai_prev: Number(r.ai_prev),
      human: Number(r.human), human_prev: Number(r.human_prev),
      clicks: Number(r.clicks), clicks_prev: Number(r.clicks_prev),
      page_count: Number(r.page_count),
      bots: Array.isArray(r.bots) ? r.bots.map((b: any) => ({ bot: String(b.bot), n: Number(b.n) })) : [],
      through: String(r.through),
    })
  }
  return out
}

const torontoDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(d)
const torontoWeekday = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', weekday: 'short' }).format(d)
const DAY = 86400000

export interface Claim {
  id: string
  agent_id: string
  claimant_email: string
  claimant_name: string | null
  stats_token: string | null
  stats_frequency: string | null
  stats_last_sent_at: string | null
  created_at: string | null
}

export interface Listing {
  id: string
  slug: string
  name: string
  submitted_tier: string | null
  last_verified_at: string | null
  created_at: string | null
  is_affiliate: boolean | null
  queue_emails_opt_out: boolean | null
  link_outreach_opt_out: boolean | null
}

export interface Due {
  kind: EmailKind
  claim: Claim
  listing: Listing
  numbers: BatchRow
  shown?: Shown | null
}

// AI reads of a listing's pages (the listing and the comparison pages it is
// on - the same count as the teaser's first number) over the last 28 finished
// days: the median ("typical" in the email) for audited listings and for
// listings not yet audited. Listings under five weeks old are left out.
// Measured fresh for every run, never typed in.
// 2026-12-06: 84 audited (382 listings) against 37 not audited (59).
export interface Medians { audited: number; unaudited: number }

export async function readMedians(svc: Supa): Promise<Medians | null> {
  const { data, error } = await svc.rpc('vendor_stats_audit_medians')
  const row = Array.isArray(data) ? data[0] : data
  if (error || !row || row.audited == null || row.unaudited == null) return null
  return { audited: Math.round(Number(row.audited)), unaudited: Math.round(Number(row.unaudited)) }
}

export interface Plan {
  medians: Medians | null
  through: string | null   // last finished day the numbers run to
  stale: boolean           // true when last night's summary is missing: nothing is sent
  weekday: string
  due: Due[]
  skipped: Record<string, number>
}

// Decide who is due an email right now. Used by the daily cron run and by the
// admin page (which shows the plan without sending anything).
//   Every two weeks: Mondays, when the last email is at least thirteen days old.
//   Monthly: Monday to Thursday, when the last email is at least 27 days old.
// A claim is left out when: it switched the email off, the address belongs to a
// relay inbox, the listing's contact asked us to stop our other emails, or (for
// the teaser) there were no AI reads to report.
export async function planRun(svc: Supa, now: number, onlySlug?: string): Promise<Plan> {
  const weekday = torontoWeekday(new Date(now))
  const skipped: Record<string, number> = {}
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1 }

  let claimQuery = svc
    .from('agent_claims')
    .select('id, agent_id, agent_slug, claimant_email, claimant_name, stats_token, stats_frequency, stats_last_sent_at, created_at')
    .eq('status', 'approved')
    .order('created_at', { ascending: true })
    .limit(2000)
  if (onlySlug) claimQuery = claimQuery.eq('agent_slug', onlySlug)
  const { data: claimRows, error: claimError } = await claimQuery
  if (claimError) throw new Error(claimError.message)
  const claims = (claimRows ?? []) as Claim[]
  if (claims.length === 0) return { medians: null, through: null, stale: false, weekday, due: [], skipped }

  const ids = Array.from(new Set(claims.map((c) => c.agent_id)))
  const { data: listingRows, error: listingError } = await svc
    .from('agents')
    .select('id, slug, name, submitted_tier, last_verified_at, created_at, is_affiliate, queue_emails_opt_out, link_outreach_opt_out')
    .in('id', ids)
    .eq('is_active', true)
  if (listingError) throw new Error(listingError.message)
  const listings = new Map<string, Listing>(((listingRows ?? []) as Listing[]).map((l) => [l.id, l]))

  const [week, month, medians] = await Promise.all([readBatch(svc, FULL_DAYS), readBatch(svc, MONTHLY_DAYS), readMedians(svc)])
  const through = week.values().next().value?.through ?? month.values().next().value?.through ?? null
  const yesterday = torontoDay(new Date(now - DAY))
  const stale = through !== yesterday

  // When each listing went live, as near as the data allows: the later of the
  // day its row was created and the day its first claim was created. A
  // submission can wait in the queue for weeks, and approving it is what
  // creates the claim, so the row's own date alone would be too early. For an
  // old listing claimed late this waits longer than it has to, never less.
  const liveSince = new Map<string, number>()
  for (const c of claims) {
    const t = c.created_at ? Date.parse(c.created_at) : 0
    const had = liveSince.get(c.agent_id)
    if (t && (had === undefined || t < had)) liveSince.set(c.agent_id, t)
  }

  const due: Due[] = []
  for (const claim of claims) {
    const listing = listings.get(claim.agent_id)
    if (!listing) { skip('listing not active'); continue }
    const email = String(claim.claimant_email ?? '').trim().toLowerCase()
    if (!email.includes('@') || !claim.stats_token) { skip('no address or stats link'); continue }
    if (isRelayAddress(email)) { skip('relay inbox'); continue }
    if (listing.queue_emails_opt_out || listing.link_outreach_opt_out) { skip('asked us to stop other emails'); continue }
    const paying = isPayingListing(listing)
    const freq = effectiveFrequency(claim.stats_frequency, paying)
    if (freq === 'off') { skip('switched off'); continue }
    const last = claim.stats_last_sent_at ? Date.parse(claim.stats_last_sent_at) : 0
    const kind: EmailKind = paying && freq === 'biweekly' ? 'biweekly' : 'monthly'
    const numbers = (kind === 'biweekly' ? week : month).get(listing.slug)
    if (!numbers) { skip('no numbers'); continue }
    // No report until the listing has been live for the whole period it covers
    // (Heather 2026-12-06): "in the last four weeks" must be four weeks of
    // being listed, not four days.
    const days = kind === 'biweekly' ? FULL_DAYS : MONTHLY_DAYS
    const periodStart = Date.parse(numbers.through + 'T00:00:00-05:00') - (days - 1) * DAY
    const live = Math.max(listing.created_at ? Date.parse(listing.created_at) : 0, liveSince.get(claim.agent_id) ?? 0)
    if (!live || live > periodStart) { skip('not live for the whole period yet'); continue }
    // The admin test and plan for one listing ignore the calendar.
    if (!onlySlug) {
      if (kind === 'biweekly') {
        if (weekday !== 'Mon') { skip('two-week email: not Monday'); continue }
        if (last && now - last < 13 * DAY) { skip('two-week email: sent in the last two weeks'); continue }
      } else {
        if (!['Mon', 'Tue', 'Wed', 'Thu'].includes(weekday)) { skip('monthly: not Monday to Thursday'); continue }
        if (last && now - last < 27 * DAY) { skip('monthly: sent in the last four weeks'); continue }
      }
    }
    // A paying listing always gets its email. A teaser with nothing in it is not sent.
    if (!paying && numbers.ai === 0) { skip('teaser: no AI reads to report'); continue }
    due.push({ kind, claim: { ...claim, claimant_email: email }, listing, numbers })
  }
  // Paying listings only: views of the other pages that show them, for the
  // same finished days as the rest of the email. Never allowed to stop a send.
  for (const d of due) {
    if (!isPayingListing(d.listing)) continue
    try {
      d.shown = await readShown(svc, d.listing.slug, d.kind === 'biweekly' ? FULL_DAYS : MONTHLY_DAYS, STATS_EPOCH, d.numbers.through)
    } catch {
      d.shown = null
    }
  }
  // The two-week emails first: those go to paying listings.
  due.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'biweekly' ? -1 : 1))
  return { medians, through, stale, weekday, due, skipped }
}

// ---------- the emails ----------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fmt = (n: number) => n.toLocaleString('en-US')
const P = 'style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1F2937"'
const para = (s: string) => '<p ' + P + '>' + s + '</p>'
const button = (href: string, label: string) =>
  '<p style="margin:20px 0"><a href="' + href + '" style="display:inline-block;background:#111827;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">' + label + '</a></p>'

// A YYYY-MM-DD day moved by n days, and its short label ("Dec 5").
const shiftDay = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)
const dayLabel = (day: string, year = false) =>
  new Date(day + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' })

function tile(num: number, label: string, note: string, lead = false, wide = false): string {
  return '<td ' + (wide ? 'colspan="2"' : 'width="50%"') + ' valign="top" style="padding:6px">' +
    '<div style="border:1px solid ' + (lead ? '#BFDBFE' : '#E5E7EB') + ';background:' + (lead ? '#EFF6FF' : '#ffffff') + ';border-radius:10px;padding:14px">' +
    '<div style="font-size:26px;font-weight:800;line-height:1.1;color:#111827">' + fmt(num) + '</div>' +
    '<div style="font-size:13px;font-weight:600;color:#374151;margin-top:4px">' + label + '</div>' +
    '<div style="font-size:12px;color:#6B7280;margin-top:2px">' + note + '</div>' +
    '</div></td>'
}

const grid = (cells: string[]) => {
  const rows: string[] = []
  for (let i = 0; i < cells.length; i += 2) rows.push('<tr>' + cells[i] + (cells[i + 1] ?? '') + '</tr>')
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:4px -6px 10px">' + rows.join('') + '</table>'
}

// Only a real first name is used in the greeting. A company name or a single
// word is not guessed at.
function greeting(name: string | null): string {
  const parts = String(name ?? '').trim().split(/\s+/)
  if (parts.length >= 2 && /^[A-Z][a-z]{1,19}$/.test(parts[0]) && !/^(The|Team|Mr|Mrs|Ms|Dr)$/.test(parts[0])) return 'Hi ' + esc(parts[0]) + ','
  return 'Hi,'
}

function shell(body: string, fine: string, unsub: string): string {
  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#1F2937">' + body +
    para('Heather<br>The AI Agent Index') +
    '<p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#64748B">' + fine + '</p>' +
    '<p style="margin:8px 0 0;font-size:12px;line-height:1.6;color:#64748B">theaiagentindex.com &middot; ' + esc(process.env.MAILING_ADDRESS ?? '') + ' &middot; <a href="' + unsub + '" style="color:#64748B">Unsubscribe</a></p>' +
    '</div>'
}

const COUNTS_NOTE = 'These are counts of page reads and clicks on your listing and the comparison pages you appear on. We do not store anything that identifies a visitor.'
const SHOWN_NOTE = ' The second pair of numbers counts views of other pages that show you. A view there is not a click, and not proof the reader scrolled to you.'

// "the AI Video Agents category page, 3 guides, 22 other listings in your category (your banner) and our homepage"
function shownPlaces(s: Shown): string {
  const parts: string[] = []
  for (const r of s.rows) if (r.path && r.label.includes('category page')) parts.push('the ' + esc(r.label.replace(/ \(your (spotlight|tip)\)$/, '')))
  if (s.guides > 0) parts.push(fmt(s.guides) + (s.guides === 1 ? ' guide' : ' guides'))
  if (s.strip_listings > 0) parts.push(fmt(s.strip_listings) + ' other ' + (s.strip_listings === 1 ? 'listing' : 'listings') + ' in your category (your banner)')
  if (s.tip_listings > 0) parts.push(fmt(s.tip_listings) + ' other ' + (s.tip_listings === 1 ? 'listing' : 'listings') + ' (your tip)')
  if (s.rows.some((r) => r.path === '/')) parts.push('our homepage')
  if (parts.length === 0) return ''
  return parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]
}

export function statsLink(slug: string, statsToken: string): string {
  return SITE_URL + '/vendor/dashboard/' + slug + '?stats=' + statsToken
}

export function buildStatsEmail(d: Due, medians: Medians | null): { subject: string; html: string; unsub: string } {
  const n = d.numbers
  const name = d.listing.name
  const days = d.kind === 'biweekly' ? FULL_DAYS : MONTHLY_DAYS
  const from = shiftDay(n.through, -(days - 1))
  const range = dayLabel(from) + ' to ' + dayLabel(n.through)
  const link = statsLink(d.listing.slug, d.claim.stats_token ?? '')
  const unsub = statsUnsubscribeUrl(d.claim.id)
  const systems = n.bots.map((b) => ({ ...aiSystem(b.bot), n: b.n }))

  if (d.kind === 'monthly' && !isPayingListing(d.listing)) {
    // THE TEASER: the same three numbers the locked panel shows, nothing more.
    const subject = name + ': ' + fmt(n.ai) + ' AI ' + (n.ai === 1 ? 'read' : 'reads') + ' in the last four weeks'
    const featured = '<a href="' + SITE_URL + '/advertise#placements" style="color:#2563EB">See what an Upgraded Listing includes</a>'
    let offer: string
    if (!d.listing.last_verified_at) {
      // NOT AUDITED: offer the Editorial Review. Every sentence here is true of
      // every unaudited listing (no rating, no strengths and limitations), and
      // the two figures are measured for this run. They are left out if the
      // measurement is missing or does not show audited listings ahead.
      // The comparison is made against THIS listing's own number, and only when
      // it is fair and true: the listing has been live for the whole four weeks
      // and sits below the typical audited listing.
      const liveAllPeriod = !!d.listing.created_at && Date.parse(d.listing.created_at) <= Date.parse(from + 'T00:00:00Z')
      const gap = medians && liveAllPeriod && medians.audited > medians.unaudited && n.ai < medians.audited
        ? ' In the same four weeks, a typical audited listing on our site was read by AI systems ' + fmt(medians.audited) + ' times, against ' + fmt(n.ai) + ' for yours.'
        : ''
      offer =
        para(esc(name) + ' has a free listing that has not had our editorial audit. It has no rating and no strengths and limitations, and its pricing, security and data-training details have not been researched. Those fields are what an audited listing gives AI systems and buyers to read.' + gap) +
        para('The $39 Editorial Review adds them: we check your pricing, features and MCP status against your own site and rate the listing, live within 3 business days.') +
        button(EDITORIAL_REVIEW_PAYMENT_LINK + '?client_reference_id=' + encodeURIComponent(d.listing.slug), 'Get the Editorial Review: $39') +
        para('<span style="font-size:13px;color:#64748B">Use the same product name at checkout so we can match it to your listing.</span>')
    } else {
      // AUDITED: offer the Upgraded Listing only. Affiliates get this too
      // (Heather 2026-12-06): their 14-day re-checks are something we do for
      // now, not a promise to them, so the email does not mention it.
      offer =
        para('The full report names each AI system, shows every comparison page with its numbers, clicks through to your site and the searches that recommended you. It comes with an Upgraded Listing.') +
        para('No time to keep your listing up to date? With an Upgraded Listing we re-check it against your site every 14 days. ' + featured + '.')
    }
    const body =
      para(greeting(d.claim.claimant_name)) +
      para('Here is how ' + esc(name) + ' was found on The AI Agent Index in the four weeks from ' + range + '.') +
      grid([
        tile(n.ai, 'AI reads of your pages', 'Times an AI system fetched your listing or a comparison you appear in', true),
        tile(systems.length, 'AI ' + (systems.length === 1 ? 'system' : 'systems') + ' reading you', 'Which ones is part of the full report'),
        tile(n.page_count, 'Comparison ' + (n.page_count === 1 ? 'page' : 'pages') + ' you appear on', 'Pages where buyers and AI weigh you against a rival', false, true),
      ]) +
      button(link, 'See your stats') +
      offer
    const fine = 'These are counts of page reads on your listing and the comparison pages you appear on. We do not store anything that identifies a visitor. You get this once a month because you claimed the ' + esc(name) + ' listing. You can turn it off from your stats page.'
    return { subject, html: shell(body, fine, unsub), unsub }
  }

  // THE FULL EMAIL, for a paying listing. Every two weeks by default, monthly if they chose it.
  const span = d.kind === 'biweekly' ? 'two weeks' : 'four weeks'
  const before = (prev: number) => fmt(prev) + ' in the ' + span + ' before'
  const prevStart = Date.parse(shiftDay(from, -days) + 'T00:00:00Z')
  const aiNote = prevStart >= Date.parse(AI_EPOCH) ? before(n.ai_prev) : 'Fetches by AI systems'
  const humanOk = prevStart >= Date.parse(HUMAN_HISTORY_FROM)
  const live = systems.filter((s) => s.kind === 'live').reduce((a, s) => a + s.n, 0)
  const top = systems.slice(0, 3).map((s) => esc(s.owner) + ' (' + fmt(s.n) + ')')
  const more = systems.length - top.length
  // Other pages that showed the listing. Left out entirely when there is no
  // placement on record or nothing was counted.
  const sh = d.shown && d.shown.human + d.shown.ai > 0 ? d.shown : null
  const places = sh ? shownPlaces(sh) : ''
  const shownBlock = sh && places
    ? para('<strong>Other pages that showed you.</strong> You also appear on ' + places + '. Those pages were viewed and read this often, whether or not anyone clicked' + (sh.since ? ' (counted from ' + dayLabel(sh.since) + ')' : '') + ':') +
      grid([
        tile(sh.human, 'Human views of pages that show you', 'Not included in the human views above'),
        tile(sh.ai, 'AI reads of pages that show you', 'Not included in the AI reads above'),
      ])
    : ''
  const subject = n.ai > 0
    ? name + ': ' + fmt(n.ai) + ' AI ' + (n.ai === 1 ? 'read' : 'reads') + (d.kind === 'biweekly' ? ' in the last two weeks' : ' in the last four weeks')
    : name + ': your ' + span + ' on The AI Agent Index'
  const body =
    para(greeting(d.claim.claimant_name)) +
    para('Here is how ' + esc(name) + ' was found on The AI Agent Index from ' + range + '.') +
    grid([
      tile(n.ai, 'AI reads', aiNote, true),
      tile(live, 'Live AI answers', 'Fetched while answering a person'),
      tile(n.human, 'Human views', humanOk ? before(n.human_prev) : 'Views of your pages'),
      tile(n.clicks, 'Clicks to your site', humanOk ? before(n.clicks_prev) : 'From your listing and placements'),
    ]) +
    (top.length > 0 ? para('AI systems that read you: ' + top.join(', ') + (more > 0 ? ' and ' + more + ' more' : '') + '.') : '') +
    (n.page_count > 0 ? para('You appeared on ' + fmt(n.page_count) + ' comparison ' + (n.page_count === 1 ? 'page' : 'pages') + ' that were read in this period.') : '') +
    shownBlock +
    button(link, 'Open your full stats') +
    para('Your stats page has each comparison page with its numbers, which placement each click came from, and the searches that recommended you.')
  const fine = COUNTS_NOTE + (shownBlock ? SHOWN_NOTE : '') + ' You get this ' + (d.kind === 'biweekly' ? 'every two weeks' : 'once a month') + ' because you claimed the ' + esc(name) + ' listing. You can change how often, or turn it off, from your stats page.'
  return { subject, html: shell(body, fine, unsub), unsub }
}

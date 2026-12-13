// SERVER ONLY. AGENCY STATS: the monthly email and the private stats page.
// Ruled by Heather 2026-12-11 (teaser) and 2026-12-13 (monthly for Verified too,
// no login or dashboard until about ten agencies are Verified, burst cap).
//
//   Verified Agency  - the FULL numbers once a month: AI reads by system, live
//                      AI answers, quote requests, clicks to their site.
//   Every other tier - a TEASER of three real numbers, detail locked, and ONLY
//                      when the listing has been live 30+ days AND had 25+ AI
//                      reads from 3+ AI systems in the last 30 days.
//   Never on the public profile. Opted-out agencies get nothing.
//
// THE BURST CAP (Heather 2026-12-13): one AI system counts at most BURST_CAP
// reads of one page per Toronto day. On 2026-12-12 one crawler re-read every
// Verified profile about 140 times in four hours; uncapped, that one day was
// 80% of the month. Every number an agency sees here goes through the cap, and
// the small print says so.
//
// Every number is read from our own traffic_logs and agency_leads at the moment
// it is needed. Nothing is typed. This file signs links with CRON_SECRET.
import { createHmac } from 'crypto'
import { createServiceClient } from '@/lib/supabase'
import { fetchAllRows } from '@/lib/fetchAllRows'
import { aiSystem, type AiKind } from '@/lib/vendorStats'
import { isVerified } from '@/lib/agencyTier'
import { loadAgencyContacts } from '@/lib/privateContacts'
import { isRelayAddress } from '@/lib/queueReminders'
import { VERIFIED_AGENCY_PAYMENT_LINK, VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD } from '@/lib/vendorPlans'
import type { Agency } from '@/types/agency'

export const SITE_URL = 'https://theaiagentindex.com'
export const AGENCY_STATS_DAYS = 30
export const BURST_CAP = 10
export const TEASER_MIN_READS = 25
export const TEASER_MIN_SYSTEMS = 3
export const MIN_LIVE_DAYS = 30
export const RESEND_AFTER_DAYS = 27 // "monthly": never sooner than this
export const AGENCY_STATS_TEST_ADDRESS = 'hello@theaiagentindex.com'
const DAY = 86400000

type Svc = ReturnType<typeof createServiceClient>

// ---------- links ----------
// No email address travels in a link. The signature stops anyone opening the
// numbers, or switching the email off, for an agency by guessing its slug.
function sign(purpose: string, slug: string): string {
  return createHmac('sha256', process.env.CRON_SECRET ?? '').update(purpose + ':' + slug).digest('hex').slice(0, 32)
}
export function agencyStatsSignature(slug: string): string { return sign('agency-stats', slug) }
export function agencyStatsUnsubSignature(slug: string): string { return sign('agency-stats-unsub', slug) }
export function agencyStatsUrl(slug: string, base: string = SITE_URL): string {
  return base + '/vendor/agency/' + encodeURIComponent(slug) + '?t=' + agencyStatsSignature(slug)
}
export function agencyStatsUnsubscribeUrl(slug: string, base: string = SITE_URL): string {
  return base + '/api/agency-stats-unsubscribe?s=' + encodeURIComponent(slug) + '&t=' + agencyStatsUnsubSignature(slug)
}

// ---------- the numbers ----------
export interface LogRow { path: string; visitor_type: string; bot_name: string | null; hit_count: number; window_start: string }
export interface SystemCount { bot: string; owner: string; kind: AiKind; n: number }
export interface AgencyNumbers {
  aiReads: number        // capped: what every surface shows
  rawAiReads: number     // as logged, never shown to an agency
  systems: SystemCount[] // most reads first
  liveReads: number      // capped reads by systems that fetch while answering a person
  clicks: number         // clicks out to the agency's own site
  clicksProfile: number
  clicksHub: number
}
export const NO_NUMBERS: AgencyNumbers = { aiReads: 0, rawAiReads: 0, systems: [], liveReads: 0, clicks: 0, clicksProfile: 0, clicksHub: 0 }

const torontoDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' })
const torontoDay = (iso: string) => torontoDayFormat.format(new Date(iso))

// Which agency a logged path belongs to. Only the profile itself and its
// click-out paths count: /agencies/{slug}/badge and the like are left out.
export function agencyOfPath(path: string): { slug: string; kind: 'profile' | 'click'; from?: string } | null {
  const p = path.split('?')[0]
  if (p.startsWith('/agencies/')) {
    const slug = p.slice(10)
    return slug && !slug.includes('/') ? { slug, kind: 'profile' } : null
  }
  if (p.startsWith('/out/agency/')) {
    const [slug, from] = p.slice(12).split('/')
    return slug ? { slug, kind: 'click', from: from || 'profile' } : null
  }
  return null
}

// PURE: log rows in, numbers per agency slug out. The one place the cap is applied.
export function summariseAgencyLogs(rows: LogRow[], cap: number = BURST_CAP): Map<string, AgencyNumbers> {
  const perDay = new Map<string, number>() // slug|bot|day -> reads that day
  const clicks = new Map<string, { profile: number; hub: number }>()
  for (const r of rows) {
    const hit = agencyOfPath(r.path)
    if (!hit) continue
    const n = Number(r.hit_count) || 0
    if (n <= 0) continue
    if (hit.kind === 'click') {
      if (r.visitor_type !== 'human') continue
      const c = clicks.get(hit.slug) ?? { profile: 0, hub: 0 }
      if (hit.from === 'hub') c.hub += n; else c.profile += n
      clicks.set(hit.slug, c)
      continue
    }
    if (r.visitor_type !== 'ai_crawler' || !r.bot_name) continue
    const key = hit.slug + '|' + r.bot_name + '|' + torontoDay(r.window_start)
    perDay.set(key, (perDay.get(key) ?? 0) + n)
  }
  const out = new Map<string, AgencyNumbers>()
  const get = (slug: string): AgencyNumbers => {
    let v = out.get(slug)
    if (!v) { v = { ...NO_NUMBERS, systems: [] }; out.set(slug, v) }
    return v
  }
  const byBot = new Map<string, number>() // slug|bot -> capped reads
  perDay.forEach((n, key) => {
    const [slug, bot] = key.split('|')
    const v = get(slug)
    v.rawAiReads += n
    const counted = Math.min(n, cap)
    v.aiReads += counted
    byBot.set(slug + '|' + bot, (byBot.get(slug + '|' + bot) ?? 0) + counted)
  })
  byBot.forEach((n, key) => {
    const [slug, bot] = key.split('|')
    const v = get(slug)
    const s = aiSystem(bot)
    v.systems.push({ bot, owner: s.owner, kind: s.kind, n })
    if (s.kind === 'live') v.liveReads += n
  })
  out.forEach((v) => v.systems.sort((a, b) => b.n - a.n || a.bot.localeCompare(b.bot)))
  clicks.forEach((c, slug) => {
    const v = get(slug)
    v.clicksProfile = c.profile
    v.clicksHub = c.hub
    v.clicks = c.profile + c.hub
  })
  return out
}

export interface StatsAgency {
  id: string
  name: string
  slug: string
  listing_tier: Agency['listing_tier']
  verified_until: string | null
  went_live_at: string | null
  queue_emails_opt_out: boolean | null
  contact_email: string | null
}
export const STATS_AGENCY_COLUMNS = 'id, name, slug, listing_tier, verified_until, went_live_at, queue_emails_opt_out, contact_email'

export function liveLongEnough(a: Pick<StatsAgency, 'went_live_at'>, now: number): boolean {
  const t = a.went_live_at ? Date.parse(a.went_live_at) : NaN
  return !isNaN(t) && now - t >= MIN_LIVE_DAYS * DAY
}
// The bar a free listing must clear before it is shown or sent anything.
export function teaserPasses(a: Pick<StatsAgency, 'went_live_at'>, n: AgencyNumbers, now: number): boolean {
  return liveLongEnough(a, now) && n.aiReads >= TEASER_MIN_READS && n.systems.length >= TEASER_MIN_SYSTEMS
}
export type StatsKind = 'full' | 'teaser' | 'none'
export function statsKind(a: StatsAgency, n: AgencyNumbers, now: number): StatsKind {
  if (isVerified(a)) return 'full'
  return teaserPasses(a, n, now) ? 'teaser' : 'none'
}

// ---------- reads ----------
// One agency (slug given) or every agency. Only AI reads and human clicks are
// read; the 30-day set for all agencies is a few thousand rows.
export async function readAgencyLogs(svc: Svc, slug?: string, days: number = AGENCY_STATS_DAYS, now: number = Date.now()): Promise<LogRow[]> {
  const since = new Date(now - days * DAY).toISOString()
  const read = async (pattern: string, exact: boolean): Promise<LogRow[]> => {
    const { data, error } = await fetchAllRows<LogRow>((from, to) => {
      const q = svc.from('traffic_logs').select('id, path, visitor_type, bot_name, hit_count, window_start')
        .in('visitor_type', ['ai_crawler', 'human']).gte('window_start', since)
      return (exact ? q.eq('path', pattern) : q.like('path', pattern)).order('id', { ascending: true }).range(from, to)
    })
    if (error) throw new Error(error)
    return data
  }
  const [profile, out] = await Promise.all(slug
    ? [read('/agencies/' + slug, true), read('/out/agency/' + slug + '/%', false)]
    : [read('/agencies/%', false), read('/out/agency/%', false)])
  return [...profile, ...out]
}

// Quote requests that reached each agency in the window (from its own page, as a
// copy, or through Get matched). Held and flagged requests are not counted.
export async function readQuoteCounts(svc: Svc, agencyId?: string, days: number = AGENCY_STATS_DAYS, now: number = Date.now()): Promise<Map<string, number>> {
  const since = new Date(now - days * DAY).toISOString()
  let q = svc.from('agency_leads').select('agency_id').in('status', ['delivered', 'released']).gte('created_at', since).limit(5000)
  if (agencyId) q = q.eq('agency_id', agencyId)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  const out = new Map<string, number>()
  for (const r of (data ?? []) as { agency_id: string }[]) out.set(r.agency_id, (out.get(r.agency_id) ?? 0) + 1)
  return out
}

// ---------- who is due ----------
export interface AgencyDue { kind: 'full' | 'teaser'; agency: StatsAgency; to: string; numbers: AgencyNumbers; quotes: number }
export interface AgencyPlan { weekday: string; due: AgencyDue[]; skipped: Record<string, number> }

const torontoWeekday = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', weekday: 'short' }).format(d)

// Used by the daily cron run and by the admin page (which shows the plan and
// sends nothing). onlySlug ignores the calendar and the last-sent date, for a test.
// THROWS if the send log (agency_stats_emails) cannot be read: without it we
// cannot tell who was already written to, so nothing may be sent.
export async function planAgencyRun(svc: Svc, now: number, onlySlug?: string): Promise<AgencyPlan> {
  const weekday = torontoWeekday(new Date(now))
  const skipped: Record<string, number> = {}
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1 }

  let aq = svc.from('agencies').select(STATS_AGENCY_COLUMNS).eq('is_active', true).order('name', { ascending: true }).limit(2000)
  if (onlySlug) aq = aq.eq('slug', onlySlug)
  const { data: agencyRows, error: agencyError } = await aq
  if (agencyError) throw new Error(agencyError.message)
  const agencies = (agencyRows ?? []) as unknown as StatsAgency[]
  if (agencies.length === 0) return { weekday, due: [], skipped }

  const { data: logRows, error: logError } = await svc.from('agency_stats_emails').select('agency_id, last_sent_at, opted_out')
  if (logError) throw new Error('agency_stats_emails is not readable: ' + logError.message)
  const log = new Map(((logRows ?? []) as { agency_id: string; last_sent_at: string | null; opted_out: boolean | null }[]).map((r) => [r.agency_id, r]))

  const [contacts, rows, quotes] = await Promise.all([
    loadAgencyContacts(svc),
    readAgencyLogs(svc, onlySlug, AGENCY_STATS_DAYS, now),
    readQuoteCounts(svc, undefined, AGENCY_STATS_DAYS, now),
  ])
  const numbers = summariseAgencyLogs(rows)

  const due: AgencyDue[] = []
  for (const a of agencies) {
    const to = String(a.contact_email || contacts.get(a.id) || '').trim().toLowerCase()
    if (!to.includes('@')) { skip('no address'); continue }
    if (isRelayAddress(to)) { skip('relay inbox'); continue }
    if (a.queue_emails_opt_out) { skip('asked us to stop our emails'); continue }
    const sent = log.get(a.id)
    if (sent?.opted_out) { skip('switched these emails off'); continue }
    if (!liveLongEnough(a, now)) { skip('live for less than ' + MIN_LIVE_DAYS + ' days'); continue }
    const n = numbers.get(a.slug) ?? NO_NUMBERS
    const kind = statsKind(a, n, now)
    if (kind === 'none') { skip('free listing below the bar (' + TEASER_MIN_READS + ' reads, ' + TEASER_MIN_SYSTEMS + ' systems)'); continue }
    if (!onlySlug) {
      if (!['Mon', 'Tue', 'Wed', 'Thu'].includes(weekday)) { skip('not Monday to Thursday'); continue }
      const last = sent?.last_sent_at ? Date.parse(sent.last_sent_at) : 0
      if (last && now - last < RESEND_AFTER_DAYS * DAY) { skip('sent in the last four weeks'); continue }
    }
    due.push({ kind, agency: a, to, numbers: n, quotes: quotes.get(a.id) ?? 0 })
  }
  // Paying agencies first.
  due.sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'full' ? -1 : 1))
  return { weekday, due, skipped }
}

// ---------- the emails ----------
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const fmt = (n: number) => n.toLocaleString('en-US')
const P = 'style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1F2937"'
const para = (s: string) => '<p ' + P + '>' + s + '</p>'
const button = (href: string, label: string, color = '#047857') =>
  '<p style="margin:20px 0"><a href="' + href + '" style="display:inline-block;background:' + color + ';color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px">' + label + '</a></p>'
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function statsDateLabel(now: number): string {
  const [y, m, d] = torontoDayFormat.format(new Date(now)).split('-').map(Number)
  return MONTHS[m - 1] + ' ' + d + ', ' + y
}

function tile(num: number, label: string, note: string, lead = false): string {
  return '<td width="50%" valign="top" style="padding:6px">' +
    '<div style="border:1px solid ' + (lead ? '#A7F3D0' : '#E5E7EB') + ';background:' + (lead ? '#ECFDF5' : '#ffffff') + ';border-radius:10px;padding:14px">' +
    '<div style="font-size:26px;font-weight:800;line-height:1.1;color:#111827">' + fmt(num) + '</div>' +
    '<div style="font-size:13px;font-weight:600;color:#374151;margin-top:4px">' + label + '</div>' +
    '<div style="font-size:12px;color:#6B7280;margin-top:2px">' + note + '</div>' +
    '</div></td>'
}
const grid = (cells: string[]) => {
  const rows: string[] = []
  for (let i = 0; i < cells.length; i += 2) rows.push('<tr>' + cells[i] + (cells[i + 1] ?? '<td width="50%"></td>') + '</tr>')
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:4px -6px 10px">' + rows.join('') + '</table>'
}
function shell(body: string, fine: string, unsub: string): string {
  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#1F2937">' + body +
    para('Heather<br>The AI Agent Index') +
    '<p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#64748B">' + fine + '</p>' +
    '<p style="margin:8px 0 0;font-size:12px;line-height:1.6;color:#64748B">theaiagentindex.com' +
    (process.env.MAILING_ADDRESS ? ' &middot; ' + esc(process.env.MAILING_ADDRESS) : '') +
    ' &middot; <a href="' + unsub + '" style="color:#64748B">Unsubscribe</a></p></div>'
}

export const CAP_NOTE = 'If one AI system reads your page more than ' + BURST_CAP + ' times in a day, we count ' + BURST_CAP + ', so a single crawl does not inflate the number.'
const COUNTS_NOTE = 'These are counts of page reads and clicks on your agency profile. We do not store anything that identifies a visitor. ' + CAP_NOTE

// "ChatGPT search (12), Perplexity (9) and Claude (4)"
export function systemsSentence(systems: SystemCount[], max = 4): string {
  const top = systems.slice(0, max).map((s) => esc(s.owner) + ' (' + fmt(s.n) + ')')
  const more = systems.length - top.length
  if (top.length === 0) return ''
  if (more > 0) return top.join(', ') + ' and ' + more + ' more'
  return top.length === 1 ? top[0] : top.slice(0, -1).join(', ') + ' and ' + top[top.length - 1]
}

// base = the site the links open on. The admin test passes its own host so a
// test sent from a preview build opens the preview build's page.
export function buildAgencyStatsEmail(d: AgencyDue, now: number, base: string = SITE_URL): { subject: string; html: string; unsub: string } {
  const n = d.numbers
  const name = d.agency.name
  const link = agencyStatsUrl(d.agency.slug, base)
  const unsub = agencyStatsUnsubscribeUrl(d.agency.slug, base)
  const until = statsDateLabel(now)
  const reads = fmt(n.aiReads) + ' AI ' + (n.aiReads === 1 ? 'read' : 'reads')

  if (d.kind === 'teaser') {
    const subject = name + ': ' + reads + ' of your listing in 30 days'
    const body =
      para('Hi ' + esc(name) + ' team,') +
      para(esc(name) + ' has a free listing on The AI Agent Index. Here is how often AI systems read it in the 30 days to ' + until + '.') +
      grid([
        tile(n.aiReads, 'AI reads of your page', 'Times an AI system fetched your profile', true),
        tile(n.systems.length, 'AI ' + (n.systems.length === 1 ? 'system' : 'systems') + ' reading you', 'Which ones is part of the full numbers'),
        tile(n.liveReads, 'Live AI answers', 'Fetched while answering a person'),
      ]) +
      button(link, 'See your numbers') +
      para('The full numbers name each AI system, count the buyers who clicked through to your site, and list every quote request. They come with a Verified Agency listing, ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + ', which also delivers every quote request as it arrives.') +
      button(VERIFIED_AGENCY_PAYMENT_LINK + '?client_reference_id=' + encodeURIComponent(d.agency.slug), 'Verify for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD, '#111827') +
      para('<span style="font-size:13px;color:#64748B">Use the same agency name at checkout so we can match it to your listing.</span>')
    const fine = 'These are counts of page reads on your agency profile. We do not store anything that identifies a visitor. ' + CAP_NOTE + ' You get this at most once a month because ' + esc(name) + ' is listed on The AI Agent Index.'
    return { subject, html: shell(body, fine, unsub), unsub }
  }

  const subject = n.aiReads > 0 ? name + ': ' + reads + ' in the last 30 days' : name + ': your month on The AI Agent Index'
  const sentence = systemsSentence(n.systems)
  const body =
    para('Hi ' + esc(name) + ' team,') +
    para('Here is how ' + esc(name) + ' was found on The AI Agent Index in the 30 days to ' + until + '.') +
    grid([
      tile(n.aiReads, 'AI reads', 'Times an AI system fetched your profile', true),
      tile(n.liveReads, 'Live AI answers', 'Fetched while answering a person'),
      tile(d.quotes, 'Quote ' + (d.quotes === 1 ? 'request' : 'requests'), 'Sent to you by buyers through our site'),
      tile(n.clicks, 'Clicks to your site', 'From your profile and the agency list'),
    ]) +
    (sentence ? para('AI systems that read you: ' + sentence + '.') : '') +
    button(link, 'Open your stats page') +
    para('To change anything on your listing, reply to this email and we will update it.')
  const fine = COUNTS_NOTE + ' You get this once a month as a Verified Agency.'
  return { subject, html: shell(body, fine, unsub), unsub }
}

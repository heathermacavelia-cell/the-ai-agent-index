// SERVER ONLY. The emails for agency quote requests (ruled 2026-12-11, Heather).
// What each party is told, in one place, so the form, the route and the daily
// cron (app/api/cron/agency-leads) can never promise different things.
// Sent with Resend directly, NOT lib/email.ts sendEmail(), which adds every
// recipient to the newsletter list.
import { Resend } from 'resend'
import { VERIFIED_AGENCY_PAYMENT_LINK, VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD } from '@/lib/vendorPlans'
import { unsubscribeUrl, SITE_URL } from '@/lib/queueReminders'
import { LEAD_HOLD_DAYS, countryByCode } from '@/lib/agencyLeadForm'
import { MATCH_MAX, matchServiceLabel } from '@/lib/agencyMatch'

export const LEAD_FROM = 'The AI Agent Index <hello@theaiagentindex.com>'

// The columns of agency_leads. buyer_* and need are blanked when a held request expires.
export interface LeadRow {
  id: string
  agency_id: string
  parent_id: string | null
  // direct = sent from one agency's page; shared = a copy of a held direct request;
  // matched = a Get matched brief (2026-12-12): the first agency's row has no parent_id,
  // the other agencies' rows point at it.
  source: 'direct' | 'shared' | 'matched'
  status: 'delivered' | 'held' | 'released' | 'expired' | 'flagged'
  buyer_name: string | null
  buyer_email: string | null
  buyer_company: string | null
  need: string | null
  budget: string | null
  timeline: string | null
  buyer_country: string | null // ISO code; kept after expiry (no personal detail)
  buyer_phone: string | null // blanked with the other buyer details
  // Why a direct request reached the agency (2026-12-12): verified, first_free,
  // no_match (no Verified agency serves the buyer), released (verified while held).
  delivery_reason: 'verified' | 'first_free' | 'no_match' | 'released' | null
  flag_reason: string | null // set when status = 'flagged'
  checkin_sent_at: string | null // the 3-day "did an agency reply?" email
  service?: string | null // Get matched only: the service the buyer picked (a service_tags value), null = not sure
  share_ok: boolean
  from_path: string | null
  created_at: string
  delivered_at: string | null
  expires_at: string | null
  agency_notified_at: string | null
}

export interface Mail { to: string; subject: string; html: string; replyTo?: string }

const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const P = 'style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155"'
const para = (s: string) => '<p ' + P + '>' + s + '</p>'
const button = (href: string, label: string) =>
  '<p style="margin:18px 0"><a href="' + href + '" style="display:inline-block;background:#047857;color:#ffffff;padding:11px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px">' + label + '</a></p>'
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function longDate(iso: string): string {
  const d = new Date(iso)
  return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear()
}

function shell(body: string, unsub?: string): string {
  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#334155">' + body +
    para('Heather<br>The AI Agent Index') +
    '<p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748B">theaiagentindex.com &middot; ' + esc(process.env.MAILING_ADDRESS ?? '') +
    (unsub ? ' &middot; <a href="' + unsub + '" style="color:#64748B">Unsubscribe</a>' : '') + '</p></div>'
}

export function countryName(code: string | null | undefined): string | null {
  return code ? countryByCode(code)?.name ?? code : null
}

function requestTable(l: Pick<LeadRow, 'buyer_name' | 'buyer_email' | 'buyer_company' | 'budget' | 'timeline' | 'need'> & Partial<Pick<LeadRow, 'buyer_phone' | 'buyer_country' | 'service'>>, withContact: boolean): string {
  const rows: [string, string | null][] = [
    ...(withContact ? [['Name', l.buyer_name], ['Email', l.buyer_email], ['Phone', l.buyer_phone ?? null], ['Company', l.buyer_company]] as [string, string | null][] : []),
    ['Service', matchServiceLabel(l.service)],
    ['Country', countryName(l.buyer_country)],
    ['Budget', l.budget],
    ['Timeline', l.timeline],
  ]
  const cells = rows.filter(([, v]) => v).map(([k, v]) =>
    '<tr><td style="padding:4px 12px 4px 0;font-size:14px;color:#64748B;vertical-align:top">' + k + '</td><td style="padding:4px 0;font-size:14px;color:#111827">' + esc(v) + '</td></tr>').join('')
  return '<table style="border-collapse:collapse;margin:0 0 14px">' + cells + '</table>' +
    (l.need ? '<div style="margin:0 0 16px;padding:12px 14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;font-size:14px;line-height:1.6;color:#111827;white-space:pre-wrap">' + esc(l.need) + '</div>' : '')
}

type AgencyRef = { name: string; slug: string }
type Buyer = Pick<LeadRow, 'buyer_name' | 'buyer_email' | 'buyer_company' | 'budget' | 'timeline' | 'need' | 'buyer_phone' | 'buyer_country'> & { service?: string | null }

/**
 * The full request, with the buyer's contact details. kind:
 *   direct     - to a Verified agency
 *   shared     - to a Verified agency; the buyer asked for a copy
 *   released   - held, then the agency verified
 *   first_free - a free listing's first request, on us (2026-12-12)
 *   no_match   - a free listing; no Verified agency serves this buyer (2026-12-12)
 *   matched      - Get matched, to a Verified agency (2026-12-12)
 *   matched_free - Get matched, to a free listing: its first request from us, which is its free one
 *   matched_fill - Get matched, to a free listing that has had a request before (too few Verified agencies fit)
 */
export type LeadKind = 'direct' | 'shared' | 'released' | 'first_free' | 'no_match' | 'matched' | 'matched_free' | 'matched_fill'
export function leadToAgency(to: string, agency: AgencyRef, l: Buyer & { created_at: string }, kind: LeadKind, viewedName?: string): Mail {
  const who = esc(l.buyer_name)
  const lead =
    kind === 'direct' || kind === 'first_free' || kind === 'no_match' ? who + ' asked ' + esc(agency.name) + ' for a quote through your listing on The AI Agent Index.'
    : kind === 'matched' || kind === 'matched_free' || kind === 'matched_fill' ? who + ' used Get matched on The AI Agent Index to find an agency' + (matchServiceLabel(l.service) ? ' for ' + esc(lowerFirst(matchServiceLabel(l.service)!)) : '') + '. ' + esc(agency.name) + ' is among the closest fits on our list for the service, the buyer\'s country and the budget. The request went to up to ' + MATCH_MAX + ' agencies.'
    : kind === 'shared' ? who + ' was looking at ' + esc(viewedName ?? 'another agency') + ' on The AI Agent Index and asked us to also send their request to Verified agencies that do this kind of work. ' + esc(agency.name) + ' is one of up to three agencies that received it.'
    : who + ' asked ' + esc(agency.name) + ' for a quote on ' + longDate(l.created_at) + ', before your listing was verified. We held it for you, and now that your listing is verified, here it is.'
  const verifyPitch =
    kind === 'first_free'
      ? para('This first request is on us. ' + esc(agency.name) + ' has a free listing, and from now on we hold quote requests to free listings until the agency verifies. Verified agencies receive every request as it arrives, for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + '.') +
        button(VERIFIED_AGENCY_PAYMENT_LINK, 'Verify for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD)
    : kind === 'matched_free'
      ? para('This first request is on us. ' + esc(agency.name) + ' has a free listing, and a free listing\'s first request is free. Verified agencies that fit a request always receive it first, and a free listing is added only when too few of them fit. Verified Agency is ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + '.') +
        button(VERIFIED_AGENCY_PAYMENT_LINK, 'Verify for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD)
    : kind === 'matched_fill'
      ? para(esc(agency.name) + ' has a free listing. We passed this request on because too few Verified agencies fit it. Verified agencies that fit a request always receive it first, for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + '.') +
        button(VERIFIED_AGENCY_PAYMENT_LINK, 'Verify for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD)
    : kind === 'no_match'
      ? para(esc(agency.name) + ' has a free listing. We passed this request on because no Verified agency serves ' + esc(countryName(l.buyer_country) ?? 'this buyer') + '. Verified agencies receive every request as it arrives, for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + '.') +
        button(VERIFIED_AGENCY_PAYMENT_LINK, 'Verify for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD)
    : ''
  const html = shell(
    para(lead) + requestTable(l, true) +
    para('Reply to this email to answer ' + who + ' directly. We do not take a fee or a share of any work that comes from it.') +
    verifyPitch +
    para('<a href="' + SITE_URL + '/agencies/' + agency.slug + '" style="color:#047857">Your listing</a>'),
    kind === 'first_free' || kind === 'no_match' || kind === 'matched_free' || kind === 'matched_fill' ? unsubscribeUrl('agency', agency.slug) : undefined)
  return { to, subject: 'Quote request from ' + (l.buyer_name ?? 'a buyer') + ' via The AI Agent Index', html, replyTo: l.buyer_email ?? undefined }
}

/** To a listing that is not Verified: someone asked, here is what it takes to receive it. No buyer details. */
export function heldNoticeToAgency(to: string, agency: AgencyRef, l: Pick<LeadRow, 'budget' | 'timeline' | 'created_at' | 'expires_at' | 'share_ok' | 'buyer_country'>): Mail {
  const until = l.expires_at ? longDate(l.expires_at) : ''
  const html = shell(
    para('Someone asked ' + esc(agency.name) + ' for a quote through your listing on The AI Agent Index on ' + longDate(l.created_at) + '.') +
    requestTable({ buyer_name: null, buyer_email: null, buyer_company: null, need: null, budget: l.budget, timeline: l.timeline, buyer_country: l.buyer_country }, false) +
    para('We send quote requests to Verified agencies. ' + esc(agency.name) + ' has a free listing, so we are holding this request for ' + LEAD_HOLD_DAYS + ' days, until ' + until + '. If you verify before then, we send you the buyer\'s name, email and full request within a day of your listing being verified.') +
    (l.share_ok ? para('The buyer also asked us to send their request to other Verified agencies that do this kind of work.') : '') +
    para('Verified Agency is ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + '. It also gives you a full profile page with your logo and a dated Verified badge, a place above free listings on the agency hub, and quote requests delivered to you as they arrive.') +
    button(VERIFIED_AGENCY_PAYMENT_LINK, 'Verify for ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD) +
    para('If you do not verify, the request is not passed on to you, and the buyer is told.'),
    unsubscribeUrl('agency', agency.slug))
  return { to, subject: 'A buyer asked ' + agency.name + ' for a quote', html }
}

/** To the buyer, straight after sending. mode: delivered, held, or flagged (looks like the agency itself; Heather checks it by hand). */
export function buyerConfirmation(l: Buyer & { expires_at: string | null }, agency: AgencyRef, mode: 'delivered' | 'held' | 'flagged', sharedNames: string[]): Mail {
  const held = mode === 'held'
  const shared = sharedNames.length > 0
    ? para('As you asked, we also sent your request to ' + esc(listNames(sharedNames)) + '. ' + (sharedNames.length === 1 ? 'They are a Verified agency' : 'They are Verified agencies') + ' that do this kind of work and will reply to you directly.')
    : ''
  const lead = held
    ? para(esc(agency.name) + ' has not verified its listing with us yet, so we are holding your request until it does, for up to ' + LEAD_HOLD_DAYS + ' days (until ' + (l.expires_at ? longDate(l.expires_at) : '') + '). We will email you either way: when it is passed on, or when the time runs out and we delete it.')
    : mode === 'flagged'
      ? para('We have received your request to ' + esc(agency.name) + '. We check some requests by hand before passing them on, and we will email you within a business day.')
      : para('We sent your request to ' + esc(agency.name) + '. They will reply to you at ' + esc(l.buyer_email) + '.')
  const html = shell(
    para('Hi ' + esc(firstName(l.buyer_name)) + ',') + lead + shared +
    para('Your request:') + requestTable(l, false) +
    para('If something is wrong, reply to this email.'))
  return { to: l.buyer_email ?? '', subject: 'Your quote request to ' + agency.name, html }
}

/** To the buyer of a Get matched brief, straight after sending (2026-12-12). */
export function buyerMatched(l: Buyer, agencies: AgencyRef[]): Mail {
  const list = agencies.map(a => '<li style="margin:0 0 6px;font-size:15px;line-height:1.6;color:#334155"><a href="' + SITE_URL + '/agencies/' + a.slug + '" style="color:#047857">' + esc(a.name) + '</a></li>').join('')
  const html = shell(
    para('Hi ' + esc(firstName(l.buyer_name)) + ',') +
    para('We sent your request to ' + (agencies.length === 1 ? 'the agency' : 'the ' + agencies.length + ' agencies') + ' on our list that ' + (agencies.length === 1 ? 'comes' : 'come') + ' closest to the service, your country and your budget:') +
    '<ul style="margin:0 0 14px;padding-left:20px">' + list + '</ul>' +
    para((agencies.length === 1 ? 'The agency replies' : 'Each agency replies') + ' to you directly at ' + esc(l.buyer_email) + '. We sent your request to no other agency, and we take no fee from you or from the agency you choose.') +
    para('Your request:') + requestTable(l, false) +
    para('If something is wrong, reply to this email.'))
  return { to: l.buyer_email ?? '', subject: 'Your request went to ' + (agencies.length === 1 ? agencies[0].name : agencies.length + ' agencies'), html }
}

/** To the buyer of a Get matched brief that fits no agency we can send it to, or that we check by hand first. */
export function buyerNoMatch(l: Buyer, mode: 'none' | 'flagged'): Mail {
  const html = shell(
    para('Hi ' + esc(firstName(l.buyer_name)) + ',') +
    (mode === 'flagged'
      ? para('We have received your request. We check some requests by hand before passing them on, and we will email you within a business day.')
      : para('We could not match your request to an agency automatically: no agency on our list that we can send it to works in your part of the world. We have not sent your request to any agency.') +
        para('You can browse every agency and contact one yourself at <a href="' + SITE_URL + '/ai-automation-agencies" style="color:#047857">theaiagentindex.com/ai-automation-agencies</a>. If you would like us to look by hand, reply to this email and say so.')) +
    para('Your request:') + requestTable(l, false))
  return { to: l.buyer_email ?? '', subject: mode === 'flagged' ? 'We received your request' : 'We could not match your request automatically', html }
}

/** To the buyer three days after their request reached an agency (2026-12-12). Replies come to hello@. */
export function buyerCheckin(l: Pick<LeadRow, 'buyer_name' | 'buyer_email' | 'created_at'>, agencyNames: string[]): Mail {
  const html = shell(
    para('Hi ' + esc(firstName(l.buyer_name)) + ',') +
    para('On ' + longDate(l.created_at) + ' we sent your quote request to ' + esc(listNames(agencyNames)) + '. Has ' + (agencyNames.length === 1 ? 'the agency' : 'an agency') + ' replied to you?') +
    para('If no one has, or the replies are not what you need, reply to this email and tell us. We read every reply and will help you find an agency that fits.') +
    para('If you already have what you need, there is nothing to do.'))
  return { to: l.buyer_email ?? '', subject: 'Did an agency reply to your quote request?', html }
}

/** To the buyer when a held request goes to the agency. */
export function buyerReleased(l: Pick<LeadRow, 'buyer_name' | 'buyer_email'>, agency: AgencyRef): Mail {
  const html = shell(
    para('Hi ' + esc(firstName(l.buyer_name)) + ',') +
    para(esc(agency.name) + ' has verified its listing, and we have sent them your quote request. They will reply to you at ' + esc(l.buyer_email) + '.'))
  return { to: l.buyer_email ?? '', subject: 'Your quote request was sent to ' + agency.name, html }
}

/** To the buyer when a held request runs out. */
export function buyerExpired(l: Pick<LeadRow, 'buyer_name' | 'buyer_email'>, agency: AgencyRef): Mail {
  const html = shell(
    para('Hi ' + esc(firstName(l.buyer_name)) + ',') +
    para(esc(agency.name) + ' did not verify its listing within ' + LEAD_HOLD_DAYS + ' days, so we did not pass on your quote request, and we have deleted your details from it.') +
    para('You can find other agencies that build AI agents and automations at <a href="' + SITE_URL + '/ai-automation-agencies" style="color:#047857">theaiagentindex.com/ai-automation-agencies</a>.'))
  return { to: l.buyer_email ?? '', subject: 'Your quote request to ' + agency.name, html }
}

// "Workflow automation" -> "workflow automation"; "AI agent development" and "RAG development" keep their capitals.
function lowerFirst(s: string): string {
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s
}

function firstName(name: string | null): string {
  const f = (name ?? '').trim().split(/\s+/)[0]
  return f || 'there'
}

export function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('')
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
}

/** On a preview build every email goes to hello@ instead, so a test request
 *  never reaches a real agency. The subject names who would have received it. */
export function toPreview(m: Mail): Mail {
  return { ...m, to: 'hello@theaiagentindex.com', subject: '[PREVIEW TEST, would go to ' + m.to + '] ' + m.subject }
}

/** Never throws. True when Resend accepted the email. */
export async function sendMail(m: Mail): Promise<boolean> {
  try {
    if (!process.env.RESEND_API_KEY || !m.to) return false
    const resend = new Resend(process.env.RESEND_API_KEY)
    const { error } = await resend.emails.send({ from: LEAD_FROM, to: m.to, subject: m.subject.slice(0, 180), html: m.html, ...(m.replyTo ? { replyTo: m.replyTo } : {}) })
    if (error) { console.error('[agencyLeads] send failed:', error); return false }
    return true
  } catch (e) {
    console.error('[agencyLeads] send failed:', e)
    return false
  }
}

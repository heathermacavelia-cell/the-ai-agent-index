import { createHmac } from 'crypto'
import { VERIFIED_AGENCY_PAYMENT_LINK, VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD, VERIFIED_AGENCY_TIMELINE, EDITORIAL_REVIEW_PAYMENT_LINK } from '@/lib/vendorPlans'

// THE DAY-3 AND DAY-14 QUEUE REMINDERS, agreed with Heather 2026-11-04.
// Submissions before this date had the one-off free-queue email instead, so
// nobody receives both.
export const REMINDERS_START = '2026-11-02T00:00:00Z'

export const SITE_URL = 'https://theaiagentindex.com'

// Addresses that are not the vendor's own mailbox: AI relay inboxes and bulk
// submitters. They stay in the queue, they just do not get a sales reminder.
const RELAY_DOMAINS = new Set([
  'mail.grokbot.com', 'agentmail.to', '387654.com', 'thereisnomoat.fyi',
  'aihubora.com', 'hifromsaascity.com', 'welcometosaascity.com',
  'shorebytelab.co', 'mail.instinct.com', 'example.com',
])

export function isRelayAddress(email: string): boolean {
  return RELAY_DOMAINS.has(email.split('@')[1]?.toLowerCase() ?? '')
}

export type QueueKind = 'agent' | 'agency'
export type ReminderType = 'day3' | 'day14' | 'unpaid'

// The unsubscribe link carries no email address. The signature stops anyone
// opting out a listing they do not own by guessing its slug.
export function unsubscribeSignature(kind: string, slug: string): string {
  return createHmac('sha256', process.env.CRON_SECRET ?? '').update(kind + ':' + slug).digest('hex').slice(0, 32)
}

export function unsubscribeUrl(kind: QueueKind, slug: string): string {
  return SITE_URL + '/api/queue-unsubscribe?k=' + kind + '&s=' + encodeURIComponent(slug) + '&t=' + unsubscribeSignature(kind, slug)
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const P = 'style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#334155"'
const para = (s: string) => '<p ' + P + '>' + s + '</p>'
const button = (href: string, label: string) =>
  '<p style="margin:18px 0"><a href="' + href + '" style="display:inline-block;background:#2563EB;color:#ffffff;padding:11px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px">' + label + '</a></p>'

function shell(body: string, unsub: string): string {
  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#334155">' + body +
    para('Heather<br>The AI Agent Index') +
    '<p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748B">theaiagentindex.com &middot; ' + esc(process.env.MAILING_ADDRESS ?? '') + ' &middot; <a href="' + unsub + '" style="color:#64748B">Unsubscribe</a></p>' +
    '</div>'
}

export function buildReminder(args: {
  type: ReminderType
  kind: QueueKind
  name: string
  wait: string
  unsub: string
  count?: number
}): { subject: string; html: string } {
  // 2026-11-25 (Heather): rewritten after the 11-05 to 11-25 sends brought no
  // payments. No week counts (the estimate had reached 38 weeks), the $39 offer
  // kept short, and a question that invites a reply. The day-14 email is retired
  // in the cron route; `wait` is no longer shown.
  const { type, kind, unsub } = args
  const n = esc(args.name)
  const plural = (args.count ?? 1) > 1
  const agent = kind === 'agent'
  const pay = agent ? EDITORIAL_REVIEW_PAYMENT_LINK : VERIFIED_AGENCY_PAYMENT_LINK
  // Agencies: Verified Agency since 2026-12-09, read from lib/vendorPlans (the $39
  // wording here was typed by hand and would have outlived the $39 review).
  const offer = agent ? 'the $39 Editorial Review' : 'Verified Agency (' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + ')'
  const payLabel = agent ? 'Pay $39' : 'Pay ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD

  if (type === 'unpaid') {
    return {
      // 2026-12-01 (Heather): $39 is now pre-selected on /submit, so this goes to
      // people who may never have meant to choose it. Saved first, offer second.
      subject: args.name + ' is saved',
      html: shell(
        para('Hi,') +
        para('Thanks for submitting ' + n + ". It's saved. If you'd like " + offer + ', you can finish checkout here and be live within ' + (agent ? '3 business days' : VERIFIED_AGENCY_TIMELINE) + ':') +
        button(pay, payLabel) +
        para("If you've already paid, thank you, and please ignore this. If you'd rather list for free, there's nothing to do. It moves to the free submissions in a week. Those have no set date, and I'll email you the day it goes live if it qualifies."),
        unsub
      ),
    }
  }

  return {
    subject: args.name + (plural ? ': your free submissions are saved' : ': your free submission is saved'),
    html: shell(
      para('Hi,') +
      para('Thanks for submitting ' + n + '. ' + (plural ? "They're" : "It's") + " saved and you don't need to do anything else.") +
      // 2026-12-21 (Heather): no "weekly batches", it was read as a promise of a
      // week. The offer says what the paid listing adds, not that it is faster.
      para('We review free submissions as we reach them, so there is no set date, and not every submission is listed. ' + (plural ? 'If one qualifies, I\'ll email you the day it goes live.' : 'If yours qualifies, I\'ll email you the day it goes live.')) +
      para(agent
        ? "If you'd rather have the audited listing, the $39 Editorial Review gets you live within 3 business days. We collect the details from your own site, check your pricing, features and MCP status against it, and rate the listing."
        : "If you'd rather have the full profile, Verified Agency (" + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + ') gets you live within ' + VERIFIED_AGENCY_TIMELINE + ' with every service you offer and your own description. We check your listing against your own site and add the Verified Agency badge.') +
      button(pay, agent ? 'Get the review: $39' : 'Get Verified: ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD) +
      // 2026-12-09 (Heather): the closing question is dropped - a basic listing does not use the answer.
      para('<span style="font-size:13px;color:#64748B">Use the same name at checkout so we can match it to your submission.</span>'),
      unsub
    ),
  }
}

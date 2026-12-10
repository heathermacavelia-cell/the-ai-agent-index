// 'COMPLETE YOUR LISTING' - the server half (2026-12-10). The personal link,
// the emails, and who is asked. The form rules are in lib/completeForm.
// SERVER ONLY: this file signs links with CRON_SECRET.
import { createHmac } from 'crypto'
import { anyMissing, type Missing } from '@/lib/completeForm'
import { outreachUnsubscribeUrl, SITE_URL } from '@/lib/linkOutreach'

export const REMINDER_AFTER_DAYS = 14

// The link carries no email address. The signature stops anyone opening the
// form for a listing by guessing its slug.
export function completeSignature(slug: string): string {
  return createHmac('sha256', process.env.CRON_SECRET ?? '').update('complete-listing:' + slug).digest('hex').slice(0, 32)
}
export function completeUrl(slug: string): string {
  return SITE_URL + '/complete/' + encodeURIComponent(slug) + '?t=' + completeSignature(slug)
}

/** Who may use the form: a live free listing we wrote up and have not audited. */
export function isCompletable(a: { is_active?: boolean | null; last_verified_at?: string | null; vendor_supplied?: boolean | null } | null | undefined): boolean {
  return !!a && a.is_active === true && !a.last_verified_at && a.vendor_supplied !== true
}

const MISSING_WORDS: [keyof Missing, string][] = [
  ['integrations', 'integrations'],
  ['security', 'security certifications'],
  ['data_training', 'whether customer data trains models'],
  ['human_in_loop', 'human approval'],
  ['price', 'starting price'],
  ['billing', 'billing period'],
  ['contract', 'contract terms'],
]
/** The blanks worth an email. The optional about paragraph alone is not a reason to write. */
export function missingWords(m: Missing): string[] {
  return MISSING_WORDS.filter(([k]) => m[k]).map(([, w]) => w)
}
export function worthAsking(m: Missing): boolean {
  return anyMissing({ ...m, about: false })
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const P = 'style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1F2937"'
const para = (s: string) => '<p ' + P + '>' + s + '</p>'
const link = (href: string, text?: string) => '<a href="' + href + '" style="color:#2563EB">' + esc(text ?? href) + '</a>'
const joinList = (items: string[]) => (items.length <= 1 ? items[0] ?? '' : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1])

function shell(body: string, unsub: string | null): string {
  return '<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#1F2937">' + body +
    para('Heather MacAvelia<br>Editor, The AI Agent Index') +
    '<p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#64748B">theaiagentindex.com' +
    (process.env.MAILING_ADDRESS ? ' &middot; ' + esc(process.env.MAILING_ADDRESS) : '') +
    (unsub ? ' &middot; <a href="' + unsub + '" style="color:#64748B">Unsubscribe</a>' : '') + '</p></div>'
}

export interface InviteListing { slug: string; name: string; missing: Missing }

export function inviteSubject(main: InviteListing): string {
  return 'A few details missing from the ' + main.name + ' listing'
}

// main = the listing the email is about. others = more listings at the same address.
export function buildInvite(main: InviteListing, others: InviteListing[]): { subject: string; html: string; unsub: string } {
  const n = esc(main.name)
  const unsub = outreachUnsubscribeUrl(main.slug)
  const otherLine = others.length
    ? para('Your other listing' + (others.length > 1 ? 's have' : ' has') + ' a form too: ' +
        others.map((o) => esc(o.name) + ' (' + link(completeUrl(o.slug), 'open the form') + ')').join(', ') + '.')
    : ''
  const body =
    para('Hi ' + n + ' team,') +
    para('I run The AI Agent Index. ' + n + ' is listed here: ' + link(SITE_URL + '/agents/' + main.slug)) +
    para('A few facts on the listing are blank because only you can confirm them: ' + esc(joinList(missingWords(main.missing))) + '.') +
    para('This short form asks only for those. It takes about five minutes and needs no login: ' + link(completeUrl(main.slug), 'complete the ' + main.name + ' listing')) +
    para('Your answers appear on the listing marked as supplied by you. Nothing else on the listing changes, and it stays free.') +
    otherLine
  return { subject: inviteSubject(main), html: shell(body, unsub), unsub }
}

export function buildReminder(main: InviteListing): { subject: string; html: string; unsub: string } {
  const unsub = outreachUnsubscribeUrl(main.slug)
  const body =
    para('Hi ' + esc(main.name) + ' team,') +
    para('A quick reminder: the short form for the ' + esc(main.name) + ' listing is still open. It asks only for the details that are blank (' + esc(joinList(missingWords(main.missing))) + '): ' + link(completeUrl(main.slug), 'complete the ' + main.name + ' listing')) +
    para('This is the only reminder I will send.')
  return { subject: 'Re: ' + inviteSubject(main), html: shell(body, unsub), unsub }
}

export function buildAppliedEmail(name: string, slug: string, appliedWords: string[]): { subject: string; html: string } {
  const body =
    para('Hi ' + esc(name) + ' team,') +
    para('Thank you. The details you sent are now on the listing, marked as supplied by you: ' + link(SITE_URL + '/agents/' + slug)) +
    (appliedWords.length ? para('Added: ' + esc(joinList(appliedWords)) + '.') : '') +
    para('If anything looks wrong, reply to this email and I will fix it.')
  return { subject: 'Your details are on the ' + name + ' listing', html: shell(body, null) }
}

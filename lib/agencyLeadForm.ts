// QUOTE REQUESTS TO AGENCIES (ruled 2026-12-11, Heather; claude/agency-monetization-plan.md).
// Shared by the form (components/AgencyQuoteForm.tsx) and the route
// (app/api/agency-quote/route.ts) so the browser and the server check the same
// things. No server-only imports in this file.
//
//   Verified (paid) agency  -> the request goes to the agency at once.
//   Any other live agency   -> the request is HELD until the agency verifies, for
//                              LEAD_HOLD_DAYS; the buyer is told before sending and
//                              may also send it now to up to 3 Verified agencies.

export const LEAD_BUDGETS = ['Under $5,000', '$5,000-$10,000', '$10,000-$25,000', '$25,000-$50,000', '$50,000+', 'Not sure yet'] as const
export const LEAD_TIMELINES = ['As soon as possible', 'Within a month', '1-3 months', 'Just exploring'] as const
export const LEAD_HOLD_DAYS = 14
export const LEAD_NEED_MIN = 30
export const LEAD_NEED_MAX = 3000
// A person needs a few seconds to fill the form in; a script does not.
export const LEAD_MIN_FILL_MS = 4000

export interface LeadInput {
  agency: string
  name: string
  email: string
  company: string
  need: string
  budget: string
  timeline: string
  share: boolean
  website: string // honeypot: hidden from people, filled in by bots
  started: number // when the form was opened (ms)
  page: string
}

export function cleanLead(raw: any): LeadInput {
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v : '').slice(0, max)
  return {
    agency: s(raw?.agency, 100),
    name: s(raw?.name, 200).trim(),
    email: s(raw?.email, 300).trim().toLowerCase(),
    company: s(raw?.company, 300).trim(),
    need: s(raw?.need, LEAD_NEED_MAX + 500).trim(),
    budget: s(raw?.budget, 60),
    timeline: s(raw?.timeline, 60),
    share: raw?.share === true,
    website: s(raw?.website, 300),
    started: typeof raw?.started === 'number' ? raw.started : 0,
    page: s(raw?.page, 300),
  }
}

/** A message for the person, or null when the form is fine. */
export function validateLead(f: LeadInput): string | null {
  if (!f.name || f.name.length > 120) return 'Please enter your name.'
  if (f.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return 'Please enter a valid email address.'
  if (f.company.length > 160) return 'Please shorten the company name.'
  if (f.need.length < LEAD_NEED_MIN) return 'Please describe what you need in at least ' + LEAD_NEED_MIN + ' characters.'
  if (f.need.length > LEAD_NEED_MAX) return 'Please keep the description under ' + LEAD_NEED_MAX + ' characters.'
  if ((f.need.match(/https?:\/\//gi) ?? []).length > 3) return 'Please include no more than three links.'
  if (!(LEAD_BUDGETS as readonly string[]).includes(f.budget)) return 'Please choose a budget.'
  if (f.timeline && !(LEAD_TIMELINES as readonly string[]).includes(f.timeline)) return 'Please choose a timeline.'
  return null
}

/** Signs of a script. The route answers these as if they worked and stores nothing. */
export function looksAutomated(f: LeadInput, now = Date.now()): boolean {
  return f.website.trim() !== '' || !f.started || now - f.started < LEAD_MIN_FILL_MS || now - f.started > 86400000
}

// GET MATCHED (ruled 2026-12-12, Heather; claude/agency-monetization-plan.md, s155).
// One brief from a buyer goes to up to MATCH_MAX agencies. Shared by the form
// (components/AgencyMatchForm.tsx) and the route (app/api/agency-match/route.ts).
// No server-only imports in this file.
//
// WHO RECEIVES A BRIEF (Heather 12-12 20:17: "verified first and filled in by free as
// best fit until we have more verified rather than disappointing a user with no match"):
//   1. Verified agencies that FIT, always first. A Verified agency must fit in full:
//      it shows the service on its listing ("Not sure" skips this), names the buyer's
//      region in "regions served" (lib/agencyLeadForm servesCountry) and takes the
//      buyer's budget (budgetFits). These are the quote form's own rules.
//   2. The places left are FILLED with free listings, closest fit first (fitScore):
//      doing the service at all counts most, then a budget that fits, then the region
//      (named, or "Global / Remote"), then how central the service is to the agency,
//      then being based in the buyer's country. Equal fits go to the agency that has received the fewest
//      requests from us, then the longest-listed, so requests go round the list.
//      A free listing must at least work in the buyer's part of the world (a named
//      region or Global / Remote) to be sent anything.
//   FILL_WITH_FREE is the switch: set it to false once there are enough Verified
//   agencies and a brief goes to Verified agencies only.
// A free listing's FIRST request from us is "on us" (kind first_free, which also uses up
// its free request on the quote form). Later ones (kind fill) say plainly that it was
// passed on because too few Verified agencies fit.
// Never matched: an agency that opted out of our emails, or one we hold no address for.
// 2026-12-13 (site audit): an agency that named NO regions at all (25 live listings) could
// never be matched. It is now taken to serve buyers in the country it is based in, and only
// there (lib/agencyRegions servesBuyerCountry). An agency that named regions is unchanged.
import type { Agency } from '@/types/agency'
import { isPaidAgency, primaryService, publicServices } from '@/lib/agencyTier'
import { SERVICE_PAGES } from '@/lib/agencyPages'
import { budgetFits, cleanLead, validateLead, type LeadInput } from '@/lib/agencyLeadForm'
import { hqCountryCode, servesBuyerCountry, worksAnywhere } from '@/lib/agencyRegions'
export { worksAnywhere }

export const MATCH_MAX = 3
export const MATCH_PATH = '/ai-automation-agencies/get-matched'

/** The ten services on the agency form, as the buyer picks them. '' = not sure. */
export const MATCH_SERVICES: { key: string; label: string }[] = SERVICE_PAGES.map(s => ({ key: s.key, label: s.label }))
export function matchServiceLabel(key: string | null | undefined): string | null {
  return MATCH_SERVICES.find(s => s.key === key)?.label ?? null
}

export interface MatchInput extends LeadInput { service: string }

export function cleanMatch(raw: any): MatchInput {
  const service = typeof raw?.service === 'string' ? raw.service.slice(0, 60) : ''
  return { ...cleanLead({ ...raw, agency: '', share: false }), service }
}

/** A message for the person, or null when the form is fine. */
export function validateMatch(f: MatchInput): string | null {
  if (f.service && !matchServiceLabel(f.service)) return 'Please choose a service.'
  return validateLead(f)
}

// The columns matching reads. None is private.
export const MATCH_COLUMNS = 'id, name, slug, website_url, listing_tier, verified_until, primary_service, service_tags, regions_served, minimum_project_budget, headquarters, went_live_at, queue_emails_opt_out'
export type MatchAgency = Pick<Agency, 'id' | 'name' | 'slug' | 'website_url' | 'listing_tier' | 'service_tags' | 'regions_served' | 'minimum_project_budget' | 'headquarters'> & {
  verified_until: string | null
  primary_service: string | null
  went_live_at: string | null
  queue_emails_opt_out: boolean | null
}

export interface MatchBrief { service: string; country: string; budget: string }
export type MatchKind = 'verified' | 'first_free' | 'fill'
export interface MatchPick<T extends MatchAgency = MatchAgency> { agency: T; kind: MatchKind; score: number }

export const FILL_WITH_FREE = true

/** The full fit a Verified agency needs. */
export function fitsBrief(a: MatchAgency, b: MatchBrief): boolean {
  if (b.service && !publicServices(a).includes(b.service)) return false
  return servesBuyerCountry(a.regions_served, a.headquarters, b.country) && budgetFits(a.minimum_project_budget, b.budget)
}

/**
 * How close a listing is to a brief. In order of weight:
 *   1. it does the service at all (shown on the listing, or only named on its form);
 *   2. the buyer's budget reaches its minimum project size. A buyer who is "Not sure yet"
 *      is taken to reach minimums under $25,000 only (preview test 12-12: a not-sure
 *      buyer was sent to a $100,000-minimum agency);
 *   3. where it works: the buyer's region named, then Global / Remote;
 *   4. how central the service is: its main service, shown on the listing, form only;
 *   5. it is based in the buyer's country.
 * (Preview test 12-12: with the service level weighted above the budget, a $5,000-$10,000
 * buyer went to a $25,000-minimum agency ahead of agencies whose budget fitted.)
 */
export function fitScore(a: MatchAgency, b: MatchBrief): number {
  const level = !b.service ? 0 : publicServices(a).includes(b.service) ? (primaryService(a) === b.service ? 4 : 3) : (a.service_tags ?? []).includes(b.service) ? 2 : 0
  const region = servesBuyerCountry(a.regions_served, a.headquarters, b.country) ? 3 : worksAnywhere(a.regions_served) ? 2 : 0
  const budget = budgetFits(a.minimum_project_budget, b.budget === 'Not sure yet' ? '$10,000-$25,000' : b.budget) ? 1 : 0
  // hqCountryCode knows every country; hqCountry only the five with a directory page, so "based in
  // the buyer's country" never counted outside them (found on the preview test 2026-12-13).
  const local = hqCountryCode(a.headquarters) === b.country ? 1 : 0
  return (level > 0 ? 10000 : 0) + budget * 1000 + region * 100 + level * 10 + local
}

/**
 * The agencies a brief goes to, in order. `reachable` = ids we hold an address for;
 * `received` = how many requests each agency has already had from us (quote form and
 * Get matched together).
 */
export function matchAgencies<T extends MatchAgency>(all: T[], b: MatchBrief, reachable: Set<string>, received: Map<string, number>, max = MATCH_MAX): MatchPick<T>[] {
  const open = all.filter(a => !a.queue_emails_opt_out && reachable.has(a.id))
  const byName = (x: T, y: T) => x.name.localeCompare(y.name)
  const had = (a: T) => received.get(a.id) ?? 0
  // A listing with no live date sorts after every dated one.
  const live = (a: T) => { const t = a.went_live_at ? Date.parse(a.went_live_at) : NaN; return isNaN(t) ? Number.MAX_SAFE_INTEGER : t }
  const byLive = (x: T, y: T) => (live(x) < live(y) ? -1 : live(x) > live(y) ? 1 : 0)

  const verified = open
    .filter(a => isPaidAgency(a) && fitsBrief(a, b))
    .map(agency => ({ agency, kind: 'verified' as MatchKind, score: fitScore(agency, b) }))
    .sort((x, y) => y.score - x.score || byName(x.agency, y.agency))

  const free = !FILL_WITH_FREE ? [] : open
    .filter(a => !isPaidAgency(a) && (servesBuyerCountry(a.regions_served, a.headquarters, b.country) || worksAnywhere(a.regions_served)))
    .map(agency => ({ agency, kind: (had(agency) === 0 ? 'first_free' : 'fill') as MatchKind, score: fitScore(agency, b) }))
    .sort((x, y) => y.score - x.score || had(x.agency) - had(y.agency) || byLive(x.agency, y.agency) || byName(x.agency, y.agency))

  return [...verified, ...free].slice(0, max)
}

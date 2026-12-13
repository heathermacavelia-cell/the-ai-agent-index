// AGENCY TIERS. Paid review ruled 2026-09-21b; rebuilt 2026-12-09 (Heather,
// claude/agency-monetization-plan.md). Every tier is set by SQL, never by a
// form: choosing a tier is not paying for it, and paying is not the check
// being done, so nothing here reads submitted_tier.
//
//   basic    - free listing, the column default from 2026-12-09: a thin page
//              built from the form (main service only, no write-up) that
//              shows "Similar verified agencies".
//   free     - free listings live before 2026-12-09, grandfathered: full page.
//   legacy   - live before the paid tier (2026-09-21): full page and the
//              Independently Reviewed badge, grandfathered.
//   reviewed - the retired $39 review. Treated as paid; moved to 'verified'.
//   verified - Verified Agency, $99 a year. Active while verified_until is in
//              the future. A lapsed row shows as basic until SQL changes it.
import type { Agency } from '@/types/agency'

type TierFields = Pick<Agency, 'listing_tier'> & { verified_until?: string | null }

export function isVerified(a: TierFields): boolean {
  if (a.listing_tier !== 'verified' || !a.verified_until) return false
  const t = Date.parse(a.verified_until)
  return !isNaN(t) && t > Date.now()
}

// The paid features: logo, dated badge, a place in "Similar verified agencies".
export function isPaidAgency(a: TierFields): boolean {
  return isVerified(a) || a.listing_tier === 'reviewed'
}

export function hasAgencyBadge(a: TierFields): boolean {
  return isPaidAgency(a) || a.listing_tier === 'legacy'
}

export function badgeName(a: TierFields): string {
  return isVerified(a) ? 'Verified Agency' : 'Independently Reviewed'
}

// The thin free page: main service only and no description.
export function isThinListing(a: TierFields): boolean {
  return a.listing_tier === 'basic' || (a.listing_tier === 'verified' && !isVerified(a))
}

// Every page that does not pay shows paying agencies (ruled 2026-12-09).
export function showsSimilarAgencies(a: TierFields): boolean {
  return !isPaidAgency(a)
}

// The hub order: paid, then grandfathered badge, then grandfathered free, then basic.
export function tierRank(a: TierFields): number {
  if (isPaidAgency(a)) return 3
  if (a.listing_tier === 'legacy') return 2
  if (a.listing_tier === 'free') return 1
  return 0
}

export function primaryService(a: Pick<Agency, 'service_tags'> & { primary_service?: string | null }): string | null {
  return a.primary_service || a.service_tags[0] || null
}

// What every feed (llms.txt, llms-full.txt, /api/agencies, MCP) publishes, so a
// machine reader gets what the page shows: a basic listing has its main service
// only and no description (ruled 2026-12-09).
// Each feed's select names the three columns in full (listing_tier, verified_until,
// primary_service): a select string built by concatenation loses its row types.
type FeedRow = { listing_tier?: string | null; verified_until?: string | null; primary_service?: string | null; service_tags?: string[] | null; long_description?: string | null }
function feedTier(a: FeedRow): TierFields {
  return { listing_tier: (a.listing_tier ?? 'basic') as Agency['listing_tier'], verified_until: a.verified_until ?? null }
}
// True while the paid Verified Agency listing is current. The one test every feed uses
// (/api/agencies, MCP, llms.txt, llms-full.txt), so they agree with the page badge (2026-12-13).
export function isVerifiedListing(a: FeedRow): boolean {
  return isVerified(feedTier(a))
}
export function publicServices(a: FeedRow): string[] {
  const tags = a.service_tags ?? []
  if (!isThinListing(feedTier(a))) return tags
  const main = a.primary_service || tags[0]
  return main ? [main] : []
}
export function publicLongDescription(a: FeedRow): string | null {
  return isThinListing(feedTier(a)) ? null : (a.long_description ?? null)
}

// Whether this agency's outbound links are a plain link or rel="ugc" (not yet checked).
// Ruled by Heather 2026-09-25: payment must never be the only route to a plain
// link, so a free agency she has reviewed editorially (editorial_reviewed_at) counts too.
export function hasReviewedLink(a: TierFields & Pick<Agency, 'editorial_reviewed_at'>): boolean {
  return hasAgencyBadge(a) || !!a.editorial_reviewed_at
}

// A logo we host ourselves. The submit form accepts any URL, and many rows
// carry an external one, so an external logo_url must never render.
function isSelfHostedLogo(url: string): boolean {
  return url.startsWith('/logos/') || url.startsWith('https://theaiagentindex.com/logos/')
}

// Paid agencies get a real logo on the card and the listing page (ruling 13).
// Everyone else keeps the automatic favicon.
export function paidAgencyLogo(a: TierFields & Pick<Agency, 'logo_url'>): string | null {
  if (!isPaidAgency(a) || !a.logo_url) return null
  return isSelfHostedLogo(a.logo_url) ? a.logo_url : null
}

// "Verified Dec 2026" / "Reviewed Sep 2026". Only a paid check carries a date:
// the grandfathered rows' last_verified_at values were never a stated promise.
// Formatted by hand in UTC so the server and the browser print the same string.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function reviewedLabel(a: TierFields & Pick<Agency, 'last_verified_at'>): string | null {
  if (!isPaidAgency(a) || !a.last_verified_at) return null
  const d = new Date(a.last_verified_at)
  if (isNaN(d.getTime())) return null
  return (isVerified(a) ? 'Verified ' : 'Reviewed ') + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear()
}

// The columns the "Similar verified agencies" block reads. None is private.
export const SIMILAR_AGENCY_COLUMNS = 'id, name, slug, website_url, favicon_domain, logo_url, listing_tier, verified_until, last_verified_at, headquarters, short_description, primary_service, service_tags'
export type SimilarAgency = Pick<Agency, 'id' | 'name' | 'slug' | 'website_url' | 'favicon_domain' | 'logo_url' | 'listing_tier' | 'last_verified_at' | 'headquarters' | 'short_description' | 'service_tags'> & { verified_until?: string | null; primary_service?: string | null }

// Up to three paying agencies, closest first: same main service, then shared
// services, then name, so the same page always shows the same three.
export function pickSimilarAgencies(page: Pick<Agency, 'id' | 'service_tags'> & { primary_service?: string | null }, candidates: SimilarAgency[], max = 3): SimilarAgency[] {
  const mine = primaryService(page)
  const tags = new Set(page.service_tags)
  return candidates
    .filter(c => c.id !== page.id && isPaidAgency(c))
    .map(c => ({ c, score: (mine && primaryService(c) === mine ? 100 : 0) + c.service_tags.filter(t => tags.has(t)).length }))
    .sort((x, y) => y.score - x.score || x.c.name.localeCompare(y.c.name))
    .slice(0, max)
    .map(x => x.c)
}

// "{agency} alternatives" (plan doc 4b item c, built 2026-12-13): a page may call its Similar verified
// agencies "alternatives" only when at least one of them offers a service this agency shows. Read by the
// page title and the block heading, so the two can never disagree.
export function hasRealAlternatives(page: FeedRow, shown: Pick<Agency, 'service_tags'>[]): boolean {
  const mine = new Set(publicServices(page))
  return shown.some(s => s.service_tags.some(t => mine.has(t)))
}

// Strip the private columns before a row reaches a client component. Found
// 2026-09-21c: select('*') rows were serialised into the public HTML with the
// vendor's contact email and our internal notes in them.
export function toPublicAgency<T extends Partial<Agency>>(row: T): T {
  return { ...row, contact_email: null, submission_notes: null, submitted_tier: null }
}

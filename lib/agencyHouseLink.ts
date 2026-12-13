// THE HOUSE LINK FROM THE AGENT SIDE TO THE AGENCY SIDE (ruled 2026-12-09 13:15 and
// 13:22, Heather; built 2026-12-12; claude/agency-monetization-plan.md 4c).
// "Prefer to have it built for you?" - our own, unpaid box that sends a reader of an
// agent listing, comparison, alternatives or category page to the agency directory.
// It shows where no agency has bought the Agency Spotlight for the category
// (components/AgencySpotlight.tsx draws both; a paid Spotlight always wins).
//
// WHERE IT MUST NEVER SHOW. Heather: "That will change and grow so lets make that a
// rule now" - so this is a rule on the data, never a list of names:
//   1. On a page about an UPGRADED LISTING: an agent that is an affiliate, has an
//      Upgraded (Featured) Listing, or is on the paid vendor-managed plan. That is its
//      own listing page, any comparison it is in, and its alternatives page.
//   2. Anywhere in a category that has a PAYING SPONSOR: its category page and every
//      listing, comparison and alternatives page in it, because the sponsor's placement
//      is shown across those pages. A sponsor pays when its agent is not an affiliate
//      (the test components/AgentListingBanner.tsx uses). An affiliate sponsor does not
//      switch the link off (ruled 12-09 13:22: "a category page with a paying sponsor").
//      A listing-banner row is the agent's own banner on its own page; rule 1 covers it.
//   3. When any of the reads fails: no link (fail closed).
// Not covered by the house link at all: categories where the Agency Spotlight is not
// sold (lib/vendorPlans AGENCY_SPOTLIGHT_EXCLUDED), since the box is the same slot.
import { AGENCY_HUB_PATH, agencyPagePath, servicePageBySlug } from '@/lib/agencyPages'
import { MATCH_PATH } from '@/lib/agencyMatch'

export interface UpgradeFields {
  is_featured?: boolean | null
  is_affiliate?: boolean | null
  vendor_managed?: boolean | null
}

/** Rule 1: an agent whose pages never carry the house link. */
export function isUpgradedListing(a: UpgradeFields): boolean {
  return a.is_featured === true || a.is_affiliate === true || a.vendor_managed === true
}

// Sponsor rows that only ever draw on the sponsor's own listing page.
export const OWN_PAGE_SPONSOR_TIERS = ['listing-banner']

export interface SponsorRow { tier: string | null; agent_slug: string | null }

/**
 * May the house link show on this page?
 * pageAgentSlugs: the agents the page is about (none on a category page).
 * sponsors: every sponsors row active today in the page's category.
 * agents: the rows for those slugs and for the sponsors' agents, by slug. A slug with
 * no row counts against the link.
 */
export function houseLinkAllowed(pageAgentSlugs: string[], sponsors: SponsorRow[], agents: Map<string, UpgradeFields>): boolean {
  for (const slug of pageAgentSlugs) {
    const a = agents.get(slug)
    if (!a || isUpgradedListing(a)) return false
  }
  for (const s of sponsors) {
    if (s.tier && OWN_PAGE_SPONSOR_TIERS.includes(s.tier)) continue
    const a = s.agent_slug ? agents.get(s.agent_slug) : undefined
    if (!a || a.is_affiliate !== true) return false
  }
  return true
}

// Where the box sends the reader. Two agent categories are the same thing as an agency
// service, so their box opens that service's page and fills the service in on the form.
const CATEGORY_SERVICE: Record<string, string> = {
  'ai-workflow-agents': 'workflow-automation',
  'ai-voice-agents': 'voice-agents',
}
export function houseLinkTargets(categorySlug: string): { browse: string; match: string } {
  const service = servicePageBySlug(CATEGORY_SERVICE[categorySlug] ?? '')
  return service
    ? { browse: agencyPagePath(service, null), match: MATCH_PATH + '?service=' + service.slug }
    : { browse: AGENCY_HUB_PATH, match: MATCH_PATH }
}

// AGENCY SEARCH + HUB ORDER - THE ONE RULE FILE (2026-12-13, search fix ruled 2026-12-11 14:24).
// Read by the hub list (components/AgencyListClient.tsx) and the site search page (app/search/page.tsx),
// so "See all N agencies" on /search always opens the hub showing the same N.
// The single-phrase rule and the order are the hub's own, moved here unchanged from AgencyListClient.
// New: when the whole phrase matches nothing, every remaining word must match on its own
// (so "voice agents toronto" finds a Toronto voice agency). Words such as "agency" or "best" are skipped.
import type { Agency } from '@/types/agency'
import { tierRank, isThinListing, primaryService } from '@/lib/agencyTier'
import { toolLabel, normalizeTools } from '@/lib/agencyTools'

export const SERVICE_LABELS: Record<string, string> = {
  'ai-agent-building': 'AI Agent Building',
  'workflow-automation': 'Workflow Automation',
  'ai-strategy': 'AI Strategy',
  'chatbot-development': 'Chatbot Development',
  'data-pipeline': 'Data Pipeline',
  'ai-training': 'AI Training',
  'prompt-engineering': 'Prompt Engineering',
  'custom-integrations': 'Custom Integrations',
  'voice-agents': 'Voice Agents',
  'voice-ai': 'Voice AI',
  'rag-development': 'RAG Development',
  'process-automation': 'Process Automation',
  'data-analytics': 'Data Analytics',
  'cloud-optimization': 'Cloud Optimization',
  'rpa': 'RPA',
}

// The rows the search runs on: tools normalised, and a basic listing searched on its main service only
// (what its card shows). Both the hub and /search shape rows with this one function.
export type SearchableAgency = Agency
export function toSearchRow(a: Agency): Agency {
  return { ...a, tool_specializations: normalizeTools(a.tool_specializations), service_tags: isThinListing(a) ? [primaryService(a)].filter((t): t is string => !!t) : a.service_tags }
}

const LOCATION_EXPAND: Record<string, string[]> = {
  'toronto': ['ontario', 'canada', 'north america', 'global'],
  'vancouver': ['british columbia', 'bc', 'canada', 'north america', 'global'],
  'montreal': ['quebec', 'canada', 'north america', 'global'],
  'calgary': ['alberta', 'canada', 'north america', 'global'],
  'ottawa': ['ontario', 'canada', 'north america', 'global'],
  'kitchener': ['ontario', 'canada', 'north america', 'global'],
  'waterloo': ['ontario', 'canada', 'north america', 'global'],
  'new york': ['north america', 'united states', 'global'],
  'los angeles': ['north america', 'united states', 'global'],
  'chicago': ['north america', 'united states', 'global'],
  'san francisco': ['north america', 'united states', 'global'],
  'miami': ['north america', 'united states', 'global'],
  'austin': ['north america', 'united states', 'global'],
  'london': ['europe', 'uk', 'global'],
  'dubai': ['middle east', 'global'],
  'sydney': ['asia pacific', 'australia', 'global'],
  'melbourne': ['asia pacific', 'australia', 'global'],
}
const GLOBAL_TERMS = ['global', 'global / remote', 'remote']

// One phrase against one agency - the hub's rule as it was before 2026-12-13.
function matchesPhrase(a: SearchableAgency, q: string): boolean {
  const expanded = LOCATION_EXPAND[q] ?? []
  const regionMatch = a.regions_served.some(r => r.toLowerCase().includes(q))
  const hqMatch = !!a.headquarters?.toLowerCase().includes(q)
  if (expanded.length > 0) {
    const expandedMatch = expanded.some(term => a.regions_served.some(r => r.toLowerCase().includes(term)))
    const expandedHqMatch = expanded.some(term => !!a.headquarters?.toLowerCase().includes(term))
    const isGlobal = a.regions_served.some(r => GLOBAL_TERMS.includes(r.toLowerCase()))
    return regionMatch || expandedMatch || expandedHqMatch || hqMatch || isGlobal
  }
  const nameMatch = a.name.toLowerCase().includes(q)
  const descMatch = a.short_description.toLowerCase().includes(q)
  const toolMatch = a.tool_specializations.some(t => t.includes(q) || toolLabel(t).toLowerCase().includes(q))
  const serviceMatch = a.service_tags.some(t => (SERVICE_LABELS[t] ?? t).toLowerCase().includes(q))
  return nameMatch || descMatch || hqMatch || toolMatch || serviceMatch || regionMatch
}

const SKIP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'near', 'me',
  'best', 'top', 'find', 'hire', 'ai', 'agency', 'agencies', 'company', 'companies', 'firm', 'firms',
  'service', 'services', 'partner', 'partners', 'consultant', 'consultants', 'developer', 'developers',
  // On nearly every agency listing, so they cannot tell one agency from another:
  'agent', 'agents', 'automation', 'build', 'building', 'builder', 'builders', 'development', 'custom', 'business', 'businesses',
])

function searchWords(q: string): string[] {
  // Two-word places stay one word ("new york" must not become "new" + "york").
  let rest = q
  const places: string[] = []
  for (const place of Object.keys(LOCATION_EXPAND)) {
    if (place.includes(' ') && rest.includes(place)) { places.push(place); rest = rest.split(place).join(' ') }
  }
  const words = rest.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length >= 2 && !SKIP_WORDS.has(w))
  return [...places, ...words].slice(0, 6)
}

// Does this agency match the search box text? Empty text matches every agency.
export function agencyMatchesSearch(a: SearchableAgency, raw: string): boolean {
  const q = raw.trim().toLowerCase()
  if (!q) return true
  return matchesPhrase(a, q)
}

// The agencies a search finds. Whole phrase first (the hub rule); only when that finds nothing,
// every remaining word must match.
export function searchAgencies<T extends SearchableAgency>(list: T[], raw: string): T[] {
  const q = raw.trim().toLowerCase()
  if (!q) return list
  const whole = list.filter(a => matchesPhrase(a, q))
  if (whole.length > 0) return whole
  const words = searchWords(q)
  if (words.length === 0) return []
  return list.filter(a => words.every(w => matchesPhrase(a, w)))
}

// CITY SEARCHES: LOCAL AGENCIES FIRST (Heather 2026-12-13). A city search also finds agencies that work
// globally, so without this a search for "london" opened with agencies based elsewhere.
// 3 = based in that city; 2 = based in, or naming, its province / country; 1 = names its continent;
// 0 = found only because it works globally. Inside each group the hub order below still applies
// (paid first). A search with no city in it ranks every agency 0, so the order is the hub order.
const BROAD_REGIONS = new Set(['north america', 'europe', 'asia pacific', 'middle east', 'global'])
export function localRank(a: SearchableAgency, raw: string): number {
  const q = raw.trim().toLowerCase()
  if (!q) return 0
  const hq = a.headquarters?.toLowerCase() ?? ''
  const regions = a.regions_served.map(r => r.toLowerCase())
  let best = 0
  for (const place of Object.keys(LOCATION_EXPAND)) {
    if (!new RegExp('(^|[^a-z])' + place + '($|[^a-z])').test(q)) continue
    const near = LOCATION_EXPAND[place].filter(t => !BROAD_REGIONS.has(t))
    // Headquarters are written "Miami, Florida, USA": count that as the United States.
    if (near.includes('united states')) near.push('usa', 'us')
    const far = LOCATION_EXPAND[place].filter(t => BROAD_REGIONS.has(t) && t !== 'global')
    let rank = 0
    if (hq.includes(place)) rank = 3
    else if (regions.some(r => r.includes(place)) || near.some(t => new RegExp('(^|[^a-z])' + t + '($|[^a-z])').test(hq) || regions.some(r => r.includes(t)))) rank = 2
    else if (far.some(t => hq.includes(t) || regions.some(r => r.includes(t)))) rank = 1
    if (rank > best) best = rank
  }
  return best
}
// The order for a list filtered by a search: local first on a city search, then the hub order.
export function compareForSearch(raw: string): (a: Agency, b: Agency) => number {
  return (a, b) => localRank(b, raw) - localRank(a, raw) || compareAgencies(a, b)
}

// THE HUB ORDER, ruled 2026-09-21b, tiers split 2026-10-08, rebuilt 2026-12-09:
// Featured > Verified Agency (paid) > grandfathered badge ('legacy') > grandfathered free > basic,
// then inside each tier: site rating (then review count) > Clutch rating > Claimed > alphabetical.
// A comparator rather than a weighted score, so no later bucket can ever outweigh an earlier one.
function hasSiteRating(a: Agency): boolean {
  return a.rating_avg > 0 && a.rating_count > 0
}
export function compareAgencies(a: Agency, b: Agency): number {
  const featured = Number(!!b.is_featured) - Number(!!a.is_featured)
  if (featured !== 0) return featured
  const tier = tierRank(b) - tierRank(a)
  if (tier !== 0) return tier
  const siteA = hasSiteRating(a) ? a.rating_avg : 0
  const siteB = hasSiteRating(b) ? b.rating_avg : 0
  if (siteB !== siteA) return siteB - siteA
  const countA = hasSiteRating(a) ? a.rating_count : 0
  const countB = hasSiteRating(b) ? b.rating_count : 0
  if (countB !== countA) return countB - countA
  const clutchA = a.clutch_rating && a.clutch_rating > 0 ? a.clutch_rating : 0
  const clutchB = b.clutch_rating && b.clutch_rating > 0 ? b.clutch_rating : 0
  if (clutchB !== clutchA) return clutchB - clutchA
  const claimed = Number(!!b.vendor_claimed) - Number(!!a.vendor_claimed)
  if (claimed !== 0) return claimed
  return a.name.localeCompare(b.name)
}

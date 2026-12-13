// AGENCY SERVICE AND COUNTRY PAGES (Heather 2026-12-12, claude/agency-monetization-plan.md, s154).
// Clutch-style pages under /ai-automation-agencies: one per service (/ai-automation-agencies/{service}),
// one per country (/ai-automation-agencies/{country}) and one per service in a country
// (/ai-automation-agencies/{service}/{country}).
//
// RULES (ruled 2026-12-12 on Claude's recommendation):
//  - A page is indexed only when it lists MIN_AGENCIES_PER_PAGE or more agencies. Below that
//    it still renders but carries noindex and is left out of the sitemap, the llms feeds and
//    the search suggestions. With no agency it is a 404.
//  - (Heather 2026-12-13) The directory's front page links EVERY service and EVERY country
//    that has at least one agency, the most populated first, one row showing and the rest
//    behind "Show all" (components/AgencyBrowseRow.tsx). So every country has a page, not
//    only the large ones; the small ones stay out of search under the rule above.
//  - A service page counts the services a listing SHOWS: a basic listing shows its main
//    service only (lib/agencyTier publicServices), so it appears on that one service page.
//  - A country page goes by where the agency is based (its headquarters), not by the
//    regions it says it serves.
// Nothing here is written to the database: the pages follow the live rows.
import type { Agency } from '@/types/agency'
import { publicServices } from '@/lib/agencyTier'
import { LEAD_COUNTRIES } from '@/lib/agencyLeadForm'

export const MIN_AGENCIES_PER_PAGE = 10
export const AGENCY_HUB_PATH = '/ai-automation-agencies'

export interface ServicePage {
  key: string      // the stored service_tags value
  slug: string     // the address
  label: string    // breadcrumb and link text
  plural: string   // the H1
  blurb: string    // the first sentence of the intro
}

// The ten services on the agency submit form, in the form's order.
export const SERVICE_PAGES: ServicePage[] = [
  { key: 'ai-agent-building', slug: 'ai-agent-development', label: 'AI agent development', plural: 'AI Agent Development Agencies',
    blurb: 'These firms design and build AI agents for clients: software that takes a goal, works through the steps and uses your tools to finish the job.' },
  { key: 'workflow-automation', slug: 'workflow-automation', label: 'Workflow automation', plural: 'Workflow Automation Agencies',
    blurb: 'These firms connect the tools a business already uses and automate the hand-offs between them, adding an AI step where a decision or a piece of writing is needed.' },
  { key: 'ai-strategy', slug: 'ai-consulting', label: 'AI strategy and consulting', plural: 'AI Consulting and Strategy Agencies',
    blurb: 'These firms help a business decide where AI is worth using, which processes to start with and what to build or buy, before any build begins.' },
  { key: 'chatbot-development', slug: 'chatbot-development', label: 'Chatbot development', plural: 'AI Chatbot Development Agencies',
    blurb: 'These firms build AI chatbots for websites, apps and messaging channels, working from a business\'s own content and connected to its systems.' },
  { key: 'custom-integrations', slug: 'custom-integrations', label: 'Custom integrations', plural: 'Custom AI Integration Agencies',
    blurb: 'These firms connect AI systems to the software a business runs on, such as its CRM, help desk, database and internal tools, including where no ready-made connector exists.' },
  { key: 'voice-agents', slug: 'voice-agents', label: 'Voice agents', plural: 'AI Voice Agent Agencies',
    blurb: 'These firms build AI voice agents that answer and make phone calls, for work such as booking appointments, qualifying leads and handling routine questions.' },
  { key: 'rag-development', slug: 'rag-development', label: 'RAG development', plural: 'RAG Development Agencies',
    blurb: 'These firms build retrieval-augmented generation (RAG) systems: AI that answers from a business\'s own documents and data rather than from a model\'s general knowledge.' },
  { key: 'data-pipeline', slug: 'data-pipelines', label: 'Data pipelines and analytics', plural: 'Data Pipeline and Analytics Agencies',
    blurb: 'These firms build the data pipelines and analytics behind AI systems, collecting, cleaning and moving data so models and reports work from current information.' },
  { key: 'prompt-engineering', slug: 'prompt-engineering', label: 'Prompt engineering', plural: 'Prompt Engineering Agencies',
    blurb: 'These firms write and test the prompts and instructions that steer AI models, so the output is consistent and fits the business.' },
  { key: 'ai-training', slug: 'ai-training', label: 'AI training and workshops', plural: 'AI Training and Workshop Agencies',
    blurb: 'These firms teach teams to use AI tools through workshops, courses and hands-on sessions.' },
]

export interface CountryPage {
  code: string     // ISO 3166-1 alpha-2, as on the quote form
  slug: string
  label: string    // link text
  inName: string   // "in the USA"
}

// The five countries that had a page first keep their short addresses and come first.
const FIRST_COUNTRIES: CountryPage[] = [
  { code: 'US', slug: 'usa', label: 'United States', inName: 'the USA' },
  { code: 'GB', slug: 'uk', label: 'United Kingdom', inName: 'the UK' },
  { code: 'IN', slug: 'india', label: 'India', inName: 'India' },
  { code: 'AU', slug: 'australia', label: 'Australia', inName: 'Australia' },
  { code: 'CA', slug: 'canada', label: 'Canada', inName: 'Canada' },
]
// Countries that read "in the ...".
const THE_COUNTRIES = new Set('AE NL PH BS DO CF KM GM MV MH SB SC KY FK FO CK VG VI TC IM VA MP'.split(' '))
const plain = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const countrySlug = (name: string) => plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// Every country of the quote form's list (lib/agencyLeadForm) has a page address; a page
// exists only while at least one agency is based there.
export const COUNTRY_PAGES: CountryPage[] = [
  ...FIRST_COUNTRIES,
  ...LEAD_COUNTRIES
    .filter(c => !FIRST_COUNTRIES.some(f => f.code === c.code))
    .map(c => ({ code: c.code, slug: countrySlug(c.name), label: c.name, inName: (THE_COUNTRIES.has(c.code) ? 'the ' : '') + c.name })),
]

// --- Where an agency is based -------------------------------------------------
// headquarters is free text from the form ("Austin, TX, USA", "Noida",
// "Lahore, Pakistan (remote, worldwide)"). Read the LAST comma part of the first
// location, without brackets or a postcode. Anything not recognised returns null
// and simply lands on no country page.
const COUNTRY_NAMES: Record<string, string> = {
  // every country by the name the quote form uses, accents removed
  ...Object.fromEntries(LEAD_COUNTRIES.map(c => [plain(c.name), c.code])),
  // other ways agencies write them
  'usa': 'US', 'us': 'US', 'u.s.': 'US', 'u.s.a.': 'US', 'united states of america': 'US',
  'uk': 'GB', 'u.k.': 'GB', 'england': 'GB', 'scotland': 'GB', 'wales': 'GB', 'northern ireland': 'GB', 'great britain': 'GB',
  'uae': 'AE', 'u.a.e.': 'AE', 'espana': 'ES', 'turkiye': 'TR', 'czech republic': 'CZ', 'the netherlands': 'NL', 'holland': 'NL',
  'deutschland': 'DE', 'brasil': 'BR', 'korea': 'KR', 'republic of korea': 'KR', 'russian federation': 'RU', 'viet nam': 'VN',
  'ivory coast': 'CI', 'macau': 'MO', 'slovak republic': 'SK',
}
// A location given only as a city.
const CITY_ONLY: Record<string, string> = { 'noida': 'IN', 'london': 'GB', 'dubai': 'AE' }
const US_STATES = new Set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' '))
// "Atlanta, Georgia" is the US state: a state written out after a city counts as the USA.
const US_STATE_NAMES = new Set('alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming'.split('|'))
const CA_PROVINCES = new Set('AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' '))
const CA_PROVINCE_NAMES = new Set('alberta|british columbia|manitoba|new brunswick|newfoundland and labrador|nova scotia|ontario|prince edward island|quebec|saskatchewan'.split('|'))
// The country Georgia, when the city says so.
const GEORGIA_CITIES = /\b(tbilisi|batumi|kutaisi)\b/i

export function hqCountry(headquarters: string | null | undefined): string | null {
  if (!headquarters) return null
  const first = headquarters.split(';')[0].replace(/\([^)]*\)/g, ' ')
  const parts = first.split(',').map(p => p.trim()).filter(Boolean)
  if (parts.length === 0) return null
  const last = parts[parts.length - 1].replace(/\s+\d[\d-]*$/, '').trim()
  const key = plain(last)
  if (parts.length > 1 && US_STATES.has(last)) return 'US'
  if (parts.length > 1 && CA_PROVINCES.has(last)) return 'CA'
  if (parts.length > 1 && CA_PROVINCE_NAMES.has(key)) return 'CA'
  if (parts.length > 1 && key === 'georgia' && GEORGIA_CITIES.test(first)) return 'GE'
  if (parts.length > 1 && US_STATE_NAMES.has(key)) return 'US'
  const named = COUNTRY_NAMES[key]
  if (named) return named
  if (parts.length === 1) return CITY_ONLY[key] ?? null
  return null
}

// --- Which agencies a page lists ----------------------------------------------
type PageRow = Pick<Agency, 'headquarters' | 'service_tags' | 'listing_tier'> & { primary_service?: string | null; verified_until?: string | null }

export function onPage(a: PageRow, service?: ServicePage | null, country?: CountryPage | null): boolean {
  if (service && !publicServices(a).includes(service.key)) return false
  if (country && hqCountry(a.headquarters) !== country.code) return false
  return true
}

export function servicePageBySlug(slug: string): ServicePage | undefined {
  return SERVICE_PAGES.find(s => s.slug === slug)
}
export function countryPageBySlug(slug: string): CountryPage | undefined {
  return COUNTRY_PAGES.find(c => c.slug === slug)
}

export function agencyPagePath(service?: ServicePage | null, country?: CountryPage | null): string {
  if (service && country) return `${AGENCY_HUB_PATH}/${service.slug}/${country.slug}`
  if (service) return `${AGENCY_HUB_PATH}/${service.slug}`
  if (country) return `${AGENCY_HUB_PATH}/${country.slug}`
  return AGENCY_HUB_PATH
}

export function agencyPageH1(service?: ServicePage | null, country?: CountryPage | null): string {
  const base = service ? service.plural : 'AI Automation Agencies'
  return country ? `${base} in ${country.inName}` : base
}

export interface AgencyPageLink {
  path: string
  label: string
  service: ServicePage | null
  country: CountryPage | null
  count: number
  indexed: boolean
}

// Every service, country and service-in-country page that lists at least one
// agency, with its count. The hub, the pages' own browse links and the sitemap
// all read this, so they can never disagree about which pages exist.
export function agencyPageLinks(rows: PageRow[]): AgencyPageLink[] {
  // One pass over the rows: each agency is counted under the services it shows, the country
  // it is based in, and each of those services in that country (the same test as onPage).
  const tally = new Map<string, number>()
  const bump = (k: string) => tally.set(k, (tally.get(k) ?? 0) + 1)
  for (const a of rows) {
    const code = hqCountry(a.headquarters)
    const services = publicServices(a)
    if (code) bump('|' + code)
    for (const key of services) {
      bump(key + '|')
      if (code) bump(key + '|' + code)
    }
  }
  const out: AgencyPageLink[] = []
  const add = (service: ServicePage | null, country: CountryPage | null, label: string) => {
    const count = tally.get((service?.key ?? '') + '|' + (country?.code ?? '')) ?? 0
    if (count > 0) out.push({ path: agencyPagePath(service, country), label, service, country, count, indexed: count >= MIN_AGENCIES_PER_PAGE })
  }
  for (const s of SERVICE_PAGES) add(s, null, s.label)
  for (const c of COUNTRY_PAGES) add(null, c, c.label)
  for (const s of SERVICE_PAGES) for (const c of COUNTRY_PAGES) add(s, c, `${s.label} in ${c.inName}`)
  return out
}

// The directory's front-page rows: every service or country page with an agency on it,
// the most populated first (equal counts keep their order above). Heather 2026-12-13.
export function browseRow(links: AgencyPageLink[], kind: 'service' | 'country'): AgencyPageLink[] {
  return links
    .filter(l => (kind === 'service' ? l.service && !l.country : l.country && !l.service))
    .map((l, i) => ({ l, i }))
    .sort((a, b) => b.l.count - a.l.count || a.i - b.i)
    .map(x => x.l)
}

// The lines llms.txt and llms-full.txt print for these pages: the indexed ones only,
// with their live counts, so a machine reader is never sent to a page we keep out of
// search. Empty string when no page is indexed.
export function agencyPageFeedLines(rows: PageRow[], site = 'https://theaiagentindex.com'): string {
  return agencyPageLinks(rows)
    .filter(l => l.indexed)
    .map(l => `- ${agencyPageH1(l.service, l.country)}: ${l.count} agencies — ${site}${l.path}`)
    .join('\n')
}

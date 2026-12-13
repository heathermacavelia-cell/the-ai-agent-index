// AGENCY SERVICE AND COUNTRY PAGES (Heather 2026-12-12, claude/agency-monetization-plan.md, s154).
// Clutch-style pages under /ai-automation-agencies: one per service (/ai-automation-agencies/{service}),
// one per country (/ai-automation-agencies/{country}) and one per service in a country
// (/ai-automation-agencies/{service}/{country}).
//
// RULES (ruled 2026-12-12 on Claude's recommendation):
//  - A page is indexed and linked only when it lists MIN_AGENCIES_PER_PAGE or more agencies.
//    Below that it still renders (so a link Google already has keeps working) but carries
//    noindex and is left out of the sitemap and the browse links. With no agency it is a 404.
//  - A service page counts the services a listing SHOWS: a basic listing shows its main
//    service only (lib/agencyTier publicServices), so it appears on that one service page.
//  - A country page goes by where the agency is based (its headquarters), not by the
//    regions it says it serves.
// Nothing here is written to the database: the pages follow the live rows.
import type { Agency } from '@/types/agency'
import { publicServices } from '@/lib/agencyTier'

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

export const COUNTRY_PAGES: CountryPage[] = [
  { code: 'US', slug: 'usa', label: 'United States', inName: 'the USA' },
  { code: 'GB', slug: 'uk', label: 'United Kingdom', inName: 'the UK' },
  { code: 'IN', slug: 'india', label: 'India', inName: 'India' },
  { code: 'AU', slug: 'australia', label: 'Australia', inName: 'Australia' },
  { code: 'CA', slug: 'canada', label: 'Canada', inName: 'Canada' },
]

// --- Where an agency is based -------------------------------------------------
// headquarters is free text from the form ("Austin, TX, USA", "Noida",
// "Lahore, Pakistan (remote, worldwide)"). Read the LAST comma part of the first
// location, without brackets or a postcode. Only the countries that have a page
// need to be recognised; anything else returns null and simply lands on no page.
const COUNTRY_NAMES: Record<string, string> = {
  'usa': 'US', 'us': 'US', 'u.s.': 'US', 'u.s.a.': 'US', 'united states': 'US', 'united states of america': 'US',
  'uk': 'GB', 'u.k.': 'GB', 'united kingdom': 'GB', 'england': 'GB', 'scotland': 'GB', 'wales': 'GB', 'northern ireland': 'GB', 'great britain': 'GB',
  'india': 'IN', 'australia': 'AU', 'canada': 'CA',
}
// A location given only as a city.
const CITY_ONLY: Record<string, string> = { 'noida': 'IN', 'london': 'GB' }
const US_STATES = new Set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' '))
const CA_PROVINCES = new Set('AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' '))

export function hqCountry(headquarters: string | null | undefined): string | null {
  if (!headquarters) return null
  const first = headquarters.split(';')[0].replace(/\([^)]*\)/g, ' ')
  const parts = first.split(',').map(p => p.trim()).filter(Boolean)
  if (parts.length === 0) return null
  const last = parts[parts.length - 1].replace(/\s+\d[\d-]*$/, '').trim()
  const named = COUNTRY_NAMES[last.toLowerCase()]
  if (named) return named
  if (parts.length > 1 && US_STATES.has(last)) return 'US'
  if (parts.length > 1 && CA_PROVINCES.has(last)) return 'CA'
  if (parts.length === 1) return CITY_ONLY[last.toLowerCase()] ?? null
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
  const out: AgencyPageLink[] = []
  const add = (service: ServicePage | null, country: CountryPage | null, label: string) => {
    const count = rows.filter(a => onPage(a, service, country)).length
    if (count > 0) out.push({ path: agencyPagePath(service, country), label, service, country, count, indexed: count >= MIN_AGENCIES_PER_PAGE })
  }
  for (const s of SERVICE_PAGES) add(s, null, s.label)
  for (const c of COUNTRY_PAGES) add(null, c, c.label)
  for (const s of SERVICE_PAGES) for (const c of COUNTRY_PAGES) add(s, c, `${s.label} in ${c.inName}`)
  return out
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

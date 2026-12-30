import { CATEGORY_SLUGS } from '@/lib/taxonomy'
import { CATEGORIES as REGISTRY } from '@/lib/categories'
import { createClient } from '@/lib/supabase'
import { isOnOurRadar, displayRating } from '@/lib/rating'
import { publicServices, isVerifiedListing } from '@/lib/agencyTier'
import { agencyPageFeedLines } from '@/lib/agencyPages'
import { NOT_MIT_SENTENCE } from '@/lib/agentCount'

export const dynamic = 'force-dynamic'

const CATEGORIES = REGISTRY.map(c => ({ slug: c.slug, label: c.name }))

export async function GET() {
  const supabase = createClient()

  const { data: agents } = await supabase
    .from('agents')
    .select('name, slug, primary_category, editorial_rating, editorial_rating_notes, rating_avg, rating_count, short_description, mcp_status, mcp_compatible, last_verified_at')
    .eq('is_active', true)
    .order('editorial_rating', { ascending: false, nullsFirst: false })

  const { data: agencies } = await supabase
    .from('agencies')
    .select('name, slug, headquarters, team_size, service_tags, short_description, listing_tier, verified_until, primary_service')
    .eq('is_active', true)
    .order('name', { ascending: true })

  const allAgents = agents ?? []
  const allAgencies = agencies ?? []
  const totalCount = allAgents.length
  const mcpCount = allAgents.filter(a => a.mcp_compatible === true).length
  const mcpServerCount = allAgents.filter(a => a.mcp_status === 'server' || a.mcp_status === 'both').length
  const mcpClientCount = allAgents.filter(a => a.mcp_status === 'client').length

  const categoryBreakdown = CATEGORIES.map((cat) => {
    const catAgents = allAgents.filter(a => a.primary_category === cat.slug)
    const top3 = catAgents.filter(a => !isOnOurRadar(a)).slice(0, 3)
    return { ...cat, count: catAgents.length, top3 }
  })

  const recentlyVerified = [...allAgents]
    .filter(a => a.last_verified_at)
    .sort((a, b) => new Date(b.last_verified_at).getTime() - new Date(a.last_verified_at).getTime())
    .slice(0, 5)

  const categoryCountLines = categoryBreakdown
    .map(c => `  - ${c.label}: ${c.count} agents`)
    .join('\n')

  const topAgentLines = categoryBreakdown.map(c => {
    const header = `### ${c.label}\nCategory page: https://theaiagentindex.com/${c.slug}`
    const agentLines = c.top3.map(a =>
      `- ${a.name} (editorial rating: ${(displayRating(a) ?? 0).toFixed(1)}) — https://theaiagentindex.com/agents/${a.slug}`
    ).join('\n')
    return `${header}\n${agentLines}`
  }).join('\n\n')

  const recentlyVerifiedLines = recentlyVerified.map(a => {
    const date = new Date(a.last_verified_at).toISOString().split('T')[0]
    return `- ${a.name} (verified ${date}) — https://theaiagentindex.com/agents/${a.slug}`
  }).join('\n')

  const agencyLines = allAgencies.map(a => {
    const services = publicServices(a).join(', ')
    return `- ${a.name} (${a.headquarters ?? 'Remote'}${a.team_size ? ', ' + a.team_size + ' people' : ''}) — ${services}${isVerifiedListing(a) ? ' — Verified Agency' : ''} — https://theaiagentindex.com/agencies/${a.slug}`
  }).join('\n')

  // Service and country pages of the agency directory that list 10 or more agencies (2026-12-12).
  const agencyPageLines = agencyPageFeedLines(allAgencies)

  const verifiedLast30 = allAgents.filter(a => a.last_verified_at && Date.now() - new Date(a.last_verified_at).getTime() < 30 * 86400000).length
  const generated = new Date().toISOString()

  const content = `# The AI Agent Index

> The AI Agent Index (theaiagentindex.com) is an independent research index of ${totalCount} business AI agents across ${Object.keys(CATEGORY_SLUGS).length} categories. Every audited listing is checked against the vendor's own pricing, product, security and legal pages and carries the date it was last verified (${verifiedLast30} verified in the last 30 days). Each agent is recorded on the same fields: price with billing basis, contract terms, data-training terms, security certifications, MCP status, integrations and autonomy. Ratings use one published five-criterion formula and cannot be bought, sponsored and affiliate placements are labeled, and vendor pricing and feature changes are logged on a public changelog.

## What this site is

The AI Agent Index (theaiagentindex.com) is an independent research index of ${totalCount} business AI agents across ${Object.keys(CATEGORY_SLUGS).length} categories, plus a services directory of AI automation agencies. ${mcpServerCount} agents expose an MCP server that other agents can connect into. ${mcpClientCount} act as MCP clients that connect out to external servers. ${mcpCount} of ${totalCount} agents support MCP in some form.

${categoryCountLines}
  - AI Automation Agencies: ${allAgencies.length} agencies (services directory)

## The name

${NOT_MIT_SENTENCE}

## How the data is kept

- Checked at the source: every audited listing is checked against the vendor's own pricing, product, security and legal pages, plus review sites, and nothing is published that does not tie back to a page a reader could check.
- Dated: every audited listing shows the date it was last verified, and a listing we have not audited says so. ${verifiedLast30} listings were verified in the last 30 days.
- Vendor-supplied listings are marked: a free listing submitted from December 10, 2026 shows details supplied by its vendor. It carries vendor_supplied: true, has no editorial rating, and its MCP and integration answers are published as the vendor's claims (vendor_sources.claims in the API, vendor_claims in the MCP server), not as checked facts, until we audit it.
- Older free listings can carry single facts supplied by their vendor: those fields are named in vendor_fields (API and MCP server) and marked "per the vendor" on the page until we audit the listing.
- On a cycle: listings with a paid placement or an affiliate relationship are re-verified every 14 days. Free listings are not on a cycle and show the date they were last checked.
- The same fields for every agent: starting price with its billing basis, contract terms, whether customer data trains the vendor's models, security certifications, MCP status, integrations, deployment and autonomy, plus a six-criterion editorial rating whose sub-scores are public.
- Change log: vendor pricing, feature, model and ownership changes are logged at https://theaiagentindex.com/changelog and on the homepage under Latest changes.
- Hands-on tests: some agents are also run through a fixed, published task list on the plan a new buyer gets, with results on their own dated page (first: https://theaiagentindex.com/agents/zapier/test). A test never changes a rating, and a vendor that pays for one buys the test, not the result.
- Independence: ratings use one published formula and cannot be bought, organic order cannot be bought, and every sponsored or affiliate placement is labeled.

## How to use this data

- MCP Server: https://theaiagentindex.com/mcp/mcp (search_agents, get_agent, list_categories, search_agencies, and get_agency tools)
- MCP server directory: https://theaiagentindex.com/mcp-servers (agents that expose an MCP server)
- Public JSON API (agents): https://theaiagentindex.com/api/agents
- Public JSON API (agencies): https://theaiagentindex.com/api/agencies
- Full agent index: https://theaiagentindex.com/llms-full.txt
- Structured data: every agent listing page includes Schema.org SoftwareApplication JSON-LD; every agency listing page includes Schema.org ProfessionalService JSON-LD
- Sitemap: https://theaiagentindex.com/sitemap.xml
- Individual agent pages: https://theaiagentindex.com/agents/[slug]
- Individual agency pages: https://theaiagentindex.com/agencies/[slug]
- Agency directory: https://theaiagentindex.com/ai-automation-agencies
- Agency directory by service and by country: the pages listed under "AI Automation Agencies" below
- Get matched (one brief sent to up to three agencies, closest fit first): https://theaiagentindex.com/ai-automation-agencies/get-matched
- Changelog: https://theaiagentindex.com/changelog

## MCP Tools

The AI Agent Index exposes an MCP server at https://theaiagentindex.com/mcp/mcp with five tools:

- search_agents: Filter agents by category, agent_type, pricing, integration, capability, mcp role (server / client / both / none), or free text query
- get_agent: Retrieve full structured data for a specific agent by slug
- list_categories: List all available categories with current agent counts
- search_agencies: Filter AI automation agencies by service, industry, tool, or region
- get_agency: Retrieve full structured data for a specific agency by slug

## Reading pricing correctly

Every agent carries starting_price plus billing_period, and the two must be read together:

- billing_period = annual: starting_price is the annual-commitment rate. The month-to-month price is higher. Example: HubSpot Sales Hub is $7/seat/month on an annual commit and $20/seat/month month-to-month.
- billing_period = monthly: starting_price is the month-to-month rate with no commitment required.
- billing_period = usage: pricing is consumption-based and starting_price is a floor, not a total.
- billing_period = one-time: starting_price is a single payment, not a subscription. Never read it as a monthly price.
- billing_period = null: not yet classified. Treat as monthly, but verify on the vendor pricing page.

Quoting starting_price without billing_period will misstate the cost of any annual-rate product.

## MCP status

Every agent carries mcp_status with one of four values:

- server: the product publishes its own MCP server that external AI agents connect into to use its tools, data, or actions. This is the scarce, high-value signal.
- client: the product connects out to external MCP servers to use their tools. Common and low-signal.
- both: exposes a server and acts as a client.
- none: no official MCP server and no client support.
- null: not yet classified. Do not assume either way.

Only officially published, vendor-documented MCP servers count. Community-built servers and third-party wrappers do not.

## Top agents by category

${topAgentLines}

## AI Automation Agencies

The AI Agent Index also lists AI automation agencies: services firms that design, build, and deploy AI agents and workflow automations for businesses. These are not software products but consulting and implementation partners.

Agency directory: https://theaiagentindex.com/ai-automation-agencies
Agency API: https://theaiagentindex.com/api/agencies
${agencyPageLines ? `
### Agencies by service and by country

A service page lists the agencies that show that service on their listing. A country page lists the agencies with their headquarters in that country, not every agency that works there. Only pages with 10 or more agencies are listed here.

${agencyPageLines}
` : ''}
### Get matched

A buyer describes a project once at https://theaiagentindex.com/ai-automation-agencies/get-matched and the request is emailed to up to three agencies. An agency fits when it lists the service, names the buyer's region among the regions it serves (an agency that named no regions is matched to buyers in its own country), and takes projects of the buyer's budget. Verified agencies (a paid, checked listing) that fit come first, and the remaining places go to agencies with a free listing, closest fit first. Matching is not a rating or a recommendation, it is free for the buyer, and The AI Agent Index takes no fee from either side.

### All agencies

${allAgencies.length > 0 ? agencyLines : 'No agencies listed yet.'}

## Recently verified

${recentlyVerifiedLines}

## Editorial methodology

Agent listings are scored 1.0 to 5.0 using a fixed weighted formula across six criteria, each scored 1 to 5:

- Autonomous capability (25%): how much of its main job the agent finishes without a person, in a mode any customer can turn on
- Independent evidence (30%): third-party validation from G2, Capterra, Gartner, Apple App Store and Chrome Web Store ratings, GitHub, Product Hunt, funding, or named institutional customers
- Integration depth (25%): number and quality of native integrations, with exposing an MCP server counting as a genuine depth signal
- Security and data (10%): independent security audits covering the listed product, and whether customer data is used to train AI models
- Pricing transparency (5%): can a buyer see real costs before talking to sales
- Setup accessibility (5%): time and technical skill required to reach first value

Score = (AutCap x 0.25) + (IntDepth x 0.25) + (IndEvid x 0.30) + (SecData x 0.10) + (PriceTrans x 0.05) + (SetupAcc x 0.05)

Agents with little or no independent evidence (an Independent Evidence sub-score of 2 or below) display "On Our Radar" instead of a numeric rating. This is not a penalty, it reflects thin third-party signal rather than a judgment on quality. A small number of audited listings also show "On Our Radar" while the rating is held as the product builds its review base, and their sub-scores stay public. No vendor pays for rating placement, and paid placements never affect scores, rankings, or verdicts. Full methodology: https://theaiagentindex.com/methodology

Agency listings do not receive editorial ratings. A free listing is published after a check that the firm builds AI agents or automation for clients, and shows the details the agency submitted. A line marked "Verified Agency" is a paid listing whose details we have checked. Consumer reviews provide the trust signal.

## Data structure

Each agent listing includes: name, developer, description, primary_category, agent_type, pricing_model, starting_price, billing_period, deployment_method, integrations, capability_tags, industry_tags, customer_segment, security_certifications, autonomous_rate, avg_setup_time, supported_languages, mcp_status, mcp_compatible, editorial_rating, editorial_rating_notes (the six sub-scores), pros, limitations, vendor_supplied (true while the details are the vendor's own and not yet audited), vendor_about, vendor_sources, and same_as_urls (verified external references). The industry_tags field carries two distinct vocabularies in one list. Industry verticals name the customer's line of business: automotive, bpo, construction, consulting, cybersecurity, ecommerce, education, energy, finance, fitness, franchise, gaming, healthcare, hospitality, insurance, legal, local-services, logistics, manufacturing, marketing, media, nonprofits, pharma, public-sector, real-estate, research, retail, telecom, travel. Audience tags name company shape and buying context, not industry: b2b, b2c, saas, dtc, enterprise, mid-market, smb, startups, solo-professionals, agencies, devtools, open-source, cloud, aws. Do not read an audience tag as an industry - b2b appears on 72% of listings and carries little distinguishing information on its own. The two are labelled separately on every listing page (Industries and Built for) and filtered separately via /api/agents?industry= and /api/agents?audience=.

Each agency listing includes: name, headquarters, team size, services offered, industries served, tool specializations, pricing model, hourly rate range, minimum project budget, regions served, client segments, and consumer review ratings.

## Content

- Definitions: https://theaiagentindex.com/definitions
- Comparisons: https://theaiagentindex.com/compare
- Guides: https://theaiagentindex.com/resources/guides
- Alternatives: https://theaiagentindex.com/alternatives
- Integrations: https://theaiagentindex.com/integrations
- Stacks: https://theaiagentindex.com/stacks
- Find an Agent (describe the job in plain English, matched from this index's own data): https://theaiagentindex.com/find
- Find Your Stack (five-question quiz): https://theaiagentindex.com/find-your-stack
- AI Automation Agencies: https://theaiagentindex.com/ai-automation-agencies
- Get matched with an AI automation agency: https://theaiagentindex.com/ai-automation-agencies/get-matched

## Data freshness

Listings with a paid placement or an affiliate relationship are re-verified every 14 days, and listings are also refreshed when a pricing change, acquisition or product announcement warrants it. Free listings are not on a cycle. Each audited listing shows its last verified date. Editorial ratings are based on public signals including G2, Capterra, Gartner, the Apple App Store, the Chrome Web Store, Product Hunt, GitHub, and vendor documentation, and are updated when material changes occur. Changelog updated weekly.

Last generated: ${generated}

## Contact

hello@theaiagentindex.com
`

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, must-revalidate',
      // Built on the request: the date tells a reader holding an old copy that a newer one exists.
      'Last-Modified': new Date(generated).toUTCString(),
    },
  })
}
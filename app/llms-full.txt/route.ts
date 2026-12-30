import { createClient } from '@/lib/supabase'
import { resolveRating, parseSubScores } from '@/lib/rating'
import { money, currencyPrefix, subscriptionUnit, isOneTime, annualOnlyPrice } from '@/lib/price'
import { CATEGORY_NAMES } from '@/lib/categories'
import { publicServices, isVerifiedListing } from '@/lib/agencyTier'
import { agencyPageFeedLines } from '@/lib/agencyPages'
import { isVendorSupplied, vendorFieldsText } from '@/lib/vendorSupplied'
import { NOT_MIT_SENTENCE } from '@/lib/agentCount'

export const dynamic = 'force-dynamic'

const CATEGORY_LABELS: Record<string, string> = CATEGORY_NAMES

const SERVICE_LABELS: Record<string, string> = {
  'ai-agent-building': 'AI Agent Building', 'workflow-automation': 'Workflow Automation',
  'ai-strategy': 'AI Strategy', 'chatbot-development': 'Chatbot Development',
  'data-pipeline': 'Data Pipeline', 'ai-training': 'AI Training',
  'prompt-engineering': 'Prompt Engineering', 'custom-integrations': 'Custom Integrations',
  'voice-agents': 'Voice Agents', 'rag-development': 'RAG Development',
}

export async function GET() {
  const supabase = createClient()

  const { data: agents, error: agentsError } = await supabase
    .from('agents')
    .select('name, slug, primary_category, editorial_rating, editorial_rating_notes, rating_avg, rating_count, pricing_model, starting_price, billing_period, price_unit, price_currency, annual_price, short_description, mcp_status, mcp_compatible, pricing_transparency, contract_type, data_training, human_in_loop, supported_languages, vendor_supplied, vendor_sources, last_verified_at')
    .eq('is_active', true)
    .order('primary_category', { ascending: true })
    .order('editorial_rating', { ascending: false, nullsFirst: false })

  const { data: agencies, error: agenciesError } = await supabase
    .from('agencies')
    .select('name, slug, headquarters, team_size, company_type, service_tags, industry_tags, tool_specializations, pricing_model, hourly_rate_range, minimum_project_budget, regions_served, client_segments, short_description, clutch_rating, rating_avg, rating_count, listing_tier, verified_until, primary_service')
    .eq('is_active', true)
    .order('name', { ascending: true })

  if (agentsError) {
    return new Response('Failed to fetch agents', { status: 500 })
  }

  const allAgents = agents ?? []
  const allAgencies = agencies ?? []

  const byCategory: Record<string, typeof allAgents> = {}
  for (const agent of allAgents) {
    const cat = agent.primary_category
    if (!byCategory[cat]) byCategory[cat] = []
    byCategory[cat].push(agent)
  }

  const generated = new Date().toISOString()

  const agentSections = Object.entries(byCategory).map(([slug, catAgents]) => {
    const label = CATEGORY_LABELS[slug] ?? slug
    const categoryUrl = `https://theaiagentindex.com/${slug}`
    const header = `## ${label} (${catAgents.length} agents)\nCategory page: ${categoryUrl}`

    const lines = catAgents.map(a => {
      // Route the rating through lib/rating.ts: suppressed agents show "On Our Radar" + the
      // reason (never the numeric total); scored agents show the number. Sub-scores stay public.
      const r = resolveRating(a)
      const ratingText = r.suppressed
        ? `On Our Radar (${r.reason})`
        : (r.value != null ? `${r.value.toFixed(1)}/5` : 'unrated')
      const subs = parseSubScores(a.editorial_rating_notes)
      const subScoresLine = subs
        ? `\n- Sub-scores: AutCap ${subs.autCap} · IntDepth ${subs.intDepth} · PriceTrans ${subs.priceTrans} · IndEvid ${subs.indEvid} · SetupAcc ${subs.setupAcc}${subs.secData != null ? ` · SecData ${subs.secData}` : ''}`
        : ''
        const price = a.starting_price
        ? (isOneTime(a)
          ? `${currencyPrefix(a)}${money(a.starting_price)} one-time (paid once, not a subscription)`
          : a.billing_period === 'usage'
          ? `${currencyPrefix(a)}${money(a.starting_price)}${a.price_unit ? ' ' + a.price_unit : ' (usage-based)'}`
          : annualOnlyPrice(a) !== null
          ? `${currencyPrefix(a)}${money(annualOnlyPrice(a) as number)}${subscriptionUnit(a)}/yr (billed yearly; ${currencyPrefix(a)}${money(a.starting_price)}${subscriptionUnit(a)}/mo equivalent)`
          : `${currencyPrefix(a)}${money(a.starting_price)}${subscriptionUnit(a)}/mo${a.billing_period === 'annual' ? ' (billed annually)' : ''}`)
        : (a.pricing_model ?? 'custom')
      const mcp = a.mcp_status === 'server' ? ' | MCP server' : a.mcp_status === 'both' ? ' | MCP server+client' : a.mcp_status === 'client' ? ' | MCP client' : a.mcp_status === 'none' ? '' : (a.mcp_compatible === true ? ' | MCP-compatible' : '')
      const transparency = a.pricing_transparency ? ` | Pricing: ${a.pricing_transparency}` : ''
      const contract = a.contract_type ? ` | Contract: ${a.contract_type}` : ''
      const dataTraining = a.data_training ? ` | Data training: ${a.data_training}` : ''
      const autonomy = a.human_in_loop ? ` | Human in loop: ${a.human_in_loop}` : ''
      const languages = Array.isArray(a.supported_languages) && a.supported_languages.length > 0 ? ` | Languages: ${a.supported_languages.join(', ')}` : ''
      return `### ${a.name}\n- URL: https://theaiagentindex.com/agents/${a.slug}\n- Editorial rating: ${ratingText}${subScoresLine}${isVendorSupplied(a) ? '\n- Source: details supplied by the vendor, not audited' : ''}${vendorFieldsText(a) ? '\n- Supplied by the vendor, not audited: ' + vendorFieldsText(a) : ''}\n- Pricing: ${price}${mcp}${transparency}${contract}${dataTraining}${autonomy}${languages}\n- ${a.short_description}`
    }).join('\n\n')

    return `${header}\n\n${lines}`
  }).join('\n\n---\n\n')

  const agencySection = allAgencies.length > 0 ? allAgencies.map(a => {
    const services = publicServices(a).map((s: string) => SERVICE_LABELS[s] ?? s).join(', ')
    const industries = (a.industry_tags || []).join(', ')
    const tools = (a.tool_specializations || []).join(', ')
    const regions = (a.regions_served || []).join(', ')
    const clients = (a.client_segments || []).join(', ')
    const pricing = [
      a.pricing_model,
      a.hourly_rate_range,
      a.minimum_project_budget ? 'Min. ' + a.minimum_project_budget : null,
    ].filter(Boolean).join(' | ')
    const rating = a.rating_count > 0 ? `${Number(a.rating_avg).toFixed(1)}/5 (${a.rating_count} reviews)` : 'No reviews yet'
    const clutch = a.clutch_rating ? ` | Clutch: ${a.clutch_rating}/5` : ''

    return `### ${a.name}
- URL: https://theaiagentindex.com/agencies/${a.slug}${isVerifiedListing(a) ? '\n- Listing: Verified Agency (a paid listing whose details we have checked)' : ''}
- Location: ${a.headquarters ?? 'Not specified'} | Team: ${a.team_size ?? 'Not specified'} | Type: ${a.company_type ?? 'agency'}
- Services: ${services || 'Not specified'}
- Industries: ${industries || 'Not specified'}
- Tools: ${tools || 'Not specified'}
- Pricing: ${pricing || 'Contact for pricing'}
- Regions: ${regions || 'Not specified'}
- Clients: ${clients || 'Not specified'}
- Rating: ${rating}${clutch}
- ${a.short_description}`
  }).join('\n\n') : 'No agencies listed yet.'

  // Service and country pages of the agency directory that list 10 or more agencies (2026-12-12).
  const agencyPageLines = agencyPageFeedLines(allAgencies)

  const content = `# The AI Agent Index — Full Directory

> Complete listing of all ${allAgents.length} active AI agents and ${allAgencies.length} AI automation agencies indexed at theaiagentindex.com.
> Compact overview: https://theaiagentindex.com/llms.txt
> Structured JSON API (agents): https://theaiagentindex.com/api/agents
> Structured JSON API (agencies): https://theaiagentindex.com/api/agencies
> Last generated: ${generated}
> ${NOT_MIT_SENTENCE}

---

# Part 1: AI Agents (Software Products)

${agentSections}

---

# Part 2: AI Automation Agencies (Services Directory)

Directory page: https://theaiagentindex.com/ai-automation-agencies

AI automation agencies are services firms that design, build, and deploy AI agents, workflow automations, and chatbots for businesses. Unlike the software products listed above, these are consulting and implementation partners you hire to build custom solutions.

Agency listings do not receive editorial ratings. Consumer reviews provide the trust signal. Agencies can submit for listing at https://theaiagentindex.com/submit-agency.

Get matched: a buyer describes a project once at https://theaiagentindex.com/ai-automation-agencies/get-matched and the request is emailed to up to three agencies. Verified agencies (a paid, checked listing) that fit the service, the buyer's region and the budget come first, and the remaining places go to agencies with a free listing, closest fit first.
${agencyPageLines ? `
Agencies by service and by country (pages with 10 or more agencies; a country page goes by the agency's headquarters):

${agencyPageLines}
` : ''}
${agencySection}
`

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, must-revalidate',
      'Last-Modified': new Date(generated).toUTCString(),
    },
  })
}
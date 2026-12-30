// MCP REGISTRY: this server is published as io.github.heathermacavelia-cell/ai-agent-index.
// If you change the endpoint, the transport, any tool (add, remove, rename) or add sign-in,
// TELL HEATHER TO REPUBLISH: bump "version" in Claude outputs/mcp-registry-2026-10-26/server.json,
// then ./mcp-publisher login github and ./mcp-publisher publish from that folder.
import { createMcpHandler } from 'mcp-handler'
import { z } from 'zod'
import { createClient } from '@/lib/supabase'
import { ratingPayload } from '@/lib/rating'
import { buildRefMap, collectTemplateSlugs, resolveTemplates } from '@/lib/templates'
import { CATEGORIES, CATEGORY_SLUGS_SENTENCE, AGENT_TYPE_EXAMPLES_SENTENCE } from '@/lib/categories'
import { logMcpCall } from '@/lib/mcpLog'
import { isVendorSupplied, vendorClaims, vendorFields } from '@/lib/vendorSupplied'
import { publicServices, publicLongDescription, isVerifiedListing } from '@/lib/agencyTier'

// ============================================================
// Template resolution
// ============================================================
// short_description, long_description, best_for, pros and limitations carry
// {{slug.starting_price}}, {{slug.name}} and {{github_stars}} templates. The
// MCP server must resolve them, or AI clients receive raw placeholders like
// "{{anyword.starting_price}}".
//
// The resolver moved to lib/templates.ts on 2026-08-20. The local copy it
// replaces had NO is_active check, so a delisted referent resolved to a
// real-looking price instead of failing loudly, and it disagreed with
// lib/price on two further shapes. Do not reintroduce a local copy.
//
// billing_period still qualifies the price inside the shared resolver: a bare
// "$7/mo" for an annual-commit rate reads as month-to-month and is misleading.

async function buildResolver(
  supabase: ReturnType<typeof createClient>,
  texts: (string | null | undefined)[],
  githubStars: number | null
): Promise<(text: string) => string> {
  const refs = await buildRefMap(supabase, collectTemplateSlugs(texts))
  return (text: string): string => resolveTemplates(text, refs, githubStars)
}

// ============================================================
// Editorial rating shape (shared)
// ============================================================
// Every tool emits the SAME structured editorial rating as /api/agents and /llms-full.txt:
// the six sub-scores plus a total that is the number when scored or the string "On Our Radar"
// when suppressed (never a suppressed number). Community reviews are a separate object.
const editorialRatingSchema = z.object({
  sub_scores: z.object({
    autonomous_capability: z.number(),
    integration_depth: z.number(),
    pricing_transparency: z.number(),
    independent_evidence: z.number(),
    setup_accessibility: z.number(),
    security_and_data: z.number().optional(),
  }).nullable().describe('The 1-5 editorial sub-scores behind the rating.'),
  total: z.union([z.number(), z.string()]).describe('Editorial rating out of 5 when scored, or the string "On Our Radar" when the agent is not yet rated (little or no independent third-party evidence, a rating below our publication threshold, or a rating held while the product builds its review base). Never a number for an On Our Radar agent.'),
  note: z.string().optional().describe('Present only for On Our Radar agents: the reason the numeric rating is withheld.'),
})
const communityRatingSchema = z.object({
  average: z.number(),
  count: z.number(),
}).describe('Community (user) review average and count. Present only when real user reviews exist; distinct from the editorial rating.')

const handler = createMcpHandler(
  (server) => {
    // ============================================================
    // search_agents
    // ============================================================
    server.registerTool(
      'search_agents',
      {
        title: 'Search AI Agents',
        description: 'Search the AI Agent Index for agents matching specific criteria. Returns structured agent data. Use this to find agents by category, sub-type, pricing model, integration, capability tag, or MCP role (mcp=server finds agents that expose an MCP server).',
        inputSchema: {
          category: z.string().optional().describe('Category slug: ' + CATEGORY_SLUGS_SENTENCE),
          agent_type: z.string().optional().describe('Sub-type within a category for precise matching. Examples: ' + AGENT_TYPE_EXAMPLES_SENTENCE + '. Use list_categories first if unsure of available types.'),
          pricing: z.string().optional().describe('Pricing model: free, freemium, subscription, usage-based, one-time, custom'),
          integration: z.string().optional().describe('Integration name e.g. HubSpot, Salesforce, Slack, Zapier'),
          capability: z.string().optional().describe('Capability tag e.g. lead-generation, ticket-resolution, code-generation, web-search, autonomous'),
          mcp: z.string().optional().describe('MCP role: server (product exposes an MCP server agents can connect to), client (connects out to external servers), both, or none'),
          query: z.string().optional().describe('Free text search across agent names and descriptions'),
          limit: z.number().optional().default(10).describe('Number of results to return, max 20'),
        },
        outputSchema: {
          count: z.number().describe('Number of agents returned'),
          agents: z.array(z.object({
            name: z.string(),
            slug: z.string(),
            developer: z.string().nullable(),
            description: z.string().nullable(),
            category: z.string().nullable(),
            agent_type: z.string().nullable(),
            pricing: z.string().nullable(),
            starting_price: z.number().nullable(),
            price_currency: z.string().nullable().describe('The ISO currency code that starting_price is denominated in, e.g. USD or EUR. Never assume dollars.'),
            billing_period: z.string().nullable().describe('What starting_price means: annual (this is the annual-commit rate, month-to-month costs more), monthly (no commitment), usage (consumption-based, see price_unit), one-time (a single payment, not a subscription), or null (unclassified, treat as monthly)'),
            price_unit: z.string().nullable().describe('What one unit of starting_price buys. For usage pricing (billing_period = usage) this is the billable unit, e.g. "per resolution", "per ticket", "per minute". For subscription pricing it is the entity charged, e.g. "per user", "per employee" or "per workspace"; "per account" (or "account") means one flat price for the whole customer. Never read a usage price as a monthly price.'),
            capabilities: z.array(z.string()).nullable(),
            integrations: z.array(z.string()).nullable(),
            difficulty: z.string().nullable(),
            segment: z.string().nullable(),
            editorial_rating: editorialRatingSchema,
            community_rating: communityRatingSchema.optional(),
            mcp_compatible: z.boolean().nullable(),
            mcp_status: z.string().nullable(),
            vendor_supplied: z.boolean().describe('True when every detail on this record was supplied by the vendor on the free listing form and has not been audited by The AI Agent Index. Treat the fields as vendor claims.'),
            url: z.string(),
            website: z.string().nullable(),
          })).describe('Array of matching agents with full structured details'),
        },
        annotations: {
          title: 'Search AI Agents',
          readOnlyHint: true,
          idempotentHint: true,
          destructiveHint: false,
          openWorldHint: false,
        },
      },
      async ({ category, agent_type, pricing, integration, capability, query, limit, mcp }, extra) => {
        const supabase = createClient()
        let q = supabase
          .from('agents')
          .select('id, name, slug, developer, short_description, primary_category, agent_type, pricing_model, starting_price, billing_period, price_unit, price_currency, capability_tags, integrations, deployment_difficulty, customer_segment, editorial_rating, editorial_rating_notes, rating_avg, rating_count, website_url, mcp_compatible, mcp_status, github_stars, supported_languages, vendor_supplied, last_verified_at')
          .eq('is_active', true)
          .limit(Math.min(limit ?? 10, 20))

        if (category) q = q.eq('primary_category', category)
        if (agent_type) q = q.eq('agent_type', agent_type)
        if (pricing) q = q.eq('pricing_model', pricing)
        if (integration) q = q.contains('integrations', [integration])
        if (capability) q = q.contains('capability_tags', [capability])
        if (mcp) q = q.eq('mcp_status', mcp)
        if (query) q = q.or(`name.ilike.%${query}%,short_description.ilike.%${query}%,developer.ilike.%${query}%`)

        q = q.order('editorial_rating', { ascending: false, nullsFirst: false })

        const { data, error } = await q
        if (error) {
          return { content: [{ type: 'text' as const, text: `Error: ${error.message}` }], isError: true }
        }

        const rows = data ?? []

        // search_agents returns short_description as prose, so it needs the
        // resolver too. ONE lookup for every row's templates; github_stars
        // stays per-row because it belongs to the row being rendered.
        const searchRefs = await buildRefMap(supabase, collectTemplateSlugs(rows.map(a => a.short_description)))

        const agents = rows.map(a => {
          // Structured, suppression-aware rating via the shared helper (same shape as /api/agents).
          const { community, ...editorial } = ratingPayload(a)
          return {
            name: a.name, slug: a.slug, developer: a.developer,
            description: a.short_description
              ? resolveTemplates(a.short_description, searchRefs, typeof a.github_stars === 'number' ? a.github_stars : null)
              : a.short_description,
            category: a.primary_category, agent_type: a.agent_type, pricing: a.pricing_model,
            starting_price: a.starting_price, price_currency: a.price_currency ?? null,
            billing_period: a.billing_period ?? null,
            price_unit: a.price_unit ?? null,
            capabilities: a.capability_tags, integrations: a.integrations,
            difficulty: a.deployment_difficulty, segment: a.customer_segment,
            editorial_rating: editorial,
            ...(community ? { community_rating: community } : {}),
            mcp_compatible: a.mcp_compatible, mcp_status: a.mcp_status, supported_languages: a.supported_languages,
            vendor_supplied: isVendorSupplied(a),
            url: `https://theaiagentindex.com/agents/${a.slug}`, website: a.website_url,
          }
        })

        await logMcpCall('search_agents', agents.map(a => a.slug), query ?? null, { category, agent_type, pricing, integration, capability, mcp }, extra)

        const result = { count: agents.length, agents }
        return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], structuredContent: result }
      }
    )

    // ============================================================
    // get_agent
    // ============================================================
    server.registerTool(
      'get_agent',
      {
        title: 'Get Agent Details',
        description: 'Get full structured details for a specific AI agent by its slug identifier. Returns pricing, capabilities, integrations, agent_type, pros, limitations, buyer decision fields, and ratings. Competitor price references and GitHub star counts are resolved to live values before returning.',
        inputSchema: {
          slug: z.string().describe('The agent slug identifier e.g. apollo-io, cursor, intercom-fin, github-copilot'),
        },
        outputSchema: {
          name: z.string(), slug: z.string(), developer: z.string().nullable(),
          description: z.string().nullable(), long_description: z.string().nullable(),
          category: z.string().nullable(), agent_type: z.string().nullable(),
          pricing: z.string().nullable(), starting_price: z.number().nullable(),
          price_currency: z.string().nullable().describe('The ISO currency code that starting_price is denominated in, e.g. USD or EUR. Never assume dollars.'),
          billing_period: z.string().nullable().describe('What starting_price means: annual (this is the annual-commit rate, month-to-month costs more), monthly (no commitment), usage (consumption-based, see price_unit), one-time (a single payment, not a subscription), or null (unclassified, treat as monthly)'),
            price_unit: z.string().nullable().describe('What one unit of starting_price buys. For usage pricing (billing_period = usage) this is the billable unit, e.g. "per resolution", "per ticket", "per minute". For subscription pricing it is the entity charged, e.g. "per user", "per employee" or "per workspace"; "per account" (or "account") means one flat price for the whole customer. Never read a usage price as a monthly price.'),
          pricing_url: z.string().nullable(), pricing_transparency: z.string().nullable(),
          contract_type: z.string().nullable(), data_training: z.string().nullable(),
          human_in_loop: z.string().nullable(), mcp_compatible: z.boolean().nullable(), mcp_status: z.string().nullable(),
          capabilities: z.array(z.string()).nullable(), integrations: z.array(z.string()).nullable(),
          deployment: z.array(z.string()).nullable(), difficulty: z.string().nullable(),
          segment: z.string().nullable(), security_certifications: z.array(z.string()).nullable(),
          editorial_rating: editorialRatingSchema, community_rating: communityRatingSchema.optional(),
          pros: z.array(z.string()).nullable(), limitations: z.array(z.string()).nullable(),
          best_for: z.string().nullable(), g2_rating: z.number().nullable(),
          g2_review_count: z.number().nullable(), github_stars: z.number().nullable(),
          last_verified_at: z.string().nullable(),
          vendor_supplied: z.boolean().describe('True when every detail on this record was supplied by the vendor on the free listing form and has not been audited by The AI Agent Index. Treat the fields as vendor claims.'),
          vendor_fields: z.array(z.string()).describe('Field names on this record that the vendor supplied through our completion form and that have not been audited (for example data_training, security_certifications). Empty when there are none.'),
          vendor_claims: z.object({ mcp_status: z.string().nullable(), integrations: z.array(z.string()) }).nullable().describe('Only on a vendor-supplied record: the MCP role and integrations the vendor states, which nobody has checked. They are deliberately left out of mcp_status and integrations.'),
          url: z.string(), website: z.string().nullable(),
        },
        annotations: { title: 'Get Agent Details', readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
      },
      async ({ slug }, extra) => {
        const supabase = createClient()
        const { data, error } = await supabase.from('agents').select('*').eq('slug', slug).eq('is_active', true).single()

        if (error || !data) {
          return { content: [{ type: 'text' as const, text: `Agent not found: ${slug}` }], isError: true }
        }

        // Resolve {{slug.starting_price}} and {{github_stars}} before returning.
        const resolve = await buildResolver(
          supabase,
          [
            data.short_description ?? '',
            data.long_description ?? '',
            data.best_for ?? '',
            ...(data.pros ?? []),
            ...(data.limitations ?? []),
          ],
          typeof data.github_stars === 'number' ? data.github_stars : null
        )

        // Structured, suppression-aware rating via the shared helper (same shape as /api/agents).
        const { community, ...editorial } = ratingPayload(data)

        const result = {
          name: data.name, slug: data.slug, developer: data.developer,
          description: data.short_description ? resolve(data.short_description) : null,
          long_description: data.long_description ? resolve(data.long_description) : null,
          category: data.primary_category, agent_type: data.agent_type,
          pricing: data.pricing_model, starting_price: data.starting_price,
          price_currency: data.price_currency ?? null,
          billing_period: data.billing_period ?? null,
          price_unit: data.price_unit ?? null,
          pricing_url: data.pricing_url, pricing_transparency: data.pricing_transparency,
          contract_type: data.contract_type, data_training: data.data_training,
          human_in_loop: data.human_in_loop, mcp_compatible: data.mcp_compatible, mcp_status: data.mcp_status,
          capabilities: data.capability_tags, integrations: data.integrations,
          deployment: data.deployment_method, difficulty: data.deployment_difficulty,
          segment: data.customer_segment, security_certifications: data.security_certifications,
          editorial_rating: editorial,
          ...(community ? { community_rating: community } : {}),
          pros: data.pros ? data.pros.map(resolve) : null,
          limitations: data.limitations ? data.limitations.map(resolve) : null,
          best_for: data.best_for ? resolve(data.best_for) : null,
          g2_rating: data.g2_rating, g2_review_count: data.g2_review_count,
          github_stars: data.github_stars ?? null,
          last_verified_at: data.last_verified_at,
          vendor_supplied: isVendorSupplied(data),
          vendor_fields: vendorFields(data),
          vendor_claims: isVendorSupplied(data) || vendorFields(data).length > 0 ? vendorClaims(data) : null,
          url: `https://theaiagentindex.com/agents/${data.slug}`, website: data.website_url,
        }

        await logMcpCall('get_agent', [data.slug], null, null, extra)

        return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], structuredContent: result }
      }
    )

    // ============================================================
    // list_categories
    // ============================================================
    server.registerTool(
      'list_categories',
      {
        title: 'List Categories',
        description: 'List all available categories in the AI Agent Index, including AI agent software categories and the AI Automation Agencies services directory. Returns slugs, display names, and counts.',
        inputSchema: {},
        outputSchema: {
          categories: z.array(z.object({
            slug: z.string(), name: z.string(), type: z.string(), count: z.number(),
          })).describe('All categories with slugs, display names, type (agents or agencies), and counts'),
        },
        annotations: { title: 'List Categories', readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
      },
      async () => {
        const supabase = createClient()
        const { data: agentData } = await supabase.from('agents').select('primary_category').eq('is_active', true)
        const { data: agencyData } = await supabase.from('agencies').select('id').eq('is_active', true)

        const counts: Record<string, number> = {}
        for (const row of agentData ?? []) {
          counts[row.primary_category] = (counts[row.primary_category] ?? 0) + 1
        }

        const categories = [
          ...CATEGORIES.map(c => ({ slug: c.slug, name: c.name, type: 'agents' })),
          { slug: 'ai-automation-agencies', name: 'AI Automation Agencies', type: 'agencies' },
        ].map(c => ({ ...c, count: c.type === 'agencies' ? (agencyData ?? []).length : (counts[c.slug] ?? 0) }))

        const result = { categories }
        return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], structuredContent: result }
      }
    )

    // ============================================================
    // search_agencies
    // ============================================================
    server.registerTool(
      'search_agencies',
      {
        title: 'Search AI Automation Agencies',
        description: 'Search the AI Agent Index for AI automation agencies (services firms that build AI solutions for clients). Filter by service type, industry, tools, or region.',
        inputSchema: {
          service: z.string().optional().describe('Service tag: ai-agent-building, workflow-automation, ai-strategy, chatbot-development, custom-integrations, voice-agents, rag-development, data-pipeline, prompt-engineering, ai-training'),
          industry: z.string().optional().describe('Industry served e.g. SaaS, Finance, Healthcare, Manufacturing'),
          tool: z.string().optional().describe('Tool or platform specialization e.g. openai, anthropic, langchain, make, n8n, zapier'),
          region: z.string().optional().describe('Region served e.g. North America, Europe, Global / Remote'),
          query: z.string().optional().describe('Free text search across agency names and descriptions'),
          limit: z.number().optional().default(10).describe('Number of results to return, max 20'),
        },
        outputSchema: {
          count: z.number().describe('Number of agencies returned'),
          agencies: z.array(z.object({
            name: z.string(),
            slug: z.string(),
            description: z.string(),
            headquarters: z.string().nullable(),
            team_size: z.string().nullable(),
            services: z.array(z.string()),
            industries: z.array(z.string()),
            tools: z.array(z.string()),
            pricing_model: z.string().nullable(),
            hourly_rate: z.string().nullable(),
            min_budget: z.string().nullable(),
            regions: z.array(z.string()),
            rating: z.number(),
            review_count: z.number(),
            url: z.string(),
            website: z.string().nullable(),
            verified_agency: z.boolean().describe('True for a Verified Agency: a paid listing whose details The AI Agent Index has checked'),
          })).describe('Array of matching agencies'),
        },
        annotations: { title: 'Search AI Automation Agencies', readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
      },
      async ({ service, industry, tool, region, query, limit }) => {
        const supabase = createClient()
        let q = supabase
          .from('agencies')
          .select('name, slug, short_description, headquarters, team_size, service_tags, industry_tags, tool_specializations, pricing_model, hourly_rate_range, minimum_project_budget, regions_served, rating_avg, rating_count, website_url, listing_tier, verified_until, primary_service')
          .eq('is_active', true)
          // Read more than asked: basic listings are dropped below unless the service is their main one.
          .limit(service ? 200 : Math.min(limit ?? 10, 20))

        if (service) q = q.contains('service_tags', [service])
        if (industry) q = q.contains('industry_tags', [industry])
        if (tool) q = q.contains('tool_specializations', [tool])
        if (region) q = q.contains('regions_served', [region])
        if (query) q = q.or(`name.ilike.%${query}%,short_description.ilike.%${query}%`)

        q = q.order('rating_avg', { ascending: false })

        const { data, error } = await q
        if (error) {
          return { content: [{ type: 'text' as const, text: `Error: ${error.message}` }], isError: true }
        }

        const agencies = (data ?? [])
          .filter(a => !service || publicServices(a).includes(service))
          .slice(0, Math.min(limit ?? 10, 20))
          .map(a => ({
          name: a.name, slug: a.slug, description: a.short_description,
          headquarters: a.headquarters, team_size: a.team_size,
          services: publicServices(a), industries: a.industry_tags ?? [],
          tools: a.tool_specializations ?? [], pricing_model: a.pricing_model,
          hourly_rate: a.hourly_rate_range, min_budget: a.minimum_project_budget,
          regions: a.regions_served ?? [], rating: a.rating_avg, review_count: a.rating_count,
          url: `https://theaiagentindex.com/agencies/${a.slug}`, website: a.website_url,
          verified_agency: isVerifiedListing(a),
        }))

        const result = { count: agencies.length, agencies }
        return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], structuredContent: result }
      }
    )

    // ============================================================
    // get_agency
    // ============================================================
    server.registerTool(
      'get_agency',
      {
        title: 'Get Agency Details',
        description: 'Get full structured details for a specific AI automation agency by its slug identifier.',
        inputSchema: {
          slug: z.string().describe('The agency slug identifier e.g. taycon-ai'),
        },
        outputSchema: {
          name: z.string(), slug: z.string(), description: z.string(),
          long_description: z.string().nullable(), headquarters: z.string().nullable(),
          team_size: z.string().nullable(), company_type: z.string().nullable(),
          services: z.array(z.string()), industries: z.array(z.string()),
          tools: z.array(z.string()), pricing_model: z.string().nullable(),
          hourly_rate: z.string().nullable(), min_budget: z.string().nullable(),
          regions: z.array(z.string()), clients: z.array(z.string()),
          rating: z.number(), review_count: z.number(),
          url: z.string(), website: z.string().nullable(),
          verified_agency: z.boolean().describe('True for a Verified Agency: a paid listing whose details The AI Agent Index has checked'),
        },
        annotations: { title: 'Get Agency Details', readOnlyHint: true, idempotentHint: true, destructiveHint: false, openWorldHint: false },
      },
      async ({ slug }) => {
        const supabase = createClient()
        const { data, error } = await supabase.from('agencies').select('*').eq('slug', slug).eq('is_active', true).single()

        if (error || !data) {
          return { content: [{ type: 'text' as const, text: `Agency not found: ${slug}` }], isError: true }
        }

        const result = {
          name: data.name, slug: data.slug, description: data.short_description,
          long_description: publicLongDescription(data), headquarters: data.headquarters,
          team_size: data.team_size, company_type: data.company_type,
          services: publicServices(data), industries: data.industry_tags ?? [],
          tools: data.tool_specializations ?? [], pricing_model: data.pricing_model,
          hourly_rate: data.hourly_rate_range, min_budget: data.minimum_project_budget,
          regions: data.regions_served ?? [], clients: data.client_segments ?? [],
          rating: data.rating_avg, review_count: data.rating_count,
          url: `https://theaiagentindex.com/agencies/${data.slug}`, website: data.website_url,
          verified_agency: isVerifiedListing(data),
        }

        return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }], structuredContent: result }
      }
    )
  },
  { serverInfo: { name: 'The AI Agent Index', version: '1.0.1' } },
  { basePath: '/mcp', disableSse: true }
)

export const GET = handler
export const POST = handler

// HEAD (2026-11-24): with no HEAD export, Next runs the GET handler for HEAD and the
// MCP handler never answers it - every HEAD hung for the full 300 s and ended in a 504
// (about one a day, plus anything an uptime monitor sends). GET already answers 405
// because SSE is disabled, so HEAD now answers the same 405 at once, with no body.
// This does not change the endpoint, the transport or any tool: NO registry republish.
export function HEAD() {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } })
}

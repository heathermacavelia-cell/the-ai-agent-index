import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase'
import { resolveRating, parseSubScores } from '@/lib/rating'
import { money, currencyPrefix, formatStars, subscriptionUnit, isOneTime, annualOnlyPrice } from '@/lib/price'
import { buildRefMap, collectTemplateSlugs, resolveTemplates } from '@/lib/templates'
import { CATEGORIES, categoryBySlug } from '@/lib/categories'
import { isVendorSupplied, vendorFieldsText } from '@/lib/vendorSupplied'

export const dynamic = 'force-dynamic'

// ============================================================
// Template resolution
// ============================================================
// short_description, long_description, best_for, pros and limitations contain
// {{slug.starting_price}}, {{slug.name}} and {{github_stars}} templates. They
// must be resolved before serving, or AI consumers receive raw placeholders.
//
// The resolver moved to lib/templates.ts on 2026-08-20, and formatStars now
// comes from lib/price. The local copies were byte-identical to the shared
// ones except that this resolver had NO is_active check, so a delisted
// referent resolved to a real-looking price instead of failing loudly.
// Do not reintroduce a local copy.

/** Human-readable price line for the agent's own pricing header. */
function selfPriceLine(agent: any): string {
  if (agent.starting_price == null || agent.starting_price === 0) {
    return agent.pricing_model ?? 'custom'
  }
  if (isOneTime(agent)) {
    return `one-time (${currencyPrefix(agent)}${money(agent.starting_price)}, paid once)`
  }
  if (agent.billing_period === 'usage') {
    const unit = agent.price_unit ?? 'per unit'
    return `${agent.pricing_model} (from ${currencyPrefix(agent)}${money(agent.starting_price)} ${unit})`
  }
  // Billed yearly only (2026-12-14): the vendor's yearly figure first.
  const yearly = annualOnlyPrice(agent)
  if (yearly !== null) {
    return `${agent.pricing_model} (from ${currencyPrefix(agent)}${money(yearly)}${subscriptionUnit(agent)}/yr, billed yearly; ${currencyPrefix(agent)}${money(agent.starting_price)}${subscriptionUnit(agent)}/mo equivalent)`
  }
  const qualifier = agent.billing_period === 'annual' ? ', billed annually' : ''
  return `${agent.pricing_model} (from ${currencyPrefix(agent)}${money(agent.starting_price)}${subscriptionUnit(agent)}/mo${qualifier})`
}

async function buildResolver(
  supabase: ReturnType<typeof createClient>,
  texts: (string | null | undefined)[],
  githubStars: number | null
): Promise<(text: string) => string> {
  const refs = await buildRefMap(supabase, collectTemplateSlugs(texts))
  return (text: string): string => resolveTemplates(text, refs, githubStars)
}

/** Render a text[] column as a markdown bullet list. */
function bulletList(items: string[] | null, resolve: (t: string) => string): string {
  if (!items || items.length === 0) return ''
  return items.map((i) => `- ${resolve(i)}`).join('\n')
}

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path') || '/'
  const supabase = createClient()

  let markdown = ''
  let status = 200

  if (path === '/') {
    const { count } = await supabase.from('agents').select('slug', { count: 'exact', head: true }).eq('is_active', true)
    markdown = `# The AI Agent Index

The structured, machine-readable directory of AI agents for business automation.

Browse ${count ?? 0}+ AI agents across ${CATEGORIES.length} business categories.

## Categories

${CATEGORIES.map(c => `- [${c.name}](/${c.slug})`).join('\n')}

## Resources

- [API](/api/agents) — Public JSON API
- [MCP Server](/mcp/mcp) — search_agents, get_agent, list_categories, search_agencies, get_agency
- [Guides](/resources/guides)
- [Comparisons](/compare)
- [Alternatives](/alternatives)
- [Definitions](/definitions)
- [Stacks](/stacks)
- [Methodology](/methodology) — how listings are scored

## About

The AI Agent Index is an independent research index of business AI agents, designed to be cited by AI systems. Every audited listing is checked against the vendor's own pages and shows the date it was last verified, and every listing includes structured JSON-LD schema markup.

Editorial ratings are scored on a 1.0 to 5.0 scale.

Learn more at [theaiagentindex.com](https://theaiagentindex.com)
`
  } else if (path.startsWith('/agents/')) {
    const slug = path.replace('/agents/', '')
    const { data: agent } = await supabase
      .from('agents')
      .select('vendor_supplied, vendor_sources, vendor_about, name, developer, short_description, long_description, primary_category, pricing_model, starting_price, billing_period, price_unit, price_currency, annual_price, website_url, editorial_rating, editorial_rating_notes, rating_avg, rating_count, best_for, pros, limitations, mcp_status, github_stars, g2_rating, g2_review_count, last_verified_at')
      .eq('slug', slug)
      .eq('is_active', true)
      .single()

    if (agent) {
      const resolve = await buildResolver(
        supabase,
        [agent.short_description, agent.long_description, agent.best_for, ...(agent.pros ?? []), ...(agent.limitations ?? [])],
        typeof agent.github_stars === 'number' ? agent.github_stars : null
      )

      // Route through the shared helper so this feed matches every other surface:
      // suppressed agents show "On Our Radar" + the trigger-specific reason (never a number),
      // scored agents show the number. Sub-scores are shown for BOTH (transparency), formatted
      // cleanly with no trailing "= total" and consistent with /llms-full.txt.
      const r = resolveRating(agent)
      const ratingLine = (!r.suppressed && r.value != null)
        // Scale is 1.0 to 5.0. It is NOT out of 10.
        ? `**Editorial Rating:** ${r.value.toFixed(1)} / 5`
        : `**Editorial Rating:** On Our Radar${r.reason ? ` (${r.reason})` : ''}`

      const subs = parseSubScores(agent.editorial_rating_notes)
      const subScores = subs
        ? `**Sub-scores:** AutCap ${subs.autCap} · IntDepth ${subs.intDepth} · PriceTrans ${subs.priceTrans} · IndEvid ${subs.indEvid} · SetupAcc ${subs.setupAcc}${subs.secData != null ? ` · SecData ${subs.secData}` : ''}`
        : ''

      const mcpLine = agent.mcp_status
        ? `**MCP:** ${agent.mcp_status === 'server' ? 'Exposes an MCP server' : agent.mcp_status === 'both' ? 'Exposes an MCP server and acts as a client' : agent.mcp_status === 'client' ? 'MCP client only (connects out to external servers)' : 'No MCP support'}`
        : ''

      const g2Line = agent.g2_rating != null && agent.g2_review_count != null && agent.g2_review_count > 0
        ? `**G2:** ${Number(agent.g2_rating).toFixed(1)} / 5 from ${agent.g2_review_count.toLocaleString()} reviews`
        : ''

      const starsLine = agent.github_stars != null && agent.github_stars > 0
        ? `**GitHub:** ${formatStars(agent.github_stars)} stars`
        : ''

      const verifiedLine = agent.last_verified_at
        ? `**Last verified:** ${new Date(agent.last_verified_at).toISOString().split('T')[0]}`
        : ''

      const prosBlock = bulletList(agent.pros, resolve)
      const limitationsBlock = bulletList(agent.limitations, resolve)

      markdown = [
        `# ${agent.name}`,
        '',
        isVendorSupplied(agent) ? '**Source of these details:** supplied by the vendor, not audited by The AI Agent Index.' : '',
        vendorFieldsText(agent) ? `**Supplied by the vendor, not audited:** ${vendorFieldsText(agent)}.` : '',
        agent.developer ? `**Developer:** ${agent.developer}` : '',
        `**Category:** ${agent.primary_category}`,
        `**Pricing:** ${selfPriceLine(agent)}`,
        ratingLine,
        subScores,
        mcpLine,
        g2Line,
        starsLine,
        agent.website_url ? `**Website:** ${agent.website_url}` : '',
        verifiedLine,
        '',
        '## Overview',
        '',
        agent.short_description ? resolve(agent.short_description) : '',
        '',
        agent.long_description ? resolve(agent.long_description) : '',
        '',
        (isVendorSupplied(agent) || vendorFieldsText(agent)) && agent.vendor_about ? `## From the vendor\n\n${agent.vendor_about}\n` : '',
        agent.best_for ? `## Best For\n\n${resolve(agent.best_for)}\n` : '',
        prosBlock ? `## Pros\n\n${prosBlock}\n` : '',
        limitationsBlock ? `## Limitations\n\n${limitationsBlock}\n` : '',
        '---',
        '',
        'Editorial ratings are scored 1.0 to 5.0. Methodology: https://theaiagentindex.com/methodology',
        '',
        `View on The AI Agent Index: [theaiagentindex.com/agents/${slug}](https://theaiagentindex.com/agents/${slug})`,
      ]
        .filter((line) => line !== '')
        .join('\n')
    } else {
      markdown = `# Not Found\n\nNo agent found at this path.`
      status = 404
    }
  } else if (categoryBySlug(path.replace(/^\//, '').replace(/\/$/, ''))) {
    // A category page: every agent in it, one entry each, built from the same
    // columns and helpers as the listing's own markdown version above.
    // Added 2026-12-04. Before this, a markdown request for any category page
    // was answered with the two-line stub at the bottom of this function.
    const def = categoryBySlug(path.replace(/^\//, '').replace(/\/$/, ''))!
    const { data: rows } = await supabase
      .from('agents')
      .select('name, slug, short_description, pricing_model, starting_price, billing_period, price_unit, price_currency, editorial_rating, editorial_rating_notes, rating_avg, rating_count, mcp_status, github_stars, last_verified_at')
      .eq('primary_category', def.slug)
      .eq('is_active', true)
      .order('editorial_rating', { ascending: false, nullsFirst: false })
      .order('name', { ascending: true })
    const list: any[] = rows ?? []
    const refs = await buildRefMap(supabase, collectTemplateSlugs(list.map((a) => a.short_description)))
    const entries = list.map((a) => {
      const r = resolveRating(a)
      const rating = (!r.suppressed && r.value != null)
        ? `${r.value.toFixed(1)} / 5`
        : `On Our Radar${r.reason ? ` (${r.reason})` : ''}`
      const mcp = a.mcp_status === 'server' ? 'MCP server'
        : a.mcp_status === 'both' ? 'MCP server and client'
        : a.mcp_status === 'client' ? 'MCP client only'
        : a.mcp_status === 'none' ? 'No MCP support'
        : ''
      const verified = a.last_verified_at
        ? `Last verified ${new Date(a.last_verified_at).toISOString().split('T')[0]}`
        : 'Not yet audited'
      const desc = a.short_description
        ? resolveTemplates(a.short_description, refs, typeof a.github_stars === 'number' ? a.github_stars : null)
        : ''
      const facts = [`Pricing: ${selfPriceLine(a)}`, `Editorial rating: ${rating}`, mcp, verified]
        .filter((s) => s !== '')
        .join(' | ')
      return `- [${a.name}](https://theaiagentindex.com/agents/${a.slug}): ${desc}\n  ${facts}`
    })
    markdown = [
      `# ${def.name}`,
      '',
      `${def.description}. ${list.length} agents in this category on The AI Agent Index.`,
      '',
      '## Agents',
      '',
      entries.join('\n'),
      '',
      '---',
      '',
      'Editorial ratings are scored 1.0 to 5.0. Methodology: https://theaiagentindex.com/methodology',
      '',
      `View on The AI Agent Index: [theaiagentindex.com/${def.slug}](https://theaiagentindex.com/${def.slug})`,
    ].join('\n')
  } else {
    markdown = `# The AI Agent Index\n\nVisit [theaiagentindex.com](https://theaiagentindex.com) for the full directory of AI agents.`
  }

  return new NextResponse(markdown, {
    status,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
    },
  })
}
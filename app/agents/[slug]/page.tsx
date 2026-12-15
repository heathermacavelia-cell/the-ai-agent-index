import { createClient, createServiceClient } from '@/lib/supabase'
import { fetchAllRows } from '@/lib/fetchAllRows'
import { longDate } from '@/lib/siteStats'
import { reviewedDate } from '@/lib/checkedLabel'
import type { VendorBoxData } from '@/components/VendorListingBox'
import { EDITOR_PERSON } from '@/lib/editor'
import { canonicalPairSlug } from '@/lib/compareOrder'
import { headers } from 'next/headers'
export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const revalidate = 0
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import AgentPageClient from '@/components/AgentPageClient'
import { buildRefMap, collectTemplateSlugs, prepareLinkedText, resolveTemplates } from '@/lib/templates'
import { getEligibleBadges } from '@/lib/badges'
import AgentListingBanner from '@/components/AgentListingBanner'
import ComparisonPlacement from '@/components/ComparisonPlacement'
import PartnerTip from '@/components/PartnerTip'
import NewsletterSignup from '@/components/NewsletterSignup'
import AgencySpotlight from '@/components/AgencySpotlight'
import { displayRating } from '@/lib/rating'
import { money, displayMoney, currencyPrefix, isPercentOfSpend, isOneTime, subscriptionUnitWord, annualOnlyPrice, formatPrice } from '@/lib/price'
import { SLUG_TO_CATEGORY } from '@/lib/taxonomy'
import { getAgentTestSummary } from '@/lib/agentTests'
import { isVendorSupplied, vendorFieldsText, VENDOR_SUPPLIED_LABEL } from '@/lib/vendorSupplied'

interface Props {
  params: { slug: string }
}

// ============================================================
// Similar Agents Algorithm — Tuning Knobs
// ============================================================
const AGENT_TYPE_WEIGHT = 50
const IDF_SCALE = 6
const SAME_CATEGORY_WEIGHT = 8
const SIMILAR_AGENTS_LIMIT = 3



export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const supabase = createClient()
  const { data: agent } = await supabase
    .from('agents')
    .select('name, short_description, developer, primary_category, pricing_model, starting_price, billing_period, price_unit, price_currency, annual_price, meta_title, meta_description, updated_at, vendor_supplied, last_verified_at')
    .eq('slug', params.slug)
    .single()
  if (!agent) return {}

  const url = 'https://theaiagentindex.com/agents/' + params.slug
  const monthYear = agent.updated_at
    ? new Date(agent.updated_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Toronto' })
    : new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'America/Toronto' })

  const pricingStr = agent.starting_price != null && agent.starting_price > 0 && isOneTime(agent)
    ? `${currencyPrefix(agent)}${displayMoney(agent.starting_price)} one-time`
    : agent.starting_price != null && agent.starting_price > 0 && !isPercentOfSpend(agent)
    // The shared formatter, not a local '/mo' (2026-12-14): a usage price reads
    // "$9 per run" and a yearly-only price "$2,000/yr (...)", never "/mo".
    ? 'from ' + formatPrice(agent)
    : agent.pricing_model === 'free'
    ? 'free'
    : agent.pricing_model === 'freemium'
    ? 'freemium'
    : null

    const title = agent.meta_title
    // A vendor-supplied listing is not a review and must not be titled as one.
    ?? (isVendorSupplied(agent)
      ? `${agent.name}: Pricing, Features and Alternatives | The AI Agent Index`
      : `${agent.name} Review (2026): Pricing, Pros and Alternatives | The AI Agent Index`)

  const description = agent.meta_description
    ?? (isVendorSupplied(agent)
      ? `${agent.name}${agent.developer ? ' by ' + agent.developer : ''}: ${pricingStr ? pricingStr + ', ' : ''}features and integrations as supplied by the vendor. Not audited by The AI Agent Index. Listed ${monthYear}.`
      : pricingStr
      ? `Independent ${agent.name} review: ${pricingStr}, verified pros and limitations, and how it compares to top alternatives. Not affiliated. Updated ${monthYear}.`
      : `Independent ${agent.name} review: verified pricing, pros, limitations, and how it compares to top alternatives. Not affiliated. Updated ${monthYear}.`)

  return {
    title,
    description,
    openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
      title,
      description,
      url,
      type: 'website',
      siteName: 'The AI Agent Index',
    },
    twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'],
      card: 'summary',
      title,
      description,
    },
    alternates: { canonical: url },
  }
}

export default async function AgentPage({ params }: Props) {
  headers()
  const supabase = createClient()
  const { data: agent } = await supabase.from('agents').select('*').eq('slug', params.slug).eq('is_active', true).single()
  if (!agent) notFound()

  // Vendor box (2026-11-09): AI reads of this listing page in the last 30 days,
  // from our own traffic_logs. Any failure leaves the count out, never the page.
  let aiReads30: number | null = null
  try {
    const since = new Date(Date.now() - 30 * 86400000).toISOString()
    const svc = createServiceClient()
    const { data: readRows, error: readErr } = await fetchAllRows<{ hit_count: number; bot_name: string | null }>((from, to) =>
      svc.from('traffic_logs')
        .select('hit_count, bot_name')
        .eq('visitor_type', 'ai_crawler')
        .eq('path', '/agents/' + params.slug)
        .gte('window_start', since)
        .order('bot_name', { ascending: true })
        .order('hit_count', { ascending: true })
        .range(from, to)
    )
    if (!readErr && readRows) aiReads30 = readRows.filter(r => r.bot_name !== 'PetalBot').reduce((n, r) => n + (r.hit_count ?? 0), 0)
  } catch {
    aiReads30 = null
  }
  const vendorBox: VendorBoxData = {
    tier: agent.submitted_tier === 'managed'
      ? 'featured'
      : (agent.is_affiliate || agent.vendor_managed || agent.submitted_tier === 'legacy') ? 'fourteen' : 'standard',
    aiReads30,
    lastChecked: longDate(agent.last_verified_at),
  }

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, rating, comment, reviewer_name, created_at, updated_at, edited_at, reviewer_role, reviewer_company_size, reviewer_industry, reviewer_country, reviewer_region, usage_duration')
    .eq('agent_id', agent.id)
    .eq('is_approved', true)
    .order('updated_at', { ascending: false })

  // Pull all active agents (except current) for similar-agent scoring.
  // At ~5K listings this should move to a Supabase RPC for performance.
  const { data: candidatePool } = await supabase
    .from('agents')
    .select('id, name, slug, short_description, rating_avg, capability_tags, primary_category, agent_type, last_verified_at, vendor_supplied')
    .eq('is_active', true)
    .neq('slug', params.slug)

  const pool = candidatePool ?? []
  const currentTags: string[] = agent.capability_tags ?? []
  const currentType: string | null = agent.agent_type ?? null

  // ----- IDF computation -----
  const tagDocFrequency = new Map<string, number>()
  const allDocs = [agent, ...pool]
  for (const doc of allDocs) {
    const tags: string[] = doc.capability_tags ?? []
    const uniqueTags = new Set(tags)
    uniqueTags.forEach((t) => {
      tagDocFrequency.set(t, (tagDocFrequency.get(t) ?? 0) + 1)
    })
  }

  const totalDocs = allDocs.length
  const idfWeight = (tag: string): number => {
    const df = tagDocFrequency.get(tag) ?? 0
    return Math.log((totalDocs + 1) / (df + 1)) + 1
  }

  // ----- Score each candidate -----
  const currentTagSet = new Set(currentTags)

  const scoredCandidates = pool.map((c) => {
    const candidateTags: string[] = c.capability_tags ?? []
    const sharedTags = candidateTags.filter((t) => currentTagSet.has(t))
    const tagScore = sharedTags.reduce((sum, t) => sum + idfWeight(t), 0) * IDF_SCALE

    const sameType = (currentType !== null && c.agent_type === currentType) ? 1 : 0
    const typeScore = sameType * AGENT_TYPE_WEIGHT

    const sameCategory = c.primary_category === agent.primary_category ? 1 : 0
    const categoryScore = sameCategory * SAME_CATEGORY_WEIGHT

    const score = typeScore + tagScore + categoryScore + (c.rating_avg ?? 0)
    return {
      ...c,
      _score: score,
      _sharedTagCount: sharedTags.length,
      _sameType: sameType,
    }
  })

  // Who may appear in the Similar agents box (Heather 2026-12-09 / 12-10):
  //  - a vendor-supplied listing is never offered as a similar agent
  //  - a listing we have not audited points only at audited ones
  const similarAgents = scoredCandidates
    .filter((c) => !isVendorSupplied(c) && (!!agent.last_verified_at || !!c.last_verified_at))
    .filter((c) => c._sameType > 0 || c._sharedTagCount > 0 || c.primary_category === agent.primary_category)
    .sort((a, b) => b._score - a._score)
    .slice(0, SIMILAR_AGENTS_LIMIT)
    .map(({ id, name, slug, short_description, rating_avg, capability_tags, last_verified_at }) => ({
      id, name, slug, short_description, rating_avg, capability_tags, audited: !!last_verified_at
    }))

  // The compare links under the similar agents must point at the order the compare
  // page serves, not the order it redirects (audit 2026-11-07).
  const pairSlugs = similarAgents.flatMap((s) => [`${agent.slug}-vs-${s.slug}`, `${s.slug}-vs-${agent.slug}`])
  const { data: editorialPairs } = pairSlugs.length
    ? await supabase.from('comparisons').select('slug').in('slug', pairSlugs).eq('is_active', true)
    : { data: [] as { slug: string }[] }
  const editorialSet = new Set((editorialPairs ?? []).map((r: { slug: string }) => r.slug))
  // Automatic comparison pages exist for every pair again (Heather 2026-12-10,
  // reversing the 2026-12-07 audited-only rule), so every similar agent gets a
  // Compare link. Who may appear in the box at all is decided above.
  const similarWithCompare = similarAgents.map(({ audited, ...s }) => {
    void audited
    return { ...s, compare_slug: canonicalPairSlug(agent.slug, s.slug, editorialSet), can_compare: true }
  })

  // ----- Agent name map for internal linking -----
  // Built from the already-fetched candidatePool — no extra query needed.
  // Only include names with 4+ characters to avoid false positives on
  // short common words (e.g. "Clay", "Fin", "Ada").
  const agentNameMap: Record<string, string> = {}
  for (const c of pool) {
    if (c.name && c.name.length >= 4 && !isVendorSupplied(c)) {
      agentNameMap[c.name] = c.slug
    }
  }

  // ----- Price map for {{slug.starting_price}} template variables -----
  const textToScan = [
    agent.long_description ?? '',
    ...(agent.pros ?? []),
    ...(agent.limitations ?? []),
    agent.short_description ?? '',
  ].join(' ')
  // One lookup through the shared resolver. buildRefMap deliberately does NOT
  // filter is_active: the resolver needs to tell "delisted" from "no such
  // agent" and renders raw braces for a price it cannot stand behind. The code
  // this replaces returned the string "custom pricing" for an unknown slug -
  // that invention is how nectar-agent published a price for Brandwatch, a
  // vendor delisted 2026-05-08, for three months.
  const refs = await buildRefMap(supabase, collectTemplateSlugs([textToScan]))

 // ----- Affiliate detection -----
 // Source of truth is the is_affiliate column (backfilled for the affiliate cohort),
 // not runtime host-inference, which wrongly flagged legit subdomains
 // (e.g. oz.anyreach.ai vs favicon_domain anyreach.ai) as affiliate.
 const isAffiliate = agent.is_affiliate ?? false
  // ----- Related content queries -----
  // 1. This agent's own alternatives page (if one exists)
  const { data: ownAlternatives } = await supabase
    .from('alternatives')
    .select('slug, title')
    .eq('agent_slug', params.slug)
    .eq('is_active', true)
    .maybeSingle()

  // 1b. Is this agent in at least one live stack? The sidebar "Agent Stacks" card
  // only shows when it is, so crawlers are not sent to an empty
  // /stacks?agent= page (Bing Site Scan, 2026-10-23: 35 of 421 agents are in a stack).
  const { data: agentStackLinks } = await supabase
    .from('stack_agents')
    .select('stack_id')
    .eq('agent_slug', params.slug)
  const agentStackIds = (agentStackLinks ?? []).map((sa: { stack_id: string }) => sa.stack_id)
  let hasStacks = false
  if (agentStackIds.length > 0) {
    const { count: liveStackCount } = await supabase
      .from('stacks')
      .select('id', { count: 'exact', head: true })
      .in('id', agentStackIds)
      .eq('is_active', true)
      .eq('is_approved', true)
    hasStacks = (liveStackCount ?? 0) > 0
  }

  // 2. Guides that belong to this agent's category
  const { data: relatedGuides } = await supabase
    .from('guides')
    .select('slug, title')
    .eq('primary_category', agent.primary_category)
    .eq('is_active', true)
    .order('title')

  // 3. Integration hub pages (/integrations/{slug}), so an integration chip can link
  // to the page listing every agent that works with that app. Matching is by EXACT
  // name - the same rule the hub page itself uses (.contains) - so a chip only ever
  // links to a hub that actually lists this agent. Added 2026-10-17.
  const { data: integrationHubs } = await supabase
    .from('integrations')
    .select('slug, name')
    .eq('is_active', true)
  const integrationHubMap: Record<string, string> = {}
  for (const h of integrationHubs ?? []) integrationHubMap[h.name] = h.slug

 // ----- JSON-LD -----
 // Suppression + display value come from the shared helper (same as every other surface).
 // editorialForLd is null exactly when the agent is On Our Radar, so guarding on it also
 // guarantees we never emit an editorial rating for a suppressed agent.
 const editorialForLd = displayRating(agent)
 const additionalProperties: Array<{ '@type': string; name: string; value: string | number }> = []
  if (agent.agent_type) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'agentType', value: agent.agent_type })
  }
  if (editorialForLd != null) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'editorialRating', value: editorialForLd })
  }
  if (isVendorSupplied(agent)) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'dataSource', value: VENDOR_SUPPLIED_LABEL })
  }
  if (vendorFieldsText(agent)) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'suppliedByVendorNotAudited', value: vendorFieldsText(agent) })
  }
  if (agent.pricing_model) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'pricingModel', value: agent.pricing_model })
  }
  if (agent.deployment_method && Array.isArray(agent.deployment_method) && agent.deployment_method.length > 0) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'deploymentMethod', value: agent.deployment_method.join(', ') })
  }
  if (agent.autonomous_rate) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'autonomousRate', value: agent.autonomous_rate })
  }
  if (agent.pricing_transparency) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'pricingTransparency', value: agent.pricing_transparency })
  }
  if (agent.contract_type) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'contractType', value: agent.contract_type })
  }
  if (agent.data_training) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'dataTraining', value: agent.data_training })
  }
  if (agent.human_in_loop) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'humanInLoop', value: agent.human_in_loop })
  }
  if (agent.mcp_status) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'mcpRole', value: agent.mcp_status })
  }
  if (agent.supported_languages && Array.isArray(agent.supported_languages) && agent.supported_languages.length > 0) {
    additionalProperties.push({ '@type': 'PropertyValue', name: 'supportedLanguages', value: agent.supported_languages.join(', ') })
  }

  // ----- Offers: only with an honest price -----
  // priceNum is the narrowed, non-null price. Every price-shaped value below hangs
  // off it, so nothing here can be reached with a null.
  //
  // money() throws on null BY DESIGN. It is a formatter, not a guard: returning ''
  // would publish price:"" into JSON-LD, and wrong data is worse than no data.
  // On 2026-07-30 an unguarded priceSpecification built ABOVE the price gate 500'd
  // every custom-priced listing page in production. Do not hoist a money() call
  // back out of this narrowing, and do not make money() null-tolerant.
  const priceNum: number | null =
    typeof agent.starting_price === 'number' && agent.starting_price > 0 && !isPercentOfSpend(agent)
      ? agent.starting_price
      : null

  // Currency for structured data, stored per row, defaulting to USD.
  // NOTE: the VISIBLE price tile still renders a hardcoded "$" from lib/price.ts.
  // These two do not agree on a non-USD row. Do not assume they do.
  const priceCurrency: string = agent.price_currency ?? 'USD'

  // priceSpecification, built honestly per billing model:
  //   annual  -> recurring monthly rate, annual commitment (P1Y)
  //   monthly -> recurring month-to-month rate (P1M)
  //   null    -> unclassified; treated as month-to-month (unchanged behavior)
  //   usage   -> per-unit price (e.g. per minute / per resolution). NOT a recurring
  //              monthly charge, so take the unit from price_unit and OMIT
  //              billingDuration/billingIncrement, which only apply to subscriptions.
  //   one-time -> a single payment (added 2026-11-22). A plain Offer price is
  //              already a one-off price in schema.org, so no priceSpecification.
  //   annual_price -> billed yearly only (2026-12-14): the vendor's yearly figure,
  //              P1Y, "per year". Set only when annualOnlyPrice() accepts the row.
  const yearlyNum: number | null = priceNum === null ? null : annualOnlyPrice(agent)
  const priceSpecification = priceNum === null || isOneTime(agent)
    ? undefined
    : yearlyNum !== null
    ? {
        '@type': 'UnitPriceSpecification',
        price: money(yearlyNum),
        priceCurrency,
        billingDuration: 'P1Y',
        billingIncrement: 1,
        unitText: (subscriptionUnitWord(agent) ? 'per ' + subscriptionUnitWord(agent) + ', ' : '') + 'per year, billed yearly',
      }
    : agent.billing_period === 'usage'
    ? {
        '@type': 'UnitPriceSpecification',
        price: money(priceNum),
        priceCurrency,
        unitText: agent.price_unit ?? 'per unit',
      }
    : {
        '@type': 'UnitPriceSpecification',
        price: money(priceNum),
        priceCurrency,
        billingDuration: agent.billing_period === 'annual' ? 'P1Y' : 'P1M',
        billingIncrement: 1,
        // The per-entity unit goes first (todo A76, 2026-11-27): Deel's $49 is
        // "per contractor, per month", not a flat monthly price.
        unitText: (subscriptionUnitWord(agent) ? 'per ' + subscriptionUnitWord(agent) + ', ' : '')
          + (agent.billing_period === 'annual'
            ? 'per month, annual commitment'
            : 'per month, month-to-month'),
      }

      const offers = priceNum !== null
    ? {
        '@type': 'Offer',
        price: money(yearlyNum ?? priceNum),
        priceCurrency,
        priceSpecification,
      }
    : agent.pricing_model === 'free' || agent.starting_price === 0
    // A $0 starting price means a free plan exists (freemium rows such as mem0),
    // so tell search engines the entry price is 0, the same "Free" the price tile
    // shows. Paid tiers above it are not described here (2026-11-22).
    ? { '@type': 'Offer', price: '0', priceCurrency }
    : undefined

  // ----- Reviews -----
  const userReviews = (reviews ?? []).map((r) => ({
    '@type': 'Review',
    author: { '@type': 'Person', name: r.reviewer_name },
    reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 },
    reviewBody: r.comment ?? '',
    datePublished: r.created_at,
    dateModified: r.updated_at ?? r.created_at,
  }))

  const editorialReview = (editorialForLd != null)
    ? {
        '@type': 'Review',
        author: EDITOR_PERSON,
        reviewRating: { '@type': 'Rating', ratingValue: editorialForLd, bestRating: 5, worstRating: 1 },
        reviewBody: agent.short_description ?? undefined,
        datePublished: agent.created_at ?? undefined,
        dateModified: agent.updated_at ?? agent.created_at ?? undefined,
      }
    : null

  const allReviews = editorialReview ? [editorialReview, ...userReviews] : userReviews

  // aggregateRating represents USER reviews only (Google requires it be user-sourced). Our
  // editorial score lives separately in editorialReview above and is NEVER folded in here.
  const communityCount = agent.rating_count > 0 ? agent.rating_count : userReviews.length
  const communityAvg = agent.rating_avg > 0
    ? agent.rating_avg
    : (userReviews.length > 0
        ? Math.round((userReviews.reduce((s, r) => s + (r.reviewRating?.ratingValue ?? 0), 0) / userReviews.length) * 10) / 10
        : 0)
  const aggregateRating = communityCount > 0 && communityAvg > 0
    ? {
        '@type': 'AggregateRating',
        ratingValue: communityAvg,
        reviewCount: communityCount,
        bestRating: 5,
        worstRating: 1,
      }
    : undefined

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: agent.name,
    description: agent.short_description,
    // Google expects a schema.org application type here, not our category slug.
    applicationCategory: agent.primary_category === 'ai-coding-agents' ? 'DeveloperApplication' : 'BusinessApplication',
    // "Web" only when the product actually runs in a browser (web app, cloud-hosted, or a
    // browser extension). Desktop/IDE/CLI/API-only products omit it - we do not know their OS.
    ...(((agent.deployment_method ?? []) as string[]).some((m) => ['web', 'cloud', 'browser-extension'].includes(m))
      ? { operatingSystem: 'Web' }
      : {}),
    datePublished: agent.created_at ?? undefined,
    dateModified: agent.updated_at ?? agent.created_at ?? undefined,
    offers,
    url: agent.website_url ?? '',
    author: agent.developer ? { '@type': 'Organization', name: agent.developer } : undefined,
    sameAs: agent.same_as_urls?.length ? agent.same_as_urls : undefined,
    additionalProperty: additionalProperties.length > 0 ? additionalProperties : undefined,
    aggregateRating,
    review: allReviews.length > 0 ? allReviews : undefined,
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {/* BreadcrumbList (SEO 2026-11-07): the visible Home / Category / Agent trail,
          so Google can show the category path in the result instead of the bare URL. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://theaiagentindex.com/' },
          { '@type': 'ListItem', position: 2, name: SLUG_TO_CATEGORY[agent.primary_category] ?? agent.primary_category, item: 'https://theaiagentindex.com/' + agent.primary_category },
          { '@type': 'ListItem', position: 3, name: agent.name, item: 'https://theaiagentindex.com/agents/' + agent.slug },
        ],
      }) }} />
      {/* WebPage.lastReviewed = the Toronto date of last_verified_at, the same day the cards
          and the "Verified" tile show. Only on rows we have actually checked (2026-11-16). */}
      {reviewedDate(agent.last_verified_at) && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          url: 'https://theaiagentindex.com/agents/' + agent.slug,
          name: agent.name,
          lastReviewed: reviewedDate(agent.last_verified_at),
        }) }} />
      )}
      {/* The category sponsor's strip. On a listing with its own banner it shows only for a
          paying sponsor, never for an affiliate one (Heather 2026-12-05); the component decides. */}
      {!(agent.is_featured && agent.featured_hook) ? (
        <div className="hp-wrap" style={{ paddingTop: '1.5rem' }}>
          <AgentListingBanner categorySlug={agent.primary_category} currentAgentSlug={params.slug} />
        </div>
      ) : (
        <AgentListingBanner categorySlug={agent.primary_category} currentAgentSlug={params.slug} hostHasOwnBanner />
      )}
      <AgentPageClient
        /* submitter_email is private and was serialised into the public HTML
           until 2026-09-21c. The client never reads it. */
        agent={{
          ...agent,
          submitter_email: null,
          contact_email: null,
          // Not read by the listing page (2026-11-12). search_text is a hidden
          // keyword field for our own site search (which reads the database),
          // and it is not kept in step with the listing, so a stale phrase in it
          // must never reach the page source where AI crawlers read it.
          // use_cases and output_type are not rendered here either.
          search_text: null,
          use_cases: null,
          output_type: null,
          // Plain resolved copies, so no raw {{...}} is serialised into the
          // RSC payload (2026-10-02, B48). The rendered, linked versions come
          // from `prepared` below.
          long_description: agent.long_description ? resolveTemplates(agent.long_description, refs, agent.github_stars) : agent.long_description,
          pros: Array.isArray(agent.pros) ? agent.pros.map((t: string) => resolveTemplates(t, refs, agent.github_stars)) : agent.pros,
          limitations: Array.isArray(agent.limitations) ? agent.limitations.map((t: string) => resolveTemplates(t, refs, agent.github_stars)) : agent.limitations,
        }}
        prepared={{
          longDescription: prepareLinkedText(agent.long_description, refs, agent.github_stars),
          pros: (agent.pros ?? []).map((t: string) => prepareLinkedText(t, refs, agent.github_stars)),
          limitations: (agent.limitations ?? []).map((t: string) => prepareLinkedText(t, refs, agent.github_stars)),
        }}
        earnedBadges={(await getEligibleBadges(agent)).map(b => ({ type: b.type, label: b.label }))}
        initialReviews={reviews ?? []}
        similarAgents={similarWithCompare}
        hasStacks={hasStacks}
        relatedContent={{
          ownAlternatives: ownAlternatives ?? null,
          guides: relatedGuides ?? [],
        }}
        agentNameMap={agentNameMap}
        integrationHubMap={integrationHubMap}
        isAffiliate={isAffiliate}
        vendorBox={vendorBox}
        testSummary={getAgentTestSummary(params.slug)}
        leftColumnExtras={<>
          <ComparisonPlacement categorySlug={agent.primary_category} currentAgentSlug={params.slug} />
          <PartnerTip place="listing" slug={params.slug} flush />
        </>}
      />
      <div className="hp-wrap" style={{ paddingBottom: '2rem' }}>
        <AgencySpotlight categorySlug={agent.primary_category} agentSlugs={[params.slug]} />
      </div>
      <div className="hp-wrap" style={{ paddingBottom: '3rem' }}>
        <NewsletterSignup sourcePage={'/agents/' + params.slug} sourceType="agent" />
      </div>
    </>
  )
}
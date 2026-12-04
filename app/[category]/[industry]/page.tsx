import Link from 'next/link'
import { notFound } from 'next/navigation'
import { fetchAgentsByCategoryAndIndustry } from '@/lib/supabase'
import { PRIMARY_CATEGORIES, INDUSTRY_TAGS, CATEGORY_SLUGS, INDUSTRY_SLUGS } from '@/lib/taxonomy'
import { getCategoryFromSlug, getIndustryFromSlug, getIndustrySlug } from '@/lib/utils'
import { CATEGORIES } from '@/lib/categories'
import CategoryPageClient from '@/components/CategoryPageClient'
import { createClient } from '@/lib/supabase'
import { longDate } from '@/lib/siteStats'
import { FilterPills } from '@/components/FilterPills'
import type { Metadata } from 'next'
import { pageOpenGraph } from '@/lib/og'
export const revalidate = 3600

type Props = {
  params: { category: string; industry: string }
}

// All three come from the category registry (lib/categories.ts).
const CATEGORY_VERBS: Record<string, string> = Object.fromEntries(CATEGORIES.map(c => [c.slug, c.verbs]))
const CATEGORY_SHORT: Record<string, string> = Object.fromEntries(CATEGORIES.map(c => [c.slug, c.lower]))
const CATEGORY_TITLE_SHORT: Record<string, string> = Object.fromEntries(CATEGORIES.map(c => [c.slug, c.titleShort]))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const categoryLabel = getCategoryFromSlug(params.category)
  const industryLabel = getIndustryFromSlug(params.industry)
  if (!categoryLabel || !industryLabel) return {}
  const year = new Date().getFullYear()
  const shortCat = CATEGORY_SHORT[params.category] ?? categoryLabel.toLowerCase()
  const titleCat = CATEGORY_TITLE_SHORT[params.category] ?? categoryLabel
  // A page with no agents has nothing to rank and nothing true to say, so it
  // asks not to be indexed. It becomes indexable again on its own the moment
  // one agent carries the tag. Added 2026-09-12.
  const agents = await fetchAgentsByCategoryAndIndustry(params.category, params.industry)
  const title = 'Top ' + titleCat + ' for ' + industryLabel + ' (' + year + ')'
  const description = 'Compare the best ' + shortCat + ' for ' + industryLabel + '. Structured data on pricing, capabilities, integrations, and deployment for every agent.'
  const pagePath = '/' + params.category + '/' + params.industry
  return {
    title,
    description,
    alternates: { canonical: 'https://theaiagentindex.com' + pagePath },
    openGraph: pageOpenGraph(title, description, pagePath),
    ...(agents.length === 0 ? { robots: { index: false, follow: true } } : {}),
  }
}

export default async function CategoryIndustryPage({ params }: Props) {
  const categoryLabel = getCategoryFromSlug(params.category)
  const industryLabel = getIndustryFromSlug(params.industry)
  if (!categoryLabel || !industryLabel) notFound()

    const agents = await fetchAgentsByCategoryAndIndustry(params.category, params.industry)
  const year = new Date().getFullYear()
  const freeCount = agents.filter((a) => a.pricing_model === 'free' || a.pricing_model === 'freemium').length
  const shortCat = CATEGORY_SHORT[params.category] ?? categoryLabel.toLowerCase()
  const verb = CATEGORY_VERBS[params.category] ?? 'automate workflows'
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://theaiagentindex.com'

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Best ' + categoryLabel + ' for ' + industryLabel + ' (' + year + ')',
    description: 'Ranked list of the best ' + shortCat + ' for ' + industryLabel + ' businesses.',
    url: siteUrl + '/' + params.category + '/' + params.industry,
    numberOfItems: agents.length,
    itemListElement: agents.map((agent, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: agent.name,
      url: siteUrl + '/agents/' + agent.slug,
      description: agent.short_description,
    })),
  }

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What are the best ' + shortCat + ' for ' + industryLabel + '?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: agents.length > 0
            ? 'The top ' + shortCat + ' for ' + industryLabel + ' include ' + agents.slice(0, 3).map(a => a.name).join(', ') + '. These agents are ranked by our editorial rating.'
            : 'The AI Agent Index tracks the best ' + shortCat + ' for ' + industryLabel + '. Check back as new agents are added regularly.',
        },
      },
      {
        '@type': 'Question',
        name: 'How do I choose an AI agent for ' + industryLabel + '?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'When evaluating ' + shortCat + ' for ' + industryLabel + ', consider: pricing model (free vs subscription vs usage-based), deployment difficulty (easy vs complex), key integrations with your existing stack, and whether the agent specialises in ' + industryLabel + ' workflows. The AI Agent Index provides structured data on all of these dimensions for every listed agent.',
        },
      },
      {
        '@type': 'Question',
        name: 'Are there free AI agents for ' + industryLabel + '?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: freeCount > 0
            ? 'Yes. ' + freeCount + ' of the ' + agents.length + ' ' + shortCat + ' listed for ' + industryLabel + ' have a free or freemium plan.'
            : 'None of the ' + agents.length + ' ' + shortCat + ' listed for ' + industryLabel + ' has a free or freemium plan.',
        },
      },
    ],
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: categoryLabel, item: siteUrl + '/' + params.category },
      { '@type': 'ListItem', position: 3, name: industryLabel, item: siteUrl + '/' + params.category + '/' + params.industry },
    ],
  }

  // Same fields as the category page, so these cards match it: logo, rating, price.
  const { data: cardRows } = await createClient()
    .from('agents')
    .select('id, slug, name, developer, website_url, favicon_domain, logo_url, last_verified_at, mcp_status, short_description, best_for, primary_category, agent_type, capability_tags, industry_tags, customer_segment, pricing_model, starting_price, billing_period, price_unit, price_currency, editorial_rating, editorial_rating_notes, rating_avg, rating_count, is_featured, mcp_compatible')
    .eq('is_active', true)
    .eq('primary_category', params.category)
    .contains('industry_tags', [params.industry])
  const cardAgents = cardRows ?? agents
  // Industry pills: only the industries that at least one agent in THIS
  // category carries, so no pill leads to an empty page (2026-12-04; before
  // this every category offered all of them). The industry being viewed is
  // always kept so its pill can show as selected. If the read fails, fall back
  // to the full list rather than showing none.
  const { data: tagRows } = await createClient()
    .from('agents')
    .select('industry_tags')
    .eq('is_active', true)
    .eq('primary_category', params.category)
  const usedIndustrySlugs = new Set<string>()
  for (const row of (tagRows ?? []) as { industry_tags: string[] | null }[]) {
    for (const tag of row.industry_tags ?? []) usedIndustrySlugs.add(String(tag).toLowerCase())
  }
  const allIndustries = INDUSTRY_TAGS as unknown as string[]
  const pillIndustries = tagRows
    ? allIndustries.filter((ind) => {
        const slug = getIndustrySlug(ind)
        return usedIndustrySlugs.has(slug) || slug === params.industry
      })
    : allIndustries
  const newestVerified = agents.reduce<string | null>((max, a) => {
    const v = (a as { last_verified_at?: string | null }).last_verified_at ?? null
    return v && (!max || v > max) ? v : max
  }, null)
  return (
    <>
      {/* An empty page used to publish a list of zero items and an FAQ saying
          "Yes, several agents offer free or freemium plans suitable for X
          teams" for an industry with no agents at all. Both are claims and on
          an empty page both are false. Breadcrumbs are true either way.
          Found in the 2026-09-12 GSC audit, open since 2026-07-29. */}
      {agents.length > 0 && (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        </>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="hp-wrap" style={{ paddingBlock: '2rem 5rem' }}>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#6B7280', marginBottom: '2rem' }}>
          <Link href="/" style={{ color: '#6B7280', textDecoration: 'none' }}>Home</Link>
          <span style={{ color: '#D1D5DB' }}>/</span>
          <Link href={'/' + params.category} style={{ color: '#6B7280', textDecoration: 'none' }}>{categoryLabel}</Link>
          <span style={{ color: '#D1D5DB' }}>/</span>
          <span style={{ color: '#111827' }}>{industryLabel}</span>
        </nav>

        <div style={{ marginBottom: '2.5rem' }}>
          <h1 className="cp-h1" style={{ marginBottom: '1rem' }}>
            Best {categoryLabel} for {industryLabel} ({year})
          </h1>
          <p style={{ color: '#4B5563', fontSize: '1.0625rem', lineHeight: 1.7, maxWidth: '820px', marginBottom: '1rem' }}>
            We track and rank the best {shortCat} built for {industryLabel} businesses. Every agent below is evaluated on pricing, deployment complexity, integrations, and capability depth, so you can choose the right tool to {verb} in {industryLabel}.
          </p>
          <p style={{ color: '#6B7280', fontSize: '0.9375rem' }}>
            {agents.length} agent{agents.length === 1 ? '' : 's'} indexed
            {newestVerified && (
              <span style={{ marginLeft: '0.5rem', color: '#6B7280' }}>· Updated {longDate(newestVerified)}</span>
            )}
          </p>
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <FilterPills
            categorySlug={params.category}
            industries={pillIndustries}
            activeIndustrySlug={params.industry}
          />
        </div>

        {agents.length === 0 ? (
          <div style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '3rem', textAlign: 'center' }}>
            <p style={{ color: '#6B7280', marginBottom: '1rem' }}>No agents indexed for this category and industry yet.</p>
            <Link href={'/' + params.category} style={{ color: '#2563EB', fontSize: '0.9375rem' }}>
              Browse all {categoryLabel} →
            </Link>
          </div>
        ) : (
          <div className="cp" style={{ background: 'transparent' }}><CategoryPageClient agents={cardAgents as never} /></div>
        )}

        <div style={{ marginTop: '4rem', borderTop: '1px solid #E5E7EB', paddingTop: '3rem', maxWidth: '820px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1.5rem' }}>
            Frequently asked questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h3 style={{ fontWeight: 600, color: '#111827', marginBottom: '0.5rem', fontSize: '1rem' }}>
                What are the best {shortCat} for {industryLabel}?
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.9375rem', lineHeight: 1.7 }}>
                {agents.length > 0
                  ? 'Based on our index, the top ' + shortCat + ' for ' + industryLabel + ' are ' + agents.slice(0, 3).map(a => a.name).join(', ') + '. These are ranked by our editorial rating, across ' + agents.length + ' indexed agents.'
                  : 'The AI Agent Index tracks ' + shortCat + ' for ' + industryLabel + '. Check back as new agents are added regularly.'}
              </p>
            </div>
            <div>
              <h3 style={{ fontWeight: 600, color: '#111827', marginBottom: '0.5rem', fontSize: '1rem' }}>
                How do I choose an AI agent for {industryLabel}?
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.9375rem', lineHeight: 1.7 }}>
                When evaluating {shortCat} for {industryLabel}, consider pricing model (free vs subscription vs usage-based), deployment difficulty, integrations with your existing stack, and whether the agent specialises in {industryLabel} workflows. Every agent on this page includes structured data on all of these dimensions.
              </p>
            </div>
            <div>
              <h3 style={{ fontWeight: 600, color: '#111827', marginBottom: '0.5rem', fontSize: '1rem' }}>
                Are there free AI agents for {industryLabel}?
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.9375rem', lineHeight: 1.7 }}>
                {freeCount > 0 ? 'Yes. ' + freeCount + ' of the ' + agents.length + ' ' + shortCat + ' listed here have a free or freemium plan. Sort by price above to see them first, or browse the full ' : 'None of the ' + agents.length + ' ' + shortCat + ' listed here has a free or freemium plan. Browse the full '}<Link href={'/' + params.category} style={{ color: '#2563EB' }}>{categoryLabel}</Link> index.
              </p>
            </div>
          </div>
        </div>

      </div>
    </>
  )
}

export async function generateStaticParams() {
  const params: { category: string; industry: string }[] = []
  for (const category of PRIMARY_CATEGORIES) {
    const categorySlug = CATEGORY_SLUGS[category]
    for (const industry of INDUSTRY_TAGS) {
      const industrySlug = INDUSTRY_SLUGS[industry]
      params.push({ category: categorySlug, industry: industrySlug })
    }
  }
  return params
}
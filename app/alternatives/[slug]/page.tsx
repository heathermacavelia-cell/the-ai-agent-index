import { addNameAliases } from '@/lib/nameAliases'
import { trustLine } from '@/lib/trustLine'
import { auditYear, withAuditYear } from '@/lib/titleYear'
import { categoryLower } from '@/lib/categories'
import { EDITOR_PERSON } from '@/lib/editor'
import { createClient } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { cache } from 'react'
import AgentLogo from '@/components/AgentLogo'
import AutoLinkedText from '@/components/AutoLinkedText'
export const dynamic = 'force-dynamic'
import { formatCardPrice, priceCaption } from '@/lib/price'
import { buildRefMap, collectTemplateSlugs, linkedSlugs, resolveTemplates, segmentNameTemplates } from '@/lib/templates'
import NewsletterSignup from '@/components/NewsletterSignup'
import RelatedGuides from '@/components/RelatedGuides'
import AgencySpotlight from '@/components/AgencySpotlight'
import { resolveRating } from '@/lib/rating'

interface Props {
  params: { slug: string }
}



// Template resolution moved to lib/templates.ts on 2026-08-20. The local copy
// removed here supported one variable the shared resolver does not:
// {{slug.pricing_model}}. It was measured across agents, alternatives,
// categories and comparisons on 2026-08-20 and used ZERO times, so it was
// dropped rather than ported. Do not re-add it from the old code.
//
// A local collectTemplateSlugs also lived here and shadowed the shared one of
// the same name. Import it; do not redefine it.

/** Auto-linking is switched off for a field by handing it an empty name map. */
const NO_AUTO_LINKS: Record<string, string> = {}

const getPageData = cache(async (slug: string) => {
  const supabase = createClient()

  const { data: alt } = await supabase
    .from('alternatives')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single()

  if (!alt) return null
  // The heading, breadcrumb and JSON-LD all read alt.title: its year is the audit year (2027-01-01).
  alt.title = withAuditYear(alt.title, alt.last_audited_at)

  const { data: mainAgent } = await supabase
    .from('agents')
    .select('*')
    .eq('slug', alt.agent_slug)
    .eq('is_active', true)
    .single()

  if (!mainAgent) return null

  let alternatives: any[] = []

  if (alt.agent_slugs && alt.agent_slugs.length > 0) {
    const { data: explicitAgents } = await supabase
      .from('agents')
      .select('*')
      .in('slug', alt.agent_slugs)
      .eq('is_active', true)

    const slugOrder = new Map(
      (alt.agent_slugs as string[]).map((s: string, i: number) => [s, i])
    )
    alternatives = (explicitAgents ?? [])
      .sort((a: any, b: any) => (slugOrder.get(a.slug) ?? 99) - (slugOrder.get(b.slug) ?? 99))
      .map((a: any) => ({
        ...a,
        isSameUseCase: Boolean(mainAgent.agent_type) && a.agent_type === mainAgent.agent_type,
      }))
  } else {
    const categories: string[] = (alt.categories && alt.categories.length > 0)
      ? alt.categories
      : [alt.category]

    let poolQuery = supabase
      .from('agents')
      .select('*')
      .in('primary_category', categories)
      .eq('is_active', true)
      .neq('slug', alt.agent_slug)
      .order('editorial_rating', { ascending: false, nullsFirst: false })
      .order('rating_avg', { ascending: false })
      .limit(50)

    if (alt.filter_tags && alt.filter_tags.length > 0) {
      poolQuery = poolQuery.contains('capability_tags', alt.filter_tags)
    }

    const { data: candidatePool } = await poolQuery
    const mainType = mainAgent.agent_type ?? null

    const ranked = (candidatePool ?? [])
      .map((a: any) => ({
        ...a,
        isSameUseCase: Boolean(mainType) && a.agent_type === mainType,
      }))
      .sort((a: any, b: any) => {
        if (a.isSameUseCase && !b.isSameUseCase) return -1
        if (!a.isSameUseCase && b.isSameUseCase) return 1
        const aEr = a.editorial_rating ?? -1
        const bEr = b.editorial_rating ?? -1
        if (aEr !== bEr) return bEr - aEr
        return (b.rating_avg ?? 0) - (a.rating_avg ?? 0)
      })

    alternatives = ranked.slice(0, 9)
  }

  // ----- Price map for template variables -----
  // Seed from agents we already have, then fetch any slug referenced in the
  // copy that is not among them. Without this second lookup, a competitor
  // named in the editorial content but absent from agent_slugs renders as a
  // literal "{{slug.starting_price}}" on the page and in the JSON-LD.
  // One lookup for every slug referenced by any template in the editorial copy.
  // buildRefMap deliberately does NOT filter is_active: the shared resolver needs
  // to tell "delisted" apart from "no such agent", and renders raw braces for a
  // price it cannot stand behind rather than inventing one.
  const refs = await buildRefMap(supabase, collectTemplateSlugs([alt.content, alt.intro, alt.why_look]))

  const { data: ringPool } = await supabase
    .from('alternatives')
    .select('slug, title, category, last_audited_at')
    .eq('is_active', true)

  const ringSorted = (ringPool ?? []).map((r: any) => ({ ...r, title: withAuditYear(r.title, r.last_audited_at) })).sort((a: any, b: any) => {
    if (a.category !== b.category) return String(a.category).localeCompare(String(b.category))
    return String(a.slug).localeCompare(String(b.slug))
  })

  const ringLen = ringSorted.length
  const currentIdx = ringSorted.findIndex((r: any) => r.slug === slug)
  const ringPicks: any[] = []
  if (currentIdx !== -1 && ringLen > 1) {
    const pickCount = Math.min(8, ringLen - 1)
    for (let k = 1; k <= pickCount; k++) {
      ringPicks.push(ringSorted[(currentIdx + k) % ringLen])
    }
  }

  const ringSameCat = ringPicks.filter((r: any) => r.category === alt.category)
  const ringOtherCat = ringPicks.filter((r: any) => r.category !== alt.category)
  const relatedAlts = [...ringSameCat, ...ringOtherCat]

  // Agent name map for auto-linking content
  const { data: allAgents } = await supabase
    .from('agents')
    .select('name, slug')
    .eq('is_active', true)

  const agentNameMap: Record<string, string> = {}
  for (const a of (allAgents ?? [])) {
    if (a.name && a.name.length >= 4) {
      agentNameMap[a.name] = a.slug
    }
  }
  // Old names still link after a rename ('Cursor' -> Grok Build).
  addNameAliases(agentNameMap)

  // Resolve templates once, here, so every consumer below (page copy, visible
  // FAQ, and all three JSON-LD blocks) uses the same processed strings.
  // The author-linked test MUST run on the RAW field. After resolution there are
  // no braces left, so testing the processed string would silently never fire.
  // It keys on {{slug.name}} ONLY. A price or stars template says nothing about
  // link intent, and gating on any template would have stripped auto-linking
  // from 354 fields catalog-wide on the day it shipped (measured 2026-08-20).
  const contentAuthorLinked = linkedSlugs(alt.content).length > 0
  const introAuthorLinked = linkedSlugs(alt.intro).length > 0
  const whyLookAuthorLinked = linkedSlugs(alt.why_look).length > 0

  // PLAIN forms. The meta description and all three JSON-LD blocks use these
  // and must NEVER see a brace, so names resolve to bare text exactly as
  // before. Do not point JSON-LD at the linked forms below.
  const processedContent = alt.content ? resolveTemplates(alt.content, refs) : null
  const processedIntro = resolveTemplates(alt.intro, refs)
  const processedWhyLook = resolveTemplates(alt.why_look, refs)

  // LINKED forms, for the visible page only. Prices and stars resolve;
  // {{slug.name}} survives so AutoLinkedText can render it as an anchor. Safe
  // to compute unconditionally - on a field with no templates resolveTemplates
  // returns the input untouched.
  const KEEP = { keepNameTemplates: true }
  const linkedContent = alt.content ? resolveTemplates(alt.content, refs, undefined, KEEP) : null
  const linkedIntro = resolveTemplates(alt.intro, refs, undefined, KEEP)
  const linkedWhyLook = resolveTemplates(alt.why_look, refs, undefined, KEEP)

  return {
    alt,
    mainAgent,
    alternatives,
    relatedAlts,
    agentNameMap,
    refs,
    processedContent,
    processedIntro,
    processedWhyLook,
    linkedContent,
    linkedIntro,
    linkedWhyLook,
    contentAuthorLinked,
    introAuthorLinked,
    whyLookAuthorLinked,
  }
})

function buildMetaTitle(mainAgentName: string, alternatives: any[], auditedAt: string | null): string {
  const year = auditYear(auditedAt) ?? new Date().getFullYear()
  const base = `Best ${mainAgentName} Alternatives (${year})`
  const names = alternatives.map(a => a.name)

  const tryWith = (count: number) => {
    if (count === 0) return base
    return `${base}: ${names.slice(0, count).join(', ')} & More`
  }

  for (const count of [3, 2, 1, 0]) {
    const candidate = tryWith(count)
    if (candidate.length <= 60) return candidate
  }
  return base
}

function buildMetaDescription(mainAgentName: string, alternatives: any[]): string {
  const total = alternatives.length
  const top3 = alternatives.slice(0, 3).map(a => a.name).join(', ')
  const top2 = alternatives.slice(0, 2).map(a => a.name).join(', ')
  const remaining3 = Math.max(0, total - 3)
  const remaining2 = Math.max(0, total - 2)

  const candidates = [
    `Compare ${mainAgentName} alternatives: ${top3}, and ${remaining3} more. Pricing, capabilities, and editorial ratings. Independently researched.`,
    `Compare ${mainAgentName} alternatives: ${top2}, and ${remaining2} more. Pricing and editorial ratings. Independently researched.`,
    `Compare top ${mainAgentName} alternatives. Pricing, capabilities, and editorial ratings. Independently researched.`,
    `Compare top ${mainAgentName} alternatives. Editorial ratings. Independently researched.`,
  ]

  for (const c of candidates) {
    if (c.length <= 160) return c
  }
  return candidates[candidates.length - 1]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getPageData(params.slug)
  if (!data) return {}

  const { alt, mainAgent, alternatives } = data

  const metaTitle = withAuditYear(alt.meta_title, alt.last_audited_at) || buildMetaTitle(mainAgent.name, alternatives, alt.last_audited_at)
  const metaDescription = trustLine(alt.meta_description || buildMetaDescription(mainAgent.name, alternatives))
  const url = 'https://theaiagentindex.com/alternatives/' + params.slug

  return {
    title: { absolute: metaTitle },
    description: metaDescription,
    openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],  title: metaTitle, description: metaDescription, url, type: 'website', siteName: 'The AI Agent Index' },
    twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'],  card: 'summary' },
    alternates: { canonical: url },
  }
}

function formatAuditDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

// Card price label and caption now come from the shared helper so this page
// can never drift from the listing page again.
function cardPriceLabel(agent: any): string {
  return formatCardPrice(agent)
}

function cardPriceCaption(agent: any): string {
  return priceCaption(agent)
}

// Suppressed ("On Our Radar") agents must NOT show a star rating here — that would leak a
// number the rest of the site withholds. Scored agents show the star; suppressed show a muted
// "On Our Radar" label instead.
function altCardRating(agent: any) {
  const r = resolveRating(agent)
  if (r.suppressed) {
    return <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem' }}>On Our Radar</div>
  }
  if (r.value != null && r.value > 0) {
    return <div style={{ fontSize: '0.75rem', color: '#D97706', marginTop: '0.25rem' }}>★ {r.value.toFixed(1)}</div>
  }
  return null
}

export default async function AlternativesPage({ params }: Props) {
  const data = await getPageData(params.slug)
  if (!data) notFound()

  const {
    alt,
    mainAgent,
    alternatives,
    relatedAlts,
    agentNameMap,
    processedContent,
    processedIntro,
    processedWhyLook,
    linkedContent,
    linkedIntro,
    linkedWhyLook,
    refs,
    contentAuthorLinked,
    introAuthorLinked,
    whyLookAuthorLinked,
  } = data

   // A field that names an agent deliberately gets no automatic links at all -
  // it gets exactly the links its own templates ask for, and no others.
  // Deliberate links are SEGMENTED HERE, on the server, so no raw {{slug.name}}
  // is serialised into the RSC payload for the client component (2026-10-02,
  // backlog B48). The visible result is identical to before.
  const contentLinkProps = (t: string) => contentAuthorLinked
    ? { segments: segmentNameTemplates(t, refs), agentNameMap: NO_AUTO_LINKS }
    : { text: t, agentNameMap }
  const introProps = introAuthorLinked
    ? { segments: segmentNameTemplates(linkedIntro, refs), agentNameMap: NO_AUTO_LINKS }
    : { text: processedIntro, agentNameMap }
  const whyLookProps = whyLookAuthorLinked
    ? { segments: segmentNameTemplates(linkedWhyLook, refs), agentNameMap: NO_AUTO_LINKS }
    : { text: processedWhyLook, agentNameMap }
  const displayContent = contentAuthorLinked ? linkedContent : processedContent

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://theaiagentindex.com'
  // Full timestamps with timezone - Google flags bare dates as invalid datetimes.
  const dateModified = alt.updated_at
    ? new Date(alt.updated_at).toISOString()
    : alt.last_audited_at
    ? new Date(alt.last_audited_at).toISOString()
    : new Date(alt.created_at).toISOString()
  // datePublished: the alternatives row's own creation date - when this page first existed.
  const datePublished = alt.created_at ? new Date(alt.created_at).toISOString() : null

  // JSON-LD is built from PROCESSED text. Using the raw fields here would ship
  // unresolved {{slug.starting_price}} placeholders into structured data.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: alt.title,
    description: processedIntro.slice(0, 160),
    url: siteUrl + '/alternatives/' + params.slug,
    ...(datePublished ? { datePublished } : {}),
    dateModified: dateModified,
    // Author is the organization, named exactly as on every other page's structured data.
    // alt.audited_by still feeds the visible byline only.
    author: EDITOR_PERSON,
    publisher: { '@type': 'Organization', name: 'The AI Agent Index', url: siteUrl },
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Alternatives', item: siteUrl + '/alternatives' },
      { '@type': 'ListItem', position: 3, name: alt.title, item: siteUrl + '/alternatives/' + params.slug },
    ],
  }

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What are the best alternatives to ' + mainAgent.name + '?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The best alternatives to ' + mainAgent.name + ' depend on your use case and budget. Options on this page include ' + alternatives.slice(0, 3).map((a: any) => a.name).join(', ') + '. Each offers different pricing models, capability sets, and integration options. See the full list below.',
        },
      },
      {
        '@type': 'Question',
        name: 'Why do teams look for ' + mainAgent.name + ' alternatives?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: processedWhyLook,
        },
      },
    ],
  }

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: alt.title,
    description: processedIntro.slice(0, 160),
    numberOfItems: alternatives.length,
    itemListOrder: (alt.agent_slugs?.length ?? 0) > 0
      ? 'https://schema.org/ItemListUnordered'
      : 'https://schema.org/ItemListOrderDescending',
    itemListElement: alternatives.map((a: any, i: number) => {
      // Google's summary-page list pattern: each entry is just a position, a name and a link to
      // the item's own page, which carries the full SoftwareApplication data. Nesting a partial
      // SoftwareApplication here made every entry an invalid Software App item in Google's test.
      return {
        '@type': 'ListItem',
        position: i + 1,
        name: a.name,
        url: siteUrl + '/agents/' + a.slug,
      }
    }),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#6B7280', marginBottom: '2rem' }}>
          <Link href="/" style={{ color: '#6B7280', textDecoration: 'none' }}>Home</Link>
          <span style={{ color: '#D1D5DB' }}>/</span>
          <Link href="/alternatives" style={{ color: '#6B7280', textDecoration: 'none' }}>Alternatives</Link>
          <span style={{ color: '#D1D5DB' }}>/</span>
          <span style={{ color: '#111827' }}>{alt.title}</span>
        </nav>

        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em', marginBottom: '0.75rem', lineHeight: 1.2 }}>
          {alt.title}
        </h1>

        {alt.last_audited_at && (
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '1.5rem' }}>
            Editorially reviewed {formatAuditDate(alt.last_audited_at)}
            {/* audited_by holds "The AI Agent Index Editorial Team" on every row; the person who reviews them is Heather (2026-11-07). */}
            {' by '}<Link href="/about#heather" style={{ color: '#2563EB', textDecoration: 'none' }}>Heather MacAvelia</Link>
          </p>
        )}

        <p style={{ color: '#4B5563', fontSize: '1.0625rem', lineHeight: 1.7, marginBottom: '1.5rem' }}>
        <AutoLinkedText {...introProps} />
        </p>

        <div style={{ backgroundColor: '#FEF9EC', border: '1px solid #FDE68A', borderRadius: '0.75rem', padding: '1.25rem 1.5rem', marginBottom: '2.5rem' }}>
          <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#92400E', marginBottom: '0.375rem' }}>Why teams look for alternatives</p>
          <p style={{ fontSize: '0.9375rem', color: '#78350F', lineHeight: 1.7, margin: 0 }}>
          <AutoLinkedText {...whyLookProps} />
          </p>
        </div>

        {displayContent && (
          <div style={{ marginBottom: '2.5rem' }}>
                       {displayContent.split('\n\n').map((paragraph: string, i: number) => {
              const isBoldStart = paragraph.startsWith('**')
              if (isBoldStart) {
                const boldEnd = paragraph.indexOf('**', 2)
                if (boldEnd !== -1) {
                  const boldText = paragraph.slice(2, boldEnd)
                  const rest = paragraph.slice(boldEnd + 2)
                  return (
                    <p key={i} style={{ color: '#374151', fontSize: '0.9375rem', lineHeight: 1.8, marginBottom: '1.25rem' }}>
                               <strong style={{ color: '#111827' }}>
                        {contentAuthorLinked
                          ? <AutoLinkedText segments={segmentNameTemplates(boldText, refs)} agentNameMap={NO_AUTO_LINKS} />
                          : boldText}
                      </strong>
                      <AutoLinkedText {...contentLinkProps(rest)} />
                    </p>
                  )
                }
              }
              return (
                <p key={i} style={{ color: '#374151', fontSize: '0.9375rem', lineHeight: 1.8, marginBottom: '1.25rem' }}>
                  <AutoLinkedText {...contentLinkProps(paragraph)} />
                </p>
              )
            })}
          </div>
        )}

        <div style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <AgentLogo name={mainAgent.name} websiteUrl={mainAgent.website_url} faviconDomain={mainAgent.favicon_domain} logoUrl={mainAgent.logo_url} size="md" />
              <div>
                <h2 style={{ fontWeight: 700, fontSize: '1.125rem', color: '#111827', marginBottom: '0.125rem' }}>{mainAgent.name}</h2>
                <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>by {mainAgent.developer}</p>
              </div>
            </div>
            <span style={{ fontSize: '0.75rem', padding: '0.25rem 0.75rem', borderRadius: '9999px', backgroundColor: '#F3F4F6', color: '#374151', fontWeight: 600 }}>
              Currently reviewing
            </span>
          </div>
          <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.6, marginBottom: '1rem' }}>{mainAgent.short_description}</p>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {(mainAgent.capability_tags ?? []).slice(0, 5).map((tag: string) => (
              <span key={tag} style={{ fontSize: '0.75rem', backgroundColor: '#F3F4F6', color: '#374151', padding: '0.2rem 0.5rem', borderRadius: '0.25rem', fontFamily: 'monospace' }}>{tag}</span>
            ))}
          </div>
          <Link href={'/agents/' + mainAgent.slug} style={{ fontSize: '0.875rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}>
            View full {mainAgent.name} profile →
          </Link>
        </div>

        <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.5rem' }}>
          {alternatives.length} alternatives to {mainAgent.name}
        </h2>
        <p style={{ color: '#6B7280', fontSize: '0.9375rem', marginBottom: '1.5rem' }}>
          {(alt.agent_slugs?.length ?? 0) > 0
            ? 'Chosen by our editors for this page, in no ranked order. Each card links to the full listing.'
            : 'Ordered by use case match, then editorial rating. Each card links to the full listing.'}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '3rem' }}>
          {alternatives.map((agent: any, index: number) => (
            <Link key={agent.slug} href={'/agents/' + agent.slug} style={{ textDecoration: 'none' }}>
              <div className="alt-card" style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem 1.5rem', display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: '1rem', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                  <span style={{ width: '1.5rem', height: '1.5rem', borderRadius: '50%', backgroundColor: '#EFF6FF', color: '#1D4ED8', fontWeight: 700, fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {index + 1}
                  </span>
                  <AgentLogo name={agent.name} websiteUrl={agent.website_url} faviconDomain={agent.favicon_domain} logoUrl={agent.logo_url} size="sm" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '1rem' }}>{agent.name}</span>
                    {agent.is_featured && (
                      <span style={{ fontSize: '0.6875rem', padding: '1px 6px', borderRadius: '9999px', backgroundColor: '#2563EB', color: 'white', fontWeight: 700, textTransform: 'uppercase' }}>Featured</span>
                    )}
                    {agent.isSameUseCase && (
                      <span style={{ fontSize: '0.6875rem', padding: '1px 6px', borderRadius: '9999px', backgroundColor: '#DBEAFE', color: '#1E40AF', fontWeight: 700, textTransform: 'uppercase' }}>Same use case</span>
                    )}
                    <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>by {agent.developer}</span>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.5, margin: '0 0 0.5rem' }}>{agent.short_description}</p>
                  <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
                    {(agent.capability_tags ?? []).slice(0, 4).map((tag: string) => (
                      <span key={tag} style={{ fontSize: '0.6875rem', backgroundColor: '#F3F4F6', color: '#6B7280', padding: '0.15rem 0.4rem', borderRadius: '0.2rem', fontFamily: 'monospace' }}>{tag}</span>
                    ))}
                  </div>
                </div>
                <div className="alt-card-price" style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#111827', marginBottom: '0.25rem' }}>
                    {cardPriceLabel(agent)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#6B7280', textTransform: 'capitalize' }}>
                  {agent.pricing_model}
                  </div>
                  {altCardRating(agent)}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2.5rem', marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1.5rem' }}>Frequently asked questions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h3 style={{ fontWeight: 600, color: '#111827', marginBottom: '0.5rem', fontSize: '1rem' }}>
                What are the best alternatives to {mainAgent.name}?
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.9375rem', lineHeight: 1.7 }}>
                The best alternatives to {mainAgent.name} depend on your use case and budget. Options on this page include {alternatives.slice(0, 3).map((a: any) => a.name).join(', ')}. Each offers different pricing models, capability sets, and integration options. See the full list above.
              </p>
            </div>
            <div>
              <h3 style={{ fontWeight: 600, color: '#111827', marginBottom: '0.5rem', fontSize: '1rem' }}>
                Why do teams look for {mainAgent.name} alternatives?
              </h3>
              <p style={{ color: '#4B5563', fontSize: '0.9375rem', lineHeight: 1.7 }}>
              <AutoLinkedText {...whyLookProps} />
              </p>
            </div>
          </div>
        </div>

        {relatedAlts && relatedAlts.length > 0 && (
          <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2.5rem', marginBottom: '2.5rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1.25rem' }}>More alternatives pages</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '0.75rem' }}>
              {relatedAlts.map((r: any) => (
                <Link key={r.slug} href={'/alternatives/' + r.slug} style={{ display: 'block', backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.625rem', padding: '0.875rem 1rem', textDecoration: 'none', color: '#1D4ED8', fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.4 }}>
                  {r.title} →
                </Link>
              ))}
            </div>
          </div>
        )}

        <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.5rem', textAlign: 'center' }}>
          <p style={{ fontWeight: 700, color: '#111827', fontSize: '1.125rem', marginBottom: '0.5rem' }}>
            Browse all {categoryLower(alt.category).replace(/^AI /, '')}
          </p>
          <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: '1rem' }}>
            Compare pricing, capabilities, and integrations across every agent in this category.
          </p>
          <Link href={'/' + alt.category} style={{ display: 'inline-block', backgroundColor: '#2563EB', color: 'white', padding: '0.625rem 1.5rem', borderRadius: '0.5rem', textDecoration: 'none', fontWeight: 600, fontSize: '0.9375rem' }}>
            View all {categoryLower(alt.category).replace(/^AI /, '')} →
          </Link>
        </div>

        <RelatedGuides category={alt.category} />

        <div style={{ marginTop: '2rem' }}>
          <AgencySpotlight categorySlug={alt.category} agentSlugs={[alt.agent_slug]} />
        </div>
      </div>
      {/* Newsletter */}
      <div style={{ marginTop: '2.5rem' }}>
      <NewsletterSignup sourcePage={'/alternatives/' + params.slug} sourceType="alternatives" />
      </div>
    </>
  )
}
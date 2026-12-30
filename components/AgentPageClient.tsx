'use client'
import { useState, useEffect, Fragment, ReactNode } from 'react'
import VendorListingBox, { type VendorBoxData } from '@/components/VendorListingBox'
import Link from 'next/link'
import AgentLogo from '@/components/AgentLogo'
import { categoryName } from '@/lib/categories'
import { capabilityLabel } from '@/lib/tags'
import McpMark from '@/components/McpMark'
import CompareButton from '@/components/CompareButton'
import { formatCardPrice, formatOwnCardPrice, annualOnlyPrice, longUnitNote, formatPrice, priceCaption, displayMoney, currencyPrefix, formatStars, isDiscontinued, isPercentOfSpend, isOneTime, subscriptionUnitWord } from '@/lib/price'
import type { PreparedText } from '@/lib/templates'
import FeaturedListingBanner from '@/components/FeaturedListingBanner'
import { outboundRel, visitHref } from '@/lib/outboundRel'
import DemoVideo from '@/components/DemoVideo'
import AgentTestStrip from '@/components/AgentTestStrip'
import FactSources, { SourceLine, VendorSourcesBlock, fmtRead } from '@/components/FactSources'
import { builtByIndex, hasVendorDetails, isVendorSupplied, vendorClaims, vendorFields, vendorSourceList } from '@/lib/vendorSupplied'
import type { AgentTestSummary } from '@/lib/agentTests'
import { resolveRating, ON_OUR_RADAR_REASON_NOT_RATED } from '@/lib/rating'
import { splitIndustryTags, tagLabel, customerSegmentLabel } from '@/lib/taxonomy'
import { formatReviewerMeta } from '@/lib/reviewOptions'

// Integration chips beyond this many are collapsed behind "Show all N". They stay in the
// HTML (display:none), so search engines and AI systems still read the full list.
const INTEGRATIONS_VISIBLE = 12

interface Review {
  id: string
  rating: number
  comment: string | null
  reviewer_name: string
  created_at: string
  updated_at: string | null
  edited_at?: string | null
  reviewer_role?: string | null
  reviewer_company_size?: string | null
  reviewer_industry?: string | null
  reviewer_country?: string | null
  reviewer_region?: string | null
  usage_duration?: string | null
}

interface SimilarAgent {
  id: string
  name: string
  slug: string
  short_description: string | null
  rating_avg: number
  capability_tags: string[]
  compare_slug?: string
  /** false when the pair has no comparison page (a listing in it is not audited). */
  can_compare?: boolean
}

interface RelatedContentItem {
  slug: string
  title: string
}

interface RelatedContent {
  ownAlternatives: RelatedContentItem | null
  guides: RelatedContentItem[]
}

interface EarnedBadge {
  type: string
  label: string
}

function Stars({ value }: { value: number }) {
  return (
    <div style={{ display: 'flex', gap: '2px' }}>
      {[1,2,3,4,5].map((s) => (
        <span key={s} style={{ fontSize: '1.125rem', lineHeight: 1, color: s <= value ? '#2563EB' : '#D1D5DB' }}>★</span>
      ))}
    </div>
  )
}

function RadarMark({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  const isLg = size === 'lg'
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: isLg ? '0.5rem' : '0.3rem',
      padding: isLg ? '0.625rem 1rem' : '0.2rem 0.6rem',
      borderRadius: '0.5rem',
      backgroundColor: '#F9FAFB',
      border: '1px solid #E5E7EB',
    }}>
      <svg
        width={isLg ? 18 : 12}
        height={isLg ? 18 : 12}
        viewBox="0 0 24 24"
        fill="none"
        stroke="#64748B"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="2" fill="#64748B" stroke="none" />
        <path d="M12 2a10 10 0 0 1 10 10" />
        <path d="M12 6a6 6 0 0 1 6 6" />
      </svg>
      <span style={{
        fontSize: isLg ? '0.8125rem' : '0.6875rem',
        fontWeight: 700,
        color: '#64748B',
        textTransform: 'uppercase',
        letterSpacing: '0.07em',
        whiteSpace: 'nowrap',
      }}>
        On Our Radar
      </span>
    </div>
  )
}

// formatGitHubStars and formatPrice were local copies. Both now come from
// lib/price - formatStars directly, formatPrice via lib/templates. The local
// formatGitHubStars DISAGREED with the shared one above 100,000 stars: it
// rendered "198.2k" where every other surface renders "198k", so six agent
// pages published a different star count from the rest of the site. Heather
// ruled 2026-08-20 to align on the shared one. Do not reintroduce a local copy.

// Parse the sub-scores from editorial_rating_notes, in display order. Security (SecData) is
// optional: a row without it shows the other five boxes.
// Regex per key so the known separator encoding issues never break parsing.
const SCORE_KEYS: Array<[string, string]> = [
  ['AutCap', 'Autonomy'],
  ['SecData', 'Security'],
  ['IntDepth', 'Integrations'],
  ['IndEvid', 'Evidence'],
  ['PriceTrans', 'Pricing'],
  ['SetupAcc', 'Setup'],
]

function parseSubScores(notes: string | null): Record<string, number> | null {
  if (!notes) return null
  const out: Record<string, number> = {}
  for (const [key] of SCORE_KEYS) {
    const m = notes.match(new RegExp(key + '\\s+(\\d)'))
    if (!m) {
      if (key === 'SecData') continue
      return null
    }
    out[key] = parseInt(m[1])
  }
  return out
}

// Builds the linked pieces of a text field: plain strings plus <Link> elements.
// Shared by injectLinkedContent (pros, limitations) and injectLinkedParagraphs
// (long_description), so both follow exactly the same linking rules.
function linkPieces(
  prepared: PreparedText,
  agentNameMap: Record<string, string>,
  currentAgentName?: string
): ReactNode[] {
  // Templates are resolved on the SERVER (prepareLinkedText in lib/templates)
  // so no raw {{...}} reaches the RSC payload - 2026-10-02, backlog B48.
  // DELIBERATE LINKING: the author templated at least one {{slug.name}}, so
  // every link in this field comes from a template and nothing is linked
  // automatically - including the self-link on currentAgentName.
  if ('linked' in prepared) {
    return prepared.linked.map((seg, i) =>
      seg.slug ? (
        <Link
          key={'t' + i}
          href={'/agents/' + seg.slug}
          style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}
        >
          {seg.text}
        </Link>
      ) : (
        seg.text
      )
    )
  }
  const processed = prepared.plain
  if (!processed) return []
  const names = Object.keys(agentNameMap)
  if (currentAgentName && currentAgentName.length >= 4 && !names.includes(currentAgentName)) {
    names.push(currentAgentName)
  }
  if (names.length === 0) return [processed]
  names.sort((a, b) => b.length - a.length)
  const escaped = names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  // No lookbehind: Safari before 16.4 (older iPhones / iPads) throws on (?<!...). The
  // character before a name is captured in group 1 instead and skipped (Sentry 1A/1R, 2026-12-20).
  const pattern = new RegExp('(^|[^A-Za-z0-9_])(' + escaped.join('|') + ')(?![A-Za-z0-9_])', 'g')
  const parts: ReactNode[] = []
  // One Set of SLUGS for the WHOLE field: each agent is linked on its first mention only,
  // whichever of its names is used (an old name and the new one share a page),
  // however many paragraphs the field is later split into.
  const linked = new Set<string>()
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(processed)) !== null) {
    const name = match[2]
    const start = match.index + match[1].length
    const slug = agentNameMap[name]
    if (start > lastIndex) {
      parts.push(processed.slice(lastIndex, start))
    }
    if (!slug || linked.has(slug)) {
      parts.push(name)
    } else {
      linked.add(slug)
      parts.push(
        <Link
          key={slug + '-' + start}
          href={'/agents/' + slug}
          style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}
        >
          {name}
        </Link>
      )
    }
    lastIndex = start + name.length
  }
  if (lastIndex < processed.length) {
    parts.push(processed.slice(lastIndex))
  }
  return parts
}

function injectLinkedContent(
  prepared: PreparedText,
  agentNameMap: Record<string, string>,
  currentAgentName?: string
): ReactNode {
  const pieces = linkPieces(prepared, agentNameMap, currentAgentName)
  if (pieces.length === 0) return 'plain' in prepared ? prepared.plain : null
  return <>{pieces}</>
}

// long_description is stored with blank lines (\n\n) between paragraphs.
// Links are built ONCE over the whole field (first-mention-only rule intact),
// THEN the pieces are split at blank lines so each paragraph renders as its own
// <p>. Readers get paragraphs; crawlers and AI chunkers get real paragraph
// boundaries in the HTML. Same split rule as AgencyPageClient (/\n\n+/).
function injectLinkedParagraphs(
  prepared: PreparedText,
  agentNameMap: Record<string, string>,
  currentAgentName?: string
): ReactNode[][] {
  const pieces = linkPieces(prepared, agentNameMap, currentAgentName)
  const paragraphs: ReactNode[][] = [[]]
  for (const piece of pieces) {
    if (typeof piece !== 'string') {
      paragraphs[paragraphs.length - 1].push(piece)
      continue
    }
    const chunks = piece.split(/\n\s*\n+/)
    chunks.forEach((chunk, i) => {
      if (i > 0) paragraphs.push([])
      if (chunk.length > 0) paragraphs[paragraphs.length - 1].push(chunk)
    })
  }
  return paragraphs.filter(para =>
    para.some(node => typeof node !== 'string' || node.trim().length > 0)
  )
}

function ReviewList({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return <div id="reviews" />
  return (
    <div id="reviews" style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem' }}>
      <h3 style={{ fontWeight: 600, color: '#111827', marginBottom: '1rem', fontSize: '1rem' }}>Community reviews ({reviews.length})</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {reviews.map((review) => (
          <div key={review.id} style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontWeight: 500, fontSize: '0.875rem', color: '#111827' }}>{review.reviewer_name}</span>
                <div style={{ display: 'flex', gap: '2px' }}>
                  {[1,2,3,4,5].map((s) => (
                    <span key={s} style={{ fontSize: '1rem', lineHeight: 1, color: s <= review.rating ? '#2563EB' : '#D1D5DB' }}>★</span>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{new Date(review.created_at).toLocaleDateString('en-US', { timeZone: 'America/Toronto' })}</span>
                {review.edited_at && (
                  <span style={{ fontSize: '0.75rem', color: '#9CA3AF', marginLeft: '0.25rem' }}>(edited)</span>
                )}
              </div>
            </div>
            {formatReviewerMeta(review) && <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: '0 0 0.25rem' }}>{formatReviewerMeta(review)}</p>}
            {review.usage_duration && <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '0 0 0.25rem' }}>Used for {review.usage_duration.toLowerCase()}</p>}
            {review.comment && <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.6, marginTop: '0.25rem' }}>{review.comment}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AgentPageClient({
  agent,
  earnedBadges = [],
  initialReviews,
  similarAgents,
  relatedContent,
  agentNameMap = {},
  integrationHubMap = {},
  prepared,
  isAffiliate = false,
  hasStacks = false,
  vendorBox,
  testSummary = null,
  leftColumnExtras = null,
}: {
  agent: any
  earnedBadges?: EarnedBadge[]
  initialReviews: Review[]
  similarAgents: SimilarAgent[]
  relatedContent: RelatedContent
  agentNameMap?: Record<string, string>
  integrationHubMap?: Record<string, string>
  prepared: { longDescription: PreparedText; pros: PreparedText[]; limitations: PreparedText[] }
  isAffiliate?: boolean
  hasStacks?: boolean
  vendorBox?: VendorBoxData
  testSummary?: AgentTestSummary | null
  // Server-rendered boxes (Also consider, partner tip) placed in the left column
  // under the Alternatives card, so they never sit below the taller sidebar.
  leftColumnExtras?: ReactNode
}) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews)
  const [ratingAvg, setRatingAvg] = useState<number>(
    agent.rating_count > 0 && agent.rating_avg > 0
      ? agent.rating_avg
      : (agent.editorial_rating ?? 0)
  )
  const [ratingCount, setRatingCount] = useState<number>(agent.rating_count ?? 0)
  const [reviewConfirmed, setReviewConfirmed] = useState(false)
  useEffect(() => {
    try { if (new URLSearchParams(window.location.search).get('review') === 'confirmed') setReviewConfirmed(true) } catch {}
  }, [])
  const [isDescExpanded, setIsDescExpanded] = useState(false)
  const [showAllIntegrations, setShowAllIntegrations] = useState(false)

  useEffect(() => {
    fetch('/api/reviews?agent_id=' + agent.id)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setReviews(data)
          const avg = data.reduce((sum: number, r: Review) => sum + r.rating, 0) / data.length
          setRatingAvg(Math.round(avg * 10) / 10)
          setRatingCount(data.length)
        }
      })
      .catch(() => {})
  }, [agent.id])


  // Blend-aware rating via the shared helper, fed the REACTIVE community state so the number
  // updates live as reviews load. resolved.value folds community into the headline at 5+ reviews
  // (0-4 reviews = pure editorial); resolved.suppressed is the On Our Radar gate; resolved.usedCommunity
  // is true once the blend actually folds community in. The raw community line still shows SEPARATELY below.
  const resolved = resolveRating({ ...agent, rating_avg: ratingAvg, rating_count: ratingCount })
  const isEmerging = resolved.suppressed
  // A row we have never audited. Used in two places that must never disagree: the byline claim and
  // the rating card copy. Kept as one flag so a later edit cannot leave one of them asserting a
  // review that did not happen.
  const notRated = resolved.reason === ON_OUR_RADAR_REASON_NOT_RATED
  const displayRating = resolved.value != null ? resolved.value.toFixed(1) : null
  const subScores = parseSubScores(agent.editorial_rating_notes)
  // A vendor-supplied listing (new free form, not yet audited): no link out to the
  // vendor, and its MCP and integration answers show as the vendor's claims.
  // Every rule comes from lib/vendorSupplied so the page and the feeds cannot disagree.
  const vendorSupplied = isVendorSupplied(agent)
  const linkOut = !vendorSupplied
  const pricingUrl: string | null = linkOut ? (agent.pricing_url ?? null) : null
  // An older free listing can carry single facts its vendor filled in ('complete your
  // listing'). It keeps its link and our write-up; only those fields are marked.
  const vendorDetails = hasVendorDetails(agent)
  const vf = vendorFields(agent)
  const claims = vendorDetails ? vendorClaims(agent) : null
  const vsSources = vendorDetails ? vendorSourceList(agent) : null
  const claimMcp: string | null = claims ? claims.mcp_status : null
  const mcpClaimLabel = claimMcp === 'server' ? 'Server' : claimMcp === 'both' ? 'Server + client' : claimMcp === 'client' ? 'Client' : claimMcp === 'none' ? 'No' : '—'
  const hasRelatedContent = relatedContent.ownAlternatives !== null || relatedContent.guides.length > 0
  const dateOpts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' }
  const lastVerifiedFormatted = agent.last_verified_at
    ? new Date(agent.last_verified_at).toLocaleDateString('en-US', dateOpts)
    : null
  const publishedFormatted = agent.created_at
    ? new Date(agent.created_at).toLocaleDateString('en-US', dateOpts)
    : null
  const updatedFormatted = agent.updated_at
    ? new Date(agent.updated_at).toLocaleDateString('en-US', dateOpts)
    : null
  // "{name} pricing" section (SEO 2026-11-07): one plain-English summary of the
  // pricing fields the tiles above already show, under a heading that matches
  // what people search ("juicebox pricing"). Every clause comes from a verified
  // column through lib/price.ts, so it can never disagree with the tiles. No
  // negative claims: a missing value adds nothing rather than "no X".
  const pricingSummary: string = (() => {
    const n = agent.name
    if (isDiscontinued(agent)) return n + ' is no longer sold.'
    if (agent.pricing_model === 'free') return n + ' is free to use.'
    const parts: string[] = []
    if (agent.starting_price === 0) parts.push(n + ' has a free plan.')
    else if (agent.starting_price != null && agent.starting_price > 0) {
      // A one-time price is the whole price, so it is not "starting at" anything (2026-11-22).
      if (isOneTime(agent)) parts.push(n + ' costs ' + currencyPrefix(agent) + displayMoney(agent.starting_price) + ' as a one-time purchase, not a subscription.')
      else parts.push((isPercentOfSpend(agent) ? n + ' charges ' : n + ' pricing starts at ') + formatPrice(agent) + '.')
      if (agent.pricing_model === 'freemium') parts.push('A free plan is also available.')
    } else {
      parts.push(agent.pricing_model === 'custom'
        ? n + ' uses custom pricing: the vendor quotes a price rather than publishing one.'
        : n + ' does not have a published starting price listed here.' + (pricingUrl ? ' See the vendor\'s pricing page for current plans.' : ''))
    }
    const contract: Record<string, string> = {
      'monthly': 'Plans are month-to-month.',
      'annual-only': 'Plans are billed annually only.',
      'both': 'Monthly and annual billing are both offered.',
      'minimum-term': 'Plans carry a minimum term.',
      'not-published': 'The vendor does not publish its contract length.',
    }
    if (agent.contract_type && contract[agent.contract_type]) parts.push(contract[agent.contract_type])
    return parts.join(' ')
  })()
  const hasPremiumBanner = linkOut && agent.is_featured && agent.featured_hook
  const isLongDesc = (agent.long_description ?? '').length > 700

  const mcpStatus: string | null = agent.mcp_status ?? null
  const mcpKnown = mcpStatus !== null
  const mcpIsServer = mcpStatus === 'server' || mcpStatus === 'both'
  const mcpLabel = mcpStatus === 'server' ? 'Server' : mcpStatus === 'both' ? 'Server + client' : mcpStatus === 'client' ? 'Client' : 'No'
  const mcpCellText = mcpKnown ? mcpLabel : vendorSupplied ? mcpClaimLabel : (agent.mcp_compatible ? 'Yes' : 'No')
  const mcpCellColor = !mcpKnown && vendorSupplied ? '#374151' : (mcpKnown ? mcpIsServer : agent.mcp_compatible) ? '#059669' : '#6B7280'
  const mcpCellCaption = mcpKnown ? (mcpStatus === 'server' ? 'Exposes server' : mcpStatus === 'both' ? 'Server + client' : mcpStatus === 'client' ? 'Connects out' : 'Not compatible') : vendorSupplied ? (claimMcp ? 'Per the vendor' : 'Not stated') : 'Compatible'
  const mcpShowTechRow = mcpKnown ? (mcpStatus !== 'none') : (agent.mcp_compatible === true)

  const scoreCellStyle = (value: number): { box: React.CSSProperties; label: React.CSSProperties; num: React.CSSProperties } => {
    if (value >= 4) return {
      box: { backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '0.5rem', padding: '0.75rem 0.5rem', textAlign: 'center' },
      label: { fontSize: '0.625rem', fontWeight: 700, color: '#15803D', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.2rem' },
      num: { fontSize: '1.125rem', fontWeight: 800, color: '#166534', margin: 0, lineHeight: 1.1 },
    }
    return {
      box: { backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.5rem', padding: '0.75rem 0.5rem', textAlign: 'center' },
      label: { fontSize: '0.625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.2rem' },
      num: { fontSize: '1.125rem', fontWeight: 800, color: '#6B7280', margin: 0, lineHeight: 1.1 },
    }
  }

  return (
    <div className="hp-wrap" style={{ paddingBlock: '1.5rem 4rem' }}>

      {/* Breadcrumb */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: '#6B7280', marginBottom: '1rem' }}>
      <Link href="/" style={{ color: '#6B7280', textDecoration: 'none' }}>Home</Link>
        <span style={{ color: '#D1D5DB' }}>/</span>
        <Link href={'/' + agent.primary_category} style={{ color: '#6B7280', textDecoration: 'none' }}>
          {categoryName(agent.primary_category)}
        </Link>
        <span style={{ color: '#D1D5DB' }}>/</span>
        <span style={{ color: '#111827' }}>{agent.name}</span>
      </nav>

      {/* Byline */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
      {notRated ? (
          <span style={{ fontWeight: 600, color: '#374151' }}>Vendor-supplied details</span>
        ) : (
          <>
            <span>By</span>
            <Link href="/about" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>Heather MacAvelia</Link>
          </>
        )}
        <span style={{ color: '#D1D5DB' }}>·</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
        {!notRated && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#1D4ED8" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>}
        {notRated ? 'Not yet audited' : 'Independently reviewed'}
        </span>
        {publishedFormatted && (
          <>
            <span style={{ color: '#D1D5DB' }}>·</span>
            <span>Published {publishedFormatted}</span>
          </>
        )}
        {updatedFormatted && (
          <>
            <span style={{ color: '#D1D5DB' }}>·</span>
            <span>Updated {updatedFormatted}</span>
          </>
        )}
      </div>
      {lastVerifiedFormatted && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.3rem', fontSize: '0.75rem', color: '#059669', marginBottom: '1.25rem' }}>
          <svg style={{ flexShrink: 0, marginTop: '0.2rem' }} width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <span>Independently verified against live vendor data on {lastVerifiedFormatted}.</span>
        </div>
      )}

      {vendorSupplied && (
        <div className="agent-vs-note" style={{ fontSize: '0.8125rem', color: '#374151', backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.5rem', padding: '0.625rem 0.875rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
          <strong>Details supplied by the vendor, not audited.</strong>{' '}
          {builtByIndex(agent)
            ? 'The AI Agent Index filled in this listing from the vendor\'s own site' + (vsSources && vsSources.supplied ? ' on ' + fmtRead(vsSources.supplied) : '') + '. It has not been audited or rated.'
            : (agent.developer || 'The vendor') + ' filled in this listing' + (vsSources && vsSources.supplied ? ' on ' + fmtRead(vsSources.supplied) : '') + '. The AI Agent Index has not audited or rated it.'}
        </div>
      )}

      {/* PREMIUM BANNER */}
      {hasPremiumBanner && (
        <FeaturedListingBanner
          featuredHook={agent.featured_hook}
          featuredSubhook={agent.featured_subhook}
          ctaText={agent.cta_text || (agent.pricing_model === 'free' || agent.pricing_model === 'freemium' ? 'Start Free' : 'Get Started')}
          ctaUrl={agent.cta_url || agent.affiliate_url || agent.website_url || '#'}
          ctaRel={outboundRel({ affiliate: isAffiliate, verified: !!agent.last_verified_at })}
          bannerImageUrl={agent.banner_image_url}
          bannerColor={agent.banner_color}
          logoUrl={agent.sponsor_logo_url}
          agentName={agent.name}
          outSlug={agent.slug}
          sponsoredLabel={isAffiliate}
          startingPrice={agent.starting_price}
          priceCurrency={agent.price_currency}
          pricingModel={agent.pricing_model}
          billingPeriod={agent.billing_period}
          priceUnit={agent.price_unit}
          g2Rating={agent.g2_rating}
          g2ReviewCount={agent.g2_review_count}
          demoVideoUrl={agent.demo_video_url}
          demoVideoType={agent.demo_video_type}
        />
      )}

      {/* HERO SECTION */}
      <div style={{ backgroundColor: 'white', borderRadius: '0.625rem', border: '1px solid #E5E7EB', padding: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', marginBottom: '1.5rem', overflow: 'hidden' }}>

        {/* Legacy featured banner for listings without premium hook */}
        {agent.is_featured && !agent.featured_hook && (
          <>
            <style>{`
              .feat-banner { background: #111827; border-radius: 0; border-top: 3px solid #F97316; border-bottom: 1px solid #1F2937; margin: -2rem -2rem 1.75rem -2rem; padding: 1.25rem 2rem; display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; }
              .feat-left { min-width: 0; flex: 1; }
              .feat-meta { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
             .feat-badge { font-size: 0.5625rem; font-weight: 800; color: #059669; text-transform: uppercase; letter-spacing: 0.15em; background: rgba(5,150,105,0.15); padding: 0.175rem 0.45rem; border-radius: 0.25rem; border: 1px solid rgba(5,150,105,0.3); flex-shrink: 0; }
              .feat-disclaimer { font-size: 0.6875rem; color: #6B7280; }
              .feat-bestfor { font-size: 1.0625rem; font-weight: 700; color: white; margin: 0; line-height: 1.35; }
              .feat-right { display: flex; flex-direction: column; align-items: flex-end; gap: 0.375rem; flex-shrink: 0; }
              .feat-price { font-size: 0.8125rem; font-weight: 600; color: #D1D5DB; }
              .feat-g2 { font-size: 0.75rem; color: #9CA3AF; }
              .feat-cta { display: inline-flex; align-items: center; padding: 0.5rem 1.25rem; border-radius: 0.375rem; background-color: #F97316; color: white; font-size: 0.875rem; font-weight: 700; text-decoration: none; white-space: nowrap; margin-top: 0.25rem; }
              @media (max-width: 768px) { .feat-banner { flex-direction: column; align-items: stretch; padding: 1rem 1.25rem; gap: 0.875rem; } .feat-meta { flex-wrap: wrap; } .feat-disclaimer { font-size: 0.625rem; } .feat-bestfor { font-size: 0.9375rem; } .feat-right { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; } .feat-cta { margin-top: 0; } }
            `}</style>
            <div className="feat-banner">
              <div className="feat-left">
                <div className="feat-meta">
                  <span className="feat-badge">Featured</span>
                  <span className="feat-disclaimer">Sponsored placement. Editorial score is independent.</span>
                </div>
                {agent.best_for && <p className="feat-bestfor">{agent.best_for}</p>}
              </div>
              <div className="feat-right">
                {(() => {
                  const label = agent.starting_price == null && agent.pricing_model === 'custom' ? 'Custom pricing' : formatOwnCardPrice(agent, 'From ')
                  return label ? <span className="feat-price">{label}</span> : null
                })()}
                {agent.g2_rating != null && agent.g2_review_count != null && agent.g2_review_count > 0 && (
                  <span className="feat-g2">{'★ ' + Number(agent.g2_rating).toFixed(1) + '/5 · ' + Number(agent.g2_review_count).toLocaleString('en-US') + ' G2 reviews'}</span>
                )}
                {linkOut && agent.website_url && (
                  <a href={visitHref(agent)} target="_blank" rel={outboundRel({ affiliate: !!agent.affiliate_url, verified: !!agent.last_verified_at })} data-out={agent.slug} data-out-from="listing" className="feat-cta">
                    {agent.starting_price === 0 || agent.pricing_model === 'free' || agent.pricing_model === 'freemium' ? 'Start Free →' : 'Get Started →'}
                  </a>
                )}
              </div>
            </div>
          </>
        )}

        {/* Agent header */}
        <div className="agent-hero-top" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1.5rem', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flex: 1, minWidth: 0 }}>
            <div style={{ flexShrink: 0 }}>
              <AgentLogo name={agent.name} websiteUrl={agent.website_url} faviconDomain={agent.favicon_domain} logoUrl={agent.logo_url} size="xl" />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                <h1 style={{ fontFamily: 'var(--font-serif), Georgia, serif', fontSize: 'clamp(1.875rem, 3vw, 2.5rem)', fontWeight: 600, color: '#111827', margin: 0, lineHeight: 1.15 }}>{agent.name}</h1>
                {!isEmerging && displayRating ? (
                  <a href="#rating-card" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0, textDecoration: 'none', cursor: 'pointer' }} title="See how we calculate this score">
                    <span style={{ color: '#2563EB', fontSize: '1.375rem', lineHeight: 1 }}>★</span>
                    <span style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827' }}>{displayRating}</span>
                    <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>/ 5</span>
                  </a>
                ) : null}
              </div>
              <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0 0 0.625rem' }}>
                {agent.developer ? 'by ' + agent.developer : null}
                {agent.vendor_claimed && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ display: 'inline-block', marginLeft: '0.3rem', verticalAlign: 'middle', marginTop: '-1px' }}>
                    <circle cx="12" cy="12" r="10" fill="#2563EB"/>
                    <polyline points="8 12 11 15 16 9" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'wrap' }}>
              {agent.vendor_managed && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.625rem', fontWeight: 700, backgroundColor: '#ECFDF5', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', border: '1px solid #A7F3D0' }}>Featured</span>
                )}
                {mcpIsServer ? (
                  <a href="/definitions/what-is-mcp-server" title="Exposes a Model Context Protocol (MCP) server. AI agents can connect to this product's tools and data." style={{ textDecoration: 'none' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.625rem', fontWeight: 700, backgroundColor: '#ECFDF5', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', border: '1px solid #A7F3D0' }}>
                      <McpMark size={9} />
                      MCP server
                    </span>
                  </a>
                ) : (!mcpKnown && agent.mcp_compatible === true) ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.625rem', fontWeight: 700, backgroundColor: '#ECFDF5', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', border: '1px solid #A7F3D0' }}>
                    <McpMark size={9} />
                    MCP
                  </span>
                ) : null}
                {!agent.vendor_claimed ? (hasPremiumBanner ? null : (
                  <Link href={'/claim/' + agent.slug} style={{ textDecoration: 'none' }} title="This listing has not been claimed by the vendor. Claim it free.">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.625rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', border: '1px dashed #9CA3AF', backgroundColor: 'transparent' }}>
                      Unclaimed · is this your tool?
                    </span>
                  </Link>
                )) : (
                  <Link href="/vendor" style={{ textDecoration: 'none' }} title="This listing is claimed by the vendor. Vendors: manage badges, reviews, and listing updates.">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.625rem', fontWeight: 700, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em', border: '1px solid #2563EB', backgroundColor: '#2563EB' }}>
                      <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                      Manage listing →
                    </span>
                  </Link>
                )}
              </div>
            </div>
          </div>
          {linkOut && agent.website_url && (
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              {hasPremiumBanner ? (
                <a href={visitHref(agent)} target="_blank" rel={outboundRel({ affiliate: !!agent.affiliate_url, verified: !!agent.last_verified_at })} data-out={agent.slug} data-out-from="listing"
                  style={{ display: 'inline-flex', alignItems: 'center', padding: '0.625rem 1.25rem', borderRadius: '0.375rem', backgroundColor: 'transparent', color: '#6B7280', fontSize: '0.8125rem', fontWeight: 500, textDecoration: 'none', border: '1px solid #D1D5DB', letterSpacing: '0.01em' }}>
                  Visit {agent.favicon_domain || 'site'} <span style={{ marginLeft: '0.25rem', fontSize: '0.75rem' }}>↗</span>
                </a>
              ) : (
                <a href={visitHref(agent)} target="_blank" rel={outboundRel({ affiliate: !!agent.affiliate_url, verified: !!agent.last_verified_at })} data-out={agent.slug} data-out-from="listing"
                  className="agent-visit-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', padding: '0.75rem 1.75rem', borderRadius: '0.375rem', backgroundColor: '#1D4ED8', color: 'white', fontSize: '1rem', fontWeight: 600, textDecoration: 'none', letterSpacing: '0.01em' }}>
                  {agent.favicon_domain ? 'Visit ' + agent.favicon_domain : 'Visit site'} →
                </a>
              )}
              {isAffiliate && (
                <span style={{ fontSize: '0.625rem', color: '#9CA3AF', marginTop: '0.375rem', textAlign: 'right' }}>
                  Affiliate link. We may earn a commission at no cost to you.
                </span>
              )}
            </div>
          )}
        </div>

        <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.6, margin: '0 0 0.75rem' }}>{agent.short_description}</p>
        {/* The compare builder takes every listing again (Heather 2026-12-10). */}
        {<CompareButton agent={{ slug: agent.slug, name: agent.name, websiteUrl: agent.website_url, faviconDomain: agent.favicon_domain, logoUrl: agent.logo_url }} />}
        {testSummary && <AgentTestStrip test={testSummary} agentName={agent.name} />}

        {agent.demo_video_url && agent.demo_video_type && !hasPremiumBanner && (
          <div style={{ marginTop: '1.25rem', maxWidth: '400px' }}>
            <DemoVideo url={agent.demo_video_url} type={agent.demo_video_type as 'mp4' | 'youtube' | 'vimeo'} variant="standalone" />
          </div>
        )}

        {/* Row 1: how we scored it */}
        {subScores && (
          <div style={{ marginTop: '1.25rem' }}>
            <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.5rem' }}>How we scored it</p>
            <div className={'agent-score-grid' + (subScores.SecData == null ? ' five' : '')}>
              {SCORE_KEYS.filter(([key]) => subScores[key] != null).map(([key, label]) => {
                const value = subScores[key]
                if (key === 'IndEvid' && isEmerging) {
                  return (
                    <a key={key} href={'/agents/' + agent.slug + '/review'} rel="nofollow" style={{ textDecoration: 'none' }}>
                      <div style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.5rem', padding: '0.75rem 0.5rem', textAlign: 'center', height: '100%', boxSizing: 'border-box' }}>
                        <p style={{ fontSize: '0.625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.3rem' }}>{label}</p>
                        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', margin: 0, lineHeight: 1.3 }}>Be an early reviewer →</p>
                      </div>
                    </a>
                  )
                }
                const s = scoreCellStyle(value)
                return (
                  <div key={key} style={s.box}>
                    <p style={s.label}>{label}</p>
                    <p style={s.num}>{value}<span style={{ fontSize: '0.6875rem', fontWeight: 600, opacity: 0.7 }}>/5</span></p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Row 2: the facts */}
        <div style={{ marginTop: subScores ? '0.75rem' : '1.25rem' }}>
          <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.5rem' }}>The facts</p>
          <div className="agent-snapshot-grid" style={{ borderTop: '1px solid #F3F4F6', borderBottom: '1px solid #F3F4F6' }}>
            {(() => {
              const price = agent.starting_price
              // Billed yearly only: the tile shows the vendor's yearly figure (2026-12-14).
              const yearly = annualOnlyPrice(agent)
              const isFree = price === 0 || agent.pricing_model === 'free'
              const quoteOnly = price == null && agent.pricing_model === 'custom'
              const pct = isPercentOfSpend(agent) && price != null
              const oneTime = isOneTime(agent) && price != null && price > 0
              const priceLabel = pct ? 'Fee' : oneTime ? 'Price' : price != null && price > 0 ? 'From' : 'Pricing'
              const discontinued = isDiscontinued(agent)
              const priceValue = pct ? displayMoney(price as number) + '%' : discontinued ? 'Discontinued' : isFree ? 'Free' : price != null ? currencyPrefix(agent) + displayMoney(yearly ?? price) : quoteOnly ? 'Custom' : '—'
              const priceModel = pct ? '' : discontinued ? '' : quoteOnly ? (pricingUrl ? 'See pricing' : '') : agent.pricing_model === 'free' ? '' : agent.pricing_model
              // What the big number buys (2026-11-27): "per user" on a subscription, the
              // usage unit on a usage row. Lower case, outside the capitalised caption.
              const unitWord = price != null && price > 0 && !pct && !oneTime && !discontinued ? subscriptionUnitWord(agent) : ''
              const priceUnitNote = price != null && price > 0 && !pct && !oneTime && !discontinued
                ? (agent.billing_period === 'usage' ? (agent.price_unit ?? '') : unitWord ? 'per ' + unitWord : longUnitNote(agent))
                : pct ? (agent.price_unit ?? '').replace(/^percent\s*/i, '') : ''
              const content = (
                <div style={{ padding: '0.875rem 0.75rem', borderRight: '1px solid #F3F4F6', textAlign: 'center', cursor: pricingUrl ? 'pointer' : 'default' }}>
                  <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.3rem' }}>{priceLabel}</p>
                  <p style={{ fontSize: discontinued ? '0.9375rem' : '1.25rem', fontWeight: 800, color: '#111827', margin: 0, lineHeight: 1.1 }}>{priceValue}</p>
                  <p style={{ fontSize: '0.625rem', color: pricingUrl ? '#2563EB' : '#6B7280', margin: '0.2rem 0 0', textTransform: 'capitalize' }}>{priceModel}{priceUnitNote ? <span style={{ textTransform: 'none' }}>{(priceModel ? ' · ' : '') + priceUnitNote}</span> : null}{agent.billing_period === 'annual' && price > 0 ? (yearly !== null ? ' · per year' : ' · annual') : ''}{pricingUrl ? ' ↗' : ''}</p>
                </div>
              )
              return pricingUrl ? <a key="price" href={agent.affiliate_pricing_url || pricingUrl} target="_blank" rel={outboundRel({ affiliate: !!agent.affiliate_pricing_url, verified: !!agent.last_verified_at })} data-out={agent.slug} data-out-from="pricing" style={{ textDecoration: 'none' }}>{content}</a> : content
            })()}
            {(() => {
              const content = (
                <div style={{ padding: '0.875rem 0.75rem', borderRight: '1px solid #F3F4F6', textAlign: 'center', cursor: agent.github_repo_url ? 'pointer' : 'default' }}>
                  <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.3rem' }}>GitHub</p>
                  {/* Line icons, not emoji (Heather 2026-09-27): a star outline as GitHub itself draws it, and the MCP protocol's own mark for MCP. */}
                  <p style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: 0, lineHeight: 1.1, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>{agent.github_stars != null && agent.github_stars > 0 ? <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: '#D97706', flexShrink: 0 }}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>{formatStars(agent.github_stars)}</> : '—'}</p>
                  <p style={{ fontSize: '0.625rem', color: agent.github_repo_url ? '#2563EB' : '#6B7280', margin: '0.2rem 0 0' }}>{agent.github_repo_url ? 'View on GitHub ↗' : 'Stars'}</p>
                </div>
              )
              return agent.github_repo_url ? <a key="gh" href={agent.github_repo_url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>{content}</a> : content
            })()}
            {(() => {
              const g2Url = (agent.same_as_urls ?? []).find((u: string) => u.includes('g2.com'))
              const content = (
                <div style={{ padding: '0.875rem 0.75rem', borderRight: '1px solid #F3F4F6', textAlign: 'center', cursor: g2Url ? 'pointer' : 'default' }}>
                  <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.3rem' }}>G2</p>
                  <p style={{ fontSize: '1.0625rem', fontWeight: 800, color: '#111827', margin: 0, lineHeight: 1.1 }}>{agent.g2_rating != null && agent.g2_rating > 0 ? Number(agent.g2_rating).toFixed(1) + ' / 5' : '—'}</p>
                  <p style={{ fontSize: '0.6875rem', color: g2Url ? '#2563EB' : '#6B7280', margin: '0.2rem 0 0' }}>{agent.g2_review_count != null && agent.g2_review_count > 0 ? agent.g2_review_count.toLocaleString('en-US') + ' reviews ↗' : g2Url ? 'View on G2 ↗' : 'Rating'}</p>
                </div>
              )
              return g2Url ? <a key="g2" href={g2Url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>{content}</a> : content
            })()}
            <div style={{ padding: '0.875rem 0.75rem', borderRight: '1px solid #F3F4F6', textAlign: 'center' }}>
              <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.3rem' }}>MCP</p>
              <p style={{ fontSize: '1.25rem', fontWeight: 800, color: mcpCellColor, margin: 0, lineHeight: 1.1, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>{mcpCellText !== 'No' && mcpCellText !== '—' && <McpMark size={18} />}{mcpCellText}</p>
              <p style={{ fontSize: '0.625rem', color: '#6B7280', margin: '0.2rem 0 0' }}>{mcpCellCaption}</p>
            </div>
            {ratingCount > 0 ? (
              <a href="#reviews" style={{ textDecoration: 'none' }}>
                <div style={{ padding: '0.875rem 0.75rem', textAlign: 'center', cursor: 'pointer' }}>
                  <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.3rem' }}>Reviews</p>
                  <p style={{ fontSize: '1.0625rem', fontWeight: 800, color: '#111827', margin: 0, lineHeight: 1.1 }}>{ratingAvg.toFixed(1) + ' / 5'}</p>
                  <p style={{ fontSize: '0.6875rem', color: '#2563EB', margin: '0.2rem 0 0' }}>{ratingCount.toLocaleString('en-US') + (ratingCount === 1 ? ' review ↓' : ' reviews ↓')}</p>
                </div>
              </a>
            ) : (
              <a href={'/agents/' + agent.slug + '/review'} rel="nofollow" style={{ textDecoration: 'none' }}>
                <div style={{ padding: '0.875rem 0.75rem', textAlign: 'center', cursor: 'pointer' }}>
                  <p style={{ fontSize: '0.5625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 0.3rem' }}>Reviews</p>
                  <p style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#2563EB', margin: '0.35rem 0 0', lineHeight: 1.3 }}>Be the first →</p>
                </div>
              </a>
            )}
          </div>
        </div>
        {/* Long description: collapsed with full text kept in the DOM for crawlers */}
        {agent.long_description && (
          <div style={{ marginTop: '1.25rem' }}>
            <div style={{ maxHeight: isLongDesc && !isDescExpanded ? '8.5rem' : 'none', overflow: 'hidden', position: 'relative' }}>
              {injectLinkedParagraphs(prepared.longDescription, agentNameMap, agent.name).map((para, i) => (
                <p key={'ld' + i} style={{ fontSize: '0.875rem', color: '#6B7280', lineHeight: 1.7, margin: i === 0 ? 0 : '0.75rem 0 0' }}>
                  {para.map((node, j) =>
                    typeof node === 'string' ? <Fragment key={'s' + j}>{j === 0 ? node.replace(/^\s+/, '') : node}</Fragment> : node
                  )}
                </p>
              ))}
              {isLongDesc && !isDescExpanded && (
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3rem', background: 'linear-gradient(rgba(255,255,255,0), white)' }} />
              )}
            </div>
            {isLongDesc && (
              <button onClick={() => setIsDescExpanded(!isDescExpanded)} style={{ background: 'none', border: 'none', color: '#2563EB', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer', padding: '0.5rem 0', marginTop: '0.25rem' }}>
                {isDescExpanded ? 'Show less ↑' : 'Read more ↓'}
              </button>
            )}
          </div>
        )}
        {vendorDetails && agent.vendor_about && (
          <div style={{ marginTop: '1.25rem' }}>
            <h2 style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.375rem' }}>From the vendor</h2>
            <p style={{ fontSize: '0.875rem', color: '#6B7280', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-line' }}>{agent.vendor_about}</p>
          </div>
        )}
      </div>

      {/* QUICK STATS */}
      <div className="agent-stats-cards" style={{ marginBottom: '1.5rem' }}>
        {pricingUrl ? (
          <a href={agent.affiliate_pricing_url || pricingUrl} target="_blank" rel={outboundRel({ affiliate: !!agent.affiliate_pricing_url, verified: !!agent.last_verified_at })} data-out={agent.slug} data-out-from="pricing" style={{ textDecoration: 'none' }}>
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
              <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Pricing</p>
              <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: '0 0 0.1rem' }}><span style={{ textTransform: 'capitalize' }}>{agent.pricing_model}</span>{agent.starting_price != null && agent.starting_price > 0 ? ' · ' + formatOwnCardPrice(agent) + (longUnitNote(agent) ? ' · ' + longUnitNote(agent) : '') : agent.starting_price === 0 && agent.pricing_model !== 'free' ? ' · Free' : ''}</p>
              <p style={{ fontSize: '0.6875rem', color: '#2563EB', margin: 0 }}>View pricing ↗</p>
            </div>
          </a>
        ) : (
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Pricing</p>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}><span style={{ textTransform: 'capitalize' }}>{agent.pricing_model}</span>{agent.starting_price != null && agent.starting_price > 0 ? ' · ' + formatOwnCardPrice(agent) + (longUnitNote(agent) ? ' · ' + longUnitNote(agent) : '') : agent.starting_price === 0 && agent.pricing_model !== 'free' ? ' · Free' : ''}</p>
          </div>
        )}
        <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
          <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Segment</p>
          <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>{customerSegmentLabel(agent.customer_segment)}</p>
        </div>
        {agent.deployment_difficulty && (
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Setup</p>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0, textTransform: 'capitalize' }}>{agent.deployment_difficulty}</p>
          </div>
        )}
        {agent.last_verified_at && (
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Verified</p>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>{lastVerifiedFormatted}</p>
          </div>
        )}
      </div>

      {/* QUICK FACTS */}
      {(agent.pricing_transparency || agent.contract_type || agent.data_training || agent.human_in_loop) && (
        <div className="agent-stats-cards" style={{ marginBottom: '1.5rem' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Transparency</p>
            {agent.pricing_transparency === 'public' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#16A34A', margin: 0 }}>Public</p>}
{agent.pricing_transparency === 'mostly-public' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#16A34A', margin: 0 }}>Mostly Public</p>}
{agent.pricing_transparency === 'partial' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#6B7280', margin: 0 }}>Partial</p>}
{agent.pricing_transparency === 'quote-only' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#6B7280', margin: 0 }}>Quote Only</p>}
{agent.pricing_transparency === 'not-public' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#6B7280', margin: 0 }}>Not Public</p>}
{!agent.pricing_transparency && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#D1D5DB', margin: 0 }}>—</p>}
          </div>
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Contract</p>
            {agent.contract_type === 'monthly' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Month-to-month</p>}
            {agent.contract_type === 'annual-only' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Annual Only</p>}
            {agent.contract_type === 'both' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Monthly or Annual</p>}
            {agent.contract_type === 'minimum-term' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Minimum Term</p>}
            {agent.contract_type === 'not-published' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#6B7280', margin: 0 }}>Not Published</p>}
            {!agent.contract_type && isOneTime(agent) && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>One-time Purchase</p>}
            {!agent.contract_type && !isOneTime(agent) && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#D1D5DB', margin: 0 }}>—</p>}
            {vf.includes('contract_type') && <p style={{ fontSize: '0.625rem', color: '#6B7280', margin: '0.2rem 0 0' }}>Per the vendor</p>}
          </div>
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Data training</p>
            {agent.data_training === 'no' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#16A34A', margin: 0 }}>Not Trained</p>}
            {agent.data_training === 'opt-out' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Opt-out</p>}
            {agent.data_training === 'opt-in' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#16A34A', margin: 0 }}>Opt-in</p>}
            {agent.data_training === 'yes' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#6B7280', margin: 0 }}>May Train</p>}
            {agent.data_training === 'not-disclosed' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#6B7280', margin: 0 }}>Not Disclosed</p>}
            {!agent.data_training && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#D1D5DB', margin: 0 }}>—</p>}
            {vf.includes('data_training') && <p style={{ fontSize: '0.625rem', color: '#6B7280', margin: '0.2rem 0 0' }}>Per the vendor</p>}
            <SourceLine raw={agent.fact_sources} fact="data_training" />
          </div>
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.25rem' }}>Human in loop</p>
            {agent.human_in_loop === 'required' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Required</p>}
            {agent.human_in_loop === 'optional' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Optional</p>}
            {agent.human_in_loop === 'not-required' && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: 0 }}>Not required</p>}
            {!agent.human_in_loop && <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#D1D5DB', margin: 0 }}>—</p>}
            {vf.includes('human_in_loop') && <p style={{ fontSize: '0.625rem', color: '#6B7280', margin: '0.2rem 0 0' }}>Per the vendor</p>}
          </div>
        </div>
      )}

      {/* CONTENT + SIDEBAR */}
      <div className="agent-content-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem' }}>
            <h2 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.875rem', fontSize: '1rem' }}>{agent.name} pricing</h2>
            <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.6, margin: 0 }}>
              {pricingSummary}
              {lastVerifiedFormatted && !isDiscontinued(agent) ? ' Checked against the vendor\'s own pages on ' + lastVerifiedFormatted + '.' : vendorSupplied || vf.includes('starting_price') ? ' Price as supplied by the vendor.' : vf.includes('billing_period') ? ' Billing period as supplied by the vendor.' : ''}
            </p>
            {(pricingUrl || relatedContent.ownAlternatives) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.75rem', fontSize: '0.875rem' }}>
                {pricingUrl && !isDiscontinued(agent) && (
                  <a href={agent.affiliate_pricing_url || pricingUrl} target="_blank" rel={outboundRel({ affiliate: !!agent.affiliate_pricing_url, verified: !!agent.last_verified_at })} data-out={agent.slug} data-out-from="pricing-section" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>See {agent.name} pricing on the vendor&apos;s site ↗</a>
                )}
                {relatedContent.ownAlternatives && (
                  <Link href={'/alternatives/' + relatedContent.ownAlternatives.slug} style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>Compare {agent.name} alternatives →</Link>
                )}
              </div>
            )}
          </div>
          {agent.capability_tags && agent.capability_tags.length > 0 && (
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.875rem', fontSize: '1rem' }}>{agent.name} features</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                {agent.capability_tags.map(function(tag: string) { return <span key={tag} style={{ display: 'inline-flex', alignItems: 'center', padding: '0.25rem 0.625rem', borderRadius: '0.375rem', fontSize: '0.8125rem', backgroundColor: '#EFF6FF', color: '#1D4ED8', border: '1px solid #DBEAFE' }}>{capabilityLabel(tag)}</span> })}
              </div>
            </div>
          )}
          {((agent.pros && agent.pros.length > 0) || (agent.limitations && agent.limitations.length > 0)) && (
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h2 style={{ fontWeight: 700, color: '#111827', fontSize: '1rem', margin: 0 }}>{agent.name} pros and limitations</h2>
                <span style={{ fontSize: '0.6875rem', color: '#9CA3AF', backgroundColor: '#F9FAFB', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>Editorial assessment</span>
              </div>
              <div className="agent-pros-grid">
                {agent.pros && agent.pros.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16A34A', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Pros</h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                      {agent.pros.map(function(pro: string, idx: number) { return (<li key={pro} style={{ fontSize: '0.875rem', color: '#374151', display: 'flex', gap: '0.5rem', alignItems: 'flex-start', lineHeight: 1.5 }}><span style={{ color: '#16A34A', flexShrink: 0, fontWeight: 700 }}>✓</span><span>{injectLinkedContent(prepared.pros[idx] ?? { plain: pro }, agentNameMap, agent.name)}</span></li>) })}
                      </ul>
                  </div>
                )}
                {agent.limitations && agent.limitations.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '0.75rem', fontWeight: 700, color: '#D97706', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Limitations</h3>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                      {agent.limitations.map(function(lim: string, idx: number) { return (<li key={lim} style={{ fontSize: '0.875rem', color: '#374151', display: 'flex', gap: '0.5rem', alignItems: 'flex-start', lineHeight: 1.5 }}><span style={{ color: '#D97706', flexShrink: 0, fontWeight: 700 }}>&ndash;</span><span>{injectLinkedContent(prepared.limitations[idx] ?? { plain: lim }, agentNameMap, agent.name)}</span></li>) })}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
          <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem' }}>
            <h2 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.875rem', fontSize: '1rem' }}>{agent.name} technical details</h2>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {agent.deployment_method && agent.deployment_method.length > 0 && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>Deployment</span><div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>{agent.deployment_method.map(function(d: string) { return <span key={d} style={{ padding: '0.125rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.75rem', backgroundColor: '#F3F4F6', color: '#374151', fontFamily: 'monospace' }}>{d}</span> })}</div></div>)}
              {agent.model_architecture && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>Model architecture</span><span style={{ fontSize: '0.875rem', fontFamily: 'monospace', color: '#374151', textAlign: 'right' }}>{agent.model_architecture}</span></div>)}
              {agent.avg_setup_time && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>Avg setup time</span><span style={{ fontSize: '0.875rem', color: '#374151', textAlign: 'right' }}>{agent.avg_setup_time}</span></div>)}
              {agent.autonomous_rate && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>Autonomous rate</span><span style={{ fontSize: '0.875rem', color: '#374151', textAlign: 'left', maxWidth: '80%' }}>{agent.autonomous_rate}</span></div>)}
              {mcpShowTechRow && (mcpKnown ? (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>MCP</span><a href={mcpIsServer ? '/definitions/what-is-mcp-server' : '/definitions/what-is-mcp-client'} title={mcpIsServer ? 'Exposes an MCP server that agents can connect to.' : 'Connects out to external MCP servers to use their tools.'} style={{ fontSize: '0.875rem', fontWeight: 600, color: mcpIsServer ? '#059669' : '#374151', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>{mcpLabel !== 'No' && <McpMark size={13} />}{mcpLabel}</a></div>) : (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>MCP compatible</span><span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#059669', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><McpMark size={13} />Yes</span></div>))}
              {agent.integrations && agent.integrations.length > 0 && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>Integrations</span><div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', justifyContent: 'flex-end' }}>{agent.integrations.map(function(i: string, idx: number) { const hub = integrationHubMap[i]; const hidden = !showAllIntegrations && idx >= INTEGRATIONS_VISIBLE; const chipStyle = { padding: '0.125rem 0.375rem', borderRadius: '0.25rem', fontSize: '0.75rem', backgroundColor: '#F3F4F6', color: '#374151', display: hidden ? 'none' : undefined }; return hub ? <Link key={i} href={'/integrations/' + hub} prefetch={false} title={'AI agents that integrate with ' + i} style={{ ...chipStyle, color: '#1D4ED8', textDecoration: 'none' }}>{i}</Link> : <span key={i} style={chipStyle}>{i}</span> })}{agent.integrations.length > INTEGRATIONS_VISIBLE && (<button type="button" onClick={function() { setShowAllIntegrations(!showAllIntegrations) }} aria-expanded={showAllIntegrations} style={{ padding: '0.125rem 0.375rem', borderRadius: '0.25rem', fontSize: '0.75rem', backgroundColor: 'transparent', color: '#2563EB', border: 'none', cursor: 'pointer' }}>{showAllIntegrations ? 'Show fewer' : 'Show all ' + agent.integrations.length}</button>)}</div></div>)}
              {claims && claims.integrations.length > 0 && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', borderBottom: '1px solid #F3F4F6', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0 }}>Integrations<br /><span style={{ fontSize: '0.6875rem' }}>per the vendor</span></span><div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', justifyContent: 'flex-end', alignItems: 'flex-start', alignContent: 'flex-start' }}>{claims.integrations.map(function(i: string) { return <span key={i} style={{ padding: '0.125rem 0.375rem', borderRadius: '0.25rem', fontSize: '0.75rem', backgroundColor: '#F3F4F6', color: '#374151' }}>{i}</span> })}</div></div>)}
              {agent.security_certifications && agent.security_certifications.length > 0 && (<div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.625rem 0', gap: '1rem' }}><span style={{ fontSize: '0.875rem', color: '#6B7280', flexShrink: 0, whiteSpace: 'nowrap' }}>Security{vendorSupplied || vf.includes('security_certifications') ? ' (per the vendor)' : ''}</span><div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', justifyContent: 'flex-end' }}>{agent.security_certifications.map(function(s: string) { return <span key={s} style={{ padding: '0.125rem 0.375rem', borderRadius: '0.25rem', fontSize: '0.75rem', backgroundColor: '#F0FDF4', color: '#16A34A' }}>{s}</span> })}</div></div>)}
            </div>
            <FactSources raw={agent.fact_sources} />
            {vsSources && <VendorSourcesBlock supplied={vsSources.supplied} links={vsSources.links} ours={builtByIndex(agent)} />}
          </div>
          {similarAgents && similarAgents.length > 0 && (
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.875rem', fontSize: '1rem' }}>Alternatives to {agent.name}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
                {similarAgents.map(function(similar: SimilarAgent) { return (<Link key={similar.slug} href={'/agents/' + similar.slug} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid #F3F4F6', textDecoration: 'none', backgroundColor: '#FAFAFA' }}><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827' }}>{similar.name}</div>{similar.short_description && (<div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{similar.short_description.substring(0, 70)}{similar.short_description.length > 70 ? '...' : ''}</div>)}</div><span style={{ fontSize: '0.875rem', color: '#2563EB', flexShrink: 0, marginLeft: '1rem' }}>→</span></Link>) })}
              </div>
              {relatedContent.ownAlternatives && (
                <Link href={'/alternatives/' + relatedContent.ownAlternatives.slug} style={{ display: 'inline-block', marginTop: '0.875rem', fontSize: '0.875rem', color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>See all {agent.name} alternatives →</Link>
              )}
            </div>
          )}
          {leftColumnExtras}
          {reviewConfirmed && (
            <div role="status" style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '0.5rem', padding: '0.875rem 1rem', fontSize: '0.875rem', color: '#166534' }}>
              Thanks, your review is confirmed and now live on this page.
            </div>
          )}
          <ReviewList reviews={reviews} />
        </div>

        {/* SIDEBAR */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div id="rating-card" className="agent-rating-card" style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.5rem 1.25rem', display: 'block', textAlign: 'center' }}>
            <h3 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.75rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Rating</h3>
            {isEmerging ? (
              <div style={{ marginBottom: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}><RadarMark size="lg" /></div>
                <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: '0 0 0.75rem', textAlign: 'center' }}>{notRated ? vendorSupplied ? 'Not rated. These details were supplied by the vendor and have not been audited. Community reviews are open.' : 'Not yet rated. We have recorded what this vendor publishes and have not audited it. Community reviews are open and are what earn a rating.' : 'Independently reviewed. A full rating unlocks with community reviews or public signal.'}</p>
                <a href={'/agents/' + agent.slug + '/review'} rel="nofollow" style={{ display: 'block', textAlign: 'center', padding: '0.5rem 1rem', borderRadius: '0.5rem', backgroundColor: '#2563EB', color: 'white', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none', marginBottom: '0.5rem' }}>Rate this agent</a>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem', marginBottom: '0.5rem', justifyContent: 'center' }}>
                <span style={{ fontSize: '2.75rem', fontWeight: 800, color: '#111827', lineHeight: 1 }}>{resolved.value != null ? resolved.value.toFixed(1) : (ratingAvg > 0 ? ratingAvg.toFixed(1) : '—')}</span>
                  <span style={{ color: '#9CA3AF', fontSize: '1rem' }}>/ 5</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.625rem' }}><Stars value={Math.round(resolved.value ?? ratingAvg)} /></div>
                <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '0 0 0.375rem' }}>{resolved.usedCommunity ? 'Overall rating' : 'Editorial score'}</p>
              </>
            )}
            {ratingCount > 0 && (<a href="#reviews" style={{ display: 'block', fontSize: '0.75rem', color: '#2563EB', margin: '0 0 0.75rem', textDecoration: 'none' }}>Community: {ratingAvg.toFixed(1)} · {ratingCount} {ratingCount === 1 ? 'review' : 'reviews'} ↓</a>)}
            {!ratingCount && <div style={{ marginBottom: '0.75rem' }} />}
            <Link href="/methodology#s4" style={{ display: 'inline-block', fontSize: '0.75rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500, padding: '0.375rem 0.75rem', border: '1px solid #DBEAFE', borderRadius: '0.375rem', backgroundColor: '#EFF6FF' }}>How we score this →</Link>
          </div>
          {earnedBadges.length > 0 && (
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.25rem' }}>
              <h3 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.75rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Recognition</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.75rem', alignItems: 'flex-start' }}>
                {earnedBadges.map((b) => (
                  <img key={b.type} src={'/api/badge/' + agent.slug + '/' + b.type + '?theme=light'} alt={b.label} height={44} style={{ maxWidth: '100%', display: 'block' }} />
                ))}
              </div>
              <Link href={'/badges/' + agent.slug} style={{ fontSize: '0.75rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}>Embed these on your site →</Link>
            </div>
          )}
          {(() => {
            // industry_tags carries verticals AND segments. They answer two
            // different questions, so they get two labelled blocks. Anything
            // in neither list still renders under Industries rather than
            // vanishing - an unrecognised tag is a data problem to SEE.
            const { verticals, segments, other } = splitIndustryTags(agent.industry_tags)
            const industryChips = [...verticals, ...other]
            const chipStyle: React.CSSProperties = { padding: '0.2rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.75rem', backgroundColor: '#F3F4F6', color: '#374151' }
            const cardStyle: React.CSSProperties = { backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.25rem' }
            const headingStyle: React.CSSProperties = { fontWeight: 700, color: '#111827', marginBottom: '0.75rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }
            return (
              <>
                {industryChips.length > 0 && (
                  <div style={cardStyle}>
                    <h3 style={headingStyle}>Industries</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                      {industryChips.map((tag: string) => (
                        <span key={tag} style={chipStyle}>{tagLabel(tag)}</span>
                      ))}
                    </div>
                  </div>
                )}
                {segments.length > 0 && (
                  <div style={cardStyle}>
                    <h3 style={headingStyle}>Built for</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                      {segments.map((tag: string) => (
                        <span key={tag} style={chipStyle}>{tagLabel(tag)}</span>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )
          })()}
          <div id="leave-review" style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.25rem' }}>
            <h3 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.5rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Leave a review</h3>
            <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.5, margin: '0 0 0.875rem' }}>Used {agent.name}? Tell other buyers how it worked for you. Takes about two minutes.</p>
            <a href={'/agents/' + agent.slug + '/review'} rel="nofollow" style={{ display: 'block', textAlign: 'center', padding: '0.625rem 1rem', borderRadius: '0.5rem', backgroundColor: '#2563EB', color: 'white', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none' }}>Write a review</a>
          </div>
          {hasStacks && (
          <Link href={'/stacks?agent=' + agent.slug} style={{ display: 'block', backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.25rem', textDecoration: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
              <h3 style={{ fontWeight: 700, color: '#111827', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>Agent Stacks</h3>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
            <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.5, margin: 0 }}>See workflow stacks that feature {agent.name}.</p>
          </Link>
          )}
          {similarAgents && similarAgents.filter((s: SimilarAgent) => s.can_compare !== false).length > 0 && (
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.25rem' }}>
              <h3 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.75rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Compare</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                {similarAgents.filter((s: SimilarAgent) => s.can_compare !== false).slice(0, 3).map((similar: SimilarAgent) => (<Link key={similar.slug} href={'/compare/' + (similar.compare_slug ?? agent.slug + '-vs-' + similar.slug)} style={{ fontSize: '0.8125rem', color: '#2563EB', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.5rem 0.625rem', borderRadius: '0.375rem', backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6' }}><span>{agent.name} vs {similar.name}</span><span style={{ flexShrink: 0 }}>→</span></Link>))}
              </div>
            </div>
          )}
          {hasRelatedContent && (
            <div style={{ backgroundColor: 'white', borderRadius: '0.5rem', border: '1px solid #E5E7EB', padding: '1.25rem' }}>
              <h3 style={{ fontWeight: 700, color: '#111827', marginBottom: '0.75rem', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Related Content</h3>
              {relatedContent.ownAlternatives && (
                <div style={{ marginBottom: relatedContent.guides.length > 0 ? '0.875rem' : 0 }}>
                  <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.375rem' }}>Alternatives</p>
                  <Link href={'/alternatives/' + relatedContent.ownAlternatives.slug} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8125rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500, padding: '0.5rem 0.625rem', borderRadius: '0.375rem', backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6' }}><span>{relatedContent.ownAlternatives.title}</span><span style={{ flexShrink: 0, marginLeft: '0.5rem' }}>→</span></Link>
                </div>
              )}
              {relatedContent.guides.length > 0 && (
                <div>
                  <p style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.375rem' }}>Guides</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    {relatedContent.guides.map((guide) => (<Link key={guide.slug} href={'/resources/guides/' + guide.slug} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.8125rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500, padding: '0.5rem 0.625rem', borderRadius: '0.375rem', backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6' }}><span>{guide.title}</span><span style={{ flexShrink: 0, marginLeft: '0.5rem' }}>→</span></Link>))}
                  </div>
                </div>
              )}
            </div>
          )}
          {vendorBox && <VendorListingBox data={vendorBox} slug={agent.slug} claimed={!!agent.vendor_claimed} />}
        </div>
      </div>

      {/* dangerouslySetInnerHTML, not {`...`}: React 18 writes '>' as '&gt;' inside a plain <style>, so the
          server copy and the browser copy differ and the whole page is rebuilt (hydration error #425, 2026-12-14). */}
      <style dangerouslySetInnerHTML={{ __html: `
        .agent-hero-top { flex-wrap: wrap; }
        .agent-score-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 0.5rem; }
        .agent-score-grid.five { grid-template-columns: repeat(5, minmax(0, 1fr)); }
        .agent-snapshot-grid { display: grid; grid-template-columns: repeat(5, 1fr); }
        .agent-stats-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.75rem; }
        .agent-content-grid { display: grid; grid-template-columns: 1fr 320px; gap: 1.5rem; align-items: start; }
        .agent-pros-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; }
        @media (max-width: 768px) {
          .agent-hero-top { flex-direction: column !important; align-items: flex-start !important; }
          .agent-visit-btn { align-self: center !important; width: 100% !important; text-align: center !important; justify-content: center !important; }
          .agent-score-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
          .agent-score-grid div { padding-left: 0.125rem !important; padding-right: 0.125rem !important; }
          .agent-score-grid p:first-child { font-size: 0.5625rem !important; letter-spacing: 0.02em !important; }
          .agent-snapshot-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .agent-snapshot-grid > div, .agent-snapshot-grid > a > div { border-right: none !important; border-bottom: 1px solid #F3F4F6; }
          .agent-stats-cards { grid-template-columns: 1fr 1fr !important; }
          .agent-content-grid { grid-template-columns: 1fr !important; }
          .agent-pros-grid { grid-template-columns: 1fr !important; }
        }
      ` }} />
    </div>
  )
}
export const dynamic = 'force-dynamic'

import { createClient, createServiceClient } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import { latestDate, withAuditYear } from '@/lib/titleYear'
import type { Metadata } from 'next'
import type { Agency, AgencyReview } from '@/types/agency'
import AgencyPageClient from '@/components/AgencyPageClient'
import { toPublicAgency, showsSimilarAgencies, pickSimilarAgencies, isPaidAgency, hasRealAlternatives, SIMILAR_AGENCY_COLUMNS, type SimilarAgency } from '@/lib/agencyTier'
import { LEAD_MATCH_COLUMNS, type LeadMatchCandidate } from '@/lib/agencyLeadForm'

interface Props {
  params: { slug: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const supabase = createClient()
  const { data } = await supabase.from('agencies').select('id, name, meta_title, meta_description, slug, short_description, listing_tier, verified_until, primary_service, service_tags, last_verified_at, editorial_reviewed_at').eq('slug', params.slug).eq('is_active', true).maybeSingle()
  if (!data) return {}
  const url = 'https://theaiagentindex.com/agencies/' + data.slug
  // Basic listings (2026-12-09) are published without hand-written metadata: fall back
  // to the name and the submitted one-liner, cut at a word under the 160-character limit.
  // A page that shows Similar verified agencies sharing one of its services says "Alternatives" in its
  // title (people search "{agency} alternatives" - GSC 12-09). Only the automatic title: a title written
  // by hand for the listing is never changed here.
  let alternatives = false
  if (!data.meta_title && showsSimilarAgencies(data as unknown as Agency)) {
    const { data: paid } = await supabase.from('agencies').select(SIMILAR_AGENCY_COLUMNS).eq('is_active', true).in('listing_tier', ['verified', 'reviewed'])
    alternatives = hasRealAlternatives(data, pickSimilarAgencies(data as unknown as Agency, (paid ?? []) as unknown as SimilarAgency[]))
  }
  const fallbackTitle = alternatives
    ? (data.name.length <= 25 ? data.name + ': AI Automation Agency and Alternatives' : data.name.length <= 38 ? data.name + ': Profile and Alternatives' : data.name)
    : (data.name.length <= 34 ? data.name + ' | AI Automation Agency' : data.name)
  const sd: string = data.short_description ?? ''
  const fallbackDesc = sd.length <= 160 ? sd : sd.slice(0, 157).replace(/\s+\S*$/, '') + '...'
  // "Review (2026)" follows our last review of the agency. Never reviewed = unchanged.
  const title = withAuditYear(data.meta_title ?? fallbackTitle, latestDate([data.last_verified_at, data.editorial_reviewed_at]))
  const description = data.meta_description ?? fallbackDesc
  return {
    title: { absolute: title },
    description: description,
    openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],  title: title, description: description, url, type: 'website', siteName: 'The AI Agent Index' },
    twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'],  card: 'summary', title: title, description: description },
    alternates: { canonical: url },
  }
}

export default async function AgencyPage({ params }: Props) {
  const supabase = createClient()
  const { data: agency } = await supabase
    .from('agencies')
    .select('*')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .maybeSingle()

  if (!agency) notFound()

  const { data: reviews } = await supabase
    .from('agency_reviews')
    .select('id, agency_id, rating, comment, reviewer_name, reviewer_company, project_type, is_approved, created_at')
    .eq('agency_id', agency.id)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })

  // Paying agencies shown on every page that does not pay (ruled 2026-12-09).
  let similar: SimilarAgency[] = []
  if (showsSimilarAgencies(agency as Agency)) {
    const { data: paid } = await supabase
      .from('agencies')
      .select(SIMILAR_AGENCY_COLUMNS)
      .eq('is_active', true)
      .in('listing_tier', ['verified', 'reviewed'])
    similar = pickSimilarAgencies(agency as Agency, (paid ?? []) as unknown as SimilarAgency[])
  }

  // Quote form (rules 2026-12-12): whether this free listing's first request is still
  // free, and the Verified agencies a held request could be matched to, closest first.
  // The route decides again on send; this only lets the form tell the buyer up front.
  let quoteFreeFirst = false
  let quoteCandidates: LeadMatchCandidate[] = []
  if (!agency.queue_emails_opt_out && !isPaidAgency(agency as Agency)) {
    const { count } = await createServiceClient().from('agency_leads').select('id', { count: 'exact', head: true }).eq('agency_id', agency.id).eq('delivery_reason', 'first_free')
    quoteFreeFirst = !count
    if (!quoteFreeFirst) {
      const { data: paidRows } = await supabase.from('agencies').select(LEAD_MATCH_COLUMNS).eq('is_active', true).in('listing_tier', ['verified', 'reviewed'])
      const rows = (paidRows ?? []) as unknown as (SimilarAgency & LeadMatchCandidate)[]
      quoteCandidates = pickSimilarAgencies(agency as Agency, rows, rows.length).map(r => {
        const c = r as SimilarAgency & LeadMatchCandidate
        return { id: c.id, name: c.name, slug: c.slug, regions_served: c.regions_served, minimum_project_budget: c.minimum_project_budget }
      })
    }
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: agency.name,
    description: agency.short_description,
    url: agency.website_url,
    ...(agency.headquarters && { address: { '@type': 'PostalAddress', addressLocality: agency.headquarters } }),
    ...(agency.founded_year && { foundingDate: String(agency.founded_year) }),
    ...(agency.rating_count > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: agency.rating_avg,
        reviewCount: agency.rating_count,
        bestRating: 5,
        worstRating: 1,
      },
    }),
  }

  const crumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://theaiagentindex.com' },
      { '@type': 'ListItem', position: 2, name: 'AI Automation Agencies', item: 'https://theaiagentindex.com/ai-automation-agencies' },
      { '@type': 'ListItem', position: 3, name: agency.name, item: 'https://theaiagentindex.com/agencies/' + agency.slug },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />
      <AgencyPageClient
        agency={toPublicAgency(agency as Agency)}
        reviews={(reviews ?? []) as AgencyReview[]}
        similar={similar}
        similarAreAlternatives={hasRealAlternatives(agency, similar)}
        acceptsQuotes={!agency.queue_emails_opt_out}
        quoteFreeFirst={quoteFreeFirst}
        quoteCandidates={quoteCandidates}
      />
    </>
  )
}
// /ai-automation-agencies/{service}/{country} (ruled 2026-12-12).
// Which agencies, and when a page is indexed: lib/agencyPages.ts.
export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { loadAgencyPage, agencyPageMetadata } from '@/lib/agencyPageData'
import AgencyFacetPage from '@/components/AgencyFacetPage'

type Props = { params: { slug: string; country: string } }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadAgencyPage(params.slug, params.country)
  return page ? agencyPageMetadata(page) : {}
}

export default async function AgencyServiceInCountryPage({ params }: Props) {
  const page = await loadAgencyPage(params.slug, params.country)
  if (!page) notFound()
  return <AgencyFacetPage all={page.all} service={page.service} country={page.country} />
}

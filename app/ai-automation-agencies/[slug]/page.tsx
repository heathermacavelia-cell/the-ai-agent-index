// /ai-automation-agencies/{service} and /ai-automation-agencies/{country} (ruled 2026-12-12).
// Which agencies, and when a page is indexed: lib/agencyPages.ts.
export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { loadAgencyPage, agencyPageMetadata } from '@/lib/agencyPageData'
import AgencyFacetPage from '@/components/AgencyFacetPage'
import { pageParam } from '@/lib/agencyList'

type Props = { params: { slug: string }; searchParams?: { page?: string | string[] } }

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const page = await loadAgencyPage(params.slug, null)
  return page ? agencyPageMetadata(page, pageParam(searchParams?.page)) : {}
}

export default async function AgencyServiceOrCountryPage({ params, searchParams }: Props) {
  const page = await loadAgencyPage(params.slug, null)
  if (!page) notFound()
  return <AgencyFacetPage all={page.all} service={page.service} country={page.country} initialPage={pageParam(searchParams?.page)} />
}

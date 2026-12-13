// Server-side loader for the agency service / country pages (lib/agencyPages.ts).
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase'
import type { Agency } from '@/types/agency'
import { toPublicAgency } from '@/lib/agencyTier'
import { pageCount, pageHref } from '@/lib/agencyList'
import { agencyPageH1, agencyPagePath, countryPageBySlug, onPage, servicePageBySlug, MIN_AGENCIES_PER_PAGE, type CountryPage, type ServicePage } from '@/lib/agencyPages'

export interface LoadedAgencyPage {
  all: Agency[]
  service: ServicePage | null
  country: CountryPage | null
  count: number
}

// One segment: a service or a country. Two segments: a service, then a country.
// Anything else, or a page with no agency on it, is a 404.
export async function loadAgencyPage(first: string, second: string | null): Promise<LoadedAgencyPage | null> {
  let service: ServicePage | null = null
  let country: CountryPage | null = null
  if (second === null) {
    service = servicePageBySlug(first) ?? null
    country = service ? null : countryPageBySlug(first) ?? null
    if (!service && !country) return null
  } else {
    service = servicePageBySlug(first) ?? null
    country = countryPageBySlug(second) ?? null
    if (!service || !country) return null
  }
  const supabase = createClient()
  const { data } = await supabase
    .from('agencies')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
  // Private columns stripped before the rows reach the client (as on the hub).
  const all = ((data ?? []) as Agency[]).map(toPublicAgency)
  const count = all.filter(a => onPage(a, service, country)).length
  if (count === 0) return null
  return { all, service, country, count }
}

// listPage: page N of the list (?page=N) has its own title and canonical; past the end it is not indexed.
export function agencyPageMetadata(page: LoadedAgencyPage, listPage = 1): Metadata {
  const { service, country, count } = page
  const h1 = agencyPageH1(service, country)
  const year = new Date().getFullYear()
  const title = `${h1} (${year}): Compare ${count} ${count === 1 ? 'Firm' : 'Firms'}` + (listPage > 1 ? ` - Page ${listPage}` : '')
  // "Workflow automation" -> "workflow automation"; "AI agent development" and "RAG development" keep their capitals.
  const what = service ? (/^[A-Z][a-z]/.test(service.label) ? service.label[0].toLowerCase() + service.label.slice(1) : service.label) : 'AI automation'
  const where = country ? ` based in ${country.inName}` : ''
  const description = `Compare ${count} ${what} ${count === 1 ? 'agency' : 'agencies'}${where}: what they build, the tools they use and the smallest project they take. Independent directory. Not affiliated.`
  const url = pageHref('https://theaiagentindex.com' + agencyPagePath(service, country), listPage)
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    // Under the floor the page still answers (a link already out there keeps working) but is not indexed.
    robots: count >= MIN_AGENCIES_PER_PAGE && listPage <= pageCount(count) ? undefined : { index: false, follow: true },
    openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }], title, description, url, type: 'website', siteName: 'The AI Agent Index' },
    twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'], card: 'summary', title, description },
  }
}

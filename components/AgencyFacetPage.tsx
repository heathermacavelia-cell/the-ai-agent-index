// One service, country or service-in-country page of the agency directory
// (lib/agencyPages.ts, ruled 2026-12-12). A server component: the page files fetch
// the live rows and pass them in already stripped by toPublicAgency.
import Link from 'next/link'
import type { Agency } from '@/types/agency'
import AgencyListClient from '@/components/AgencyListClient'
import MatchBox from '@/components/AgencyMatchBox'
import { VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD } from '@/lib/vendorPlans'
import { MATCH_PATH } from '@/lib/agencyMatch'
import { compareAgencies } from '@/lib/agencySearch'
import { AGENCIES_PER_PAGE, pageCount } from '@/lib/agencyList'
import { AGENCY_HUB_PATH, agencyPageH1, agencyPageLinks, agencyPagePath, onPage, type ServicePage, type CountryPage, type AgencyPageLink } from '@/lib/agencyPages'

const SITE = 'https://theaiagentindex.com'

function LinkGroup({ title, links }: { title: string; links: AgencyPageLink[] }) {
  if (links.length === 0) return null
  return (
    <div style={{ marginBottom: '24px' }}>
      <h2 className="hp-h3-lg" style={{ marginBottom: '12px' }}>{title}</h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {links.map(l => <Link key={l.path} href={l.path} prefetch={false} className="cp-ipill">{l.label} ({l.count})</Link>)}
      </div>
    </div>
  )
}

export default function AgencyFacetPage({ all, service, country, initialPage = 1 }: { all: Agency[]; service: ServicePage | null; country: CountryPage | null; initialPage?: number }) {
  const agencies = all.filter(a => onPage(a, service, country))
  const h1 = agencyPageH1(service, country)
  const path = agencyPagePath(service, country)
  const links = agencyPageLinks(all).filter(l => l.indexed && l.path !== path)
  const n = agencies.length
  const firms = n === 1 ? 'firm' : 'firms'

  // Browse links: the narrower pages first, then the pages beside this one.
  const narrower = links.filter(l => l.service && l.country && ((service && !country && l.service.key === service.key) || (country && !service && l.country.code === country.code)))
  const parents = service && country ? links.filter(l => (l.service?.key === service.key && !l.country) || (l.country?.code === country.code && !l.service)) : []
  const otherServices = links.filter(l => l.service && !l.country && l.service.key !== service?.key)
  const otherCountries = links.filter(l => l.country && !l.service && l.country.code !== country?.code)

  const intro = (service ? service.blurb + ' ' : '') +
    (country
      ? `Compare ${n} ${service ? firms : 'AI automation ' + (n === 1 ? 'agency' : 'agencies')} based in ${country.inName} by what they build, the tools they use and the smallest project they take.`
      : `Compare ${n} ${firms} by what they build, the tools they use, where they work and the smallest project they take.`)

  // Get matched, with this page's service and country filled in on the form.
  const matchQuery = [service ? 'service=' + service.slug : '', country ? 'country=' + country.slug : ''].filter(Boolean).join('&')
  const matchHref = MATCH_PATH + (matchQuery ? '?' + matchQuery : '')

  const crumbs: { name: string; path: string }[] = [{ name: 'Home', path: '/' }, { name: 'AI Automation Agencies', path: AGENCY_HUB_PATH }]
  if (service) crumbs.push({ name: service.label, path: agencyPagePath(service, null) })
  if (country) crumbs.push({ name: country.label, path })

  // The structured list names the agencies this page shows, in the order it shows them (2026-12-13).
  const ordered = [...agencies].sort(compareAgencies)
  const listFrom = (Math.min(initialPage, pageCount(n)) - 1) * AGENCIES_PER_PAGE

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: h1,
    url: SITE + path,
    numberOfItems: n,
    itemListElement: ordered.slice(listFrom, listFrom + AGENCIES_PER_PAGE).map((a, i) => ({
      '@type': 'ListItem',
      position: listFrom + i + 1,
      item: { '@type': 'ProfessionalService', name: a.name, description: a.short_description, url: `${SITE}/agencies/${a.slug}` },
    })),
  }
  const crumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + (c.path === '/' ? '' : c.path) })),
  }

  return (
    <div className="cp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />

      <section className="cp-band ag-band">
        <div className="hp-wrap">
          <nav className="cp-crumb" aria-label="Breadcrumb">
            {crumbs.map((c, i) => i < crumbs.length - 1
              ? <span key={c.path} style={{ display: 'contents' }}><Link href={c.path}>{c.name}</Link><span aria-hidden="true">/</span></span>
              : <span key={c.path}>{c.name}</span>)}
          </nav>
          <div className="ag-hero">
            <div className="hp-min0">
              <p className="ag-kicker">The companion directory to <Link href="/" className="ag-green">The AI Agent Index</Link></p>
              <h1 className="cp-h1">{h1}</h1>
              <p className="cp-intro">{intro}</p>
              {country && <p className="ag-kicker" style={{ marginTop: '10px', marginBottom: 0 }}>Agencies are placed by where their headquarters is. Many also work with clients in other countries.</p>}
            </div>
            <div className="ag-hero-cta">
              <Link href={matchHref} prefetch={false} className="ag-cta">Get matched</Link>
              <p>One short brief, sent to up to three agencies closest to your project. Free.</p>
            </div>
          </div>
          {(narrower.length > 0 || parents.length > 0) && (
            <nav className="ag-browse" aria-label="Narrow or widen this list">
              {narrower.length > 0 && (
                <div className="ag-browse-row">
                  <span className="ag-browse-label">{service ? 'By country' : 'By service'}</span>
                  <div className="ag-browse-pills">{narrower.map(l => <Link key={l.path} href={l.path} prefetch={false} className="cp-ipill">{l.label} ({l.count})</Link>)}</div>
                </div>
              )}
              {parents.length > 0 && (
                <div className="ag-browse-row">
                  <span className="ag-browse-label">See also</span>
                  <div className="ag-browse-pills">{parents.map(l => <Link key={l.path} href={l.path} prefetch={false} className="cp-ipill">{l.label} ({l.count})</Link>)}</div>
                </div>
              )}
            </nav>
          )}
        </div>
      </section>

      <section className="cp-list">
        <div className="hp-wrap">
          <AgencyListClient agencies={agencies} basePath={path} initialPage={initialPage} />
          <MatchBox href={matchHref} />
        </div>
      </section>

      <section className="hp-section-64 hp-tint">
        <div className="hp-wrap">
          <LinkGroup title="Other services" links={otherServices} />
          <LinkGroup title="Other countries" links={otherCountries} />
          <p><Link href={AGENCY_HUB_PATH} className="ag-green hp-strong">See all AI automation agencies</Link></p>
        </div>
      </section>

      <section className="hp-section-64">
        <div className="hp-wrap">
          <div className="cp-rail-guides" style={{ maxWidth: '42em' }}>
            <h2 className="hp-h3-lg">Are you an AI automation agency?</h2>
            <p className="hp-body">Get listed in the directory for free. Verified Agency, {VERIFIED_AGENCY_PRICE} {VERIFIED_AGENCY_PERIOD}, adds a check of your agency against your live site, your full profile page, the Verified Agency badge, placement above free listings, your own logo, and a place on other agencies&apos; pages.</p>
            <a href="/submit-agency" className="ag-green hp-strong">Apply to be listed</a>
          </div>
        </div>
      </section>
    </div>
  )
}

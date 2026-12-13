'use client'
import { useState, useMemo, useEffect, useRef } from 'react'
import type { Agency } from '@/types/agency'
import AgentLogo from '@/components/AgentLogo'
import Link from 'next/link'
import { hasAgencyBadge, badgeName, paidAgencyLogo, isPaidAgency } from '@/lib/agencyTier'
import { SERVICE_LABELS, toSearchRow, searchAgencies, compareForSearch } from '@/lib/agencySearch'
import { outboundRel } from '@/lib/outboundRel'
import { toolLabel } from '@/lib/agencyTools'
import { AGENCY_REGIONS, inRegion, listedRegions } from '@/lib/agencyRegions'
import type { LeadRegion } from '@/lib/agencyLeadForm'
import { AGENCIES_PER_PAGE, AGENCY_SORTS, FOCUS_COLORS, compareNewest, pageCount, pageHref, pageNumbers, ratingValue, serviceFocus, type AgencySort } from '@/lib/agencyList'

// The service labels, the search rule and the hub order live in lib/agencySearch.ts (2026-12-13),
// shared with the site search page so both always agree.

function Fact({ d }: { d: string }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}

// initialSearch: the hub opened from /search's "See all N agencies" (?q=) starts filtered (2026-12-13).
// basePath + initialPage: the list is shown 25 to a page; page links are real addresses (?page=2) so a
// reader can share one and a crawler can follow them (hub redesign 2026-12-13).
export default function AgencyListClient({ agencies: rawAgencies, initialSearch = '', basePath = '/ai-automation-agencies', initialPage = 1 }: { agencies: Agency[]; initialSearch?: string; basePath?: string; initialPage?: number }) {
  // Tools normalised once, so the filter, the search and the cards all agree (2026-10-08).
  // A basic (free) listing shows, filters and searches on its main service only (ruled 2026-12-09).
  const agencies = useMemo(() => rawAgencies.map(toSearchRow), [rawAgencies])
  const [search, setSearch] = useState(initialSearch.slice(0, 200))
  const [activeService, setActiveService] = useState<string | null>(null)
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [activeRegion, setActiveRegion] = useState<string | null>(null)
  const [sort, setSort] = useState<AgencySort>('recommended')
  const [page, setPage] = useState(initialPage)
  const listTop = useRef<HTMLDivElement>(null)

  const allServices = useMemo(() => {
    const set = new Set<string>()
    for (const a of agencies) for (const t of a.service_tags) set.add(t)
    return Array.from(set).sort()
  }, [agencies])

  const allTools = useMemo(() => {
    const set = new Set<string>()
    for (const a of agencies) for (const t of a.tool_specializations) set.add(t)
    return Array.from(set).sort()
  }, [agencies])

  // The five regions of the agency form (lib/agencyRegions.ts, 2026-12-13): a listing that names a
  // country or province sits under its region, and one that names no regions sits where it is based.
  const allRegions = useMemo(() => {
    const set = new Set<string>()
    for (const a of agencies) for (const r of listedRegions(a.regions_served, a.headquarters)) set.add(r)
    return AGENCY_REGIONS.filter(r => set.has(r))
  }, [agencies])

  const filtered = useMemo(() => {
    let list = [...agencies]
    list = searchAgencies(list, search)
    if (activeService) {
      list = list.filter(a => a.service_tags.includes(activeService))
    }
    if (activeTool) {
      list = list.filter(a => a.tool_specializations.includes(activeTool))
    }
    if (activeRegion) {
      list = list.filter(a => inRegion(a.regions_served, a.headquarters, activeRegion as LeadRegion))
    }
    // Ruled order - see compareAgencies; on a city search, agencies based there come first (2026-12-13).
    list.sort(compareForSearch(search))
    // The sort menu: a stable sort over the ruled order, so ties keep it.
    if (sort === 'rating') list.sort((a, b) => ratingValue(b) - ratingValue(a))
    else if (sort === 'newest') list.sort(compareNewest)
    return list
  }, [agencies, search, activeService, activeTool, activeRegion, sort])

  // Pages of 25. A change of filter, search or sort goes back to page 1.
  const lastPage = pageCount(filtered.length)
  const current = Math.min(Math.max(page, 1), lastPage)
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    setPage(1)
    // Drop a ?page=N left in the address, which no longer matches what is shown.
    if (typeof window !== 'undefined' && /[?&]page=/.test(window.location.search)) window.history.replaceState(null, '', basePath)
  }, [search, activeService, activeTool, activeRegion, sort])
  const shown = filtered.slice((current - 1) * AGENCIES_PER_PAGE, current * AGENCIES_PER_PAGE)
  const goToPage = (n: number) => {
    setPage(n)
    // Keep the address in step when no filter is on, so the page can be shared or reloaded.
    if (!filtering && typeof window !== 'undefined') window.history.replaceState(null, '', pageHref(basePath, n))
    listTop.current?.scrollIntoView({ block: 'start' })
  }

  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtering = !!(activeService || activeTool || activeRegion || search.trim())
  const wholeSiteHref = '/search?q=' + encodeURIComponent(search.trim()) + '&from=agencies'
  const clearAll = () => { setSearch(''); setActiveService(null); setActiveTool(null); setActiveRegion(null); setSort('recommended') }

  return (
    <div>
      <div className={'ag-finder' + (filtersOpen ? ' ag-finder-open' : '')}>
        <label className="ag-field ag-field-opt">
          What do you need built?
          <select value={activeService ?? ''} onChange={e => setActiveService(e.target.value || null)}>
            <option value="">Any kind of project</option>
            {allServices.map(tag => <option key={tag} value={tag}>{SERVICE_LABELS[tag] ?? tag}</option>)}
          </select>
        </label>
        <label className="ag-field ag-field-opt">
          Tools you use
          <select value={activeTool ?? ''} onChange={e => setActiveTool(e.target.value || null)}>
            <option value="">Any tools</option>
            {allTools.map(tag => <option key={tag} value={tag}>{toolLabel(tag)}</option>)}
          </select>
        </label>
        <label className="ag-field ag-field-opt">
          Where you are
          <select value={activeRegion ?? ''} onChange={e => setActiveRegion(e.target.value || null)}>
            <option value="">Anywhere</option>
            {allRegions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <label className="ag-field ag-field-search">
          Search
          <input type="text" placeholder="Name, city or tool" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
      </div>
      <div ref={listTop} style={{ scrollMarginTop: '72px' }} />
      <p className="ag-count">
        <span>{filtered.length} {filtered.length === 1 ? 'agency' : 'agencies'}{lastPage > 1 ? `, showing ${(current - 1) * AGENCIES_PER_PAGE + 1}-${Math.min(current * AGENCIES_PER_PAGE, filtered.length)}` : ''}</span>
        {filtering && <button type="button" className="ag-clear" onClick={clearAll}>Clear filters</button>}
        {/* This box searches agencies only: say so, with one click to the whole site (NN/g scoped search). */}
        {search.trim() && <a className="ag-clear" href={wholeSiteHref}>Search agents and guides for &ldquo;{search.trim()}&rdquo;</a>}
        <button type="button" className="ag-filter-btn" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>{filtersOpen ? 'Hide filters' : 'Filters'}</button>
        <label className="ag-sort">
          Sort by
          <select value={sort} onChange={e => setSort(e.target.value as AgencySort)}>
            {AGENCY_SORTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </p>

      <div className="ag-cards">
      {shown.map(agency => {
        const hasClutch = agency.clutch_rating != null && agency.clutch_rating > 0
        const hasSiteReviews = agency.rating_avg > 0 && agency.rating_count > 0
        const rate = agency.hourly_rate_range && agency.hourly_rate_range !== 'Not applicable' ? agency.hourly_rate_range : null
        const paidLink = isPaidAgency(agency) && !!agency.website_url
        const canQuote = !agency.queue_emails_opt_out
        const focus = serviceFocus(agency)
        return (
          // The card's buttons (2026-12-13): View profile (the card itself), Request a quote on every agency
          // that takes requests, and Visit website for a paid (Verified) agency, as Clutch Verified does
          // (Heather 2026-12-09). The two extra links are SIBLINGS of the card link: a link may not sit inside a link.
          <div key={agency.id} className={'ag-card-wrap' + (canQuote ? ' ag-has-quote' : '') + (paidLink ? ' ag-has-visit' : '')}>
          <Link href={`/agencies/${agency.slug}`} prefetch={false} className={'ag-card' + (agency.is_featured ? ' ag-card-featured' : '')}>
            <div className="ag-card-top">
              <AgentLogo name={agency.name} websiteUrl={agency.website_url} faviconDomain={agency.favicon_domain} logoUrl={paidAgencyLogo(agency)} size="md" />
              <div className="hp-min0 hp-grow">
                <div className="ag-title">
                  <h2 className="ag-name">{agency.name}</h2>
                  {hasAgencyBadge(agency) && <span className="ag-reviewed">{badgeName(agency)}</span>}
                  {agency.is_featured && <span className="ag-tag">Featured</span>}
                  {agency.vendor_claimed && <span className="ag-tag">Claimed</span>}
                </div>
                {(hasSiteReviews || hasClutch) && (
                  <p className="ag-ratings">
                    {hasSiteReviews && <span className="hp-star-num"><i>★</i>{agency.rating_avg.toFixed(1)} ({agency.rating_count})</span>}
                    {hasClutch && <span className="ag-clutch">Clutch {agency.clutch_rating!.toFixed(1)}</span>}
                  </p>
                )}
              </div>
              <span className="ag-view">View profile</span>
            </div>
            <div className="ag-card-body">
              <ul className="ag-facts">
                {agency.minimum_project_budget && <li><Fact d="M20.6 13.4 12 22l-9-9V4h9l8.6 8.6a1 1 0 0 1 0 .8Z M7.5 8.5h.01" />{agency.minimum_project_budget}</li>}
                {rate && <li><Fact d="M12 6v6l4 2 M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" />{rate}</li>}
                {agency.team_size && <li><Fact d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M22 21v-2a4 4 0 0 0-3-3.9" />{agency.team_size} people</li>}
                {agency.headquarters && <li><Fact d="M12 22s8-7.6 8-13a8 8 0 1 0-16 0c0 5.4 8 13 8 13Z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />{agency.headquarters}</li>}
              </ul>
              {focus ? (
                <div className="ag-services ag-focus">
                  <p className="ag-label">Service focus, per the agency</p>
                  <div className="ag-focus-bar" aria-hidden="true">{focus.map((f, i) => <span key={f.tag} style={{ width: f.pct + '%', background: FOCUS_COLORS[i] }} />)}</div>
                  <ul>{focus.map((f, i) => <li key={f.tag}><i style={{ background: FOCUS_COLORS[i] }} />{f.pct}% {SERVICE_LABELS[f.tag] ?? f.tag}</li>)}</ul>
                  {agency.service_tags.length > focus.length && <p className="ag-more">+{agency.service_tags.length - focus.length} more</p>}
                </div>
              ) : (
              <div className="ag-services">
                <p className="ag-label">Builds</p>
                <ul>{agency.service_tags.slice(0, 3).map(t => <li key={t}>{SERVICE_LABELS[t] ?? t}</li>)}</ul>
                {agency.service_tags.length > 3 && <p className="ag-more">+{agency.service_tags.length - 3} more</p>}
              </div>
              )}
              <div className="hp-min0">
                <p className="ag-desc hp-clamp3">{agency.short_description}</p>
                {agency.tool_specializations.length > 0 && <p className="ag-tools">Works with {agency.tool_specializations.slice(0, 4).map(t => toolLabel(t)).join(', ')}</p>}
              </div>
            </div>
          </Link>
          {(canQuote || paidLink) && (
            <div className="ag-actions">
              {canQuote && <Link className="ag-act ag-act-quote" href={`/agencies/${agency.slug}#quote`} prefetch={false}>Request a quote</Link>}
              {paidLink && <a className="ag-act" href={agency.website_url ?? undefined} target="_blank" rel={outboundRel({ verified: true })} data-out-agency={agency.slug} data-out-from="hub">Visit website</a>}
            </div>
          )}
          </div>
        )
      })}
      </div>

      {lastPage > 1 && (
        <nav className="ag-pages" aria-label="Pages of agencies">
          {current > 1 && <a href={pageHref(basePath, current - 1)} onClick={e => { e.preventDefault(); goToPage(current - 1) }}>Previous</a>}
          {pageNumbers(current, lastPage).map((n, i) => n === 0
            ? <span key={'gap' + i} aria-hidden="true">…</span>
            : n === current
              ? <span key={n} className="ag-page-on" aria-current="page">{n}</span>
              : <a key={n} href={pageHref(basePath, n)} onClick={e => { e.preventDefault(); goToPage(n) }}>{n}</a>)}
          {current < lastPage && <a href={pageHref(basePath, current + 1)} onClick={e => { e.preventDefault(); goToPage(current + 1) }}>Next</a>}
        </nav>
      )}

      {filtered.length === 0 && (
        <div className="cp-empty">
          <p>No agencies match {search.trim() ? <>&ldquo;{search.trim()}&rdquo;{(activeService || activeTool || activeRegion) ? ' with these filters' : ''}</> : 'these filters'}.</p>
          <button type="button" className="ag-clear" onClick={clearAll} style={{ marginTop: '8px' }}>Clear filters</button>
          {search.trim() && <p style={{ marginTop: '8px' }}><a className="ag-clear" href={wholeSiteHref}>Search agents and guides for &ldquo;{search.trim()}&rdquo;</a></p>}
          <p style={{ marginTop: '8px' }}><Link href="/ai-automation-agencies/get-matched" prefetch={false} className="ag-clear">Or tell us the project and get matched with up to three agencies</Link></p>
        </div>
      )}
    </div>
  )
}

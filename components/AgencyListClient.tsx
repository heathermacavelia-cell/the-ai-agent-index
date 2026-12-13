'use client'
import { useState, useMemo } from 'react'
import type { Agency } from '@/types/agency'
import AgentLogo from '@/components/AgentLogo'
import Link from 'next/link'
import { hasAgencyBadge, badgeName, paidAgencyLogo, isPaidAgency } from '@/lib/agencyTier'
import { SERVICE_LABELS, toSearchRow, searchAgencies, compareForSearch } from '@/lib/agencySearch'
import { outboundRel } from '@/lib/outboundRel'
import { toolLabel } from '@/lib/agencyTools'

// The service labels, the search rule and the hub order live in lib/agencySearch.ts (2026-12-13),
// shared with the site search page so both always agree.

function Fact({ d }: { d: string }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}

// initialSearch: the hub opened from /search's "See all N agencies" (?q=) starts filtered (2026-12-13).
export default function AgencyListClient({ agencies: rawAgencies, initialSearch = '' }: { agencies: Agency[]; initialSearch?: string }) {
  // Tools normalised once, so the filter, the search and the cards all agree (2026-10-08).
  // A basic (free) listing shows, filters and searches on its main service only (ruled 2026-12-09).
  const agencies = useMemo(() => rawAgencies.map(toSearchRow), [rawAgencies])
  const [search, setSearch] = useState(initialSearch.slice(0, 200))
  const [activeService, setActiveService] = useState<string | null>(null)
  const [activeTool, setActiveTool] = useState<string | null>(null)
  const [activeRegion, setActiveRegion] = useState<string | null>(null)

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

  const allRegions = useMemo(() => {
    const set = new Set<string>()
    for (const a of agencies) for (const r of a.regions_served) if (!/^global/i.test(r)) set.add(r)
    return Array.from(set).sort()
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
      list = list.filter(a => a.regions_served.some(r => r === activeRegion || /^(global|remote)/i.test(r)))
    }
    // Ruled order - see compareAgencies; on a city search, agencies based there come first (2026-12-13).
    list.sort(compareForSearch(search))
    return list
  }, [agencies, search, activeService, activeTool, activeRegion])

  const [filtersOpen, setFiltersOpen] = useState(false)
  const filtering = !!(activeService || activeTool || activeRegion || search.trim())
  const wholeSiteHref = '/search?q=' + encodeURIComponent(search.trim()) + '&from=agencies'
  const clearAll = () => { setSearch(''); setActiveService(null); setActiveTool(null); setActiveRegion(null) }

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
      <p className="ag-count">
        <span>{filtered.length} {filtered.length === 1 ? 'agency' : 'agencies'}</span>
        {filtering && <button type="button" className="ag-clear" onClick={clearAll}>Clear filters</button>}
        {/* This box searches agencies only: say so, with one click to the whole site (NN/g scoped search). */}
        {search.trim() && <a className="ag-clear" href={wholeSiteHref}>Search agents and guides for &ldquo;{search.trim()}&rdquo;</a>}
        <button type="button" className="ag-filter-btn" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>{filtersOpen ? 'Hide filters' : 'Filters'}</button>
      </p>

      <div className="ag-cards">
      {filtered.map(agency => {
        const hasClutch = agency.clutch_rating != null && agency.clutch_rating > 0
        const hasSiteReviews = agency.rating_avg > 0 && agency.rating_count > 0
        const rate = agency.hourly_rate_range && agency.hourly_rate_range !== 'Not applicable' ? agency.hourly_rate_range : null
        return (
          // A paid (Verified) agency also gets a Visit website link on its hub card, as Clutch Verified
          // does (Heather 2026-12-09). It is a SIBLING of the card link: a link may not sit inside a link.
          <div key={agency.id} className={'ag-card-wrap' + (isPaidAgency(agency) && agency.website_url ? ' ag-card-paid' : '')}>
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
              <div className="ag-services">
                <p className="ag-label">Builds</p>
                <ul>{agency.service_tags.slice(0, 3).map(t => <li key={t}>{SERVICE_LABELS[t] ?? t}</li>)}</ul>
                {agency.service_tags.length > 3 && <p className="ag-more">+{agency.service_tags.length - 3} more</p>}
              </div>
              <div className="hp-min0">
                <p className="ag-desc hp-clamp3">{agency.short_description}</p>
                {agency.tool_specializations.length > 0 && <p className="ag-tools">Works with {agency.tool_specializations.slice(0, 4).map(t => toolLabel(t)).join(', ')}</p>}
              </div>
            </div>
          </Link>
          {isPaidAgency(agency) && agency.website_url && (
            <a className="ag-visit" href={agency.website_url} target="_blank" rel={outboundRel({ verified: true })} data-out-agency={agency.slug} data-out-from="hub">Visit website</a>
          )}
          </div>
        )
      })}
      </div>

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

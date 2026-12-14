'use client'
import { useState, useEffect, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import AgentLogo from '@/components/AgentLogo'
import CompareButton from '@/components/CompareButton'
import { CATEGORY_MENU_LABELS, CATEGORY_SHORT_LABELS } from '@/lib/categories'
import { isInternalVisit } from '@/lib/internalVisit'

interface Match {
  slug: string
  name: string
  reason: string
  fit_score: number
  pricing_model: string
  price_label?: string | null
  rating_label?: string | null
  audit_label?: string | null
  primary_category?: string
  website_url?: string | null
  favicon_domain?: string | null
  logo_url?: string | null
}

interface Group {
  label: string | null
  agents: Match[]
}

type QueryType = 'specific' | 'category' | 'comparison' | 'multi_domain' | 'no_match' | 'lookup' | 'not_listed'

interface MatchResponse {
  query_type: QueryType
  groups: Group[]
  message?: string
  error?: string
  refine?: boolean
  search_id?: string | null
}

interface StackAgent {
  agent_slug: string
  name: string
  website_url: string
}

interface Stack {
  id: string
  name: string
  slug: string
  tagline: string
  primary_category: string
  difficulty: string
  is_editorial: boolean
  agents: StackAgent[]
}

const EXAMPLE_QUERIES = [
  'Automatically post website updates to my Facebook business page',
  'Follow up with leads who fill out my contact form',
  'Summarize customer support tickets and suggest replies',
  'Generate weekly SEO reports for my clients',
]

// What the matcher is doing while the visitor waits. The server does these in
// this order; the timings are typical, not measured per search.
const PROGRESS_STEPS = [
  { at: 0, label: 'Reading every active listing in the index' },
  { at: 2000, label: 'Shortlisting the agents that could fit' },
  { at: 4000, label: 'Reading the full listing for each one on the shortlist' },
  { at: 6500, label: 'Ranking them and checking the facts' },
]

const TEAM_SIZES = ['Just me', '2-50 people', '51-500 people', 'More than 500 people']
const BUDGETS = ['Free only', 'Under $50 a month', 'Under $200 a month', 'Under $1,000 a month', 'No set budget']

// A model's 93 and 90 are not meaningfully different, so the card shows a
// band, not a percentage (Heather 2026-12-03).
function fitBand(score: number): { label: string; color: string; bg: string } {
  if (score >= 90) return { label: 'Strong fit', color: '#15803d', bg: '#dcfce7' }
  if (score >= 80) return { label: 'Good fit', color: '#1d4ed8', bg: '#dbeafe' }
  return { label: 'Partial fit', color: '#4b5563', bg: '#f3f4f6' }
}

const DIFFICULTY_COLORS: Record<string, string> = {
  easy: '#16a34a',
  moderate: '#d97706',
  complex: '#dc2626',
}

// Menu labels go before the word "agents"; short labels stand alone on a chip.
const CATEGORY_LABELS: Record<string, string> = CATEGORY_MENU_LABELS

function FindClientInner() {
  const [query, setQuery] = useState('')
  const [groups, setGroups] = useState<Group[]>([])
  const [queryType, setQueryType] = useState<QueryType | null>(null)
  const [noMatchMessage, setNoMatchMessage] = useState('')
  const [stacks, setStacks] = useState<Stack[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)
  const [activeTab, setActiveTab] = useState<'agents' | 'stacks'>('agents')
  const [step, setStep] = useState(0)
  const [refine, setRefine] = useState(false)
  const [refineOpen, setRefineOpen] = useState(false)
  const [searchId, setSearchId] = useState<string | null>(null)
  const [teamSize, setTeamSize] = useState('')
  const [budget, setBudget] = useState('')
  const [tools, setTools] = useState('')
  const [appliedNote, setAppliedNote] = useState('')
  // The visitor's own words, without any note added by the quick questions.
  const baseQueryRef = useRef('')

  const searchParams = useSearchParams()

  // The answer renders below the search box and the example chips, which on
  // most screens is below the fold. Bring it into view the moment it arrives,
  // so nobody is left looking at an unchanged page (Heather, 2026-12-03).
  const resultsRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (searched && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [searched])

  // Walk through the progress steps while a search is running.
  useEffect(() => {
    if (!loading) return
    setStep(0)
    const timers = PROGRESS_STEPS.slice(1).map((s, i) => setTimeout(() => setStep(i + 1), s.at))
    return () => { timers.forEach(clearTimeout) }
  }, [loading])

  function reportClick(slug: string, position: number) {
    if (!searchId) return
    try {
      const body = JSON.stringify({ id: searchId, slug, position })
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/match/click', new Blob([body], { type: 'application/json' }))
      } else {
        fetch('/api/match/click', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
      }
    } catch {
      // tracking must never get in the visitor's way
    }
  }

  const allMatches: Match[] = groups.flatMap(g => g.agents)
  const totalMatches = allMatches.length

  const categoryCtaSlug = (queryType === 'category' && allMatches.length > 0)
    ? inferCategoryFromMatches(allMatches)
    : null

  async function fetchStacksForAgents(agentSlugs: string[]) {
    if (!agentSlugs.length) return
    try {
      const results = await Promise.all(
        agentSlugs.slice(0, 3).map(slug =>
          fetch(`/api/stacks?agent=${slug}`).then(r => r.json())
        )
      )
      const seen = new Set<string>()
      const merged: Stack[] = []
      for (const batch of results) {
        if (!Array.isArray(batch)) continue
        for (const stack of batch) {
          if (!seen.has(stack.id)) {
            seen.add(stack.id)
            merged.push(stack)
          }
        }
      }
      setStacks(merged)
    } catch {
      setStacks([])
    }
  }

  async function runSearch(q: string) {
    setLoading(true)
    setError('')
    setSearched(false)
    setStacks([])
    setGroups([])
    setQueryType(null)
    setNoMatchMessage('')
    setRefine(false)
    setRefineOpen(false)
    setSearchId(null)
    try {
      const res = await fetch('/api/match', {
        method: 'POST',
        // Our own test searches are marked so they never reach a vendor's report.
        headers: { 'Content-Type': 'application/json', ...(isInternalVisit() ? { 'x-aai-internal': '1' } : {}) },
        body: JSON.stringify({ query: q }),
      })
      const data: MatchResponse = await res.json()
      if (data.error) { setError(data.error); return }
      const responseGroups: Group[] = Array.isArray(data.groups) ? data.groups : []
      setGroups(responseGroups)
      setQueryType(data.query_type ?? null)
      setNoMatchMessage(data.message ?? '')
      setRefine(data.refine === true)
      setSearchId(data.search_id ?? null)
      setSearched(true)
      setActiveTab('agents')
      const slugs = responseGroups.flatMap(g => g.agents.map(a => a.slug))
      await fetchStacksForAgents(slugs)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const q = searchParams.get('q')
    if (q && q.trim().length >= 5) {
      setQuery(q)
      baseQueryRef.current = q.trim()
      setAppliedNote('')
      runSearch(q)
    }
  }, [searchParams])

  async function handleSearch() {
    if (!query.trim() || query.trim().length < 5) {
      setError('Please describe what you want to automate in more detail')
      return
    }
    baseQueryRef.current = query.trim()
    setAppliedNote('')
    setTeamSize('')
    setBudget('')
    setTools('')
    await runSearch(query)
  }

  // Re-run the same search with the answers to the quick questions attached.
  async function handleRefine() {
    const parts: string[] = []
    if (teamSize) parts.push(`Team size: ${teamSize}.`)
    if (budget) parts.push(`Budget: ${budget.toLowerCase()}.`)
    const toolList = tools.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)
    if (toolList) parts.push(`Tools we use: ${toolList}.`)
    if (parts.length === 0) return
    const note = ` (${parts.join(' ')})`
    const base = (baseQueryRef.current || query.trim()).slice(0, 500 - note.length)
    setAppliedNote(parts.join(' '))
    await runSearch(base + note)
  }

  const pricingColor = (model: string) => {
    if (model === 'free') return '#16a34a'
    if (model === 'freemium') return '#2563eb'
    return '#6b7280'
  }

  function renderAgentCard(match: Match, isFirstOverall: boolean, position: number) {
    const band = fitBand(match.fit_score)
    const audited = (match.audit_label ?? '').startsWith('Editorially audited')
    return (
      <div key={match.slug} style={{ background: '#fff', border: isFirstOverall ? '2px solid #2563eb' : '1px solid #e5e7eb', borderRadius: '12px', padding: '24px', position: 'relative' }}>
        {isFirstOverall && (
          <div style={{ position: 'absolute', top: '-12px', left: '20px', background: '#2563eb', color: '#fff', fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', letterSpacing: '0.05em' }}>
            {queryType === 'lookup' ? 'IN THE INDEX' : 'BEST MATCH'}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <AgentLogo name={match.name} websiteUrl={match.website_url} faviconDomain={match.favicon_domain} logoUrl={match.logo_url} size="md" />
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#111827', margin: '0 0 4px' }}>{match.name}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' }}>
              <span style={{ fontSize: '12px', fontWeight: '600', color: pricingColor(match.pricing_model), background: '#f9fafb', padding: '2px 8px', borderRadius: '4px', textTransform: 'capitalize' }}>
                {match.pricing_model}
              </span>
              {match.price_label && match.price_label.toLowerCase() !== match.pricing_model.toLowerCase() && (
                <span style={{ fontSize: '12px', fontWeight: '600', color: '#374151', whiteSpace: 'nowrap' }}>
                  {match.price_label}
                </span>
              )}
              {match.rating_label && (
                <span style={{ fontSize: '12px', color: '#6b7280', whiteSpace: 'nowrap' }}>
                  Editorial rating {match.rating_label}/5
                </span>
              )}
              </div>
            </div>
          </div>
          {match.fit_score > 0 && (
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <span style={{ display: 'inline-block', fontSize: '13px', fontWeight: '700', color: band.color, background: band.bg, padding: '5px 12px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                {band.label}
              </span>
            </div>
          )}
        </div>
        {match.audit_label && (
          <p style={{ fontSize: '12px', fontWeight: audited ? 600 : 400, color: audited ? '#1d4ed8' : '#6b7280', margin: '0 0 10px' }}>
            {match.audit_label}
          </p>
        )}
        <p style={{ fontSize: '15px', color: '#374151', lineHeight: '1.6', marginBottom: '16px' }}>{match.reason}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link
            href={`/agents/${match.slug}`}
            onClick={() => reportClick(match.slug, position)}
            style={{ display: 'inline-block', background: isFirstOverall ? '#2563eb' : '#f3f4f6', color: isFirstOverall ? '#fff' : '#374151', textDecoration: 'none', padding: '8px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: '600' }}
          >
            View {match.name} →
          </Link>
          {<CompareButton agent={{ slug: match.slug, name: match.name, websiteUrl: match.website_url ?? null, faviconDomain: match.favicon_domain ?? null, logoUrl: match.logo_url ?? null }} />}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Search */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '0 24px 48px' }}>
        <div style={{ maxWidth: '720px', margin: '0 auto', textAlign: 'center' }}>
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <textarea
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSearch() } }}
              placeholder="e.g. I want to automatically post updates from my website to my Facebook business page..."
              style={{ width: '100%', minHeight: '100px', padding: '16px', fontSize: '16px', border: '2px solid #e5e7eb', borderRadius: '12px', resize: 'vertical', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', lineHeight: '1.5' }}
              onFocus={e => { e.target.style.borderColor = '#2563eb' }}
              onBlur={e => { e.target.style.borderColor = '#e5e7eb' }}
            />
          </div>

          <button
            onClick={handleSearch}
            disabled={loading}
            style={{ background: loading ? '#93c5fd' : '#2563eb', color: '#fff', border: 'none', borderRadius: '8px', padding: '14px 32px', fontSize: '16px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', width: '100%', transition: 'background 0.2s' }}
          >
            {loading ? 'Finding best matches...' : 'Find My AI Agent →'}
          </button>

          {loading && (
            <div style={{ textAlign: 'left', maxWidth: '460px', margin: '16px auto 0' }}>
              {PROGRESS_STEPS.map((s, i) => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 0', fontSize: '14px', color: i < step ? '#15803d' : i === step ? '#111827' : '#9ca3af', fontWeight: i === step ? 600 : 400 }}>
                  <span style={{ width: '18px', textAlign: 'center', flexShrink: 0 }}>{i < step ? '\u2713' : i === step ? '\u2022' : ''}</span>
                  <span>{s.label}{i === step ? '...' : ''}</span>
                </div>
              ))}
              <p style={{ color: '#6b7280', fontSize: '13px', margin: '8px 0 0 28px' }}>About 10 seconds. Your matches will appear below.</p>
            </div>
          )}

          {error && (
            <p style={{ color: '#dc2626', fontSize: '14px', marginTop: '12px' }}>{error}</p>
          )}

          {/* Examples */}
          <div style={{ marginTop: '24px', textAlign: 'left' }}>
            <p style={{ fontSize: '13px', color: '#9ca3af', marginBottom: '10px' }}>Try an example:</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {EXAMPLE_QUERIES.map(q => (
                <button
                  key={q}
                  onClick={() => setQuery(q)}
                  style={{ background: '#f3f4f6', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '13px', color: '#374151', cursor: 'pointer' }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {searched && (
        <div ref={resultsRef} style={{ maxWidth: '720px', margin: '0 auto', padding: '40px 24px', scrollMarginTop: '88px' }}>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '0', marginBottom: '32px', borderBottom: '2px solid #e5e7eb' }}>
            <button
              onClick={() => setActiveTab('agents')}
              style={{
                padding: '10px 24px', fontSize: '15px', fontWeight: '600', border: 'none', cursor: 'pointer',
                background: 'none', borderBottom: activeTab === 'agents' ? '2px solid #2563eb' : '2px solid transparent',
                color: activeTab === 'agents' ? '#2563eb' : '#6b7280', marginBottom: '-2px', transition: 'all 0.15s',
              }}
            >
              Best Agents
              <span style={{ marginLeft: '8px', backgroundColor: activeTab === 'agents' ? '#eff6ff' : '#f3f4f6', color: activeTab === 'agents' ? '#2563eb' : '#9ca3af', fontSize: '12px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px' }}>
                {totalMatches}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('stacks')}
              style={{
                padding: '10px 24px', fontSize: '15px', fontWeight: '600', border: 'none', cursor: 'pointer',
                background: 'none', borderBottom: activeTab === 'stacks' ? '2px solid #2563eb' : '2px solid transparent',
                color: activeTab === 'stacks' ? '#2563eb' : '#6b7280', marginBottom: '-2px', transition: 'all 0.15s',
              }}
            >
              Workflow Stacks
              <span style={{ marginLeft: '8px', backgroundColor: activeTab === 'stacks' ? '#eff6ff' : '#f3f4f6', color: activeTab === 'stacks' ? '#2563eb' : '#9ca3af', fontSize: '12px', fontWeight: 700, padding: '2px 7px', borderRadius: '999px' }}>
                {stacks.length}
              </span>
            </button>
          </div>

          {/* Agents tab */}
          {activeTab === 'agents' && (
            <>
              {queryType === 'no_match' || totalMatches === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px' }}>
                  <p style={{ fontSize: '18px', color: '#374151', fontWeight: 600, marginBottom: '12px' }}>
                    {queryType === 'not_listed' ? 'That one is not in the index yet.' : 'No agent in our directory matches that query.'}
                  </p>
                  {noMatchMessage && (
                    <p style={{ fontSize: '15px', color: '#6b7280', marginBottom: '24px', lineHeight: '1.6' }}>
                      {noMatchMessage}
                    </p>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginTop: '16px' }}>
                    {queryType === 'not_listed' && (
                      <Link href="/submit" style={{ display: 'inline-block', background: '#059669', color: '#fff', textDecoration: 'none', padding: '10px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: '600' }}>
                        Submit an agent
                      </Link>
                    )}
                    <Link href="/" style={{ display: 'inline-block', background: '#2563eb', color: '#fff', textDecoration: 'none', padding: '10px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: '600' }}>
                      Browse all agents
                    </Link>
                    <button
                      onClick={() => { setQuery(''); setSearched(false); setGroups([]); setQueryType(null); setNoMatchMessage('') }}
                      style={{ background: '#f3f4f6', color: '#374151', border: 'none', padding: '10px 20px', borderRadius: '6px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}
                    >
                      Try a different query
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {appliedNote && (
                    <p style={{ fontSize: '13px', color: '#1d4ed8', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '8px 12px', marginBottom: '16px' }}>
                      Re-ranked for: {appliedNote}
                    </p>
                  )}
                  {refine && !refineOpen && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 12px', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '10px 16px', marginBottom: '20px' }}>
                      <span style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>Want a closer match?</span>
                      <button
                        onClick={() => setRefineOpen(true)}
                        style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '7px 12px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Answer 3 quick questions
                      </button>
                    </div>
                  )}
                  {refine && refineOpen && (
                    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '16px 20px', marginBottom: '24px' }}>
                      <p style={{ fontSize: '15px', fontWeight: 700, color: '#111827', margin: '0 0 4px' }}>Want a closer match?</p>
                      <p style={{ fontSize: '13px', color: '#6b7280', margin: '0 0 12px' }}>Answer any of these and we will re-rank for your situation.</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151', display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 140px' }}>
                          Team size
                          <select value={teamSize} onChange={e => setTeamSize(e.target.value)} style={{ padding: '8px', fontSize: '14px', border: '1px solid #d1d5db', borderRadius: '6px', background: '#fff' }}>
                            <option value="">Any</option>
                            {TEAM_SIZES.map(v => <option key={v} value={v}>{v}</option>)}
                          </select>
                        </label>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151', display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 140px' }}>
                          Budget
                          <select value={budget} onChange={e => setBudget(e.target.value)} style={{ padding: '8px', fontSize: '14px', border: '1px solid #d1d5db', borderRadius: '6px', background: '#fff' }}>
                            <option value="">Any</option>
                            {BUDGETS.map(v => <option key={v} value={v}>{v}</option>)}
                          </select>
                        </label>
                        <label style={{ fontSize: '12px', fontWeight: 600, color: '#374151', display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 180px' }}>
                          Tools you already use
                          <input value={tools} onChange={e => setTools(e.target.value)} maxLength={120} placeholder="e.g. Shopify, HubSpot, Slack" style={{ padding: '8px', fontSize: '14px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
                        </label>
                        <button
                          onClick={handleRefine}
                          disabled={loading || (!teamSize && !budget && !tools.trim())}
                          style={{ background: loading || (!teamSize && !budget && !tools.trim()) ? '#93c5fd' : '#2563eb', color: '#fff', border: 'none', borderRadius: '6px', padding: '9px 16px', fontSize: '14px', fontWeight: 600, cursor: loading || (!teamSize && !budget && !tools.trim()) ? 'not-allowed' : 'pointer' }}
                        >
                          Update my matches
                        </button>
                      </div>
                    </div>
                  )}
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '24px' }}>
                    {queryType === 'lookup'
                      ? `${totalMatches} listing${totalMatches !== 1 ? 's' : ''} found in the index`
                      : `${totalMatches} agent${totalMatches !== 1 ? 's' : ''} matched — ranked by fit to your use case`}
                  </p>

                  {groups.map((group, gIdx) => {
                    const isMultiDomain = groups.length > 1
                    const cardsBeforeThisGroup = groups.slice(0, gIdx).reduce((sum, g) => sum + g.agents.length, 0)
                    return (
                      <div key={`${group.label ?? 'group'}-${gIdx}`} style={{ marginBottom: gIdx < groups.length - 1 ? '32px' : '0' }}>
                        {isMultiDomain && group.label && (
                          <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#111827', marginBottom: '16px', paddingBottom: '8px', borderBottom: '1px solid #e5e7eb' }}>
                            {group.label}
                          </h2>
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                          {group.agents.map((match, idx) => {
                            const overallIdx = cardsBeforeThisGroup + idx
                            return renderAgentCard(match, overallIdx === 0, overallIdx + 1)
                          })}
                        </div>
                      </div>
                    )
                  })}

                  {/* Category CTA: link to category page where filter pills live */}
                  {queryType === 'category' && categoryCtaSlug && (
                    <div style={{ marginTop: '24px', textAlign: 'center' }}>
                      <Link href={`/${categoryCtaSlug}`} style={{ color: '#2563eb', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }}>
                        Browse all {CATEGORY_LABELS[categoryCtaSlug] ?? 'agents'} agents and filter by use case →
                      </Link>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* Stacks tab */}
          {activeTab === 'stacks' && (
            <>
              {stacks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 0' }}>
                  <p style={{ fontSize: '18px', color: '#6b7280' }}>No matching stacks found yet.</p>
                  <p style={{ fontSize: '14px', color: '#9ca3af', marginTop: '8px' }}>
                    <Link href="/stacks" style={{ color: '#2563eb' }}>Browse all stacks</Link> or <Link href="/stacks/submit" style={{ color: '#2563eb' }}>submit your own</Link>.
                  </p>
                </div>
              ) : (
                <>
                  <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '24px' }}>
                    {stacks.length} workflow stack{stacks.length !== 1 ? 's' : ''} featuring agents that match your query
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {stacks.map((stack, i) => (
                      <Link key={stack.id} href={`/stacks/${stack.slug}`} style={{ textDecoration: 'none' }}>
                        <div style={{ background: '#fff', border: i === 0 ? '2px solid #2563eb' : '1px solid #e5e7eb', borderRadius: '12px', padding: '24px', position: 'relative', cursor: 'pointer' }}>
                          {i === 0 && (
                            <div style={{ position: 'absolute', top: '-12px', left: '20px', background: '#2563eb', color: '#fff', fontSize: '11px', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', letterSpacing: '0.05em' }}>
                              BEST MATCH
                            </div>
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', gap: '1rem' }}>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{ backgroundColor: '#f3f4f6', color: '#6b7280', fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                {CATEGORY_SHORT_LABELS[stack.primary_category] ?? stack.primary_category}
                              </span>
                              {stack.is_editorial && (
                                <span style={{ backgroundColor: '#eff6ff', color: '#2563eb', fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px' }}>
                                  Editorial
                                </span>
                              )}
                            </div>
                            <span style={{ color: DIFFICULTY_COLORS[stack.difficulty] ?? '#6b7280', fontSize: '12px', fontWeight: 600, flexShrink: 0, textTransform: 'capitalize' }}>
                              {stack.difficulty}
                            </span>
                          </div>
                          <h3 style={{ fontSize: '17px', fontWeight: '700', color: '#111827', marginBottom: '6px' }}>{stack.name}</h3>
                          <p style={{ fontSize: '14px', color: '#6b7280', lineHeight: '1.6', marginBottom: '16px' }}>{stack.tagline}</p>

                          {stack.agents && stack.agents.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              {stack.agents.map((agent, idx) => (
                                <div key={agent.agent_slug} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '6px', padding: '3px 8px', fontSize: '12px', color: '#374151', fontWeight: 500 }}>
                                    {agent.name ?? agent.agent_slug}
                                  </span>
                                  {idx < stack.agents.length - 1 && (
                                    <span style={{ color: '#d1d5db', fontSize: '12px' }}>→</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div style={{ marginTop: '24px', textAlign: 'center' }}>
                    <Link href="/stacks" style={{ color: '#2563eb', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }}>
                      Browse all stacks →
                    </Link>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* AI Automation Agencies CTA */}
      <div style={{ background: '#1e3a5f', marginTop: '60px', padding: '60px 24px' }}>
        <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
          <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#fff', marginBottom: '12px' }}>
            Need help implementing an AI agent?
          </h2>
          <p style={{ fontSize: '16px', color: '#93c5fd', marginBottom: '8px', lineHeight: '1.6' }}>
            Browse our directory of AI automation agencies: firms that design, build, and deploy AI agents and workflow automations for your business.
          </p>
          <p style={{ fontSize: '14px', color: '#60a5fa', marginBottom: '32px' }}>
            Find the right partner to build your custom AI solution.
          </p>
          <Link href="/ai-automation-agencies"
            style={{ display: 'inline-block', background: '#059669', color: '#fff', borderRadius: '8px', padding: '14px 32px', fontSize: '16px', fontWeight: '700', textDecoration: 'none' }}>
            Browse AI Automation Agencies →
          </Link>
          <p style={{ fontSize: '13px', color: '#60a5fa', marginTop: '16px' }}>
            Are you an AI automation agency? <Link href="/submit-agency" style={{ color: '#fff', textDecoration: 'underline' }}>Apply to be listed →</Link>
          </p>
        </div>
      </div>
    </>
  )
}

function inferCategoryFromMatches(matches: Match[]): string | null {
  const counts: Record<string, number> = {}
  for (const m of matches) {
    if (m.primary_category) {
      counts[m.primary_category] = (counts[m.primary_category] || 0) + 1
    }
  }
  let best: string | null = null
  let bestCount = 0
  for (const [cat, count] of Object.entries(counts)) {
    if (count > bestCount) { best = cat; bestCount = count }
  }
  return best
}

export default function FindClient() {
  return (
    <Suspense fallback={<div style={{ minHeight: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
      <FindClientInner />
    </Suspense>
  )
}
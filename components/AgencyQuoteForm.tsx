'use client'
// The "Request a quote" form on an agency page (ruled 2026-12-11, changed
// 2026-12-12, Heather). Every rule it shows the buyer comes from
// lib/agencyLeadForm, which the route checks again. A free listing's request is
// held only when it is not the listing's first request AND a Verified agency
// serves the buyer's country and budget; the buyer is told so BEFORE sending and
// may tick a box to also send it now to those Verified agencies.
import { useEffect, useState } from 'react'
import { LEAD_BUDGETS, LEAD_TIMELINES, LEAD_HOLD_DAYS, LEAD_NEED_MIN, LEAD_NEED_MAX, LEAD_COUNTRIES, cleanLead, validateLead, servesBuyer, type LeadMatchCandidate } from '@/lib/agencyLeadForm'

function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('')
  return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
}

const label: React.CSSProperties = { display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }
const input: React.CSSProperties = { width: '100%', padding: '0.625rem 0.75rem', border: '1px solid #D1D5DB', borderRadius: '0.5rem', fontSize: '0.9375rem', color: '#111827', background: 'white', boxSizing: 'border-box' }

export default function AgencyQuoteForm({ agencySlug, agencyName, verified, freeFirst, candidates }: {
  agencySlug: string
  agencyName: string
  verified: boolean
  freeFirst: boolean // a free listing whose next request is its free first one
  candidates: LeadMatchCandidate[] // Verified agencies, closest first
}) {
  const [started, setStarted] = useState(0)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [need, setNeed] = useState('')
  const [budget, setBudget] = useState('')
  const [timeline, setTimeline] = useState('')
  const [country, setCountry] = useState('')
  const [phone, setPhone] = useState('')
  const [share, setShare] = useState(false)
  const [website, setWebsite] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<{ outcome: string; shared: string[] } | null>(null)

  // Held only when it would be: not Verified, not the free first request, and a
  // Verified agency serves this buyer. Known once country and budget are chosen.
  const shareNames = !verified && !freeFirst && country && budget ? servesBuyer(candidates, country, budget).slice(0, 3).map(c => c.name) : []
  const willHold = shareNames.length > 0

  useEffect(() => { setStarted(Date.now()) }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const body = { agency: agencySlug, name, email, company, need, budget, timeline, country, phone, share: willHold && share, website, started, page: window.location.pathname }
    const problem = validateLead(cleanLead(body))
    if (problem) { setError(problem); return }
    setError(null)
    setSending(true)
    try {
      const r = await fetch('/api/agency-quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error ?? 'Something went wrong. Please try again.'); return }
      setDone({ outcome: typeof j.outcome === 'string' ? j.outcome : 'delivered', shared: Array.isArray(j.shared) ? j.shared : [] })
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (done) {
    return (
      <div className="agency-quote-box" style={{ background: '#F0FDF4', borderColor: '#A7F3D0' }}>
        <p style={{ fontWeight: 700, color: '#065F46', margin: '0 0 0.375rem' }}>Request sent</p>
        <p style={{ fontSize: '0.875rem', color: '#065F46', lineHeight: 1.6, margin: 0 }}>
          {done.outcome === 'held'
            ? 'We are holding your request until ' + agencyName + ' verifies its listing, for up to ' + LEAD_HOLD_DAYS + ' days, and we will email you either way.'
            : done.outcome === 'flagged'
              ? 'We have received your request. We check some requests by hand before passing them on, and we will email you within a business day.'
              : 'We sent your request to ' + agencyName + '. They will reply to you by email.'}
          {done.shared.length > 0 && ' We also sent it to ' + listNames(done.shared) + '.'}
          {' A copy is in your inbox.'}
        </p>
      </div>
    )
  }

  return (
    <form className="agency-quote-box" onSubmit={submit} noValidate>
      <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>Request a quote from {agencyName}</h2>
      <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0 0 1rem' }}>Free for you. We pass your request on by email and take no fee.</p>

      <div className="agency-quote-grid">
        <div><label style={label} htmlFor="q-name">Your name</label><input id="q-name" style={input} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></div>
        <div><label style={label} htmlFor="q-email">Work email</label><input id="q-email" type="email" style={input} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><label style={label} htmlFor="q-company">Company <span style={{ fontWeight: 400, color: '#9CA3AF' }}>(optional)</span></label><input id="q-company" style={input} value={company} onChange={e => setCompany(e.target.value)} autoComplete="organization" /></div>
        <div><label style={label} htmlFor="q-phone">Phone <span style={{ fontWeight: 400, color: '#9CA3AF' }}>(optional)</span></label><input id="q-phone" type="tel" style={input} value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" placeholder="With country code" /></div>
        <div>
          <label style={label} htmlFor="q-country">Your country</label>
          <select id="q-country" style={input} value={country} onChange={e => { setCountry(e.target.value); setShare(false) }} autoComplete="country">
            <option value="">Choose one</option>
            {LEAD_COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label style={label} htmlFor="q-budget">Budget</label>
          <select id="q-budget" style={input} value={budget} onChange={e => { setBudget(e.target.value); setShare(false) }}>
            <option value="">Choose one</option>
            {LEAD_BUDGETS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>
      <div style={{ marginTop: '0.875rem' }}>
        <label style={label} htmlFor="q-need">What do you need built?</label>
        <textarea id="q-need" style={{ ...input, minHeight: '7rem', resize: 'vertical' }} value={need} maxLength={LEAD_NEED_MAX} onChange={e => setNeed(e.target.value)} placeholder="The process you want automated, the tools you use, and what a good result looks like." />
        <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '0.25rem 0 0' }}>{need.trim().length < LEAD_NEED_MIN ? 'At least ' + LEAD_NEED_MIN + ' characters.' : need.length + ' of ' + LEAD_NEED_MAX}</p>
      </div>
      <div style={{ marginTop: '0.875rem', maxWidth: '20rem' }}>
        <label style={label} htmlFor="q-timeline">Timeline <span style={{ fontWeight: 400, color: '#9CA3AF' }}>(optional)</span></label>
        <select id="q-timeline" style={input} value={timeline} onChange={e => setTimeline(e.target.value)}>
          <option value="">Choose one</option>
          {LEAD_TIMELINES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Honeypot: hidden from people. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="q-website">Website</label>
        <input id="q-website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
      </div>

      {willHold && (
        <div style={{ marginTop: '1rem', padding: '0.875rem 1rem', background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '0.5rem' }}>
          <p style={{ fontSize: '0.875rem', color: '#92400E', lineHeight: 1.6, margin: 0 }}>
            <strong>{agencyName} has not verified its listing yet.</strong> We will hold your request until it does, for up to {LEAD_HOLD_DAYS} days, and email you either way. If it does not verify, your request is not passed on and we delete your details.
          </p>
          {(
            <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', marginTop: '0.75rem', fontSize: '0.875rem', color: '#374151', lineHeight: 1.5, cursor: 'pointer' }}>
              <input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} style={{ marginTop: '0.2rem' }} />
              <span>Also send my request now to {listNames(shareNames)}, {shareNames.length === 1 ? 'a Verified agency' : 'Verified agencies'} that {shareNames.length === 1 ? 'does' : 'do'} similar work. They may contact me.</span>
            </label>
          )}
        </div>
      )}

      {error && <p role="alert" style={{ fontSize: '0.875rem', color: '#B91C1C', margin: '0.875rem 0 0' }}>{error}</p>}

      <button type="submit" disabled={sending} style={{ marginTop: '1rem', padding: '0.75rem 1.5rem', background: sending ? '#6B7280' : '#047857', color: 'white', border: 'none', borderRadius: '0.5rem', fontSize: '0.9375rem', fontWeight: 700, cursor: sending ? 'default' : 'pointer' }}>
        {sending ? 'Sending...' : 'Send request'}
      </button>
      <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '0.625rem 0 0', lineHeight: 1.5 }}>
        {verified
          ? 'We share your name, email, phone, company and request with ' + agencyName + ' only.'
          : willHold
            ? 'We share your name, email, phone, company and request with ' + agencyName + ' only if it verifies, and with the agencies named above only if you tick the box.'
            : 'We share your name, email, phone, company and request with ' + agencyName + ' only.'}
      </p>
    </form>
  )
}

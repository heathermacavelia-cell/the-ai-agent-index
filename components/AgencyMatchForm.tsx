'use client'
// The "Get matched" form (ruled 2026-12-12, Heather). One brief goes to up to
// MATCH_MAX agencies, closest fit to the service, the buyer's country and the budget; who
// receives it is decided on the server (lib/agencyMatch.ts, app/api/agency-match).
// The buyer is told BEFORE sending who will see their details, and AFTER sending
// exactly which agencies received them.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { LEAD_BUDGETS, LEAD_TIMELINES, LEAD_NEED_MIN, LEAD_NEED_MAX, LEAD_COUNTRIES } from '@/lib/agencyLeadForm'
import { MATCH_MAX, MATCH_SERVICES, cleanMatch, validateMatch } from '@/lib/agencyMatch'

const label: React.CSSProperties = { display: 'block', fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }
const input: React.CSSProperties = { width: '100%', padding: '0.625rem 0.75rem', border: '1px solid #D1D5DB', borderRadius: '0.5rem', fontSize: '0.9375rem', color: '#111827', background: 'white', boxSizing: 'border-box' }
const optional = <span style={{ fontWeight: 400, color: '#9CA3AF' }}>(optional)</span>

type Done = { outcome: 'matched' | 'none' | 'flagged'; agencies: { name: string; slug: string }[] }

export default function AgencyMatchForm({ initialService = '', initialCountry = '' }: { initialService?: string; initialCountry?: string }) {
  const [started, setStarted] = useState(0)
  const [service, setService] = useState(initialService)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [need, setNeed] = useState('')
  const [budget, setBudget] = useState('')
  const [timeline, setTimeline] = useState('')
  const [country, setCountry] = useState(initialCountry)
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<Done | null>(null)

  useEffect(() => { setStarted(Date.now()) }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const body = { service, name, email, company, need, budget, timeline, country, phone, website, started, page: window.location.pathname }
    const problem = validateMatch(cleanMatch(body))
    if (problem) { setError(problem); return }
    setError(null)
    setSending(true)
    try {
      const r = await fetch('/api/agency-match', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error ?? 'Something went wrong. Please try again.'); return }
      const agencies = Array.isArray(j.agencies) ? j.agencies.filter((a: any) => a && typeof a.name === 'string' && typeof a.slug === 'string') : []
      setDone({ outcome: j.outcome === 'matched' && agencies.length > 0 ? 'matched' : j.outcome === 'none' ? 'none' : 'flagged', agencies })
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const css = (
    <style>{`
      .gm-box { position: relative; border: 1px solid #E5E7EB; border-radius: 0.75rem; padding: 1.5rem; background: white; max-width: 46rem; }
      .gm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.875rem; }
      .gm-box ul { margin: 0.5rem 0 0.75rem; padding-left: 1.25rem; }
      .gm-box li { font-size: 0.9375rem; line-height: 1.7; }
      @media (max-width: 640px) { .gm-grid { grid-template-columns: 1fr; } .gm-box { padding: 1.125rem; } }
    `}</style>
  )

  if (done) {
    const good = done.outcome === 'matched'
    return (
      <div className="gm-box" role="status" style={good ? { background: '#F0FDF4', borderColor: '#A7F3D0' } : { background: '#FFFBEB', borderColor: '#FDE68A' }}>
        {css}
        {good ? (
          <>
            <p style={{ fontWeight: 700, color: '#065F46', margin: '0 0 0.375rem' }}>Request sent to {done.agencies.length === 1 ? 'one agency' : done.agencies.length + ' agencies'}</p>
            <ul>
              {done.agencies.map(a => <li key={a.slug}><Link href={'/agencies/' + a.slug} style={{ color: '#047857', fontWeight: 600 }}>{a.name}</Link></li>)}
            </ul>
            <p style={{ fontSize: '0.875rem', color: '#065F46', lineHeight: 1.6, margin: 0 }}>
              {done.agencies.length === 1 ? 'It replies' : 'Each one replies'} to you by email. We sent your request to no other agency. A copy is in your inbox.
            </p>
          </>
        ) : done.outcome === 'none' ? (
          <>
            <p style={{ fontWeight: 700, color: '#92400E', margin: '0 0 0.375rem' }}>We could not match your request automatically</p>
            <p style={{ fontSize: '0.875rem', color: '#92400E', lineHeight: 1.6, margin: 0 }}>
              No agency on our list that we can send it to works in your part of the world, so we have not sent your request to any agency. You can <Link href="/ai-automation-agencies" style={{ color: '#92400E', fontWeight: 600, textDecoration: 'underline' }}>browse every agency</Link> and contact one yourself. We emailed you a copy: reply to it if you would like us to look by hand.
            </p>
          </>
        ) : (
          <>
            <p style={{ fontWeight: 700, color: '#92400E', margin: '0 0 0.375rem' }}>Request received</p>
            <p style={{ fontSize: '0.875rem', color: '#92400E', lineHeight: 1.6, margin: 0 }}>We check some requests by hand before passing them on, and we will email you within a business day.</p>
          </>
        )}
      </div>
    )
  }

  return (
    <form className="gm-box" onSubmit={submit} noValidate>
      {css}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>Tell us what you need</h2>
      <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0 0 1rem' }}>Free for you. We pass your request on by email and take no fee.</p>

      <div style={{ marginBottom: '0.875rem', maxWidth: '24rem' }}>
        <label style={label} htmlFor="gm-service">What kind of work is it?</label>
        <select id="gm-service" style={input} value={service} onChange={e => setService(e.target.value)}>
          <option value="">Not sure</option>
          {MATCH_SERVICES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </div>

      <div className="gm-grid">
        <div><label style={label} htmlFor="gm-name">Your name</label><input id="gm-name" style={input} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></div>
        <div><label style={label} htmlFor="gm-email">Work email</label><input id="gm-email" type="email" style={input} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></div>
        <div><label style={label} htmlFor="gm-company">Company {optional}</label><input id="gm-company" style={input} value={company} onChange={e => setCompany(e.target.value)} autoComplete="organization" /></div>
        <div><label style={label} htmlFor="gm-phone">Phone {optional}</label><input id="gm-phone" type="tel" style={input} value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" placeholder="With country code" /></div>
        <div>
          <label style={label} htmlFor="gm-country">Your country</label>
          <select id="gm-country" style={input} value={country} onChange={e => setCountry(e.target.value)} autoComplete="country">
            <option value="">Choose one</option>
            {LEAD_COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label style={label} htmlFor="gm-budget">Budget</label>
          <select id="gm-budget" style={input} value={budget} onChange={e => setBudget(e.target.value)}>
            <option value="">Choose one</option>
            {LEAD_BUDGETS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      </div>
      <div style={{ marginTop: '0.875rem' }}>
        <label style={label} htmlFor="gm-need">What do you need built?</label>
        <textarea id="gm-need" style={{ ...input, minHeight: '8rem', resize: 'vertical' }} value={need} maxLength={LEAD_NEED_MAX} onChange={e => setNeed(e.target.value)} placeholder="The process you want automated, the tools you use, and what a good result looks like." />
        <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '0.25rem 0 0' }}>{need.trim().length < LEAD_NEED_MIN ? 'At least ' + LEAD_NEED_MIN + ' characters.' : need.length + ' of ' + LEAD_NEED_MAX}</p>
      </div>
      <div style={{ marginTop: '0.875rem', maxWidth: '20rem' }}>
        <label style={label} htmlFor="gm-timeline">Timeline {optional}</label>
        <select id="gm-timeline" style={input} value={timeline} onChange={e => setTimeline(e.target.value)}>
          <option value="">Choose one</option>
          {LEAD_TIMELINES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* Honeypot: hidden from people. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label htmlFor="gm-website">Website</label>
        <input id="gm-website" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} />
      </div>

      {error && <p role="alert" style={{ fontSize: '0.875rem', color: '#B91C1C', margin: '0.875rem 0 0' }}>{error}</p>}

      <button type="submit" disabled={sending} style={{ marginTop: '1rem', padding: '0.75rem 1.5rem', background: sending ? '#6B7280' : '#047857', color: 'white', border: 'none', borderRadius: '0.5rem', fontSize: '0.9375rem', fontWeight: 700, cursor: sending ? 'default' : 'pointer' }}>
        {sending ? 'Matching...' : 'Get matched'}
      </button>
      <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: '0.625rem 0 0', lineHeight: 1.5 }}>
        We share your name, email, phone, company and request with the agencies we match you to, {MATCH_MAX} at most, and with no one else. We show you their names as soon as you send, and email you a copy.
      </p>
    </form>
  )
}

'use client'
// THE 'COMPLETE YOUR LISTING' FORM (Heather 2026-12-10). Shows only the
// questions the listing lacks (the page works that out and passes `missing`).
// Every question is optional, but at least one must be answered. Lists and
// checks live in lib/completeForm.ts and lib/vendorForm.ts, which the route reads too.
import { useState } from 'react'
import {
  BILLING_PERIOD_OPTIONS, CERT_OPTIONS, CONTRACT_OPTIONS, CURRENCY_OPTIONS, DATA_TRAINING_OPTIONS,
  HUMAN_IN_LOOP_OPTIONS, LIMITS,
} from '@/lib/vendorForm'
import type { Missing } from '@/lib/completeForm'

const inputStyle = { width: '100%', padding: '0.625rem 0.875rem', border: '1px solid #E5E7EB', borderRadius: '0.5rem', fontSize: '0.9375rem', outline: 'none', boxSizing: 'border-box' as const, backgroundColor: 'white', color: '#111827', fontFamily: 'inherit' }
const labelStyle = { display: 'block' as const, fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }
const note = { fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem', lineHeight: 1.5 }
const block = { paddingTop: '1.25rem', borderTop: '1px solid #F3F4F6', display: 'flex', flexDirection: 'column' as const, gap: '0.75rem' }

const EMPTY = {
  integrations: '', integrations_url: '', security_url: '', data_training: '', data_training_url: '',
  human_in_loop: '', starting_price: '', price_currency: 'USD', billing_period: '', pricing_url: '',
  contract_type: '', contract_url: '', vendor_about: '',
}

export default function CompleteListingForm({ slug, token, name, site, missing, currency }: { slug: string; token: string; name: string; site: string; missing: Missing; currency: string }) {
  const [f, setF] = useState({ ...EMPTY, price_currency: CURRENCY_OPTIONS.includes(currency) ? currency : 'USD' })
  const [certs, setCerts] = useState<string[]>([])
  const [noIntegrations, setNoIntegrations] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const set = (k: keyof typeof EMPTY, v: string) => setF(p => ({ ...p, [k]: v }))

  async function submit() {
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/complete-listing', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, slug, token, security_certifications: certs, no_integrations: noIntegrations }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not send your answers')
      setDone(true)
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (done) {
    return (
      <div style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '0.875rem', padding: '1.5rem', marginTop: '1.5rem' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#166534', margin: '0 0 0.5rem' }}>Thank you. We have your answers.</h2>
        <p style={{ fontSize: '0.9375rem', color: '#166534', lineHeight: 1.6, margin: 0 }}>We look them over and add them to the {name} listing, marked as supplied by you. We will email you when they are live.</p>
      </div>
    )
  }

  const url = (k: keyof typeof EMPTY, label: string) => (
    <div>
      <label style={labelStyle}>{label}</label>
      <input type="url" value={f[k]} onChange={e => set(k, e.target.value)} placeholder={'https://' + site + '/...'} style={inputStyle} />
      <p style={note}>Must be a page on {site}. It is shown on the listing as text.</p>
    </div>
  )
  const select = (k: keyof typeof EMPTY, label: string, options: readonly { value: string; label: string }[]) => (
    <div>
      <label style={labelStyle}>{label}</label>
      <select value={f[k]} onChange={e => set(k, e.target.value)} style={inputStyle}>
        <option value="">Leave unanswered</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )

  return (
    <div className="clf" style={{ backgroundColor: 'white', borderRadius: '0.875rem', border: '1px solid #E5E7EB', padding: '2rem', marginTop: '1.5rem' }}>
      <style>{'@media (max-width: 640px) { .clf { padding: 1.25rem !important; } }'}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#374151', lineHeight: 1.6, backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.5rem', padding: '0.75rem 0.875rem' }}>
          These are the details the {name} listing is missing. Answer the ones you can and leave the rest blank. Your answers are shown on the listing as <strong>supplied by the vendor</strong>. Nothing else on the listing changes.
        </p>

        {missing.integrations && (
          <div style={{ ...block, borderTop: 'none', paddingTop: 0 }}>
            <div>
              <label style={labelStyle}>Integrations</label>
              <textarea value={f.integrations} onChange={e => set('integrations', e.target.value)} rows={2} disabled={noIntegrations}
                placeholder="Salesforce, HubSpot, Slack, ..." style={{ ...inputStyle, resize: 'vertical' }} />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: '#374151', marginTop: '0.375rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={noIntegrations} onChange={e => setNoIntegrations(e.target.checked)} /> No integrations
              </label>
              <p style={note}>Product names, separated by commas, up to {LIMITS.integrations}.</p>
            </div>
            {!noIntegrations && f.integrations.trim() !== '' && url('integrations_url', 'Page that lists your integrations')}
          </div>
        )}

        {missing.security && (
          <div style={block}>
            <div>
              <label style={labelStyle}>Security certifications</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                {CERT_OPTIONS.map(c => {
                  const on = certs.includes(c)
                  return (
                    <button key={c} type="button" aria-pressed={on} onClick={() => setCerts(on ? certs.filter(x => x !== c) : [...certs, c])}
                      style={{ fontSize: '0.8125rem', fontFamily: 'inherit', padding: '0.3125rem 0.625rem', borderRadius: '999px', cursor: 'pointer', border: '1px solid ' + (on ? '#2563EB' : '#D1D5DB'), backgroundColor: on ? '#EFF6FF' : 'white', color: on ? '#1D4ED8' : '#374151', fontWeight: on ? 700 : 500 }}>
                      {c}
                    </button>
                  )
                })}
              </div>
              <p style={note}>Only certifications or compliance your own site states.</p>
            </div>
            {certs.length > 0 && url('security_url', 'Security or trust page that states them')}
          </div>
        )}

        {missing.data_training && (
          <div style={block}>
            {select('data_training', 'Is customer data used to train models?', DATA_TRAINING_OPTIONS)}
            {f.data_training && url('data_training_url', 'Page that states it')}
          </div>
        )}

        {missing.human_in_loop && (
          <div style={block}>
            {select('human_in_loop', 'Human approval', HUMAN_IN_LOOP_OPTIONS)}
          </div>
        )}

        {(missing.price || missing.billing) && (
          <div style={block}>
            {missing.price && (
              <div>
                <label style={labelStyle}>Starting price</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select value={f.price_currency} onChange={e => set('price_currency', e.target.value)} style={{ ...inputStyle, width: '6rem' }} aria-label="Currency">
                    {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input type="number" min="0" value={f.starting_price} onChange={e => set('starting_price', e.target.value)} placeholder="0 if the entry plan is free" style={inputStyle} />
                </div>
                <p style={note}>The lowest published price.</p>
              </div>
            )}
            {missing.billing && select('billing_period', missing.price ? 'That price is billed' : 'Your starting price is billed', BILLING_PERIOD_OPTIONS.filter(o => o.value !== 'one-time'))}
            {(f.starting_price !== '' || f.billing_period !== '') && url('pricing_url', 'Pricing page')}
          </div>
        )}

        {missing.contract && (
          <div style={block}>
            {select('contract_type', 'Contract terms', CONTRACT_OPTIONS)}
            {f.contract_type && url('contract_url', 'Page that states them')}
          </div>
        )}

        {missing.about && (
          <div style={block}>
            <div>
              <label style={labelStyle}>About the product, in your own words</label>
              <textarea value={f.vendor_about} onChange={e => set('vendor_about', e.target.value)} rows={4} maxLength={LIMITS.about}
                placeholder="A short paragraph." style={{ ...inputStyle, resize: 'vertical' }} />
              <p style={note}>{f.vendor_about.length}/{LIMITS.about} characters. Shown under the heading &quot;From the vendor&quot;, below our own description.</p>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '0.5rem', padding: '0.75rem 1rem' }}>
            <p style={{ fontSize: '0.875rem', color: '#B91C1C', margin: 0 }}>{error}</p>
          </div>
        )}
        <button onClick={submit} disabled={submitting}
          style={{ width: '100%', padding: '0.875rem', backgroundColor: submitting ? '#93C5FD' : '#2563EB', color: 'white', border: 'none', borderRadius: '0.625rem', fontSize: '1rem', fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer' }}>
          {submitting ? 'Sending...' : 'Send my answers'}
        </button>
        <p style={{ ...note, marginTop: 0 }}>Want something else changed on the listing? Reply to our email.</p>
      </div>
    </div>
  )
}

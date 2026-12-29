'use client'
// THE FREE LISTING FORM (Heather 2026-12-10). A free listing is a full listing
// built from what the vendor types here, shown as vendor-supplied and not
// audited. Our check is only whether the product qualifies: blanks stay blank,
// so every field that matters is mandatory. New free listings carry no link to
// the vendor's site; the source pages given here are shown as plain text.
// Lists and checks live in lib/vendorForm.ts, which the route reads too.
import { useState } from 'react'
import { CATEGORIES as REGISTRY } from '@/lib/categories'
import { CUSTOMER_SEGMENT_OPTIONS } from '@/lib/taxonomy'
import {
  AGENT_TYPES_BY_CATEGORY, CAPABILITY_OPTIONS, MAX_CAPABILITIES, PRICING_MODEL_OPTIONS, CURRENCY_OPTIONS,
  BILLING_PERIOD_OPTIONS, DEPLOYMENT_METHOD_OPTIONS, DEPLOYMENT_DIFFICULTY_OPTIONS, HUMAN_IN_LOOP_OPTIONS,
  MCP_OPTIONS, CERT_OPTIONS, DATA_TRAINING_OPTIONS, CONTRACT_OPTIONS, LIMITS, optionLabel, validateFreeForm,
} from '@/lib/vendorForm'

const inputStyle = { width: '100%', padding: '0.625rem 0.875rem', border: '1px solid #E5E7EB', borderRadius: '0.5rem', fontSize: '0.9375rem', outline: 'none', boxSizing: 'border-box' as const, backgroundColor: 'white', color: '#111827', fontFamily: 'inherit' }
const labelStyle = { display: 'block' as const, fontSize: '0.875rem', fontWeight: 600, color: '#374151', marginBottom: '0.375rem' }
const note = { fontSize: '0.75rem', color: '#6B7280', marginTop: '0.25rem', lineHeight: 1.5 }
const sectionTitle = { fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase' as const, letterSpacing: '0.08em', margin: '0.5rem 0 0', paddingTop: '1.25rem', borderTop: '1px solid #F3F4F6' }
const Req = () => <span style={{ color: '#EF4444' }}> *</span>

const EMPTY = {
  name: '', developer: '', website_url: '', submitter_email: '', short_description: '',
  primary_category: '', agent_type: '', customer_segment: '', best_for: '',
  pricing_model: '', starting_price: '', price_currency: 'USD', billing_period: '', pricing_url: '',
  deployment_difficulty: '', integrations: '', integrations_url: '',
  mcp_claim: '', mcp_docs_url: '', human_in_loop: '', logo_url: '', vendor_about: '',
  security_url: '', data_training: '', data_training_url: '', contract_type: '', contract_url: '',
}

function Chips({ options, selected, onToggle, max }: { options: { value: string; label: string }[]; selected: string[]; onToggle: (v: string) => void; max?: number }) {
  return (
    <div className="fvf-chips" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
      {options.map(o => {
        const on = selected.includes(o.value)
        const full = !on && max !== undefined && selected.length >= max
        return (
          <button key={o.value} type="button" aria-pressed={on} disabled={full} onClick={() => onToggle(o.value)}
            style={{ fontSize: '0.8125rem', fontFamily: 'inherit', padding: '0.3125rem 0.625rem', borderRadius: '999px', cursor: full ? 'not-allowed' : 'pointer', border: '1px solid ' + (on ? '#2563EB' : '#D1D5DB'), backgroundColor: on ? '#EFF6FF' : 'white', color: on ? '#1D4ED8' : full ? '#9CA3AF' : '#374151', fontWeight: on ? 700 : 500 }}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export default function FreeVendorForm({ onSwitch, onSubmitted }: { onSwitch: () => void; onSubmitted: (name: string) => void }) {
  const [f, setF] = useState(EMPTY)
  const [capabilities, setCapabilities] = useState<string[]>([])
  const [deployment, setDeployment] = useState<string[]>([])
  const [certs, setCerts] = useState<string[]>([])
  const [useCases, setUseCases] = useState<string[]>(['', '', ''])
  const [noIntegrations, setNoIntegrations] = useState(false)
  const [interestedInAds, setInterestedInAds] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const set = (k: keyof typeof EMPTY, v: string) => setF(p => ({ ...p, [k]: v }))
  const toggle = (arr: string[], setArr: (a: string[]) => void) => (v: string) => setArr(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])
  const descLen = f.short_description.trim().length
  const types = AGENT_TYPES_BY_CATEGORY[f.primary_category] ?? []
  const priced = f.pricing_model !== '' && f.pricing_model !== 'free' && f.pricing_model !== 'custom'
  const claimsMcp = f.mcp_claim === 'client' || f.mcp_claim === 'server' || f.mcp_claim === 'both'

  function payload() {
    return {
      ...f, capability_tags: capabilities, deployment_method: deployment, security_certifications: certs,
      use_cases: useCases.map(u => u.trim()), no_integrations: noIntegrations,
      interested_in_ads: interestedInAds, selected_tier: 'self',
    }
  }

  async function submit() {
    setError('')
    const body = payload()
    const check = validateFreeForm(body)
    if (!check.ok) { setError(check.error); return }
    setSubmitting(true)
    try {
      const res = await fetch('/api/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Submission failed')
      onSubmitted(f.name.trim())
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const two = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }
  const text = (k: keyof typeof EMPTY, label: string, placeholder: string, opts: { req?: boolean; type?: string; help?: string; max?: number } = {}) => (
    <div>
      <label style={labelStyle}>{label}{opts.req !== false && <Req />}</label>
      <input type={opts.type ?? 'text'} value={f[k]} maxLength={opts.max} onChange={e => set(k, e.target.value)} placeholder={placeholder} style={inputStyle} />
      {opts.help && <p style={note}>{opts.help}</p>}
    </div>
  )
  const select = (k: keyof typeof EMPTY, label: string, options: readonly { value: string; label: string }[], opts: { req?: boolean; blank?: string; help?: string } = {}) => (
    <div>
      <label style={labelStyle}>{label}{opts.req !== false && <Req />}</label>
      <select value={f[k]} onChange={e => set(k, e.target.value)} style={inputStyle}>
        <option value="">{opts.blank ?? 'Select...'}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {opts.help && <p style={note}>{opts.help}</p>}
    </div>
  )

  return (
    <div className="fvf" style={{ backgroundColor: 'white', borderRadius: '0.875rem', border: '1px solid #E5E7EB', padding: '2rem', marginTop: '1.5rem' }}>
      <style>{'@media (max-width: 640px) { .fvf { padding: 1.25rem !important; } .fvf .fvf-two { grid-template-columns: 1fr !important; } }'}</style>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#111827', margin: 0 }}>Free listing: your product details</h2>
          <button type="button" onClick={onSwitch} style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.8125rem', fontWeight: 600, color: '#2563EB', cursor: 'pointer', fontFamily: 'inherit' }}>
            Switch to the Editorial Review
          </button>
        </div>
        <p style={{ margin: 0, fontSize: '0.875rem', color: '#374151', lineHeight: 1.6, backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.5rem', padding: '0.75rem 0.875rem' }}>
          A free listing is built from what you enter here and shown as <strong>supplied by the vendor, not audited</strong>. We check that the product qualifies and publish it as written, so please be accurate and complete. Free listings do not link to your site. The pages you cite are shown as text. Fields marked <span style={{ color: '#EF4444' }}>*</span> are required.
        </p>

        <p style={{ ...sectionTitle, borderTop: 'none', paddingTop: 0 }}>The product</p>
        <div className="fvf-two" style={two}>
          {text('name', 'Product name', 'e.g. GitHub Copilot', { max: 80 })}
          {text('developer', 'Company', 'e.g. GitHub', { max: 80 })}
        </div>
        {/* No logo field (Heather 2026-12-10): a free listing shows the site icon. */}
        {text('website_url', 'Website', 'https://...', { type: 'url', help: 'Your product homepage. Every source link below must be on this site.' })}
        <div>
          <label style={labelStyle}>One-line description<Req /></label>
          <textarea value={f.short_description} onChange={e => set('short_description', e.target.value)} rows={3} maxLength={LIMITS.desc[1]}
            placeholder="What it does, who it is for, and what makes it different." style={{ ...inputStyle, resize: 'none' }} />
          <p style={{ ...note, color: descLen >= LIMITS.desc[0] && descLen <= LIMITS.desc[1] ? '#059669' : '#6B7280' }}>{descLen}/{LIMITS.desc[1]} characters (minimum {LIMITS.desc[0]}). Shown on your listing as you write it.</p>
        </div>
        <div className="fvf-two" style={two}>
          <div>
            <label style={labelStyle}>Category<Req /></label>
            <select value={f.primary_category} onChange={e => setF(p => ({ ...p, primary_category: e.target.value, agent_type: '' }))} style={inputStyle}>
              <option value="">Select category...</option>
              {REGISTRY.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Agent type</label>
            <select value={f.agent_type} onChange={e => set('agent_type', e.target.value)} style={inputStyle} disabled={!f.primary_category}>
              <option value="">{f.primary_category ? 'None of these fit' : 'Choose a category first'}</option>
              {types.map(t => <option key={t} value={t}>{optionLabel(t)}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label style={labelStyle}>Capabilities<Req /></label>
          <Chips options={CAPABILITY_OPTIONS} selected={capabilities} onToggle={toggle(capabilities, setCapabilities)} max={MAX_CAPABILITIES} />
          <p style={note}>{capabilities.length}/{MAX_CAPABILITIES} chosen. Pick the ones that describe the product best.</p>
        </div>
        <div>
          <label style={labelStyle}>Three use cases<Req /></label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {useCases.map((u, i) => (
              <input key={i} type="text" value={u} maxLength={LIMITS.useCase[1]} placeholder={'Use case ' + (i + 1) + ': a task a customer hands to the product'}
                onChange={e => setUseCases(useCases.map((x, j) => (j === i ? e.target.value : x)))} style={inputStyle} />
            ))}
          </div>
          <p style={note}>{LIMITS.useCase[0]} to {LIMITS.useCase[1]} characters each.</p>
        </div>
        <div className="fvf-two" style={two}>
          {select('customer_segment', 'Who it is for', CUSTOMER_SEGMENT_OPTIONS)}
          {text('best_for', 'Best for', 'e.g. Support teams that handle billing questions in Zendesk', { max: LIMITS.bestFor[1], help: LIMITS.bestFor[0] + ' to ' + LIMITS.bestFor[1] + ' characters.' })}
        </div>

        <p style={sectionTitle}>Pricing</p>
        <div className="fvf-two" style={two}>
          {select('pricing_model', 'Pricing model', PRICING_MODEL_OPTIONS)}
          <div>
            <label style={labelStyle}>Starting price{priced && <Req />}</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <select value={f.price_currency} onChange={e => set('price_currency', e.target.value)} style={{ ...inputStyle, width: '6rem' }} aria-label="Currency">
                {CURRENCY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="number" min="0" value={f.starting_price} onChange={e => set('starting_price', e.target.value)} placeholder="0 if the entry plan is free" style={inputStyle} disabled={f.pricing_model === 'free'} />
            </div>
            <p style={note}>The lowest published price. Leave blank only for custom, quote-only pricing.</p>
          </div>
        </div>
        <div className="fvf-two" style={two}>
          {priced && f.pricing_model !== 'one-time'
            ? select('billing_period', 'That price is billed', BILLING_PERIOD_OPTIONS.filter(o => o.value !== 'one-time'))
            : <div />}
          {text('pricing_url', 'Pricing page', 'https://yoursite.com/pricing', { type: 'url', req: priced, help: 'On your own site.' })}
        </div>

        <p style={sectionTitle}>How it works</p>
        <div>
          <label style={labelStyle}>How it is deployed<Req /></label>
          <Chips options={DEPLOYMENT_METHOD_OPTIONS} selected={deployment} onToggle={toggle(deployment, setDeployment)} />
        </div>
        <div className="fvf-two" style={two}>
          {select('deployment_difficulty', 'Setup difficulty', DEPLOYMENT_DIFFICULTY_OPTIONS)}
          {select('human_in_loop', 'Human approval', HUMAN_IN_LOOP_OPTIONS)}
        </div>
        <div>
          <label style={labelStyle}>Integrations<Req /></label>
          <textarea value={f.integrations} onChange={e => set('integrations', e.target.value)} rows={2} disabled={noIntegrations}
            placeholder="Salesforce, HubSpot, Slack, ..." style={{ ...inputStyle, resize: 'vertical' }} />
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: '#374151', marginTop: '0.375rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={noIntegrations} onChange={e => setNoIntegrations(e.target.checked)} /> No integrations
          </label>
          <p style={note}>Product names, separated by commas, up to {LIMITS.integrations}.</p>
        </div>
        {!noIntegrations && text('integrations_url', 'Integrations page', 'https://yoursite.com/integrations', { type: 'url', help: 'The page on your own site that lists them.' })}
        <div className="fvf-two" style={two}>
          {select('mcp_claim', 'MCP support', MCP_OPTIONS)}
          {text('mcp_docs_url', 'MCP documentation', 'https://docs.yoursite.com/mcp', { type: 'url', req: claimsMcp, help: 'Required for any MCP claim. Your own site or your GitHub.' })}
        </div>

        <p style={sectionTitle}>Optional, each with the page that states it</p>
        <div>
          <label style={labelStyle}>Security certifications</label>
          <Chips options={CERT_OPTIONS.map(c => ({ value: c, label: c }))} selected={certs} onToggle={toggle(certs, setCerts)} />
        </div>
        {certs.length > 0 && text('security_url', 'Security or trust page', 'https://yoursite.com/security', { type: 'url', help: 'The page on your own site that states these certifications.' })}
        <div className="fvf-two" style={two}>
          {select('data_training', 'Is customer data used to train models?', DATA_TRAINING_OPTIONS, { req: false, blank: 'Leave unanswered' })}
          {f.data_training ? text('data_training_url', 'Page that states it', 'https://yoursite.com/privacy', { type: 'url' }) : <div />}
        </div>
        <div className="fvf-two" style={two}>
          {select('contract_type', 'Contract terms', CONTRACT_OPTIONS, { req: false, blank: 'Leave unanswered' })}
          {f.contract_type ? text('contract_url', 'Page that states it', 'https://yoursite.com/terms', { type: 'url' }) : <div />}
        </div>
        <div>
          <label style={labelStyle}>About the product</label>
          <textarea value={f.vendor_about} onChange={e => set('vendor_about', e.target.value)} rows={4} maxLength={LIMITS.about}
            placeholder="A short paragraph in your own words." style={{ ...inputStyle, resize: 'vertical' }} />
          <p style={note}>{f.vendor_about.length}/{LIMITS.about} characters. Shown under the heading &quot;From the vendor&quot;.</p>
        </div>

        <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: '1.25rem' }}>
          {text('submitter_email', 'Your work email', 'you@yourcompany.com', { type: 'email', help: 'Never displayed publicly. We use it to tell you when the listing is live and to let you claim it.' })}
        </div>

        <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '0.75rem', padding: '1.25rem' }}>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={interestedInAds} onChange={e => setInterestedInAds(e.target.checked)} style={{ marginTop: '0.25rem', width: '1.125rem', height: '1.125rem', accentColor: '#D97706', cursor: 'pointer' }} />
            <div>
              <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#92400E', margin: '0 0 0.25rem' }}>I am interested in placement options for my listing</p>
              <p style={{ fontSize: '0.8125rem', color: '#A16207', lineHeight: 1.5, margin: 0 }}>Tick this and we will follow up with details. Placements are advertising products and never affect ratings or rankings.</p>
            </div>
          </label>
        </div>

        <p style={note}>Free listings are never charged.</p>
        {error && (
          <div role="alert" style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '0.5rem', padding: '0.75rem 1rem' }}>
            <p style={{ fontSize: '0.875rem', color: '#B91C1C', margin: 0 }}>{error}</p>
          </div>
        )}
        <button onClick={submit} disabled={submitting}
          style={{ width: '100%', padding: '0.875rem', backgroundColor: submitting ? '#93C5FD' : '#2563EB', color: 'white', border: 'none', borderRadius: '0.625rem', fontSize: '1rem', fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer' }}>
          {submitting ? 'Submitting...' : 'Submit agent'}
        </button>
        {/* New tab, so a filled-in form is not lost. */}
        <p style={{ fontSize: '0.75rem', color: '#6B7280', textAlign: 'center', lineHeight: 1.5, margin: 0 }}>
          By submitting, you agree to our <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB', textDecoration: 'underline' }}>terms</a>. What a free listing includes can change.
        </p>
      </div>
    </div>
  )
}

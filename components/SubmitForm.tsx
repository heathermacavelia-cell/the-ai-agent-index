'use client'
import { useEffect, useRef, useState } from 'react'
import { getTier, AGENT_COMPARE_ROWS, type TierId } from '@/lib/vendorPlans'
import TierCompare from '@/components/TierCompare'
import FreeVendorForm from '@/components/FreeVendorForm'
import { CUSTOMER_SEGMENT_OPTIONS } from '@/lib/taxonomy'
import { CATEGORIES as REGISTRY, categoryShortBare, isCategorySlug } from '@/lib/categories'

const CATEGORIES = REGISTRY.map(c => ({ value: c.slug, label: c.name }))

const PRICING_MODELS = ['free', 'freemium', 'subscription', 'usage-based', 'one-time', 'custom']

const MCP_OPTIONS = [
  { value: '', label: 'Select...' },
  { value: 'none', label: 'No MCP support' },
  { value: 'client', label: 'MCP client (connects out to MCP servers)' },
  { value: 'server', label: 'MCP server (external agents connect into us)' },
  { value: 'both', label: 'Both server and client' },
  { value: 'not-sure', label: 'Not sure' },
]

const inputStyle = {
  width: '100%',
  padding: '0.625rem 0.875rem',
  border: '1px solid #E5E7EB',
  borderRadius: '0.5rem',
  fontSize: '0.9375rem',
  outline: 'none',
  boxSizing: 'border-box' as const,
  backgroundColor: 'white',
  color: '#111827',
}

const labelStyle = {
  display: 'block' as const,
  fontSize: '0.875rem',
  fontWeight: 600,
  color: '#374151',
  marginBottom: '0.375rem',
}

const fieldNote = {
  fontSize: '0.75rem',
  color: '#9CA3AF',
  marginTop: '0.25rem',
}

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

// THE TIER IS CHOSEN FIRST (Heather 2026-12-09). The table opens the form.
// 2026-12-10 (Heather): a free listing is a FULL listing built from details the
// vendor supplies, so the free choice opens components/FreeVendorForm (its own
// fields, checks and submit). This file keeps the Editorial Review form and the
// screens shown after either one is sent.
export default function SubmitForm({ aiReadsByCategory = {} }: { aiReadsByCategory?: Record<string, number> }) {
  const [form, setForm] = useState({
    name: '', developer: '', website_url: '', pricing_url: '', logo_url: '',
    short_description: '', primary_category: '',
    pricing_model: '', starting_price: '', customer_segment: '',
    mcp_claim: '', mcp_docs_url: '', notes: '',
    submitter_email: '',
  })
  const [selectedTier, setSelectedTier] = useState<TierId | null>(null)
  const formRef = useRef<HTMLDivElement>(null)
  function choose(t: TierId) {
    setSelectedTier(t)
    setError('')
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  const [interestedInAds, setInterestedInAds] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [waitWeeks, setWaitWeeks] = useState<number | null>(null)
  const [error, setError] = useState('')
  // After submit the long form is replaced by a short screen. Without this the
  // browser stays at the old scroll position, past the end of the new screen, so
  // a paying vendor landed at the page footer and never saw the payment step
  // (Heather 2026-11-01). Bring the payment step to the top of the view.
  const doneRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (submitted) doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [submitted])

  function update(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const descLen = form.short_description.trim().length
  const chosen = getTier(selectedTier ?? 'review')
  const isPaid = selectedTier !== 'self'
  const isFree = selectedTier === 'self'

  async function handleSubmit() {
    setError('')
    if (!form.name.trim()) { setError('Agent name is required.'); return }
    if (!selectedTier) { setError('Choose a free listing or the Editorial Review first.'); return }
    if (isPaid && !form.developer.trim()) { setError('Developer / company name is required.'); return }
    if (!form.website_url.trim() || !isValidUrl(form.website_url.trim())) { setError('A valid website URL is required (starting with https://).'); return }
    if (isPaid && form.pricing_url.trim() && !isValidUrl(form.pricing_url.trim())) { setError('Pricing page URL must be a valid link (starting with https://).'); return }
    if (isPaid && form.logo_url.trim() && !isValidUrl(form.logo_url.trim())) { setError('Logo URL must be a valid link (starting with https://).'); return }
    if (descLen < 120 || descLen > 220) { setError('Description must be between 120 and 220 characters (currently ' + descLen + ').'); return }
    if (!form.primary_category) { setError('Please select a category.'); return }
    if (!form.pricing_model) { setError('Please select a pricing model.'); return }
    if (isPaid && !form.customer_segment) { setError('Please select a customer segment.'); return }
    if (form.mcp_claim === 'server' || form.mcp_claim === 'both') {
      if (!form.mcp_docs_url.trim() || !isValidUrl(form.mcp_docs_url.trim())) {
        setError('MCP server claims require a link to your official MCP documentation.'); return
      }
    }
    if (!form.submitter_email || !form.submitter_email.includes('@')) { setError('A valid contact email is required.'); return }

    setSubmitting(true)
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // A free listing sends only what its short form asked for.
        body: JSON.stringify({
          ...form,
          ...(isFree ? { developer: '', pricing_url: '', logo_url: '', customer_segment: '', notes: '' } : {}),
          short_description: form.short_description.trim(), interested_in_ads: interestedInAds, selected_tier: selectedTier,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Submission failed')
      setWaitWeeks(typeof data.waitWeeks === 'number' ? data.waitWeeks : null)
      setSubmitted(true)
    } catch (err: any) {
      setError(err.message ?? 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted && isPaid) return (
    <div ref={doneRef} style={{ scrollMarginTop: '6rem', backgroundColor: 'white', border: '2px solid #2563EB', borderRadius: '0.875rem', padding: '2rem' }}>
      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.5rem' }}>Step 2 of 2: Payment</p>
      <h2 style={{ fontWeight: 800, fontSize: '1.5rem', color: '#111827', margin: '0 0 0.5rem', letterSpacing: '-0.01em' }}>
        Pay {chosen.price} to start your {chosen.name}
      </h2>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6, margin: '0 0 1.25rem' }}>
        Your details for <strong>{form.name.trim()}</strong> are saved. Your {chosen.timeline} clock starts once payment clears. Changed your mind? You do not need to do anything. Without a payment, it is treated as a free submission, which has no set date.
      </p>
      {chosen.checkout ? (
        <>
          <a href={chosen.checkout} target="_blank" rel="noopener noreferrer"
            style={{ display: 'block', textAlign: 'center', fontSize: '1.0625rem', color: 'white', backgroundColor: '#2563EB', fontWeight: 700, textDecoration: 'none', padding: '1rem 1.25rem', borderRadius: '0.625rem' }}>
            Pay {chosen.price} securely with Stripe &rarr;
          </a>
          {chosen.annualCheckout && (
            <a href={chosen.annualCheckout} target="_blank" rel="noopener noreferrer"
              style={{ display: 'block', textAlign: 'center', fontSize: '0.9375rem', color: '#1D4ED8', backgroundColor: 'white', border: '1px solid #93C5FD', fontWeight: 700, textDecoration: 'none', padding: '0.75rem 1.25rem', borderRadius: '0.625rem', marginTop: '0.625rem' }}>
              Or pay {chosen.annualPrice} a year and get two months free &rarr;
            </a>
          )}
          <p style={{ fontSize: '0.8125rem', color: '#4B5563', lineHeight: 1.6, margin: '0.75rem 0 0' }}>
            Stripe&apos;s secure checkout opens in a new tab. When it asks for your agent name or listing URL, enter <strong>{form.name.trim()}</strong> so we can match your payment to this submission.
          </p>
        </>
      ) : (
        <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.6, margin: 0 }}>
          We will email you a secure payment link within one business day. Nothing is owed until then, and your submission is already safely with us either way.
        </p>
      )}
      <p style={{ fontSize: '0.75rem', color: '#64748B', lineHeight: 1.5, margin: '1rem 0 0', paddingTop: '1rem', borderTop: '1px solid #E5E7EB' }}>
        {selectedTier === 'review'
          ? 'Paid up front and refunded in full, automatically, if your agent does not qualify for the index. Once your listing is live the payment is final.'
          : 'Cancel anytime. If your agent does not qualify for the index we refund your first payment in full and cancel the subscription.'}
        {' '}Our editorial team independently researches your agent and writes the listing, and we email you when it goes live.
      </p>
      {interestedInAds && (
        <p style={{ fontSize: '0.8125rem', color: '#065F46', margin: '0.75rem 0 0' }}>
          We noted your interest in advertising options and will include that in our follow-up.
        </p>
      )}
    </div>
  )

  if (submitted) return (
    <div ref={doneRef} style={{ scrollMarginTop: '6rem', backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '0.875rem', padding: '2.5rem', textAlign: 'center' }}>
      <h2 style={{ fontWeight: 700, fontSize: '1.125rem', color: '#111827', marginBottom: '0.5rem' }}>Submission received!</h2>
      <p style={{ fontSize: '0.875rem', color: '#6B7280', lineHeight: 1.6 }}>
        If your agent qualifies, the email we send when it goes live includes a link to claim your listing and access vendor options.
      </p>

      {(
        <div style={{ textAlign: 'left', marginTop: '1.25rem' }}>
          {/* 2026-12-01 (Heather): warm, no week count, one $39 offer. Matches the
              2026-11-25 queue email that drew better replies. */}
          <div style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.125rem 1.25rem' }}>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>
              Thanks, {form.name.trim()} is saved.
            </p>
            <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: 0 }}>
              Free submissions are reviewed as we reach them. There is no set date, and not every submission is listed. If yours qualifies, we publish your details as you supplied them, marked as not audited, and email you the day it goes live. If you have not heard from us, it is either still waiting or was not a fit.
            </p>
          </div>
          <div style={{ backgroundColor: '#0B1220', borderRadius: '0.75rem', padding: '1.25rem', marginTop: '0.875rem', color: 'white' }}>
            <p style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 0.375rem' }}>Want the audited listing instead?</p>
            <p style={{ fontSize: '0.8125rem', color: '#D1D5DB', lineHeight: 1.6, margin: '0 0 0.875rem' }}>
              The {getTier('review').price} Editorial Review gets you live within {getTier('review').timeline}, researched and written by our editors, checked against your own site, with a link to your site. We collect the details ourselves, so there is nothing more to fill in. When Stripe asks for your agent name, enter <strong style={{ color: 'white' }}>{form.name.trim()}</strong> so we can match it to this submission.
            </p>
            <a href={getTier('review').checkout} target="_blank" rel="noopener noreferrer"
              style={{ display: 'inline-block', fontSize: '0.875rem', color: 'white', backgroundColor: '#2563EB', fontWeight: 700, textDecoration: 'none', padding: '0.625rem 1.125rem', borderRadius: '0.5rem' }}>
              Get the review: {getTier('review').price} &rarr;
            </a>
            <p style={{ fontSize: '0.75rem', color: '#9CA3AF', lineHeight: 1.5, margin: '0.75rem 0 0' }}>
              Refunded in full if your agent does not qualify. Happy to wait? You do not need to do anything.
            </p>
          </div>
        </div>
      )}

      {interestedInAds && (
        <p style={{ fontSize: '0.8125rem', color: '#065F46', marginTop: '0.75rem' }}>
          We noted your interest in advertising options and will include that in our follow-up.
        </p>
      )}
    </div>
  )

  return (
    <div>
      <TierCompare
        rows={AGENT_COMPARE_ROWS}
        free={{ name: 'Free listing', price: 'Free', action: { label: isFree ? 'Free chosen' : 'Start free', onClick: () => choose('self') }, selected: isFree }}
        paid={{ name: getTier('review').name, price: getTier('review').price, priceNote: 'once', action: { label: selectedTier === 'review' ? 'Review chosen' : 'Get the review', onClick: () => choose('review') }, selected: selectedTier === 'review' }}
      />
      <div ref={formRef} style={{ scrollMarginTop: '5rem' }} />
      {isFree && (
        <FreeVendorForm
          onSwitch={() => choose('review')}
          onSubmitted={(n) => { setForm(prev => ({ ...prev, name: n })); setSubmitted(true) }}
        />
      )}
      {selectedTier && !isFree && (
    <div style={{ backgroundColor: 'white', borderRadius: '0.875rem', border: '1px solid #E5E7EB', padding: '2rem', marginTop: '1.5rem' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem' }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            {isFree ? 'Free listing: the short form' : chosen.name + ': ' + chosen.price + ' ' + chosen.cadence}
          </h2>
          <button type="button" onClick={() => choose(isFree ? 'review' : 'self')}
            style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.8125rem', fontWeight: 600, color: '#2563EB', cursor: 'pointer', fontFamily: 'inherit' }}>
            {isFree ? 'Switch to the Editorial Review' : 'Switch to a free listing'}
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Agent name <span style={{ color: '#EF4444' }}>*</span></label>
            <input type="text" value={form.name} onChange={e => update('name', e.target.value)}
              placeholder="e.g. GitHub Copilot" style={inputStyle} />
          </div>
          {isPaid ? (
          <div>
            <label style={labelStyle}>Developer / company <span style={{ color: '#EF4444' }}>*</span></label>
            <input type="text" value={form.developer} onChange={e => update('developer', e.target.value)}
              placeholder="e.g. GitHub" style={inputStyle} />
          </div>
          ) : (
          <div>
            <label style={labelStyle}>Website URL <span style={{ color: '#EF4444' }}>*</span></label>
            <input type="url" value={form.website_url} onChange={e => update('website_url', e.target.value)}
              placeholder="https://..." style={inputStyle} />
          </div>
          )}
        </div>

        {isPaid && (<>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Website URL <span style={{ color: '#EF4444' }}>*</span></label>
            <input type="url" value={form.website_url} onChange={e => update('website_url', e.target.value)}
              placeholder="https://..." style={inputStyle} />
            <p style={fieldNote}>Your product homepage.</p>
          </div>
          <div>
          <label style={labelStyle}>Public pricing page</label>
            <input type="url" value={form.pricing_url} onChange={e => update('pricing_url', e.target.value)}
              placeholder="https://yoursite.com/pricing" style={inputStyle} />
            <p style={fieldNote}>If you have one. Public pricing improves your pricing transparency score. Leave blank for quote-only or custom pricing.</p>
          </div>
        </div>

        <div>
          <label style={labelStyle}>Logo URL</label>
          <input type="url" value={form.logo_url} onChange={e => update('logo_url', e.target.value)}
            placeholder="https://yoursite.com/logo.png" style={inputStyle} />
          <p style={fieldNote}>Direct link to your logo. PNG or SVG, square preferred.</p>
        </div>
        </>)}

        <div>
          <label style={labelStyle}>What does your agent do? <span style={{ color: '#EF4444' }}>*</span></label>
          <textarea value={form.short_description} onChange={e => update('short_description', e.target.value)}
            placeholder="What it does, who it is for, and what makes it different. 120 to 220 characters."
            rows={3} maxLength={220}
            style={{ ...inputStyle, resize: 'none', fontFamily: 'inherit' }} />
          <p style={{ ...fieldNote, color: descLen >= 120 && descLen <= 220 ? '#059669' : '#9CA3AF' }}>
            {descLen}/220 characters (minimum 120). {isFree ? 'This is shown on your free listing as you write it.' : 'Note: our editorial team independently researches and writes every audited listing. Your answers here guide that research.'}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Category <span style={{ color: '#EF4444' }}>*</span></label>
            <select value={form.primary_category} onChange={e => update('primary_category', e.target.value)} style={inputStyle}>
              <option value="">Select category...</option>
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Pricing model <span style={{ color: '#EF4444' }}>*</span></label>
            <select value={form.pricing_model} onChange={e => update('pricing_model', e.target.value)} style={inputStyle}>
              <option value="">Select pricing...</option>
              {PRICING_MODELS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Starting price (USD)</label>
            <input type="number" value={form.starting_price} onChange={e => update('starting_price', e.target.value)}
              placeholder="0 for free" style={inputStyle} min="0" />
          </div>
          {isPaid && (
          <div>
            <label style={labelStyle}>Customer segment <span style={{ color: '#EF4444' }}>*</span></label>
            <select value={form.customer_segment} onChange={e => update('customer_segment', e.target.value)} style={inputStyle}>
              <option value="">Select segment...</option>
              {CUSTOMER_SEGMENT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>MCP support</label>
            <select value={form.mcp_claim} onChange={e => update('mcp_claim', e.target.value)} style={inputStyle}>
              {MCP_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <p style={fieldNote}>We verify MCP claims against official documentation only.</p>
          </div>
          <div>
            <label style={labelStyle}>MCP documentation URL{(form.mcp_claim === 'server' || form.mcp_claim === 'both') && <span style={{ color: '#EF4444' }}> *</span>}</label>
            <input type="url" value={form.mcp_docs_url} onChange={e => update('mcp_docs_url', e.target.value)}
              placeholder="https://docs.yoursite.com/mcp" style={inputStyle} />
            <p style={fieldNote}>Required for MCP server claims.</p>
          </div>
        </div>

        {isPaid && (
        <div>
          <label style={labelStyle}>Anything else we should know?</label>
          <input type="text" value={form.notes} onChange={e => update('notes', e.target.value)}
            placeholder="Optional: recent launches, key integrations, security certifications..." style={inputStyle} maxLength={300} />
        </div>
        )}

        <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: '1.25rem' }}>
          <label style={labelStyle}>Your contact email <span style={{ color: '#EF4444' }}>*</span></label>
          <input type="email" value={form.submitter_email} onChange={e => update('submitter_email', e.target.value)}
            placeholder="your@email.com" style={inputStyle} />
          <p style={fieldNote}>Never displayed publicly. We use this to notify you when your listing is live and to let you claim it.</p>
        </div>

        {isPaid && (() => {
          const n = aiReadsByCategory[form.primary_category] ?? 0
          const label = isCategorySlug(form.primary_category) ? categoryShortBare(form.primary_category) : undefined
          if (!label || n < 100) return null
          return (
            <p style={{ margin: 0, fontSize: '0.8125rem', color: '#1E3A8A', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '0.5rem', padding: '0.625rem 0.75rem', lineHeight: 1.55 }}>
              AI systems read {label} agent pages here <strong>{n.toLocaleString('en-US')} times in the last 30 days</strong>. The Editorial Review checks what they read about you against your own site.
            </p>
          )
        })()}

        <p style={fieldNote}>
          {isPaid
            ? 'You are not charged yet. Submit below, then pay ' + chosen.price + ' on Stripe\'s secure checkout on the next screen. Nothing you have typed is lost if you decide not to.'
            : 'Free listings are never charged.'}
        </p>

        {/* Shown to EVERY tier, free included - ruled 2026-08-31. The
            tier-appropriate ask (never selling the entry fee to someone already
            on the monthly plan) belongs in the approval email, not here. */}
        <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '0.75rem', padding: '1.25rem' }}>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
            <input type="checkbox" checked={interestedInAds} onChange={e => setInterestedInAds(e.target.checked)}
              style={{ marginTop: '0.25rem', width: '1.125rem', height: '1.125rem', accentColor: '#D97706', cursor: 'pointer' }} />
            <div>
              <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#92400E', margin: '0 0 0.25rem' }}>
                I am interested in placement options for my listing
              </p>
              <p style={{ fontSize: '0.8125rem', color: '#A16207', lineHeight: 1.5, margin: 0 }}>
                Comparison Placement, Own the Category and the Independent Agent Test. Every placement includes the full audit and a re-audit every 14 days, because a stale listing in a featured slot helps nobody. Tick this and we will follow up with details. These are advertising products, separate from your listing tier, and they never affect ratings or rankings.
              </p>
            </div>
          </label>
        </div>


        {error && (
          <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FECACA', borderRadius: '0.5rem', padding: '0.75rem 1rem' }}>
            <p style={{ fontSize: '0.875rem', color: '#EF4444' }}>{error}</p>
          </div>
        )}

        <button onClick={handleSubmit} disabled={submitting}
          style={{ width: '100%', padding: '0.875rem', backgroundColor: submitting ? '#93C5FD' : '#2563EB', color: 'white', border: 'none', borderRadius: '0.625rem', fontSize: '1rem', fontWeight: 700, cursor: submitting ? 'not-allowed' : 'pointer' }}>
          {submitting ? 'Submitting...' : (isPaid ? 'Submit agent and continue to payment' : 'Submit agent')}
        </button>
        {/* New tab, so a filled-in form is not lost. */}
        <p style={{ fontSize: '0.75rem', color: '#6B7280', textAlign: 'center', lineHeight: 1.5, margin: 0 }}>
          By submitting, you agree to our <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB', textDecoration: 'underline' }}>terms</a>.
        </p>
      </div>
    </div>
      )}
    </div>
  )
}
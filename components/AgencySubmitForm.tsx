'use client'
import { useEffect, useRef, useState } from 'react'
import { VERIFIED_AGENCY_PAYMENT_LINK, VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD, VERIFIED_AGENCY_TIMELINE, VERIFIED_AGENCY_MONTHLY, SPOTLIGHT_CATEGORIES, AGENCY_COMPARE_ROWS } from '@/lib/vendorPlans'
import TierCompare from '@/components/TierCompare'

type AgencyTier = 'self' | 'review'

// Read from the rate card, never hardcoded. Until 2026-10-08 this looked up a
// placement id that no longer existed and rendered "Featured listings (/mo)".
// Agencies are sold Agency Spotlight, not Featured Listing (ruled 2026-10-08).
const SPOTLIGHT_FROM = '$' + Math.min(...SPOTLIGHT_CATEGORIES.map(c => c.band.monthly))

const SERVICE_OPTIONS = [
  { value: 'ai-agent-building', label: 'AI Agent Building' },
  { value: 'workflow-automation', label: 'Workflow Automation' },
  { value: 'ai-strategy', label: 'AI Strategy & Consulting' },
  { value: 'chatbot-development', label: 'Chatbot Development' },
  { value: 'custom-integrations', label: 'Custom Integrations' },
  { value: 'voice-agents', label: 'Voice Agents' },
  { value: 'rag-development', label: 'RAG Development' },
  { value: 'data-pipeline', label: 'Data Pipeline & Analytics' },
  { value: 'prompt-engineering', label: 'Prompt Engineering' },
  { value: 'ai-training', label: 'AI Training & Workshops' },
]

const INDUSTRY_OPTIONS = [
  'SaaS', 'Finance', 'Healthcare', 'Ecommerce', 'Real Estate', 'Legal',
  'Manufacturing', 'Professional Services', 'Retail', 'Insurance', 'Education',
]

const TEAM_SIZES = ['1 (Solo)', '2-9', '10-49', '50-199', '200+']
const PRICING_MODELS = ['Project-based', 'Retainer', 'Hourly', 'Custom']
const HOURLY_RANGES = ['Under $50/hr', '$50-$99/hr', '$100-$149/hr', '$150-$199/hr', '$200+/hr', 'Not applicable']
const MIN_BUDGETS = ['No minimum', 'Under $5,000', '$5,000-$10,000', '$10,000-$25,000', '$25,000-$50,000', '$50,000+']
const REGIONS = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East & Africa', 'Global / Remote']
const CLIENT_SEGMENTS = ['Small Business (under $10M)', 'Midmarket ($10M-$1B)', 'Enterprise ($1B+)']

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '0.625rem 0.875rem', border: '1px solid #D1D5DB',
  borderRadius: '0.5rem', fontSize: '0.9375rem', color: '#111827', outline: 'none',
  boxSizing: 'border-box', fontFamily: 'inherit',
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '0.875rem', fontWeight: 600, color: '#111827', marginBottom: '0.375rem',
}

const hintStyle: React.CSSProperties = {
  fontSize: '0.75rem', color: '#9CA3AF', marginTop: '0.25rem',
}

function CheckboxGroup({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (v: string[]) => void }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      {options.map(opt => {
        const isSelected = selected.includes(opt)
        return (
          <button key={opt} type="button"
            onClick={() => onChange(isSelected ? selected.filter(s => s !== opt) : [...selected, opt])}
            style={{
              padding: '0.375rem 0.75rem', borderRadius: '0.375rem', fontSize: '0.8125rem',
              fontWeight: 500, cursor: 'pointer', border: '1px solid', transition: 'all 0.15s',
              backgroundColor: isSelected ? '#059669' : 'white',
              color: isSelected ? 'white' : '#374151',
              borderColor: isSelected ? '#059669' : '#D1D5DB',
            }}>
            <span>{isSelected ? '✓ ' : ''}</span><span>{opt}</span>
          </button>
        )
      })}
    </div>
  )
}

function ServiceCheckboxGroup({ selected, onChange }: { selected: string[]; onChange: (v: string[]) => void }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      {SERVICE_OPTIONS.map(opt => {
        const isSelected = selected.includes(opt.value)
        return (
          <button key={opt.value} type="button"
            onClick={() => onChange(isSelected ? selected.filter(s => s !== opt.value) : [...selected, opt.value])}
            style={{
              padding: '0.375rem 0.75rem', borderRadius: '0.375rem', fontSize: '0.8125rem',
              fontWeight: 500, cursor: 'pointer', border: '1px solid', transition: 'all 0.15s',
              backgroundColor: isSelected ? '#059669' : 'white',
              color: isSelected ? 'white' : '#374151',
              borderColor: isSelected ? '#059669' : '#D1D5DB',
            }}>
            <span>{isSelected ? '✓ ' : ''}</span><span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

// THE TIER IS CHOSEN FIRST (Heather 2026-12-09). The table opens the form: a
// SHORT one for a free listing (name, website, description, location, main
// service, email - all a basic page shows), the full one for Verified Agency.
export default function AgencySubmitForm() {
  const [name, setName] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [shortDescription, setShortDescription] = useState('')
  const [longDescription, setLongDescription] = useState('')
  const [headquarters, setHeadquarters] = useState('')
  const [teamSize, setTeamSize] = useState('')
  const [services, setServices] = useState<string[]>([])
  const [industries, setIndustries] = useState<string[]>([])
  const [tools, setTools] = useState('')
  const [regions, setRegions] = useState<string[]>([])
  const [clientSegments, setClientSegments] = useState<string[]>([])
  const [pricingModel, setPricingModel] = useState('')
  const [hourlyRange, setHourlyRange] = useState('')
  const [minBudget, setMinBudget] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [clutchUrl, setClutchUrl] = useState('')
  const [interestedInAds, setInterestedInAds] = useState(false)
  const [selectedTier, setSelectedTier] = useState<AgencyTier | null>(null)
  const formRef = useRef<HTMLDivElement>(null)
  const isFree = selectedTier === 'self'
  const isPaid = selectedTier === 'review'
  function choose(t: AgencyTier) {
    setSelectedTier(t)
    setError('')
    // A free listing has one main service.
    if (t === 'self') setServices(prev => prev.slice(0, 1))
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  // Bring the result (and the payment step) into view after submit - see SubmitForm.
  const doneRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (submitted) doneRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [submitted])

  const charCount = shortDescription.length

  async function handleSubmit() {
    if (!selectedTier) { setError('Choose a free listing or Verified Agency first'); return }
    if (!name.trim()) { setError('Agency name is required'); return }
    if (!websiteUrl.trim()) { setError('Website URL is required'); return }
    if (!contactEmail.trim() || !contactEmail.includes('@')) { setError('Valid contact email is required'); return }
    if (!shortDescription.trim() || shortDescription.length < 120 || shortDescription.length > 220) { setError('Short description must be 120-220 characters'); return }
    if (!headquarters.trim()) { setError('Headquarters location is required'); return }
    if (isPaid && !teamSize) { setError('Team size is required'); return }
    if (services.length === 0) { setError(isFree ? 'Select your main service' : 'Select at least one service'); return }

    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/submit-agency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          website_url: websiteUrl.trim(),
          contact_email: contactEmail.trim().toLowerCase(),
          short_description: shortDescription.trim(),
          long_description: isFree ? null : longDescription.trim() || null,
          headquarters: headquarters.trim(),
          team_size: isFree ? null : teamSize,
          service_tags: isFree ? services.slice(0, 1) : services,
          industry_tags: isFree ? [] : industries.map(i => i.toLowerCase().replace(/\s+/g, '-')),
          tool_specializations: isFree ? [] : tools.split(',').map(t => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean),
          regions_served: isFree ? [] : regions,
          client_segments: isFree ? [] : clientSegments,
          pricing_model: isFree ? null : pricingModel || null,
          hourly_rate_range: isFree ? null : hourlyRange || null,
          minimum_project_budget: isFree ? null : minBudget || null,
          linkedin_url: isFree ? null : linkedinUrl.trim() || null,
          logo_url: isFree ? null : logoUrl.trim() || null,
          clutch_url: isFree ? null : clutchUrl.trim() || null,
          interested_in_ads: interestedInAds,
          selected_tier: selectedTier,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'Submission failed. Please try again.')
        return
      }
      setSubmitted(true)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted && selectedTier === 'review') {
    return (
      <div ref={doneRef} style={{ scrollMarginTop: '6rem', backgroundColor: 'white', border: '2px solid #2563EB', borderRadius: '0.875rem', padding: '2rem' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.5rem' }}>Step 2 of 2: Payment</p>
        <h2 style={{ fontWeight: 800, fontSize: '1.5rem', color: '#111827', margin: '0 0 0.5rem', letterSpacing: '-0.01em' }}>
          Pay {VERIFIED_AGENCY_PRICE} {VERIFIED_AGENCY_PERIOD} to become a Verified Agency
        </h2>
        <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6, margin: '0 0 1.25rem' }}>
          Your details for <strong>{name.trim()}</strong> are saved. Your listing goes live as a Verified Agency within {VERIFIED_AGENCY_TIMELINE} of payment clearing.
        </p>
        <a href={VERIFIED_AGENCY_PAYMENT_LINK} target="_blank" rel="noopener noreferrer"
          style={{ display: 'block', textAlign: 'center', fontSize: '1.0625rem', color: 'white', backgroundColor: '#2563EB', fontWeight: 700, textDecoration: 'none', padding: '1rem 1.25rem', borderRadius: '0.625rem' }}>
          Pay {VERIFIED_AGENCY_PRICE} {VERIFIED_AGENCY_PERIOD} securely with Stripe &rarr;
        </a>
        <p style={{ fontSize: '0.8125rem', color: '#4B5563', lineHeight: 1.6, margin: '0.75rem 0 0' }}>
          Stripe&apos;s secure checkout opens in a new tab. When it asks for your agency name or website, enter <strong>{name.trim()}</strong> so we can match your payment to this submission.
        </p>
        <p style={{ fontSize: '0.75rem', color: '#64748B', lineHeight: 1.5, margin: '1rem 0 0', paddingTop: '1rem', borderTop: '1px solid #E5E7EB' }}>
          Paid up front and refunded in full if your agency does not qualify for the directory. Once your listing is live the payment for that year is final. It renews each year, and you can cancel any time before your renewal date. We will reach out if we need any additional details.
        </p>
        {interestedInAds && (
          <p style={{ fontSize: '0.8125rem', color: '#065F46', margin: '0.75rem 0 0' }}>
            We noted your interest in advertising options and will include that in our follow-up.
          </p>
        )}
      </div>
    )
  }

  if (submitted) {
    return (
      <div ref={doneRef} style={{ scrollMarginTop: '6rem', textAlign: 'center', padding: '3rem 1.5rem', backgroundColor: '#F0FDF4', borderRadius: '0.75rem', border: '1px solid #A7F3D0' }}>
        <p style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669', marginBottom: '0.5rem' }}>Submission received!</p>
        <p style={{ fontSize: '1rem', color: '#065F46', lineHeight: 1.6, marginBottom: '1rem' }}>
          {/* 2026-12-01 (Heather): no week count, same as the agent form. */}
          Your free submission is saved. We review free submissions as we reach them. There is no set date, and not every agency is listed. If yours qualifies, we will email you the day it goes live. If you have not heard from us, it is either still waiting or was not a fit.
        </p>
        {interestedInAds && (
          <p style={{ fontSize: '0.875rem', color: '#065F46' }}>
            We noted your interest in advertising options and will include that in our follow-up.
          </p>
        )}
        <a href="/ai-automation-agencies" style={{ display: 'inline-block', marginTop: '1rem', color: '#059669', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none' }}>
          ← Browse AI Automation Agencies
        </a>
      </div>
    )
  }

  return (
    <div>
      <TierCompare
        accent="green"
        rows={AGENCY_COMPARE_ROWS}
        free={{ name: 'Free listing', price: 'Free', action: { label: isFree ? 'Free chosen' : 'Start free', onClick: () => choose('self') }, selected: isFree }}
        paid={{ name: 'Verified Agency', price: VERIFIED_AGENCY_MONTHLY + '/month', priceNote: 'billed annually, ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD, action: { label: isPaid ? 'Verified chosen' : 'Get verified', onClick: () => choose('review') }, selected: isPaid }}
      />
      <div ref={formRef} style={{ scrollMarginTop: '5rem' }} />
      {selectedTier && (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.75rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.5rem' }}>
        <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#111827', margin: 0 }}>
          {isFree ? 'Free listing: the short form' : 'Verified Agency: ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD}
        </h2>
        <button type="button" onClick={() => choose(isFree ? 'review' : 'self')}
          style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.8125rem', fontWeight: 600, color: '#059669', cursor: 'pointer', fontFamily: 'inherit' }}>
          {isFree ? 'Switch to Verified Agency' : 'Switch to a free listing'}
        </button>
      </div>

      {/* Section: Company basics */}
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>Company Details</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>Agency name <span style={{ color: '#EF4444' }}>*</span></label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Taycon AI" style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Website URL <span style={{ color: '#EF4444' }}>*</span></label>
              <input value={websiteUrl} onChange={e => setWebsiteUrl(e.target.value)} placeholder="https://..." style={inputStyle} />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>Contact email <span style={{ color: '#EF4444' }}>*</span></label>
              <input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="you@company.com" style={inputStyle} />
              <p style={hintStyle}>For listing management only. Not displayed publicly.</p>
            </div>
            <div>
              <label style={labelStyle}>Headquarters <span style={{ color: '#EF4444' }}>*</span></label>
              <input value={headquarters} onChange={e => setHeadquarters(e.target.value)} placeholder="e.g. Vancouver, BC, Canada" style={inputStyle} />
            </div>
          </div>
          {isPaid && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>Team size <span style={{ color: '#EF4444' }}>*</span></label>
              <select value={teamSize} onChange={e => setTeamSize(e.target.value)} style={inputStyle}>
                <option value="">Select...</option>
                {TEAM_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label style={labelStyle}>Logo URL</label>
              <input value={logoUrl} onChange={e => setLogoUrl(e.target.value)} placeholder="https://yoursite.com/logo.png" style={inputStyle} />
              <p style={hintStyle}>Direct link. PNG or SVG, square preferred.</p>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Section: Description */}
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>Description</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Short description <span style={{ color: '#EF4444' }}>*</span></label>
            <textarea value={shortDescription} onChange={e => setShortDescription(e.target.value)} rows={2}
              placeholder="One to two sentences describing what your agency does and who you serve."
              style={{ ...inputStyle, resize: 'vertical' }} />
            <p style={{ ...hintStyle, color: charCount < 120 || charCount > 220 ? '#EF4444' : '#9CA3AF' }}>
              {charCount}/220 characters (minimum 120)
            </p>
          </div>
          {isPaid && (
          <div>
            <label style={labelStyle}>Detailed description</label>
            <textarea value={longDescription} onChange={e => setLongDescription(e.target.value)} rows={5}
              placeholder="Tell potential clients about your approach, notable projects, tech stack, and what makes you different. Specific examples of past work are more useful than general claims."
              style={{ ...inputStyle, resize: 'vertical' }} />
            <p style={hintStyle}>Include specific deployment examples and measurable outcomes where possible.</p>
          </div>
          )}
        </div>
      </div>

      {isFree && (
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <label style={labelStyle}>Main service <span style={{ color: '#EF4444' }}>*</span></label>
        <select value={services[0] ?? ''} onChange={e => setServices(e.target.value ? [e.target.value] : [])} style={inputStyle}>
          <option value="">Select...</option>
          {SERVICE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <p style={hintStyle}>A free listing shows one service. Verified Agency shows every service you offer.</p>
      </div>
      )}

      {isPaid && (<>
      {/* Section: Services & expertise */}
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>Services &amp; Expertise</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={labelStyle}>Services offered <span style={{ color: '#EF4444' }}>*</span></label>
            <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: '0 0 0.5rem' }}>Pick your main service first.</p>
            <ServiceCheckboxGroup selected={services} onChange={setServices} />
          </div>
          <div>
            <label style={labelStyle}>Industries served</label>
            <CheckboxGroup options={INDUSTRY_OPTIONS} selected={industries} onChange={setIndustries} />
          </div>
          <div>
            <label style={labelStyle}>Tools and platforms</label>
            <input value={tools} onChange={e => setTools(e.target.value)}
              placeholder="e.g. OpenAI, Anthropic, LangChain, Make, n8n, Zapier, HubSpot"
              style={inputStyle} />
            <p style={hintStyle}>Comma-separated. Include LLM providers, frameworks, and integration platforms you work with.</p>
          </div>
        </div>
      </div>

      {/* Section: Clients & regions */}
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>Clients &amp; Regions</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label style={labelStyle}>Regions served</label>
            <CheckboxGroup options={REGIONS} selected={regions} onChange={setRegions} />
          </div>
          <div>
            <label style={labelStyle}>Typical client size</label>
            <CheckboxGroup options={CLIENT_SEGMENTS} selected={clientSegments} onChange={setClientSegments} />
          </div>
        </div>
      </div>

      {/* Section: Pricing */}
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>Pricing</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>Pricing model</label>
            <select value={pricingModel} onChange={e => setPricingModel(e.target.value)} style={inputStyle}>
              <option value="">Select...</option>
              {PRICING_MODELS.map(p => <option key={p} value={p.toLowerCase()}>{p}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Hourly rate range</label>
            <select value={hourlyRange} onChange={e => setHourlyRange(e.target.value)} style={inputStyle}>
              <option value="">Select...</option>
              {HOURLY_RANGES.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Minimum project budget</label>
            <select value={minBudget} onChange={e => setMinBudget(e.target.value)} style={inputStyle}>
              <option value="">Select...</option>
              {MIN_BUDGETS.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Section: Links */}
      <div style={{ borderBottom: '1px solid #F3F4F6', paddingBottom: '1.5rem' }}>
        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>External Profiles</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={labelStyle}>LinkedIn URL</label>
            <input value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/company/..." style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Clutch profile URL</label>
            <input value={clutchUrl} onChange={e => setClutchUrl(e.target.value)} placeholder="https://clutch.co/profile/..." style={inputStyle} />
          </div>
        </div>
      </div>

      </>)}

      {/* Vendor Managed upgrade */}
      <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '0.75rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.625rem' }}>
        <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#1E40AF' }}>Want more than a listing?</span>
        </div>
        <p style={{ fontSize: '0.8125rem', color: '#1E3A5F', lineHeight: 1.6, margin: '0 0 0.5rem' }}>
          Agency Spotlight puts your agency on the listing, comparison and alternatives pages of the AI tool category you choose, where businesses are already comparing tools. From {SPOTLIGHT_FROM} a month, paid for 1, 3 or 6 months up front, with no auto-renew.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <a href="/advertise/agencies" target="_blank" rel="noopener noreferrer"
              style={{ fontSize: '0.8125rem', color: '#2563EB', fontWeight: 600, textDecoration: 'none' }}>
              See categories, traffic and prices
            </a>
          </div>
      </div>

      {/* Advertising interest */}
      <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '0.75rem', padding: '1.25rem' }}>
        <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={interestedInAds} onChange={e => setInterestedInAds(e.target.checked)}
            style={{ marginTop: '0.25rem', width: '1.125rem', height: '1.125rem', accentColor: '#D97706', cursor: 'pointer' }} />
          <div>
            <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#92400E', margin: '0 0 0.25rem' }}>
              I am interested in premium advertising options
            </p>
            <p style={{ fontSize: '0.8125rem', color: '#A16207', lineHeight: 1.5, margin: 0 }}>
              Agency Spotlight from {SPOTLIGHT_FROM}/mo on the agent pages in a category you choose. Check this box and we will follow up with details.
            </p>
          </div>
        </label>
      </div>

      {/* Submit */}
      {error && <p style={{ color: '#EF4444', fontSize: '0.875rem' }}>{error}</p>}

      <button onClick={handleSubmit} disabled={submitting}
        style={{
          width: '100%', padding: '0.875rem', backgroundColor: '#059669', color: 'white',
          borderRadius: '0.5rem', fontSize: '1rem', fontWeight: 700, border: 'none',
          cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1,
          transition: 'background 0.15s',
        }}>
        {submitting ? 'Submitting...' : (isPaid ? 'Submit agency and continue to payment →' : 'Submit free listing →')}
      </button>

      <p style={{ fontSize: '0.75rem', color: '#9CA3AF', textAlign: 'center' }}>
        {selectedTier === 'review'
          ? 'You are not charged yet. Submit, then pay ' + VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + ' on Stripe\'s secure checkout on the next screen.'
          : 'Free listings are never charged. Submissions are checked before publishing.'}
      </p>
      {/* 2026-12-28 (Heather): the terms let a free listing change later, link included. New tab, so a filled-in form is not lost. */}
      <p style={{ fontSize: '0.75rem', color: '#6B7280', textAlign: 'center', margin: 0 }}>
        By submitting, you agree to our <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#2563EB', textDecoration: 'underline' }}>terms</a>.{isFree ? ' What a free listing includes, such as the link to your site, can change.' : ''}
      </p>
    </div>
      )}
    </div>
  )
}
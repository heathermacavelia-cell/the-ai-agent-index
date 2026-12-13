'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import AgentLogo from '@/components/AgentLogo'
import AgencyReviewSection from '@/components/AgencyReviewSection'
import FeaturedListingBanner from '@/components/FeaturedListingBanner'
import AgencyQuoteForm from '@/components/AgencyQuoteForm'
import DemoVideo from '@/components/DemoVideo'
import type { Agency, AgencyReview } from '@/types/agency'
import { serviceFocus, FOCUS_COLORS } from '@/lib/agencyList'
import { isVerified, hasAgencyBadge, badgeName, hasReviewedLink, paidAgencyLogo, reviewedLabel, isThinListing, primaryService, showsSimilarAgencies, isPaidAgency, type SimilarAgency } from '@/lib/agencyTier'
import { outboundRel } from '@/lib/outboundRel'
import type { LeadMatchCandidate } from '@/lib/agencyLeadForm'
import { normalizeTools, toolLabel, TOOL_AGENT_LINKS } from '@/lib/agencyTools'

const INDUSTRY_LABELS: Record<string, string> = {
  'b2b': 'B2B', 'b2c': 'B2C', 'saas': 'SaaS', 'smb': 'SMB', 'dtc': 'DTC',
  'ecommerce': 'eCommerce', 'real-estate': 'Real Estate', 'devtools': 'DevTools',
  'open-source': 'Open Source', 'professional-services': 'Professional Services',
  'finance': 'Finance', 'healthcare': 'Healthcare', 'legal': 'Legal',
  'insurance': 'Insurance', 'enterprise': 'Enterprise', 'retail': 'Retail',
  'agencies': 'Agencies', 'construction': 'Construction', 'education': 'Education',
  'energy': 'Energy', 'logistics': 'Logistics', 'manufacturing': 'Manufacturing',
  'hr': 'HR', 'travel': 'Travel',
}

const SERVICE_LABELS: Record<string, string> = {
  'ai-agent-building': 'AI Agent Building', 'workflow-automation': 'Workflow Automation',
  'ai-strategy': 'AI Strategy', 'chatbot-development': 'Chatbot Development',
  'data-pipeline': 'Data Pipeline', 'ai-training': 'AI Training',
  'prompt-engineering': 'Prompt Engineering', 'custom-integrations': 'Custom Integrations',
  'voice-agents': 'Voice Agents', 'rag-development': 'RAG Development',
  'voice-ai': 'Voice AI', 'process-automation': 'Process Automation',
  'data-analytics': 'Data Analytics', 'cloud-optimization': 'Cloud Optimization',
  'rpa': 'RPA',
}

function InfoPill({ children, color = '#374151', bg = '#F3F4F6', border = '#E5E7EB' }: { children: React.ReactNode; color?: string; bg?: string; border?: string }) {
  return (
    <span style={{ display: 'inline-block', padding: '0.375rem 0.75rem', borderRadius: '0.375rem', fontSize: '0.8125rem', fontWeight: 500, backgroundColor: bg, color, border: `1px solid ${border}`, lineHeight: 1 }}>
      {children}
    </span>
  )
}

// icon is accepted but no longer drawn: emoji icons removed 2026-09-27 (Heather).
function FactItem({ label, value }: { label: string; value: string; icon?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem' }}>
      <div>
        <p style={{ fontSize: '0.6875rem', color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.06em', margin: '0 0 0.125rem', fontWeight: 600 }}>{label}</p>
        <p style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#111827', margin: 0 }}>{value}</p>
      </div>
    </div>
  )
}

// The PAID badge, more prominent than Claimed (ruled 2026-09-21b). A delivered
// paid review carries its date; grandfathered listings show the badge alone.
function ReviewedBadge({ name, label }: { name: string; label: string | null }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
      padding: '0.25rem 0.75rem', borderRadius: '9999px',
      fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.05em',
      backgroundColor: '#1D4ED8', color: 'white', border: '1px solid #1D4ED8',
    }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      {name}
      {label && <span style={{ fontWeight: 500, textTransform: 'none' as const, letterSpacing: 0, opacity: 0.85 }}>&middot; {label}</span>}
    </span>
  )
}

// Free: the agency claimed its own listing. Renamed from "Verified", ruled 2026-09-21c.
function ClaimedBadge() {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', padding: '0.2rem 0.625rem', borderRadius: '9999px',
      fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '0.05em',
      backgroundColor: '#F9FAFB', color: '#6B7280', border: '1px solid #E5E7EB',
    }}>
      Claimed
    </span>
  )
}

interface AgencyWithSegments extends Agency {
  client_segments?: string[]
}

export default function AgencyPageClient({
  agency,
  reviews,
  similar = [],
  similarAreAlternatives = false,
  acceptsQuotes = false,
  quoteFreeFirst = false,
  quoteCandidates = [],
}: {
  agency: AgencyWithSegments
  reviews: AgencyReview[]
  similar?: SimilarAgency[]
  // True when a shown agency shares a service with this one (lib/agencyTier hasRealAlternatives).
  similarAreAlternatives?: boolean
  // Quote requests (2026-12-11): every live agency except one that opted out of our emails.
  acceptsQuotes?: boolean
  // 2026-12-12: this free listing's next request is its free first one; and the
  // Verified agencies a held request may be matched to, closest first.
  quoteFreeFirst?: boolean
  quoteCandidates?: LeadMatchCandidate[]
}) {
  const a = agency
  const [quoteOpen, setQuoteOpen] = useState(false)
  const openQuote = () => {
    setQuoteOpen(true)
    setTimeout(() => document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }
  // A "Request a quote" button on a list card links here with #quote: open the form on arrival (2026-12-13).
  useEffect(() => { if (acceptsQuotes && window.location.hash === '#quote') openQuote() }, [])  // eslint-disable-line react-hooks/exhaustive-deps
  const clientSegments = a.client_segments ?? []
  // Verified only, and only when the agency's split is complete (lib/agencyList.ts).
  const focus = serviceFocus(a)
  // Basic (free) page, ruled 2026-12-09: main service only, no description.
  const thin = isThinListing(a)
  const shownServices = thin ? [primaryService(a)].filter((t): t is string => !!t) : a.service_tags

  const descriptionParagraphs = !thin && a.long_description
    ? a.long_description.split(/\n\n+/).filter(p => p.trim().length > 0)
    : []

  const hasPremiumBanner = a.is_featured && a.featured_hook

  // Link the first mention of a tool that is also a live agent listing (TOOL_AGENT_LINKS, 2026-10-12).
  const proseLinks = normalizeTools(a.tool_specializations)
    .map(t => TOOL_AGENT_LINKS[t])
    .filter((l): l is { agentSlug: string; prose: string } => !!l && !!l.prose)
  const linkedOnce = new Set<string>()
  const renderParagraph = (p: string): React.ReactNode[] => {
    const nodes: React.ReactNode[] = []
    let rest = p
    let key = 0
    for (;;) {
      let best: { idx: number; agentSlug: string; prose: string } | null = null
      for (const l of proseLinks) {
        if (linkedOnce.has(l.agentSlug)) continue
        const m = new RegExp('(^|[^A-Za-z0-9-])' + l.prose.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9-])').exec(rest)
        if (m) {
          const idx = m.index + m[1].length
          if (!best || idx < best.idx) best = { idx, agentSlug: l.agentSlug, prose: l.prose }
        }
      }
      if (!best) break
      nodes.push(rest.slice(0, best.idx))
      nodes.push(<Link key={key++} href={`/agents/${best.agentSlug}`} style={{ color: '#2563EB', textDecoration: 'underline' }}>{best.prose}</Link>)
      linkedOnce.add(best.agentSlug)
      rest = rest.slice(best.idx + best.prose.length)
    }
    nodes.push(rest)
    return nodes
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div style={{ background: '#FAFAFA', borderBottom: '1px solid #F3F4F6', padding: '0.75rem 0' }}>
        <div className="hp-wrap">
          <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: '#9CA3AF' }}>
            <Link href="/" style={{ color: '#9CA3AF', textDecoration: 'none' }}>Home</Link>
            <span>/</span>
            <Link href="/ai-automation-agencies" style={{ color: '#9CA3AF', textDecoration: 'none' }}>AI Automation Agencies</Link>
            <span>/</span>
            <span style={{ color: '#6B7280' }}>{a.name}</span>
          </nav>
        </div>
      </div>

      {/* Premium featured banner */}
      {hasPremiumBanner && (
        <div className="hp-wrap">
          <div style={{ backgroundColor: 'white', borderRadius: '0.625rem', border: '1px solid #E5E7EB', overflow: 'hidden', marginTop: '1.5rem' }}>
            <FeaturedListingBanner
              featuredHook={a.featured_hook!}
              featuredSubhook={a.featured_subhook}
              ctaText={a.cta_text || 'Get in Touch'}
              ctaUrl={a.cta_url || a.website_url || '#'}
              ctaRel={outboundRel({ verified: hasReviewedLink(a) })}
              bannerImageUrl={a.banner_image_url}
              bannerColor={a.banner_color}
              logoUrl={a.logo_url}
              agentName={a.name}
              startingPrice={null}
              pricingModel={null}
              g2Rating={null}
              g2ReviewCount={null}
              demoVideoUrl={a.demo_video_url}
              demoVideoType={a.demo_video_type}
            />
          </div>
        </div>
      )}

      <div className="hp-wrap">

        {/* Header */}
        <div style={{ padding: '2rem 0 1.75rem', borderBottom: '1px solid #E5E7EB' }}>
          <div className="ag-profile-head" style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
            <AgentLogo name={a.name} websiteUrl={a.website_url} faviconDomain={a.favicon_domain} logoUrl={paidAgencyLogo(a)} size="xl" />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                <h1 style={{ fontSize: '1.625rem', fontWeight: 800, color: '#111827', margin: 0, letterSpacing: '-0.02em' }}>{a.name}</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', padding: '0.2rem 0.625rem', borderRadius: '9999px', fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.05em', backgroundColor: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0' }}>Services</span>
                  {hasAgencyBadge(a) && <ReviewedBadge name={badgeName(a)} label={reviewedLabel(a)} />}
                  {a.vendor_claimed && <ClaimedBadge />}
                </div>
              </div>
              <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.6, margin: 0 }}>{a.short_description}</p>
              {thin && <p style={{ fontSize: '0.75rem', color: '#9CA3AF', margin: '0.5rem 0 0' }}>Basic listing: details as submitted by the agency.</p>}

              {/* Standalone demo video for non-featured agencies */}
              {a.demo_video_url && a.demo_video_type && !hasPremiumBanner && (
                <div style={{ marginTop: '1rem', maxWidth: '360px' }}>
                  <DemoVideo
                    url={a.demo_video_url}
                    type={a.demo_video_type as 'mp4' | 'youtube' | 'vimeo'}
                    variant="standalone"
                  />
                </div>
              )}

              <div className="agency-facts-row">
                {a.headquarters && <span>{a.headquarters}</span>}
                {a.team_size && <span>{a.team_size} people</span>}
                {a.founded_year && <span>Est. {a.founded_year}</span>}
                {a.rating_count > 0 && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                    <span style={{ color: '#2563EB' }}>★</span>
                    <span style={{ fontWeight: 700, color: '#111827' }}>{a.rating_avg.toFixed(1)}</span>
                    <span>({a.rating_count} review{a.rating_count !== 1 ? 's' : ''})</span>
                  </span>
                )}
                {a.linkedin_url && (
                  <a href={a.linkedin_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8125rem', color: '#0A66C2', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#0A66C2"><path d="M19 3a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14m-.5 15.5v-5.3a3.26 3.26 0 00-3.26-3.26c-.85 0-1.84.52-2.32 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 011.4 1.4v4.93h2.79M6.88 8.56a1.68 1.68 0 001.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 00-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
                    LinkedIn
                  </a>
                )}
                {a.clutch_url && (a.clutch_rating ?? 0) > 0 && (
                  <a href={a.clutch_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.8125rem', color: '#E54B22', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}>
                    <span style={{ color: '#E54B22', fontSize: '0.75rem' }}>★</span>
                    Clutch {a.clutch_rating}/5
                    <span style={{ fontSize: '0.6875rem', color: '#9CA3AF', fontWeight: 400 }}>↗</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action bar */}
        <div className="agency-action-bar">
          {acceptsQuotes && (
            <button type="button" onClick={openQuote} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem', padding: '0.75rem 1.5rem', background: '#047857', color: 'white', border: 'none', borderRadius: '0.5rem', fontSize: '0.9375rem', fontWeight: 700, cursor: 'pointer' }}>
              Request a quote
            </button>
          )}
          {a.website_url && (
            (hasPremiumBanner || acceptsQuotes) ? (
              <a href={a.website_url} target="_blank" rel={outboundRel({ verified: hasReviewedLink(a) })} data-out-agency={a.slug} data-out-from="profile" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.75rem 1.25rem', background: 'transparent', color: '#6B7280', border: '1px solid #D1D5DB', borderRadius: '0.5rem', fontSize: '0.8125rem', fontWeight: 500, textDecoration: 'none' }}>
                Visit Website
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3"/></svg>
              </a>
            ) : (
              <>
                <a href={a.website_url} target="_blank" rel={outboundRel({ verified: hasReviewedLink(a) })} data-out-agency={a.slug} data-out-from="profile" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.75rem 1.5rem', background: '#047857', color: 'white', borderRadius: '0.5rem', fontSize: '0.9375rem', fontWeight: 700, textDecoration: 'none' }}>
                  Visit Website
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                </a>
              </>
            )
          )}
          {a.rating_count === 0 && (
            <span style={{ fontSize: '0.8125rem', color: '#9CA3AF', marginLeft: 'auto' }}>No reviews yet</span>
          )}
        </div>

        {acceptsQuotes && quoteOpen && (
          <div id="quote" style={{ padding: '1.5rem 0', borderBottom: '1px solid #E5E7EB', scrollMarginTop: '5rem' }}>
            <AgencyQuoteForm agencySlug={a.slug} agencyName={a.name} verified={isPaidAgency(a)} freeFirst={quoteFreeFirst} candidates={quoteCandidates} />
          </div>
        )}

        {/* At-a-glance grid */}
        <div className="agency-grid">
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.75rem', color: '#64748B' }}>Budget &amp; Pricing</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {a.hourly_rate_range && <FactItem label="Hourly rate" value={a.hourly_rate_range} />}
              {a.minimum_project_budget && <FactItem label="Min. project budget" value={a.minimum_project_budget} />}
              {a.pricing_model && <FactItem label="Engagement model" value={a.pricing_model.charAt(0).toUpperCase() + a.pricing_model.slice(1)} />}
              {!a.hourly_rate_range && !a.minimum_project_budget && !a.pricing_model && (
                <p style={{ fontSize: '0.875rem', color: '#9CA3AF' }}>Contact for pricing</p>
              )}
            </div>
          </div>

          <div style={{ background: '#FAFAFA', border: '1px solid #F3F4F6', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.75rem', color: '#9CA3AF' }}>Services</p>
            {focus && (
              <div style={{ marginBottom: '0.875rem' }}>
                <p style={{ fontSize: '0.8125rem', color: '#4B5563', margin: '0 0 0.375rem' }}>Service focus, per the agency</p>
                <div aria-hidden="true" style={{ display: 'flex', height: '8px', borderRadius: '999px', overflow: 'hidden', background: '#E5E7EB', marginBottom: '0.5rem' }}>
                  {focus.map((f, i) => <span key={f.tag} style={{ width: f.pct + '%', background: FOCUS_COLORS[i] }} />)}
                </div>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, fontSize: '0.875rem', color: '#111827' }}>
                  {focus.map((f, i) => (
                    <li key={f.tag} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '1px 0' }}>
                      <i style={{ width: '8px', height: '8px', borderRadius: '50%', background: FOCUS_COLORS[i], flex: 'none' }} />{f.pct}% {SERVICE_LABELS[f.tag] ?? f.tag}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {shownServices.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                {shownServices.map(tag => (
                  <InfoPill key={tag} color="#059669" bg="#F0FDF4" border="#A7F3D0">{SERVICE_LABELS[tag] ?? tag}</InfoPill>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.875rem', color: '#9CA3AF' }}>Not specified</p>
            )}
          </div>

          <div style={{ background: '#FAFAFA', border: '1px solid #F3F4F6', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.75rem', color: '#9CA3AF' }}>Industries</p>
            {a.industry_tags.length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                {a.industry_tags.map(tag => (
                  <InfoPill key={tag} color="#92400E" bg="#FFFBEB" border="#FDE68A">{INDUSTRY_LABELS[tag] ?? tag.split('-').map(function(w: string) { return w.charAt(0).toUpperCase() + w.slice(1) }).join(' ')}</InfoPill>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.875rem', color: '#9CA3AF' }}>Not specified</p>
            )}
          </div>

          <div style={{ background: '#FAFAFA', border: '1px solid #F3F4F6', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <p style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.75rem', color: '#9CA3AF' }}>Tools &amp; Platforms</p>
            {normalizeTools(a.tool_specializations).length > 0 ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                {normalizeTools(a.tool_specializations).map(tool => {
                  const link = TOOL_AGENT_LINKS[tool]
                  return link
                    ? <Link key={tool} href={`/agents/${link.agentSlug}`} style={{ textDecoration: 'none' }}><InfoPill color="#2563EB">{toolLabel(tool)}</InfoPill></Link>
                    : <InfoPill key={tool}>{toolLabel(tool)}</InfoPill>
                })}
              </div>
            ) : (
              <p style={{ fontSize: '0.875rem', color: '#9CA3AF' }}>Not specified</p>
            )}
          </div>
        </div>

        {/* Regions + Client segments row */}
        {(a.regions_served.length > 0 || clientSegments.length > 0) && (
          <div className="agency-regions-row">
            {a.regions_served.length > 0 && (
              <div>
                <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.75rem' }}>Regions Served</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                  {a.regions_served.map(region => (
                    <InfoPill key={region}>{region}</InfoPill>
                  ))}
                </div>
              </div>
            )}
            {clientSegments.length > 0 && (
              <div>
                <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase' as const, letterSpacing: '0.08em', marginBottom: '0.75rem' }}>Typical Clients</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem' }}>
                  {clientSegments.map((seg, i) => (
                    <InfoPill key={seg} color={i === 0 ? '#1D4ED8' : '#374151'} bg={i === 0 ? '#EFF6FF' : '#F3F4F6'} border={i === 0 ? '#BFDBFE' : '#E5E7EB'}>
                      {seg}{i === 0 ? ' (primary)' : ''}
                    </InfoPill>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* About section */}
        {descriptionParagraphs.length > 0 && (
          <div style={{ padding: '1.75rem 0', borderBottom: '1px solid #E5E7EB' }}>
            <div>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', marginBottom: '0.875rem' }}>About {a.name}</h2>
            {descriptionParagraphs.map((p, i) => (
              <p key={i} style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.7, margin: i < descriptionParagraphs.length - 1 ? '0 0 0.75rem' : 0 }}>{renderParagraph(p)}</p>
            ))}
            </div>
          </div>
        )}

        {/* Recognition: the Verified Agency badge on the profile with a link to the embed code, as the agent
            listings show their badges (Heather 2026-12-13). Only while the agency is Verified. */}
        {isVerified(a) && (
          <div style={{ padding: '1.75rem 0', borderBottom: '1px solid #E5E7EB' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', margin: '0 0 0.75rem' }}>Recognition</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={'/api/agency-badge/' + a.slug + '?theme=light'} alt={a.name + ' is a Verified Agency on The AI Agent Index'} width={214} height={54} style={{ display: 'block', maxWidth: '100%', marginBottom: '0.75rem' }} />
            <Link href={'/agencies/' + a.slug + '/badge'} prefetch={false} style={{ fontSize: '0.875rem', color: '#047857', textDecoration: 'none', fontWeight: 600 }}>Embed this on your site →</Link>
          </div>
        )}

        {/* Similar verified agencies, ruled 2026-12-09: paying agencies on every page that does not pay. */}
        {showsSimilarAgencies(a) && similar.length > 0 && (
          <div style={{ padding: '1.75rem 0', borderBottom: '1px solid #E5E7EB' }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>{similarAreAlternatives ? `Alternatives to ${a.name}: similar verified agencies` : 'Similar verified agencies'}</h2>
            <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0 0 1rem' }}>Verified agencies pay a yearly fee to be checked against their own website and shown here. It never changes ratings or reviews.</p>
            <div className="agency-similar">
              {similar.map(s => {
                const svc = primaryService(s)
                return (
                  <Link key={s.id} href={`/agencies/${s.slug}`} className="agency-similar-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.5rem' }}>
                      <AgentLogo name={s.name} websiteUrl={s.website_url} faviconDomain={s.favicon_domain} logoUrl={paidAgencyLogo(s)} size="sm" />
                      <div className="hp-min0">
                        <p style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', margin: 0 }}>{s.name}</p>
                        <p style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#1D4ED8', textTransform: 'uppercase' as const, letterSpacing: '0.05em', margin: 0 }}>{badgeName(s)}</p>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0 0 0.375rem' }}>{[svc ? (SERVICE_LABELS[svc] ?? svc) : null, s.headquarters].filter(Boolean).join(' \u00b7 ')}</p>
                    <p className="hp-clamp3" style={{ fontSize: '0.8125rem', color: '#374151', lineHeight: 1.55, margin: 0 }}>{s.short_description}</p>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {/* Reviews section */}
        <div style={{ padding: '1.75rem 0 3rem' }}>
          <AgencyReviewSection agencyId={a.id} agencyName={a.name} reviews={reviews} />
        </div>

      </div>

      <style>{`
        .agency-facts-row { display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap; margin-top: 0.75rem; }
        .agency-facts-row span { font-size: 0.8125rem; color: #6B7280; }
        .agency-action-bar { display: flex; align-items: center; gap: 0.75rem; padding: 1.25rem 0; border-bottom: 1px solid #E5E7EB; flex-wrap: wrap; }
        .agency-quote-box { position: relative; border: 1px solid #E5E7EB; border-radius: 0.75rem; padding: 1.25rem; background: white; }
        .agency-quote-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.875rem; }
        .agency-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; padding: 1.75rem 0; border-bottom: 1px solid #E5E7EB; }
        .agency-regions-row { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; padding: 1.25rem 0; border-bottom: 1px solid #E5E7EB; }
        .agency-similar { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
        .agency-similar .agency-similar-card { display: block; border: 1px solid #E5E7EB; border-radius: 0.75rem; padding: 1rem; text-decoration: none; background: white; color: inherit; }
        .agency-similar .agency-similar-card:hover { border-color: #93C5FD; }
        @media (max-width: 640px) {
          .agency-grid { grid-template-columns: 1fr; }
          .agency-regions-row { grid-template-columns: 1fr; }
          .agency-similar { grid-template-columns: 1fr; }
          .agency-action-bar { flex-direction: column; align-items: stretch; }
          .agency-action-bar a { justify-content: center; }
          .agency-quote-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  )
}
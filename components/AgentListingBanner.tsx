import { createClient } from '@/lib/supabase'
import AgentLogo from '@/components/AgentLogo'
import { placementUrl } from '@/lib/sponsorLink'

// Same-company test for the sponsor strip. Ruled 2026-09-21c: a sponsor is
// never advertised on a listing from its own parent company (Instantly's
// banner must not sit on Instantly's other listing). Compares the stored
// developer, ignoring case, punctuation and a trailing Inc/LLC/Ltd/Corp.
function sameCompany(a: unknown, b: unknown): boolean {
  const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[.,]/g, ' ')
    .replace(/\b(inc|llc|ltd|corp|corporation)\b/g, ' ').replace(/\s+/g, ' ').trim()
  const x = norm(a)
  return x !== '' && x === norm(b)
}

export default async function AgentListingBanner({ categorySlug, currentAgentSlug, hostHasOwnBanner = false }: { categorySlug: string; currentAgentSlug: string; hostHasOwnBanner?: boolean }) {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0]

  const { data: sponsor } = await supabase
    .from('sponsors')
    .select('*')
    .eq('category_slug', categorySlug)
    .eq('tier', 'listing-banner')
    .eq('is_active', true)
    .lte('start_date', today)
    .or(`end_date.is.null,end_date.gte.${today}`)
    .maybeSingle()

  if (!sponsor) return null
  if (sponsor.agent_slug === currentAgentSlug) return null

  const { data: agent } = await supabase
    .from('agents')
    .select('name, developer, starting_price, pricing_model, website_url, favicon_domain, logo_url, editorial_rating, is_affiliate')
    .eq('slug', sponsor.agent_slug as string)
    .maybeSingle()

  if (!agent) return null

  // Heather 2026-12-05: a paying sponsor's strip shows on every listing in its category
  // except its own. An affiliate sponsor's strip still stays off a listing that carries
  // its own banner (an affiliate is not advertised on another affiliate's banner listing).
  if (hostHasOwnBanner && agent.is_affiliate === true) return null

  const { data: current } = await supabase
    .from('agents')
    .select('developer')
    .eq('slug', currentAgentSlug)
    .maybeSingle()

  if (current && sameCompany(agent.developer, current.developer)) return null

  const pricingLabel = (() => {
    const model = agent.pricing_model as string | null
    if (model === 'free') return 'Free'
    if (model === 'freemium') return 'Free tier available'
    return null
  })()

  const strip = (
    <>
      <style>{`
        .alb-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          margin-bottom: 0.75rem;
          padding: 0.625rem 1rem;
          background-color: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 0.625rem;
          text-decoration: none;
          color: inherit;
        }
        .alb-left {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex: 1;
          min-width: 0;
        }
        .alb-label {
          font-size: 0.5625rem;
          font-weight: 700;
          color: #94A3B8;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          background-color: #F1F5F9;
          padding: 0.15rem 0.4rem;
          border-radius: 0.25rem;
          flex-shrink: 0;
          white-space: nowrap;
        }
        .alb-name {
          font-size: 0.8125rem;
          font-weight: 600;
          color: #1E293B;
          white-space: nowrap;
        }
        .alb-tagline {
          font-size: 0.8125rem;
          color: #64748B;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .alb-right {
          display: flex;
          align-items: center;
          gap: 0.625rem;
          flex-shrink: 0;
        }
        .alb-price {
          font-size: 0.75rem;
          font-weight: 600;
          color: #475569;
          white-space: nowrap;
        }
        .alb-cta {
          display: inline-flex;
          align-items: center;
          padding: 0.375rem 0.875rem;
          border-radius: 0.375rem;
          background-color: #2563EB;
          color: white;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }
        @media (max-width: 768px) {
          .alb-tagline { display: none; }
          .alb-price { display: none; }
        }
      `}</style>
      <a
        href={placementUrl(sponsor.cta_url, currentAgentSlug)}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="alb-link"
        data-out={sponsor.agent_slug as string}
        data-out-from="sponsor"
      >
        <div className="alb-left">
          <span className="alb-label">Sponsored</span>
          <AgentLogo
            name={agent.name as string}
            websiteUrl={agent.website_url as string | null}
            faviconDomain={agent.favicon_domain as string | null}
            logoUrl={agent.logo_url as string | null}
            size="sm"
          />
          <span className="alb-name">{agent.name as string}</span>
          {sponsor.tagline && (
            <span className="alb-tagline">{sponsor.tagline as string}</span>
          )}
        </div>
        <div className="alb-right">
          {pricingLabel && <span className="alb-price">{pricingLabel}</span>}
          <span className="alb-cta">
            {(sponsor.cta_text as string) ?? 'Learn More'} →
          </span>
        </div>
      </a>
    </>
  )

  // On a listing with its own banner the page renders no wrapper, so the strip brings its own
  // (and brings nothing at all when it is not shown).
  return hostHasOwnBanner ? <div className="hp-wrap" style={{ paddingTop: '1.5rem' }}>{strip}</div> : strip
}
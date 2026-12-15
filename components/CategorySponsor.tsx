import { createClient } from '@/lib/supabase'
import { displayMoney, currencyPrefix, isOneTime, subscriptionUnit } from '@/lib/price'
import Link from 'next/link'
import { placementUrl } from '@/lib/sponsorLink'

export default async function CategorySponsor({ categorySlug }: { categorySlug: string }) {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0]

  const { data: sponsor } = await supabase
    .from('sponsors')
    .select('*')
    .eq('category_slug', categorySlug)
    .eq('tier', 'category')
    .eq('is_active', true)
    .lte('start_date', today)
    .or(`end_date.is.null,end_date.gte.${today}`)
    .maybeSingle()

  if (!sponsor) return null

  const { data: agent } = await supabase
    .from('agents')
    .select('name, starting_price, pricing_model, price_currency, billing_period, price_unit, is_affiliate, featured_hook')
    .eq('slug', sponsor.agent_slug as string)
    .maybeSingle()

  const bgColor = (sponsor.banner_bg_color as string) ?? '#1e293b'
  const agentName = (agent?.name as string) ?? ''
  const highlights = (sponsor.feature_highlights as string[] | null) ?? []
  const agentSlug = sponsor.agent_slug as string
  // The headline is a <p>, not a heading, so a sponsor never enters the page's heading outline.
  // The headline is the listing's featured_hook (the sponsors table has no hook column).
  // No hook: no headline. A tagline that repeats the headline word for word is not shown twice.
  const hook = ((agent?.featured_hook as string | null) ?? '').trim()
  const tagline = ((sponsor.tagline as string | null) ?? '').trim()
  const showTagline = tagline !== '' && tagline.toLowerCase() !== hook.toLowerCase()

  const pricingLabel = (() => {
    const price = agent?.starting_price as number | null
    const model = agent?.pricing_model as string | null
    if (!price && model === 'free') return 'Free'
    if (!price) return 'Custom pricing'
    if (isOneTime({ pricing_model: model, billing_period: agent?.billing_period as string | null })) return `${currencyPrefix({ price_currency: agent?.price_currency as string | null })}${displayMoney(price)} one-time`
    // Usage pricing is per unit, not per month: "$1 per review", never "From $1/mo" (2026-12-12).
    if (agent?.billing_period === 'usage') return `${currencyPrefix({ price_currency: agent?.price_currency as string | null })}${displayMoney(price)}${agent?.price_unit ? ' ' + (agent.price_unit as string) : ' usage-based'}`
    // Same unit as every other price surface (2026-11-27): it used to match only 'seat'.
    const unit = subscriptionUnit({ price_unit: agent?.price_unit as string | null, billing_period: agent?.billing_period as string | null, pricing_model: model }) + '/mo'
    const billed = agent?.billing_period === 'annual' ? ' billed annually' : ''
    return `From ${currencyPrefix({ price_currency: agent?.price_currency as string | null })}${displayMoney(price)}${unit}${billed}`
  })()

  return (
    <div className="cs-card">
      <style>{`
        /* Rules on .cs-card descendants are scoped through .cs-card so the category page's
           .cp a / .cp p resets (specificity 0,1,1) cannot override them. */
        .cs-card {
          display: grid;
          grid-template-columns: 340px 1fr;
          min-height: 240px;
          margin-bottom: 2rem;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          overflow: hidden;
        }
        .cs-brand {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2rem;
          text-decoration: none;
          transition: opacity 0.15s ease;
        }
        .cs-brand:hover { opacity: 0.94; }
        .cs-logo {
          height: 42px;
          width: auto;
          max-width: 240px;
          object-fit: contain;
          display: block;
        }
        .cs-body {
          display: flex;
          flex-direction: column;
          gap: 0.625rem;
          padding: 1.625rem 2rem;
          min-width: 0;
        }
        .cs-label {
          font-size: 0.6875rem;
          font-weight: 600;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #64748b;
        }
        .cs-hook {
          margin: 0;
          font-size: 1.625rem;
          line-height: 1.25;
          font-weight: 700;
          color: #0f172a;
        }
        .cs-hook a { color: inherit; text-decoration: none; }
        .cs-hook a:hover { text-decoration: underline; text-underline-offset: 3px; }
        .cs-tagline {
          margin: 0;
          font-size: 0.9375rem;
          line-height: 1.5;
          color: #475569;
        }
        .cs-chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
        .cs-chip {
          font-size: 0.8125rem;
          color: #334155;
          background: #f1f5f9;
          padding: 0.3125rem 0.75rem;
          border-radius: 999px;
        }
        .cs-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
          margin-top: auto;
          padding-top: 0.875rem;
          border-top: 1px solid #e2e8f0;
          flex-wrap: wrap;
        }
        .cs-proofcol { flex: 1 1 240px; min-width: 0; }
        .cs-proof {
          margin: 0;
          font-size: 0.8125rem;
          line-height: 1.45;
          color: #475569;
          max-width: 380px;
        }
        .cs-card .cs-disclosure {
          margin: 0.25rem 0 0;
          font-size: 0.75rem;
          line-height: 1.4;
          color: #64748b;
        }
        .cs-action {
          display: flex;
          align-items: center;
          gap: 1.125rem;
          flex-wrap: wrap;
          justify-content: flex-end;
          margin-left: auto;
        }
        .cs-price {
          font-size: 0.9375rem;
          font-weight: 600;
          color: #0f172a;
        }
        .cs-card .cs-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          background: #0e0e0f;
          color: #ffffff;
          font-size: 0.9375rem;
          font-weight: 600;
          text-decoration: none;
          padding: 0.8125rem 1.375rem;
          border-radius: 8px;
          white-space: nowrap;
        }
        .cs-card .cs-cta:hover { background: #27272a; color: #ffffff; }
        @media (max-width: 760px) {
          .cs-card { grid-template-columns: 1fr; }
          .cs-brand { min-height: 130px; padding: 1.5rem; }
          .cs-logo { height: 36px; }
          .cs-body { padding: 1.25rem 1.25rem 1.375rem; }
          .cs-hook { font-size: 1.25rem; }
          .cs-foot { flex-direction: column; align-items: stretch; gap: 0.875rem; }
          .cs-proofcol { flex: 0 0 auto; }
          .cs-action { margin-left: 0; justify-content: flex-start; gap: 0.75rem; }
          .cs-card .cs-cta { width: 100%; justify-content: center; }
        }
      `}</style>

      {/* Brand panel: the sponsor's own colour and logo, links to the listing */}
      <Link href={`/agents/${agentSlug}`} className="cs-brand" style={{ background: bgColor }} aria-label={`${agentName} listing`}>
        {sponsor.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={sponsor.logo_url as string} alt={agentName} className="cs-logo" />
        ) : (
          <span style={{ color: 'white', fontSize: '2rem', fontWeight: 700 }}>{agentName}</span>
        )}
      </Link>

      <div className="cs-body">
        <div className="cs-label">{agent?.is_affiliate ? 'Affiliate' : 'Category sponsor'}</div>
        {hook && (
          <p className="cs-hook"><Link href={`/agents/${agentSlug}`}>{hook}</Link></p>
        )}
        {showTagline && <p className="cs-tagline">{tagline}</p>}
        {highlights.length > 0 && (
          <div className="cs-chips">
            {highlights.slice(0, 3).map((item, i) => (
              <span key={i} className="cs-chip">{item}</span>
            ))}
          </div>
        )}

        <div className="cs-foot">
          {(sponsor.social_proof || agent?.is_affiliate) && (
            <div className="cs-proofcol">
              {sponsor.social_proof && <p className="cs-proof">{sponsor.social_proof as string}</p>}
              {agent?.is_affiliate && (
                <p className="cs-disclosure">We may earn a commission if you sign up through this link. It does not change our review or rating.</p>
              )}
            </div>
          )}
          <div className="cs-action">
            <span className="cs-price">{pricingLabel}</span>
            <a
              href={placementUrl(sponsor.cta_url, 'category')}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className="cs-cta"
              data-out={sponsor.agent_slug as string}
              data-out-from="category"
            >
              {sponsor.cta_text as string} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

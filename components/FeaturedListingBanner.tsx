'use client'
import type { CSSProperties } from 'react'
import DemoVideo from '@/components/DemoVideo'
import { displayMoney, currencyPrefix, subscriptionUnit } from '@/lib/price'

interface FeaturedListingBannerProps {
  featuredHook: string
  featuredSubhook?: string | null
  ctaText: string
  ctaUrl: string
  // How the CTA link is marked for search engines. Invisible to readers. Defaults to a plain link.
  ctaRel?: string
  bannerImageUrl?: string | null
  bannerColor?: string | null
  logoUrl?: string | null
  agentName: string
  startingPrice?: number | null
  priceCurrency?: string | null
  pricingModel?: string | null
  // The row's billing_period and price_unit, so the banner shows the same unit as
  // every other price surface ("From $49/seat/mo", 2026-11-27). Optional: agency
  // banners pass no price at all.
  billingPeriod?: string | null
  priceUnit?: string | null
  g2Rating?: number | null
  g2ReviewCount?: number | null
  demoVideoUrl?: string | null
  demoVideoType?: string | null
  // The listing's slug, for outbound click counting (data-out). Agency pages omit it.
  outSlug?: string | null
  // Whether the banner carries the "Sponsored" label. Affiliate banners and
  // agency banners do (the default). A banner a vendor bought for its OWN
  // listing, with no affiliate link, is a listing upgrade and passes false
  // (Heather 2026-12-06). The line "Editorial score is independent." and the
  // divider go with the label: the page header above the banner already says
  // the listing is independently reviewed.
  sponsoredLabel?: boolean
}

// Relative luminance (WCAG) of one sRGB colour, 0 = black, 1 = white.
function luminance(r: number, g: number, b: number): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

// Average luminance of every visible colour in a CSS background value: a plain
// colour, or a gradient (every colour stop counts equally; fully transparent
// stops are skipped). Returns null when no colour can be read.
function backgroundLuminance(value: string): number | null {
  const values: number[] = []
  const hexRe = /#([0-9a-f]{3,8})\b/gi
  let m: RegExpExecArray | null
  while ((m = hexRe.exec(value)) !== null) {
    let h = m[1]
    if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('')
    if (h.length !== 6 && h.length !== 8) continue
    if (h.length === 8 && parseInt(h.slice(6, 8), 16) === 0) continue
    values.push(luminance(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)))
  }
  const rgbRe = /rgba?\(([^)]+)\)/gi
  while ((m = rgbRe.exec(value)) !== null) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(p => parseFloat(p))
    if (parts.length < 3 || parts.slice(0, 3).some(n => Number.isNaN(n))) continue
    if (parts.length >= 4 && parts[3] === 0) continue
    values.push(luminance(parts[0], parts[1], parts[2]))
  }
  if (values.length === 0) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

// Dark text only on genuinely pale grounds. Every banner before 2026-12-05 sits on a
// dark or saturated colour with a white logo, and stays light-on-dark under this line.
const LIGHT_GROUND_LUMINANCE = 0.4

export default function FeaturedListingBanner({
  featuredHook,
  featuredSubhook,
  ctaText,
  ctaUrl,
  ctaRel = 'noopener noreferrer',
  bannerImageUrl,
  bannerColor,
  logoUrl,
  agentName,
  startingPrice,
  priceCurrency,
  pricingModel,
  billingPeriod,
  priceUnit,
  g2Rating,
  g2ReviewCount,
  demoVideoUrl,
  demoVideoType,
  outSlug,
  sponsoredLabel = true,
}: FeaturedListingBannerProps) {

  const bgColor = bannerColor || '#1B1B2F'
  // A background photo always carries the dark overlay, so it reads as a dark ground.
  const lum = bannerImageUrl ? 0 : backgroundLuminance(bgColor)
  const isLight = lum != null && lum > LIGHT_GROUND_LUMINANCE

  const theme = (isLight
    ? {
        '--pb-hook': '#0E0E0F',
        '--pb-text': '#3F3F46',
        '--pb-muted': '#52525B',
        '--pb-rule': 'rgba(14,14,15,0.2)',
        '--pb-edge': 'rgba(14,14,15,0.08)',
        '--pb-btn-bg': '#0E0E0F',
        '--pb-btn-fg': '#FFFFFF',
        '--pb-btn-hover': '#27272A',
      }
    : {
        '--pb-hook': '#FFFFFF',
        // Full white body text: at 80% white the subhook fell under 4.5:1 contrast on 19 of
        // the bright banner colours (measured 2026-12-05).
        '--pb-text': '#FFFFFF',
        '--pb-muted': 'rgba(255,255,255,0.9)',
        '--pb-rule': 'rgba(255,255,255,0.25)',
        '--pb-edge': 'rgba(255,255,255,0.08)',
        '--pb-btn-bg': '#FFFFFF',
        '--pb-btn-fg': '#0E0E0F',
        '--pb-btn-hover': '#E4E4E7',
      }) as CSSProperties

  const priceLabel = startingPrice != null && startingPrice > 0 && pricingModel === 'one-time'
    ? currencyPrefix({ price_currency: priceCurrency }) + displayMoney(startingPrice) + ' one-time'
    : startingPrice != null && startingPrice > 0 && billingPeriod === 'usage'
    ? currencyPrefix({ price_currency: priceCurrency }) + displayMoney(startingPrice) + (priceUnit ? ' ' + priceUnit : ' usage-based')
    : startingPrice != null && startingPrice > 0
    ? 'From ' + currencyPrefix({ price_currency: priceCurrency }) + displayMoney(startingPrice) + subscriptionUnit({ price_unit: priceUnit, billing_period: billingPeriod, pricing_model: pricingModel }) + '/mo'
    : pricingModel === 'free'
    ? 'Free'
    : pricingModel === 'freemium'
    ? 'Freemium'
    : pricingModel === 'custom'
    ? 'Custom pricing'
    : null

  // The banner shows G2 figures when the G2 rating is 4 or higher, whatever the review
  // count (Heather 2026-12-05; replaces the 2026-11-24 "10 reviews or more" rule).
  // The listing's own G2 tile is unchanged - this only affects the banner's proof line.
  const MIN_G2_RATING_FOR_BANNER = 4
  const hasG2 = g2Rating != null && Number(g2Rating) >= MIN_G2_RATING_FOR_BANNER && g2ReviewCount != null && g2ReviewCount > 0
  const g2Count = Number(g2ReviewCount)
  const hasVideo = demoVideoUrl && demoVideoType
  // The sponsor's logo, large and faint, fills the right side of the banner (Heather
  // 2026-12-05, option C). It is a column of its own, so it never sits behind the text.
  // Not shown when a demo video takes that side, or when the background already carries
  // its own artwork (a photo, or a radial-gradient glow such as Capsule's).
  const hasOwnArtwork = !!bannerImageUrl || /radial-gradient/i.test(bgColor)
  const showMark = !!logoUrl && !hasVideo && !hasOwnArtwork
  const hasSocialProof = priceLabel || hasG2

  return (
    <>
      <style>{`
        .premium-banner-outer {
          position: relative;
          width: 100vw;
          left: 50%;
          right: 50%;
          margin-left: -50vw;
          margin-right: -50vw;
          margin-bottom: 1.5rem;
          overflow: hidden;
          border-top: 1px solid var(--pb-edge);
          border-bottom: 1px solid var(--pb-edge);
        }
        .premium-banner-bg {
          position: absolute;
          inset: 0;
          z-index: 0;
        }
        .premium-banner-bg-image {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center;
        }
        .premium-banner-bg-overlay {
          position: absolute;
          inset: 0;
          background: rgba(0,0,0,0.5);
        }
        .premium-banner-inner {
          position: relative;
          z-index: 1;
          max-width: 1320px;
          margin: 0 auto;
          padding: 2.25rem clamp(16px, 2.8vw, 40px);
          display: flex;
          gap: 2rem;
          align-items: stretch;
        }
        .premium-banner-left {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .premium-banner-meta {
          display: flex;
          align-items: center;
          gap: 0.875rem;
          margin-bottom: 1.125rem;
          flex-wrap: wrap;
        }
        .premium-logo-img {
          height: 36px;
          width: auto;
          max-width: 220px;
          object-fit: contain;
          flex-shrink: 0;
        }
        .premium-logo-divider {
          height: 22px;
          width: 1px;
          background: var(--pb-rule);
        }
        .premium-badge {
          font-size: 0.6875rem;
          font-weight: 700;
          color: var(--pb-text);
          text-transform: uppercase;
          letter-spacing: 0.12em;
          flex-shrink: 0;
        }
        .premium-disclaimer {
          font-size: 0.75rem;
          color: var(--pb-muted);
        }
        .premium-hook {
          font-size: 1.75rem;
          font-weight: 700;
          color: var(--pb-hook);
          margin: 0 0 0.75rem;
          line-height: 1.25;
          max-width: 760px;
        }
        .premium-subhook {
          font-size: 0.96875rem;
          color: var(--pb-text);
          margin: 0 0 1.375rem;
          line-height: 1.55;
          max-width: 600px;
        }
        .premium-cta-row {
          display: flex;
          align-items: center;
          gap: 1.125rem;
          flex-wrap: wrap;
        }
        .premium-banner-outer .premium-cta-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.375rem;
          background: var(--pb-btn-bg);
          color: var(--pb-btn-fg);
          font-size: 0.9375rem;
          font-weight: 600;
          padding: 0.8125rem 1.5rem;
          border-radius: 0.5rem;
          text-decoration: none;
          white-space: nowrap;
          transition: background 0.15s;
        }
        .premium-banner-outer .premium-cta-btn:hover { background: var(--pb-btn-hover); color: var(--pb-btn-fg); }
        .premium-social-proof {
          display: flex;
          align-items: center;
          gap: 0.625rem;
          font-size: 0.875rem;
          color: var(--pb-text);
          flex-wrap: wrap;
        }
        .premium-proof-dot {
          color: var(--pb-muted);
        }
        .premium-banner-mark {
          width: clamp(220px, 30%, 420px);
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          opacity: 0.16;
          pointer-events: none;
        }
        .premium-banner-outer .premium-banner-mark img {
          width: 100%;
          max-height: 124px;
          object-fit: contain;
        }
        @media (max-width: 900px) {
          .premium-banner-mark { display: none; }
        }
        .premium-banner-video {
          width: 320px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
        }
        @media (max-width: 768px) {
          .premium-banner-inner {
            flex-direction: column;
            padding: 1.75rem 1.25rem;
            gap: 1.25rem;
          }
          .premium-banner-video {
            width: 100%;
          }
          .premium-hook {
            font-size: 1.25rem;
          }
          .premium-banner-outer .premium-cta-btn {
            width: 100%;
            justify-content: center;
          }
          .premium-social-proof {
            width: 100%;
            justify-content: center;
          }
          .premium-logo-img {
            height: 28px;
          }
        }
      `}</style>

      <div className="premium-banner-outer" style={theme}>
        {/* Background layer */}
        <div className="premium-banner-bg" style={{ background: bgColor }}>
          {bannerImageUrl && (
            <>
              <div className="premium-banner-bg-image" style={{ backgroundImage: `url(${bannerImageUrl})` }} />
              <div className="premium-banner-bg-overlay" />
            </>
          )}
        </div>

        {/* Content */}
        <div className="premium-banner-inner">
          <div className="premium-banner-left">
            <div className="premium-banner-meta">
              {logoUrl && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt={agentName + ' logo'} className="premium-logo-img" />
                  {sponsoredLabel && <div className="premium-logo-divider" />}
                </>
              )}
              {sponsoredLabel && <span className="premium-badge">Sponsored</span>}
              {sponsoredLabel && <span className="premium-disclaimer">Editorial score is independent.</span>}
            </div>

            <h2 className="premium-hook">{featuredHook}</h2>
            {featuredSubhook && <p className="premium-subhook">{featuredSubhook}</p>}

            <div className="premium-cta-row">
              <a href={ctaUrl} target="_blank" rel={ctaRel} className="premium-cta-btn" data-out={outSlug || undefined} data-out-from={outSlug ? 'banner' : undefined}>
                {ctaText} <span aria-hidden="true">→</span>
              </a>
              {hasSocialProof && (
                <div className="premium-social-proof">
                  {priceLabel && <span>{priceLabel}</span>}
                  {priceLabel && hasG2 && <span className="premium-proof-dot">·</span>}
                  {hasG2 && <span>★ {Number(g2Rating).toFixed(1)}/5</span>}
                  {hasG2 && <span className="premium-proof-dot">·</span>}
                  {hasG2 && <span>{g2Count.toLocaleString('en-US')} G2 {g2Count === 1 ? 'review' : 'reviews'}</span>}
                </div>
              )}
            </div>
          </div>

          {showMark && (
            <div className="premium-banner-mark" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl as string} alt="" />
            </div>
          )}

          {hasVideo && (
            <div className="premium-banner-video">
              <DemoVideo
                url={demoVideoUrl!}
                type={demoVideoType as 'mp4' | 'youtube' | 'vimeo'}
                variant="banner"
              />
            </div>
          )}
        </div>
      </div>
    </>
  )
}

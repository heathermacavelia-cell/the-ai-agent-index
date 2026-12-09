import type { Metadata } from 'next'
import AdvertiseForm from '@/components/AdvertiseForm'
import AdvertiseSwitch from '@/components/AdvertiseSwitch'
import AiCrawlerStats from '@/components/AiCrawlerStats'
import { getAiReadsSummary } from '@/lib/aiReads'
import { readAuditNumbers, auditNumbersSentence } from '@/lib/auditNumbers'
import { EDITORIAL_REVIEW_PAYMENT_LINK, TIERS, PLACEMENTS, FEATURED_ANNUAL_PAYMENT_LINK, FEATURED_ANNUAL_PRICE, FEATURED_FOUNDING_NOTE, AGENT_TEST, CATEGORY_SPONSORS, PRICING_TERMS, TRAFFIC_SOURCE_NOTE, TRAFFIC_PERIOD, COMPARISON_SITE_VISITS, ALTERNATIVES_SITE_VISITS } from '@/lib/vendorPlans'

export const metadata: Metadata = {
  title: 'Advertise | The AI Agent Index',
  description: 'Reach buyers evaluating AI agents. Upgraded listings, comparison placements and category sponsorships, each with a re-audit every 14 days. Book online.',
  alternates: { canonical: 'https://theaiagentindex.com/advertise' },
  openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: 'Advertise on The AI Agent Index',
    description: 'Reach businesses actively choosing their AI automation stack. Upgraded listings, comparison placements and category sponsorships.',
    url: 'https://theaiagentindex.com/advertise',
  },
}

// AI reads per category are pulled live from our logs and refreshed every 6 hours.
export const revalidate = 21600

const review = TIERS.find(t => t.id === 'review')!
const featured = PLACEMENTS[0]

const reasons = [
  {
    title: 'Buyers, not browsers',
    body: 'People come here while they are choosing: reading a listing they searched for by name, or on a comparison or alternatives page weighing named products against each other. That is the decision stage, and it is where your listing sits.',
  },
  {
    title: 'Built to be read by machines',
    body: 'JSON-LD on every page, a public JSON API, an MCP server and a clean taxonomy. Most directories are built for Google. This one is built so that AI systems can parse your product without guessing, and the logs show them doing it every day.',
  },
  {
    title: 'Credibility you can borrow',
    body: 'Buyers arrive here already trusting the verdicts, because those are earned rather than sold. Your money buys position, speed and a listing kept accurate. It never buys a rating, and that is why a buyer believes what sits next to your placement.',
  },
]

const eyebrow = { color: '#6B7280', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' as const }
const h2 = { fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' as const }
const card = { backgroundColor: '#080D16', border: '1px solid #1F2937', borderRadius: '0.875rem' }

function Check() {
  return <svg style={{ flexShrink: 0, marginTop: '2px', color: '#2563EB' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12" /></svg>
}

export default async function AdvertisePage() {
  const ai = await getAiReadsSummary(CATEGORY_SPONSORS.map(c => c.slug))
  // Audited vs free listings, measured and dated. Null when there is nothing safe to print.
  const auditSentence = auditNumbersSentence(await readAuditNumbers())
  return (
    <div style={{ backgroundColor: '#030712', minHeight: '100vh', color: 'white' }}>

      {/* Hero */}
      <section style={{ maxWidth: '860px', margin: '0 auto', padding: '5rem 1.5rem 3rem' }}>
        <div><AdvertiseSwitch active="agents" /></div>
        <div style={{ display: 'inline-block', backgroundColor: '#0F172A', border: '1px solid #1F2937', borderRadius: '2rem', padding: '0.25rem 0.875rem', marginBottom: '1.5rem' }}>
          <span style={{ color: '#60A5FA', fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Advertising and sponsorship</span>
        </div>
        <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.25rem)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.02em', marginBottom: '1.25rem' }}>
          Your buyers are asking an AI which agent to use
        </h1>
        <p style={{ fontSize: '1.125rem', color: '#9CA3AF', lineHeight: 1.7, maxWidth: '660px', marginBottom: '1.25rem' }}>
          They are also landing here, at the moment they compare named products against each other. This is the directory built so that both of them, the person and the machine, can read your product properly.
        </p>
        <p style={{ fontSize: '0.9375rem', color: '#D1D5DB', lineHeight: 1.7, maxWidth: '660px', marginBottom: '2rem' }}>
          Placements start at <strong style={{ color: 'white' }}>{featured.price}/month</strong>. Every one includes a full audit of your listing and a re-audit every 14 days, so what buyers see is as current as it is prominent. Book online, pay monthly or yearly, and cancel anytime before your next renewal.
        </p>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <a href="#placements" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#2563EB', color: 'white', padding: '0.75rem 1.5rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.9375rem', textDecoration: 'none' }}>
            See placements
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
          </a>
          <a href="#availability" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'transparent', color: '#9CA3AF', padding: '0.75rem 1.5rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.9375rem', textDecoration: 'none', border: '1px solid #374151' }}>
            Check category availability
          </a>
        </div>
        <p style={{ fontSize: '0.875rem', color: '#9CA3AF', marginTop: '1.5rem', marginBottom: 0 }}>
          Run an AI automation agency? Agency advertising is priced separately. <a href="/advertise/agencies" style={{ color: '#34D399', textDecoration: 'none', fontWeight: 600 }}>See Agency Spotlight &rarr;</a>
        </p>
      </section>

      {/* Upgrade path for an agent already listed for free (Heather 2026-12-09, same shape as
          the agency page). Card text is TIERS from lib/vendorPlans, the same as /submit. */}
      <section id="editorial-review" style={{ maxWidth: '860px', margin: '0 auto', padding: '0 1.5rem 3.5rem' }}>
        <p style={{ ...eyebrow, marginBottom: '0.75rem' }}>Already listed for free?</p>
        <h2 style={{ ...h2, marginBottom: '0.75rem' }}>Upgrade to the Editorial Review</h2>
        <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.65, marginBottom: '1.25rem', maxWidth: '660px' }}>
          A free listing gets a lighter check and says so. The Editorial Review is a full audit of your listing against your own site, done within {review.timeline} of payment. When Stripe asks for your agent name or listing URL, paste the address of your listing so we can match the payment.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.875rem' }}>
          {TIERS.filter(t => t.id === 'self' || t.id === 'review').map(t => {
            const paid = t.id === 'review'
            return (
              <div key={t.id} style={{ ...card, padding: '1.25rem', display: 'flex', flexDirection: 'column', borderColor: paid ? 'rgba(96,165,250,0.5)' : '#1F2937' }}>
                <p style={{ fontWeight: 700, fontSize: '0.9375rem', margin: '0 0 0.25rem' }}>{t.name === 'Self-managed' ? 'Free listing' : t.name}</p>
                <p style={{ margin: '0 0 0.75rem', display: 'flex', alignItems: 'baseline', gap: '0.375rem' }}>
                  <span style={{ fontSize: '1.5rem', fontWeight: 800, color: paid ? '#60A5FA' : 'white' }}>{t.price}</span>
                  {t.cadence && <span style={{ fontSize: '0.8125rem', color: '#9CA3AF' }}>{t.cadence}</span>}
                </p>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0, flexGrow: 1 }}>
                  {t.points.map(p => (
                    <li key={p} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', color: '#D1D5DB', fontSize: '0.8125rem', lineHeight: 1.5 }}>{paid ? <Check /> : <span style={{ color: '#6B7280', flexShrink: 0 }}>&#8226;</span>}{p}</li>
                  ))}
                </ul>
                {paid ? (
                  <a href={EDITORIAL_REVIEW_PAYMENT_LINK} target="_blank" rel="noopener noreferrer" style={{ display: 'block', textAlign: 'center', marginTop: '1rem', backgroundColor: '#2563EB', color: 'white', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontWeight: 700, fontSize: '0.9375rem', textDecoration: 'none' }}>
                    Get the Editorial Review: {t.price}
                  </a>
                ) : (
                  <a href="/submit" style={{ display: 'block', textAlign: 'center', marginTop: '1rem', border: '1px solid #374151', color: '#D1D5DB', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.9375rem', textDecoration: 'none' }}>
                    Not listed yet? Submit your agent
                  </a>
                )}
              </div>
            )
          })}
        </div>
        <p style={{ color: '#6B7280', fontSize: '0.8125rem', marginTop: '1rem', lineHeight: 1.6 }}>
          Want it kept accurate with a re-audit every 14 days and a banner on your listing? The <a href="#placements" style={{ color: '#60A5FA', textDecoration: 'none' }}>Upgraded Listing</a> below includes the Editorial Review.
        </p>
      </section>

      {/* AI distribution proof */}
      <section id="ai-citations" style={{ backgroundColor: '#0F172A', borderTop: '1px solid #1F2937', borderBottom: '1px solid #1F2937' }}>
        <div style={{ maxWidth: '860px', margin: '0 auto', padding: '3.5rem 1.5rem' }}>
          <p style={{ ...eyebrow, marginBottom: '0.75rem' }}>Measured, not claimed</p>
          <h2 style={{ ...h2, marginBottom: '0.75rem' }}>AI systems read this directory every day</h2>
          <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.65, marginBottom: '2.5rem', maxWidth: '660px' }}>
            These are not projections. Every number below comes from our own server logs, classified request by request, and refreshes on its own. When ChatGPT, Claude, Perplexity or Google AI go looking for information about agents in your category, this is them arriving.
          </p>

          <AiCrawlerStats />

          <div style={{ marginTop: '2rem', padding: '1.5rem', border: '1px solid rgba(37,99,235,0.2)', borderRadius: '0.875rem', background: 'rgba(37,99,235,0.04)' }}>
            <p style={{ fontSize: '0.875rem', fontWeight: 700, color: '#60A5FA', marginBottom: '0.5rem' }}>What that means for your listing</p>
            <p style={{ fontSize: '0.875rem', color: '#9CA3AF', lineHeight: 1.65 }}>
              An AI system reading your own website has to interpret marketing prose. Reading your listing here, it gets typed, structured data: what kind of agent it is, which workflows and languages it supports, how it deploys, what your contract and data-training terms are, whether you run an MCP server, and the identity links that tell it your product pages are all one product. Most of that never appears on the page a person sees. It is the part the machines use, and it is only as good as the last time somebody checked it.
            </p>
            {auditSentence && (
              <p style={{ fontSize: '0.875rem', color: '#D1D5DB', lineHeight: 1.65, marginTop: '0.75rem', marginBottom: 0 }}>
                <strong style={{ color: 'white' }}>Audited listings are the ones AI systems use more.</strong> {auditSentence} These are counts from our own logs and from Microsoft&apos;s report for our site. They show what was read, not why: audited listings are also longer, rated and linked from more of our pages.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Why here */}
      <section style={{ maxWidth: '860px', margin: '0 auto', padding: '3.5rem 1.5rem' }}>
        <p style={{ ...eyebrow, marginBottom: '2rem' }}>Why here</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '2rem' }}>
          {reasons.map(r => (
            <div key={r.title}>
              <div style={{ width: '2rem', height: '2px', backgroundColor: '#2563EB', marginBottom: '1rem' }} />
              <h3 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.5rem', color: 'white' }}>{r.title}</h3>
              <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.65 }}>{r.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Placements */}
      <section id="placements" style={{ maxWidth: '860px', margin: '0 auto', padding: '4rem 1.5rem' }}>
        <p style={{ ...eyebrow, marginBottom: '0.75rem' }}>Placements</p>
        <h2 style={{ ...h2, marginBottom: '0.75rem' }}>Be where the decision happens</h2>
        <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.65, marginBottom: '2rem', maxWidth: '660px' }}>
          Three placements, each one step further into a buyer&apos;s search. Each one includes everything in the Upgraded Listing, so a promoted listing is always a current one.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {PLACEMENTS.map(p => (
            <div key={p.id} style={{ ...card, backgroundColor: p.highlight ? '#0F172A' : '#080D16', borderColor: p.highlight ? '#2563EB' : '#1F2937', padding: '2rem', position: 'relative' }}>
              {p.badge && (
                <div style={{ position: 'absolute', top: '-1px', left: '1.5rem', backgroundColor: p.badge === 'Most popular' ? '#F97316' : '#2563EB', color: 'white', fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', padding: '0.25rem 0.625rem', borderRadius: '0 0 0.375rem 0.375rem' }}>
                  {p.badge}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.875rem' }}>
                <div>
                  <h3 style={{ fontWeight: 800, fontSize: '1.125rem', marginBottom: '0.25rem' }}>{p.name}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', flexWrap: 'wrap' }}>
                    <p style={{ color: '#6B7280', fontSize: '0.8125rem', margin: 0 }}>{p.spots}</p>
                    <span style={{ fontSize: '0.6875rem', color: p.availability === 'Agents + Agencies' ? '#34D399' : '#9CA3AF', backgroundColor: p.availability === 'Agents + Agencies' ? 'rgba(52,211,153,0.1)' : 'rgba(156,163,175,0.1)', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', border: `1px solid ${p.availability === 'Agents + Agencies' ? 'rgba(52,211,153,0.2)' : 'rgba(156,163,175,0.15)'}` }}>{p.availability}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '1.75rem', fontWeight: 800, color: p.highlight ? '#60A5FA' : 'white' }}>{p.price}</span>
                  <span style={{ color: '#6B7280', fontSize: '0.8125rem', marginLeft: '0.375rem' }}>{p.period}</span>
                </div>
              </div>

              <p style={{ color: '#F3F4F6', fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.6, marginBottom: '0.625rem' }}>{p.who}</p>
              <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.65, marginBottom: '1.25rem' }}>{p.lead}</p>

              <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0 }}>
                {p.features.map(f => (
                  <li key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', color: '#D1D5DB', fontSize: '0.875rem', lineHeight: 1.55 }}>
                    <Check />{f}
                  </li>
                ))}
              </ul>

              {p.id === 'comparison-placement' && (
                <div style={{ marginTop: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
                  <div style={{ border: '1px solid #1F2937', borderRadius: '0.625rem', padding: '0.875rem 1rem', backgroundColor: '#0B1220' }}>
                    <p style={{ color: 'white', fontSize: '1.375rem', fontWeight: 800, margin: 0 }}>{COMPARISON_SITE_VISITS.toLocaleString('en-US')}</p>
                    <p style={{ color: '#9CA3AF', fontSize: '0.75rem', margin: 0 }}>visits to comparison pages in 30 days</p>
                  </div>
                  <div style={{ border: '1px solid #1F2937', borderRadius: '0.625rem', padding: '0.875rem 1rem', backgroundColor: '#0B1220' }}>
                    <p style={{ color: 'white', fontSize: '1.375rem', fontWeight: 800, margin: 0 }}>{ALTERNATIVES_SITE_VISITS.toLocaleString('en-US')}</p>
                    <p style={{ color: '#9CA3AF', fontSize: '0.75rem', margin: 0 }}>visits to alternatives pages in 30 days</p>
                  </div>
                  {ai && ai.compareTotal + ai.alternativesTotal > 0 && (
                    <div style={{ border: '1px solid #1F2937', borderRadius: '0.625rem', padding: '0.875rem 1rem', backgroundColor: '#0B1220' }}>
                      <p style={{ color: '#60A5FA', fontSize: '1.375rem', fontWeight: 800, margin: 0 }}>{(ai.compareTotal + ai.alternativesTotal).toLocaleString('en-US')}</p>
                      <p style={{ color: '#9CA3AF', fontSize: '0.75rem', margin: 0 }}>AI reads of comparison and alternatives pages in the last 30 days</p>
                    </div>
                  )}
                  <p style={{ gridColumn: '1 / -1', color: '#6B7280', fontSize: '0.75rem', lineHeight: 1.55, margin: 0 }}>
                    Visits: {TRAFFIC_PERIOD}, across the whole site. {ai ? 'AI reads: live from our server logs, counted separately from visits. ' : ''}Traffic varies a lot from page to page, so ask us for the numbers on the pages you are considering before you book.
                  </p>
                </div>
              )}

              {p.note && <p style={{ marginTop: '1.25rem', color: '#6B7280', fontSize: '0.8125rem', lineHeight: 1.6 }}>{p.note}</p>}

              {p.id === 'own-the-category' ? (
                <a href="#availability" style={{ display: 'inline-block', marginTop: '1.5rem', backgroundColor: 'transparent', border: '1px solid #374151', color: '#D1D5DB', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none', padding: '0.625rem 1.25rem', borderRadius: '0.5rem' }}>
                  Choose your category and see its price &darr;
                </a>
              ) : p.checkout ? (
                <a href={p.checkout} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '1.5rem', backgroundColor: p.highlight ? '#2563EB' : 'transparent', border: p.highlight ? '1px solid #2563EB' : '1px solid #374151', color: p.highlight ? 'white' : '#D1D5DB', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none', padding: '0.625rem 1.25rem', borderRadius: '0.5rem' }}>
                  Start {p.name}, {p.price}/month &rarr;
                </a>
              ) : (
                <a href="#contact" style={{ display: 'inline-block', marginTop: '1.5rem', backgroundColor: p.highlight ? '#2563EB' : 'transparent', border: p.highlight ? '1px solid #2563EB' : '1px solid #374151', color: p.highlight ? 'white' : '#D1D5DB', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none', padding: '0.625rem 1.25rem', borderRadius: '0.5rem' }}>
                  Inquire about {p.name}
                </a>
              )}

              {p.id === 'featured-listing' && FEATURED_ANNUAL_PAYMENT_LINK && (
                <a href={FEATURED_ANNUAL_PAYMENT_LINK} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '1.5rem', marginLeft: '0.75rem', backgroundColor: 'transparent', border: '1px solid #374151', color: '#D1D5DB', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none', padding: '0.625rem 1.25rem', borderRadius: '0.5rem' }}>
                  Or pay yearly, {FEATURED_ANNUAL_PRICE}/year, two months free &rarr;
                </a>
              )}
              {p.id === 'featured-listing' && FEATURED_FOUNDING_NOTE && (
                <p style={{ marginTop: '1rem', marginBottom: 0, color: '#34D399', fontSize: '0.8125rem', fontWeight: 600, lineHeight: 1.6 }}>{FEATURED_FOUNDING_NOTE}</p>
              )}
              {p.id === 'featured-listing' && FEATURED_ANNUAL_PAYMENT_LINK && (
                <p style={{ marginTop: '0.5rem', marginBottom: 0, color: '#6B7280', fontSize: '0.75rem', lineHeight: 1.6 }}>Yearly plans renew automatically each year, and we email you a reminder before your plan renews. Cancel anytime before your renewal date.</p>
              )}
            </div>
          ))}

          {/* Own the Category availability, price and traffic */}
          <div id="availability" style={{ ...card, padding: '2rem' }}>
            <h3 style={{ fontWeight: 800, fontSize: '1.125rem', marginBottom: '0.375rem' }}>Own the Category: traffic, price and availability</h3>
            <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.65, marginBottom: '1.25rem' }}>
              One sponsor per category, and each category is priced by its own traffic. The visits count the category page, every listing in it, and the comparison and alternatives pages where buyers weigh its agents against each other.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: '0.75rem' }}>
              {CATEGORY_SPONSORS.map(c => {
                const open = !c.sponsor && !c.reserved
                const href = open ? (c.checkout || '#contact') : '/' + c.slug
                const external = open && !!c.checkout
                return (
                  <a key={c.slug} href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', textDecoration: 'none', padding: '1rem', borderRadius: '0.625rem', border: open ? '1px solid rgba(52,211,153,0.35)' : '1px solid #1F2937', backgroundColor: open ? 'rgba(52,211,153,0.06)' : '#0B1220' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                      <p style={{ color: 'white', fontWeight: 700, fontSize: '0.9375rem', margin: 0 }}>{c.label}</p>
                      <p style={{ color: open ? '#34D399' : '#6B7280', fontSize: '0.6875rem', fontWeight: 700, margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{open ? 'Open' : c.sponsor ? 'Taken' : 'Reserved'}</p>
                    </div>
                    {c.price ? (
                      <p style={{ margin: 0 }}>
                        <span style={{ color: 'white', fontSize: '1.375rem', fontWeight: 800 }}>{c.price}</span>
                        <span style={{ color: '#6B7280', fontSize: '0.75rem', marginLeft: '0.25rem' }}>USD/mo</span>
                      </p>
                    ) : (
                      <p style={{ color: 'white', fontSize: '0.9375rem', fontWeight: 700, margin: 0 }}>Priced at its first traffic count</p>
                    )}
                    {/* No count that describes the category today means no number at all. */}
                    {c.visits != null ? (
                      <>
                        <p style={{ color: '#D1D5DB', fontSize: '0.8125rem', margin: 0 }}>
                          <strong style={{ color: 'white' }}>{c.visits.toLocaleString('en-US')}</strong> visits in 30 days
                        </p>
                        <p style={{ color: '#9CA3AF', fontSize: '0.75rem', lineHeight: 1.5, margin: 0 }}>
                          {((c.comparisonVisits ?? 0) + (c.alternativesVisits ?? 0)).toLocaleString('en-US')} of them on comparison and alternatives pages
                        </p>
                      </>
                    ) : (
                      <p style={{ color: '#9CA3AF', fontSize: '0.75rem', lineHeight: 1.5, margin: 0 }}>{c.trafficNote}</p>
                    )}
                    {ai && ai.byCategory[c.slug] && ai.byCategory[c.slug].total > 0 && (
                      <p style={{ color: '#60A5FA', fontSize: '0.8125rem', margin: 0 }}>
                        <strong>{ai.byCategory[c.slug].total.toLocaleString('en-US')}</strong> AI reads in the last 30 days
                      </p>
                    )}
                    {open && (
                      <p style={{ color: '#34D399', fontSize: '0.75rem', fontWeight: 700, margin: '0.25rem 0 0' }}>
                        {c.checkout && c.price ? 'Start ' + c.label + ', ' + c.price + '/month \u2192' : 'Ask about ' + c.label + ' \u2192'}
                      </p>
                    )}
                  </a>
                )
              })}
            </div>
            <div style={{ border: '1px solid rgba(52,211,153,0.3)', backgroundColor: 'rgba(52,211,153,0.05)', borderRadius: '0.75rem', padding: '1rem 1.25rem', marginTop: '1.25rem' }}>
          <p style={{ color: '#34D399', fontSize: '0.8125rem', fontWeight: 700, margin: '0 0 0.5rem' }}>Prices follow our traffic. Your price is protected.</p>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', listStyle: 'none', padding: 0, margin: 0 }}>
            {PRICING_TERMS.map(t => (
              <li key={t} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', color: '#D1D5DB', fontSize: '0.8125rem', lineHeight: 1.55 }}>
                <Check />{t}
              </li>
            ))}
          </ul>
        </div>
            <p style={{ color: '#6B7280', fontSize: '0.75rem', lineHeight: 1.6, marginTop: '1rem', marginBottom: 0 }}>{TRAFFIC_SOURCE_NOTE}{ai ? ' AI reads are counted separately from visits, live from our server logs for the last 30 days, and cover AI systems answering questions, building search indexes and gathering training data. Prices are set by visits only.' : ''}</p>
          </div>

          {/* Independent Agent Test (one-time) */}
          <div id="agent-test" style={{ ...card, padding: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '0.875rem' }}>
              <div>
                <h3 style={{ fontWeight: 800, fontSize: '1.125rem', marginBottom: '0.25rem' }}>{AGENT_TEST.name}</h3>
                <span style={{ fontSize: '0.6875rem', color: '#9CA3AF', backgroundColor: 'rgba(156,163,175,0.1)', padding: '0.125rem 0.5rem', borderRadius: '0.25rem', border: '1px solid rgba(156,163,175,0.15)' }}>{AGENT_TEST.availability}</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '1.75rem', fontWeight: 800, color: 'white' }}>{AGENT_TEST.price}</span>
                <span style={{ color: '#6B7280', fontSize: '0.8125rem', marginLeft: '0.375rem' }}>{AGENT_TEST.period}</span>
              </div>
            </div>
            <p style={{ color: '#F3F4F6', fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.6, marginBottom: '0.625rem' }}>{AGENT_TEST.who}</p>
            <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.65, marginBottom: '1.25rem' }}>{AGENT_TEST.lead}</p>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', listStyle: 'none', padding: 0, margin: 0 }}>
              {AGENT_TEST.features.map(f => (
                <li key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.625rem', color: '#D1D5DB', fontSize: '0.875rem', lineHeight: 1.55 }}>
                  <Check />{f}
                </li>
              ))}
            </ul>
            <p style={{ marginTop: '1.25rem', color: '#6B7280', fontSize: '0.8125rem', lineHeight: 1.6 }}>{AGENT_TEST.note} <a href={AGENT_TEST.example} style={{ color: '#60A5FA', textDecoration: 'none' }}>See an example report</a>.</p>
            <a href={AGENT_TEST.checkout} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '1.5rem', backgroundColor: 'transparent', border: '1px solid #374151', color: '#D1D5DB', fontWeight: 700, fontSize: '0.875rem', textDecoration: 'none', padding: '0.625rem 1.25rem', borderRadius: '0.5rem' }}>
              Book a test, {AGENT_TEST.price} &rarr;
            </a>
            <a href={AGENT_TEST.retestCheckout} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '1.5rem', marginLeft: '0.75rem', backgroundColor: 'transparent', border: '1px solid #1F2937', color: '#9CA3AF', fontWeight: 600, fontSize: '0.875rem', textDecoration: 'none', padding: '0.625rem 1.25rem', borderRadius: '0.5rem' }}>
              Already tested? Retest, {AGENT_TEST.retestPrice} &rarr;
            </a>
          </div>

        </div>
        <p style={{ color: '#6B7280', fontSize: '0.8125rem', marginTop: '1.5rem', lineHeight: 1.6 }}>
          Only want your listing audited? An Editorial Review is {review.price} once, and a free listing is always available. <a href="/submit" style={{ color: '#60A5FA', textDecoration: 'none' }}>Submit your agent</a>.
        </p>
      </section>

      {/* Contact */}
      <section id="contact">
        <div style={{ maxWidth: '640px', margin: '0 auto', padding: '2rem 1.5rem 6rem' }}>
          <p style={{ ...eyebrow, marginBottom: '0.75rem' }}>Get in touch</p>
          <h2 style={{ ...h2, marginBottom: '0.75rem' }}>Talk to us about a placement</h2>
          <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', lineHeight: 1.65, marginBottom: '2.5rem' }}>
            Questions before you book, or want a placement that is not open for online booking yet? Tell us about your product and which placement you have in mind. We reply within one business day.
          </p>
          <AdvertiseForm />
        </div>
      </section>

    </div>
  )
}
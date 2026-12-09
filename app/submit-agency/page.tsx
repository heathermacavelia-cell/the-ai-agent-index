import type { Metadata } from 'next'
import AgencySubmitForm from '@/components/AgencySubmitForm'
import NewsletterSignup from '@/components/NewsletterSignup'
import { agencyFreeQueueWeeks } from '@/lib/freeQueue'
import { pageOpenGraph } from '@/lib/og'
import { AGENCY_TIERS } from '@/lib/vendorPlans'

// The free-queue estimate is read from the live agency queue. Refresh it hourly.
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Submit an AI Automation Agency',
  description: 'List your AI automation agency in The AI Agent Index. Free listings, Verified Agency profiles, and advertising.',
  openGraph: pageOpenGraph('Submit an AI Automation Agency', 'List your AI automation agency in The AI Agent Index. Free listings, Verified Agency profiles, and advertising.', '/submit-agency'),
  alternates: { canonical: 'https://theaiagentindex.com/submit-agency' },
}

export default async function SubmitAgencyPage() {
  const freeWeeks = await agencyFreeQueueWeeks(false)
  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>Services Directory</p>
          <span style={{ fontSize: '0.5625rem', padding: '0.1rem 0.375rem', borderRadius: '9999px', backgroundColor: '#ECFDF5', color: '#059669', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', border: '1px solid #A7F3D0' }}>New</span>
        </div>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>List your AI automation agency</h1>
        <p style={{ color: '#6B7280', fontSize: '1rem', lineHeight: 1.6, marginBottom: '0.25rem' }}>
          Get your agency in front of businesses looking to hire AI automation specialists. Listings include structured data for AI discoverability and are open to client reviews.
        </p>
        <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.6 }}>
          Not a services firm? <a href="/submit" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>Submit an AI agent (software product) instead →</a>
        </p>
        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
          {['Free to list', 'Checked before publishing', 'AI-indexed with Schema.org markup', 'Open to client reviews'].map((item) => (
            <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem', color: '#374151' }}>
              <span style={{ color: '#059669', fontWeight: 700 }}>✓</span> {item}
            </div>
          ))}
        </div>
      </div>
      {/* The two choices, set out like /submit (Heather 2026-12-09). Text from lib/vendorPlans AGENCY_TIERS. */}
      <div style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '0.375rem' }}>Choose how your listing is handled</h2>
        <p style={{ color: '#6B7280', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '1.25rem' }}>
          You do not choose now. Fill in the form below and pick at the end. A free listing is always available, and you can upgrade to Verified Agency later.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          {AGENCY_TIERS.map(tier => {
            const paid = tier.id === 'review'
            return (
              <div key={tier.id} style={{ backgroundColor: 'white', border: paid ? '1px solid #A7F3D0' : '1px solid #E5E7EB', borderRadius: '0.875rem', padding: '1.25rem', display: 'flex', flexDirection: 'column' }}>
                <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>{tier.name}</p>
                <p style={{ margin: '0 0 0.75rem', display: 'flex', alignItems: 'baseline', gap: '0.375rem' }}>
                  <span style={{ fontSize: '1.5rem', fontWeight: 800, color: paid ? '#047857' : '#111827', letterSpacing: '-0.02em' }}>{tier.price}</span>
                  {tier.cadence && <span style={{ fontSize: '0.8125rem', color: '#6B7280' }}>{tier.cadence}</span>}
                </p>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: paid ? '#047857' : '#374151', backgroundColor: paid ? '#ECFDF5' : '#F3F4F6', padding: '0.25rem 0.5rem', borderRadius: '0.375rem', display: 'inline-block', alignSelf: 'flex-start', margin: '0 0 0.875rem' }}>{tier.tag}</p>
                <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {tier.points.map(point => (
                    <li key={point} style={{ display: 'flex', gap: '0.5rem', fontSize: '0.8125rem', color: '#374151', lineHeight: 1.5 }}>
                      <span style={{ color: paid ? '#059669' : '#9CA3AF', fontWeight: 700, flexShrink: 0 }}>&#8226;</span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1rem 1.25rem', marginTop: '1rem' }}>
          <p style={{ fontSize: '0.8125rem', color: '#374151', lineHeight: 1.6, margin: 0 }}>
            <strong>What paying buys.</strong> Verified Agency pays for the check against your site and the full profile AI assistants read about you. Client reviews and ratings are earned and never sold.
          </p>
        </div>
      </div>

      <AgencySubmitForm freeWaitWeeks={freeWeeks} />
      <NewsletterSignup sourcePage="/submit-agency" sourceType="other" />
    </div>
  )
}
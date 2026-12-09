import type { Metadata } from 'next'
import AgencySubmitForm from '@/components/AgencySubmitForm'
import NewsletterSignup from '@/components/NewsletterSignup'
import { agencyReadsSentence } from '@/lib/agencyReads'
import { pageOpenGraph } from '@/lib/og'
import { AGENCY_SUBMIT_FAQ } from '@/lib/vendorPlans'

// The measured sentence is read from our own logs. Refresh it hourly.
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Submit an AI Automation Agency',
  description: 'List your AI automation agency in The AI Agent Index. Free listings, Verified Agency profiles, and advertising.',
  openGraph: pageOpenGraph('Submit an AI Automation Agency', 'List your AI automation agency in The AI Agent Index. Free listings, Verified Agency profiles, and advertising.', '/submit-agency'),
  alternates: { canonical: 'https://theaiagentindex.com/submit-agency' },
}

export default async function SubmitAgencyPage() {
  // Verified vs free, measured. Null when it cannot be trusted; then no number is printed.
  const measured = await agencyReadsSentence()
  return (
    <div style={{ maxWidth: '760px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.5rem' }}>Services Directory</p>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>List your AI automation agency</h1>
        {measured && (
          <p style={{ color: '#111827', fontSize: '1.0625rem', fontWeight: 600, lineHeight: 1.55, margin: '0 0 0.75rem' }}>{measured}</p>
        )}
        <p style={{ color: '#6B7280', fontSize: '1rem', lineHeight: 1.6, marginBottom: '0.25rem' }}>
          Get your agency in front of businesses looking to hire AI automation specialists, and in the data AI assistants read. Choose a free listing or Verified Agency, and the form below asks only for what that listing needs.
        </p>
        <p style={{ color: '#9CA3AF', fontSize: '0.875rem', lineHeight: 1.6 }}>
          Not a services firm? <a href="/submit" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>Submit an AI agent (software product) instead &rarr;</a>
        </p>
      </div>

      <div style={{ marginBottom: '2.5rem' }}>
        <AgencySubmitForm />
      </div>

      <div style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '0.875rem' }}>The same kind of listing, free and verified</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {[
            { src: '/submit/agency-free.jpg', label: 'A free listing' },
            { src: '/submit/agency-verified.jpg', label: 'A Verified Agency profile' },
          ].map(shot => (
            <figure key={shot.src} style={{ margin: 0 }}>
              <img src={shot.src} alt={shot.label + ' on The AI Agent Index'} loading="lazy" style={{ width: '100%', height: 'auto', border: '1px solid #E5E7EB', borderRadius: '0.625rem', display: 'block' }} />
              <figcaption style={{ fontSize: '0.8125rem', color: '#6B7280', marginTop: '0.375rem' }}>{shot.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '0.875rem' }}>Questions</h2>
        {AGENCY_SUBMIT_FAQ.map(f => (
          <div key={f.q} style={{ borderTop: '1px solid #E5E7EB', padding: '0.875rem 0' }}>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>{f.q}</p>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.6, margin: 0 }}>{f.a}</p>
          </div>
        ))}
      </div>

      <NewsletterSignup sourcePage="/submit-agency" sourceType="other" />
    </div>
  )
}

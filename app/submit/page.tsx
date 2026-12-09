import type { Metadata } from 'next'
import SubmitForm from '@/components/SubmitForm'
import NewsletterSignup from '@/components/NewsletterSignup'
import { PLACEMENTS, AGENT_TEST, CATEGORY_SPONSORS, AGENT_SUBMIT_FAQ } from '@/lib/vendorPlans'
import { getAiReadsSummary } from '@/lib/aiReads'
import { readAuditNumbers, auditNumbersSentence } from '@/lib/auditNumbers'
import { pageOpenGraph } from '@/lib/og'

// The measured sentence and the AI-read counts are read live. Refresh hourly.
export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Submit an AI Agent',
  description: 'Submit your AI agent to the AI Agent Index. Free and paid listings, structured data, discoverable by AI systems.',
  openGraph: pageOpenGraph('Submit an AI Agent', 'Submit your AI agent to the AI Agent Index. Free and paid listings, structured data, discoverable by AI systems.', '/submit'),
  alternates: { canonical: 'https://theaiagentindex.com/submit' },
}

export default async function SubmitPage() {
  // Free vs audited, measured (Heather 2026-12-07 and 12-09). Null when the
  // measurement cannot be trusted; the page then prints no number.
  const measured = auditNumbersSentence(await readAuditNumbers())
  // AI reads per category, last 30 days, from our own logs (same source as
  // /advertise). Say "read", never "cited". Null if the logs are unreadable.
  const ai = await getAiReadsSummary(CATEGORY_SPONSORS.map(c => c.slug))
  const aiByCategory: Record<string, number> = {}
  if (ai) for (const c of CATEGORY_SPONSORS) aiByCategory[c.slug] = ai.byCategory[c.slug]?.total ?? 0
  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>Submit a listing</p>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>Submit your AI agent</h1>
        {measured && (
          <p style={{ color: '#111827', fontSize: '1.0625rem', fontWeight: 600, lineHeight: 1.55, maxWidth: '680px', margin: '0 0 0.75rem' }}>{measured}</p>
        )}
        <p style={{ color: '#6B7280', fontSize: '1rem', lineHeight: 1.6, maxWidth: '680px' }}>
          Every listing is a permanent page in its category, in the data AI assistants read when someone asks about tools like yours. Choose a free listing or the Editorial Review, and the form below asks only for what that listing needs.
        </p>
        <p style={{ color: '#9CA3AF', fontSize: '0.875rem', marginTop: '0.75rem' }}>
          Not a software product? <a href="/submit-agency" style={{ color: '#059669', textDecoration: 'none', fontWeight: 600 }}>Submit an AI automation agency (services firm) instead &rarr;</a>
        </p>
      </div>

      <div style={{ marginBottom: '2.5rem' }}>
        <SubmitForm aiReadsByCategory={aiByCategory} />
      </div>

      <div style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '0.875rem' }}>The same kind of listing, free and audited</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {[
            { src: '/submit/agent-free.jpg', label: 'A free listing' },
            { src: '/submit/agent-audited.jpg', label: 'An audited listing' },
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
        {AGENT_SUBMIT_FAQ.map(f => (
          <div key={f.q} style={{ borderTop: '1px solid #E5E7EB', padding: '0.875rem 0' }}>
            <p style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }}>{f.q}</p>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.6, margin: 0 }}>{f.a}</p>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: '2.5rem', backgroundColor: '#0B1220', borderRadius: '0.875rem', padding: '1.75rem', color: 'white' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#60A5FA', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.5rem' }}>Want more than a listing?</p>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 0.5rem', letterSpacing: '-0.01em' }}>Be the first name buyers see, or show them it works.</h2>
        <p style={{ fontSize: '0.875rem', color: '#9CA3AF', lineHeight: 1.65, margin: '0 0 1.25rem' }}>
          Placements put you where buyers compare named products. Each one includes an Upgraded Listing, so you never pay for both. The hands-on test shows buyers what your agent actually does.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.875rem', marginBottom: '1.25rem' }}>
          {PLACEMENTS.filter(p => p.id !== 'featured-listing').map(p => (
            <div key={p.id} style={{ border: p.highlight ? '1px solid #2563EB' : '1px solid #1F2937', borderRadius: '0.75rem', padding: '1rem', backgroundColor: '#0F172A', display: 'flex', flexDirection: 'column' }}>
              <p style={{ fontSize: '0.875rem', fontWeight: 700, margin: '0 0 0.25rem' }}>{p.name}</p>
              <p style={{ margin: '0 0 0.5rem' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#60A5FA' }}>{p.price}</span>
                <span style={{ fontSize: '0.75rem', color: '#6B7280', marginLeft: '0.25rem' }}>{p.period}</span>
              </p>
              <p style={{ fontSize: '0.8125rem', color: '#D1D5DB', lineHeight: 1.55, margin: 0, flexGrow: 1 }}>{p.short}</p>
            </div>
          ))}
          <div style={{ border: '1px solid #1F2937', borderRadius: '0.75rem', padding: '1rem', backgroundColor: '#0F172A', display: 'flex', flexDirection: 'column' }}>
            <p style={{ fontSize: '0.875rem', fontWeight: 700, margin: '0 0 0.25rem' }}>{AGENT_TEST.name}</p>
            <p style={{ margin: '0 0 0.5rem' }}>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#60A5FA' }}>{AGENT_TEST.price}</span>
              <span style={{ fontSize: '0.75rem', color: '#6B7280', marginLeft: '0.25rem' }}>{AGENT_TEST.period}</span>
            </p>
            <p style={{ fontSize: '0.8125rem', color: '#D1D5DB', lineHeight: 1.55, margin: 0, flexGrow: 1 }}>We run your agent through the same task list as every agent of its type and publish the results. Workflow builders now.</p>
          </div>
        </div>
        <a href="/advertise#placements" style={{ display: 'inline-block', fontSize: '0.875rem', fontWeight: 700, color: 'white', backgroundColor: '#2563EB', textDecoration: 'none', padding: '0.625rem 1.125rem', borderRadius: '0.5rem' }}>
          See placements and the test &rarr;
        </a>
        <p style={{ fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.5, margin: '0.875rem 0 0' }}>
          Sponsored placements are labeled on the page, and no placement changes a rating or a ranking. You can submit first and add a placement any time.
        </p>
      </div>

      <NewsletterSignup sourcePage="/submit" sourceType="other" />
    </div>
  )
}

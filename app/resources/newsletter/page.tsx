import type { Metadata } from 'next'
import NewsletterSignup from '@/components/NewsletterSignup'
import { createClient } from '@/lib/supabase'
import { pageOpenGraph } from '@/lib/og'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'AI Agent Price & Rating Tracker | The AI Agent Index',
  description: 'Price changes, new launches, acquisitions, and rating updates across the AI agent market. Verified against live vendor data, not vendor marketing.',
  openGraph: pageOpenGraph('AI Agent Price & Rating Tracker | The AI Agent Index', 'Price changes, new launches, acquisitions, and rating updates across the AI agent market. Verified against live vendor data, not vendor marketing.', '/resources/newsletter'),
  alternates: { canonical: 'https://theaiagentindex.com/resources/newsletter' },
}

export default async function NewsletterPage() {
  const supabase = createClient()
  const { count } = await supabase
    .from('agents')
    .select('slug', { count: 'exact', head: true })
    .eq('is_active', true)
  const agentCount = count ?? undefined

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <a href="/resources" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', marginBottom: '1.5rem', display: 'inline-block' }}>← Resources</a>
      <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>Newsletter</p>
      <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>AI Agent Price &amp; Rating Tracker</h1>
      <p style={{ color: '#6B7280', fontSize: '1rem', lineHeight: 1.6, marginBottom: '2.5rem' }}>
        AI agents change pricing, ship integrations, and get acquired faster than any team can track. Every two weeks we publish what actually changed: price moves, new launches, acquisitions, and rating updates. Verified against live vendor data, not vendor marketing.
      </p>
      <NewsletterSignup sourcePage="/resources/newsletter" sourceType="other" agentCount={agentCount} />

      <div style={{ marginTop: '3rem' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem' }}>Issues</p>
        <a href="/resources/newsletter/2026-12-30" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #12 &middot; December 30, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Happy New Year: Replit bought Cline, and 2026 in AI agents</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Our year-end issue. Replit bought Cline, Devin Teams went flat at $80 a month, Claude Opus 5.6 arrived, and we look back at 2026 and ahead to the dates to know for 2027.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #12 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-12-16" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #11 &middot; December 16, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Atlassian and CodeRabbit started billing AI agents by use</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Rovo went pay-as-you-go, CodeRabbit moved to per-review pricing, Microsoft sold Copilot without Microsoft 365, Capsule repriced, and Canva launched Cora.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #11 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-12-02" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #10 &middot; December 2, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>AI agent use moved into the price you already pay</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Zendesk, HubSpot and Tidio folded AI agent use into existing plans, Zendesk opened a seatless outcome-priced plan, ChatterMate and Reply.io repriced, and GPT-6.2 and three Gemini 4 models shipped.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #10 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-11-18" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #9 &middot; November 18, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>AiSDR, Snyk and Adapt moved to pay-as-you-go pricing</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>AiSDR, Adapt, Snyk and ThoughtSpot moved to usage pricing, Anthropic split Max into Max and Ultra, Claude Fable 5.2 got cheaper, and OpenAI extended Cursor&rsquo;s model access.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #9 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-11-04" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #8 &middot; November 4, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Notion AI moved to credits, and Gainsight is dropping seats</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Notion moved to Standard and Select credits, and Gainsight said it will end per-seat pricing next year. Elicit, Linked API, Spellar and Noded raised prices, and Gemini 4 Argon and Claude Haiku 5.5 shipped.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #8 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-10-21" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #7 &middot; October 21, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Cursor joined The X Subscription, and Lindy moved to one plan</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Cursor is now sold through The X Subscription, from free to $200/mo. Lindy, Klaviyo, Apollo and Tabstack changed their pricing, and Harness bought Cosmos and the Auggie CLI from Augment Code.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #7 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-10-07" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #6 &middot; October 7, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Microsoft rebuilt Copilot, and ChatGPT Pro 500 arrived</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Microsoft introduced Home, Code and Autopilot, with Scout renamed Autopilot. OpenAI reopened Pro 200, added Pro 500 at $500/mo and retired ChatGPT Agent. Ocoya and Predis.ai raised their entry prices.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #6 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-09-22" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #5 &middot; September 22, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Salesforce now owns Fin, and HubSpot Starter went back down</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Salesforce completed its acquisition of Fin. HubSpot Sales Hub Starter returned to $7 a seat on annual and $10 month to month. Harvey raised $550M and Freshworks made its MCP server generally available.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #5 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-09-08" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #4 &middot; September 8, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Salesloft retired the Clari brand, and HubSpot Starter went up</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>clari.com redirects on September 15. HubSpot raised Sales Hub Starter to $9 a seat on annual and $15 month to month. Gemini Spark and Tycoon added MCP, and Copilot Business dropped the sales call.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #4 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-08-12" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #3 &middot; August 12, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Four platforms shipped MCP servers, and Jasper put Pro up $10</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Rippling, Respond.io, Pipecorn and CampaignStack all published MCP servers. Jasper raised Pro to $59 a seat, and Kilo Code announced a 5% fee that has not started yet.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #3 &rarr;</div>
        </a>
        <a href="/resources/newsletter/2026-07-28" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #2 · July 28, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>Noded cut its price 80%, and three agent companies got bought</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>The tool we featured two weeks ago dropped from $100 to $20 a seat. Sierra, Anaconda and Genesys each bought an agent company, and two vendors pulled public pricing entirely.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #2 →</div>
        </a>
        <a href="/resources/newsletter/2026-07-14" style={{ display: 'block', textDecoration: 'none', border: '1px solid #E5E7EB', borderRadius: '10px', padding: '1.25rem 1.5rem', transition: 'border-color 0.15s' }}>
          <div style={{ fontSize: '0.8125rem', color: '#6B7280', marginBottom: '0.375rem' }}>Issue #1 · July 14, 2026</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', lineHeight: 1.35, marginBottom: '0.5rem' }}>HubSpot cut to $7, Gemini to $4.99, and the MCP wave</div>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.55 }}>Two major tools got cheaper, Klaviyo moved its marketing agent behind a paywall, and five platforms shipped MCP in two weeks.</div>
          <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', marginTop: '0.75rem' }}>Read issue #1 →</div>
        </a>
      </div>
    </div>
  )
}
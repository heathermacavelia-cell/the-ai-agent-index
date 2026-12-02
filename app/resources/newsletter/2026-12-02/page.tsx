// app/resources/newsletter/2026-12-02/page.tsx
// Newsletter Issue #10: static, dated, frozen archive copy.
// Prices are a point-in-time snapshot (verified December 2, 2026) and are
// intentionally NOT templated: an archived issue must not silently rewrite
// itself later. Do not convert these to {{slug.starting_price}}.
// No em dashes anywhere (house style). No inline affiliate disclosure boxes
// (Heather, 2026-09-22); one general footer line remains.
// No mailing address on this page (Heather, 2026-10-20): the address is in the email footer only.

import type { Metadata } from 'next'

const ISSUE_URL = 'https://theaiagentindex.com/resources/newsletter/2026-12-02'
const TITLE = 'Price & Rating Tracker: Issue #10 (December 2026)'
const DESC =
  'Zendesk, HubSpot and Tidio folded AI agent use into existing plans, Zendesk opened a seatless outcome-priced plan, ChatterMate and Reply.io repriced, and GPT-6.2 and three Gemini 4 models shipped.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: ISSUE_URL },
  openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }], title: TITLE, description: DESC, url: ISSUE_URL, type: 'article', siteName: 'The AI Agent Index' },
  twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'], card: 'summary', title: TITLE, description: DESC },
}

const MONO = "'DM Mono', ui-monospace, Menlo, monospace"
const sec: React.CSSProperties = {
  fontFamily: MONO, fontSize: '0.75rem', fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase',
  color: '#2563EB', marginTop: '2.25rem', paddingBottom: '0.625rem',
}
const item: React.CSSProperties = { padding: '1.375rem 0', borderTop: '1px solid #E2E8F0' }
const kick = (color: string): React.CSSProperties => ({
  fontFamily: MONO, fontSize: '0.6875rem', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase',
  color, marginBottom: '0.625rem',
})
const body: React.CSSProperties = { fontSize: '0.9375rem', lineHeight: 1.65, color: '#334155', margin: 0 }
const h3: React.CSSProperties = { fontSize: '1.0625rem', lineHeight: 1.35, fontWeight: 700, color: '#0F172A', margin: 0 }
const nameLink: React.CSSProperties = { color: '#0F172A', textDecoration: 'underline' }
const link: React.CSSProperties = { color: '#2563EB', textDecoration: 'underline' }
const strongLink: React.CSSProperties = { color: '#2563EB', fontWeight: 700, textDecoration: 'underline' }
const logo: React.CSSProperties = { width: 24, height: 24, borderRadius: 6, border: '1px solid #E2E8F0', background: '#FFFFFF', objectFit: 'contain', flex: 'none' }
const logoLg: React.CSSProperties = { ...logo, width: 32, height: 32 }
const tbl: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', margin: '0.25rem 0 0.875rem' }
const th: React.CSSProperties = {
  textAlign: 'left', padding: '0.5rem 0.625rem', fontFamily: MONO, fontSize: '0.6875rem', fontWeight: 500,
  letterSpacing: '0.06em', textTransform: 'uppercase', color: '#64748B', borderBottom: '1px solid #CBD5E1',
}
const td: React.CSSProperties = { padding: '0.625rem', borderBottom: '1px solid #E2E8F0', color: '#334155' }
const was: React.CSSProperties = { ...td, color: '#94A3B8', textDecoration: 'line-through' }
const now: React.CSSProperties = { ...td, fontWeight: 700, color: '#0F172A' }
const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.5rem' }

const NEW_LISTINGS = [
  { slug: 'capsule', name: 'Capsule', price: 'free, Starter $49/mo', desc: 'AI video agent that makes on-brand video from a brief, with an MCP server for Claude.' },
  { slug: 'sendpulse', name: 'SendPulse', price: 'free, Standard $9.60/mo yearly', desc: 'Chatbot builder with AI agents for WhatsApp, Instagram, Messenger, TikTok and live chat.' },
  { slug: 'marblism', name: 'Marblism', price: '$24/mo yearly', desc: 'Seven AI employees for small businesses: inbox, social, leads, SEO blogs, phone and more.' },
  { slug: 'deepgram', name: 'Deepgram Voice Agent API', price: 'from $0.075/min', desc: 'Developer API that runs real-time voice agents over one WebSocket, with $200 free credit.' },
  { slug: 'tines-3b', name: 'Tines 3B', price: 'free Explore, paid by quote', desc: 'Code-first environment from Tines for building AI agents and apps under IT governance.' },
  { slug: 'charm-crush', name: 'Charm Crush', price: 'free, Hyper from $10/mo', desc: 'Terminal coding agent that works with many model providers and local models.' },
  { slug: 'sales-agent-os', name: 'Sales Agent OS', price: '$499 one time', desc: 'A download that gives ChatGPT, Claude or Gemini a team of sales agents for cold email.' },
]

export default function NewsletterIssue10() {
  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
      <a href="/resources/newsletter" style={{ fontSize: '0.8125rem', color: '#64748B', textDecoration: 'none', marginBottom: '1.5rem', display: 'inline-block' }}>&larr; Newsletter</a>

      {/* Masthead */}
      <div style={{ height: 4, background: '#2563EB', borderRadius: 2, marginBottom: '1.5rem' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0F172A' }}>The AI Agent Index</span>
        <span style={{ fontFamily: MONO, fontSize: '0.6875rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B' }}>Issue 10 &middot; Dec 2, 2026</span>
      </div>
      <h1 style={{ fontSize: '2rem', lineHeight: 1.15, fontWeight: 700, color: '#0F172A', margin: '1.5rem 0 0.875rem', letterSpacing: '-0.01em' }}>Price &amp; Rating Tracker</h1>
      <p style={{ ...body, fontSize: '1.0625rem', lineHeight: 1.6, color: '#1E293B' }}>
        Zendesk, HubSpot and Tidio folded AI agent use into prices customers already pay, Zendesk opened a seatless plan priced by outcome, and OpenAI and Google shipped new models.
      </p>
      <div style={{ marginTop: '1.25rem', padding: '0.875rem 1rem', background: '#F8FAFC', borderRadius: 8, display: 'flex', flexWrap: 'wrap', gap: '0.375rem 1.125rem', fontSize: '0.8125rem', color: '#334155' }}>
        <span style={{ fontFamily: MONO, fontSize: '0.6875rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#475569' }}>In this issue</span>
        <span>Headline</span>
        <span>Prices <span style={{ fontFamily: MONO, color: '#64748B' }}>9</span></span>
        <span>Ownership <span style={{ fontFamily: MONO, color: '#64748B' }}>3</span></span>
        <span>Launches <span style={{ fontFamily: MONO, color: '#64748B' }}>15</span></span>
        <span>Spotlight</span>
        <span>Removed <span style={{ fontFamily: MONO, color: '#64748B' }}>2</span></span>
        <span>New listings <span style={{ fontFamily: MONO, color: '#64748B' }}>7</span></span>
        <span>Ratings <span style={{ fontFamily: MONO, color: '#64748B' }}>1</span></span>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#64748B', margin: '0.875rem 0 0' }}>
        Covers changes we confirmed since our last issue on November 18. Prices verified December 2, 2026.
      </p>

      {/* THE HEADLINE */}
      <div style={sec}>The headline</div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Included</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <h2 style={{ fontSize: '1.4375rem', lineHeight: 1.25, fontWeight: 700, color: '#0F172A', margin: 0 }}>AI agent use is moving into the price you already pay</h2>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/zendesk-ai" style={link}>Zendesk</a> ended action-credit pricing on November 10: action flows are now included in every seat-based Suite and Support plan, with no credits, allowances or usage limits. On November 18 <a href="/agents/hubspot-sales-hub" style={link}>HubSpot</a> said everyday use of HubSpot from Claude, ChatGPT, Gemini and Microsoft Copilot, through its connectors, MCP server and Agent CLI, comes with each seat at no additional cost. <a href="/agents/tidio" style={link}>Tidio</a> moved new subscribers on November 16 to plans where Lyro, its AI agent, and the team share one monthly conversation quota, in place of a separate Lyro add-on.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>For a buyer, the agent cost is easier to predict when it rides on a plan you already pay for. The catch is a ceiling: HubSpot sells HubSpot Credits for heavier use, and every Lyro answer comes out of the same Tidio quota as your team&rsquo;s replies. Zendesk is also testing the opposite model: Zendesk Unlimited, an early access program, drops the per-seat charge and pays by outcome, with conversational outcomes from $0.99.</p>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Vendor</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Zendesk action flows</td><td style={was}>Action credits against a plan allowance</td><td style={now}>Included in seat-based Suite and Support plans</td></tr>
            <tr><td style={td}>HubSpot from AI tools</td><td style={td}>New pricing</td><td style={now}>Everyday use included with each seat; HubSpot Credits beyond it</td></tr>
            <tr><td style={td}>Tidio Starter</td><td style={was}>$24.17/mo, plus Lyro add-on from $32.50/mo</td><td style={now}>$24/mo Human only (100 conversations) or $33/mo With Lyro AI (50), yearly</td></tr>
            <tr><td style={td}>Zendesk Unlimited</td><td style={was}>Per-agent seats</td><td style={now}>Unlimited seats, outcomes from $0.99 (early access)</td></tr>
          </tbody>
        </table></div>
      </div>

      {/* PRICE CHANGES */}
      <div style={sec}>Price changes</div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Model</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/chattermate.png" alt="ChatterMate logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/chattermate" style={nameLink}>ChatterMate</a> now charges by AI reply, from $4.99</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th><th style={th}>Billed</th></tr></thead>
          <tbody>
            <tr><td style={td}>Paid plans</td><td style={was}>Base $19, Pro $39 per agent</td><td style={now}>Starter $4.99 (1,000 AI replies), Growth $9.99 (2,500), Pro $24.99 (7,500)</td><td style={td}>Monthly</td></tr>
          </tbody>
        </table></div>
        <p style={body}>Paid plans now have unlimited team members, and your team&rsquo;s own replies are not counted. The Free plan covers 50 AI replies a month.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Agencies</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/reply-io.png" alt="Reply.io logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/reply-io" style={nameLink}>Reply.io</a> moved agencies to one flat plan</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th><th style={th}>Billed</th></tr></thead>
          <tbody>
            <tr><td style={td}>Agency</td><td style={was}>From $210/mo</td><td style={now}>$499/mo with 10 LinkedIn profiles</td><td style={td}>Annual</td></tr>
            <tr><td style={td}>Agency, larger</td><td style={td}></td><td style={now}>$999/mo with 30 LinkedIn profiles</td><td style={td}>Annual</td></tr>
          </tbody>
        </table></div>
        <p style={body}>Both cover unlimited client workspaces and users, 25,000 active contacts a month and up to 200 mailboxes, with calls and SMS included (Twilio usage extra).</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Limits</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/klaviyo-ai.png" alt="Klaviyo logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/klaviyo-ai" style={nameLink}>Klaviyo</a> paces its free Composer plan by the week</h3>
        </div>
        <p style={body}>Since November 16, the free Composer plan, with $10 of capacity a month, has a weekly limit that spreads use across the month. Paid Composer plans at $20, $100 and $1,000 a month have no weekly limit for now.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Plans</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/mem0.png" alt="Mem0 logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/mem0" style={nameLink}>Mem0</a> replaced its paid plans with a free plan and custom plans</h3>
        </div>
        <p style={body}>New accounts no longer get Starter, Growth or Pro. Mem0 pays for model calls for the first 30 days; after that, connecting your own LLM key raises the free limits to 50,000 adds and 10,000 retrievals a month. Existing subscribers keep their plans.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Decrease</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/deacon.png" alt="Deacon logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/deacon" style={nameLink}>Deacon</a> cut its paid plans by more than two-thirds</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th><th style={th}>Billed</th></tr></thead>
          <tbody>
            <tr><td style={td}>Starter</td><td style={was}>$40/mo</td><td style={now}>$12/mo, 2,000 answers</td><td style={td}>Yearly ($15 monthly)</td></tr>
            <tr><td style={td}>Growth</td><td style={was}>$120/mo</td><td style={now}>$31/mo, 5,000 answers</td><td style={td}>Yearly ($39 monthly)</td></tr>
          </tbody>
        </table></div>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Decrease</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/cognee.png" alt="Cognee logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/cognee" style={nameLink}>Cognee</a> Cloud now includes 100M tokens free</h3>
        </div>
        <p style={body}>Standard is $0 a month with 100M tokens included, then $0.10 per 1M tokens, down from 1M free tokens and $1.00 per 1M. A new Premium plan at $99 a month plus tokens adds auto-ontology and an Ontology Editor.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Free</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/gemini-spark.png" alt="Tasks in Gemini logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/gemini-spark" style={nameLink}>Tasks in Gemini</a> is now free in six countries</h3>
        </div>
        <p style={body}>On November 17 Google made Tasks in Gemini free in the US, India, Canada, Australia, Japan and Korea, running on Gemini 4 Hydrogen.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Quota</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/botpress.png" alt="Botpress logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/botpress" style={nameLink}>Botpress</a> stopped counting spam conversations</h3>
        </div>
        <p style={body}>Conversations marked as spam in Botpress Desk, automatically or by an admin, no longer count toward the conversation quota, and bot replies are blocked on them. General availability was set for November 23.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Allowance</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/chatgpt.png" alt="OpenAI logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/openai-codex" style={nameLink}>OpenAI</a> doubled the Work and Codex allowance on Pro 100 and Pro 500</h3>
        </div>
        <p style={body}>It also cancelled the Pro 200 reduction it announced on September 29, and from October 29 raised Pro 200 subscribers on the lower allowance to the same limit.</p>
      </div>

      {/* OWNERSHIP */}
      <div style={sec}>Ownership</div>
      <div style={item}>
        <div style={kick('#6D28D9')}>Merger</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/ada.png" alt="Ada logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/ada" style={nameLink}>Ada</a> and Dialpad are combining</h3>
        </div>
        <p style={body}>Announced November 4, with Dialpad&rsquo;s Craig Walker as CEO and Ada&rsquo;s Mike Murchison as Chief AI Officer. The deal was expected to close on or about November 12. Current customers keep their contracts, pricing and integrations.</p>
      </div>
      <div style={item}>
        <div style={kick('#6D28D9')}>Acquisition</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/workday-hcm.png" alt="Workday logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/workday-hcm" style={nameLink}>Workday</a> completed its acquisition of C1.ai</h3>
        </div>
        <p style={body}>C1.ai is an agentic identity platform that governs access for people and AI agents. The deal closed November 23.</p>
      </div>
      <div style={item}>
        <div style={kick('#6D28D9')}>Rename</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/synq.png" alt="Synq logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/gloat" style={nameLink}>Gloat</a> is now Synq</h3>
        </div>
        <p style={body}>On November 17 Gloat renamed itself Synq and relaunched as an AI-native HCM. Its listing keeps the same address under the new name.</p>
      </div>

      {/* LAUNCHES */}
      <div style={sec}>Launches</div>
      <div style={item}>
        <div style={kick('#475569')}>Models</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/chatgpt.png" alt="ChatGPT logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/chatgpt-work" style={nameLink}>GPT-6.2 Astra and Sol</a> arrived, and Google shipped three Gemini 4 models</h3>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}>On November 17 OpenAI released GPT-6.2 Astra and GPT-6.2 Sol in preview in ChatGPT Work and the Codex desktop app. Astra is its frontier model for complex work; Sol is built for everyday tasks with more speed. Plus and Pro users can pick either, and regular Chat keeps its existing models.</p>
        <p style={body}><a href="/agents/gemini" style={link}>Google</a> shipped Gemini 4 Carbon on November 10, which it calls its strongest model, for Google AI Ultra subscribers and paying API developers. Gemini 4 Hydrogen followed on November 12, a fast model that Google says brings Gemini 4 to everyone, across the Gemini app, Search and the API. Gemini 4 Neon reached the API, Gemini for business and Google AI Pro and Ultra subscribers on November 18.</p>
      </div>
      <div style={item}>
        <div style={kick('#475569')}>Also shipped</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={body}><a href="/agents/zendesk-ai" style={strongLink}>Zendesk</a> launched Zendesk Bridge in early access on November 10, giving outside AI agents more than 400 Zendesk tools over MCP or agent-to-agent connections.</p>
          <p style={body}><a href="/agents/lindy" style={strongLink}>Lindy</a> launched its own MCP server for Claude, Codex and other apps on November 20, and added browser tasks that click through websites.</p>
          <p style={body}><a href="/agents/decagon" style={strongLink}>Decagon</a> introduced Missions for goals that run over days or weeks, and Alto, a voice model it says lifted resolution by 5+ percentage points on live calls.</p>
          <p style={body}><a href="/agents/sierra" style={strongLink}>Sierra</a> released version 1.0 of Poppy, its Personal Agent Protocol, on November 13. Shopify enabled it for every merchant.</p>
          <p style={body}><a href="/agents/coderabbit" style={strongLink}>CodeRabbit</a> opened CodeRabbit Verify in beta on November 17: it runs your app in a sandbox and tests each pull request like a user.</p>
          <p style={body}><a href="/agents/kilo-code" style={strongLink}>Kilo</a> made Kilo Desktop generally available on November 17, with a built-in local model server.</p>
          <p style={body}><a href="/agents/claude" style={strongLink}>Claude</a> added Install as app in beta on November 24, turning artifacts into Mac and Windows apps with their own permissions.</p>
          <p style={body}><a href="/agents/gemini" style={strongLink}>Gemini</a> for Mac gained computer use on November 19 for US Google AI Plus, Pro and Ultra subscribers.</p>
          <p style={body}><a href="/agents/ashby" style={strongLink}>Ashby</a> made its AI Interviewer generally available on All-in-One plans on November 17, with 200 interviews included once.</p>
          <p style={body}><a href="/agents/avoma" style={strongLink}>Avoma</a> added Agent Builder, an Avoma Home workspace on every plan, and an official app in ChatGPT&rsquo;s app directory.</p>
          <p style={body}><a href="/agents/rippling" style={strongLink}>Rippling</a> added an ask_ai tool to its MCP server so Claude, Codex and other agents can put questions to Rippling AI.</p>
          <p style={body}><a href="/agents/make" style={strongLink}>Make</a> launched Make Endpoints in beta on every plan, including Free, at 0.1 credit per call during the beta.</p>
          <p style={body}><a href="/agents/github-copilot" style={strongLink}>GitHub Copilot</a> added eight connectors in public preview on November 18, including Supabase, Box, Calendly and ClickUp.</p>
          <p style={body}><a href="/agents/chatgpt" style={strongLink}>ChatGPT</a> will retire Advanced and Standard voice on December 11, leaving GPT-Live.</p>
        </div>
      </div>

      {/* SPOTLIGHT (affiliate, labeled) */}
      <div style={sec}>Spotlight</div>
      <div style={item}>
        <div style={kick('#475569')}>Spotlight &middot; Affiliate</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/granola.png" alt="Granola logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/granola" style={nameLink}>Granola</a> takes meeting notes without a bot on the call</h3>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Granola uses your computer&rsquo;s audio, so no bot joins the meeting, and it works with Zoom, Google Meet, Teams and other meeting apps on macOS, Windows, iOS and Android. Basic is free and now includes Voice typing in any app. Business, at $14 per user per month, adds unlimited notes and history, integrations such as Salesforce, HubSpot, Notion and Zapier, and MCP and API access.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>New users get their first month free through our link.</p>
        <a href="https://go.granola.ai/aai-newsletter" rel="sponsored noopener" style={{ display: 'inline-block', margin: '0.25rem 0 0.75rem', padding: '0.6875rem 1.25rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 700, borderRadius: 8, textDecoration: 'none' }}>Try Granola free</a>
        <p style={{ ...body, fontSize: '0.8125rem', color: '#64748B' }}>Affiliate link: we may earn a commission if you sign up. It does not change our review or rating.</p>
      </div>

      {/* REMOVED */}
      <div style={sec}>Removed from the index</div>
      <div style={item}>
        <div style={kick('#B91C1C')}>Site offline</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={body}><strong style={{ color: '#0F172A' }}>Sweep AI</strong> was removed on November 24. Its website no longer loads.</p>
          <p style={body}><strong style={{ color: '#0F172A' }}>Lately</strong> was removed on November 24. Its website returns an error.</p>
        </div>
      </div>

      {/* NEW TO THE INDEX */}
      <div style={sec}>New to the index</div>
      <div style={item}>
        <p style={{ ...body, marginBottom: '0.375rem' }}>43 products joined the index. 7 have full audited listings.</p>
        {NEW_LISTINGS.map((a) => (
          <div key={a.slug} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
            <img src={`/logos/${a.slug}.png`} alt={`${a.name} logo`} width={32} height={32} style={logoLg} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                <a href={`/agents/${a.slug}`} style={{ ...strongLink, fontSize: '0.9375rem' }}>{a.name}</a>
                <span style={{ fontFamily: MONO, fontSize: '0.8125rem', color: '#475569' }}>{a.price}</span>
              </div>
              <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>{a.desc}</div>
            </div>
          </div>
        ))}
      </div>

      {/* RATINGS */}
      <div style={sec}>Ratings</div>
      <div style={item}>
        <div style={kick('#15803D')}>Rating up</div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Agent</th><th style={th}>Was</th><th style={th}>Now</th><th style={th}>Why</th></tr></thead>
          <tbody>
            <tr><td style={td}><a href="/agents/microsoft-copilot-studio" style={strongLink}>Microsoft Copilot Studio</a></td><td style={was}>4.2</td><td style={{ ...now, color: '#15803D' }}>4.5</td><td style={td}>Its G2 reviews passed 200, crossing our review-evidence band: 210 at 4.4 when we checked on November 21, 220 today.</td></tr>
          </tbody>
        </table></div>
        <p style={{ ...body, fontSize: '0.875rem', color: '#475569' }}>Our <a href="/methodology" style={link}>methodology</a> explains how the scores are built.</p>
      </div>

      {/* FOOTER (no mailing address on the public page) */}
      <div style={{ marginTop: '1.5rem', padding: '1.5rem 1.25rem', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', borderRadius: 8 }}>
        <p style={{ fontSize: '0.8125rem', lineHeight: 1.6, color: '#475569', margin: 0 }}>
          Prices are in US dollars, read on each vendor&rsquo;s own site on December 2, 2026. This page is a frozen archive copy and is not updated afterwards, so check the current listing before you buy. Ratings are editorial, and no payment or advertising changes a rating or a ranking. Some listings carry affiliate links or sponsored placements, labeled on each listing page.
        </p>
      </div>
    </div>
  )
}

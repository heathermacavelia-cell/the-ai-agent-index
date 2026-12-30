// app/resources/newsletter/2026-12-30/page.tsx
// Newsletter Issue #12: static, dated, frozen archive copy.
// Prices are a point-in-time snapshot (verified December 30, 2026) and are
// intentionally NOT templated: an archived issue must not silently rewrite
// itself later. Do not convert these to {{slug.starting_price}}.
// No em dashes anywhere (house style). One general footer disclosure line.
// No mailing address on this page (Heather, 2026-10-20): the address is in the email footer only.
// Built from the same content source as the email (Claude outputs/newsletter-2026-12-30/content.py).

import type { Metadata } from 'next'

const ISSUE_URL = 'https://theaiagentindex.com/resources/newsletter/2026-12-30'
const TITLE = 'Price & Rating Tracker: Issue #12 (December 2026)'
const DESC =
  'Our year-end issue. Replit bought Cline, Devin Teams went flat at $80 a month, Claude Opus 5.6 arrived, and we look back at 2026 and ahead to the dates to know for 2027.'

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

export default function NewsletterIssue12() {
  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
      <a href="/resources/newsletter" style={{ fontSize: '0.8125rem', color: '#64748B', textDecoration: 'none', marginBottom: '1.5rem', display: 'inline-block' }}>&larr; Newsletter</a>

      {/* Masthead */}
      <div style={{ height: 4, background: '#2563EB', borderRadius: 2, marginBottom: '1.5rem' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0F172A' }}>The AI Agent Index</span>
        <span style={{ fontFamily: MONO, fontSize: '0.6875rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B' }}>Issue 12 &middot; Dec 30, 2026</span>
      </div>
      <h1 style={{ fontSize: '2rem', lineHeight: 1.15, fontWeight: 700, color: '#0F172A', margin: '1.5rem 0 0.875rem', letterSpacing: '-0.01em' }}>Price &amp; Rating Tracker</h1>
      <p style={{ ...body, fontSize: '1.0625rem', lineHeight: 1.6, color: '#1E293B' }}>
        Our last issue of 2026. Replit bought Cline, nine agents changed their pricing, and we look back at the year and ahead to the dates worth knowing for 2027.
      </p>
      <div style={{ marginTop: '1.25rem', padding: '0.875rem 1rem', background: '#F8FAFC', borderRadius: 8, display: 'flex', flexWrap: 'wrap', gap: '0.375rem 1.125rem', fontSize: '0.8125rem', color: '#334155' }}>
        <span style={{ fontFamily: MONO, fontSize: '0.6875rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#475569' }}>In this issue</span>
        <span>Headline</span>
        <span>2026 look back</span>
        <span>2027 dates <span style={{ fontFamily: MONO, color: '#64748B' }}>6</span></span>
        <span>Prices <span style={{ fontFamily: MONO, color: '#64748B' }}>9</span></span>
        <span>Ownership <span style={{ fontFamily: MONO, color: '#64748B' }}>3</span></span>
        <span>Launches <span style={{ fontFamily: MONO, color: '#64748B' }}>10</span></span>
        <span>Spotlight</span>
        <span>New listings <span style={{ fontFamily: MONO, color: '#64748B' }}>16</span></span>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#64748B', margin: '0.875rem 0 0' }}>
        Covers changes we confirmed since our last issue on December 16. Prices verified December 30, 2026.
      </p>

      {/* NEW YEAR PANEL */}
      <div style={{ marginTop: '1.75rem', background: '#0F172A', borderRadius: 12, overflow: 'hidden' }}>
        <img src="/images/newsletter/new-year-2027.png" alt="" width={1200} height={220} style={{ display: 'block', width: '100%', height: 'auto' }} />
        <div style={{ padding: '0.375rem 1.5rem 1.25rem' }}>
          <div style={{ fontFamily: MONO, fontSize: '0.8125rem', letterSpacing: '0.15em', color: '#93C5FD', textAlign: 'center', marginBottom: 6 }}>2026 &rarr; 2027</div>
          <h2 style={{ fontSize: '2.125rem', lineHeight: 1.15, fontWeight: 700, color: '#FFFFFF', textAlign: 'center', margin: '0 0 1.125rem' }}>Happy New Year!</h2>
          <p style={{ ...body, color: '#E2E8F0', marginBottom: '0.75rem' }}>We added our first agents to the index in March. Today there are 822, plus 218 <a href="/ai-automation-agencies" style={{ ...link, color: '#93C5FD' }}>agencies</a> that build AI agents for clients. Keeping up with all of them has kept me busy.</p>
          <p style={{ ...body, color: '#E2E8F0', marginBottom: '0.75rem' }}>Thank you for reading along. I hope you get a proper break, and that 2027 is a good one for you.</p>
          <p style={{ ...body, fontWeight: 700, color: '#FFFFFF', marginBottom: '1rem' }}>Heather, The AI Agent Index</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: '1px solid #334155' }}>
          <div style={{ textAlign: 'center', padding: '0.875rem 0.375rem' }}>
            <div style={{ fontFamily: MONO, fontSize: '1.5rem', fontWeight: 700, color: '#FBBF24' }}>822</div>
            <div style={{ fontSize: '0.75rem', lineHeight: 1.4, color: '#CBD5E1', marginTop: 4 }}>agents on the index</div>
          </div>
          <div style={{ textAlign: 'center', padding: '0.875rem 0.375rem' }}>
            <div style={{ fontFamily: MONO, fontSize: '1.5rem', fontWeight: 700, color: '#FBBF24' }}>218</div>
            <div style={{ fontSize: '0.75rem', lineHeight: 1.4, color: '#CBD5E1', marginTop: 4 }}>agencies on the index</div>
          </div>
          <div style={{ textAlign: 'center', padding: '0.875rem 0.375rem' }}>
            <div style={{ fontFamily: MONO, fontSize: '1.5rem', fontWeight: 700, color: '#FBBF24' }}>1,151</div>
            <div style={{ fontSize: '0.75rem', lineHeight: 1.4, color: '#CBD5E1', marginTop: 4 }}>changes logged in 2026</div>
          </div>
          <div style={{ textAlign: 'center', padding: '0.875rem 0.375rem' }}>
            <div style={{ fontFamily: MONO, fontSize: '1.5rem', fontWeight: 700, color: '#FBBF24' }}>122</div>
            <div style={{ fontSize: '0.75rem', lineHeight: 1.4, color: '#CBD5E1', marginTop: 4 }}>of them about pricing</div>
          </div>
          </div>
        </div>
      </div>

      {/* THE HEADLINE */}
      <div style={sec}>The headline</div>
      <div style={item}>
        <div style={kick('#6D28D9')}>Acquisition</div>
        <h2 style={{ fontSize: '1.4375rem', lineHeight: 1.25, fontWeight: 700, color: '#0F172A', margin: '0 0 0.75rem' }}>Replit bought Cline, and Cline accounts close on January 15</h2>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/replit-agent" style={link}>Replit</a> announced on December 16 that it has acquired <a href="/agents/cline" style={link}>Cline</a>, the open-source coding agent. Replit calls it its largest acquisition so far. The whole Cline team is joining, and Cline stays open source under the Apache 2.0 license.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>If you use Cline with your own model provider, it keeps working. If you pay through a Cline account, you have until January 15 to connect another provider or ask for a refund.</p>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>When</th><th style={th}>What happens at Cline</th></tr></thead>
          <tbody>
            <tr><td style={{ ...now, whiteSpace: 'nowrap' }}>Dec 16</td><td style={td}>New accounts closed. Credits and ClinePass can no longer be bought.</td></tr>
            <tr><td style={{ ...now, whiteSpace: 'nowrap' }}>Jan 15</td><td style={td}>Credits, ClinePass, account sign-in and Cline Desktop connectors stop.</td></tr>
            <tr><td style={{ ...now, whiteSpace: 'nowrap' }}>By Feb 12</td><td style={td}>Account data is deleted. Task history on your own computer stays.</td></tr>
          </tbody>
        </table></div>
      </div>

      <div style={sec}>Looking back</div>
      <div style={item}>
        <h2 style={{ fontSize: '1.3125rem', lineHeight: 1.3, fontWeight: 700, color: '#0F172A', margin: '0 0 0.875rem' }}>2026 in AI agents: eight moments</h2>
        <div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Feb 14</div>
            <div style={body}>Peter Steinberger, who made the open-source agent OpenClaw, said he was joining OpenAI. OpenClaw was to move to a foundation.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Apr 28</div>
            <div style={body}>Adobe completed its purchase of <a href="/agents/semrush-ai" style={link}>Semrush</a>.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Jul 16</div>
            <div style={body}>Google renamed NotebookLM. It is now <a href="/agents/notebooklm" style={link}>Gemini Notebook</a>.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Aug 14</div>
            <div style={body}>SpaceX completed its purchase of the company behind Cursor. On November 30, Cursor became <a href="/agents/cursor" style={link}>Grok Build</a>.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Sep 8</div>
            <div style={body}>Meta introduced <a href="/agents/meta-muse" style={link}>Muse</a>, a personal agent with its own secure computer and browser.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Sep 10</div>
            <div style={body}>Salesforce completed its purchase of <a href="/agents/intercom-fin" style={link}>Fin</a>, the company formerly named Intercom.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>Sep 29</div>
            <div style={body}>OpenAI introduced dots, agents that work on their own. ChatGPT Plus plans have had them worldwide since December 14.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#6D28D9', width: 80, flex: 'none' }}>December</div>
            <div style={body}>Merriam-Webster picked its 2026 word of the year: agency.</div>
          </div>
        </div>
      </div>

      <div style={sec}>Looking ahead</div>
      <div style={item}>
        <h2 style={{ fontSize: '1.3125rem', lineHeight: 1.3, fontWeight: 700, color: '#0F172A', margin: '0 0 0.875rem' }}>Dates to know going into 2027</h2>
        <div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#B45309', width: 80, flex: 'none' }}>Dec 31</div>
            <div style={body}>Google winds down <a href="/agents/jules" style={link}>Jules</a>, its coding agent. It is read-only until then.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#B45309', width: 80, flex: 'none' }}>Jan 14</div>
            <div style={body}><a href="/agents/github-copilot" style={link}>GitHub Copilot</a> code review switches its built-in default effort from Balanced to Adaptive.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#B45309', width: 80, flex: 'none' }}>Jan 15</div>
            <div style={body}><a href="/agents/cline" style={link}>Cline</a> credits, ClinePass and Cline account sign-in end.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#B45309', width: 80, flex: 'none' }}>Feb 1</div>
            <div style={body}>Google starts requiring outside AI agents to reach Workspace data, such as Gmail and Drive, through its own MCP servers or command-line tool.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#B45309', width: 80, flex: 'none' }}>Feb 1</div>
            <div style={body}>New <a href="/agents/composio" style={link}>Composio</a> Platform pricing takes effect. Existing workspaces get 60 days of notice first.</div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', padding: '0.6875rem 0', borderTop: '1px solid #E2E8F0' }}>
            <div style={{ fontFamily: MONO, fontSize: '0.8125rem', lineHeight: 1.9, fontWeight: 700, color: '#B45309', width: 80, flex: 'none' }}>Mar 15</div>
            <div style={body}><a href="/agents/zapier" style={link}>Zapier</a> Chatbots shuts down, along with its links, website embeds and any Zaps that use it.</div>
          </div>
        </div>
      </div>

      {/* PRICE CHANGES */}
      <div style={sec}>Price changes</div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Teams</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/windsurf.png" alt="Devin logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/devin" style={nameLink}>Devin</a> Teams is now a flat $80 a month</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Teams</td><td style={was}>$80/mo minimum plus $40/mo per full developer seat</td><td style={now}>$80/mo for up to 100 members</td></tr>
          </tbody>
        </table></div>
        <p style={body}>There is no per-seat price anymore. The $80 goes into credits the whole team shares, and use beyond that draws on credits an admin tops up. We are dating this to when we found it, on December 23.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Plans</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/context-dev.png" alt="Context.dev logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/context-dev" style={nameLink}>Context.dev</a> added pay as you go and new plans</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Entry plan</td><td style={was}>$20/mo, 10,000 credits</td><td style={now}>$30/mo, 20,000 credits</td></tr>
            <tr><td style={td}>Growth</td><td style={was}>$300/mo</td><td style={now}>$350/mo</td></tr>
            <tr><td style={td}>Scale</td><td style={was}>$500/mo</td><td style={now}>$650/mo</td></tr>
          </tbody>
        </table></div>
        <p style={body}>You can also skip the subscription and pay $2 per 1,000 credits. Pro stays at $90. Existing subscribers keep their plan and rates.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Credits</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/firecrawl.png" alt="Firecrawl logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/firecrawl" style={nameLink}>Firecrawl</a> tripled the credits on its Hobby plan</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Hobby, $19/mo</td><td style={was}>5,000 credits a month</td><td style={now}>15,000 credits a month</td></tr>
          </tbody>
        </table></div>
        <p style={body}>The price is the same: $19 a month, or $16 a month billed yearly.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Add-on dropped</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/juicebox-peoplegpt.png" alt="Juicebox logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/juicebox-peoplegpt" style={nameLink}>Juicebox</a> put its recruiting Agents inside the plan price</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>To start with Agents</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Starter</td><td style={was}>$318/mo with the add-on</td><td style={now}>$119/mo</td></tr>
          </tbody>
        </table></div>
        <p style={body}>Since December 16, Starter includes 750 Agent credits a month, about 150 leads, and Growth 1,500 per seat. Business plans keep per-Agent pricing.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Usage</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/browser-use.png" alt="Browser Use logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/browser-use" style={nameLink}>Browser Use</a> now charges three times as much per browser hour</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Cloud browser</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Per hour</td><td style={was}>$0.02</td><td style={now}>$0.06</td></tr>
          </tbody>
        </table></div>
        <p style={body}>The new price is dated December 8, is billed by the minute, and includes stealth and CAPTCHA solving. Our earlier reading was from October.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Usage</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/cohere-coral.png" alt="Cohere logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/cohere-coral" style={nameLink}>Cohere</a> cut the price of its document reader by a third</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Parse</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Per 1,000 pages</td><td style={was}>$1.50</td><td style={now}>$1.00</td></tr>
          </tbody>
        </table></div>
        <p style={body}>Parse 5.1 came out on December 16 and covers 80 languages, up from 9.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Cap</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/coderabbit.png" alt="CodeRabbit logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/coderabbit" style={nameLink}>CodeRabbit</a> put a ceiling on what one review can cost</h3>
        </div>
        <p style={body}>As we wrote last issue, CodeRabbit now has pay-per-review plans. Since December 17 the base charge tops out at 5 Carrots ($5) a review on Essentials and 10 on Advanced and Enterprise. Add-ons cost extra.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Trial</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/voicefleet.png" alt="VoiceFleet logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/voicefleet" style={nameLink}>VoiceFleet</a>&rsquo;s live trial dropped from $19 to $9</h3>
        </div>
        <p style={body}>The trial runs 7 days on your own local number, and the fee comes off your first month.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Included</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/perplexity-ai.png" alt="Perplexity logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/perplexity-ai" style={nameLink}>Perplexity</a> Pro now includes its Computer agent</h3>
        </div>
        <p style={body}>Since November 25, Pro subscribers get a weekly amount of Computer use. Before that, Pro came with none.</p>
      </div>

      {/* OWNERSHIP */}
      <div style={sec}>Ownership</div>
      <div style={item}>
        <div style={kick('#6D28D9')}>Acquisition</div>
        <h3 style={{ ...h3, marginBottom: '0.75rem' }}>Three more deals before the holidays</h3>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Cognition, the company behind <a href="/agents/devin" style={link}>Devin</a>, said on December 16 that it is acquiring the security research firm Zellic and V12, its autonomous security system.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/coderabbit" style={link}>CodeRabbit</a> acquired Cardinal, an observability company founded by former Netflix engineers, and will build its technology into CodeRabbit.</p>
        <p style={body}><a href="/agents/factory-ai" style={link}>Factory</a> acquired AutoComputer. Its co-founder and CEO, Madhav Singhal, is joining Factory.</p>
      </div>

      {/* LAUNCHES */}
      <div style={sec}>Launches</div>
      <div style={item}>
        <div style={kick('#475569')}>Launch &middot; Models</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/claude.png" alt="Claude logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/claude" style={nameLink}>Claude</a> got two new models at the old prices</h3>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Anthropic released Claude Opus 5.6 and Claude Sonnet 5.6 on December 21. API prices match the versions they replace: $4 in and $20 out per million tokens for Opus, $2 and $10 for Sonnet. Paid plans get both, and Sonnet 5.6 is the new default on the Free plan.</p>
        <p style={body}>Eligible paid plans also have up to twice the usual usage until January 3.</p>
      </div>
      <div style={item}>
        <div style={kick('#475569')}>Also shipped</div>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/perplexity-ai" style={strongLink}>Perplexity</a> for Engineering arrived on December 17, a coding agent that can switch models in the middle of a task.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/lovable" style={strongLink}>Lovable</a> can now build native iPhone and Android apps. It is included in every plan and uses your regular credits.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/google-antigravity" style={strongLink}>Google Antigravity</a> came to Android and iOS on December 21 as a native app.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/devin" style={strongLink}>Devin</a> has an iPhone and iPad app, so you can start a session by typing or by voice.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/zapier" style={strongLink}>Zapier</a> opened Next Gen Zaps to all plans. You tell Claude, ChatGPT or Gemini what you need, it builds the workflow, and Zapier runs it.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/sierra" style={strongLink}>Sierra</a> launched Browser Tasks on December 15, so its agents can log in and do work in systems that were built only for people.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/intercom-fin" style={strongLink}>Fin</a> introduced Apex 3 on December 17, the first model it has trained from scratch for customer service.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/workable" style={strongLink}>Workable</a> added an Interview Notetaker that records and transcribes interviews. Candidates are told and can decline.</p>
        <p style={body}><a href="/agents/close-crm" style={strongLink}>Close</a> released a plugin for Microsoft 365 Copilot that can research leads, review your pipeline and draft follow-ups.</p>
      </div>

      {/* SPOTLIGHT */}
      <div style={sec}>Agent spotlight</div>
      <div style={item}>
        <div style={kick('#475569')}>Video agent</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/capsule.png" alt="Capsule logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/capsule" style={nameLink}>Capsule</a> can keep making your videos while you do something else</h3>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Capsule is a video agent for work: you tell it what you need, and it makes the video. On December 21 it opened Workflows to everyone. You set one up once, then run it by hand, on a schedule, or whenever a connected app has something new.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>It can also record a walkthrough of a website, up to 90 seconds in one take. And since December 28, a workflow can send its finished videos to Wistia. Your first video is free, with no credit card needed.</p>
        <a href="/agents/capsule" style={{ display: 'inline-block', margin: '0.25rem 0 0.75rem', background: '#2563EB', color: '#FFFFFF', fontWeight: 700, fontSize: '0.9375rem', padding: '0.6875rem 1.25rem', borderRadius: 8, textDecoration: 'none' }}>See Capsule&rsquo;s listing</a>
      </div>

      {/* NEW TO THE INDEX */}
      <div style={sec}>New to the index</div>
      <div style={item}>
        <p style={{ ...body, marginBottom: '0.75rem' }}>16 full audited listings have joined since our last issue. If you are starting January with a job you want off your plate, <a href="/find" style={link}>describe it here</a> and we will suggest agents that fit.</p>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/littlebird.png" alt="Littlebird logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/littlebird" style={{ ...strongLink, fontSize: '0.9375rem' }}>Littlebird</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Plus $17/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI assistant for Mac and Windows that learns your work from your screen, meetings and apps, and takes meeting notes.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/demi-ai.png" alt="Demi logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/demi-ai" style={{ ...strongLink, fontSize: '0.9375rem' }}>Demi</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Individual $25/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI assistant for Mac that drafts replies, updates the CRM and prepares meetings for your approval.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/appy-ai.png" alt="Appy.AI logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/appy-ai" style={{ ...strongLink, fontSize: '0.9375rem' }}>Appy.AI</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>$100 free credits, then from $24/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>A team of AI coworkers in Slack and Microsoft Teams, led by one called Violet who hands out the work.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/runable.png" alt="Runable logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/runable" style={{ ...strongLink, fontSize: '0.9375rem' }}>Runable</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>Pro $20/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>General AI agent that builds websites, apps, slides, reports, images and video from a prompt.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/polar-browser.png" alt="Polar logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/polar-browser" style={{ ...strongLink, fontSize: '0.9375rem' }}>Polar</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free credits, Pro $17/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI browser whose agent does research, sales and recruiting tasks in the accounts you are signed in to.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/circleback.png" alt="Circleback logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/circleback" style={{ ...strongLink, fontSize: '0.9375rem' }}>Circleback</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Pro $15/user/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Meeting notetaker that writes notes and action items, with or without a bot on the call.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/taskade.png" alt="Taskade logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/taskade" style={{ ...strongLink, fontSize: '0.9375rem' }}>Taskade</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Starter $6/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI workspace that builds a live app from one prompt, with agents and automations.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/chipp.png" alt="Chipp logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/chipp" style={{ ...strongLink, fontSize: '0.9375rem' }}>Chipp</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free credits, Studio $99/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Builds apps, websites and chat and voice agents from plain words.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/comp-ai.png" alt="Comp AI logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/comp-ai" style={{ ...strongLink, fontSize: '0.9375rem' }}>Comp AI</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>custom pricing</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Compliance platform that drafts policies and collects audit evidence for SOC 2, ISO 27001, HIPAA and GDPR.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/deem.png" alt="Deem logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/deem" style={{ ...strongLink, fontSize: '0.9375rem' }}>Deem</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>custom pricing</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI agents that watch a software company&rsquo;s existing customers for usage drops and renewals, then follow up.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/zernio.png" alt="Zernio logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/zernio" style={{ ...strongLink, fontSize: '0.9375rem' }}>Zernio</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>2 accounts free, then $6/account/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>One API and MCP server for publishing, messaging and running ads across social platforms.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/mail-the-block.png" alt="Mail the Block logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/mail-the-block" style={{ ...strongLink, fontSize: '0.9375rem' }}>Mail the Block</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>from $100/mo plus $1.49/postcard</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Mails postcards to the homes around a job a contractor just finished. Works from ChatGPT or Claude.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/testmu-embody.png" alt="TestMu Embody logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/testmu-embody" style={{ ...strongLink, fontSize: '0.9375rem' }}>TestMu Embody</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Starter $9/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Gives a coding agent a real phone or computer, so it can open the app it built and see if it works.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/north-code.png" alt="North Code logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/north-code" style={{ ...strongLink, fontSize: '0.9375rem' }}>North Code</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>custom pricing</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Cohere&rsquo;s coding platform for large companies, with coding agents, code review and control over models and spending.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/tinyfish.png" alt="TinyFish logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/tinyfish" style={{ ...strongLink, fontSize: '0.9375rem' }}>TinyFish</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free search, agent $0.016/step</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Web search, page reading and cloud browsers for AI agents.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/newscatcher-agent-api.png" alt="NewsCatcher Agent API logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/newscatcher-agent-api" style={{ ...strongLink, fontSize: '0.9375rem' }}>NewsCatcher Agent API</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>10,000 free credits every 30 days, then from $25</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Answers a plain question with a table of real-world events, each checked against its sources.</div>
          </div>
        </div>
      </div>

      {/* RATINGS */}
      <div style={sec}>Ratings</div>
      <div style={item}>
        <p style={body}>We changed how our ratings are worked out on December 30. We now score six things instead of five, adding security and data, and how much an agent does on its own counts for a little less. Many ratings moved because of that, not because the product changed. Our <a href="/methodology" style={link}>methodology</a> explains the new formula.</p>
      </div>

      {/* FOOTER (no mailing address on the site) */}
      <div style={{ marginTop: '2.5rem', padding: '1.25rem 1.5rem', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10 }}>
        <p style={{ fontSize: '0.8125rem', lineHeight: 1.6, color: '#475569', margin: 0 }}>Prices are in US dollars, read on each vendor&rsquo;s own site on December 30, 2026. Ratings are editorial, and no payment or advertising changes a rating or a ranking. Some listings carry affiliate links or sponsored placements, labeled on each listing page.</p>
      </div>
    </div>
  )
}

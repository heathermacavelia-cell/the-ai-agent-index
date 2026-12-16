// app/resources/newsletter/2026-12-16/page.tsx
// Newsletter Issue #11: static, dated, frozen archive copy.
// Prices are a point-in-time snapshot (verified December 16, 2026) and are
// intentionally NOT templated: an archived issue must not silently rewrite
// itself later. Do not convert these to {{slug.starting_price}}.
// No em dashes anywhere (house style). One general footer disclosure line.
// No mailing address on this page (Heather, 2026-10-20): the address is in the email footer only.
// Built from the same content source as the email (Claude outputs/newsletter-2026-12-16/content.py).

import type { Metadata } from 'next'

const ISSUE_URL = 'https://theaiagentindex.com/resources/newsletter/2026-12-16'
const TITLE = 'Price & Rating Tracker: Issue #11 (December 2026)'
const DESC =
  'Rovo went pay-as-you-go, CodeRabbit moved to per-review pricing, Microsoft sold Copilot without Microsoft 365, Capsule repriced, and Canva launched Cora.'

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

export default function NewsletterIssue11() {
  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '2.5rem 1.5rem 5rem' }}>
      <a href="/resources/newsletter" style={{ fontSize: '0.8125rem', color: '#64748B', textDecoration: 'none', marginBottom: '1.5rem', display: 'inline-block' }}>&larr; Newsletter</a>

      {/* Masthead */}
      <div style={{ height: 4, background: '#2563EB', borderRadius: 2, marginBottom: '1.5rem' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#0F172A' }}>The AI Agent Index</span>
        <span style={{ fontFamily: MONO, fontSize: '0.6875rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B' }}>Issue 11 &middot; Dec 16, 2026</span>
      </div>
      <h1 style={{ fontSize: '2rem', lineHeight: 1.15, fontWeight: 700, color: '#0F172A', margin: '1.5rem 0 0.875rem', letterSpacing: '-0.01em' }}>Price &amp; Rating Tracker</h1>
      <p style={{ ...body, fontSize: '1.0625rem', lineHeight: 1.6, color: '#1E293B' }}>
        Atlassian and CodeRabbit moved AI agent costs toward usage, Microsoft began selling Copilot without Microsoft 365, and Canva launched Cora, one agent for whole design projects.
      </p>
      <div style={{ marginTop: '1.25rem', padding: '0.875rem 1rem', background: '#F8FAFC', borderRadius: 8, display: 'flex', flexWrap: 'wrap', gap: '0.375rem 1.125rem', fontSize: '0.8125rem', color: '#334155' }}>
        <span style={{ fontFamily: MONO, fontSize: '0.6875rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: '#475569' }}>In this issue</span>
        <span>Headline</span>
        <span>Prices <span style={{ fontFamily: MONO, color: '#64748B' }}>3</span></span>
        <span>Ownership <span style={{ fontFamily: MONO, color: '#64748B' }}>1</span></span>
        <span>Launches <span style={{ fontFamily: MONO, color: '#64748B' }}>17</span></span>
        <span>Spotlight</span>
        <span>New listings <span style={{ fontFamily: MONO, color: '#64748B' }}>21</span></span>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#64748B', margin: '0.875rem 0 0' }}>
        Covers changes we confirmed since our last issue on December 2. Prices verified December 16, 2026.
      </p>

      {/* THE HEADLINE */}
      <div style={sec}>The headline</div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Usage</div>
        <h2 style={{ fontSize: '1.4375rem', lineHeight: 1.25, fontWeight: 700, color: '#0F172A', margin: '0 0 0.75rem' }}>Seats are giving way to usage, and Copilot no longer needs Microsoft 365</h2>
        <p style={{ ...body, marginBottom: '0.75rem' }}>On December 3 <a href="/agents/atlassian-rovo" style={link}>Atlassian Rovo</a> started pay-as-you-go billing: use past an organization&rsquo;s monthly Rovo credit allowance now costs $0.01 per credit, extra usage is on by default, and admins can set a spending limit or turn it off. On December 7 <a href="/agents/coderabbit" style={link}>CodeRabbit</a> launched its V2 review harness, paid per review in Carrots worth $1 each: 1 Carrot a review on Essentials, 3 on Advanced. Teams on seat-based plans can stay on the V1 reviewer. <a href="/agents/chatbase" style={link}>Chatbase</a> now lists unlimited members with no seat fees from its Basic plan up.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Starting December 1, <a href="/agents/microsoft-365-copilot" style={link}>Microsoft</a> sells Copilot without a Microsoft 365 subscription. Microsoft 365 Copilot Business, without the Microsoft 365 apps, lists at $21 per user per month paid yearly, and its pricing page shows it at $18 today. For a buyer, usage pricing lowers the cost of light users but makes the monthly bill harder to predict, so set a spending cap where the vendor offers one.</p>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Vendor</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Atlassian Rovo</td><td style={was}>Use past the allowance not billed</td><td style={now}>$0.01 per credit past the allowance, on by default</td></tr>
            <tr><td style={td}>CodeRabbit reviews</td><td style={was}>Per-seat subscription</td><td style={now}>Per review: 1 Carrot ($1) on Essentials, 3 on Advanced</td></tr>
            <tr><td style={td}>Chatbase</td><td style={was}>Seat limits on Basic and Business</td><td style={now}>Unlimited members, no seat fees</td></tr>
            <tr><td style={td}>Microsoft 365 Copilot</td><td style={was}>Needed a Microsoft 365 subscription</td><td style={now}>Copilot Business on its own, $21/user/mo yearly</td></tr>
          </tbody>
        </table></div>
      </div>

      {/* PRICE CHANGES */}
      <div style={sec}>Price changes</div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Usage</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/marblism.png" alt="Marblism logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/marblism" style={nameLink}>Marblism</a>&rsquo;s AI employees now use fewer hours per task</h3>
        </div>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Task</th><th style={th}>Was</th><th style={th}>Now</th></tr></thead>
          <tbody>
            <tr><td style={td}>Blog post</td><td style={was}>1 hour</td><td style={now}>40 minutes</td></tr>
          </tbody>
        </table></div>
        <p style={body}>Marblism updated its plans page on November 30. A social post now uses 20 minutes, and a lead search or an enriched lead 3 minutes each. Plan prices are unchanged, from $24 a month billed yearly for 50 hours.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Add-on</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/tidio.png" alt="Tidio logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/tidio" style={nameLink}>Tidio</a> added Inbox AI, from $8 a month</h3>
        </div>
        <p style={body}>Inbox AI is an add-on that gives the team conversation summaries, message translation and suggested replies to review inside the inbox.</p>
      </div>
      <div style={item}>
        <div style={kick('#B45309')}>Pricing &middot; Access</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/gemini-spark.png" alt="Tasks in Gemini logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/gemini-spark" style={nameLink}>Tasks in Gemini</a> spread beyond six countries</h3>
        </div>
        <p style={body}>In our last issue, tasks in Gemini were free in six countries. Google&rsquo;s help page now lists them everywhere the Gemini app is supported except the European Economic Area, Nigeria, Switzerland and the UK, and names no paid plan. You need to be 18 or older and use a personal Google Account.</p>
      </div>

      {/* OWNERSHIP */}
      <div style={sec}>Ownership</div>
      <div style={item}>
        <div style={kick('#6D28D9')}>Acquisition</div>
        <h3 style={{ ...h3, marginBottom: '0.75rem' }}>OpenAI will acquire Pierre, maker of tools inside the Codex app</h3>
        <p style={body}>OpenAI announced on November 4 that it will acquire Pierre Computer Company, the company behind Code Storage. Pierre&rsquo;s open-source Trees and Diffs libraries already power file browsing and change review in the <a href="/agents/openai-codex" style={link}>Codex</a> app.</p>
      </div>

      {/* LAUNCHES */}
      <div style={sec}>Launches</div>
      <div style={item}>
        <div style={kick('#475569')}>Launch &middot; Agent</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/canva-ai.png" alt="Canva logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/canva-ai" style={nameLink}>Canva</a> launched Cora, one agent that builds whole projects in the editor</h3>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Canva introduced Cora on December 8 as the next generation of AI on Canva. It takes on projects from precise edits to whole campaigns, began rolling out the same day, and comes in three tiers, Standard, Premium and Ultra, to trade cost against capability.</p>
        <p style={body}>On November 23 Canva also made Canva MCP generally available with no waitlist, and added video made from a brief inside ChatGPT and Claude in select markets.</p>
      </div>
      <div style={item}>
        <div style={kick('#475569')}>Also shipped</div>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/claude" style={strongLink}>Claude</a> Duet left research preview on December 10, with no waitlist, for Pro, Max, Ultra and Team plans outside the EEA, UK and Switzerland.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/meta-muse" style={strongLink}>Muse</a> reached adults in the EU on December 7, and Meta now sells Muse Charm, a $299 pocket device for it.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/eleven-agents" style={strongLink}>ElevenAgents</a> added 39 tools to its hosted MCP server on November 17, so agents can be built, tested and published from any MCP client.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/hermes-agent" style={strongLink}>Hermes Agent</a> now works in Microsoft Teams, with agent work in Azure Container Apps sandboxes and an option to run in your own Azure tenant.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/junie" style={strongLink}>Junie</a> Lite, JetBrains&rsquo; free model tier for its coding agent, now runs on OpenAI GPT-6 Luna.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/respond-io" style={strongLink}>respond.io</a> added an Outbound AI skill on November 30: its AI Agent messages or calls new leads as soon as they are assigned.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/reply-io" style={strongLink}>Reply.io</a> launched Jason Harness, a free, open-source product that turns Claude Code, Codex or another AI agent into a go-to-market team.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/fireflies-ai" style={strongLink}>Fireflies</a> launched a free scheduler on December 9, with unlimited bookings, two event types and two connected calendars on the free plan.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/gorgias" style={strongLink}>Gorgias</a> added 140 prebuilt actions to its AI Agent on December 8, including actions in 15 apps it did not cover before.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/github-copilot" style={strongLink}>GitHub Copilot</a> added 17 connectors in public preview on December 3, including Azure DevOps, Trello, Cypress, Fireflies and Granola.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/chatbase" style={strongLink}>Chatbase</a> agents can connect to MCP servers and use their tools as Custom Actions, since December 2.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/amp" style={strongLink}>Amp</a> introduced boxes on November 10: always-on computers for apps built with Amp, each running an agent, from $18 per 30 days.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/openai-codex" style={strongLink}>OpenAI Codex</a> dropped GPT-5.6 Sol and Terra from its picker on December 2. From December 23, old threads move to GPT-6.2 Sol and GPT-6.1 Terra.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/viktor" style={strongLink}>Viktor</a> launched on Telegram for everyone in the US on December 1, as your own bot or in a team group chat.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}><a href="/agents/close-crm" style={strongLink}>Close</a> added Always allow to Chloe Chat on December 7, so Chloe can use an approved tool without asking each time.</p>
        <p style={body}><a href="/agents/instantly-ai" style={strongLink}>Instantly</a> retired its native Salesforce integration on December 10 and points users to OutboundSync or Zapier.</p>
      </div>

      {/* SPOTLIGHT */}
      <div style={sec}>Spotlight</div>
      <div style={item}>
        <div style={kick('#475569')}>Spotlight</div>
        <div style={{ ...row, marginBottom: '0.75rem' }}>
          <img src="/logos/capsule.png" alt="Capsule logo" width={24} height={24} style={logo} />
          <h3 style={h3}><a href="/agents/capsule" style={nameLink}>Capsule</a> makes the video for you, and teammates can now work on it together</h3>
        </div>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Capsule is a video agent for work: you tell it what you need, and it makes the video. On December 7 it added shared chats, so teammates can work on one video together in the same chat, plus teams with their own credits and spending caps, and sharing a brand context or skill with just one person.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Its plans changed since it joined the index in our last issue. The Free plan covers your first video.</p>
        <div style={{ overflowX: 'auto' }}><table style={tbl}>
          <thead><tr><th style={th}>Plan</th><th style={th}>Was</th><th style={th}>Now</th><th style={th}>Includes</th></tr></thead>
          <tbody>
            <tr><td style={td}>Starter</td><td style={was}>$49/mo</td><td style={now}>$99/mo yearly ($1,188 a year)</td><td style={td}>300 credits a month, about 3 videos, 1 user</td></tr>
            <tr><td style={td}>Pro</td><td style={was}>$199/mo</td><td style={now}>$299/mo yearly ($3,588 a year)</td><td style={td}>1,000 credits a month, about 10 videos, API and MCP access</td></tr>
          </tbody>
        </table></div>
        <a href="/agents/capsule" style={{ display: 'inline-block', background: '#2563EB', color: '#FFFFFF', fontWeight: 700, fontSize: '0.9375rem', padding: '0.6875rem 1.25rem', borderRadius: 8, textDecoration: 'none' }}>See Capsule&rsquo;s listing</a>
      </div>

      {/* NEW TO THE INDEX */}
      <div style={sec}>New to the index</div>
      <div style={item}>
        <p style={{ ...body, marginBottom: '0.75rem' }}>Two changes on the site since our last issue: <a href="/find" style={link}>Find an Agent</a> now matches a plain description of what you need to agents on the index, using only our listing data, and the index grew from eight to twelve categories, adding AI Assistant, Meeting &amp; Calendar, Voice and Video agents. Eight of the audited listings below are video agents.</p>
        <p style={{ ...body, marginBottom: '0.75rem' }}>88 products joined the index. 21 have full audited listings.</p>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/ai-studios.png" alt="AI Studios logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/ai-studios" style={{ ...strongLink, fontSize: '0.9375rem' }}>AI Studios</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Personal $24/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>DeepBrain AI&rsquo;s avatar video studio, with a Video Agent that turns a topic, script or URL into a finished video.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/heygen.png" alt="HeyGen logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/heygen" style={{ ...strongLink, fontSize: '0.9375rem' }}>HeyGen</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Creator $24/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI avatar video platform whose Video Agent makes a finished video from a prompt, plus video translation.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/descript.png" alt="Descript logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/descript" style={{ ...strongLink, fontSize: '0.9375rem' }}>Descript</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Hobbyist $16/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Video and podcast editor that edits by transcript, with Underlord, an AI co-editor, and a remote MCP server.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/colossyan.png" alt="Colossyan logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/colossyan" style={{ ...strongLink, fontSize: '0.9375rem' }}>Colossyan</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Professional $59/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Training video platform where Cora, its AI agent, drafts avatar-led videos from documents and slides.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/creatify.png" alt="Creatify logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/creatify" style={{ ...strongLink, fontSize: '0.9375rem' }}>Creatify</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Standard $10/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI ad agent that makes video and image ads with AI actors and launches campaigns on Meta, Google and TikTok.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/synthesia.png" alt="Synthesia logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/synthesia" style={{ ...strongLink, fontSize: '0.9375rem' }}>Synthesia</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Starter $14/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Training and enablement video platform with Syren, an AI video agent that builds a video from a prompt or deck.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/guidde.png" alt="Guidde logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/guidde" style={{ ...strongLink, fontSize: '0.9375rem' }}>Guidde</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Pro $19/creator/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Capture a workflow once and Guidde writes the steps and voiceover for a how-to video.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/d-id.png" alt="D-ID logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/d-id" style={{ ...strongLink, fontSize: '0.9375rem' }}>D-ID</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>Lite $4.70/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Avatar video from scripts and slides, plus Visual Agents that hold live conversations from your knowledge.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/second-nature.png" alt="Second Nature logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/second-nature" style={{ ...strongLink, fontSize: '0.9375rem' }}>Second Nature</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>custom pricing</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI role-play training: chat, voice and video personas play your customers and score each practice session.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/nuplay.png" alt="NuPlay logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/nuplay" style={{ ...strongLink, fontSize: '0.9375rem' }}>NuPlay</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>custom pricing</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Self-improving AI agents for enterprise customer and employee work over voice, chat, email and messaging.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/qodex.png" alt="Qodex logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/qodex" style={{ ...strongLink, fontSize: '0.9375rem' }}>Qodex</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, PR review from $0.50/credit</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI code review and continuous testing for pull requests on GitHub or GitLab.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/heyy.png" alt="Heyy logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/heyy" style={{ ...strongLink, fontSize: '0.9375rem' }}>Heyy</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>from $49/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI employees that answer sales and support chats on WhatsApp, Instagram, Messenger, SMS and web chat.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/jace.png" alt="Jace logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/jace" style={{ ...strongLink, fontSize: '0.9375rem' }}>Jace</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>Plus $25/mo, 7-day trial</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI email assistant for Gmail and Outlook that sorts new mail and drafts replies in your voice for review.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/julius.png" alt="Julius logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/julius" style={{ ...strongLink, fontSize: '0.9375rem' }}>Julius</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Plus $20/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI workspace that analyzes spreadsheets and databases, then builds charts, reports and slides from the results.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/weav.png" alt="Weav logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/weav" style={{ ...strongLink, fontSize: '0.9375rem' }}>Weav</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, from $39/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI customer support platform with AI agents, a shared inbox for chat, email and WhatsApp, and a help center.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/context-dev.png" alt="Context.dev logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/context-dev" style={{ ...strongLink, fontSize: '0.9375rem' }}>Context.dev</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, from $20/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Web data API for AI agents: scrape, crawl, search and monitor pages, with an MCP server.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/fyxer.png" alt="Fyxer logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/fyxer" style={{ ...strongLink, fontSize: '0.9375rem' }}>Fyxer</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, Pro $49/user/mo</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI assistant for Gmail and Outlook that sorts the inbox, drafts replies and takes meeting notes.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/krisp.png" alt="Krisp logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/krisp" style={{ ...strongLink, fontSize: '0.9375rem' }}>Krisp</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>Core $16/user/mo, 7-day trial</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Meeting assistant with bot-free notes, transcription and noise cancellation, plus an MCP server.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/watermelon.png" alt="Watermelon logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/watermelon" style={{ ...strongLink, fontSize: '0.9375rem' }}>Watermelon</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, from &euro;299/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>EU-hosted AI customer service agent with a shared inbox for chat, email, WhatsApp, Instagram and phone.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/firecrawl.png" alt="Firecrawl logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/firecrawl" style={{ ...strongLink, fontSize: '0.9375rem' }}>Firecrawl</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>free, from $16/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>Web data API for AI agents: scrape pages to Markdown or JSON, crawl sites, search and drive a browser.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem 0', borderTop: '1px solid #F1F5F9' }}>
          <img src="/logos/maple.png" alt="Maple logo" width={32} height={32} style={logoLg} />
          <div>
            <a href="/agents/maple" style={{ ...strongLink, fontSize: '0.9375rem' }}>Maple</a>
            <div style={{ fontFamily: MONO, fontSize: '0.75rem', color: '#475569', marginTop: 2 }}>from $85/mo yearly</div>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.55, color: '#475569', marginTop: 2 }}>AI voice agent for restaurants that answers calls, sends phone orders to the POS and books reservations.</div>
          </div>
        </div>
      </div>

      {/* RATINGS */}
      <div style={sec}>Ratings</div>
      <div style={item}>
        <p style={body}>No rating changes to report this issue. Our <a href="/methodology" style={link}>methodology</a> explains how ratings are set.</p>
      </div>

      {/* FOOTER (no mailing address on the site) */}
      <div style={{ marginTop: '2.5rem', padding: '1.25rem 1.5rem', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 10 }}>
        <p style={{ fontSize: '0.8125rem', lineHeight: 1.6, color: '#475569', margin: 0 }}>Prices are in US dollars unless marked (&euro; for euros), read on each vendor&rsquo;s own site on December 16, 2026. Ratings are editorial, and no payment or advertising changes a rating or a ranking. Some listings carry affiliate links or sponsored placements, labeled on each listing page.</p>
      </div>
    </div>
  )
}

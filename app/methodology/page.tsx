export const dynamic = 'force-dynamic'

import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'How We Research & Rank AI Agents',
  description: "How The AI Agent Index researches each listing at the vendor's own pages, scores it with one published formula, re-checks it and keeps paid placements apart.",
  alternates: { canonical: 'https://theaiagentindex.com/methodology' },
  openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: 'How We Research & Rank AI Agents',
    description: "How The AI Agent Index researches each listing at the vendor's own pages, scores it with one published formula, re-checks it and keeps paid placements apart.",
    url: 'https://theaiagentindex.com/methodology',
    type: 'website',
    siteName: 'The AI Agent Index',
  },
  twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    card: 'summary',
    title: 'How We Research & Rank AI Agents',
    description: 'How The AI Agent Index researches, scores, and maintains AI agent listings.',
  },
}

const sections = [
  { id: 's1', title: 'What this index is' },
  { id: 's2', title: 'What we list' },
  { id: 'research', title: 'How we research a listing' },
  { id: 's3', title: 'How agents get listed' },
  { id: 's4', title: 'How we score agents' },
  { id: 'tests', title: 'Hands-on tests' },
  { id: 's5', title: 'Reader reviews and the rating' },
  { id: 's6', title: 'How we prevent fake or hallucinated listings' },
  { id: 's7', title: 'What "Verified" means' },
  { id: 's8', title: 'Affiliate disclosure' },
  { id: 's9', title: 'How paid placements work' },
  { id: 's10', title: 'How we keep listings current' },
  { id: 'agencies', title: 'How agency listings work' },
  { id: 's11', title: 'Disputes and corrections' },
]

export default function MethodologyPage() {
  return (
    <main style={{ maxWidth: '760px', margin: '0 auto', padding: '4rem 1.5rem 6rem' }}>
      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.75rem' }}>
        Editorial Methodology
      </p>
      <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', letterSpacing: '-0.02em', marginBottom: '0.75rem', lineHeight: 1.2 }}>
        How we research, score, and maintain listings
      </h1>
      <p style={{ fontSize: '1rem', color: '#6B7280', lineHeight: 1.7, marginBottom: '0.5rem' }}>
        How we research each listing at the vendor&apos;s own pages, what the rating measures, how often we re-check, and how paid placements are kept apart from all three. Everything here describes what we do now.
      </p>
      <p style={{ fontSize: '0.875rem', color: '#9CA3AF', marginBottom: '3rem' }}>
        Last updated: December 2026
      </p>

      {/* Table of contents */}
      <nav style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '3rem' }}>
        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>On this page</p>
        <ol style={{ margin: 0, padding: '0 0 0 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
          {sections.map((s, i) => (
            <li key={i} style={{ fontSize: '0.875rem' }}>
              <a href={'#' + s.id} style={{ color: '#2563EB', textDecoration: 'none' }}>
                {String(i + 1).padStart(2, '0')} {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>

        {/* 01 */}
        <section id="s1">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>01</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>What this index is</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>The AI Agent Index is an independent research index of business AI agents. Each audited listing records the same facts for every agent: what it costs on each billing term, what the entry plan leaves out, contract terms, whether customer data trains the vendor&apos;s models, security certifications, MCP support, integrations, how it is deployed and how much it does on its own.</p>
            <p>Each of those facts is read on the vendor&apos;s own pages and dated. A rating comes from one published formula and cannot be bought. Sponsored placements and affiliate links exist, are always labeled, and never change a rating, a published fact or the order of organic results. This page explains how each of those works.</p>
          </div>
        </section>

        {/* 02 */}
        <section id="s2">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>02</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>What we list</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>We list AI agents that do work for a business: software where an AI model takes multi-step actions, using tools or other systems, toward a goal the business sets, rather than only answering prompts. That covers standalone agents, agent features inside business software when they act on their own, platforms for building agents, coding agents, and a small number of services that agents themselves rely on, such as search and memory APIs.</p>
            <p>We do not list consumer-only apps, single-turn chatbots, or rule-based automation with no AI reasoning. Where a product has both an assistant and an agent mode, the listing describes which parts act on their own. If a product sits in a gray area, we leave it out and revisit it as it matures.</p>
          </div>
        </section>

        {/* research */}
        <section id="research">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>03</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How we research a listing</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>Every audited listing is built from the vendor&apos;s own published material, read in a browser on the day of the audit. We read, in this order:</p>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <li>Pricing pages, with every billing toggle and plan tab switched, so a listing can show both the monthly and the annual price and what the entry plan does not include</li>
              <li>Product pages, documentation, the help centre and developer docs</li>
              <li>The changelog, release notes, blog, newsroom and investor releases, where launches, price changes, acquisitions and certifications are often announced first</li>
              <li>Security and trust pages, including trust, security and compliance subdomains, and the legal documents: terms, privacy policy and data processing addendum</li>
            </ul>
            <p>Review sites (G2, Capterra, Trustpilot, Product Hunt, the Apple App Store and the Chrome Web Store) are read for their review counts and ratings, which feed the Independent Evidence score. They are never the source of a product fact: a feature, price or language that appears only on a third-party profile is not published.</p>
            <p>Each audit keeps a source record that ties every published fact to the page it was read on and the date it was read. Three rules govern what gets published:</p>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <li>Nothing is inferred. If a vendor does not publish a detail, we leave the field empty or say it is not published, rather than estimating it.</li>
              <li>Where a vendor&apos;s own pages contradict each other, we leave the claim out or state both, and record the contradiction.</li>
              <li>Figures that belong to another listing, such as a competitor&apos;s price or rating, are linked to that listing&apos;s live data, so they update when that listing does.</li>
            </ul>
            <p>Every audit follows a written rulebook of checks, most of them added after we found and fixed an error. AI research tools help us cover more ground, and every published fact is confirmed on the vendor&apos;s page before it goes live.</p>
          </div>
        </section>

        {/* 03 */}
        <section id="s3">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>04</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How agents get listed</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>There are two routes onto the index:</p>
            <p><strong>Editorial listings</strong> are researched independently from the vendor&apos;s own published material, as described above, with review sites and GitHub used for evidence of adoption. These listings include editorial scores, pros, limitations, and best-for assessments.</p>
            <p><strong>Vendor-submitted listings</strong> are submitted by the vendor via our <Link href="/submit" style={{ color: '#2563EB', textDecoration: 'none' }}>/submit</Link> page and reviewed before activation. We verify the product is real, active, and meets the autonomous agent qualification above. Vendor-submitted listings carry no editorial scores, pros, limitations, or ratings until independently reviewed.</p>
            <p>No listing is activated without human review.</p>
          </div>
        </section>

        {/* 04 */}
        <section id="s4">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>05</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How we score agents</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <p>Editorial scores are calculated using a fixed weighted formula across six criteria. Scores are not paid assessments and cannot be purchased. The same formula applies to every listing.</p>

            {/* Formula box */}
            <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '0.75rem', padding: '1.5rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#1D4ED8', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '1rem' }}>Scoring formula</p>
              <code style={{ fontSize: '0.9375rem', color: '#1E40AF', fontFamily: 'monospace', display: 'block', marginBottom: '1rem', lineHeight: 1.6 }}>
                Score = (AutCap x 0.25) + (IntDepth x 0.25) + (IndEvid x 0.30) + (SecData x 0.10) + (PriceTrans x 0.05) + (SetupAcc x 0.05)
              </code>
              <p style={{ fontSize: '0.8125rem', color: '#3B82F6', margin: 0 }}>Each criterion is scored 1 to 5. Maximum score: 5.0.</p>
            </div>

            {/* Criteria table */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Autonomous capability</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', backgroundColor: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>25%</span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0.25rem 0 0' }}>How much of its main job does it finish without a person? We name the main job first, then score the documented modes any customer can use. Beta, waitlisted and planned features do not count.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', 'Finishes its whole main job without approval, in a mode any customer can turn on. Stopping for a spending cap, a missing login or a real exception still counts'],
                    ['4', 'Does most of the job, and a person handles one regular step, such as a final review'],
                    ['3', 'A person approves each action'],
                    ['2', 'Drafts or suggests, and a person does the work'],
                    ['1', 'Helps while a person works'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '0 1.25rem 1.25rem' }}>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: 0 }}>For tools that other agents call, the main job is what the tool was called to do. Handling a job with several steps by itself, such as signing in, retrying or researching, scores 5. One request in and one result out scores 4.</p>
                  <details style={{ marginTop: '0.875rem' }}>
                    <summary style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#111827', cursor: 'pointer' }}>What the main job means in each category</summary>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', marginTop: '0.625rem' }}>
                      {[
                      ['Customer support', 'The job is to resolve the issue. Handing a hard case to a person still scores 5. Needing approval for one kind of reply or refund every time scores 4.'],
                      ['Sales', 'The job is the agent\u2019s part of the sale, up to a booked meeting, a qualified lead or a finished forecast. Meetings, prices and contracts stay with a person and are not counted against it. An outreach tool that sends by itself but leaves every reply to a person scores 4.'],
                      ['Marketing', 'The job runs from idea to live. Setting goals, brand rules and budgets is not counted against a product. Leaving the final approval to a person every time scores 4.'],
                      ['Coding', 'The job is a finished, tested change or a working app. Reviewing and merging it stays with the team and is not counted. Approving each edit or command is counted, unless any customer can switch that off.'],
                      ['HR', 'The job is all the work up to a decision about a person. Who is hired or what they are paid stays with a person and is not counted. Regular approval of the work itself, such as sending messages or running payroll, is counted. A suite is scored on its whole process.'],
                      ['Research', 'The job runs from the question to a finished, sourced result. Setting the question, checking the plan once and reading the result are not counted. A tool that finds sources but leaves the reading to a person scores lower.'],
                      ['Workflow', 'The job is a workflow that runs from trigger to result. Setting it up, and approval steps a customer chooses to add, are not counted. A tool that only repeats steps a person laid out scores 4, even when it runs unattended.'],
                      ['Customer success', 'The job is to watch customer accounts and act on them. A person taking the step with the customer scores 4. Playbooks that hand the work to a person score 3.'],
                      ['Assistant', 'The job is to finish the task it was given. A setting that lets it send, book or change things without asking scores 5. Always asking first scores 4.'],
                      ['Meeting', 'The job is to capture and write up the meeting, or to plan the calendar. A person starting each recording scores 4. A person confirming each plan scores 3.'],
                      ['Video', 'The job is a finished video. Building the whole video and leaving the review or export to a person scores 4. A person directing or editing it step by step scores 3.'],
                      ['Voice', 'The job is to handle the call. Passing a call to a person when needed still scores 5.'],
                      ].map(([cat, text]) => (
                        <p key={cat} style={{ fontSize: '0.8125rem', color: '#374151', lineHeight: 1.6, margin: 0 }}><strong>{cat}:</strong> {text}</p>
                      ))}
                    </div>
                  </details>
                </div>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Integration depth</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', backgroundColor: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>25%</span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0.25rem 0 0' }}>Native connections to tools businesses already use. Depth over breadth. Exposing an MCP (Model Context Protocol) server, which lets external AI agents connect into the product, is weighted as a strong integration signal. Acting only as an MCP client, which means the product connects out to other tools, is common and does not raise the score on its own.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', 'Deep native integrations with 5+ major platforms plus an MCP server or equivalent protocol, API-first, bidirectional sync'],
                    ['4', 'Strong native integrations, 3 to 5 major platforms, reliable sync'],
                    ['3', 'Adequate integrations, mix of native and Zapier/Make connections'],
                    ['2', 'Limited native integrations, primarily webhook or API-only'],
                    ['1', 'Minimal integrations, mostly manual data handling'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Pricing transparency</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', backgroundColor: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>5%</span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0.25rem 0 0' }}>Can evaluators see real costs before talking to sales? Opaque pricing lowers this score, but it never disqualifies a product from being listed.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', 'Every tier is publicly priced and self-serve purchasable, with no sales conversation required for any plan'],
                    ['4', 'The main self-serve tiers are publicly priced and only an enterprise or custom tier requires contacting sales'],
                    ['3', 'Partial pricing, some tiers visible but significant tiers or details hidden'],
                    ['2', 'No public pricing, a quote or sales conversation is required'],
                    ['1', 'Fully opaque, no pricing information available anywhere'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '0 1.25rem 1.25rem' }}>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: 0 }}>A single sales-gated tier caps this score at 4, even when every other tier is public. Only a product with zero sales-gated plans scores a 5.</p>
                </div>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Security and data</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', backgroundColor: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>10%</span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0.25rem 0 0' }}>Has an outside auditor checked the product, and is customer data used to train AI models? Audits that count: SOC 2 Type II, ISO 27001, ISO 27701, ISO 42001, FedRAMP, BSI C5, AIUC-1 and IRAP. The audit has to cover the listed product. GDPR, CCPA and HIPAA are laws rather than audits, so we list them but they do not raise this score.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', 'Two or more audits, and customer data is not used for training unless the customer turns it on'],
                    ['4', 'One audit and data not used for training, or two or more audits with an opt-out'],
                    ['3', 'One audit with an opt-out, two or more audits where training is permitted or not disclosed, or SOC 2 Type I and data not used for training'],
                    ['2', 'One audit where training is permitted or not disclosed, or no audit but data is not used for training or can be opted out'],
                    ['1', 'No audit, and training is permitted or not disclosed'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '0 1.25rem 0.75rem' }}>
                  <p style={{ fontSize: '0.8125rem', color: '#111827', fontWeight: 600, margin: 0 }}>Software you run on your own machine</p>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: '0.25rem 0 0' }}>When the maker never holds your data, a company audit is the wrong question, so these products use their own scale. A product whose main version is a hosted service uses the scale above, even if it can also be self-hosted.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', 'Open code, nothing sent to the maker by default, and a published way to report and fix security problems or an outside security review'],
                    ['4', 'Open code, and nothing sent to the maker by default'],
                    ['3', 'Usage data is sent by default but can be switched off, or the code is closed and the vendor documents that data stays on your machine'],
                    ['2', 'The vendor does not make clear what is sent'],
                    ['1', 'Your content is sent to the maker or used for training with no choice'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '0 1.25rem 1.25rem' }}>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: 0 }}>A confirmed breach that exposed customer data or keys takes 1 point off this score for 6 months from the day it was disclosed. A breach that was hidden, denied or left unfixed takes 2 points off for 12 months. The score never goes below 1, and a flaw found with no sign that anyone used it does not lower it.</p>
                </div>
              </div>

              {/* Independent evidence with institutional signals */}
              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Independent evidence</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', backgroundColor: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>30%</span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0.25rem 0 0' }}>Third-party validation beyond vendor claims. G2, app and extension store ratings, analyst coverage, GitHub activity, Product Hunt signal, funding, documented deployments, and community reviews on The AI Agent Index. For specialized professional tools, institutional adoption signals also apply.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', '200+ reviews at 4.0+ or 100+ reviews at 4.8+ on G2, Capterra, Gartner Peer Insights, the Apple App Store, or the Chrome Web Store, OR GitHub 100k+ stars, OR PH Product of the Year with 50+ reviews at 4.5+, OR Gartner Magic Quadrant Leader, OR 20+ individually named institutional customers confirmed in official press materials'],
                    ['4', '50 to 199 reviews at 4.0+ on the same review sites and stores, Gartner MQ Leader or Challenger, GitHub 50k+ stars, 25+ reviews AND 200+ Product Hunt upvotes, $500M+ institutional funding, 10+ individually named institutional customers confirmed in official press, OR 5+ community reviews on The AI Agent Index'],
                    ['3', 'G2 profile with under 25 reviews at 4.0+, Product Hunt 50 to 200 upvotes, GitHub 10k to 50k stars, $100M to $499M in confirmed funding, 3 to 9 individually named Fortune 500, government agency, or Tier-1 academic institution customers confirmed in official press, OR 1 to 4 community reviews on The AI Agent Index'],
                    ['2', 'Under 10 reviews across all platforms, Product Hunt under 50 upvotes, GitHub 500 to 10k stars, OR 1 to 2 individually named institutional customers confirmed in official press materials'],
                    ['1', 'No independent evidence found across G2, Capterra, Gartner Peer Insights, the Apple App Store, the Chrome Web Store, Product Hunt, GitHub, Trustpilot, and The AI Agent Index, and no named institutional customers'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
                <div style={{ padding: '0 1.25rem 0.75rem' }}>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: 0 }}>A large review base rated below 4.0 is real evidence but not positive validation. It clears the bottom tiers and caps this score at 3, because the 4 and 5 tiers require reviews at 4.0 or above. Where that applies, we surface the low rating in the listing rather than hiding it behind vendor-reported statistics.</p>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: '0.625rem 0 0' }}>Review counts from different sites can be added together. Apple App Store and Chrome Web Store ratings count only when the app or extension is the listed product itself and its seller is the vendor. Most store ratings are one-tap stars rather than written reviews. Google Play ratings are not counted.</p>
                </div>
                {/* Institutional signals callout */}
                <div style={{ padding: '0 1.25rem 1.25rem' }}>
                  <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '0.5rem', padding: '0.875rem 1rem' }}>
                    <p style={{ fontSize: '0.8125rem', color: '#92400E', fontWeight: 600, marginBottom: '0.375rem' }}>Note: institutional signals for specialized professional tools</p>
                    <p style={{ fontSize: '0.8125rem', color: '#78350F', lineHeight: 1.6, margin: 0 }}>For life sciences AI, legal AI, academic research platforms, and government-facing products, public review platforms structurally under-represent real adoption. Enterprise pharma teams, research institutions, government agencies, and major law firms operate under procurement constraints and NDAs that prevent public vendor reviews. For these tools, named customers confirmed in official vendor press releases or case studies count as qualifying evidence, but only after all standard signals (G2, Capterra, Gartner, the Apple App Store, the Chrome Web Store, Product Hunt, GitHub, Trustpilot) have been checked. Qualifying institutional categories: Fortune 500 companies, government agencies (FDA, NIH, EMA, NHS, etc.), Tier-1 research universities (top 50 globally by research output), AmLaw 100 law firms, and top 20 global financial institutions. Vendor claims of customer counts without individual names do not qualify on their own.</p>
                  </div>
                </div>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
                <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Setup accessibility</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#2563EB', backgroundColor: '#EFF6FF', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>5%</span>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: '0.25rem 0 0' }}>Time and technical skill required to reach first value.</p>
                </div>
                <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {[
                    ['5', 'Self-serve free trial, no-code setup, under 1 hour to first result'],
                    ['4', 'Self-serve signup, moderate configuration, under 1 day typical'],
                    ['3', 'Some technical skill required, 1 to 5 days typical setup time'],
                    ['2', 'Technical team needed, 1 to 4 weeks typical implementation'],
                    ['1', 'Complex implementation project, months to full deployment'],
                  ].map(([score, desc]) => (
                    <div key={score} style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8125rem' }}>
                      <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '1rem' }}>{score}</span>
                      <span style={{ color: '#374151' }}>{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Score interpretation */}
            <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>Score interpretation</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {[
                  ['4.5 to 5.0', 'Exceptional', 'Category-defining, independently verified at scale'],
                  ['4.0 to 4.4', 'Strong', 'Well-evidenced, reliable, broadly capable'],
                  ['3.5 to 3.9', 'Solid', 'Capable with some limitations or evidence gaps'],
                  ['3.0 to 3.4', 'Adequate', 'Functional but notable gaps in capability or evidence'],
                  ['Below 3.0', 'Limited', 'Early stage, thin evidence, or significant limitations'],
                ].map(([range, label, desc]) => (
                  <div key={range} style={{ display: 'flex', gap: '1rem', fontSize: '0.8125rem', alignItems: 'flex-start' }}>
                    <span style={{ fontFamily: 'monospace', color: '#111827', fontWeight: 600, flexShrink: 0, width: '6rem' }}>{range}</span>
                    <span style={{ fontWeight: 600, color: '#111827', flexShrink: 0, width: '5rem' }}>{label}</span>
                    <span style={{ color: '#6B7280' }}>{desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <p>Scores reflect a point-in-time assessment based on public evidence and are updated when material changes occur. Every score is calculated using the formula above, and its six sub-scores are shown on the listing. Scores cannot be purchased or influenced by vendor relationships.</p>
            <p><strong>Formula changed on December 30, 2026.</strong> Security and data became the sixth criterion at 10%, and Autonomous capability went from 35% to 25%. Autonomy no longer depends on published success rates or popularity, which belong to Independent evidence. Every rated listing was rescored on the same day.</p>
          </div>
        </section>

        {/* 05 - Community reviews */}
        {/* tests */}
        <section id="tests">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>06</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>Hands-on tests</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>For some agent types we also run hands-on tests. We sign up on the plan a new buyer gets, give the agent a fixed, published list of tasks with the same instructions and the same test data for every tool of that type, and record what happens on a real run. The first task list is for workflow builders, and the first report is the <Link href="/agents/zapier/test" style={{ color: '#2563EB', textDecoration: 'none' }}>Zapier hands-on test</Link>.</p>
            <p>Each task is scored passed, partial or not passed from the real run, with the corrections, manual steps and time it needed recorded. A task that fails gets one second try in a fresh session, because the tester can make mistakes too, and both runs are published. Results appear on their own dated page, linked from the listing, as the number of tasks passed rather than a star score.</p>
            <p>A test never changes a listing&apos;s rating. A vendor can pay for a test of its own product; payment buys the test, not the result. A vendor that pays sees our findings before publication and can ask for a retest after fixing them, and the report says so. Zapier did not pay for its test and was not contacted before publication.</p>
          </div>
        </section>

        <section id="s5">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>07</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>Reader reviews and the rating</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>Ratings start from the editorial score. Readers can also leave a review on any listing, and reviews left on The AI Agent Index count as independent evidence, so as they accumulate they can lift the displayed rating:</p>

            <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', overflow: 'hidden' }}>
              <div style={{ backgroundColor: '#F9FAFB', padding: '0.875rem 1.25rem', borderBottom: '1px solid #E5E7EB' }}>
                <span style={{ fontWeight: 700, color: '#111827', fontSize: '0.9375rem' }}>Community review thresholds</span>
              </div>
              <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[
                  ['0 reviews', 'Editorial score only. If the tool has little or no independent evidence from any source (an Independent Evidence sub-score of 2 or below), it displays "On Our Radar" instead of a numeric score.'],
                  ['1 to 4 reviews', 'The Independent Evidence sub-score receives a floor of 3 (up from 1 or 2). The editorial rating recalculates with this higher sub-score. The numeric rating becomes visible, replacing "On Our Radar." The displayed score is editorial only.'],
                  ['5 to 25 reviews', 'The Independent Evidence sub-score receives a floor of 4. The displayed rating becomes a 50/50 blend of the recalculated editorial score and the community review average.'],
                  ['26+ reviews', 'The Independent Evidence sub-score receives a floor of 4. The displayed rating becomes a 40/60 blend: 40% recalculated editorial score, 60% community review average.'],
                ].map(([threshold, desc]) => (
                  <div key={threshold} style={{ display: 'flex', gap: '1rem', fontSize: '0.8125rem', alignItems: 'flex-start' }}>
                    <span style={{ fontWeight: 700, color: '#111827', flexShrink: 0, width: '7rem' }}>{threshold}</span>
                    <span style={{ color: '#374151', lineHeight: 1.6 }}>{desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <p>Community reviews can only raise the Independent Evidence sub-score, never lower it. If external signals such as G2 reviews or GitHub stars already place the sub-score higher than the community review floor, the higher value applies.</p>
            <p>This system ensures that newer tools are not permanently penalized for lacking reviews on platforms like G2 or Capterra. A handful of genuine user reviews on The AI Agent Index is enough to move a listing out of &quot;On Our Radar&quot; and display a competitive score. At the same time, the editorial component anchors the rating so it cannot be manipulated by a small number of extreme ratings.</p>
            <p>On a small number of listings we hold the numeric rating back while the product builds its review base, even when its editorial score is 3.0 or higher. This is an editorial choice, not a finding. Those listings show &quot;On Our Radar&quot; with the reason &quot;rating held while the product builds its review base&quot;, their six sub-scores stay public, and the hold ends with the first community review on The AI Agent Index or when we lift it.</p>
          </div>
        </section>

        {/* 06 */}
        <section id="s6">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>08</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How we prevent fake or hallucinated listings</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>AI agent directories face a specific risk: AI systems can generate plausible-sounding but non-existent products. Every listing on this index goes through a minimum six-step verification before activation:</p>
            <ol style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <li>Company website is live, accessible, and the product is generally available (not waitlist-only)</li>
              <li>The domain resolves to a real product, not a landing page or a coming-soon page</li>
              <li>Pricing is read from a live vendor source. Where a vendor publishes no pricing, we record that honestly as quote-only rather than guessing a number, and the Pricing Transparency sub-score reflects it</li>
              <li>The product is discoverable on G2, Capterra, Gartner Peer Insights, the Apple App Store, the Chrome Web Store, Product Hunt, or GitHub with at least one independent signal, or, for specialized professional tools, through named institutional customers in official press materials</li>
              <li>MCP status is classified as server, client, both, or none against official company documentation only. Community-built servers and third-party wrappers do not count, and we default to the lower claim when the evidence is thin</li>
              <li>All data fields are sourced from the company&apos;s own documentation or a named third party, never inferred or assumed</li>
            </ol>
            <p>Products that fail these checks are excluded until they meet the bar. If a listed product is later found to have been deactivated, acquired, or substantially changed, it is flagged for review and updated or removed within seven days.</p>
          </div>
        </section>

        {/* 07 */}
        <section id="s7">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>09</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>What &quot;Verified&quot; means</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>A verified badge means the vendor has claimed their listing and confirmed the accuracy of their key fields: pricing, deployment method, integrations, and product description.</p>
            <p>Verified status does not mean:</p>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <li>We have independently tested the product</li>
              <li>The vendor has paid for preferential treatment</li>
              <li>The editorial score has been reviewed or boosted</li>
            </ul>
            <p>Verification is a signal of data accuracy, not editorial endorsement.</p>
          </div>
        </section>

        {/* 08 */}
        <section id="s8">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>10</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>Affiliate disclosure</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>Some listings on this index include affiliate links. If you click through and make a purchase, we may earn a commission at no extra cost to you.</p>
            <p>Affiliate relationships are disclosed on relevant listing pages. They have no effect on editorial scores, organic ranking position, or the content of reviews and comparisons. An agent with an affiliate link is held to exactly the same editorial standard as one without.</p>
            <p>We only maintain affiliate relationships with products we believe are genuinely useful to the businesses this index serves.</p>
          </div>
        </section>

        {/* 09 */}
        <section id="s9">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>11</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How paid placements work</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>The index offers four paid products. Sponsored placements on category pages, comparison and alternatives pages and other vendors&apos; listings are clearly labeled so users always know what they are looking at. An Upgraded Listing is the vendor&apos;s own banner on its own listing page.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.375rem' }}>
                <p style={{ fontWeight: 700, color: '#111827', margin: 0 }}>Audited listings</p>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#059669', backgroundColor: '#ECFDF5', padding: '0.2rem 0.5rem', borderRadius: '0.25rem' }}>$39 once</span>
                </div>
                <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.7 }}>Listing on this index is free and always will be. A free listing submitted from December 10, 2026 shows the details its vendor supplied on our form: we check only that the product belongs on the index, the page says the details were supplied by the vendor and not audited, it has no rating and no link to the vendor's site, and the vendor's MCP and integration answers are shown as the vendor's claims until we have checked them. A free listing submitted before that date got a lighter check of the basics and says so on the page. Neither carries a promised review date. An Editorial Review is $39 once and buys a full audit against live sources within 3 business days. Paid placements include that audit and re-audit the listing every 14 days so it stays accurate as the product changes. Paying changes when a listing is audited and how often. It does not change what the audit concludes. Links follow the audit, not the payment: a vendor-supplied listing has no link to the vendor's site, an older free listing we have not audited carries rel="ugc" on its link, and affiliate links always carry rel="sponsored".</p>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', padding: '1.25rem' }}>
                <p style={{ fontWeight: 700, color: '#111827', marginBottom: '0.375rem' }}>Upgraded Listing</p>
                <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.7, marginBottom: '0.75rem' }}>The vendor&apos;s own banner on its listing page: the vendor&apos;s logo, a short hook, one button with the vendor&apos;s link and wording, and a product demo video where one is provided. It comes with a re-check every 14 days, a guaranteed spot in the homepage Featured Agents table, which shows 5 listings at a time, and a stats dashboard for the vendor.</p>
                <div style={{ backgroundColor: '#FEF9EC', border: '1px solid #FDE68A', borderRadius: '0.5rem', padding: '0.875rem 1rem' }}>
                  <p style={{ fontSize: '0.8125rem', color: '#92400E', fontWeight: 600, marginBottom: '0.25rem' }}>Important: how the banner&apos;s wording works</p>
                  <p style={{ fontSize: '0.8125rem', color: '#78350F', lineHeight: 1.6, margin: 0 }}>The hook may be written with the vendor, so it can sell. Like every other claim on the listing, it has to be supported by the vendor&apos;s own pages, and it is checked again at each 14-day re-audit. A hook those pages do not support is changed or removed. The banner never changes the listing&apos;s rating, its facts, or the verdicts on comparison and alternatives pages.</p>
                </div>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', padding: '1.25rem' }}>
                <p style={{ fontWeight: 700, color: '#111827', marginBottom: '0.375rem' }}>Own the Category</p>
                <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.7 }}>Full-width spotlight above the category agent grid and a banner on the other listings in that category, clearly labeled as paid. One sponsor per category. Does not affect the listing&apos;s position within the organic grid below.</p>
              </div>

              <div style={{ border: '1px solid #E5E7EB', borderRadius: '0.625rem', padding: '1.25rem' }}>
                <p style={{ fontWeight: 700, color: '#111827', marginBottom: '0.375rem' }}>Comparison Placement</p>
                <p style={{ fontSize: '0.875rem', color: '#374151', lineHeight: 1.7 }}>&quot;Also Consider&quot; placement on relevant compare and alternatives pages, labeled &quot;Sponsored.&quot; Does not affect the editorial verdicts or rankings on those pages.</p>
              </div>
            </div>

            <p>Paid placement never affects:</p>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <li>A product&apos;s editorial score</li>
              <li>Its organic position within the agent grid (below any featured placement)</li>
              <li>The content of comparisons, verdicts, or best-for assessments</li>
              <li>Whether it gets listed at all</li>
            </ul>
            <p>We do not sell rankings. We do not sell editorial verdicts. Those are earned through the scoring criteria above, or they do not exist.</p>
          </div>
        </section>

        {/* 10 */}
        <section id="s10">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>12</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How we keep listings current</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p>Stale data is a trust problem, so every listing we commit to maintaining sits on a cycle. Listings holding a paid placement, and those carrying an affiliate relationship, are re-verified every 14 days. Some are refreshed sooner when a pricing change, acquisition or product announcement warrants it.</p>
          <p>Free listings are not on a cycle, and we would rather say so than imply a commitment we do not keep. We work through them as capacity allows, and a free listing that has not been re-checked shows the date it was last verified so you can judge it for yourself.</p>
            <p>A re-audit re-reads the whole listing against live vendor sources, including pricing, feature changes, review counts, MCP status, security certifications and product positioning.</p>
            <p>When an audit finds a change, such as a new price, a launch, a rename or an acquisition, it is logged on the public <Link href="/changelog" style={{ color: '#2563EB', textDecoration: 'none' }}>changelog</Link>, dated by the vendor&apos;s own announcement where one exists.</p>
            <p>Every audited listing shows the date it was last verified, and a listing we have not audited says so, so you can judge how current it is rather than taking our word for it. Vendors who want their listing kept current on a cycle can find the options on the <Link href="/advertise" style={{ color: '#2563EB', textDecoration: 'none' }}>advertise page</Link>. If you notice outdated information before we do, see the section below.</p>
          </div>
        </section>

        {/* agencies */}
        <section id="agencies">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>13</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How agency listings work</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>The index runs a companion <Link href="/ai-automation-agencies" style={{ color: '#2563EB', textDecoration: 'none' }}>directory of AI automation agencies</Link>: services firms that design, build and deploy AI agents and automations for business clients, as opposed to software you buy and run yourself.</p>
            <p>To be listed, a firm must deliver working AI systems into a client&apos;s business, not only content or staff, and must publish its services on an English-language website. Every full agency profile states facts only, taken from the firm&apos;s own website. Where the website and the firm&apos;s submission disagree, the website wins. Agencies receive no editorial rating; a third-party rating such as Clutch is shown when one exists, and reviews left by readers are moderated.</p>
            <p>A free listing gets that qualification check. Free listings published from December 2026 on are Basic listings: the name, main service, location and website link the firm submitted, marked on the page as details supplied by the agency. A Verified Agency pays $99 a year to have its listing checked against its live website within 3 business days of payment and again every year; its page shows the Verified Agency badge with the date of the check, and it appears in a &quot;Similar verified agencies&quot; box on other agencies&apos; pages that says it pays. Agencies already listed on September 21, 2026 carry the Independently Reviewed badge from the review made when they were approved. Claimed means the firm submitted or claimed its own listing. Paid agency placements are labeled and never change a listing&apos;s facts, reviews or badge.</p>
          </div>
        </section>

        {/* 11 */}
        <section id="s11">
          <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '0.5rem' }}>14</p>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>Disputes and corrections</h2>
          <div style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <p>If your product is listed and you believe the information is inaccurate, or if you are a user who has spotted an error, contact us at <a href="mailto:hello@theaiagentindex.com" style={{ color: '#2563EB', textDecoration: 'none' }}>hello@theaiagentindex.com</a> with the listing URL and the specific correction.</p>
            <p>We review all correction requests and update listings where the evidence supports a change. We do not alter editorial scores or assessments based on vendor requests alone: only on new public evidence that warrants a reassessment.</p>
          </div>
        </section>

      </div>

      {/* Footer CTA */}
      <div style={{ marginTop: '4rem', paddingTop: '2rem', borderTop: '1px solid #E5E7EB', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
        <a href="mailto:hello@theaiagentindex.com" style={{ fontSize: '0.875rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}>Questions about a listing? Email us</a>
        <Link href="/advertise" style={{ fontSize: '0.875rem', color: '#6B7280', textDecoration: 'none' }}>View advertising options</Link>
        <Link href="/submit" style={{ fontSize: '0.875rem', color: '#6B7280', textDecoration: 'none' }}>Submit an agent</Link>
      </div>
    </main>
  )
}
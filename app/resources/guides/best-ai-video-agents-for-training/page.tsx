import Link from 'next/link'
import { EDITOR_PERSON } from '@/lib/editor'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase'
import GuideCitations from '@/components/GuideCitations'
import NewsletterSignup from '@/components/NewsletterSignup'
import { getGuideMeta, guideMetadata, guideYear, isoDate, updatedLabel } from '@/lib/guideMeta'
import GuideAgentList from '@/components/GuideAgentList'
import { getGuideGroups, type GuideGroup } from '@/lib/guideAgents'
import { buildRefMap, resolveTemplates, type RefMap } from '@/lib/templates'

// Agent names in this guide's prose and FAQ come from the database, not from this file.
// GUIDE_SLUGS lists every agent the prose names. A name that is renamed in the database
// updates here automatically. A slug that does not exist renders its raw template, loudly.
const GUIDE_SLUGS = ['ai-studios', 'capsule', 'colossyan', 'd-id', 'descript', 'guidde', 'heygen', 'lumen5', 'second-nature', 'synthesia', 'vidyard']

// The agents this guide lists, in this order, under four types. Picks approved by Heather 2026-12-08.
// Order is editorial, not a ranking. Free listings are left out.
// Synthesia, Guidde, D-ID and Second Nature were built and audited for this guide on 2026-12-08 and 2026-12-09.
// Every plan fact below was read on the vendor's own page on 2026-12-09 (Synthesia and Guidde on 2026-12-08).
// Capsule is here on editorial merit, not as a paid placement.
const GUIDE_GROUPS: GuideGroup[] = [
  {
    heading: 'Avatar-led training video',
    intro: 'Platforms that turn scripts, documents and slides into presenter-led video with AI avatars, translation and, on most, SCORM export.',
    slugs: ['synthesia', 'colossyan', 'ai-studios', 'heygen', 'd-id'],
  },
  {
    heading: 'Written content to video',
    intro: 'A tool that turns articles, scripts and documents into branded video without a presenter.',
    slugs: ['lumen5'],
  },
  {
    heading: 'Recorded walkthroughs and how-tos',
    intro: 'Tools for capturing a process on screen, or editing a recording you already have, and turning it into a guide.',
    slugs: ['guidde', 'descript'],
  },
  {
    heading: 'Sales and customer enablement',
    intro: 'Video and practice tools built around customer-facing teams: role-play practice, personal video and on-brand product video.',
    slugs: ['second-nature', 'vidyard', 'capsule'],
  },
]

const AGENT_LINK_STYLE = { color: '#2563EB', textDecoration: 'none', fontWeight: 500 }

function A({ s, r }: { s: string; r: RefMap }) {
  const ref = r[s]
  if (!ref || !ref.name) return <>{'{{' + s + '.name}}'}</>
  if (ref.is_active === false) return <>{ref.name}</>
  return <Link href={'/agents/' + s} style={AGENT_LINK_STYLE}>{ref.name}</Link>
}

export const dynamic = 'force-dynamic'

const TITLE = 'Best AI Video Agents for Training and Enablement (2026)'
const META_DESCRIPTION = 'AI video for training and enablement: Synthesia, Colossyan, HeyGen, D-ID, Guidde, Second Nature and more. SCORM, role play, free plans and credits compared.'

const baseMetadata: Metadata = {
  title: TITLE,
  description: META_DESCRIPTION,
  openGraph: {
    images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: TITLE,
    description: META_DESCRIPTION,
    url: 'https://theaiagentindex.com/resources/guides/best-ai-video-agents-for-training',
    type: 'article',
    siteName: 'The AI Agent Index',
  },
  twitter: {
    card: 'summary_large_image',
    images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    title: TITLE,
    description: META_DESCRIPTION,
  },
  alternates: {
    canonical: 'https://theaiagentindex.com/resources/guides/best-ai-video-agents-for-training',
  },
}

// The year in the titles follows the guide's last audit.
export async function generateMetadata(): Promise<Metadata> {
  return guideMetadata('best-ai-video-agents-for-training', baseMetadata)
}

// Prices are not shown here: the cards carry live pricing. Every cell was read on the vendor page.
const comparisonRows = [
  { slug: 'synthesia', start: 'Free Basic plan with 10 minutes of Studio video a month and one Syren video, watermarked and not downloadable', lms: 'SCORM export from Team, and Roleplay Sessions publish to its own Learner Portal', pay: 'Credits on each plan, and unused credits do not roll over' },
  { slug: 'colossyan', start: 'Free Starter plan with 20 minutes a month, no card', lms: 'SCORM 1.2 and 2004: 5 exports a month on Professional, unlimited on Enterprise', pay: 'Monthly video minutes by avatar type, and unused minutes do not roll over' },
  { slug: 'ai-studios', start: 'Free plan with 12 one-time credits and up to 3 watermarked one-minute videos a month', lms: 'SCORM export and interactive quizzes on Enterprise', pay: 'One credit balance, 9 credits a minute of avatar video, and monthly credits do not roll over' },
  { slug: 'heygen', start: 'Free plan with up to 3 videos a month, no card', lms: 'SCORM export and LMS integrations on Business', pay: 'Monthly credits. Unused credits roll over one month on monthly billing and build up until renewal on yearly billing' },
  { slug: 'd-id', start: '14-day free trial with 3 minutes, watermarked, for personal use', lms: 'MP4 files, no SCORM packages. Agentic Videos and agents embed with one script tag', pay: 'Monthly minutes rounded up to 15 seconds, no rollover, and commercial use starts on Pro' },
  { slug: 'lumen5', start: 'Free forever plan', lms: 'No SCORM export on its pricing page', pay: 'Plan fee, with yearly limits on animation and AI voice minutes' },
  { slug: 'guidde', start: 'Free plan with up to 25 how-to videos, no card', lms: 'SCORM export on Enterprise, plus share links', pay: 'Per creator, and viewers are free' },
  { slug: 'descript', start: 'Free plan with 60 media minutes a month, no card', lms: 'No SCORM export on its pricing page', pay: 'Per person, with monthly media hours and AI credits, and media-minute top-ups' },
  { slug: 'second-nature', start: 'A demo and a quote, with free sample role plays on its site', lms: 'SCORM 1.2 and 2004 or LTI 1.3, with scores and completion sent back to the LMS', pay: 'Quoted per customer after a demo' },
  { slug: 'vidyard', start: 'Free plan with 15 AI videos, no card', lms: 'No SCORM export on its pricing page', pay: 'Per seat, with Video Agent as an add-on on paid plans' },
  { slug: 'capsule', start: 'Free plan for your first video', lms: 'No SCORM export on its pricing page', pay: 'Monthly credits, about 100 for a typical video, and Starter and Pro are one user each' },
]

const faqItems = [
  {
    q: 'What is the best AI video tool for corporate training in 2026?',
    a: 'It depends on what the training is. For avatar-led courses from documents and slides, start with {{synthesia.name}}, {{colossyan.name}}, {{ai-studios.name}} or {{heygen.name}}. For software how-tos, {{guidde.name}} records a workflow once and writes the steps. For conversation practice, {{second-nature.name}} runs scored role plays, and {{d-id.name}} adds a live avatar that answers learners\' questions. Build the same five-minute module in two tools before you choose.',
  },
  {
    q: 'Can I put AI training videos in my LMS?',
    a: 'Yes, but check the plan. {{synthesia.name}} exports SCORM from its Team plan, {{colossyan.name}} from Professional with a monthly limit and without a limit on Enterprise, {{heygen.name}} on Business, and {{ai-studios.name}} and {{guidde.name}} on Enterprise. {{second-nature.name}} delivers role plays over SCORM or LTI 1.3 and sends scores back. {{d-id.name}} exports MP4 files, which you add to a course in an authoring tool so the LMS tracks completion.',
  },
  {
    q: 'Can an AI avatar run role-play practice?',
    a: 'Yes. {{second-nature.name}} is built for it: AI personas play buyers, customers or colleagues and score each session against your criteria. {{synthesia.name}} has Roleplay Sessions that score practice conversations, and {{d-id.name}} shows its avatar agents as role-play partners and coaches. Score a few sessions yourself first and compare them with the AI\'s scores.',
  },
  {
    q: 'Do I have to say a training video uses an AI avatar?',
    a: 'In the EU, often yes. Article 50 of the AI Act, which has applied since August 2, 2026, requires providers to mark AI-generated video in a machine-readable way, and anyone who publishes a deepfake must disclose that it was artificially generated or manipulated. An avatar made from a real employee is the clearest case. Some tools mark every video themselves: {{d-id.name}} keeps its videos marked as AI-generated. Ask a lawyer about anything sensitive.',
  },
  {
    q: 'Can I make an avatar of a colleague or a trainer?',
    a: 'Only with their clear, written permission, covering how the avatar and any voice clone will be used and what happens when they leave. {{d-id.name}}, for example, requires the consent of the person an avatar or voice clone is based on, and has them read a consent statement when they record.',
  },
]

export default async function BestAiVideoAgentsForTrainingPage() {
  const meta = await getGuideMeta('best-ai-video-agents-for-training')
  const published = isoDate(meta?.published_at)
  const audited = isoDate(meta?.last_audited_at)
  const updated = updatedLabel(meta?.last_audited_at)
  const yr = guideYear(meta)

  const supabase = createClient()
  const groups = await getGuideGroups(GUIDE_GROUPS)
  const listed = groups.flatMap((g) => g.agents)
  const refs = await buildRefMap(supabase, GUIDE_SLUGS)
  const t = (text: string) => resolveTemplates(text, refs)

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    image: 'https://theaiagentindex.com/og-image-2026-11.png',
    headline: yr(TITLE),
    description: META_DESCRIPTION,
    url: 'https://theaiagentindex.com/resources/guides/best-ai-video-agents-for-training',
    ...(published ? { datePublished: published } : {}),
    ...(audited ? { dateModified: audited } : {}),
    author: EDITOR_PERSON,
    publisher: { '@type': 'Organization', name: 'The AI Agent Index', url: 'https://theaiagentindex.com' },
  }

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ q, a }) => ({
      '@type': 'Question',
      name: t(q),
      acceptedAnswer: { '@type': 'Answer', text: t(a) },
    })),
  }

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: yr('Best AI Video Agents for Training and Enablement (2026)'),
    numberOfItems: listed.length,
    itemListElement: listed.map((agent, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'SoftwareApplication',
        name: agent.name,
        description: agent.short_description,
        url: `https://theaiagentindex.com/agents/${agent.slug}`,
      },
    })),
  }

  const h2 = { fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem' }
  const para = { fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }
  const card = { backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }
  const cardTitle = { fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }
  const cardSub = { fontSize: '0.8125rem', color: '#6B7280' }
  const th = { padding: '0.75rem', textAlign: 'left' as const, borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontWeight: 600 }
  const td = { padding: '0.75rem', borderBottom: '1px solid #F3F4F6', color: '#4B5563', verticalAlign: 'top' as const }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />

      <div style={{ marginBottom: '0.75rem' }}>
        <Link href="/" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none' }}>Home</Link>
        <span style={{ color: '#D1D5DB', margin: '0 0.5rem' }}>/</span>
        <Link href="/resources/guides" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none' }}>Guides</Link>
        <span style={{ color: '#D1D5DB', margin: '0 0.5rem' }}>/</span>
        <span style={{ fontSize: '0.8125rem', color: '#111827' }}>Best AI video agents for training</span>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' as const }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Guide</span>
        {updated && <span style={{ fontSize: '0.75rem', color: '#6B7280', padding: '0.25rem 0.75rem', backgroundColor: '#F3F4F6', borderRadius: '9999px' }}>{updated}</span>}
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#1D4ED8', padding: '0.25rem 0.75rem', borderRadius: '9999px', border: '1px solid #BFDBFE' }}>Independently Reviewed</span>
      </div>

      <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800, color: '#111827', lineHeight: 1.2, marginBottom: '1rem', letterSpacing: '-0.02em' }}>
        {yr('Best AI video agents for training and enablement (2026)')}
      </h1>

      <p style={{ fontSize: '1.0625rem', color: '#4B5563', lineHeight: 1.7, marginBottom: '0.75rem' }}>
        AI video agents turn policies, slide decks, screen recordings and sales playbooks into training people actually watch, and some now let learners talk back. This guide covers {listed.length} tools, grouped by the kind of training you need to make.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#6B7280', lineHeight: 1.7, marginBottom: '1.75rem' }}>
        Making the video is the easy part. The differences that matter for L&amp;D and enablement teams are whether the result reaches your LMS with completion tracking, what a finished module costs in credits or minutes, and whether learners can practice and ask questions rather than only watch.
      </p>

      <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '2.5rem' }}>
        <p style={{ fontSize: '0.875rem', color: '#0369A1', lineHeight: 1.6, margin: 0 }}>
          <strong>Quick recommendation:</strong> For avatar-led courses from documents and slides, try <A s="synthesia" r={refs} />, <A s="colossyan" r={refs} /> or <A s="ai-studios" r={refs} />. For software how-tos, try <A s="guidde" r={refs} />. For scored conversation practice, look at <A s="second-nature" r={refs} />, and for a live avatar that answers learners&apos; questions, look at <A s="d-id" r={refs} />.
        </p>
      </div>

      <GuideAgentList groups={GUIDE_GROUPS} />

      <h2 style={h2}>How they compare for training</h2>
      <div style={{ overflowX: 'auto' as const, marginBottom: '3rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F9FAFB' }}>
              <th style={th}>Agent</th>
              <th style={th}>How you start</th>
              <th style={th}>Getting it to learners</th>
              <th style={th}>How you pay</th>
            </tr>
          </thead>
          <tbody>
            {comparisonRows.map((row) => (
              <tr key={row.slug}>
                <td style={{ ...td, color: '#111827', fontWeight: 500 }}><A s={row.slug} r={refs} /></td>
                <td style={td}>{row.start}</td>
                <td style={td}>{row.lms}</td>
                <td style={td}>{row.pay}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={h2}>What to check before you roll it out</h2>
      <div style={{ marginBottom: '3rem' }}>
        <p style={para}>
          <strong>LMS delivery.</strong> A SCORM package lets your LMS track who finished a module. Where these tools offer SCORM export it is a paid feature, and on <A s="ai-studios" r={refs} /> and <A s="guidde" r={refs} /> it is Enterprise only, so check which plan you need before you compare prices. <A s="second-nature" r={refs} /> also supports LTI 1.3 and sends scores back. <A s="d-id" r={refs} /> exports MP4 files, which you add to a course in an authoring tool such as Articulate Rise or Storyline 360.
        </p>
        <p style={para}>
          <strong>Interaction and quizzes.</strong> Interactive video and quizzes are often on higher plans: <A s="colossyan" r={refs} /> limits interactive videos per month below Enterprise, and <A s="ai-studios" r={refs} /> puts interactive videos on Team and quizzes on Enterprise. <A s="d-id" r={refs} />&apos;s Agentic Videos let learners stop a video and ask an avatar questions, and D-ID says its Studio does not offer branching or quizzes and that grounding does not rule out a wrong answer, so test the answers before you share one.
        </p>
        <p style={para}>
          <strong>Translation.</strong> The avatar platforms translate and dub training into many languages. Have a fluent reviewer check at least the first module in each language, and look for a step where a person can correct the translated script before export.
        </p>
        <p style={para}>
          <strong>Faces and voices.</strong> Get written permission before you make an avatar or voice clone of an employee, and agree what happens to it when they leave. Read how each vendor handles consent before you upload anyone&apos;s footage.
        </p>
        <p style={para}>
          <strong>Disclosure.</strong> Under Article 50 of the EU AI Act, which has applied since August 2, 2026, providers must mark AI-generated video in a machine-readable way, and anyone who publishes a deepfake must disclose that it was artificially generated or manipulated. An avatar of a real colleague is the clearest case for telling learners.
        </p>
        <p style={para}>
          <strong>Credits and minutes.</strong> Most plans charge by the minute or by credits, and regenerating a scene uses them again. Unused allowances do not roll over on <A s="synthesia" r={refs} />, <A s="colossyan" r={refs} />, <A s="ai-studios" r={refs} /> or <A s="d-id" r={refs} />, so budget per finished module rather than per month.
        </p>
        <p style={para}>
          <strong>Data training.</strong> Training material often holds internal policies, customer data or unreleased products. Policies differ by vendor and plan, and each listing shows its data training status.
        </p>
      </div>

      <div style={{ marginBottom: '3rem' }}>
        <h2 style={{ ...h2, marginBottom: '1rem' }}>How to choose</h2>
        <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.75rem' }}>
          {[
            { condition: 'you want avatar-led training from documents and decks, plus scored roleplays', recommendation: <A s="synthesia" r={refs} /> },
            { condition: 'you want to build full courses with interactive video and SCORM export', recommendation: <A s="colossyan" r={refs} /> },
            { condition: 'you want a large avatar library and lip-sync dubbing for training', recommendation: <A s="ai-studios" r={refs} /> },
            { condition: 'you want presenter-led avatar video and video translation', recommendation: <A s="heygen" r={refs} /> },
            { condition: 'you want a live avatar that answers learners, or videos they can question', recommendation: <A s="d-id" r={refs} /> },
            { condition: 'you want to turn articles and documents into short branded video', recommendation: <A s="lumen5" r={refs} /> },
            { condition: 'you want software how-tos captured once and written up for you', recommendation: <A s="guidde" r={refs} /> },
            { condition: 'you want to edit recorded training by editing the transcript', recommendation: <A s="descript" r={refs} /> },
            { condition: 'you want reps to practice customer conversations and be scored', recommendation: <A s="second-nature" r={refs} /> },
            { condition: 'you want personal video in sales outreach', recommendation: <A s="vidyard" r={refs} /> },
            { condition: 'you want on-brand product and customer education video from a brief', recommendation: <A s="capsule" r={refs} /> },
            { condition: 'you want AI video for marketing instead', recommendation: <Link href="/resources/guides/best-ai-video-marketing-agents" style={AGENT_LINK_STYLE}>Best AI video agents for marketing</Link> },
          ].map((row, i) => (
            <div key={i} style={{ display: 'flex', gap: '1rem', padding: '0.875rem 1rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.5rem', alignItems: 'flex-start', flexWrap: 'wrap' as const }}>
              <span style={{ fontSize: '0.875rem', color: '#374151', flex: 1 }}>If <strong>{row.condition}</strong></span>
              <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', maxWidth: '100%' }}>&#x2192; {row.recommendation}</span>
            </div>
          ))}
        </div>
      </div>

      <h2 style={{ ...h2, marginBottom: '1rem' }}>Frequently asked questions</h2>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '1rem', marginBottom: '2.5rem' }}>
        {faqItems.map(({ q, a }) => (
          <div key={q} style={{ backgroundColor: '#F9FAFB', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1.25rem' }}>
            <p style={{ fontWeight: 600, fontSize: '0.9375rem', color: '#111827', marginBottom: '0.5rem' }}>{t(q)}</p>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.65, margin: 0 }}>{t(a)}</p>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <NewsletterSignup sourcePage="guide-best-ai-video-agents-for-training" sourceType="guide" />
      </div>

      <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <Link href="/ai-video-agents" style={card}>
          <p style={cardTitle}>AI video agents</p>
          <p style={cardSub}>Browse full category &#x2192;</p>
        </Link>
        <Link href="/resources/guides/best-ai-video-marketing-agents" style={card}>
          <p style={cardTitle}>Best AI video agents for marketing</p>
          <p style={cardSub}>Full guide &#x2192;</p>
        </Link>
        <Link href="/resources/guides/best-ai-agents-for-hr-teams" style={card}>
          <p style={cardTitle}>Best AI agents for HR teams</p>
          <p style={cardSub}>Full guide &#x2192;</p>
        </Link>
      </div>

      <p style={{ fontSize: '0.875rem', color: '#9CA3AF', lineHeight: 1.6 }}>
        All agents listed are editorially reviewed by The AI Agent Index. See our <Link href="/methodology" style={{ color: '#6B7280' }}>editorial methodology</Link>.
      </p>

      <GuideCitations slug="best-ai-video-agents-for-training" table="guides" />
    </div>
  )
}

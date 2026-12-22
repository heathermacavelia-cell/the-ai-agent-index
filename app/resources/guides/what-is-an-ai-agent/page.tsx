import Link from 'next/link'
import { EDITOR_PERSON } from '@/lib/editor'
import type { Metadata } from 'next'
import GuideCitations from '@/components/GuideCitations'
import NewsletterSignup from '@/components/NewsletterSignup'
import { createClient } from '@/lib/supabase'
import { getGuideMeta, isoDate, updatedLabel } from '@/lib/guideMeta'
import { buildRefMap, resolveTemplates, type RefMap } from '@/lib/templates'
import { CATEGORIES, CATEGORY_COUNT_WORD } from '@/lib/categories'

// Agent names in this guide's prose and FAQ come from the database, not from this file.
// GUIDE_SLUGS lists every agent the prose names. A name that is renamed in the database
// updates here automatically. A slug that does not exist renders its raw template, loudly.
const GUIDE_SLUGS = ['aircall-ai', 'apollo-io', 'artisan-ava', 'capsule', 'chatgpt-deep-research', 'churnzero', 'claude-code', 'claude-cowork', 'clay', 'consensus', 'copy-ai', 'cursor', 'custify', 'decagon', 'devin', 'eleven-agents', 'elicit', 'fathom', 'fireflies-ai', 'gainsight', 'github-copilot', 'granola', 'hireez', 'instantly-ai', 'intercom-fin', 'invideo', 'jasper', 'leena-ai', 'lindy', 'make', 'notion-ai', 'opus-clip', 'otter-ai', 'paradox', 'perplexity-ai', 'persado', 'relevance-ai', 'ringoperator', 'sierra', 'skyvern', 'vidyard', 'viktor', 'voicefleet', 'zapier', 'zendesk-ai']

const AGENT_LINK_STYLE = { color: '#2563EB', textDecoration: 'none', fontWeight: 500 }

function A({ s, r }: { s: string; r: RefMap }) {
  const ref = r[s]
  if (!ref || !ref.name) return <>{'{{' + s + '.name}}'}</>
  if (ref.is_active === false) return <>{ref.name}</>
  return <Link href={'/agents/' + s} style={AGENT_LINK_STYLE}>{ref.name}</Link>
}

export const dynamic = 'force-dynamic'

// A function, not a constant, so the title can count the list of types further
// down this file instead of carrying a typed number (it said "8" until 2026-12).
export function generateMetadata(): Metadata {
  return {
  title: GUIDE_TITLE,
  description: GUIDE_DESCRIPTION,
  openGraph: {
    images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
    url: 'https://theaiagentindex.com/resources/guides/what-is-an-ai-agent',
    type: 'article',
    siteName: 'The AI Agent Index',
  },
  twitter: {
    card: 'summary_large_image',
    images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    title: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
  },
  alternates: { canonical: 'https://theaiagentindex.com/resources/guides/what-is-an-ai-agent' },
}
}

const agentTypes = [
  {
    name: 'AI Sales Agents',
    slug: 'ai-sales-agents',
    description: 'Autonomously prospect accounts, write personalized outreach, manage follow-up sequences, and sync activity to your CRM.',
    examples: ['instantly-ai', 'apollo-io', 'artisan-ava', 'clay'],
  },
  {
    name: 'AI Customer Support Agents',
    slug: 'ai-customer-support-agents',
    description: 'Resolve support tickets, handle returns and account queries, triage incoming requests, and escalate complex issues to human agents with full context attached.',
    examples: ['intercom-fin', 'zendesk-ai', 'sierra', 'decagon'],
  },
  {
    name: 'AI Research Agents',
    slug: 'ai-research-agents',
    description: 'Conduct multi-step web and academic research, search literature databases, synthesize findings across sources, and produce structured reports with verifiable citations. For work use, read the terms first: {{perplexity-ai.name}}\'s terms say personal, non-commercial use, so business use belongs on its Enterprise plan.',
    examples: ['perplexity-ai', 'elicit', 'chatgpt-deep-research', 'consensus'],
  },
  {
    name: 'AI Marketing Agents',
    slug: 'ai-marketing-agents',
    description: 'Generate content at scale, optimize SEO, create ad creative, personalize marketing messages, and automate social scheduling.',
    examples: ['jasper', 'copy-ai', 'persado'],
  },
  {
    name: 'AI Coding Agents',
    slug: 'ai-coding-agents',
    description: 'Write, review, and refactor code across entire codebases, from inline autocomplete in your editor to autonomous software engineering that opens pull requests for human review.',
    examples: ['cursor', 'claude-code', 'github-copilot', 'devin'],
  },
  {
    name: 'AI HR Agents',
    slug: 'ai-hr-agents',
    description: 'Automate recruiting workflows, help screen candidates, schedule interviews, manage onboarding sequences, and handle routine employee inquiries without manual HR involvement. People stay accountable for screening and hiring decisions, and employment-AI laws apply in some places.',
    examples: ['paradox', 'hireez', 'leena-ai'],
  },
  {
    name: 'AI Workflow Agents',
    slug: 'ai-workflow-agents',
    description: 'Orchestrate multi-step business processes across tools, automate browser-based tasks, and let teams build their own agents that coordinate between systems.',
    examples: ['zapier', 'make', 'relevance-ai', 'skyvern'],
  },
  {
    name: 'AI Customer Success Agents',
    slug: 'ai-customer-success-agents',
    description: 'Monitor customer health scores, automate renewal workflows, identify churn risk, and deliver proactive outreach to at-risk accounts, so a CSM can step in earlier. These are customer success platforms with agent features added, so check which steps run on their own and which wait for a person.',
    examples: ['gainsight', 'churnzero', 'custify'],
  },
  {
    name: 'AI Assistant Agents',
    slug: 'ai-assistant-agents',
    description: 'Take on everyday knowledge work for a person or a team: drafting and editing documents, working through spreadsheets, triaging email, preparing briefings, and running recurring tasks inside an office suite, on the desktop, or as a teammate in Slack or Microsoft Teams.',
    examples: ['claude-cowork', 'notion-ai', 'lindy', 'viktor'],
  },
  {
    name: 'AI Meeting & Calendar Agents',
    slug: 'ai-meeting-agents',
    description: 'Record and transcribe meetings, write the summary and action items, sync notes to a CRM or task tool, and place tasks and meetings on a calendar, replanning when the day changes.',
    examples: ['fireflies-ai', 'granola', 'otter-ai', 'fathom'],
  },
  {
    name: 'AI Voice Agents',
    slug: 'ai-voice-agents',
    description: 'Answer and place phone calls, hold a spoken conversation with the caller, book appointments, qualify leads, take messages, and transfer a call to a person when needed.',
    examples: ['eleven-agents', 'aircall-ai', 'ringoperator', 'voicefleet'],
  },
  {
    name: 'AI Video Agents',
    slug: 'ai-video-agents',
    description: 'Plan and produce video from a brief, a script, or a recording, adding visuals, voiceover, captions, and edits, and cut long footage down to short clips.',
    examples: ['capsule', 'invideo', 'vidyard', 'opus-clip'],
  },
]

// Every count this guide prints comes from the list above, so the title, the
// description and the prose cannot disagree with the page (2026-12). The word
// form is used only while this list and the site's category registry match.
const TYPE_COUNT = agentTypes.length
const TYPE_COUNT_WORD = TYPE_COUNT === CATEGORIES.length ? CATEGORY_COUNT_WORD : String(TYPE_COUNT)
const GUIDE_TITLE = 'What is an AI Agent? ' + TYPE_COUNT + ' Types Explained (2026)'
const GUIDE_DESCRIPTION = 'AI agents complete goals autonomously. Covers how agents work, chatbot vs agent differences, and ' + TYPE_COUNT + ' business categories with real examples.'

const faqItems = [
  {
    q: 'What is an AI agent?',
    a: 'An AI agent is software that autonomously takes actions to complete a defined goal without requiring human direction at each step. It uses a large language model as a reasoning engine, connects to external tools and APIs to take actions in the real world, and maintains memory across steps to complete complex, multi-step workflows independently. The defining characteristic of an AI agent, what distinguishes it from an AI assistant or a chatbot, is that it operates autonomously toward a goal rather than responding to individual prompts.',
  },
  {
    q: 'What is the difference between an AI agent and a chatbot?',
    a: 'A chatbot responds to individual messages and produces text for a human to act on. You are the driver at every step. An AI agent is given a goal and works autonomously to achieve it, planning which steps to take, using tools to take actions in external systems, and completing the workflow without requiring human input at each stage. A chatbot helps you write an email. An AI agent researches the prospect, drafts the email, sends it, tracks whether it was opened, follows up if it was not, and routes replies to your inbox.',
  },
  {
    q: 'What are examples of AI agents?',
    a: 'Examples of commercial AI agents in 2026 include: AI sales agents like {{instantly-ai.name}} and {{apollo-io.name}} that run outbound prospecting; AI customer support agents like {{intercom-fin.name}} and {{zendesk-ai.name}} that resolve routine support tickets without human involvement; AI coding agents like {{cursor.name}} and {{claude-code.name}} that write and review code across entire codebases; AI research agents like {{perplexity-ai.name}} and {{elicit.name}} that search sources and synthesize findings (for work, note that {{perplexity-ai.name}}\'s terms say personal, non-commercial use, so business use belongs on its Enterprise plan); and AI marketing agents like {{jasper.name}} and {{copy-ai.name}} that generate content and run marketing workflows.',
  },
  {
    q: 'How do AI agents work technically?',
    a: 'Every AI agent is built on four components. The reasoning engine, typically a large language model like Claude, GPT, or Gemini, understands the goal and decides which actions to take next. The tools layer connects the agent to external systems: APIs, browsers, databases, and applications it can read from and write to. The memory layer maintains context within a task and across sessions, so the agent can make decisions informed by what it has already done. The reasoning loop repeats the cycle of planning, acting and checking the result, which allows the agent to evaluate its own outputs, detect failures, and retry with corrections without human intervention at each step.',
  },
  {
    q: 'What is the difference between an AI agent and a workflow automation tool like {{zapier.name}}?',
    a: 'A workflow automation tool executes a fixed sequence of steps when triggered. The path is predefined: if X happens, do Y, then Z. It follows fixed rules, including any branches you set, and does not adapt beyond them. An AI agent uses a reasoning engine to decide what to do next based on what it encounters. If it discovers that a step failed, it can try a different approach. If the input is different from what was expected, it can adapt. Classic trigger-based workflows, such as Zaps in {{zapier.name}}, are the right tool for predictable, structured workflows with known inputs and outputs. The line is blurring, since {{zapier.name}} is moving its Agents product into AI by Zapier, an AI step inside the Zap editor. An AI agent is the right tool when the workflow involves variable inputs, judgment calls, or steps that depend on what previous steps found.',
  },
]

export default async function WhatIsAnAIAgentPage() {
  const meta = await getGuideMeta('what-is-an-ai-agent')
  const published = isoDate(meta?.published_at)
  const audited = isoDate(meta?.last_audited_at)
  const updated = updatedLabel(meta?.last_audited_at)

  const supabase = createClient()
  const refs = await buildRefMap(supabase, GUIDE_SLUGS)
  const t = (text: string) => resolveTemplates(text, refs)

  const { count: agentCount } = await supabase
    .from('agents')
    .select('slug', { count: 'exact', head: true })
    .eq('is_active', true)

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    image: 'https://theaiagentindex.com/og-image-2026-11.png',
    headline: GUIDE_TITLE,
    description: GUIDE_DESCRIPTION,
    url: 'https://theaiagentindex.com/resources/guides/what-is-an-ai-agent',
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
    name: 'Types of AI Agents',
    itemListElement: agentTypes.map((type, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: type.name,
      url: 'https://theaiagentindex.com/' + type.slug,
    })),
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />

      {/* Breadcrumb */}
      <div style={{ marginBottom: '0.75rem' }}>
        <Link href="/" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none' }}>Home</Link>
        <span style={{ color: '#D1D5DB', margin: '0 0.5rem' }}>/</span>
        <Link href="/resources/guides" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none' }}>Guides</Link>
        <span style={{ color: '#D1D5DB', margin: '0 0.5rem' }}>/</span>
        <span style={{ fontSize: '0.8125rem', color: '#111827' }}>What is an AI agent?</span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' as const }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Independently Reviewed</span>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#F3F4F6', color: '#374151', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Guide</span>
        <span style={{ fontSize: '0.75rem', color: '#6B7280', padding: '0.25rem 0.75rem', backgroundColor: '#F3F4F6', borderRadius: '9999px' }}>{updated}</span>
      </div>

      <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800, color: '#111827', lineHeight: 1.2, marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
        What is an AI agent?
      </h1>

      {/* Intro */}
      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        An AI agent is software that autonomously takes actions to complete a goal without requiring human input at each step. Unlike a traditional software tool that responds to commands, or an AI assistant that generates text for a human to act on, an AI agent is given a goal and works independently to achieve it. It plans which steps to take, uses external tools to execute those steps, and adapts when it encounters obstacles.
      </p>

      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        The term is used loosely in the market. Everything from a simple chatbot with a few FAQ responses to a fully autonomous software engineer that reviews pull requests gets called an &quot;AI agent.&quot; The meaningful distinction is autonomy: does the system require human direction to move from one step to the next, or does it complete a workflow and report back? That test separates tools that are genuinely agentic from tools that are assistants with agent branding.
      </p>

      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        AI agents are commercially deployable across every major business function in 2026. Sales agents prospect accounts and run outbound sequences without manual input from a rep. Customer support agents resolve routine first-tier tickets autonomously. Coding agents write and review code across entire codebases. Research agents read and synthesize information from many sources and return cited reports. The deployment pattern is consistent: the agent handles the high-volume, repetitive, well-defined work; humans handle the judgment-intensive decisions and the exceptions.
      </p>

      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '2rem' }}>
        This guide explains what AI agents are, how the technology works, how they differ from chatbots and automation workflows, and what the {TYPE_COUNT_WORD} main categories of business AI agents do. It is the foundation for evaluating any specific tool.
      </p>

      <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '3rem' }}>
        <p style={{ fontSize: '0.875rem', color: '#0369A1', lineHeight: 1.6, margin: 0 }}>
          <strong>One sentence definition:</strong> An AI agent is software that perceives its environment, makes decisions, and takes actions autonomously to achieve a defined goal, without a human directing each step.
        </p>
      </div>

      {/* Simple definition */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>The simple definition</h2>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.75, marginBottom: '1rem' }}>
        Traditional software does what you tell it to do, one command at a time. It executes the instruction and waits for the next one. An AI agent does what you ask it to achieve and determines the steps itself.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.75, marginBottom: '1rem' }}>
        Give a traditional tool the task of sending personalized emails to 200 prospects and it waits for you to do each step manually: find the contacts, research each one, write each email, send each one, track each response. Give the same task to an AI sales agent and it identifies the prospects, researches each company, writes personalized emails using that research, sends them on an optimized schedule, monitors replies, follows up with non-responders, and logs every interaction in your CRM. You set the goal and review the results rather than operating each step.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '2.5rem' }}>
        The distinction is not the quality of the AI. Assistants like ChatGPT and Claude are highly capable. The distinction is who drives the process. An assistant helps you work. An agent works while you do something else.
      </p>

      {/* How they work */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>How AI agents work</h2>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        Every AI agent is built on four core components. The sophistication of each determines how capable and reliable the agent is in production. Understanding these components is also useful for evaluating vendor claims. A product that is missing any of the four is more limited than it may appear in a demo.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.875rem', marginBottom: '2.5rem' }}>
        {[
          {
            label: 'Reasoning engine',
            desc: 'A large language model (Claude, GPT, Gemini, or similar) that understands the goal, plans which steps to take, evaluates information it encounters, and decides what action to take next. The model is what gives the agent the ability to handle variable inputs and novel situations rather than following a fixed script. The quality of the reasoning engine determines how well the agent handles ambiguity, how reliably it picks the right tool for each step, and how gracefully it recovers when something goes wrong.',
          },
          {
            label: 'Tools and integrations',
            desc: 'The APIs, databases, browsers, and external applications the agent can call to take actions in the real world. An agent without tools can only produce text. Tools are what allow it to actually do things: search the web, read a CRM, send an email, write to a database, or call any external service. The breadth and depth of the tool set determines the scope of tasks the agent can handle. An agent with only a web search tool cannot update your CRM. An agent with CRM read and write access can both research and log.',
          },
          {
            label: 'Memory',
            desc: 'The ability to maintain context within a task and across sessions. In-context memory holds everything that has happened in the current task so the agent can make decisions informed by prior steps. Session memory persists information across conversations with the same user. Long-term memory stores learned preferences, past outputs, and accumulated knowledge across all interactions. Memory is what separates agents that can improve over time and adapt to the specific context of the organization from those that start fresh on every task as if nothing came before.',
          },
          {
            label: 'Reasoning loop and self-correction',
            desc: 'The cycle of planning, acting and checking the result, repeated until the goal is met. It gives the agent the ability to evaluate its own outputs, detect when a step failed or produced wrong results, and retry with corrections without human intervention. This self-correction is what makes autonomy reliable. Without it, an agent that encounters an unexpected error simply fails. With it, the agent can attempt alternative approaches, notify a human only when it genuinely cannot resolve the issue, and complete the workflow autonomously for the cases that fall within its capability envelope.',
          },
        ].map((item) => (
          <div key={item.label} style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem 1.5rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', marginBottom: '0.5rem' }}>{item.label}</h3>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.7, margin: 0 }}>{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Comparison table */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>AI agent vs chatbot vs automation</h2>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        All three terms appear in vendor marketing but describe fundamentally different capability levels. The distinction matters when evaluating tools. Many products marketed as AI agents are actually chatbots or automation workflows with more sophisticated interfaces.
      </p>
      <div style={{ overflowX: 'auto' as const, marginBottom: '2.5rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' as const, fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F9FAFB' }}>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left' as const, fontWeight: 600, color: '#374151', borderBottom: '1px solid #E5E7EB', width: '22%' }}></th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left' as const, fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Chatbot</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left' as const, fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Automation</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left' as const, fontWeight: 600, color: '#2563EB', borderBottom: '1px solid #E5E7EB' }}>AI Agent</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Driven by', 'User messages', 'Predefined triggers', 'Goals and reasoning'],
              ['Decision making', 'Responds to input', 'Follows fixed rules', 'Plans and adapts'],
              ['Multi-step tasks', 'No', 'Limited to fixed sequences', 'Yes, with variable paths'],
              ['Handles exceptions', 'No', 'Only with rules you set', 'Yes, with self-correction'],
              ['Improves over time', 'No', 'No', 'Can, with long-term memory and feedback'],
              ['Human required', 'At every step', 'Only on predefined exceptions', 'Only when goal requires judgment'],
            ].map(([aspect, chatbot, automation, agent], i) => (
              <tr key={aspect} style={{ borderBottom: '1px solid #F3F4F6', backgroundColor: i % 2 === 0 ? 'white' : '#FAFAFA' }}>
                <td style={{ padding: '0.75rem 1rem', color: '#374151', fontWeight: 600, fontSize: '0.8125rem' }}>{aspect}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#4B5563' }}>{chatbot}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#4B5563' }}>{automation}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#2563EB', fontWeight: 500 }}>{agent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Types */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>Types of AI agents</h2>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        Commercial AI agents in 2026 are organized here around {TYPE_COUNT_WORD} business functions. Each category has distinct capability requirements, integration patterns, and evaluation criteria. The index has a category page for each one.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.875rem', marginBottom: '3rem' }}>
        {agentTypes.map((type) => (
          <div key={type.slug} style={{ backgroundColor: 'white', borderRadius: '0.875rem', border: '1px solid #E5E7EB', padding: '1.25rem 1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
              <Link href={'/' + type.slug} style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', textDecoration: 'none' }}>{type.name}</Link>
              <Link href={'/' + type.slug} style={{ fontSize: '0.8125rem', color: '#2563EB', fontWeight: 500, textDecoration: 'none', flexShrink: 0, marginLeft: '1rem' }}>Browse agents &#x2192;</Link>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.7, marginBottom: '0.5rem' }}>{t(type.description)}</p>
            <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: 0 }}>Examples: {type.examples.map((s, i) => (<span key={s}>{i > 0 ? ', ' : ''}<A s={s} r={refs} /></span>))}</p>
          </div>
        ))}
      </div>

      {/* FAQs */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '1.25rem', marginTop: '2.5rem' }}>Frequently asked questions</h2>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '1rem', marginBottom: '3rem' }}>
        {faqItems.map(({ q, a }) => (
          <div key={t(q)} style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1.25rem 1.5rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', marginBottom: '0.5rem' }}>{t(q)}</h3>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.75, margin: 0 }}>{t(a)}</p>
          </div>
        ))}
      </div>

      {/* Related */}
      <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <Link href="/" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Browse AI agents</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>{agentCount ?? 0}+ agents indexed &#x2192;</p>
        </Link>
        <Link href="/resources/guides/ai-agent-vs-ai-assistant" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Agent vs assistant</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Key differences &#x2192;</p>
        </Link>
        <Link href="/resources/guides/how-to-evaluate-an-ai-agent" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>How to evaluate an agent</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Buying framework &#x2192;</p>
        </Link>
        <Link href="/stacks" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Agent stacks</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Multi-agent workflows &#x2192;</p>
        </Link>
      </div>

      <p style={{ fontSize: '0.875rem', color: '#9CA3AF', lineHeight: 1.6 }}>
        All agents listed on The AI Agent Index are editorially reviewed. See our <Link href="/methodology" style={{ color: '#6B7280' }}>editorial methodology</Link>.
      </p>

      <div style={{ marginBottom: '2rem' }}>
        <NewsletterSignup sourcePage="guide-what-is-an-ai-agent" sourceType="guide" />
      </div>

      <GuideCitations slug="what-is-an-ai-agent" table="guides" />
    </div>
  )
}
import { createClient } from '@/lib/supabase'
import { EDITOR_PERSON } from '@/lib/editor'
import Link from 'next/link'
import type { Metadata } from 'next'
import GuideCitations from '@/components/GuideCitations'
import NewsletterSignup from '@/components/NewsletterSignup'
import { getGuideMeta, guideMetadata, guideYear, isoDate, updatedLabel } from '@/lib/guideMeta'
import { buildRefMap, resolveTemplates, type RefMap } from '@/lib/templates'

// Agent names in this guide's prose and FAQ come from the database, not from this file.
// GUIDE_SLUGS lists every agent the prose names. A name that is renamed in the database
// updates here automatically. A slug that does not exist renders its raw template, loudly.
const GUIDE_SLUGS = ['beam-ai', 'make', 'mastra', 'mindra', 'relevance-ai', 'zapier']

const AGENT_LINK_STYLE = { color: '#2563EB', textDecoration: 'none', fontWeight: 500 }

function A({ s, r }: { s: string; r: RefMap }) {
  const ref = r[s]
  if (!ref || !ref.name) return <>{'{{' + s + '.name}}'}</>
  if (ref.is_active === false) return <>{ref.name}</>
  return <Link href={'/agents/' + s} style={AGENT_LINK_STYLE}>{ref.name}</Link>
}

export const dynamic = 'force-dynamic'

const baseMetadata: Metadata = {
  title: 'Multi-Agent Orchestration Guide (2026)',
  description: '3 orchestration patterns, frameworks compared, and when single-agent beats multi-agent. Error propagation fixes and cost controls included.',
  openGraph: {
    images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: 'Multi-Agent Orchestration Guide (2026)',
    description: '3 orchestration patterns, frameworks compared, and when single-agent beats multi-agent. Error propagation fixes and cost controls included.',
    url: 'https://theaiagentindex.com/resources/guides/multi-agent-orchestration',
    type: 'article',
    siteName: 'The AI Agent Index',
  },
  twitter: {
    card: 'summary_large_image',
    images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    title: 'Multi-Agent Orchestration Guide (2026)',
    description: '3 orchestration patterns, frameworks compared, and when single-agent beats multi-agent. Independently researched.',
  },
  alternates: {
    canonical: 'https://theaiagentindex.com/resources/guides/multi-agent-orchestration',
  },
}

// The year in the titles follows the guide's last audit.
export async function generateMetadata(): Promise<Metadata> {
  return guideMetadata('multi-agent-orchestration', baseMetadata)
}

export default async function MultiAgentOrchestrationPage() {
  const meta = await getGuideMeta('multi-agent-orchestration')
  const published = isoDate(meta?.published_at)
  const audited = isoDate(meta?.last_audited_at)
  const updated = updatedLabel(meta?.last_audited_at)
  const yr = guideYear(meta)

  const supabase = createClient()
  const refs = await buildRefMap(supabase, GUIDE_SLUGS)
  const t = (text: string) => resolveTemplates(text, refs)

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    image: 'https://theaiagentindex.com/og-image-2026-11.png',
    headline: yr('Multi-Agent Orchestration Guide (2026)'),
    description: '3 orchestration patterns, frameworks compared, and when single-agent beats multi-agent. Error propagation fixes and cost controls included.',
    url: 'https://theaiagentindex.com/resources/guides/multi-agent-orchestration',
    ...(published ? { datePublished: published } : {}),
    ...(audited ? { dateModified: audited } : {}),
    author: EDITOR_PERSON,
    publisher: { '@type': 'Organization', name: 'The AI Agent Index', url: 'https://theaiagentindex.com' },
  }

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is multi-agent orchestration?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('Multi-agent orchestration is the practice of coordinating multiple AI agents to work together on a shared goal, each handling a specific subtask and passing outputs to the next agent in a pipeline or parallel workflow. An orchestrator manages the coordination, sequencing, and error handling between agents. The pattern is used when a task is too complex, too long, or too specialized to be handled reliably by a single agent alone.'),
        },
      },
      {
        '@type': 'Question',
        name: 'What is the difference between sequential and parallel multi-agent orchestration?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('Sequential orchestration runs agents one after another where each output becomes the next input. The output of the research agent feeds the drafting agent, which feeds the editing agent. Parallel orchestration runs multiple agents simultaneously on independent subtasks and merges their outputs. Three competitor analysis agents run at the same time, with a synthesis agent combining the results. Sequential is simpler and more reliable. Parallel is faster when subtasks are genuinely independent but introduces more complexity in the aggregation and error handling logic.'),
        },
      },
      {
        '@type': 'Question',
        name: 'What frameworks are used for multi-agent orchestration in 2026?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('Common open-source frameworks in 2026 include LangGraph for complex stateful workflows requiring fine-grained control, CrewAI for role-based agent teams with a more intuitive interface, the OpenAI Agents SDK, the production-ready successor to OpenAI\'s experimental Swarm, for lightweight agent handoffs, and {{mastra.name}}, an open-source TypeScript framework with a hosted platform with paid tiers. Microsoft\'s AutoGen, built for conversational multi-agent systems, is now archived and no longer maintained, and Microsoft points new users to Microsoft Agent Framework. For non-engineering teams, {{make.name}} and {{zapier.name}} offer visual workflow builders that cover many common automation use cases without requiring code, and both also offer agent products. The Model Context Protocol (MCP) is increasingly used as the integration layer between agents and the tools they use, standardizing how agents connect to external tools and data. Framework choice should follow team capability and use case complexity rather than technical novelty.'),
        },
      },
      {
        '@type': 'Question',
        name: 'When should you use multi-agent instead of a single agent?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('Use multi-agent when the workflow requires more context than a single agent can hold in one conversation, when different subtasks benefit from meaningfully different specialization or model configurations, or when parallel execution would reduce time to completion for time-sensitive workflows. Do not use multi-agent simply because the task is complex. A single well-prompted agent with good tools handles most complex tasks more reliably and cheaply than a multi-agent system. Add agents only when you have hit a concrete limitation of a single-agent approach.'),
        },
      },
      {
        '@type': 'Question',
        name: 'What is the biggest risk of multi-agent systems in production?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t('Error propagation is the primary production failure mode. A slightly wrong output from agent one gets amplified by agent two, and by agent four the chain has degraded significantly. The fix is output validation between every step: checking that each agent produced an acceptable output before passing it forward, not just checking the final result. Cost multiplication is the secondary risk. Each agent call adds latency and API cost, and a four-agent pipeline that encounters errors and retries can cost several times more than expected. Both risks are manageable with proper design but are easy to underestimate for teams new to multi-agent systems.'),
        },
      },
    ],
  }

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Multi-Agent Orchestration Patterns',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Sequential Orchestration' },
      { '@type': 'ListItem', position: 2, name: 'Parallel Orchestration' },
      { '@type': 'ListItem', position: 3, name: 'Hierarchical Orchestration' },
    ],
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
        <span style={{ fontSize: '0.8125rem', color: '#111827' }}>Multi-agent orchestration</span>
      </div>

      {/* Header */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' as const }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Independently Reviewed</span>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#F3F4F6', color: '#374151', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Guide</span>
        <span style={{ fontSize: '0.75rem', color: '#6B7280', padding: '0.25rem 0.75rem', backgroundColor: '#F3F4F6', borderRadius: '9999px' }}>{updated}</span>
      </div>

      <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800, color: '#111827', lineHeight: 1.2, marginBottom: '1.5rem', letterSpacing: '-0.02em' }}>
        {yr('Multi-agent orchestration: how it works in practice (2026)')}
      </h1>

      {/* Intro */}
      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        Multi-agent orchestration coordinates multiple AI agents to work together on a shared goal. Each agent handles a specific subtask, passes outputs to the next agent, and is managed by an orchestrator that sequences the work and handles failures. Anthropic&apos;s December 2024 post <em>Building effective agents</em> describes this as the orchestrator-workers workflow: &quot;a central LLM dynamically breaks down tasks, delegates them to worker LLMs, and synthesizes their results.&quot; Anthropic says it is well-suited to complex tasks where you cannot predict in advance which subtasks will be needed. Anthropic files this pattern under workflows and uses &quot;agent&quot; for systems where the LLM directs its own process. This guide uses &quot;agent&quot; more loosely, for any specialized LLM worker in the system.
      </p>

      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        Multi-agent systems are genuinely useful for the right problems. They are also frequently over-engineered. Teams reach for them because they sound sophisticated, when a single well-built agent would produce better results at lower cost and complexity. Before designing a multi-agent system, the most important question is whether you have actually hit the limitations of a single agent. Many teams have not.
      </p>

      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        The cases where multi-agent architecture is the right answer are specific: workflows that genuinely exceed a single context window, tasks where different subtasks require meaningfully different model capabilities or system prompts, and scenarios where parallel execution of independent subtasks would produce a material reduction in processing time. Outside those cases, a single agent with the right tools is simpler, cheaper, and more reliable.
      </p>

      <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '2rem' }}>
        This guide covers three common orchestration patterns, how each one works, the frameworks available and when to use them, the failure modes that affect multi-agent systems specifically, and a clear framework for deciding whether your use case actually requires multiple agents.
      </p>

      <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '3rem' }}>
        <p style={{ fontSize: '0.875rem', color: '#0369A1', lineHeight: 1.6, margin: 0 }}>
          <strong>One sentence definition:</strong> Multi-agent orchestration is the practice of coordinating multiple specialized AI agents to complete workflows that no single agent could handle alone, either because the task exceeds one context window, benefits from specialization, or requires parallel execution.
        </p>
      </div>

      {/* Task decomposition */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>The core concept: task decomposition</h2>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
        The foundation of every multi-agent system is task decomposition: breaking a complex workflow into discrete subtasks, each of which can be assigned to a specialized agent optimized for that function. An orchestrator agent coordinates the sequence, passes context between agents, and handles errors or exceptions when individual agents fail or produce unacceptable outputs.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
        The key design decision is the granularity of decomposition. Too coarse and you have not gained anything over a single agent. Too granular and you have created a system with so many handoffs that error propagation becomes the dominant cost. The right decomposition maps to natural boundaries in the workflow, where the inputs, outputs, and required capabilities genuinely differ between steps.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1.5rem' }}>
        A concrete example: a due diligence task where one agent gathers filings, a second analyzes the financials and a third drafts the memo for a person to review maps cleanly to three agents. Each step has distinct inputs, distinct outputs, and benefits from a different system prompt and toolset. That is the right level of decomposition. Breaking &quot;draft the memo&quot; into &quot;draft the summary&quot; and &quot;draft the body&quot; as separate agents would be over-engineering with no meaningful benefit.
      </p>

      {/* Three patterns */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '1rem', marginTop: '2.5rem' }}>Three common orchestration patterns</h2>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '1rem', marginBottom: '2rem' }}>
        {[
          {
            name: 'Sequential orchestration',
            tag: 'Simplest',
            tagColor: '#059669',
            desc: 'Agents operate one after another in a fixed pipeline. The output of Agent A becomes the input of Agent B. Each step depends on the previous one, so the pipeline is linear and order-dependent. This is the simplest pattern to build, debug, and monitor. There is a clear data flow and a clear point of failure when something goes wrong.',
            example: 'Research agent &#x2192; Summary agent &#x2192; Formatting agent &#x2192; Publishing agent',
            usedFor: 'Content workflows, research pipelines, report generation, document processing, data enrichment chains.',
          },
          {
            name: 'Parallel orchestration',
            tag: 'Faster',
            tagColor: '#2563EB',
            desc: 'Multiple agents run simultaneously on independent subtasks and their outputs are merged by an aggregator. This is the right pattern when subtasks are genuinely independent, meaning the output of one agent does not affect the input of another. The aggregation step is the hardest part of this pattern, and it tends to fail when output formats are inconsistent.',
            example: 'Competitor A agent + Competitor B agent + Competitor C agent &#x2192; Synthesis agent',
            usedFor: 'Competitive intelligence, market research across multiple sources, parallel data extraction, simultaneous content variations.',
          },
          {
            name: 'Hierarchical orchestration',
            tag: 'Flexible',
            tagColor: '#7C3AED',
            desc: 'A manager agent delegates tasks to worker agents, evaluates their outputs, and decides whether to accept, retry, or escalate. This is the most complex of the three patterns, and the closest to how human teams operate. The manager agent needs to be capable enough to reliably evaluate worker outputs, which typically means using a more capable (and more expensive) model for the orchestrator than for the workers.',
            example: 'Manager agent &#x2192; Worker agents &#x2192; Manager evaluates &#x2192; Accept or retry',
            usedFor: 'Complex workflows with variable paths, quality control loops, tasks requiring judgment about output acceptability, agentic coding and research.',
          },
        ].map((pattern) => (
          <div key={pattern.name} style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.875rem', overflow: 'hidden' }}>
            <div style={{ backgroundColor: '#F9FAFB', padding: '1rem 1.25rem', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', margin: 0 }}>{pattern.name}</h3>
              <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: 'white', backgroundColor: pattern.tagColor, borderRadius: '9999px', padding: '0.125rem 0.5rem' }}>{pattern.tag}</span>
            </div>
            <div style={{ padding: '1.25rem' }}>
              <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.7, marginBottom: '0.875rem' }}>{pattern.desc}</p>
              <p style={{ fontSize: '0.8125rem', color: '#6B7280', fontFamily: 'monospace', backgroundColor: '#F9FAFB', padding: '0.5rem 0.75rem', borderRadius: '0.375rem', marginBottom: '0.75rem' }} dangerouslySetInnerHTML={{ __html: pattern.example }} />
              <p style={{ fontSize: '0.8125rem', color: '#374151', lineHeight: 1.6, margin: 0 }}><strong>Used for:</strong> {pattern.usedFor}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Frameworks */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>{yr('Framework comparison (2026)')}</h2>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        Framework choice should follow team capability and use case complexity. The most capable framework is not always the right one. Teams that over-engineer with LangGraph when <A s="zapier" r={refs} /> would have been sufficient waste weeks of engineering time for minimal additional capability. Start with the simplest tool that handles your use case, and move up the stack only when you hit concrete limitations. The Model Context Protocol (MCP) is increasingly used as the integration layer between agents and the tools they use, standardizing how agents connect to external tools and reducing the custom integration code required at each step.
      </p>
      <div style={{ overflowX: 'auto', marginBottom: '2rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F9FAFB' }}>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Framework</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Best for</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Technical level</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Open source</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['LangGraph', 'Complex stateful workflows needing fine-grained control', 'High', 'Yes'],
              ['CrewAI', 'Role-based agent teams with intuitive configuration', 'Medium', 'Yes'],
              ['AutoGen (Microsoft)', 'Conversational multi-agent systems (archived and no longer maintained, with no bug or security fixes; Microsoft recommends Microsoft Agent Framework for new projects)', 'Medium', 'Yes'],
              ['Microsoft Agent Framework', 'Agent systems from prototype to production in .NET and Python; Microsoft calls it the successor to AutoGen', 'Medium', 'Yes'],
              ['OpenAI Agents SDK (successor to Swarm)', 'Lightweight agent handoffs and routing', 'Medium', 'Yes'],
              ['{{mastra.name}}', 'Agents and workflows in TypeScript; open-source framework with a hosted platform with paid tiers', 'Medium', 'Yes'],
              ['{{make.name}} / {{zapier.name}}', 'No-code visual workflows (both also offer agent products)', 'Low', 'No'],
            ].map(([framework, bestFor, level, oss]) => (
              <tr key={t(framework)} style={{ borderBottom: '1px solid #F3F4F6' }}>
                <td style={{ padding: '0.75rem 1rem', color: '#111827', fontWeight: 600 }}>{t(framework)}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#4B5563' }}>{t(bestFor)}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#4B5563' }}>{level}</td>
                <td style={{ padding: '0.75rem 1rem', color: oss === 'Yes' ? '#059669' : '#6B7280', fontWeight: 500 }}>{oss}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ fontSize: '1rem', color: '#374151', lineHeight: 1.75, marginTop: '1.25rem', marginBottom: '1.25rem' }}>
        If you would rather buy a product than assemble a framework, the index lists platforms under multi-agent orchestration, including <A s="relevance-ai" r={refs} />, <A s="mindra" r={refs} /> and <A s="beam-ai" r={refs} />. The index also lists <A s="mastra" r={refs} />, the open-source framework in the table above, which also has a hosted platform with paid tiers.
      </p>

      {/* Reliability */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>The biggest challenge: reliability and error propagation</h2>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
        Error propagation is the primary failure mode of multi-agent systems in production. Agent one produces a slightly wrong output. Agent two amplifies it. By agent four the chain has degraded significantly. In a multi-agent pipeline, the failure can propagate through several steps before it produces an output that is obviously wrong, by which point significant compute cost has already been spent.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        The fix is validation between every step, not just at the end of the chain. Each agent&apos;s output should be checked against an expected format and quality bar before being passed to the next agent. This adds latency and complexity but is non-negotiable for production reliability. A pipeline that checks at the end only is a pipeline that produces expensive garbage at scale.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        Cost multiplication is the secondary risk. Each agent call adds API cost and latency. A four-agent pipeline where one agent fails and triggers retries can cost several times what a clean run costs. Without per-pipeline cost caps and alerting, a misbehaving multi-agent workflow can produce significant unexpected spend before anyone notices. Build cost controls into the system from the start, not as an afterthought.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.75rem', marginBottom: '2rem' }}>
        {[
          { label: 'Output validation between steps', desc: 'Validate each agent output against expected format and quality criteria before passing it to the next step. Reject and retry outputs that fail checks rather than propagating them forward.' },
          { label: 'Fallback logic at each step', desc: 'Define what happens when an agent fails. Options include retry with a modified prompt, skip the step with a default value, or escalate to a human. Every step needs an explicit failure path.' },
          { label: 'Human-in-the-loop for consequential actions', desc: 'For any action that is difficult to reverse (sending an email, publishing content, executing a transaction, modifying a record), require human approval before the agent proceeds. Configure this at the pipeline level, not inside individual agents.' },
          { label: 'Per-pipeline observability and cost caps', desc: 'Log every agent input, output, decision, and cost. Without full visibility into what each agent produced, debugging failures is nearly impossible. Per-pipeline cost caps with hard stops prevent runaway spend on misbehaving workflows.' },
        ].map((item) => (
          <div key={item.label} style={{ backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '0.875rem', color: '#111827', marginBottom: '0.375rem' }}>{item.label}</h3>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.7, margin: 0 }}>{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Single vs multi */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '2.5rem' }}>Single agent vs multi-agent: when to use each</h2>
      <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1.25rem' }}>
        The default should always be a single agent. Multi-agent adds complexity, cost, and failure surface area. Only add a second agent when you have hit a concrete limitation of the single-agent approach, not in anticipation of limitations you expect to encounter.
      </p>
      <div style={{ overflowX: 'auto', marginBottom: '2rem' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F9FAFB' }}>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Use single agent when</th>
              <th style={{ padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, color: '#111827', borderBottom: '1px solid #E5E7EB' }}>Use multi-agent when</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Task fits in one context window', 'Workflow genuinely exceeds one context window'],
              ['Steps are sequential and simple', 'Subtasks require meaningfully different specialization'],
              ['Low cost and simplicity are top priority', 'Parallel execution would materially reduce time'],
              ['You want low setup and upkeep', 'Different steps need different model capabilities'],
              ['You haven\'t hit single-agent limitations yet', 'You have a concrete single-agent limitation to solve'],
            ].map(([single, multi], i) => (
              <tr key={i} style={{ borderBottom: '1px solid #F3F4F6' }}>
                <td style={{ padding: '0.75rem 1rem', color: '#4B5563' }}>{single}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#2563EB', fontWeight: 500 }}>{multi}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* FAQs */}
      <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '1.25rem', marginTop: '2.5rem' }}>Frequently asked questions</h2>
      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '1rem', marginBottom: '2.5rem' }}>
        {faqLd.mainEntity.map(({ name, acceptedAnswer }) => (
          <div key={name} style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1.25rem 1.5rem' }}>
            <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', marginBottom: '0.5rem' }}>{name}</h3>
            <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.75, margin: 0 }}>{acceptedAnswer.text}</p>
          </div>
        ))}
      </div>

      {/* Related */}
      <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <Link href="/resources/guides/how-to-build-an-ai-agent" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>How to build an AI agent</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Start with a single agent &#x2192;</p>
        </Link>
        <Link href="/ai-coding-agents" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>AI coding agents</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Tools that build agents &#x2192;</p>
        </Link>
        <Link href="/resources/guides/what-is-an-ai-agent" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>What is an AI agent?</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Start with the basics &#x2192;</p>
        </Link>
        <Link href="/stacks" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Agent stacks</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>Real multi-agent workflows &#x2192;</p>
        </Link>
      </div>

      <p style={{ fontSize: '0.875rem', color: '#9CA3AF', lineHeight: 1.6 }}>
        Agents linked from this guide are reviewed by The AI Agent Index; LangGraph, CrewAI, AutoGen, the OpenAI Agents SDK and Microsoft Agent Framework are open-source frameworks we describe but do not list. See our <Link href="/methodology" style={{ color: '#6B7280' }}>editorial methodology</Link>.
      </p>

      <div style={{ marginBottom: '2rem' }}>
        <NewsletterSignup sourcePage="guide-multi-agent-orchestration" sourceType="guide" />
      </div>

      <GuideCitations slug="multi-agent-orchestration" table="guides" />
    </div>
  )
}
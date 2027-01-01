import { createClient } from '@/lib/supabase'
import { EDITOR_PERSON } from '@/lib/editor'
import Link from 'next/link'
import type { Metadata } from 'next'
import GuideCitations from '@/components/GuideCitations'
import NewsletterSignup from '@/components/NewsletterSignup'
import { getGuideMeta, guideMetadata, guideYear, isoDate, updatedLabel } from '@/lib/guideMeta'
import GuideAgentList from '@/components/GuideAgentList'
import { getGuideGroups, type GuideGroup } from '@/lib/guideAgents'
import { buildRefMap, resolveTemplates, type RefMap } from '@/lib/templates'

// Agent names in this guide's prose and FAQ come from the database, not from this file.
// GUIDE_SLUGS lists every agent the prose names. A name that is renamed in the database
// updates here automatically. A slug that does not exist renders its raw template, loudly.
const GUIDE_SLUGS = ['akiflow', 'bardeen', 'beam-ai', 'botpress', 'browse-ai', 'browser-use', 'composio', 'fathom', 'fireflies-ai', 'granola', 'lindy', 'make', 'mastra', 'microsoft-copilot-studio', 'motion', 'n8n', 'reclaim-ai', 'relevance-ai', 'shadow', 'skyvern', 'tines', 'tldv', 'torq', 'voiceflow', 'workato', 'zapier']

// The agents this guide lists, in this order, under the guide's four types.
// Chosen by hand (Heather, 2026-10-29) - never by tag. Order is editorial, not a ranking.
const GUIDE_GROUPS: GuideGroup[] = [
  {
    heading: 'No-code workflow platforms',
    intro: 'Visual builders that connect apps through pre-built connectors, from simple team automations to enterprise integration run by IT.',
    slugs: ['zapier', 'make', 'workato', 'tines', 'microsoft-copilot-studio'],
  },
  {
    heading: 'Developer-first tools',
    intro: 'Platforms and frameworks for engineering teams that want control over logic, data and hosting.',
    slugs: ['n8n', 'mastra', 'composio'],
  },
  {
    heading: 'AI-first agent platforms',
    intro: 'Platforms built around agents that decide what to do next inside a workflow, rather than only moving data between steps.',
    slugs: ['lindy', 'beam-ai', 'relevance-ai'],
  },
  {
    heading: 'Browser automation',
    intro: 'Tools that work directly on websites, including sites with no API.',
    slugs: ['bardeen', 'skyvern', 'browse-ai', 'browser-use'],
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

const baseMetadata: Metadata = {
  title: 'Best AI Workflow Agents: 4 Types Compared (2026)',
  description: 'No-code, developer-first, AI-first and browser automation agents compared, from Zapier and Make.com to n8n, Lindy and Skyvern. Independently researched.',
  openGraph: {
    images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: 'Best AI Workflow Agents: 4 Types Compared (2026)',
    description: 'No-code, developer-first, AI-first and browser automation agents compared, from Zapier and Make.com to n8n, Lindy and Skyvern. Independently researched.',
    url: 'https://theaiagentindex.com/resources/guides/best-ai-workflow-agents',
    type: 'article',
    siteName: 'The AI Agent Index',
  },
  twitter: {
    card: 'summary_large_image',
    images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    title: 'Best AI Workflow Agents: 4 Types Compared (2026)',
    description: 'No-code, developer-first, AI-first and browser automation agents compared, from Zapier and Make.com to n8n, Lindy and Skyvern. Independently researched.',
  },
  alternates: { canonical: 'https://theaiagentindex.com/resources/guides/best-ai-workflow-agents' },
}

// The year in the titles follows the guide's last audit.
export async function generateMetadata(): Promise<Metadata> {
  return guideMetadata('best-ai-workflow-agents', baseMetadata)
}

export default async function WorkflowAgentsGuidePage() {
  const meta = await getGuideMeta('best-ai-workflow-agents')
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
      headline: yr('Best AI Workflow Agents: 4 Types Compared (2026)'),
      description: 'No-code, developer-first, AI-first and browser automation agents compared, from Zapier and Make.com to n8n, Lindy and Skyvern.',
      url: 'https://theaiagentindex.com/resources/guides/best-ai-workflow-agents',
      ...(published ? { datePublished: published } : {}),
      ...(audited ? { dateModified: audited } : {}),
      author: EDITOR_PERSON,
      publisher: { '@type': 'Organization', name: 'The AI Agent Index', url: 'https://theaiagentindex.com' },
    }

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: yr('Best AI Workflow Agents (2026)'),
    numberOfItems: listed.length,
    itemListElement: listed.map((agent, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'SoftwareApplication',
        name: agent.name,
        description: agent.short_description,
        url: `https://theaiagentindex.com/agents/${agent.slug}`,
      }
    }))
  }

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'What is the best AI agent for workflow automation?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("It depends on who will build and run the workflows. {{zapier.name}} suits non-technical teams that need broad app coverage, connecting {{zapier.integration_count}} apps. {{make.name}} suits complex multi-step logic and data transformation without code. {{n8n.name}} suits developer teams that want a fair-code platform they can self-host. {{lindy.name}} and {{beam-ai.name}} suit teams that want AI-first agents that make decisions inside a workflow rather than only moving data between steps.")
        }
      },
      {
        '@type': 'Question',
        name: 'What is the difference between no-code workflow platforms and autonomous AI agents?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("Classic no-code workflows in {{zapier.name}} and {{make.name}} follow fixed trigger-based logic: when X happens, do Y. AI agents make conditional decisions, handle exceptions, and choose between workflow paths based on content and context rather than predefined rules. The line is blurring: Zapier now offers AI by Zapier, which is replacing Zapier Agents, and Make offers Make AI Agents, while AI-first platforms like {{lindy.name}} and {{beam-ai.name}} are built around agents from the start.")
        }
      },
      {
        '@type': 'Question',
        name: 'Which workflow automation tool is best for non-technical teams?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("{{zapier.name}} suits non-technical teams, connecting {{zapier.integration_count}} apps with pre-built templates that cover many common workflows. {{make.name}} suits workflows that need more complex conditional branching or data transformation without writing code. Both support visual workflow building without engineering involvement.")
        }
      },
      {
        '@type': 'Question',
        name: 'Which workflow automation tool is best for developers?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("{{n8n.name}} is a fair-code automation platform that developers can self-host, with full control over logic and data flow. {{mastra.name}} is an open-source TypeScript framework for multi-agent workflows with built-in memory and tool integration. {{composio.name}} connects AI agents to {{composio.integration_count}} toolkits through its MCP Gateway, SDKs and CLI.")
        }
      },
      {
        '@type': 'Question',
        name: 'How does pricing work for AI workflow automation tools?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("Pricing models vary across the category. {{zapier.name}} meters tasks, and an AI step can use more than one task depending on the model tier. {{make.name}} meters credits, with each module action counting as one credit. Flat monthly pricing is predictable but may include usage caps. Usage-based pricing offers flexibility but requires monitoring. Calculate your expected monthly task count before committing to a plan. The self-hosted Community Edition of {{n8n.name}} is free, though teams pay for the infrastructure and engineering time to run it.")
        }
      },
      {
        '@type': 'Question',
        name: 'What happens when an AI workflow step or data connection fails?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("Most workflow platforms alert you and let you retry. {{zapier.name}} emails your account address when a Zap errors, by default, and on the Pro plan or higher its Autoreplay setting retries steps that fail because of temporary errors or downtime. {{make.name}} emails you by default when an error stops a scenario or when it switches a scenario off after repeated errors, and its Retry error handler can hold a failed run for an automatic or manual retry. In {{n8n.name}}, each workflow can name an error workflow that runs when an execution fails, for example to send an email or Slack alert.")
        }
      },
      {
        '@type': 'Question',
        name: 'What is browser automation and when do I need it?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: t("Browser automation tools like {{bardeen.name}}, {{skyvern.name}}, {{browse-ai.name}} and {{browser-use.name}} handle tasks on the web that traditional API-based tools cannot reach. They work on web pages directly: some extract data on a schedule, and others fill forms and navigate interfaces the way a person would. Use browser automation when a tool does not have an API, when data needs to be extracted from a website on a schedule, or when a workflow requires interacting with a web application that does not offer programmatic access. Before you automate a site, check its terms of use and whether the pages hold personal data.")
        }
      },
    ]
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      <div style={{ marginBottom: '0.75rem' }}>
        <Link href="/" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none' }}>Home</Link>
        <span style={{ color: '#D1D5DB', margin: '0 0.5rem' }}>/</span>
        <Link href="/resources/guides" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none' }}>Guides</Link>
        <span style={{ color: '#D1D5DB', margin: '0 0.5rem' }}>/</span>
        <span style={{ fontSize: '0.8125rem', color: '#111827' }}>Best AI Agents for Workflow Automation</span>
      </div>

      {/* Header pills */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' as const }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Independently Reviewed</span>
        <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Guide</span>
        {updated && (
          <span style={{ fontSize: '0.75rem', color: '#6B7280', padding: '0.25rem 0.75rem', backgroundColor: '#F3F4F6', borderRadius: '9999px' }}>{updated}</span>
        )}
      </div>

      <h1 style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800, color: '#111827', lineHeight: 1.2, marginBottom: '1rem', letterSpacing: '-0.02em' }}>
        {yr('Best AI Agents for Workflow Automation (2026)')}
      </h1>

      <p style={{ fontSize: '1.0625rem', color: '#4B5563', lineHeight: 1.7, marginBottom: '0.75rem' }}>
        The best AI workflow agent depends on who builds the workflows and how much the AI should decide on its own. No-code platforms such as <A s="zapier" r={refs} /> and <A s="make" r={refs} /> suit non-technical teams, <A s="n8n" r={refs} /> and <A s="mastra" r={refs} /> suit developers who want control over logic and hosting, <A s="lindy" r={refs} />, <A s="beam-ai" r={refs} /> and <A s="relevance-ai" r={refs} /> suit teams that want an agent to make decisions inside the work, and browser tools such as <A s="skyvern" r={refs} /> and <A s="browse-ai" r={refs} /> handle websites with no API. McKinsey&apos;s State of AI in 2026 survey found that 56 percent of respondents say their organizations use AI in three or more business functions, up from 51 percent a year earlier. This guide covers {listed.length} AI agents for workflow automation, grouped into four types: no-code workflow platforms, developer-first tools, AI-first agent platforms and browser automation.
      </p>
      <p style={{ fontSize: '0.9375rem', color: '#6B7280', lineHeight: 1.7, marginBottom: '1rem' }}>
        Workflow automation agents connect your tools, execute multi-step processes, and make decisions without manual intervention at each step. The category ranges from no-code platforms like <A s="zapier" r={refs} /> and <A s="make" r={refs} /> that connect thousands of apps, to AI-first agent platforms like <A s="lindy" r={refs} />, an AI teammate that works from Slack, email and iMessage, and <A s="beam-ai" r={refs} />, which runs operational processes and pauses for human approval on critical steps, to developer-first tools like <A s="n8n" r={refs} />, a fair-code platform teams can self-host, and <A s="mastra" r={refs} />, an open-source TypeScript framework for building agents.
      </p>

      <div style={{ backgroundColor: '#F0F9FF', border: '1px solid #BAE6FD', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '2rem' }}>
        <p style={{ fontSize: '0.875rem', color: '#0369A1', lineHeight: 1.6, margin: 0 }}>
          <strong>New to AI agents?</strong> Read our structured definition: <Link href="/resources/guides/what-is-an-ai-agent" style={{ color: '#2563EB' }}>What is an AI Agent?</Link> covering how they work, how they differ from standard automation, and what to look for when evaluating them.
        </p>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' as const, marginBottom: '2.5rem' }}>
        <Link href="/integrations/slack" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', backgroundColor: '#F9FAFB', padding: '0.375rem 0.875rem', borderRadius: '9999px', border: '1px solid #E5E7EB' }}>Slack integrations &#x2192;</Link>
        <Link href="/integrations/hubspot" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', backgroundColor: '#F9FAFB', padding: '0.375rem 0.875rem', borderRadius: '9999px', border: '1px solid #E5E7EB' }}>HubSpot integrations &#x2192;</Link>
        <Link href="/integrations/salesforce" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', backgroundColor: '#F9FAFB', padding: '0.375rem 0.875rem', borderRadius: '9999px', border: '1px solid #E5E7EB' }}>Salesforce integrations &#x2192;</Link>
        <Link href="/integrations/gmail" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', backgroundColor: '#F9FAFB', padding: '0.375rem 0.875rem', borderRadius: '9999px', border: '1px solid #E5E7EB' }}>Gmail integrations &#x2192;</Link>
        <Link href="/integrations/zapier" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', backgroundColor: '#F9FAFB', padding: '0.375rem 0.875rem', borderRadius: '9999px', border: '1px solid #E5E7EB' }}>Zapier integrations &#x2192;</Link>
        <Link href="/integrations/notion" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', backgroundColor: '#F9FAFB', padding: '0.375rem 0.875rem', borderRadius: '9999px', border: '1px solid #E5E7EB' }}>Notion integrations &#x2192;</Link>
      </div>

      <GuideAgentList groups={GUIDE_GROUPS} />

      <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2.5rem', marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.375rem', fontWeight: 800, color: '#111827', marginBottom: '1rem', letterSpacing: '-0.01em' }}>
          How do you choose an AI workflow automation agent?
        </h2>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
          Choose the tool type first, then compare app coverage, how the pricing meters usage, and how much the AI decides. The category splits into four distinct tool types, and picking the wrong type wastes setup time. No-code integration platforms like <A s="zapier" r={refs} /> and <A s="make" r={refs} /> connect third-party apps through pre-built connectors and visual workflow builders, suited to teams that want automation without writing code. Developer-first tools like <A s="n8n" r={refs} />, which is fair-code and self-hostable, and <A s="mastra" r={refs} />, which is open source, give engineering teams full control over logic, data, and deployment. AI-first agent platforms like <A s="lindy" r={refs} /> and <A s="beam-ai" r={refs} /> are built around agents that make decisions inside a workflow rather than only moving data between steps, and <A s="zapier" r={refs} /> and <A s="make" r={refs} /> now offer agent features of their own (AI by Zapier, which is replacing Zapier Agents, and Make AI Agents). Browser automation tools like <A s="bardeen" r={refs} />, <A s="skyvern" r={refs} />, and <A s="browse-ai" r={refs} /> handle tasks on the web that traditional API-based tools cannot reach.
        </p>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
          Three criteria separate these tools: connector coverage, pricing model, and how much decision-making the AI does. Connector coverage determines whether your existing tools are covered without custom development. Pricing model determines whether automation costs scale predictably as usage grows, since platforms meter tasks, operations or credits and an AI step can cost more than a standard step. AI decision-making is the differentiator between traditional automation and agents that handle conditional logic, exception handling, and multi-step reasoning inside a workflow. Enterprise and compliance-heavy teams should also evaluate <A s="tines" r={refs} />, a no-code workflow platform built for security, IT and operations teams.
        </p>

        <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '1.75rem' }}>
          Recommended stack by use case
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.75rem', marginBottom: '1.5rem' }}>
          {[
            {
              useCase: 'No-code automation for non-technical teams',
              jsx: <><A s="zapier" r={refs} /> for broad app coverage: it connects {t('{{zapier.integration_count}}')} apps, and pre-built templates cover many common workflows. Use <A s="make" r={refs} /> when you need more complex multi-step logic, conditional branching, or data transformation inside workflows without writing code. <A s="workato" r={refs} /> for enterprise IT and operations teams that need governed integration and automation, with workflows published as MCP servers that AI agents can call. <A s="microsoft-copilot-studio" r={refs} /> for teams in the Microsoft 365 ecosystem who want to build custom agents without leaving that environment.</>
            },
            {
              useCase: 'Developer-first orchestration',
              jsx: <><A s="n8n" r={refs} /> for fair-code workflow automation you can self-host and customize. <A s="mastra" r={refs} /> for TypeScript-native multi-agent workflows with built-in memory and tool integration. <A s="composio" r={refs} /> for connecting AI agents to {t('{{composio.integration_count}}')} toolkits through its MCP Gateway, SDKs and CLI.</>
            },
            {
              useCase: 'AI-first autonomous workflows',
              jsx: <><A s="lindy" r={refs} /> for an AI teammate in Slack, email and iMessage that handles inbox triage, meeting prep, scheduling and CRM updates. <A s="beam-ai" r={refs} /> for enterprise operations agents that run processes on their own and wait for human approval on critical steps. <A s="relevance-ai" r={refs} /> for building and managing a team of AI agents across many app integrations, with an MCP server and client.</>
            },
            {
              useCase: 'Browser and web automation',
              jsx: <><A s="bardeen" r={refs} /> for a Chrome-based AI agent that works on websites you are already logged into, aimed at go-to-market teams. <A s="skyvern" r={refs} /> for open-source browser automation that reads pages visually instead of relying on CSS selectors. <A s="browse-ai" r={refs} /> for no-code web scraping and data extraction from any website on a schedule. <A s="browser-use" r={refs} /> for developers who want an open-source Python library for AI browser automation, with a pay-as-you-go cloud of managed browsers.</>
            },
            {
              useCase: 'Meeting and conversation automation',
              jsx: <>See our dedicated guide: <Link href="/resources/guides/best-ai-meeting-agents" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}>Best AI Meeting Agents</Link>, covering <A s="fathom" r={refs} />, <A s="fireflies-ai" r={refs} />, <A s="tldv" r={refs} />, <A s="granola" r={refs} />, and <A s="shadow" r={refs} /> for automatic transcription, summarization, and action item extraction.</>
            },
            {
              useCase: 'Scheduling and calendar management',
              jsx: <>See our dedicated guide: <Link href="/resources/guides/best-ai-scheduling-agents" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}>Best AI Scheduling Agents</Link>, covering <A s="reclaim-ai" r={refs} />, <A s="motion" r={refs} />, <A s="akiflow" r={refs} />, and <A s="lindy" r={refs} /> for autonomous calendar optimization and meeting booking.</>
            },
          ].map((item) => (
            <div key={item.useCase} style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.625rem', padding: '1rem' }}>
              <p style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#111827', marginBottom: '0.375rem' }}>{item.useCase}</p>
              <p style={{ fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.6, margin: 0 }}>{item.jsx}</p>
            </div>
          ))}
        </div>

        <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '1.75rem' }}>
          Key capabilities to look for
        </h3>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column' as const, gap: '0.625rem', marginBottom: '1.5rem' }}>
          {[
            {
              term: 'Connector count and coverage',
              def: (<><A s="zapier" r={refs} /> connects {t('{{zapier.integration_count}}')} apps and <A s="make" r={refs} /> {t('{{make.integration_count}}')}. <A s="n8n" r={refs} /> and <A s="tines" r={refs} /> also connect to many common enterprise tools. The number of pre-built app integrations determines whether your existing stack is covered without custom development. Check your specific tools before committing.</>)
            },
            {
              term: 'Trigger types',
              def: 'Workflows can be triggered by webhooks, schedules, events, emails, or manual input. The trigger set determines what processes are automatable. Webhook support is essential for real-time workflows. Schedule-based triggers are sufficient for batch processes.'
            },
            {
              term: 'AI decision-making within workflows',
              def: (<>Traditional automation follows fixed if-then logic. Agents like <A s="lindy" r={refs} /> and <A s="beam-ai" r={refs} /> make conditional decisions, handle exceptions, and route between workflow paths based on content rather than predefined rules. This is the core differentiator between automation platforms and AI agents.</>)
            },
            {
              term: 'Error handling and retry logic',
              def: 'Production workflows fail. Tools that handle errors gracefully, retry failed steps, and alert on exceptions reduce manual intervention. This is often underweighted during evaluation and becomes critical at scale.'
            },
            {
              term: 'Pricing model and task economics',
              def: 'Platforms meter usage in tasks, operations, credits or activities, and AI steps or premium models can cost more than a standard step. Flat monthly pricing is predictable but may include usage caps. Estimate your monthly volume, including AI steps, before choosing a plan.'
            },
            {
              term: 'Self-hosting and data residency',
              def: (<>Tools like <A s="n8n" r={refs} />, whose Community Edition is free to self-host, keep workflow data inside your own infrastructure. Important for compliance-heavy industries handling sensitive data.</>)
            },
          ].map((item) => (
            <li key={item.term} style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6, display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <span style={{ color: '#2563EB', flexShrink: 0, fontWeight: 700, marginTop: '2px' }}>&#x2192;</span>
              <span><strong>{item.term}:</strong> {item.def}</span>
            </li>
          ))}
        </ul>

        <h2 style={{ fontSize: '1.375rem', fontWeight: 800, color: '#111827', marginBottom: '1rem', marginTop: '2.5rem', letterSpacing: '-0.01em' }}>
          Which AI workflow agents require human approval and keep a record of each run?
        </h2>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
          Several platforms let you pause an agent for a person&apos;s approval and review what it did afterwards. In <A s="zapier" r={refs} />, any tool in an AI by Zapier step can be set to require approval before it runs, and every agentic run is recorded in Zap history with the tools it called and the tasks it used. <A s="n8n" r={refs} /> workflows can mix AI steps, human approvals and code. <A s="lindy" r={refs} /> sets each integration to Always allow, Require approval or Don&apos;t offer, and <A s="beam-ai" r={refs} /> holds critical steps, such as approving an invoice above a set limit, for a person. For run records, <A s="make" r={refs} /> keeps detailed execution logs for 7 days on Free, 30 days on Core, Pro and Teams, and 60 days on Enterprise, <A s="mastra" r={refs} /> includes observability and Mastra Studio for testing and debugging, and <A s="lindy" r={refs} /> and <A s="relevance-ai" r={refs} /> list audit logs on their enterprise plans.
        </p>

        <h2 style={{ fontSize: '1.375rem', fontWeight: 800, color: '#111827', marginBottom: '1rem', marginTop: '2.5rem', letterSpacing: '-0.01em' }}>
          Can AI workflow agents run recurring operational workflows end to end?
        </h2>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
          Yes, on several platforms. Once switched on, a <A s="zapier" r={refs} /> Zap runs on its trigger with no prompting, and an AI step inside it can reason and call tools. <A s="make" r={refs} /> agents can call external tools and loop until conditions are met without per-step human approval. <A s="lindy" r={refs} /> routines run standing work on a schedule or a trigger, and <A s="beam-ai" r={refs} /> runs operational processes on its own and waits for human approval on critical steps. <A s="workato" r={refs} /> and <A s="tines" r={refs} /> run governed workflows for enterprise IT, security and operations teams.
        </p>

        <h2 style={{ fontSize: '1.375rem', fontWeight: 800, color: '#111827', marginBottom: '1rem', marginTop: '2.5rem', letterSpacing: '-0.01em' }}>
          What happens when a workflow step or data connection fails?
        </h2>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
          Most of these platforms tell you when a run fails and let you retry it. <A s="zapier" r={refs} /> emails your account address when a Zap errors, by default, and on the Pro plan or higher its Autoreplay setting retries steps that fail because of temporary errors or downtime. <A s="make" r={refs} /> emails you by default when an error stops a scenario and when it switches a scenario off after repeated errors, and its Retry error handler can hold a failed run so Make retries it automatically or you retry it by hand. In <A s="n8n" r={refs} />, each workflow can name an error workflow that runs whenever an execution fails, for example to send an email or Slack alert. An alert tells you that a connection broke, but someone still has to reconnect the app, so decide who receives these notices before a workflow goes live.
        </p>

        <h2 style={{ fontSize: '1.375rem', fontWeight: 800, color: '#111827', marginBottom: '1rem', marginTop: '2.5rem', letterSpacing: '-0.01em' }}>
          Can you choose which AI model a workflow agent uses?
        </h2>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1rem' }}>
          On most of these platforms, yes. <A s="zapier" r={refs} /> lets each AI step use a Standard, Advanced or Premium model tier, or a user&apos;s own model provider account. <A s="make" r={refs} /> agents use Make&apos;s AI Provider or a user-supplied LLM API key. <A s="n8n" r={refs} /> works with cloud or local models, and <A s="mastra" r={refs} />&apos;s model router gives one API to models from many providers. <A s="beam-ai" r={refs} /> describes its Agent OS as model-agnostic, and <A s="relevance-ai" r={refs} /> runs on third-party models from OpenAI, Anthropic and Google Gemini.
        </p>

        <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, color: '#111827', marginBottom: '0.75rem', marginTop: '1.75rem' }}>
          Also worth exploring
        </h3>
        <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '0.75rem' }}>
          Two neighboring needs have their own specialists. Security teams that want AI agents to triage, investigate and respond to threats should look at <A s="torq" r={refs} />. Teams building customer-facing chat or voice agents should look at <A s="voiceflow" r={refs} /> and <A s="botpress" r={refs} />, which are built for customer support.
        </p>

        <p style={{ fontSize: '0.875rem', color: '#9CA3AF', lineHeight: 1.6, marginTop: '2rem' }}>
          All agents listed above are editorially reviewed by The AI Agent Index. Scores reflect public signals including G2 ratings, product documentation, and verified user evidence. See our <Link href="/methodology" style={{ color: '#6B7280' }}>editorial methodology</Link>.
        </p>
      </div>

      {/* Newsletter */}
      <div style={{ marginBottom: '3rem' }}>
        <NewsletterSignup />
      </div>

      {/* FAQs - rendered from the same data as the FAQPage JSON-LD, so the visible FAQ and the structured data always match (10-30c) */}
      <div style={{ marginBottom: '3rem' }}>
        <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#111827', marginBottom: '1.25rem' }}>Frequently Asked Questions</h2>
        <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '1rem' }}>
          {faqLd.mainEntity.map((item) => (
            <div key={item.name} style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1.25rem 1.5rem' }}>
              <h3 style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#111827', marginBottom: '0.5rem' }}>{item.name}</h3>
              <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.75, margin: 0 }}>{item.acceptedAnswer.text}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '2rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
        <Link href="/ai-workflow-agents" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>All AI Workflow Agents</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>Browse the full category &#x2192;</p>
        </Link>
        <Link href="/resources/guides/best-ai-meeting-agents" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Best AI Meeting Agents</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>Fathom vs Fireflies.ai vs tl;dv &#x2192;</p>
        </Link>
        <Link href="/resources/guides/best-ai-scheduling-agents" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Best AI Scheduling Agents</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>Reclaim.ai vs Motion vs Akiflow &#x2192;</p>
        </Link>
        <Link href="/resources/guides/what-is-an-ai-agent" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>What is an AI Agent?</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>Read the definition &#x2192;</p>
        </Link>
        <Link href="/resources/guides/multi-agent-orchestration" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Multi-Agent Orchestration</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>The complete guide &#x2192;</p>
        </Link>
        <Link href="/integrations/zapier" style={{ backgroundColor: 'white', borderRadius: '0.75rem', border: '1px solid #E5E7EB', padding: '1rem', textDecoration: 'none', display: 'block' }}>
          <p style={{ fontWeight: 600, fontSize: '0.875rem', color: '#111827', marginBottom: '0.25rem' }}>Best for Zapier</p>
          <p style={{ fontSize: '0.8125rem', color: '#6B7280' }}>Filter by integration &#x2192;</p>
        </Link>
      </div>
      <GuideCitations slug="best-ai-workflow-agents" table="guides" />
    </div>
  )
}
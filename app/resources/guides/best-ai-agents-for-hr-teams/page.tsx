import { createClient } from '@/lib/supabase'
import { EDITOR_PERSON } from '@/lib/editor'
import type { Metadata } from 'next'
import Link from 'next/link'
import GuideCitations from '@/components/GuideCitations'
import NewsletterSignup from '@/components/NewsletterSignup'
import { getGuideMeta, guideMetadata, guideYear, isoDate, updatedLabel } from '@/lib/guideMeta'
import GuideAgentList from '@/components/GuideAgentList'
import { getGuideGroups, type GuideGroup } from '@/lib/guideAgents'
import { buildRefMap, resolveTemplates, type RefMap } from '@/lib/templates'

// Agent names in this guide's prose and FAQ come from the database, not from this file.
// GUIDE_SLUGS lists every agent the prose names. A name that is renamed in the database
// updates here automatically. A slug that does not exist renders its raw template, loudly.
const GUIDE_SLUGS = ['ashby', 'bamboohr', 'deel', 'greenhouse', 'gusto', 'hireez', 'humanly', 'lattice', 'leena-ai', 'paradox', 'rippling', 'seekout', 'workday-hcm']

// The agents this guide lists, in this order, under the guide's own groups.
// Chosen by hand (Heather, 2026-10-29) - never by tag. Order is editorial, not a ranking.
const GUIDE_GROUPS: GuideGroup[] = [
  {
    heading: 'Recruiting',
    intro: 'Agents that source, screen and schedule candidates, including tools built for hourly and frontline hiring.',
    slugs: ['paradox', 'hireez', 'humanly', 'ashby', 'greenhouse', 'seekout'],
  },
  {
    heading: 'HR platforms',
    intro: 'Core HR and payroll suites with built-in AI and MCP servers, from enterprise HCM to small-business payroll.',
    slugs: ['workday-hcm', 'rippling', 'gusto', 'bamboohr'],
  },
  {
    heading: 'HR back office',
    intro: 'Agents that answer employee requests and run routine HR service tasks across back-office systems.',
    slugs: ['leena-ai'],
  },
  {
    heading: 'Global payroll and HR',
    intro: 'Platforms that run payroll, employer of record and HR for teams employing people in many countries.',
    slugs: ['deel'],
  },
  {
    heading: 'Performance and engagement',
    intro: 'People management software with AI for performance reviews, goals, engagement and compensation.',
    slugs: ['lattice'],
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
  title: 'AI Agents for HR: Recruiting, HR Platforms, Payroll (2026)',
  description: 'Paradox, hireEZ and SeekOut for recruiting, Leena AI for employee support, Gusto and Deel for payroll, plus compliance checks. Independently researched.',
  alternates: { canonical: 'https://theaiagentindex.com/resources/guides/best-ai-agents-for-hr-teams' },
  openGraph: {
    images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: 'AI Agents for HR: Recruiting, HR Platforms, Payroll (2026)',
    description: 'Paradox, hireEZ and SeekOut for recruiting, Leena AI for employee support, Gusto and Deel for payroll, plus compliance checks. Independently researched.',
    url: 'https://theaiagentindex.com/resources/guides/best-ai-agents-for-hr-teams',
    type: 'article',
    siteName: 'The AI Agent Index',
  },
  twitter: {
    card: 'summary_large_image',
    images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    title: 'AI Agents for HR: Recruiting, HR Platforms, Payroll (2026)',
    description: 'Paradox, hireEZ and SeekOut for recruiting, Leena AI for employee support, Gusto and Deel for payroll, plus compliance checks. Independently researched.',
  },
}

// The year in the titles follows the guide's last audit.
export async function generateMetadata(): Promise<Metadata> {
  return guideMetadata('best-ai-agents-for-hr-teams', baseMetadata)
}

const faqItems = [
  {
    q: 'What are the best AI agents for HR teams in 2026?',
    a: 'Purpose-built AI agents for HR in 2026 include {{paradox.name}} for conversational frontline hiring, {{hireez.name}} for sourcing and AI phone screens layered on your existing ATS, {{humanly.name}} for hourly and frontline recruiting, {{leena-ai.name}} for HR service desk and employee support, {{deel.name}} for global payroll, employer of record and HR across 150+ countries, and {{lattice.name}} for performance, engagement and compensation. Recruiting teams can also look at {{seekout.name}} for sourcing and inbound applicant screening, and at applicant tracking systems with AI built in such as {{ashby.name}} and {{greenhouse.name}}, while {{workday-hcm.name}}, {{rippling.name}}, {{gusto.name}} and {{bamboohr.name}} build AI and MCP servers into core HR and payroll. The right starting point depends on where your team spends the most time on work that is repetitive and rules-based: that is the workflow most suited to AI agent automation.',
  },
  {
    q: 'Can AI agents replace HR teams?',
    a: 'AI agents cannot replace the judgment, relationship management, and strategic thinking that define effective HR work. What they can do is take over the high-volume, repetitive tasks that consume the majority of HR team hours without requiring the expertise those teams were hired for: screening resumes, answering policy questions, scheduling interviews, processing onboarding documentation, and managing routine employee requests. The most effective HR teams use AI to handle that volume so HR professionals can spend their time on the work that genuinely requires human judgment.',
  },
  {
    q: 'Are AI HR agents compliant with employment and anti-discrimination laws?',
    a: 'Many HR AI vendors say their products are designed with compliance in mind, including GDPR for candidate and employee data, US anti-discrimination law enforced by the EEOC (such as Title VII) for fair hiring, and local employment regulations where relevant. Local rules can be specific: New York City\'s Local Law 144 requires an independent bias audit and candidate notice before an automated hiring tool is used, and Illinois has treated discriminatory AI use in employment decisions as a civil rights violation, and required notice, since January 1, 2026. California\'s civil rights regulations on automated decision systems in employment took effect October 1, 2025, and its CCPA rules on automated decision-making technology require compliance beginning January 1, 2027. Colorado\'s SB26-189 replaced its earlier AI act and applies to decisions made on or after January 1, 2027, with some provisions in effect since May 14, 2026: deployers must give notice before use and an adverse-outcome notice within 30 days, plus correction and human-review rights. Do not assume a vendor carries these duties for you, because the organization deploying the tool keeps its own. Vendors face claims too: in Mobley v. Workday, a June 2026 order granted in part and denied in part a motion to dismiss, and Workday filed its opposition to class certification on November 10, 2026, ahead of a hearing set for March 9, 2027. Kistler v. Eightfold alleges that AI applicant scoring triggers Fair Credit Reporting Act duties, and the court had not ruled on its motion to dismiss. Neither case had been finally resolved when we checked the court dockets on November 11, 2026, so ask vendors how they handle these risks and what indemnity they offer. Before deploying any AI agent in hiring or employment decisions, evaluate it specifically for bias monitoring, audit trails, explainable decision outputs, and alignment with your jurisdiction\'s employment law requirements. An AI vendor claiming compliance readiness is not the same as the tool meeting your specific regulatory obligations.',
  },
  {
    q: 'How do AI agents help with recruiting specifically?',
    a: 'AI recruiting agents automate the most time-consuming parts of the hiring workflow: writing job descriptions from templates, sourcing candidates from professional databases, screening applications against defined criteria, conducting initial outreach and qualification conversations, scheduling interviews across calendars, and sending timely candidate communications throughout the process. Some tools cover the candidate journey from application through interview scheduling with few recruiter touchpoints for standard hires, allowing recruiting teams to focus their time on the evaluation and relationship-building stages that genuinely require human judgment.',
  },
  {
    q: 'What should HR teams look for when evaluating AI agents?',
    a: 'The most important criteria for HR AI agents are HRIS integration depth (whether the tool connects natively to your existing system of record and with what level of data access), a SOC 2 Type II report as the baseline security standard for handling candidate and employee PII, bias monitoring and audit trail capabilities for any tool involved in hiring decisions, data residency and privacy compliance for your jurisdiction, and the ability to configure escalation thresholds so the AI handles routine cases autonomously while routing exceptions to human HR professionals. Test any shortlisted tool against real examples from your own HR workflows before committing.',
  },
]

const useCases = [
  {
    title: 'Recruiting and Talent Acquisition',
    description: `Recruiting is the HR function under the most consistent pressure. Online job boards make it easy to apply, so many roles attract more applications than recruiters have time to review closely. AI recruiting agents address this mismatch by handling the screening, communication, and scheduling tasks that consume recruiter time without requiring the judgment that recruiters were hired to apply.

AI recruiting agents can operate across the full candidate pipeline: writing job descriptions from structured role inputs, sourcing candidates from external databases against defined criteria, screening applications against required and preferred qualifications, conducting initial qualification conversations to assess fit and interest, scheduling interviews across interviewer calendars, and maintaining consistent communication with candidates throughout the process. This is not a single tool (the market has specialists for each stage) but some platforms handle multiple stages without requiring a separate integration for each step.

In this guide, {{paradox.name}} runs conversational hiring for frontline and high-volume roles in 30+ languages, per Paradox and Workday, and is now part of Workday, and {{humanly.name}} covers hourly and frontline recruiting with an AI recruiter, AI interviewer and AI notetaker across chat, SMS, voice and video. {{hireez.name}} and {{seekout.name}} source candidates from 1B+ profiles and work alongside an existing ATS, and {{seekout.name}} adds AI screening of inbound applicants plus healthcare and cleared talent pools. On {{seekout.name}}, ATS integration and inbound screening sit on custom plans, not the entry seat. {{ashby.name}} and {{greenhouse.name}} are applicant tracking systems with AI built in: {{ashby.name}} combines ATS, CRM, sourcing, scheduling and analytics in one platform, {{greenhouse.name}} is built around structured interviewing for enterprise hiring, and both offer MCP servers in beta.

Compliance is a critical consideration in AI recruiting. Tools that screen or score candidates based on criteria that correlate with protected characteristics, even unintentionally through proxy variables in training data, can expose the organization to fair hiring liability. Any AI agent involved in candidate screening should be evaluated specifically for bias monitoring, should provide explainable outputs rather than opaque scores, and should maintain audit trails for all screening decisions. If you hire in the EU, the AI Act has banned systems that infer emotions in the workplace since February 2, 2025, with a limited exception, so ask any AI interviewer vendor whether its product does this.`,
    categoryLink: null,
  },
  {
    title: 'Employee Support and HR Service Desk',
    description: `HR teams field the same questions repeatedly: PTO balances and policies, benefits enrollment windows and coverage details, payroll dates and deduction questions, parental leave procedures, performance review timelines, and IT access requests that route through HR. These queries do not require HR expertise to answer: they require accurate information from company systems and policy documents, delivered quickly. That is precisely what AI service desk agents are designed to do.

The business case for AI HR support is particularly strong because the alternative is not just time spent: it is time spent by HR professionals on work that pulls them away from the strategic and interpersonal responsibilities that justify their expertise. An AI agent that resolves most routine employee service requests on its own gives an HR team back a significant portion of their week for workforce planning, manager coaching, culture development, and the employee relations issues that genuinely require human judgment.

The integration requirement is critical for HR service desk agents. An agent that answers policy questions from a static knowledge base is less useful than one that can pull a specific employee's PTO balance from your HRIS, confirm their benefits election from your benefits platform, or check their current pay stub from your payroll system. Before evaluating any HR service desk tool, define which systems it needs to access and verify that native integrations exist for each.

{{leena-ai.name}}, listed under HR back office above, is built for this work: an enterprise agentic AI platform for HR, IT, finance and procurement back offices, with MCP and A2A support for connecting to other systems and agents.`,
    categoryLink: null,
  },
  {
    title: 'Onboarding Automation',
    description: `New hire onboarding is a coordination-intensive process that involves dozens of steps across multiple systems and stakeholders: sending welcome communications, collecting and verifying documentation, provisioning access to tools and systems, assigning training modules, scheduling orientation sessions, and introducing the new hire to their team and manager. When managed manually, this process is time-consuming for HR, error-prone because of handoff complexity, and inconsistent across departments and locations.

AI onboarding agents orchestrate this workflow automatically from a defined trigger (typically an offer acceptance or start date confirmation) ensuring every step happens at the right time with the right information, regardless of which HR team member is managing it. New hires receive a consistent, professional experience from day one rather than a process that varies based on who is running it. HR teams spend their time on the interpersonal onboarding (the conversations, culture introduction, and relationship-building) rather than on document collection and system provisioning logistics.

For companies hiring internationally, onboarding complexity multiplies significantly. Each jurisdiction has different documentation requirements, employment contract standards, tax registration processes, and benefits eligibility rules. Global employment platforms such as {{deel.name}} help handle this jurisdictional complexity, which can let smaller companies hire globally without dedicating significant HR headcount to international compliance management.

Onboarding is mostly a capability of HR platforms and applicant tracking systems rather than a standalone agent category. {{bamboohr.name}}, {{gusto.name}} and {{greenhouse.name}} include hiring and onboarding workflows.`,
    categoryLink: null,
  },
  {
    title: 'Payroll and Global Workforce Management',
    description: `Hiring across multiple countries involves navigating employment laws, tax requirements, benefits standards, and payroll systems that vary significantly by jurisdiction and change regularly. The compliance overhead of each new country adds meaningful cost and risk to international hiring, which historically has limited global hiring to companies large enough to have dedicated international HR and legal resources.

Global workforce platforms take on the compliance layer, increasingly with AI built in: generating jurisdiction-appropriate employment contracts, calculating payroll correctly across different tax systems, managing benefits administration according to local requirements, and monitoring regulatory changes that affect existing employee arrangements. This is not general-purpose AI applied to HR: it requires deep, current knowledge of employment law across each supported jurisdiction, which is why products in this category often function more like compliance infrastructure than AI agents in the conventional sense.

{{deel.name}}, listed under Global payroll and HR above, is built for this: its AI answers from compliance knowledge covering 150+ countries, and a person approves anything with real risk. For domestic payroll, the HR platforms in this guide include it: {{gusto.name}} runs US payroll, benefits and HR for small businesses, and its MCP server can run payroll with confirmation, while {{bamboohr.name}} offers payroll as an add-on with native payroll for US employees (Bamboo AI launched in private beta with select customers, and its Claude connector is in open beta, so confirm what your plan includes). At enterprise scale, {{workday-hcm.name}} is an HCM suite with Sana AI agents and agent-ready tools over MCP, and {{rippling.name}} unifies HR, IT and finance in one platform with a first-party MCP server and AI that asks for confirmation before acting.`,
    categoryLink: null,
  },
  {
    title: 'People Analytics and Retention',
    description: `People analytics (identifying flight risk, surfacing compensation gaps, predicting hiring needs, and synthesizing employee sentiment) turns HR from a reactive function into a proactive one. The challenge is that generating these insights from employee data requires significant analytical work that most HR teams do not have the capacity to run continuously alongside their operational responsibilities.

AI agents in this space analyze engagement survey data, performance review patterns, compensation data, and tenure signals to surface retention risks and organizational health indicators before they become visible problems. Tools that connect to your HRIS can run analysis continuously rather than on a quarterly reporting cycle, which means insights are available when decisions are being made rather than in retrospect.

Standalone people analytics AI agents are still emerging as a distinct category. Most available solutions are embedded within HR platforms such as {{workday-hcm.name}}, {{lattice.name}} and {{bamboohr.name}} rather than available as independent agents. We will add dedicated agents to this section as the standalone market matures. For teams evaluating this capability now, {{lattice.name}} is one option that builds AI for performance, engagement and compensation into the performance management workflow. Its trust center lists a SOC 2 report without stating the type, so ask for it.`,
    categoryLink: { href: '/ai-hr-agents', label: 'Browse All AI HR Agents' },
  },
]

const evaluationCriteria = [
  {
    title: 'HRIS integration depth',
    detail: 'An HR AI agent that cannot connect to your existing system of record is limited to surface-level automation. Before shortlisting any tool, identify which HRIS, ATS, payroll, and benefits platforms it needs to integrate with, and verify that the integrations are native and bidirectional, not just inbound data pulls. The difference between an agent that reads your HRIS and one that reads and writes to it is the difference between answering an employee question with generic policy language and answering it with their specific balance or benefit election.',
  },
  {
    title: 'SOC 2 Type II report',
    detail: 'HR tools handle some of the most sensitive employee data an organization holds: compensation details, performance records, medical information, background check results, and personal identification documents. A SOC 2 Type II report is the baseline security evidence for any tool in this category: it demonstrates that the vendor has maintained security controls over a sustained audit period, not just documented them at a point in time. Do not accept SOC 2 Type I as equivalent.',
  },
  {
    title: 'Bias monitoring and audit trails for hiring tools',
    detail: 'Any AI agent involved in screening, scoring, or ranking candidates must be evaluated specifically for bias in its outputs. US anti-discrimination law such as Title VII, the EU AI Act\'s classification of AI used in recruitment and selection as high-risk (those obligations now apply from December 2, 2027), and analogous regulations in other jurisdictions create legal exposure for organizations using AI that produces discriminatory screening outcomes, even unintentionally. Ask vendors specifically what bias testing they conduct, at what frequency, how they handle detected bias, and what audit trail they maintain for individual screening decisions.',
  },
  {
    title: 'Data residency and privacy compliance',
    detail: 'Employee and candidate data can be subject to cross-border transfer rules, and some countries or sectors require local storage. Confirm where the vendor processes and stores data, whether your data is used to train their models, and what happens to candidate data from unsuccessful applicants: both regulatory and ethical norms govern how long this data can be retained. GDPR requires a lawful basis for processing candidate data and limits how long it can be kept. Vendors who cannot answer these questions clearly are not ready for regulated deployment.',
  },
  {
    title: 'Configurable escalation thresholds',
    detail: 'HR issues range from straightforward policy questions to sensitive employee relations situations that require significant human judgment and care. Look for HR AI agents that allow you to configure which request types are handled autonomously and which are routed immediately to an HR professional, rather than attempting to automate everything uniformly. Confirm that escalation logic is configurable and that the criteria for escalation are transparent to both the HR team and the employees using the system.',
  },
]

export default async function BestAIAgentsForHRTeams() {
  const meta = await getGuideMeta('best-ai-agents-for-hr-teams')
  const published = isoDate(meta?.published_at)
  const audited = isoDate(meta?.last_audited_at)
  const updated = updatedLabel(meta?.last_audited_at)
  const yr = guideYear(meta)

  const supabase = createClient()
  const groups = await getGuideGroups(GUIDE_GROUPS)
  const listed = groups.flatMap((g) => g.agents)

  const refs = await buildRefMap(supabase, GUIDE_SLUGS)
  const t = (text: string) => resolveTemplates(text, refs)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    image: 'https://theaiagentindex.com/og-image-2026-11.png',
    headline: yr('Best AI Agents for HR Teams (2026)'),
    description: 'Paradox, hireEZ and SeekOut for recruiting, Leena AI for employee support, Gusto and Deel for payroll, plus compliance checks.',
    url: 'https://theaiagentindex.com/resources/guides/best-ai-agents-for-hr-teams',
    author: EDITOR_PERSON,
    publisher: { '@type': 'Organization', name: 'The AI Agent Index', url: 'https://theaiagentindex.com' },
    ...(published ? { datePublished: published } : {}),
    ...(audited ? { dateModified: audited } : {}),
  }

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: t(a) },
    })),
  }

  const itemListLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: yr('Best AI Agents for HR Teams (2026)'),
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

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem 4rem' }}>

        {/* Breadcrumb */}
        <nav style={{ display: 'flex', gap: '0.5rem', fontSize: '0.8125rem', color: '#6B7280', marginBottom: '2rem' }}>
          <Link href="/" style={{ color: '#6B7280', textDecoration: 'none' }}>Home</Link>
          <span>/</span>
          <Link href="/resources/guides" style={{ color: '#6B7280', textDecoration: 'none' }}>Guides</Link>
          <span>/</span>
          <span style={{ color: '#111827' }}>Best AI Agents for HR Teams</span>
        </nav>

        {/* Header */}
        <div style={{ marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' as const }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Independently Reviewed</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, backgroundColor: '#EFF6FF', color: '#2563EB', padding: '0.25rem 0.75rem', borderRadius: '9999px' }}>Guide</span>
            <span style={{ fontSize: '0.75rem', color: '#6B7280', padding: '0.25rem 0.75rem', backgroundColor: '#F3F4F6', borderRadius: '9999px' }}>{updated}</span>
          </div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', lineHeight: 1.2, marginBottom: '1.5rem' }}>
            {yr('Best AI Agents for HR Teams (2026)')}
          </h1>

          <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
            HR teams are under sustained pressure to hire faster, onboard more consistently, support employees at greater scale, and manage increasingly distributed workforces, without proportional growth in HR headcount. The workflows where AI agents deliver the most value in HR are the same ones that consume the most time without requiring the expertise HR professionals were hired to apply: screening applications, answering policy questions, scheduling interviews, collecting onboarding documentation, and processing routine employee requests.
          </p>

          <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
            Purpose-built tools now cover recruiting automation, employee service desks, and global workforce management, though setup effort varies widely, and the integration depth with major HRIS platforms has improved to the point where AI agents can pull and act on live employee data rather than operating from static knowledge bases. That integration depth (the ability to give a specific employee their actual PTO balance, not a generic policy answer) is what separates genuinely useful HR AI from a more sophisticated FAQ page.
          </p>

          <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
            AI agents cannot replace HR judgment in the areas where it matters most: culture assessment, employee relations, compensation philosophy, leadership development, and the sensitive conversations that define how employees experience the organization. What they can do is give HR professionals their time back from the administrative and operational work that currently crowds those responsibilities out.
          </p>

          <p style={{ fontSize: '1.0625rem', color: '#374151', lineHeight: 1.75, marginBottom: '1.25rem' }}>
            This guide lists {listed.length} AI agents, grouped below. The sections after the list cover five HR functions where AI agents are used: recruiting, employee support, onboarding, payroll and global workforce management, and people analytics. Compliance and data privacy are covered in the evaluation section, because they are non-negotiable in HR contexts where the data handled is among the most sensitive in any organization.
          </p>
        </div>

        <GuideAgentList groups={GUIDE_GROUPS} />

        {/* Use cases */}
        {useCases.map((useCase, index) => (
          <div key={index} style={{ marginBottom: '2.5rem', border: '1px solid #E5E7EB', borderRadius: '0.75rem', overflow: 'hidden' }}>
            <div style={{ backgroundColor: '#F9FAFB', padding: '1.25rem 1.5rem', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: '#2563EB', fontVariantNumeric: 'tabular-nums', letterSpacing: '0.02em' }}>{String(index + 1).padStart(2, '0')}</span>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', margin: 0 }}>{useCase.title}</h2>
            </div>
            <div style={{ padding: '1.5rem' }}>
              {t(useCase.description).split('\n\n').map((para, i) => (
                <p key={i} style={{ color: '#374151', lineHeight: 1.75, marginBottom: '1rem', fontSize: '0.9375rem' }}>{para}</p>
              ))}

              {useCase.categoryLink && (
                <div style={{ marginTop: '0.75rem', padding: '0.875rem 1rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.875rem', color: '#374151' }}>Browse agents for this use case</span>
                  <Link href={useCase.categoryLink.href} style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', textDecoration: 'none' }}>
                    {useCase.categoryLink.label} &#x2192;
                  </Link>
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Newsletter */}
        <div style={{ marginBottom: '2.5rem' }}>
          <NewsletterSignup />
        </div>

        {/* Evaluation criteria */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827', marginBottom: '0.5rem' }}>
            What to look for when evaluating HR AI agents
          </h2>
          <p style={{ fontSize: '0.9375rem', color: '#4B5563', lineHeight: 1.75, marginBottom: '1.5rem' }}>
            HR tools handle sensitive data and feed into consequential decisions. These criteria are non-negotiable in an HR context.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.875rem' }}>
            {evaluationCriteria.map((criterion, i) => (
              <div key={i} style={{ padding: '1.25rem', border: '1px solid #E5E7EB', borderRadius: '0.75rem', backgroundColor: 'white' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', marginBottom: '0.5rem' }}>{criterion.title}</h3>
                <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.7, margin: 0 }}>{criterion.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* How to choose */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>How to choose an AI agent for HR</h2>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.75rem' }}>
            {[
              { condition: 'your biggest bottleneck is recruiting and screening candidates at volume', recommendation: <><A s="paradox" r={refs} />, <A s="hireez" r={refs} />, <A s="humanly" r={refs} /> or <A s="seekout" r={refs} /></> },
              { condition: 'you want an applicant tracking system with AI built in', recommendation: <><A s="ashby" r={refs} /> or <A s="greenhouse" r={refs} /></> },
              { condition: 'you need to automate employee policy questions and HR service requests', recommendation: <A s="leena-ai" r={refs} /> },
              { condition: 'you are hiring internationally and need payroll and compliance support', recommendation: <A s="deel" r={refs} /> },
              { condition: 'you need onboarding workflows that run without manual coordination', recommendation: <><A s="bamboohr" r={refs} />, <A s="gusto" r={refs} /> or <A s="greenhouse" r={refs} /></> },
              { condition: 'you want AI and an MCP server inside your core HR and payroll system', recommendation: <><A s="workday-hcm" r={refs} />, <A s="rippling" r={refs} />, <A s="gusto" r={refs} /> or <A s="bamboohr" r={refs} /></> },
              { condition: 'you need performance, engagement and compensation insights from employee data', recommendation: <A s="lattice" r={refs} /> },
            ].map((row, i) => (
              <div key={i} style={{ display: 'flex', gap: '1rem', padding: '0.875rem 1rem', backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.5rem', alignItems: 'flex-start', flexWrap: 'wrap' as const }}>
                <span style={{ fontSize: '0.875rem', color: '#374151', flex: 1 }}>If <strong>{row.condition}</strong></span>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#2563EB', flexShrink: 1, minWidth: 0, maxWidth: '100%' }}>&#x2192; {row.recommendation}</span>
              </div>
            ))}
          </div>
        </div>

        {/* FAQs */}
        <div style={{ marginBottom: '2.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#111827', marginBottom: '1.25rem' }}>Frequently Asked Questions</h2>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '1rem' }}>
            {faqItems.map(({ q, a }) => (
              <div key={t(q)} style={{ border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem 1.5rem' }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 700, color: '#111827', marginBottom: '0.5rem' }}>{q}</h3>
                <p style={{ fontSize: '0.875rem', color: '#4B5563', lineHeight: 1.75, margin: 0 }}>{t(a)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Related resources */}
        <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginBottom: '1rem' }}>Related Resources</h2>
          <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '0.5rem' }}>
            {[
              { href: '/ai-hr-agents', label: 'Browse All AI HR Agents' },
              { href: '/resources/guides/best-ai-agents-for-startups', label: 'Best AI Agents for Startups' },
              { href: '/resources/guides/best-ai-agents-for-small-business', label: 'Best AI Agents for Small Business' },
              { href: '/resources/guides/how-to-evaluate-an-ai-agent', label: 'How to Evaluate an AI Agent' },
              { href: '/resources/guides/best-ai-agents-for-customer-support', label: 'Best AI Agents for Customer Support' },
            ].map((link) => (
              <Link key={link.href} href={link.href} style={{ fontSize: '0.875rem', color: '#2563EB', textDecoration: 'none' }}>&#x2192; {link.label}</Link>
            ))}
          </div>
        </div>

        {/* Methodology */}
        <div style={{ marginBottom: '2rem', padding: '1.25rem', backgroundColor: '#EFF6FF', borderRadius: '0.75rem', border: '1px solid #BFDBFE' }}>
          <p style={{ fontSize: '0.875rem', color: '#1E40AF', lineHeight: 1.7, margin: 0 }}>
            <strong>Methodology:</strong> Agents in this guide are editorially selected based on public reviews, feature depth, compliance credentials, and category relevance. The HR AI market is active and several categories, particularly people analytics, are still dominated by HRIS-embedded solutions rather than standalone agents. This guide will be updated as the standalone HR agent market matures. See our <Link href="/methodology" style={{ color: '#2563EB' }}>full methodology</Link>.
          </p>
        </div>

        <GuideCitations slug="best-ai-agents-for-hr-teams" table="guides" />

      </div>
    </>
  )
}
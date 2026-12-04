// THE CATEGORY REGISTRY. One list, read by every page, feed and form.
//
// Added 2026-12 with the move from eight categories to twelve. Before this,
// about thirty files each kept their own copy of the category list, and they
// had drifted (three different short labels for the same category).
//
// TO ADD, RENAME OR REORDER A CATEGORY, CHANGE THIS FILE AND FOUR OTHER THINGS:
//   1. middleware.ts  - the `matcher` list at the bottom. Next.js needs that
//      list typed out as plain strings, so it cannot read this file. A category
//      missing from it still works but gets no rate limiting, no markdown
//      version and NO TRAFFIC LOGGING.
//   2. the `categories` table - one row per slug (page text, band colours).
//      app/[category]/page.tsx returns 404 for a slug with no row.
//   3. lib/vendorPlans.ts - CATEGORY_TRAFFIC (traffic and Own the Category
//      price) and CATEGORY_LINKS (Stripe link) for the slug. A category with no
//      entry there shows on /advertise as not measured and not priced yet.
//   4. components/CompareList.tsx - the CHIP map (label colours on /compare).
//      A category with no entry there shows a grey label.
//
// THE ORDER MATTERS. It is the order of the homepage grid, the menu, the
// footer and every feed, AND THE COLOURS WERE CHOSEN FOR THIS ORDER: each
// accent was measured against its neighbours in the grid at 4, 2 and 1
// columns, for readers with and without red-green colour blindness
// (claude/category-expansion-2026-12.md, section 1b). Reorder the list and the
// neighbour check has to be run again.
//
// Colour is never the only signal: the category name is always printed
// beside it. The band colours on the category pages themselves live in the
// `categories` table (bg_color, border_color), not here.

export interface CategoryDef {
  /** URL slug and the value stored in agents.primary_category. */
  slug: string
  /** Full display name: page headings, lists, feeds, structured data. */
  name: string
  /** Stand-alone label on cards, tables and chips. */
  short: string
  /** Label used where the word "agents" follows it: menu, "Browse all X agents". */
  menu: string
  /** Lower-case phrase for the middle of a sentence. */
  lower: string
  /** Short form for the <title> of category + industry pages. */
  titleShort: string
  /** One line on the homepage card. */
  description: string
  /** Finishes "choose the right tool to ..." on category + industry pages. */
  verbs: string
  /** Homepage card top border. */
  accent: string
  /** agent_type values offered as examples in the MCP tool descriptions. */
  agentTypes: string[]
}

export const CATEGORIES: CategoryDef[] = [
  {
    slug: 'ai-sales-agents',
    name: 'AI Sales Agents',
    short: 'Sales',
    menu: 'Sales',
    lower: 'AI sales agents',
    titleShort: 'AI Sales Agents',
    description: 'Lead generation, outbound automation, pipeline intelligence',
    verbs: 'automate sales, generate leads, and close more deals',
    accent: '#047857',
    agentTypes: ['prospecting', 'ai-sdr', 'crm', 'sales-engagement'],
  },
  {
    slug: 'ai-customer-support-agents',
    name: 'AI Customer Support Agents',
    short: 'Customer Support',
    menu: 'Support',
    lower: 'AI customer support agents',
    titleShort: 'AI Support Agents',
    description: 'Ticket resolution, omnichannel support, autonomous helpdesk',
    verbs: 'resolve support tickets, reduce wait times, and improve CSAT',
    accent: '#9333EA',
    agentTypes: ['helpdesk', 'ticket-resolution', 'chatbot'],
  },
  {
    slug: 'ai-research-agents',
    name: 'AI Research Agents',
    short: 'Research',
    menu: 'Research',
    lower: 'AI research agents',
    titleShort: 'AI Research Agents',
    description: 'Deep research, academic literature, web synthesis',
    verbs: 'conduct deep research, synthesise data, and accelerate decision-making',
    accent: '#D97706',
    agentTypes: ['academic-research', 'deep-research', 'vertical-research', 'data-intelligence'],
  },
  {
    slug: 'ai-marketing-agents',
    name: 'AI Marketing Agents',
    short: 'Marketing',
    menu: 'Marketing',
    lower: 'AI marketing agents',
    titleShort: 'AI Marketing Agents',
    description: 'Content creation, paid media, campaign automation',
    verbs: 'create content, automate campaigns, and grow pipeline',
    accent: '#EC4899',
    agentTypes: ['paid-media', 'seo', 'content-creation', 'social-media', 'email-marketing'],
  },
  {
    slug: 'ai-coding-agents',
    name: 'AI Coding Agents',
    short: 'Coding',
    menu: 'Coding',
    lower: 'AI coding agents',
    titleShort: 'AI Coding Agents',
    description: 'Code generation, agentic coding, IDE integration, terminals',
    verbs: 'write, review, and ship code faster',
    accent: '#2563EB',
    agentTypes: ['ide-assistant', 'autonomous-engineer', 'terminal-agent', 'vibe-coding'],
  },
  {
    slug: 'ai-hr-agents',
    name: 'AI HR Agents',
    short: 'HR',
    menu: 'HR',
    lower: 'AI HR agents',
    titleShort: 'AI HR Agents',
    description: 'Hiring, onboarding, payroll automation, compliance, workforce management',
    verbs: 'automate recruiting, onboarding, and HR workflows',
    accent: '#0891B2',
    agentTypes: ['recruiting', 'hris', 'interviewing', 'hr-automation'],
  },
  {
    slug: 'ai-workflow-agents',
    name: 'AI Workflow Agents',
    short: 'Workflow',
    menu: 'Workflow',
    lower: 'AI workflow agents',
    titleShort: 'AI Workflow Agents',
    description: 'Cross-app orchestration, browser RPA, no-code agent builders',
    verbs: 'automate business processes and orchestrate tasks',
    accent: '#9A3412',
    agentTypes: ['workflow-builder', 'multi-agent-orchestration', 'knowledge-management', 'browser-automation'],
  },
  {
    slug: 'ai-customer-success-agents',
    name: 'AI Customer Success Agents',
    short: 'Customer Success',
    menu: 'Customer Success',
    lower: 'AI customer success agents',
    titleShort: 'AI CS Agents',
    description: 'Churn prevention, health scoring, renewal automation',
    verbs: 'reduce churn, automate onboarding, and drive expansion',
    accent: '#075985',
    agentTypes: ['customer-success'],
  },
  // --- Added 2026-12. Split out of Workflow, Customer Support and Marketing. ---
  {
    slug: 'ai-assistant-agents',
    // "Assistant Agents", never "Assistants" alone: our own guide
    // /resources/guides/ai-agent-vs-ai-assistant says assistants respond to
    // prompts and agents act on their own, and this index lists agents only.
    name: 'AI Assistant Agents',
    short: 'Assistant Agents',
    menu: 'Assistant',
    lower: 'AI assistant agents',
    titleShort: 'AI Assistant Agents',
    description: 'Office and workspace agents, personal agents, AI teammates in Slack and Teams',
    verbs: 'handle email, documents, and day-to-day tasks',
    accent: '#65A30D',
    agentTypes: ['office-agents', 'personal-agent', 'ai-teammate'],
  },
  {
    slug: 'ai-meeting-agents',
    name: 'AI Meeting & Calendar Agents',
    short: 'Meeting & Calendar',
    menu: 'Meeting & Calendar',
    lower: 'AI meeting and calendar agents',
    titleShort: 'AI Meeting Agents',
    description: 'Meeting recording, transcription and notes, calendar scheduling',
    verbs: 'record meetings, capture notes, and manage calendars',
    accent: '#5B21B6',
    agentTypes: ['meeting-intelligence', 'scheduling'],
  },
  {
    slug: 'ai-voice-agents',
    name: 'AI Voice Agents',
    short: 'Voice',
    menu: 'Voice',
    lower: 'AI voice agents',
    titleShort: 'AI Voice Agents',
    description: 'AI receptionists, inbound and outbound phone agents, contact center voice AI',
    verbs: 'answer calls, book appointments, and qualify callers',
    accent: '#D946EF',
    agentTypes: ['voice-agent'],
  },
  {
    slug: 'ai-video-agents',
    name: 'AI Video Agents',
    short: 'Video',
    menu: 'Video',
    lower: 'AI video agents',
    titleShort: 'AI Video Agents',
    description: 'Video creation from a brief, clipping and editing, AI avatars',
    verbs: 'create, edit, and repurpose video',
    accent: '#DC2626',
    agentTypes: ['video-marketing'],
  },
]

const BY_SLUG: Record<string, CategoryDef> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]))

export const CATEGORY_SLUG_LIST: string[] = CATEGORIES.map((c) => c.slug)

export function categoryBySlug(slug: string | null | undefined): CategoryDef | null {
  return (slug && BY_SLUG[slug]) || null
}

export function isCategorySlug(slug: string | null | undefined): boolean {
  return !!slug && slug in BY_SLUG
}

// A slug we do not know (an old row, a typo) still has to print something
// readable, so every label falls back to the slug in title case.
function fromSlug(slug: string): string {
  return slug
    .split('-')
    .map((w) => (w === 'ai' ? 'AI' : w === 'hr' ? 'HR' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ')
}
function fromSlugBare(slug: string): string {
  return fromSlug(slug.replace(/^ai-/, '').replace(/-agents$/, ''))
}

/** "AI Meeting & Calendar Agents" */
export function categoryName(slug: string | null | undefined): string {
  if (!slug) return ''
  return BY_SLUG[slug]?.name ?? fromSlug(slug)
}
/** "Meeting & Calendar", "Customer Support", "Assistant Agents" */
export function categoryShort(slug: string | null | undefined): string {
  if (!slug) return ''
  return BY_SLUG[slug]?.short ?? fromSlugBare(slug)
}
/** "Meeting & Calendar", "Support", "Assistant" - for use before the word "agents". */
export function categoryMenu(slug: string | null | undefined): string {
  if (!slug) return ''
  return BY_SLUG[slug]?.menu ?? fromSlugBare(slug)
}
/** "AI meeting and calendar agents" */
export function categoryLower(slug: string | null | undefined): string {
  if (!slug) return ''
  if (BY_SLUG[slug]) return BY_SLUG[slug].lower
  const n = fromSlug(slug)
  return n.startsWith('AI ') ? 'AI ' + n.slice(3).toLowerCase() : n.toLowerCase()
}

/** "Customer Support", "Assistant", "Meeting & Calendar" - the short label with a
 *  trailing "Agents" dropped, for running text such as "12 Assistant agents". */
export function categoryShortBare(slug: string | null | undefined): string {
  return categoryShort(slug).replace(/ Agents$/, '')
}

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen']
/** "twelve". Every page that says how many categories there are reads this. */
export const CATEGORY_COUNT_WORD: string = COUNT_WORDS[CATEGORIES.length] ?? String(CATEGORIES.length)

/** slug -> full name, for the files that want a plain lookup table. */
export const CATEGORY_NAMES: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.name]))
/** slug -> short label. */
export const CATEGORY_SHORT_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.short]))
/** slug -> menu label. */
export const CATEGORY_MENU_LABELS: Record<string, string> = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c.menu]))

/** "ai-sales-agents, ai-customer-support-agents, ..." for tool descriptions read by AI systems. */
export const CATEGORY_SLUGS_SENTENCE: string = CATEGORY_SLUG_LIST.join(', ')

/** "prospecting, ai-sdr, crm, sales-engagement (sales); helpdesk, ... (support); ..." */
export const AGENT_TYPE_EXAMPLES_SENTENCE: string = CATEGORIES.map(
  (c) => c.agentTypes.join(', ') + ' (' + (c.menu === 'HR' ? 'hr' : c.menu.toLowerCase()) + ')'
).join('; ')

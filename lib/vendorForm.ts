// THE FREE VENDOR-SUPPLIED FORM (Heather 2026-12-10). One file holds the option
// lists and the checks, and both the form (components/FreeVendorForm.tsx) and
// the route (app/api/submit/route.ts) read it, so the two can never disagree.
// EVERY VALUE HERE IS A VALUE THE DATABASE ALREADY STORES OR ITS CHECK ALLOWS:
// billing_period, price_currency, human_in_loop, data_training, contract_type
// and mcp_status are CHECK-constrained columns - a value outside these lists
// would throw the submission away.
import { CATEGORY_SLUG_LIST } from '@/lib/categories'

export const FREE_FORM_VERSION = 'free-v2'

export interface Opt { value: string; label: string }

const UPPER: Record<string, string> = { ai: 'AI', sdr: 'SDR', crm: 'CRM', seo: 'SEO', hris: 'HRIS', hr: 'HR', abm: 'ABM', mcp: 'MCP', ide: 'IDE', cms: 'CMS', api: 'API', cli: 'CLI', sdk: 'SDK', byok: 'BYOK', rest: 'REST' }
export function optionLabel(value: string): string {
  const words = value.split('-').map(w => UPPER[w] ?? w)
  const s = words.join(' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}
const opts = (values: string[]): Opt[] => values.map(v => ({ value: v, label: optionLabel(v) }))

// agent_type is a sub-type of primary_category (rule 64): the form only offers
// the types already in use inside the chosen category.
export const AGENT_TYPES_BY_CATEGORY: Record<string, string[]> = {
  'ai-assistant-agents': ['ai-teammate', 'office-agents', 'personal-agent'],
  'ai-coding-agents': ['autonomous-engineer', 'ide-assistant', 'review-bot', 'terminal-agent', 'vibe-coding'],
  'ai-customer-success-agents': ['customer-success'],
  'ai-customer-support-agents': ['agent-augmentation', 'chatbot', 'conversation-intelligence', 'conversational-ai-platform', 'helpdesk', 'ticket-resolution'],
  'ai-hr-agents': ['employee-engagement', 'hr-automation', 'hris', 'interviewing', 'recruiting'],
  'ai-marketing-agents': ['abm-intent', 'content-creation', 'conversational-marketing', 'email-marketing', 'headless-cms', 'influencer-marketing', 'paid-media', 'seo', 'social-media', 'visual-content', 'web-personalization'],
  'ai-meeting-agents': ['meeting-intelligence', 'scheduling'],
  'ai-research-agents': ['academic-research', 'competitive-intelligence', 'data-intelligence', 'deep-research', 'research-engine', 'research-notes', 'vertical-research'],
  'ai-sales-agents': ['ai-sdr', 'conversation-intelligence', 'conversational-marketing', 'crm', 'inbound-conversion', 'multi-agent-orchestration', 'outreach', 'prospecting', 'revenue-intelligence', 'sales-content', 'sales-engagement'],
  'ai-video-agents': ['video-marketing'],
  'ai-voice-agents': ['voice-agent'],
  'ai-workflow-agents': ['browser-automation', 'conversational-ai-platform', 'fraud-prevention', 'knowledge-management', 'memory-layer', 'multi-agent-orchestration', 'workflow-builder'],
}

// Capability tags already used on audited listings. 'autonomous' and
// 'mcp-server' are left out on purpose: one is a judgment our audit makes, the
// other has its own question with a required documentation link.
export const CAPABILITY_OPTIONS: Opt[] = opts([
  'workflow-builder', 'reporting', 'crm-sync', 'data-analysis', 'scheduling', 'multilingual', 'content-creation',
  'lead-generation', 'no-code', 'personalization', 'ticket-resolution', 'agentic-coding', 'web-search',
  'outbound-automation', 'intent-detection', 'conversation-intelligence', 'campaign-automation', 'citations',
  'code-generation', 'email-optimization', 'multi-file-editing', 'open-source', 'knowledge-base', 'byok',
  'deep-research', 'forecasting', 'omnichannel', 'pipeline-management', 'rest-api', 'brand-voice',
  'browser-automation', 'terminal-agent', 'git-native', 'seo', 'hiring', 'voice-agent', 'video-generation',
  'order-management', 'paid-media', 'approval-controls', 'call-answering', 'social-media',
])
export const MAX_CAPABILITIES = 6

export const SEGMENT_VALUES = ['solo', 'smb', 'mid-market', 'enterprise', 'all']
export const PRICING_MODEL_OPTIONS: Opt[] = opts(['free', 'freemium', 'subscription', 'usage-based', 'one-time', 'custom'])
export const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'AUD', 'CHF', 'NZD']
export const BILLING_PERIOD_OPTIONS: Opt[] = [
  { value: 'monthly', label: 'Per month' },
  { value: 'annual', label: 'Per year' },
  { value: 'usage', label: 'By usage' },
  { value: 'one-time', label: 'Paid once' },
]
export const DEPLOYMENT_METHOD_OPTIONS: Opt[] = [
  { value: 'cloud', label: 'Cloud (hosted by you)' }, { value: 'web', label: 'Web app' }, { value: 'api', label: 'API' },
  { value: 'desktop', label: 'Desktop app' }, { value: 'mobile', label: 'Mobile app' }, { value: 'browser-extension', label: 'Browser extension' },
  { value: 'ide', label: 'IDE plugin' }, { value: 'cli', label: 'Command line' }, { value: 'slack', label: 'Slack app' },
  { value: 'self-hosted', label: 'Self-hosted' }, { value: 'on-premise', label: 'On-premise' },
]
export const DEPLOYMENT_DIFFICULTY_OPTIONS: Opt[] = [
  { value: 'easy', label: 'Easy: sign up and start' },
  { value: 'moderate', label: 'Moderate: some configuration or integration work' },
  { value: 'complex', label: 'Complex: needs engineering or an onboarding project' },
]
export const HUMAN_IN_LOOP_OPTIONS: Opt[] = [
  { value: 'required', label: 'Required: a person approves every action' },
  { value: 'optional', label: 'Optional: approval can be switched on or off' },
  { value: 'not-required', label: 'Not required: it acts without approval' },
]
export const MCP_OPTIONS: Opt[] = [
  { value: 'none', label: 'No MCP support' },
  { value: 'client', label: 'MCP client (connects out to MCP servers)' },
  { value: 'server', label: 'MCP server (external agents connect into us)' },
  { value: 'both', label: 'Both server and client' },
  { value: 'not-sure', label: 'Not sure' },
]
export const CERT_OPTIONS = ['SOC 2 Type II', 'SOC 2 Type I', 'ISO 27001', 'ISO 27701', 'ISO 42001', 'GDPR', 'CCPA', 'HIPAA', 'PCI DSS', 'FedRAMP', 'CSA STAR']
export const DATA_TRAINING_OPTIONS: Opt[] = [
  { value: 'no', label: 'No: customer data is never used to train models' },
  { value: 'opt-in', label: 'Opt-in: only if the customer agrees' },
  { value: 'opt-out', label: 'Opt-out: used unless the customer says no' },
  { value: 'yes', label: 'Yes: customer data is used for training' },
]
export const CONTRACT_OPTIONS: Opt[] = [
  { value: 'monthly', label: 'Month to month' },
  { value: 'annual-only', label: 'Annual only' },
  { value: 'both', label: 'Monthly and annual' },
  { value: 'minimum-term', label: 'Minimum term' },
]

export const LIMITS = { desc: [120, 220], useCase: [20, 140], bestFor: [20, 160], about: 600, integrations: 40, integrationName: 40 } as const

// ---- checks ---------------------------------------------------------------
function httpsUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null
  try { const u = new URL(v.trim()); return u.protocol === 'https:' && u.hostname.includes('.') ? u.toString() : null } catch { return null }
}
const TWO_PART_TLD = /\.(co|com|org|net|ac|gov)\.[a-z]{2}$/
/** The part of a host that names the site: example.com for docs.example.com. */
export function siteOf(url: string): string {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/^www\./, '')
    const parts = h.split('.')
    return parts.slice(TWO_PART_TLD.test(h) ? -3 : -2).join('.')
  } catch { return '' }
}
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map(s => s.trim()).filter(Boolean) : [])
const within = (s: string, r: readonly [number, number] | readonly number[]) => s.length >= r[0] && s.length <= r[1]

export interface VendorSources {
  supplied: string
  form: string
  integrations_none: boolean
  links: Record<string, string>
  // The vendor's MCP and integration answers. Unchecked, so they live here and not in
  // agents.mcp_status / agents.integrations (see lib/vendorSupplied).
  claims: { mcp_status: string | null; integrations: string[] }
}
export interface FreeClean {
  name: string; developer: string; website_url: string; submitter_email: string; short_description: string
  primary_category: string; agent_type: string | null; capability_tags: string[]; use_cases: string[]
  customer_segment: string; best_for: string
  pricing_model: string; starting_price: number | null; price_currency: string; billing_period: string | null; pricing_url: string | null
  deployment_method: string[]; deployment_difficulty: string
  integrations: string[]; mcp_claim: string; mcp_status: string | null; mcp_docs_url: string | null
  human_in_loop: string; logo_url: string; vendor_about: string | null
  security_certifications: string[]; data_training: string | null; contract_type: string | null
  vendor_sources: VendorSources
}
export type FreeResult = { ok: true; clean: FreeClean } | { ok: false; error: string }

/** Checks a free submission and returns it in the shape the database stores.
 *  The route treats this as the authority; the form runs it first for the message. */
export function validateFreeForm(b: Record<string, unknown>): FreeResult {
  const fail = (error: string): FreeResult => ({ ok: false, error })
  const name = str(b.name), developer = str(b.developer)
  if (name.length < 2 || name.length > 80) return fail('Product name is required.')
  if (developer.length < 2 || developer.length > 80) return fail('Company name is required.')
  const website_url = httpsUrl(b.website_url)
  if (!website_url) return fail('A valid website address is required (starting with https://).')
  const site = siteOf(website_url)
  const submitter_email = str(b.submitter_email).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submitter_email)) return fail('A valid work email is required.')
  const short_description = str(b.short_description)
  if (!within(short_description, LIMITS.desc)) return fail('The one-line description must be 120 to 220 characters (currently ' + short_description.length + ').')

  const primary_category = str(b.primary_category)
  if (!CATEGORY_SLUG_LIST.includes(primary_category)) return fail('Please select a category.')
  const typeRaw = str(b.agent_type)
  if (typeRaw && !(AGENT_TYPES_BY_CATEGORY[primary_category] ?? []).includes(typeRaw)) return fail('Please select an agent type from the list for your category.')
  const capability_tags = Array.from(new Set(list(b.capability_tags)))
  if (capability_tags.length < 1 || capability_tags.length > MAX_CAPABILITIES || capability_tags.some(t => !CAPABILITY_OPTIONS.some(o => o.value === t))) return fail('Choose 1 to ' + MAX_CAPABILITIES + ' capabilities from the list.')
  const use_cases = list(b.use_cases)
  if (use_cases.length !== 3 || use_cases.some(u => !within(u, LIMITS.useCase))) return fail('Give three use cases, each ' + LIMITS.useCase[0] + ' to ' + LIMITS.useCase[1] + ' characters.')
  const customer_segment = str(b.customer_segment)
  if (!SEGMENT_VALUES.includes(customer_segment)) return fail('Please select who the product is for.')
  const best_for = str(b.best_for)
  if (!within(best_for, LIMITS.bestFor)) return fail('"Best for" must be ' + LIMITS.bestFor[0] + ' to ' + LIMITS.bestFor[1] + ' characters.')

  const pricing_model = str(b.pricing_model)
  if (!PRICING_MODEL_OPTIONS.some(o => o.value === pricing_model)) return fail('Please select a pricing model.')
  const price_currency = str(b.price_currency) || 'USD'
  if (!CURRENCY_OPTIONS.includes(price_currency)) return fail('Please select a currency from the list.')
  const priceRaw = str(b.starting_price)
  let starting_price: number | null = priceRaw === '' ? null : Number(priceRaw)
  if (starting_price !== null && (!Number.isFinite(starting_price) || starting_price < 0)) return fail('Starting price must be a number, 0 or more.')
  if (pricing_model === 'free') starting_price = 0
  else if (pricing_model !== 'custom' && starting_price === null) return fail('Starting price is required (0 if the entry plan is free).')
  let billing_period: string | null = str(b.billing_period) || null
  if (pricing_model === 'one-time') billing_period = 'one-time'
  else if (pricing_model === 'free' || pricing_model === 'custom') billing_period = null
  else if (!billing_period || !BILLING_PERIOD_OPTIONS.some(o => o.value === billing_period)) return fail('Please select how the starting price is billed.')
  const links: Record<string, string> = {}
  const own = (label: string, v: unknown, extraSites: string[] = []): string | null | false => {
    if (!str(v)) return null
    const u = httpsUrl(v)
    if (!u) { fail(label); return false }
    const s = siteOf(u)
    return s === site || extraSites.includes(s) ? u : false
  }
  const needsPricingPage = pricing_model !== 'free' && pricing_model !== 'custom'
  const pricing_url = own('pricing', b.pricing_url)
  if (pricing_url === false || (needsPricingPage && !pricing_url)) return fail('A link to the pricing page on your own site (' + site + ') is required.')
  if (pricing_url) links.pricing = pricing_url

  const deployment_method = Array.from(new Set(list(b.deployment_method)))
  if (deployment_method.length < 1 || deployment_method.some(d => !DEPLOYMENT_METHOD_OPTIONS.some(o => o.value === d))) return fail('Choose at least one way the product is deployed.')
  const deployment_difficulty = str(b.deployment_difficulty)
  if (!DEPLOYMENT_DIFFICULTY_OPTIONS.some(o => o.value === deployment_difficulty)) return fail('Please select the setup difficulty.')

  const integrations_none = b.no_integrations === true
  const integrations = integrations_none ? [] : Array.from(new Set(str(b.integrations).split(/[,\n]/).map(s => s.trim()).filter(Boolean)))
  if (!integrations_none && integrations.length === 0) return fail('List your integrations, or tick "No integrations".')
  if (integrations.length > LIMITS.integrations || integrations.some(i => i.length > LIMITS.integrationName)) return fail('List up to ' + LIMITS.integrations + ' integrations by name, separated by commas.')
  const integrations_url = own('integrations', b.integrations_url)
  if (integrations.length > 0 && !integrations_url) return fail('A link to the integrations page on your own site (' + site + ') is required.')
  if (integrations_url && integrations.length > 0) links.integrations = integrations_url

  const mcp_claim = str(b.mcp_claim)
  if (!MCP_OPTIONS.some(o => o.value === mcp_claim)) return fail('Please answer the MCP support question.')
  const mcp_status = mcp_claim === 'not-sure' ? null : mcp_claim
  const claimsMcp = mcp_claim === 'client' || mcp_claim === 'server' || mcp_claim === 'both'
  const mcp_docs_url = claimsMcp ? own('mcp', b.mcp_docs_url, ['github.com']) : null
  if (claimsMcp && !mcp_docs_url) return fail('MCP support needs a link to your MCP documentation, on your own site (' + site + ') or your GitHub.')
  if (mcp_docs_url) links.mcp = mcp_docs_url

  const human_in_loop = str(b.human_in_loop)
  if (!HUMAN_IN_LOOP_OPTIONS.some(o => o.value === human_in_loop)) return fail('Please answer the human approval question.')
  // No logo is asked for on the free form (Heather 2026-12-10). A free listing shows the
  // vendor's site icon. The Editorial Review adds a logo we source and host ourselves.
  const logo_url = ''
  const aboutRaw = str(b.vendor_about)
  if (aboutRaw.length > LIMITS.about) return fail('The about paragraph can be up to ' + LIMITS.about + ' characters.')

  // Optional facts: each one is only accepted with the page on the vendor's own site that states it.
  const security_certifications = Array.from(new Set(list(b.security_certifications)))
  if (security_certifications.some(c => !CERT_OPTIONS.includes(c))) return fail('Choose certifications from the list.')
  const security_url = own('security', b.security_url)
  if (security_certifications.length > 0 && !security_url) return fail('Certifications need a link to the security or trust page on your own site (' + site + ') that states them.')
  if (security_url && security_certifications.length > 0) links.security = security_url
  const data_training = str(b.data_training) || null
  if (data_training && !DATA_TRAINING_OPTIONS.some(o => o.value === data_training)) return fail('Choose a data training answer from the list.')
  const data_training_url = own('data training', b.data_training_url)
  if (data_training && !data_training_url) return fail('The data training answer needs a link to the page on your own site (' + site + ') that states it.')
  if (data_training && data_training_url) links.data_training = data_training_url
  const contract_type = str(b.contract_type) || null
  if (contract_type && !CONTRACT_OPTIONS.some(o => o.value === contract_type)) return fail('Choose contract terms from the list.')
  const contract_url = own('contract', b.contract_url)
  if (contract_type && !contract_url) return fail('Contract terms need a link to the page on your own site (' + site + ') that states them.')
  if (contract_type && contract_url) links.contract = contract_url

  return {
    ok: true,
    clean: {
      name, developer, website_url, submitter_email, short_description, primary_category,
      agent_type: typeRaw || null, capability_tags, use_cases, customer_segment, best_for,
      pricing_model, starting_price, price_currency, billing_period, pricing_url: pricing_url || null,
      deployment_method, deployment_difficulty, integrations, mcp_claim, mcp_status, mcp_docs_url: mcp_docs_url || null,
      human_in_loop, logo_url, vendor_about: aboutRaw || null,
      security_certifications, data_training, contract_type,
      vendor_sources: { supplied: new Date().toISOString().slice(0, 10), form: FREE_FORM_VERSION, integrations_none, links, claims: { mcp_status, integrations } },
    },
  }
}

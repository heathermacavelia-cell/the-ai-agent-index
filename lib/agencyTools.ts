// ONE HOME FOR AGENCY TOOL NAMES, 2026-10-08. Until now the hub and the listing
// page each kept their own TOOL_LABELS map, the two drifted, and the hub's Tools
// filter showed Make, OpenAI, Python, HubSpot, React and Anthropic twice because
// some rows stored "Make" and others "make". Every agency surface now reads tools
// through normalizeTools() and labels them through toolLabel().
//
// Stored values are lowercase slugs ("microsoft-365"). The submit form already
// slugifies; normalizeTools() also folds the Claude aliases into "anthropic".

export const TOOL_LABELS: Record<string, string> = {
  'anthropic': 'Anthropic Claude',
  'openai': 'OpenAI',
  'langchain': 'LangChain',
  'hugging-face': 'Hugging Face',
  'h2o-ai': 'H2O.ai',
  'make': 'Make',
  'n8n': 'n8n',
  'zapier': 'Zapier',
  'pickaxe': 'Pickaxe',
  'hubspot': 'HubSpot',
  'salesforce': 'Salesforce',
  'mulesoft': 'MuleSoft',
  'voiceflow': 'Voiceflow',
  'botpress': 'Botpress',
  'twilio': 'Twilio',
  'xero': 'Xero',
  'simpro': 'simPRO',
  'shopify': 'Shopify',
  'microsoft-365': 'Microsoft 365',
  'google-workspace': 'Google Workspace',
  'aws': 'AWS',
  'aws-bedrock': 'AWS Bedrock',
  'aws-lambda': 'AWS Lambda',
  'azure': 'Azure',
  'google-cloud': 'Google Cloud',
  'python': 'Python',
  'typescript': 'TypeScript',
  'react': 'React',
  'node.js': 'Node.js',
  'fastapi': 'FastAPI',
  'crm-integrations': 'CRM Integrations',
  'lead-qualification': 'Lead Qualification',
  'automated-follow-up': 'Automated Follow-up',
  // Added 2026-10-09 for heabsy (its own product terms, kept as submitted - Ez-AI ruling 10-08).
  'heabsy-ai-inference': 'Heabsy AI Inference',
  'openai-compatible-api': 'OpenAI-compatible API',
  'anthropic-compatible-api': 'Anthropic-compatible API',
  'open-weight-llms': 'Open-weight LLMs',
  'rag': 'RAG',
  'elevenlabs': 'ElevenLabs',
  'twilio-voice': 'Twilio Voice',
  'telegram-bot-api': 'Telegram Bot API',
  'whatsapp-business-api': 'WhatsApp Business API',
  'instagram-messaging-api': 'Instagram Messaging API',
  'mcp': 'MCP',
  'cloudflare-workers': 'Cloudflare Workers',
}

// Different spellings of one tool. Anthropic's model is Claude, so all three are one tool.
const TOOL_ALIASES: Record<string, string> = {
  'claude': 'anthropic',
  'anthropic-claude': 'anthropic',
  // Four more spellings found on live rows 2026-12-13.
  'anthropic-(claude)': 'anthropic',
  'claude-(anthropic)': 'anthropic',
  'open-ai': 'openai',
  'huggingface': 'hugging-face',
}

export function normalizeTool(value: string): string {
  const slug = String(value).trim().toLowerCase().replace(/\s+/g, '-')
  return TOOL_ALIASES[slug] ?? slug
}

// Normalised, de-duplicated, original order kept.
export function normalizeTools(values: unknown): string[] {
  if (!Array.isArray(values)) return []
  const out: string[] = []
  for (const v of values) {
    const t = normalizeTool(String(v))
    if (t && !out.includes(t)) out.push(t)
  }
  return out
}

// A tool nobody has labelled yet still renders properly: "foo-bar" -> "Foo Bar".
export function toolLabel(slug: string): string {
  return TOOL_LABELS[slug] ?? slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
}

// TOOLS THAT ARE ALSO LIVE AGENT LISTINGS, 2026-10-12. Heather, on Exelab: "shouldn't the agency link to the
// agent polyant where it talks about it". An agency page links a tool to its agent listing ONLY through this
// list - never by matching slugs automatically, because a matching slug is not always the same product (an
// agency's "gemini" means Google's model; our `gemini` row is the Gemini app). Check the entity before adding.
// `prose` is the exact, case-sensitive name linked on its FIRST mention in the description; null means the
// tool pill links but the description does not (Make is an everyday word).
export const TOOL_AGENT_LINKS: Record<string, { agentSlug: string; prose: string | null }> = {
  'polyant': { agentSlug: 'polyant', prose: 'Polyant' },
  'n8n': { agentSlug: 'n8n', prose: 'n8n' },
  'zapier': { agentSlug: 'zapier', prose: 'Zapier' },
  'make': { agentSlug: 'make', prose: null },
}

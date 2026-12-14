import { createClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { normalizeCustomerSegment } from '@/lib/taxonomy'

const GOAL_TAGS: Record<string, string[]> = {
  leads: ['lead-generation', 'outbound-automation', 'email-optimization', 'intent-detection'],
  support: ['ticket-resolution', 'chat', 'omnichannel', 'autonomous', 'escalation'],
  research: ['web-search', 'citations', 'deep-research', 'literature-review', 'data-analysis'],
  content: ['content-creation', 'brand-voice', 'seo', 'campaign-automation'],
  coding: ['code-generation', 'agentic-coding', 'ide', 'multi-file-editing', 'autocomplete'],
  workflow: ['workflow-builder', 'autonomous', 'no-code', 'crm-sync', 'scheduling'],
}

const BUDGET_ORDER: Record<string, number> = {
  free: 0, freemium: 1, subscription: 2, 'usage-based': 2, 'one-time': 2, custom: 3,
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const goal = searchParams.get('goal') ?? ''
  // Old saved quiz links used b2c / b2b for these two sizes.
  const rawSize = searchParams.get('size') ?? ''
  const size = rawSize === 'b2c' ? 'solo' : rawSize === 'b2b' ? 'mid-market' : rawSize
  const integration = searchParams.get('integration') ?? ''
  const budget = searchParams.get('budget') ?? ''
  const technical = searchParams.get('technical') ?? ''

  const supabase = createClient()
  const { data: agents } = await supabase
    .from('agents')
    .select('id, name, slug, short_description, website_url, favicon_domain, logo_url, pricing_model, editorial_rating, editorial_rating_notes, rating_avg, rating_count, capability_tags, integrations, deployment_difficulty, customer_segment')
    .eq('is_active', true)
    .or('pricing_model.is.null,pricing_model.neq.discontinued')

  if (!agents) return NextResponse.json([])

  const goalTags = GOAL_TAGS[goal] ?? []
  const budgetLevel = BUDGET_ORDER[budget] ?? 3
  const technicalLevels: Record<string, number> = { easy: 0, moderate: 1, complex: 2 }
  const userTechLevel = technicalLevels[technical] ?? 2

  const scored = agents
    .map((agent) => {
      let score = 0
      const agentBudgetLevel = BUDGET_ORDER[agent.pricing_model] ?? 3
      const agentTechLevel = technicalLevels[agent.deployment_difficulty ?? 'easy'] ?? 0
      const tags: string[] = agent.capability_tags ?? []
      const integrations: string[] = agent.integrations ?? []

      // Goal match — most important signal
      const tagMatches = tags.filter(t => goalTags.includes(t)).length
      score += tagMatches * 10

      // Budget fit — must not exceed user budget
      // Free budget: allow free + freemium only
      if (budget === 'free' && (agent.pricing_model === 'free' || agent.pricing_model === 'freemium')) score += 8
      else if (budget === 'free') score -= 50
      else if (agentBudgetLevel <= budgetLevel) score += 8
      else score -= 50

      // Technical fit — must not exceed user technical level
      if (agentTechLevel <= userTechLevel) score += 5
      else score -= 15

       // Segment match. 'both' means "serves all team sizes" and scores at the
      // consolation tier rather than the exact-match tier, because the value is
      // editorial and has not been verified row by row.
      // Legacy b2b keeps its old scores: exact for 51-500, consolation for 2-50.
      const seg = normalizeCustomerSegment(agent.customer_segment)
      if (seg === size) score += 6
      else if (seg === 'b2b' && size === 'mid-market') score += 6
      else if (seg === 'all') score += 3
      else if (seg === 'b2b' && size === 'smb') score += 3

      // Integration match
      if (integration !== 'none' && integrations.some(i => i.toLowerCase().includes(integration.toLowerCase()))) score += 8

      // Quality signal
      const rating = agent.editorial_rating ?? agent.rating_avg ?? 0
      score += rating * 2

      return { ...agent, score }
    })
    .filter(a => a.score > 10)
    .sort((a, b) => b.score - a.score)
    .filter((a, index, self) => self.findIndex(b => b.name.toLowerCase().replace(/\s/g, '') === a.name.toLowerCase().replace(/\s/g, '')) === index)
    .slice(0, 5)

  return NextResponse.json(scored)
}
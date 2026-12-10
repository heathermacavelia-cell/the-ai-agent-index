export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'

// Named public columns only (2026-12-10). The four submitter_* columns hold a
// person's name, job title, company type and email address: they are private
// and must never be returned here. A new column on `stacks` stays out of this
// feed until it is added to this list on purpose.
const PUBLIC_STACK_COLUMNS =
  'id, name, slug, tagline, description, workflow_goal, primary_category, team_size, difficulty, is_editorial, is_community, is_active, is_approved, upvote_count, created_at, updated_at, status, submission_agents, meta_title, meta_description'

export async function GET(request: Request) {
  const supabase = createClient()
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const difficulty = searchParams.get('difficulty')
  const agent = searchParams.get('agent')

  let query = supabase
    .from('stacks')
    .select(PUBLIC_STACK_COLUMNS)
    .eq('is_active', true)
    .eq('is_approved', true)

  if (category) query = query.eq('primary_category', category)
  if (difficulty) query = query.eq('difficulty', difficulty)

  const { data: stacks } = await query
    .order('is_editorial', { ascending: false })
    .order('upvote_count', { ascending: false })

  const { data: stackAgents } = await supabase
    .from('stack_agents')
    .select('*')
    .order('step_order')

  const filtered = agent
    ? (stackAgents ?? [])
        .filter(sa => sa.agent_slug === agent)
        .map(sa => sa.stack_id)
    : null

  const filteredStacks = filtered
    ? (stacks ?? []).filter(s => filtered.includes(s.id))
    : stacks ?? []

  const result = filteredStacks.map(stack => ({
    ...stack,
    agents: (stackAgents ?? [])
      .filter(sa => sa.stack_id === stack.id)
      .sort((a, b) => a.step_order - b.step_order),
  }))

  return NextResponse.json(result, {
    headers: { 'Cache-Control': 'public, s-maxage=3600', 'Content-Type': 'application/json' },
  })
}
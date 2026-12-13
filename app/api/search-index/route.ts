// The small name list the search box's suggestions are built from (2026-12-13).
// Names and addresses only - nothing that is not already on a public page. The browser loads it once,
// the first time a search box is clicked, and filters it locally, so typing sends no requests.
export const dynamic = 'force-dynamic'
import { createClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'

const PAGE = 1000

export async function GET() {
  const supabase = createClient()
  try {
    // Agents are read in pages: a single query stops at 1,000 rows.
    const agents: [string, string, string | null][] = []
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from('agents')
        .select('name, slug, developer')
        .eq('is_active', true)
        .order('slug')
        .range(from, from + PAGE - 1)
      if (error || !data) throw new Error('agents')
      for (const a of data) agents.push([a.name, a.slug, a.developer ?? null])
      if (data.length < PAGE) break
    }
    const [agencyRes, guideRes] = await Promise.all([
      supabase.from('agencies').select('name, slug, headquarters').eq('is_active', true).order('slug').limit(PAGE),
      supabase.from('guides').select('title, slug').eq('is_active', true).order('slug').limit(PAGE),
    ])
    if (agencyRes.error || guideRes.error) throw new Error('lists')
    return NextResponse.json(
      {
        agents,
        agencies: (agencyRes.data ?? []).map((a) => [a.name, a.slug, a.headquarters ?? null]),
        guides: (guideRes.data ?? []).map((g) => [g.title, g.slug]),
      },
      { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400' } },
    )
  } catch {
    // No list = no suggestions; the search box itself still works.
    return NextResponse.json({ agents: [], agencies: [], guides: [] }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  }
}

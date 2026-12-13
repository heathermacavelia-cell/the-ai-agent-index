import { cache } from 'react'
import { createClient } from '@/lib/supabase'

/**
 * Live count of active agents. Single source of truth for any surface that
 * publishes a figure. Returns null if the query fails, and every caller must
 * handle null by printing no number rather than a remembered one.
 *
 * Do not hardcode this value anywhere. It has been wrong by as much as 88.
 */
export const getActiveAgentCount = cache(async (): Promise<number | null> => {
  const supabase = createClient()
  const { count, error } = await supabase
    .from('agents')
    .select('slug', { count: 'exact', head: true })
    .eq('is_active', true)

  if (error) return null
  return count ?? null
})

/**
 * Live count of active agency listings. The same rule as above: one helper for
 * every page that prints the figure, null on a failed read, never typed.
 */
export const getActiveAgencyCount = cache(async (): Promise<number | null> => {
  const supabase = createClient()
  const { count, error } = await supabase
    .from('agencies')
    .select('slug', { count: 'exact', head: true })
    .eq('is_active', true)

  if (error) return null
  return count ?? null
})

// THE NAME. A research project hosted by MIT is also called "the AI Agent Index"
// (aiagentindex.mit.edu). Heather 2026-12-09: say plainly that we are not
// affiliated. One sentence, used by /about, llms.txt, llms-full.txt and the
// Organization data, so the pages can never word it differently.
export const NOT_MIT_SENTENCE = 'The AI Agent Index at theaiagentindex.com is an independent business directory. It is not affiliated with the AI Agent Index research project hosted by MIT at aiagentindex.mit.edu.'


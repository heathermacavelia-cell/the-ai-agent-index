import { cache } from 'react'
import type { Metadata } from 'next'
import { metadataWithYear, withAuditYear } from '@/lib/titleYear'
import { createClient } from '@/lib/supabase'
import { EDITOR } from '@/lib/editor'

/**
 * Guide dates come from the DB, never from code.
 *
 * Why: every guide used to hardcode `datePublished` in TSX (which disagreed with the
 * database on six of them) and compute `dateModified: new Date()` at render, which told
 * Google all 33 guides were modified TODAY, every day, forever. A freshness claim we
 * make to a search engine has to be true.
 *
 * `last_audited_at` is stamped ONLY when a human re-reads and verifies the guide's
 * content. A code fix does not stamp it. Same rule as alternatives.last_audited_at:
 * corrections are not audits.
 */
export interface GuideMeta {
  published_at: string | null
  last_audited_at: string | null
  audited_by: string | null
}

export const getGuideMeta = cache(async (slug: string): Promise<GuideMeta | null> => {
  const supabase = createClient()
  const { data } = await supabase
    .from('guides')
    .select('published_at, last_audited_at, audited_by')
    .eq('slug', slug)
    .maybeSingle()
  return (data as GuideMeta) ?? null
})

/** Full ISO 8601 timestamp with timezone ("2026-05-13T14:02:11.000Z"), or null.
 *  Google's Rich Results Test flags a bare date as an invalid datetime with no timezone. */
export function isoDate(ts: string | null | undefined): string | null {
  if (!ts) return null
  const d = new Date(ts)
  return isNaN(d.getTime()) ? null : d.toISOString()
}

/**
 * "Updated July 2026 by Heather MacAvelia", or null. The guides' structured data
 * names the editor as author, so the page shows the same name (audit 2026-11-07).
 * Returns null rather than a guess when the guide has never been audited. A missing
 * date is honest; a wrong one is not.
 */
export function updatedLabel(ts: string | null | undefined): string | null {
  if (!ts) return null
  const d = new Date(ts)
  if (isNaN(d.getTime())) return null
  return 'Updated ' + d.toLocaleDateString('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  }) + ' by ' + EDITOR.name
}

/** A guide's metadata, with the year in its titles following the guide's last audit (lib/titleYear). */
export async function guideMetadata(slug: string, base: Metadata): Promise<Metadata> {
  const meta = await getGuideMeta(slug)
  return metadataWithYear(base, meta?.last_audited_at)
}

/** The same rule for the headings and structured data inside a guide page. */
export function guideYear(meta: GuideMeta | null): (text: string) => string {
  return (text) => withAuditYear(text, meta?.last_audited_at)
}

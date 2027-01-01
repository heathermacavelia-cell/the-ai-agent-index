import type { Metadata } from 'next'

/**
 * The year in a page title is the year we last audited the page, not a typed one
 * (Heather, 2027-01-01). Titles are stored with the year written in, "(2026)" or
 * "Review 2026" or "Alternatives in 2026". When the stored audit date is in another year, the year shown
 * follows the audit date, so a title moves to the new year on the day the page is
 * re-audited and never before. A title with no year, and a page that has never
 * been audited, are returned unchanged.
 */
export function auditYear(auditedAt: string | null | undefined): number | null {
  if (!auditedAt) return null
  const d = new Date(auditedAt)
  if (Number.isNaN(d.getTime())) return null
  return Number(d.toLocaleDateString('en-US', { year: 'numeric', timeZone: 'America/Toronto' }))
}

// Any year from 2026 on that follows a space or "(" and ends the title or comes before ")", ":" or "?".
// Earlier years are facts ("Since 2017"), never the title's own year. Checked against every stored title 2027-01-01.
const YEAR_IN_TITLE = /(\(|\s)20(?:2[6-9]|[3-9]\d)(?=\)|:|\?|$)/

export function withAuditYear<T extends string | null | undefined>(title: T, auditedAt: string | null | undefined): T {
  const year = auditYear(auditedAt)
  if (!title || !year) return title
  return title.replace(YEAR_IN_TITLE, (_m, before: string) => before + year) as T
}

/** The newest of several dates, for pages that list many things (MCP servers, stacks, guides). */
export function latestDate(dates: Array<string | null | undefined>): string | null {
  let best: string | null = null
  let bestTime = -Infinity
  for (const d of dates) {
    const time = d ? new Date(d).getTime() : NaN
    if (!Number.isNaN(time) && time > bestTime) { best = d as string; bestTime = time }
  }
  return best
}

/** Page metadata with the year in its title, social title and Twitter title following one date. */
export function metadataWithYear(base: Metadata, date: string | null | undefined): Metadata {
  const swap = (v: unknown) => (typeof v === 'string' ? withAuditYear(v, date) : v)
  return {
    ...base,
    title: swap(base.title) as Metadata['title'],
    ...(base.openGraph ? { openGraph: { ...base.openGraph, ...(base.openGraph.title ? { title: swap(base.openGraph.title) } : {}) } as Metadata['openGraph'] } : {}),
    ...(base.twitter ? { twitter: { ...base.twitter, ...(base.twitter.title ? { title: swap(base.twitter.title) } : {}) } as Metadata['twitter'] } : {}),
  }
}

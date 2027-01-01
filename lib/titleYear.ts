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

const YEAR_IN_TITLE = /(\(|\bReview |\bAlternatives (?:for \w+ )?(?:in )?)20\d\d(?=\)|:|$)/

export function withAuditYear<T extends string | null | undefined>(title: T, auditedAt: string | null | undefined): T {
  const year = auditYear(auditedAt)
  if (!title || !year) return title
  return title.replace(YEAR_IN_TITLE, (_m, before: string) => before + year) as T
}

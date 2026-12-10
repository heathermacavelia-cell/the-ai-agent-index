// Same-company test for the sponsor strip. Ruled 2026-09-21c: a sponsor is
// never advertised on a listing from its own parent company (Instantly's
// banner must not sit on Instantly's other listing). Compares the stored
// developer, ignoring case, punctuation and a trailing Inc/LLC/Ltd/Corp.
// Used by components/AgentListingBanner.tsx (which listings show the strip)
// and lib/placements.ts (which listings are recorded as showing it), so the
// two can never disagree.
export function sameCompany(a: unknown, b: unknown): boolean {
  const norm = (v: unknown) => String(v ?? '').toLowerCase().replace(/[.,]/g, ' ')
    .replace(/\b(inc|llc|ltd|corp|corporation)\b/g, ' ').replace(/\s+/g, ' ').trim()
  const x = norm(a)
  return x !== '' && x === norm(b)
}

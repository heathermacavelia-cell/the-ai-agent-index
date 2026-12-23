// Who may change their own website link from the vendor dashboard.
// Ruled by Heather 2026-12-23: paid listings only. On every other listing the link
// is locked, because dashboard changes to it go live without review and a free
// vendor used it to put a tracking link on their page.
//  - 'managed' (Featured or a sponsor) and 'legacy' (Noded) pay us
//  - 'review' is the $39 Editorial Review. The submitter picks that tier on the form,
//    so it only counts once we have audited the listing.
// Affiliates do not pay, so they are locked too.
export function canEditWebsite(agent: { submitted_tier?: string | null; last_verified_at?: string | null } | null | undefined): boolean {
  if (!agent) return false
  if (agent.submitted_tier === 'managed' || agent.submitted_tier === 'legacy') return true
  return agent.submitted_tier === 'review' && !!agent.last_verified_at
}

import { createServiceClient } from '@/lib/supabase'

// AUDITED VS FREE LISTINGS, MEASURED - Heather 2026-12-07: the numbers are
// published "as long as we can back it up" and must update by themselves,
// never be typed in.
//
// One database function (listing_audit_numbers) returns, for the last 28
// finished days in the daily summary table:
//   - how many listings are in each group (active, and listed before the 28
//     days began; audited = it has a last_verified_at date),
//   - the MEDIAN number of AI reads of the listing page itself in each group
//     ("a typical listing" in the wording),
//   - the share of each group with at least one Microsoft Copilot citation of
//     its listing page in the newest Bing reading.
//
// THE WORDING SAYS WHAT WAS MEASURED AND NOTHING MORE: "were read N times as
// often", never "an audit causes". Audited listings are also longer, rated and
// linked from more pages, and we chose which listings to audit.
//
// FAIL SAFE: a wrong number is worse than no number. If the measurement is
// missing, old, built on a small group, or does not show a clear difference,
// every function here returns null and the page prints its wording without a
// number.

export const AUDIT_MIN_RATIO = 1.5      // audited median must be at least this many times the free median
export const AUDIT_MIN_GROUP = 30       // listings needed in each group
export const AUDIT_MAX_AGE_DAYS = 45    // the newest day measured may be no older than this

export interface AuditNumbers {
  through: string            // last day measured, YYYY-MM-DD
  auditedN: number
  freeN: number
  auditedMedian: number
  freeMedian: number
  auditedCopilotPct: number | null
  freeCopilotPct: number | null
  bingPulledOn: string | null
}

const DAY = 86400000
const ageDays = (day: string, now: number) => (now - Date.parse(day + 'T00:00:00Z')) / DAY

// Returns null unless every fail-safe passes.
export async function readAuditNumbers(now: number = Date.now()): Promise<AuditNumbers | null> {
  try {
    const svc = createServiceClient()
    const { data, error } = await svc.rpc('listing_audit_numbers')
    const row: any = Array.isArray(data) ? data[0] : data
    if (error || !row || !row.through) return null
    const n: AuditNumbers = {
      through: String(row.through).slice(0, 10),
      auditedN: Number(row.audited_n),
      freeN: Number(row.free_n),
      auditedMedian: Math.round(Number(row.audited_median)),
      freeMedian: Math.round(Number(row.free_median)),
      auditedCopilotPct: row.audited_copilot_pct == null ? null : Number(row.audited_copilot_pct),
      freeCopilotPct: row.free_copilot_pct == null ? null : Number(row.free_copilot_pct),
      bingPulledOn: row.bing_pulled_on ? String(row.bing_pulled_on).slice(0, 10) : null,
    }
    if (![n.auditedN, n.freeN, n.auditedMedian, n.freeMedian].every((v) => Number.isFinite(v))) return null
    if (n.auditedN < AUDIT_MIN_GROUP || n.freeN < AUDIT_MIN_GROUP) return null
    if (n.freeMedian < 1 || n.auditedMedian < n.freeMedian * AUDIT_MIN_RATIO) return null
    const age = ageDays(n.through, now)
    if (!(age >= 0 && age <= AUDIT_MAX_AGE_DAYS)) return null
    return n
  } catch {
    return null
  }
}

// "about three times" - chosen from the measured ratio, never typed.
export function ratioWord(ratio: number): string {
  if (ratio < 1.75) return 'about one and a half times'
  if (ratio < 2.25) return 'about twice'
  if (ratio < 2.75) return 'about two and a half times'
  if (ratio < 3.5) return 'about three times'
  if (ratio < 4.5) return 'about four times'
  return 'more than four times'
}

const longDate = (day: string) =>
  new Date(day + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

// The Copilot half is only printed when the Bing reading is recent and shows
// audited listings clearly ahead.
function copilotOk(n: AuditNumbers, now: number): boolean {
  if (n.auditedCopilotPct == null || n.freeCopilotPct == null || !n.bingPulledOn) return false
  const age = ageDays(n.bingPulledOn, now)
  if (!(age >= 0 && age <= AUDIT_MAX_AGE_DAYS)) return false
  const a = Math.round(n.auditedCopilotPct)
  const f = Math.round(n.freeCopilotPct)
  return a >= 5 && a >= f * AUDIT_MIN_RATIO
}

// The dated sentence for /advertise and /about. Null when there is nothing safe to print.
export function auditNumbersSentence(n: AuditNumbers | null, now: number = Date.now()): string | null {
  if (!n) return null
  const reads = 'In the four weeks to ' + longDate(n.through) + ', AI systems read a typical audited listing '
    + n.auditedMedian.toLocaleString('en-US') + ' times and a typical free listing '
    + n.freeMedian.toLocaleString('en-US') + (n.freeMedian === 1 ? ' time.' : ' times.')
  if (!copilotOk(n, now)) return reads
  return reads + ' Audited listings were also cited in Microsoft Copilot answers more often: '
    + Math.round(n.auditedCopilotPct as number) + '% of them, against '
    + Math.round(n.freeCopilotPct as number) + '% of free listings.'
}

// For /submit: "about three times", or null.
export function auditRatioWord(n: AuditNumbers | null): string | null {
  return n ? ratioWord(n.auditedMedian / n.freeMedian) : null
}

// The paragraph beside the free / $39 choice on /submit (wording approved by
// Heather 2026-12-07, corrected by her the same day). Comparison pages are
// automatic for EVERY listing again from 2026-12-10, so they are not named
// here as an audited-only benefit. Audited listings are
// "eligible for" guides and alternatives pages, never "get".
export function submitAuditLine(n: AuditNumbers | null, reviewPrice: string): string {
  const word = auditRatioWord(n)
  return 'A free listing is live and checked for the basics. '
    + (word
      ? 'An audited listing is the one AI systems use more. Last month they read a typical audited listing ' + word + ' as often as a free one, and only audited listings get a rating and are eligible for our guides and alternatives pages. '
      : 'Only audited listings get a rating and are eligible for our guides and alternatives pages. ')
    + 'The review is ' + reviewPrice + ', once.'
}

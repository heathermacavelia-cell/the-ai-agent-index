import { createClient, createServiceClient } from '@/lib/supabase'
import { fetchAllRows } from '@/lib/fetchAllRows'

// VERIFIED VS FREE AGENCY PROFILES, MEASURED (Heather 2026-12-09). The sentence
// beside the choice on /submit-agency. Computed live from our own logs
// (ai_reads_by_path, last 30 days), never typed.
//
// "A typical profile" is the MEDIAN. The verified figure is rounded DOWN and the
// free figure UP, so rounding never flatters the paid side. The free group is
// the older free profiles (listing_tier 'free'): new Basic pages are left out
// because the table has no "went live on" date and a page that has been live for
// a day would drag the free figure down unfairly.
//
// THE WORDING SAYS WHAT WAS MEASURED: "read", never that verifying causes it.
// FAIL SAFE: if a group is too small, the logs cannot be read, or the gap is not
// clear, this returns null and the page prints no number.

export const AGENCY_MIN_VERIFIED = 3
export const AGENCY_MIN_FREE = 10
export const AGENCY_MIN_RATIO = 1.5
const DAY = 86400000

function median(v: number[]): number {
  const s = [...v].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export async function agencyReadsSentence(now: number = Date.now()): Promise<string | null> {
  try {
    const svc = createServiceClient()
    const pub = createClient()
    const [{ data: reads, error }, { data: agencies }] = await Promise.all([
      fetchAllRows<{ path: string; reads: number }>((from, to) =>
        svc.rpc('ai_reads_by_path', { days: 30 }).order('path', { ascending: true }).order('reads', { ascending: true }).range(from, to)
      ),
      pub.from('agencies').select('slug, listing_tier, verified_until, created_at').eq('is_active', true),
    ])
    if (error || !reads || !agencies) return null
    const bySlug = new Map<string, number>()
    for (const r of reads) {
      const p = r.path.split('?')[0]
      if (!p.startsWith('/agencies/')) continue
      const slug = p.slice(10)
      if (!slug || slug.includes('/')) continue
      bySlug.set(slug, (bySlug.get(slug) ?? 0) + (Number(r.reads) || 0))
    }
    const verified: number[] = []
    const free: number[] = []
    for (const a of agencies as { slug: string; listing_tier: string; verified_until: string | null; created_at: string }[]) {
      // Only profiles that existed for the whole 30 days.
      if (!(now - Date.parse(a.created_at) >= 30 * DAY)) continue
      const n = bySlug.get(a.slug) ?? 0
      if (a.listing_tier === 'verified' && a.verified_until && Date.parse(a.verified_until) > now) verified.push(n)
      else if (a.listing_tier === 'free') free.push(n)
    }
    if (verified.length < AGENCY_MIN_VERIFIED || free.length < AGENCY_MIN_FREE) return null
    const v = Math.floor(median(verified))
    const f = Math.ceil(median(free))
    if (f < 1 || v < f * AGENCY_MIN_RATIO) return null
    const date = new Date(now).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    return 'In the 30 days to ' + date + ', AI systems read a typical verified agency profile ' + v.toLocaleString('en-US')
      + ' times and a typical free listing ' + f.toLocaleString('en-US') + (f === 1 ? ' time.' : ' times.')
  } catch {
    return null
  }
}

import { withAuditYear } from '@/lib/titleYear'
import { createServiceClient } from '@/lib/supabase'

// Vendor stats: the numbers behind the stats panel in the vendor dashboard and
// the vendor emails. Everything is read through the vendor_stats() database
// function, which only the service role may run.
//
// THE START DATES, and they matter:
//  - From STATS_EPOCH on, human views and clicks are clean: our own browsers
//    and preview builds are not counted (lib/internalVisit.ts).
//  - Between HUMAN_HISTORY_FROM and STATS_EPOCH they are shown too (Heather
//    2026-12-06), minus what we can identify as ours: views that arrived from a
//    preview build, and every view on a day we edited or verified that listing.
//    That errs low: a real visitor on an edit day is dropped as well.
//  - Nothing before HUMAN_HISTORY_FROM: until 2026-09-25 human views were
//    counted on the server and scrapers counted as people.
//  - AI reads are shown from AI_EPOCH. The live-answer fetchers (ChatGPT-User,
//    Claude-User, Perplexity-User) were first recognised on that day.
// The words on screen are "views" and "reads", never "visitors" or "people":
// no visitor identifier of any kind is stored.

export const STATS_EPOCH = '2026-12-06T17:38:00Z'
export const HUMAN_HISTORY_FROM = '2026-09-26T00:00:00Z'
export const AI_EPOCH = '2026-11-09T00:00:00Z'
export const STATS_WINDOWS = [7, 28, 90]
// The day we began recording which of our own pages a reader came from.
export const INTERNAL_SOURCE_FROM = '2026-12-08'

export type AiKind = 'live' | 'search' | 'training'

// What each AI system's reader is for, from each company's own crawler docs.
const AI_SYSTEMS: Record<string, { owner: string; kind: AiKind }> = {
  'ChatGPT-User': { owner: 'ChatGPT', kind: 'live' },
  'Claude-User': { owner: 'Claude', kind: 'live' },
  'Claude-Web': { owner: 'Claude', kind: 'live' },
  'Perplexity-User': { owner: 'Perplexity', kind: 'live' },
  NotebookLM: { owner: 'Google NotebookLM', kind: 'live' },
  'OAI-SearchBot': { owner: 'ChatGPT search', kind: 'search' },
  'Claude-SearchBot': { owner: 'Claude search', kind: 'search' },
  PerplexityBot: { owner: 'Perplexity', kind: 'search' },
  YouBot: { owner: 'You.com', kind: 'search' },
  Applebot: { owner: 'Apple', kind: 'search' },
  'AzureAI-SearchBot': { owner: 'Microsoft Azure AI', kind: 'search' },
  GPTBot: { owner: 'OpenAI', kind: 'training' },
  ClaudeBot: { owner: 'Anthropic', kind: 'training' },
  'anthropic-ai': { owner: 'Anthropic', kind: 'training' },
  GoogleOther: { owner: 'Google', kind: 'training' },
  'Google-CloudVertexBot': { owner: 'Google Vertex AI', kind: 'training' },
  Bytespider: { owner: 'ByteDance', kind: 'training' },
  CCBot: { owner: 'Common Crawl', kind: 'training' },
  FacebookBot: { owner: 'Meta', kind: 'training' },
  'cohere-ai': { owner: 'Cohere', kind: 'training' },
  Diffbot: { owner: 'Diffbot', kind: 'training' },
}

// Owner and purpose of one AI reader, for the panel and the vendor emails.
// A reader we have not classified is shown under its own name as training.
export function aiSystem(bot: string): { bot: string; owner: string; kind: AiKind } {
  const known = AI_SYSTEMS[bot]
  return { bot, owner: known?.owner ?? bot, kind: known?.kind ?? 'training' }
}

export interface VendorAgent {
  name: string
  slug: string
  submitted_tier: string | null
  last_verified_at: string | null
}

// Who gets the full panel: listings that pay us. Heather's word on the Stripe
// payment is the record, and it is written to submitted_tier ('managed' =
// Featured or a category sponsor, 'legacy' = Noded). Affiliates do not pay.
export function isPayingListing(agent: VendorAgent): boolean {
  return agent.submitted_tier === 'managed' || agent.submitted_tier === 'legacy'
}

// A search someone typed may carry something personal. Anything that looks
// like an email address, a phone number, a web address or a self-introduction
// is dropped rather than shown to a vendor. This is a screen, not a guarantee.
export function safeQuery(q: unknown): string | null {
  if (typeof q !== 'string') return null
  const s = q.replace(/\s+/g, ' ').trim()
  if (s.length < 3) return null
  if (/[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(s)) return null
  if (/(?:\+?\d[\s().-]?){7,}/.test(s)) return null
  if (/https?:\/\/|www\./i.test(s)) return null
  if (/\b(my name is|i am called|this is [A-Z][a-z]+ from|call me at|reach me at)\b/i.test(s)) return null
  if (/\b(mr|mrs|ms|dr)\.? [A-Z][a-z]+/.test(s)) return null
  return s.length > 160 ? s.slice(0, 157) + '...' : s
}

interface RawStats {
  totals: { human: number; human_prev: number; ai: number; ai_prev: number; search: number; clicks: number; clicks_prev: number }
  by_kind: { kind: string; visitor_type: string; n: number }[]
  ai_bots: { bot: string; n: number }[]
  pages: { path: string; kind: string; human: number; ai: number }[]
  page_count: number
  clicks: { src: string; n: number }[]
  referrers: { domain: string; n: number }[]
  // Our own pages that readers came from (listing views) or clicked out on.
  // Recorded from INTERNAL_SOURCE_FROM; absent until the SQL of 2026-12-08 has run.
  arrived?: { path: string; n: number }[]
  click_pages?: { src: string; path: string; n: number }[]
  daily: { d: string; human: number; ai: number }[]
  find: { count: number; queries: { q: string; at: string }[] }
  mcp: { lookups: number; searches: number; queries: { q: string | null; filters: Record<string, unknown> | null; at: string }[] }
  changes: { type: string; text: string; at: string }[]
}

// What vendor_bing() returns: the newest weekly reading of Bing Webmaster
// Tools' AI Performance report for the listing's pages. Bing has no API for
// that report, so a scheduled task reads it in the browser and posts it to
// /api/admin/bing-import. It is always a 30-day figure, whatever period the
// panel is showing.
interface RawCopilot {
  pulled_on: string | null
  window_days: number | null
  citations: number
  pages: number
  query_count: number
  queries: { q: string; citations: number }[]
}

// What vendor_shown() returns: views and AI reads of pages, other than the
// listing's own, that show it (a guide card, the category spotlight, its banner
// strip on other listings, the homepage). lib/placements.ts says which pages.
interface RawShown {
  first_day: string
  last_day: string
  since: string | null
  human: number
  ai: number
  pages: { path: string; placements: string[]; since: string; human: number; ai: number }[]
}

export interface ShownRow { label: string; path: string | null; human: number; ai: number }
export interface Shown {
  human: number
  ai: number
  first_day: string
  last_day: string
  // The first day any of these placements is counted from, when that is later
  // than the start of the period. Null when the whole period is covered.
  since: string | null
  rows: ShownRow[]
  // Plain counts for a sentence: guides, other listings carrying the banner,
  // other listings carrying a partner tip.
  guides: number
  strip_listings: number
  tip_listings: number
}

type Svc = ReturnType<typeof createServiceClient>

// Views of other pages that show this listing. Null when it has no recorded
// placement in the period, or when the read fails: the caller then leaves the
// section out and everything else is unchanged. p_through is the last day to
// count (YYYY-MM-DD, Toronto); without it the period ends today.
export async function readShown(svc: Svc, slug: string, days: number, epoch: string, through?: string): Promise<Shown | null> {
  const { data, error } = await svc.rpc('vendor_shown', { p_slug: slug, p_days: days, p_epoch: epoch, p_through: through ?? null })
  const raw = data as RawShown | null
  if (error || !raw || !Array.isArray(raw.pages) || raw.pages.length === 0) return null

  const guideSlugs = raw.pages.filter((p) => p.path.startsWith('/resources/guides/')).map((p) => p.path.split('/')[3])
  const guideTitles = new Map<string, string>()
  if (guideSlugs.length > 0) {
    const { data: rows } = await svc.from('guides').select('slug, title, last_audited_at').in('slug', guideSlugs)
    for (const r of (rows ?? []) as { slug: string; title: string; last_audited_at: string | null }[]) guideTitles.set(r.slug, withAuditYear(r.title, r.last_audited_at))
  }
  const categoryNames = new Map<string, string>()
  if (raw.pages.some((p) => p.placements.includes('spotlight') || p.placements.includes('tip'))) {
    const { data: cats } = await svc.from('categories').select('slug, display_name')
    for (const r of (cats ?? []) as { slug: string; display_name: string }[]) categoryNames.set(r.slug, r.display_name)
  }

  const rows: ShownRow[] = []
  let stripHuman = 0, stripAi = 0, stripListings = 0, guides = 0
  let tipHuman = 0, tipAi = 0, tipListings = 0
  for (const p of raw.pages) {
    const human = Number(p.human), ai = Number(p.ai)
    // The banner strip sits on many listings: one line for all of them.
    if (p.placements.length === 1 && p.placements[0] === 'strip') { stripHuman += human; stripAi += ai; stripListings++; continue }
    // Partner tips on other listings: one line for all of them, like the strip.
    if (p.placements.length === 1 && p.placements[0] === 'tip' && p.path.startsWith('/agents/')) { tipHuman += human; tipAi += ai; tipListings++; continue }
    let label = p.path
    if (p.path === '/') label = 'Homepage'
    else if (p.placements.includes('guide')) { guides++; const g = p.path.split('/')[3]; label = 'Guide: ' + (guideTitles.get(g) ?? g) }
    else if (p.placements.includes('spotlight')) { const c = p.path.slice(1); label = (categoryNames.get(c) ?? c) + ' category page (your spotlight)' }
    else if (p.placements.includes('tip') && p.path.startsWith('/integrations/')) label = 'Integration page: ' + p.path.split('/')[2] + ' (your tip)'
    else if (p.placements.includes('tip') && p.path.split('/').length === 2) { const c = p.path.slice(1); label = (categoryNames.get(c) ?? c) + ' category page (your tip)' }
    rows.push({ label, path: p.path, human, ai })
  }
  if (stripListings > 0) {
    rows.push({ label: 'Your banner on ' + stripListings + ' other ' + (stripListings === 1 ? 'listing' : 'listings') + ' in your category', path: null, human: stripHuman, ai: stripAi })
  }
  if (tipListings > 0) {
    rows.push({ label: 'Your tip on ' + tipListings + ' other ' + (tipListings === 1 ? 'listing' : 'listings'), path: null, human: tipHuman, ai: tipAi })
  }
  rows.sort((a, b) => (b.human + b.ai) - (a.human + a.ai) || a.label.localeCompare(b.label))

  return {
    human: Number(raw.human),
    ai: Number(raw.ai),
    first_day: raw.first_day,
    last_day: raw.last_day,
    since: raw.since && raw.since > raw.first_day ? raw.since : null,
    rows,
    guides,
    strip_listings: stripListings,
    tip_listings: tipListings,
  }
}

const CLICK_LABELS: Record<string, string> = {
  listing: 'Your listing',
  pricing: 'Pricing link on your listing',
  'pricing-section': 'Pricing section on your listing',
  compare: 'Comparison pages',
  stack: 'Stacks',
  banner: 'Your Featured banner',
  sponsor: 'Your banner on other listings',
  category: 'Category page spotlight',
  consider: '"Also consider" box',
  'tip-listing': 'Partner tip on a listing',
  'tip-category': 'Partner tip on a category page',
  'tip-hub': 'Partner tip on a hub page',
}

// The other products on a comparison page, from its path (a-vs-b, or
// a-vs-b-vs-c on a three-way page). Empty when the path is not a comparison
// that names this listing.
function otherSlugs(path: string, slug: string): string[] {
  if (!path.startsWith('/compare/')) return []
  const parts = (path.split('/').pop() ?? '').split('-vs-').filter((p) => p !== '')
  if (!parts.includes(slug)) return []
  return parts.filter((p) => p !== slug)
}

// The listing slugs a page path names: /agents/x, /compare/a-vs-b, /alternatives/x-alternatives.
function pathSlugs(path: string): string[] {
  const seg = path.split('/').filter((x) => x !== '')
  if (seg[0] === 'agents' && seg[1]) return [seg[1]]
  if (seg[0] === 'compare' && seg[1]) return seg[1].split('-vs-').filter((s) => s !== '')
  if (seg[0] === 'alternatives' && seg[1]) return [seg[1].replace(/-alternatives$/, '')]
  return []
}

export async function getVendorStats(agent: VendorAgent, daysIn: number, demo: boolean) {
  const days = STATS_WINDOWS.includes(daysIn) ? daysIn : 28
  const epoch = demo ? '2000-01-01T00:00:00Z' : STATS_EPOCH
  const historyFrom = demo ? '2000-01-01T00:00:00Z' : HUMAN_HISTORY_FROM
  const svc = createServiceClient()
  const { data, error } = await svc.rpc('vendor_stats', { p_slug: agent.slug, p_days: days, p_epoch: epoch, p_history_from: historyFrom })
  if (error || !data) throw new Error(error?.message ?? 'no stats')
  const raw = data as RawStats

  const now = Date.now()
  const span = days * 86400000
  const humanSince = Math.max(Date.parse(historyFrom), now - span)
  // vendor_stats() reads finished days from the daily summary table
  // (vendor_stats_daily, filled nightly by /api/cron/vendor-stats-rollup) and
  // today from the live log, so every window has an earlier period to compare
  // with once the history reaches back far enough. Windows are whole Toronto
  // calendar days, today included.
  const humanPrevOk = now - 2 * span >= Date.parse(historyFrom)
  const aiPrevOk = now - 2 * span >= Date.parse(AI_EPOCH)

  const systems = raw.ai_bots.map((b) => {
    const known = AI_SYSTEMS[b.bot]
    return { bot: b.bot, owner: known?.owner ?? b.bot, kind: (known?.kind ?? 'training') as AiKind, n: Number(b.n) }
  })
  const byKind = (k: AiKind) => systems.filter((s) => s.kind === k).reduce((a, s) => a + s.n, 0)

  const paying = demo || isPayingListing(agent)
  const base = {
    name: agent.name,
    slug: agent.slug,
    days,
    paying,
    demo,
    human_since: new Date(humanSince).toISOString(),
    last_verified_at: agent.last_verified_at,
  }

  if (!paying) {
    // The teaser carries three real numbers and nothing else: locked detail is
    // never sent to the browser.
    return {
      ...base,
      headline: { ai_reads: Number(raw.totals.ai), ai_systems: systems.length, pages: Number(raw.page_count) },
    }
  }

  // Name the rivals on each comparison page (the path only carries their slugs),
  // and every listing named by a page a reader came from or clicked out on.
  const arrived = raw.arrived ?? []
  const clickPages = (raw.click_pages ?? []).filter((c) => c.path !== '/agents/' + agent.slug)
  const sourcePaths = [...arrived.map((a) => a.path), ...clickPages.map((c) => c.path)]
  const others = Array.from(new Set([
    ...raw.pages.flatMap((p) => otherSlugs(p.path, agent.slug)),
    ...sourcePaths.flatMap(pathSlugs),
  ]))
  const names = new Map<string, string>()
  if (others.length > 0) {
    const { data: rows } = await svc.from('agents').select('slug, name').in('slug', others)
    for (const r of (rows ?? []) as { slug: string; name: string }[]) names.set(r.slug, r.name)
  }
  const pageLabel = (path: string): string => {
    const rivals = otherSlugs(path, agent.slug)
    if (rivals.length > 0) return agent.name + ' vs ' + rivals.map((r) => names.get(r) ?? r).join(' vs ')
    return path.startsWith('/alternatives/') ? 'Alternatives to ' + agent.name : (path.split('/').pop() ?? path)
  }

  // Titles for the guides and category pages readers came from.
  const guideTitles = new Map<string, string>()
  const categoryNames = new Map<string, string>()
  if (sourcePaths.length > 0) {
    const guideSlugs = sourcePaths.filter((p) => p.startsWith('/resources/guides/')).map((p) => p.split('/')[3])
    if (guideSlugs.length > 0) {
      const { data: rows } = await svc.from('guides').select('slug, title, last_audited_at').in('slug', guideSlugs)
      for (const r of (rows ?? []) as { slug: string; title: string; last_audited_at: string | null }[]) guideTitles.set(r.slug, withAuditYear(r.title, r.last_audited_at))
    }
    const { data: cats } = await svc.from('categories').select('slug, display_name')
    for (const r of (cats ?? []) as { slug: string; display_name: string }[]) categoryNames.set(r.slug, r.display_name)
  }
  // A plain-English name for one of our own pages.
  const sourceLabel = (path: string): string => {
    const seg = path.split('/').filter((x) => x !== '')
    if (seg.length === 0) return 'Homepage'
    if (seg[0] === 'find') return 'Find an Agent (our matcher)'
    if (seg[0] === 'resources' && seg[1] === 'guides') return seg[2] ? 'Guide: ' + (guideTitles.get(seg[2]) ?? seg[2]) : 'Guides index'
    if (seg[0] === 'compare' && seg[1]) return 'Comparison: ' + seg[1].split('-vs-').map((s) => names.get(s) ?? s).join(' vs ')
    if (seg[0] === 'alternatives' && seg[1]) { const s = seg[1].replace(/-alternatives$/, ''); return 'Alternatives to ' + (names.get(s) ?? s) }
    if (seg[0] === 'agents' && seg[1]) return (names.get(seg[1]) ?? seg[1]) + ' listing'
    if (seg[0] === 'agents') return 'All agents page'
    if (seg[0] === 'stacks') return 'Stacks'
    if (categoryNames.has(seg[0])) return 'Category page: ' + categoryNames.get(seg[0])
    // Our other pages, named in plain words so a vendor never reads a raw address (2026-12-13).
    const plain: Record<string, string> = { reviews: 'Review confirmation page', search: 'Site search', 'mcp-servers': 'MCP servers page', integrations: 'Integrations pages', changelog: 'Changelog', badges: 'Badges page', definitions: 'Definitions', blog: 'Blog', advertise: 'Advertise page', submit: 'Submit page', about: 'About page', methodology: 'Methodology page', 'ai-automation-agencies': 'Agency directory', agencies: 'An agency profile', 'find-your-stack': 'Find your stack', resources: 'Resources' }
    if (plain[seg[0]]) return plain[seg[0]]
    return 'Another page on our site'
  }

  // Copilot citations are an extra: if they cannot be read, the rest of the
  // panel still shows and this section is left out.
  let copilot: null | { pulled_on: string; window_days: number; citations: number; pages: number; query_count: number; queries: { q: string; citations: number }[] } = null
  try {
    const { data: c, error: cErr } = await svc.rpc('vendor_bing', { p_slug: agent.slug })
    const rc = c as RawCopilot | null
    if (!cErr && rc && rc.pulled_on) {
      copilot = {
        pulled_on: rc.pulled_on,
        window_days: Number(rc.window_days) || 30,
        citations: Number(rc.citations),
        pages: Number(rc.pages),
        query_count: Number(rc.query_count),
        queries: (rc.queries ?? [])
          .map((x) => ({ q: safeQuery(x.q), citations: Number(x.citations) }))
          .filter((x): x is { q: string; citations: number } => !!x.q)
          .slice(0, 20),
      }
    }
  } catch {
    copilot = null
  }

  // Views of other pages that show the listing are an extra too: if they
  // cannot be read, the section is left out and nothing else changes.
  let shown: Shown | null = null
  try {
    shown = await readShown(svc, agent.slug, days, epoch)
  } catch {
    shown = null
  }

  const where = (kind: string, type: string) =>
    raw.by_kind.filter((r) => r.kind === kind && r.visitor_type === type).reduce((a, r) => a + Number(r.n), 0)

  return {
    ...base,
    totals: {
      human: Number(raw.totals.human),
      human_prev: humanPrevOk ? Number(raw.totals.human_prev) : null,
      ai: Number(raw.totals.ai),
      ai_prev: aiPrevOk ? Number(raw.totals.ai_prev) : null,
      search: Number(raw.totals.search),
      clicks: Number(raw.totals.clicks),
      clicks_prev: humanPrevOk ? Number(raw.totals.clicks_prev) : null,
    },
    ai: { live: byKind('live'), search: byKind('search'), training: byKind('training'), systems },
    where: {
      listing: { human: where('listing', 'human'), ai: where('listing', 'ai_crawler') },
      compare: { human: where('compare', 'human'), ai: where('compare', 'ai_crawler') },
      alternatives: { human: where('alternatives', 'human'), ai: where('alternatives', 'ai_crawler') },
    },
    pages: raw.pages.map((p) => ({ path: p.path, label: pageLabel(p.path), kind: p.kind, human: Number(p.human), ai: Number(p.ai) })),
    page_count: Number(raw.page_count),
    clicks: raw.clicks.map((c) => ({ label: CLICK_LABELS[c.src] ?? c.src, n: Number(c.n) })),
    referrers: raw.referrers.map((r) => ({ domain: r.domain, n: Number(r.n) })),
    arrived: arrived.map((a) => ({ label: sourceLabel(a.path), n: Number(a.n) })),
    click_pages: clickPages.map((c) => ({ label: (CLICK_LABELS[c.src] ?? c.src) + ', on the ' + sourceLabel(c.path).replace(/^Category page: (.*)$/, '$1 category page'), n: Number(c.n) })),
    internal_since: INTERNAL_SOURCE_FROM,
    daily: raw.daily.map((d) => ({ d: d.d, human: Number(d.human), ai: Number(d.ai) })),
    find: {
      count: Number(raw.find.count),
      queries: raw.find.queries.map((x) => safeQuery(x.q)).filter((x): x is string => !!x).slice(0, 15),
    },
    mcp: {
      lookups: Number(raw.mcp.lookups),
      searches: Number(raw.mcp.searches),
      queries: raw.mcp.queries
        .map((x) => {
          const parts: string[] = []
          const q = safeQuery(x.q)
          if (q) parts.push(q)
          for (const [k, v] of Object.entries(x.filters ?? {})) parts.push(k + ': ' + String(v).slice(0, 60))
          return parts.join(' · ')
        })
        .filter((x) => x.length > 0)
        .slice(0, 15),
    },
    copilot,
    shown,
    shown_human_since: STATS_EPOCH,
    changes: raw.changes.map((c) => ({ type: c.type, text: c.text, at: c.at })),
  }
}

import { createServiceClient } from '@/lib/supabase'
import { GUIDE_CARDS } from '@/lib/guideAgents.generated'
import { buildCategoryRows } from '@/components/CategoryGrid'
import { HOME_FEATURED_SLOTS, getCatalogRows, getCategorySponsors } from '@/lib/siteStats'
import { sameCompany } from '@/lib/sameCompany'

// WHERE EACH LISTING IS SHOWN ON PAGES OTHER THAN ITS OWN (Heather 2026-12-10).
//
// A vendor's stats used to count its listing, its comparison and alternatives
// pages, and clicks. A guide that carries its card, the category page with its
// spotlight, another listing with its banner strip, or the homepage could be
// viewed any number of times and the vendor saw nothing unless someone
// clicked. This file works out, for today, which listing is shown on which
// page. /api/cron/vendor-placements saves the list every night
// (vendor_placements, with the day each placement began and ended), and
// vendor_shown() counts the views and AI reads of those pages for the vendor's
// stats panel and two-week email.
//
// The number is PAGE-LEVEL: a view of a page that shows the listing. It is not
// proof the reader scrolled to it, and the panel says so in those words.
//
// Every rule below is taken from the code that draws the placement, by calling
// the same function where one exists. Where the rule lives inside a component,
// the component carries a note pointing here. What is recorded:
//   guide          a card on a guide (the guide's GUIDE_GROUPS; active listings only)
//   spotlight      the category sponsor's spotlight on its category page
//   strip          the sponsor's banner strip on the other listings in its category
//   home-category  one of the three top-rated names on a homepage category card
//   home-featured  the homepage Featured table, for a paying listing
//   tip            a partner tip (components/PartnerTip.tsx) on the listing,
//                  category page or integration page its row names (2026-12-21)
// What is NOT recorded, because the page alone cannot say who was shown:
//   - the homepage's rotating Featured and Recently Verified rows (random on every view)
//   - the Similar agents box on a listing, the category page's grid and its
//     Highest-rated box, search results and "Also consider" boxes
// A listing's own page, its comparison pages and its alternatives pages are
// counted by vendor_stats() already and are never repeated here.

export type PlacementKind = 'guide' | 'spotlight' | 'strip' | 'home-category' | 'home-featured' | 'tip'

export interface Placement {
  path: string
  slug: string
  placement: PlacementKind
}

interface AgentRow {
  slug: string
  primary_category: string | null
  developer: string | null
  is_featured: boolean | null
  featured_hook: string | null
  is_affiliate: boolean | null
  submitted_tier: string | null
  is_active: boolean | null
}

interface SponsorRow {
  tier: string | null
  category_slug: string | null
  agent_slug: string | null
  target_agent_slugs: string[] | null
  cta_url: string | null
  tagline: string | null
}

type Supa = ReturnType<typeof createServiceClient>

async function readAgents(svc: Supa): Promise<AgentRow[]> {
  const rows: AgentRow[] = []
  const PAGE = 1000
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await svc
      .from('agents')
      .select('slug, primary_category, developer, is_featured, featured_hook, is_affiliate, submitted_tier, is_active')
      .order('slug')
      .range(from, from + PAGE - 1)
    if (error || !data) throw new Error('could not read the listings: ' + (error?.message ?? 'no rows'))
    rows.push(...(data as AgentRow[]))
    if (data.length < PAGE) return rows
  }
}

// The one sponsor of a tier in a category, with the date conditions the
// components use. The components read it with maybeSingle(), which returns
// nothing when two rows qualify, so two qualifying rows mean no sponsor here too.
function sponsorsByCategory(rows: SponsorRow[], tier: string): Map<string, string> {
  const seen = new Map<string, string[]>()
  for (const r of rows) {
    if (r.tier !== tier || !r.category_slug || !r.agent_slug) continue
    seen.set(r.category_slug, [...(seen.get(r.category_slug) ?? []), r.agent_slug])
  }
  const out = new Map<string, string>()
  seen.forEach((slugs, category) => { if (slugs.length === 1) out.set(category, slugs[0]) })
  return out
}

/** Every placement that is on the site right now. Throws rather than return a partial list. */
export async function currentPlacements(svc: Supa): Promise<Placement[]> {
  const today = new Date().toISOString().split('T')[0]
  const [agents, catalog, tieBreak, sponsorRead] = await Promise.all([
    readAgents(svc),
    getCatalogRows(),
    getCategorySponsors(),
    svc
      .from('sponsors')
      .select('tier, category_slug, agent_slug, target_agent_slugs, cta_url, tagline')
      .eq('is_active', true)
      .lte('start_date', today)
      .or(`end_date.is.null,end_date.gte.${today}`),
  ])
  if (!catalog) throw new Error('could not read the catalog')
  if (sponsorRead.error || !sponsorRead.data) throw new Error('could not read the sponsors: ' + (sponsorRead.error?.message ?? 'no rows'))
  const sponsors = sponsorRead.data as SponsorRow[]

  const bySlug = new Map<string, AgentRow>(agents.map((a) => [a.slug, a]))
  const active = agents.filter((a) => a.is_active === true)
  const isActive = (slug: string) => bySlug.get(slug)?.is_active === true

  const out: Placement[] = []
  const seen = new Set<string>()
  const add = (path: string, slug: string, placement: PlacementKind) => {
    const key = path + '|' + slug + '|' + placement
    if (seen.has(key)) return
    seen.add(key)
    out.push({ path, slug, placement })
  }

  // Guide cards. components/GuideAgentList.tsx shows active listings only.
  for (const [guide, slugs] of Object.entries(GUIDE_CARDS)) {
    for (const slug of slugs) if (isActive(slug)) add('/resources/guides/' + guide, slug, 'guide')
  }

  // Category spotlight (components/CategorySponsor.tsx).
  const spotlight = sponsorsByCategory(sponsors, 'category')
  spotlight.forEach((slug, category) => { if (isActive(slug)) add('/' + category, slug, 'spotlight') })

  // The sponsor's strip on the other listings in its category
  // (components/AgentListingBanner.tsx, called from app/agents/[slug]/page.tsx):
  // never on its own listing, never on a listing from the same company, and an
  // affiliate sponsor's strip stays off a listing that carries its own banner.
  sponsorsByCategory(sponsors, 'listing-banner').forEach((sponsorSlug, category) => {
    const sponsor = bySlug.get(sponsorSlug)
    if (!sponsor) return
    for (const host of active) {
      if (host.primary_category !== category || host.slug === sponsorSlug) continue
      const hostHasOwnBanner = !!(host.is_featured && host.featured_hook)
      if (hostHasOwnBanner && sponsor.is_affiliate === true) continue
      if (sameCompany(sponsor.developer, host.developer)) continue
      add('/agents/' + host.slug, sponsorSlug, 'strip')
    }
  })

  // Partner tips (components/PartnerTip.tsx). A tip row names its pages in
  // target_agent_slugs: a listing slug, 'category:{slug}' or 'hub:{slug}'. The
  // component needs cta_url and tagline, skips a tip for the page's own listing,
  // and shows whichever qualifying row comes back first - so a page that two
  // different vendors' tips qualify for cannot be credited to either.
  const tipsByKey = new Map<string, Set<string>>()
  for (const r of sponsors) {
    if (r.tier !== 'partner-tip' || !r.agent_slug || !r.cta_url || !r.tagline || !Array.isArray(r.target_agent_slugs)) continue
    for (const key of r.target_agent_slugs) {
      if (typeof key !== 'string' || !key) continue
      const pageSlug = key.startsWith('category:') ? key.slice(9) : key.startsWith('hub:') ? key.slice(4) : key
      if (pageSlug === r.agent_slug) continue
      tipsByKey.set(key, (tipsByKey.get(key) ?? new Set<string>()).add(r.agent_slug))
    }
  }
  tipsByKey.forEach((tipSlugs, key) => {
    if (tipSlugs.size !== 1) return
    const tipSlug = Array.from(tipSlugs)[0]
    if (!isActive(tipSlug)) return
    if (key.startsWith('category:')) add('/' + key.slice(9), tipSlug, 'tip')
    else if (key.startsWith('hub:')) add('/integrations/' + key.slice(4), tipSlug, 'tip')
    else if (isActive(key)) add('/agents/' + key, tipSlug, 'tip')
  })

  // Homepage category cards: the same function, with the same inputs, the homepage calls.
  for (const card of buildCategoryRows(catalog, null, tieBreak)) {
    for (const { row } of card.top) add('/', row.slug, 'home-category')
  }

  // Homepage Featured table (pickFeatured in app/page.tsx): paying listings are
  // placed first, so they are on every view while they fit in the table. If
  // more pay than there are rows, they rotate and none can be credited.
  const payingFeatured = active.filter((a) => a.is_featured === true && a.submitted_tier === 'managed')
  if (payingFeatured.length <= HOME_FEATURED_SLOTS) {
    for (const a of payingFeatured) add('/', a.slug, 'home-featured')
  }

  return out
}

const torontoDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(d)

/** Work out today's placements and save them. Returns the database's own counts. */
export async function syncPlacements(svc: Supa): Promise<{ day: string; rows: number; result: unknown }> {
  const rows = await currentPlacements(svc)
  const day = torontoDay(new Date())
  const { data, error } = await svc.rpc('vendor_placements_sync', { p_rows: rows, p_day: day })
  if (error) throw new Error(error.message)
  return { day, rows: rows.length, result: data }
}

/** Counts by kind, for the admin page and the logs. No listing names. */
export function summarise(rows: Placement[]): Record<string, number> {
  const out: Record<string, number> = { total: rows.length }
  for (const r of rows) out[r.placement] = (out[r.placement] ?? 0) + 1
  out.listings = new Set(rows.map((r) => r.slug)).size
  out.pages = new Set(rows.map((r) => r.path)).size
  return out
}

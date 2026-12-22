// lib/similarAgents.ts
//
// Who appears in the "Alternatives to X" box on a listing page, and in the
// Compare links under it. Rebuilt 2026-12-21 (Heather) after modelling every
// listing page; the record is claude/similar-box-modelling-2026-12-21.md.
//
// The rules, in order:
//   1. Only audited listings are ever shown (ruling: free, unrated listings
//      get no Similar Agents slot). This also covers vendor-supplied listings.
//   2. Listings we have written a comparison against come first, so the
//      Compare link lands on a written verdict. Two-way pages only: a three-way
//      page is a small nudge, because it filled HubSpot Sales Hub's box with
//      chat products and left out every other CRM (2026-12-22).
//   3. Everything else is ranked by how alike the two products are: same agent
//      type, shared capability tags, same category.
//   4. A listing named in this page's own "best for" paragraph gets a small
//      nudge. It can reorder close matches. It cannot beat rule 2 or a much
//      closer match, so a sentence added to a listing cannot buy a slot.
//   5. A product nobody new can buy is never shown (2026-12-22): it has shut
//      down, or it is closed to new customers.
//   6. A listing that shares only tags - different type, different category,
//      never compared or named - comes last. Tags alone put a legal research
//      tool in the box of an AI memory product (2026-12-22).
//
// What is deliberately NOT in the score: the community star rating, and the
// number of tags a listing carries. Tag likeness is measured as a share of
// both listings' tags, so a long tag list earns nothing extra.

export const SIMILAR_AGENTS_LIMIT = 3

const TYPE_WEIGHT = 30
const TAG_WEIGHT = 60
const CATEGORY_WEIGHT = 8
const NAMED_PEER_WEIGHT = 25
const TWO_WAY_COMPARISON = 2000
const THREE_WAY_COMPARISON = 20
const TAGS_ONLY_PENALTY = 100

/**
 * Still listed, but closed to anyone new. A shut-down product normally carries
 * pricing_model = 'discontinued' and needs no entry here. These three do not:
 * their pricing_model still describes the people who already have them.
 *   roo-code                        shut down May 15, 2026, still installable
 *   drift-conversational-marketing  closed to new customers, moved to 1mind
 *   gemini-cli                      limited to existing customers and paid API keys
 */
const CLOSED_TO_NEW_USERS = new Set<string>(['roo-code', 'drift-conversational-marketing', 'gemini-cli'])

export interface SimilarCandidate {
  id: string
  name: string
  slug: string
  short_description: string | null
  rating_avg: number | null
  capability_tags: string[] | null
  primary_category: string | null
  agent_type: string | null
  pricing_model?: string | null
  last_verified_at: string | null
  vendor_supplied?: boolean | null
}

export interface SimilarSubject {
  slug: string
  capability_tags: string[] | null
  primary_category: string | null
  agent_type: string | null
  long_description: string | null
}

const PEER_PARAGRAPH = /(best for|best suited|suits |should look at|should consider|can look at|can consider|can compare|may prefer|is built for)/i
const DATED_PARAGRAPH = /^(As of|Current state)/i

/** Slugs templated as {{slug.name}} in the listing's own "best for" paragraph. */
export function namedPeers(longDescription: string | null | undefined): Set<string> {
  const out = new Set<string>()
  if (!longDescription) return out
  for (const para of longDescription.split(/\n\n/)) {
    if (!PEER_PARAGRAPH.test(para) || DATED_PARAGRAPH.test(para)) continue
    const re = /\{\{([a-z0-9-]+)\.name\}\}/g
    let m: RegExpExecArray | null
    while ((m = re.exec(para)) !== null) out.add(m[1])
  }
  return out
}

/** The other listings in each active written comparison this listing is part of. */
export function comparisonPartners(slug: string, comparisonSlugs: string[]): { twoWay: Set<string>; threeWay: Set<string> } {
  const twoWay = new Set<string>()
  const threeWay = new Set<string>()
  for (const cs of comparisonSlugs) {
    const parts = cs.split('-vs-')
    if (!parts.includes(slug)) continue
    for (const p of parts) {
      if (p === slug) continue
      if (parts.length === 2) twoWay.add(p)
      else threeWay.add(p)
    }
  }
  return { twoWay, threeWay }
}

export function pickSimilarAgents<C extends SimilarCandidate>(
  agent: SimilarSubject,
  pool: C[],
  comparisonSlugs: string[],
  limit: number = SIMILAR_AGENTS_LIMIT,
): C[] {
  // How rare each tag is across the catalog. A rare shared tag says more.
  const docFrequency = new Map<string, number>()
  const allDocs: { capability_tags: string[] | null }[] = [agent, ...pool]
  for (const doc of allDocs) {
    new Set(doc.capability_tags ?? []).forEach((t) => docFrequency.set(t, (docFrequency.get(t) ?? 0) + 1))
  }
  const totalDocs = allDocs.length
  const weight = (tag: string): number => Math.log((totalDocs + 1) / ((docFrequency.get(tag) ?? 0) + 1)) + 1
  const mass = (tags: Set<string>): number => {
    let sum = 0
    tags.forEach((t) => { sum += weight(t) ** 2 })
    return Math.sqrt(sum)
  }

  const agentTags = new Set(agent.capability_tags ?? [])
  const agentMass = mass(agentTags)
  const named = namedPeers(agent.long_description)
  const { twoWay, threeWay } = comparisonPartners(agent.slug, comparisonSlugs)

  const scored: { c: C; score: number }[] = []
  for (const c of pool) {
    if (c.slug === agent.slug) continue
    if (!c.last_verified_at) continue // rule 1
    if (c.pricing_model === 'discontinued' || CLOSED_TO_NEW_USERS.has(c.slug)) continue // rule 5

    const candidateTags = new Set(c.capability_tags ?? [])
    let sharedSquares = 0
    let sharedCount = 0
    candidateTags.forEach((t) => { if (agentTags.has(t)) { sharedSquares += weight(t) ** 2; sharedCount += 1 } })
    const candidateMass = mass(candidateTags)
    const tagLikeness = agentMass > 0 && candidateMass > 0 ? sharedSquares / (agentMass * candidateMass) : 0

    const sameType = agent.agent_type !== null && agent.agent_type !== undefined && c.agent_type === agent.agent_type
    const sameCategory = c.primary_category === agent.primary_category
    const isNamed = named.has(c.slug)
    const comparison = twoWay.has(c.slug) ? TWO_WAY_COMPARISON : threeWay.has(c.slug) ? THREE_WAY_COMPARISON : 0

    if (!sameType && sharedCount === 0 && !sameCategory && !isNamed && comparison === 0) continue

    const tagsOnly = !sameType && !sameCategory && !isNamed && comparison === 0 // rule 6

    const score =
      comparison -
      (tagsOnly ? TAGS_ONLY_PENALTY : 0) +
      (sameType ? TYPE_WEIGHT : 0) +
      tagLikeness * TAG_WEIGHT +
      (sameCategory ? CATEGORY_WEIGHT : 0) +
      (isNamed ? NAMED_PEER_WEIGHT : 0)
    // Rounded so that two listings with the same tags in a different order really tie.
    scored.push({ c, score: Math.round(score * 1e6) / 1e6 })
  }

  // Equal scores fall back to the slug, so a box never reshuffles between two loads.
  scored.sort((x, y) => (y.score - x.score) || (x.c.slug < y.c.slug ? -1 : x.c.slug > y.c.slug ? 1 : 0))
  return scored.slice(0, limit).map((s) => s.c)
}

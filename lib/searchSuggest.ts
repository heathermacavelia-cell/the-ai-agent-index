// SEARCH BOX SUGGESTIONS - THE RULE FILE (2026-12-13). Pure functions, no network.
// Rules follow Baymard's autocomplete testing: a short list (8 on desktop, 6 on a phone), each row
// labelled with what it is, and the part the reader has NOT typed in bold.
import { closeNames } from '@/lib/didYouMean'

// 'Agency list' = a page listing agencies by service or country (lib/agencyPages.ts).
export type SuggestKind = 'Agent' | 'Agency' | 'Agency list' | 'Guide' | 'Category'
export type SuggestEntry = { kind: SuggestKind; name: string; href: string; detail?: string | null }
export type SuggestIndex = { agents: [string, string, string | null][]; agencies: [string, string, string | null][]; guides: [string, string][]; agencyPages?: [string, string][] }

export function buildEntries(index: SuggestIndex, categories: { name: string; href: string }[]): SuggestEntry[] {
  return [
    ...index.agents.map(([name, slug, developer]) => ({ kind: 'Agent' as const, name, href: '/agents/' + slug, detail: developer })),
    ...index.agencies.map(([name, slug, hq]) => ({ kind: 'Agency' as const, name, href: '/agencies/' + slug, detail: hq })),
    ...index.guides.map(([title, slug]) => ({ kind: 'Guide' as const, name: title, href: '/resources/guides/' + slug })),
    ...categories.map((c) => ({ kind: 'Category' as const, name: c.name, href: c.href })),
    ...(index.agencyPages ?? []).map(([name, path]) => ({ kind: 'Agency list' as const, name, href: path })),
  ]
}

function words(s: string): string[] {
  return s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
}

// How well one entry answers the typed text. 0 = not a match.
export function suggestScore(e: SuggestEntry, q: string): number {
  const name = e.name.toLowerCase()
  if (name.startsWith(q)) return name === q ? 110 : 100
  const nameWords = words(name)
  if (nameWords.some((w) => w.startsWith(q))) return 80
  const qWords = words(q)
  if (qWords.length > 1 && qWords.every((qw) => nameWords.some((w) => w.startsWith(qw)))) return 70
  if (q.length >= 3 && name.includes(q)) return 60
  // An agent is also found by its maker ("openai" finds ChatGPT); long titles are never matched this way.
  if (e.kind === 'Agent' && e.detail && q.length >= 3 && e.detail.toLowerCase().startsWith(q)) return 40
  return 0
}

export type SuggestOptions = { agenciesFirst?: boolean; compact?: boolean }

// The rows to show, in order. Names come first in the reader's own area (agents, or agencies when the
// search started on an agency page), then the other kind, then guides and categories.
export function suggest(entries: SuggestEntry[], raw: string, opts: SuggestOptions = {}): SuggestEntry[] {
  const q = raw.trim().toLowerCase()
  if (q.length < 2) return []
  const total = opts.compact ? 6 : 8
  // The caps add up to the total; a place one kind does not need goes to the best of what is left.
  const caps: Record<SuggestKind, number> = opts.compact
    ? { Agent: 2, Agency: 2, 'Agency list': 1, Guide: 1, Category: 0 }
    : { Agent: 3, Agency: 2, 'Agency list': 1, Guide: 1, Category: 1 }
  // From an agency page the agency side gets the larger share.
  if (opts.agenciesFirst) { caps.Agency += 1; caps['Agency list'] += 1; caps.Agent -= 1; caps.Category = 0; if (opts.compact) caps.Guide = 0 }
  const order: SuggestKind[] = opts.agenciesFirst ? ['Agency', 'Agency list', 'Agent', 'Category', 'Guide'] : ['Agent', 'Agency', 'Category', 'Agency list', 'Guide']

  const scored = entries
    .map((e) => ({ e, s: suggestScore(e, q) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || x.e.name.length - y.e.name.length || x.e.name.localeCompare(y.e.name))

  if (scored.length === 0) {
    // Nothing matches as typed: offer names one or two letters away (a slip of the keyboard).
    const names = entries.filter((e) => e.kind === 'Agent' || e.kind === 'Agency')
    const close = closeNames(q, names.map((e) => ({ name: e.name, href: e.href, kind: e.kind as 'Agent' | 'Agency' })))
    return close.map((c) => names.find((e) => e.href === c.href)!).filter(Boolean)
  }

  const picked: SuggestEntry[] = []
  const left: typeof scored = []
  const used: Record<SuggestKind, number> = { Agent: 0, Agency: 0, 'Agency list': 0, Guide: 0, Category: 0 }
  for (const x of scored) {
    if (used[x.e.kind] < caps[x.e.kind]) { used[x.e.kind]++; picked.push(x.e) } else left.push(x)
  }
  // Places a kind did not need go to the best of what is left.
  for (const x of left) { if (picked.length >= total) break; picked.push(x.e) }
  const rank = (e: SuggestEntry) => order.indexOf(e.kind)
  const pos = new Map(scored.map((x, i) => [x.e, i]))
  return picked.sort((a, b) => rank(a) - rank(b) || (pos.get(a)! - pos.get(b)!)).slice(0, total)
}

// Split a name into the part the reader typed and the rest, so the REST can be bold.
// Returns [before, typed, after]; when the typed text is not inside the name, everything is "after".
export function splitMatch(name: string, raw: string): [string, string, string] {
  const q = raw.trim().toLowerCase()
  const lower = name.toLowerCase()
  if (!q) return ['', '', name]
  // The start of the name, else the start of a word, else anywhere.
  let i = lower.startsWith(q) ? 0 : -1
  if (i < 0) {
    const m = new RegExp('[^a-z0-9]' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).exec(lower)
    if (m) i = m.index + 1
  }
  if (i < 0) i = lower.indexOf(q)
  if (i < 0 || !q) return ['', '', name]
  return [name.slice(0, i), name.slice(i, i + q.length), name.slice(i + q.length)]
}

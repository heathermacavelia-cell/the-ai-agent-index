// "Did you mean" for a misspelled name (2026-12-13). Used only when a search finds nothing.
// Compares the search text with agent and agency NAMES by edit distance; never searches descriptions.
export type NameEntry = { name: string; href: string; kind: 'Agent' | 'Agency' }

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

// Edit distance with an early exit once it passes `max`.
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      cur.push(v)
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]
}

// Up to three names close to the search text: one slip allowed for 4-6 letters, two for 7 or more.
// Under 4 letters nothing is suggested (too many false matches).
export function closeNames(query: string, entries: NameEntry[]): NameEntry[] {
  const q = norm(query)
  if (q.length < 4 || q.length > 40) return []
  const max = q.length >= 7 ? 2 : 1
  const hits: { e: NameEntry; d: number }[] = []
  for (const e of entries) {
    const n = norm(e.name)
    if (n.length < 3 || n === q) continue
    const d = distance(q, n, max)
    if (d <= max) hits.push({ e, d })
  }
  return hits.sort((x, y) => x.d - y.d || x.e.name.localeCompare(y.e.name)).slice(0, 3).map(h => h.e)
}

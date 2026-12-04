import Link from 'next/link'
import AgentLogo from '@/components/AgentLogo'
import { CATEGORIES } from '@/lib/categories'
import { isInDate, ratingOf, type CatalogRow } from '@/lib/siteStats'

// Names, card text and the colour on top of each card come from the category
// registry (lib/categories.ts). The colours are tied to the registry's order.

function topRatedInDate(rows: CatalogRow[], category: string): { row: CatalogRow; rating: number }[] {
  const now = Date.now()
  return rows
    .filter((r) => r.primary_category === category && isInDate(r, now))
    .map((row) => ({ row, rating: ratingOf(row) }))
    .filter((x): x is { row: CatalogRow; rating: number } => x.rating != null)
    .sort((a, b) => b.rating - a.rating || Date.parse(b.row.last_verified_at ?? '') - Date.parse(a.row.last_verified_at ?? ''))
    .slice(0, 3)
}

export function buildCategoryRows(rows: CatalogRow[], perCategory: Record<string, number> | null | undefined) {
  return CATEGORIES.map((c) => ({
    slug: c.slug,
    displayName: c.name,
    count: perCategory?.[c.slug] ?? null,
    top: topRatedInDate(rows, c.slug),
    description: c.description,
    accent: c.accent,
  }))
}

// The category name's link is stretched over the whole card in CSS, so the white
// space opens the category. The agent rows sit above it and open their listings.
export default function CategoryGrid({ rows }: { rows: ReturnType<typeof buildCategoryRows> }) {
  return (
    <div className="hp-cats">
      {rows.map((c) => (
        <div key={c.slug} className="hp-cat-card" style={{ borderTopColor: c.accent }}>
          <div className="hp-cat-card-head">
            <a href={'/' + c.slug} className="hp-cat-name">{c.displayName}</a>
            <span className="hp-cat-count">{c.count ?? ''}</span>
          </div>
          <p className="hp-cat-desc">{c.description}</p>
          <div className="hp-cat-top">
            {c.top.map(({ row, rating }) => (
              <Link key={row.id} href={'/agents/' + row.slug} className="hp-top-agent" aria-label={row.name + ', rated ' + rating.toFixed(1)}>
                <AgentLogo name={row.name} logoUrl={row.logo_url} websiteUrl={row.website_url} faviconDomain={row.favicon_domain} size="xs" />
                <span className="hp-top-name">{row.name}</span>
                <span className="hp-star-num"><i>★</i>{rating.toFixed(1)}</span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

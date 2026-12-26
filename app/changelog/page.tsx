export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { pageParam, pageHref, pageNumbers } from '@/lib/agencyList'

const PAGE_URL = 'https://theaiagentindex.com/changelog'
const META_DESC = 'Recent updates, new agents, pricing changes and new integrations tracked across the AI Agent Index.'

// The database returns at most 1,000 rows per request, so one long page silently dropped the
// oldest entries once the log passed 1,000. The log is read a page at a time: page 1 is
// /changelog, older pages are /changelog?page=N, each with its own canonical. (2026-12-26)
const PER_PAGE = 200

type ChangelogProps = { searchParams?: { page?: string | string[] } }

export async function generateMetadata({ searchParams }: ChangelogProps): Promise<Metadata> {
  const page = pageParam(searchParams?.page)
  const title = page > 1 ? `Changelog - Page ${page}` : 'Changelog'
  const url = pageHref(PAGE_URL, page)
  return {
    title,
    description: META_DESC,
    alternates: { canonical: url },
    openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
      title,
      description: META_DESC,
      url,
      type: 'website',
      siteName: 'The AI Agent Index',
    },
    twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'],
      card: 'summary',
      title,
      description: META_DESC,
    },
  }
}

const TYPE_STYLES: Record<string, { label: string; color: string; bg: string }> = {
  pricing: { label: 'Pricing', color: '#2563EB', bg: '#EFF6FF' },
  integration: { label: 'Integration', color: '#7C3AED', bg: '#F5F3FF' },
  new_integration: { label: 'Integration', color: '#7C3AED', bg: '#F5F3FF' },
  verified: { label: 'Verified', color: '#059669', bg: '#ECFDF5' },
  new_agent: { label: 'New Agent', color: '#10B981', bg: '#D1FAE5' },
  new_listing: { label: 'New Listing', color: '#10B981', bg: '#D1FAE5' },
  feature: { label: 'Feature', color: '#D97706', bg: '#FFFBEB' },
  mcp_added: { label: 'MCP', color: '#4F46E5', bg: '#EEF2FF' },
  rating_change: { label: 'Rating', color: '#0891B2', bg: '#ECFEFF' },
  g2_update: { label: 'G2', color: '#0E7490', bg: '#ECFEFF' },
  security: { label: 'Security', color: '#0F766E', bg: '#F0FDFA' },
  rebrand: { label: 'Rebrand', color: '#EA580C', bg: '#FFF7ED' },
  acquisition: { label: 'Acquisition', color: '#C026D3', bg: '#FDF4FF' },
  model_release: { label: 'Model', color: '#7E22CE', bg: '#FAF5FF' },
  funding: { label: 'Funding', color: '#CA8A04', bg: '#FEFCE8' },
  delisted: { label: 'Delisted', color: '#DC2626', bg: '#FEF2F2' },
}

const PAGE_LINK = {
  fontSize: '14px',
  fontWeight: 600,
  color: '#374151',
  background: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  padding: '8px 14px',
  textDecoration: 'none',
}

export default async function ChangelogPage({ searchParams }: ChangelogProps) {
  const supabase = createClient()
  const page = pageParam(searchParams?.page)
  const from = (page - 1) * PER_PAGE

  // The count is read first: asking for rows past the end of the table is an error, not an empty list.
  const { count, error: countError } = await supabase
    .from('changelog')
    .select('id', { count: 'exact', head: true })
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / PER_PAGE))
  if (!countError && page > pages) notFound()

  // Many entries share a date, so the id settles their order. Without it an entry could show on
  // two pages, or on none.
  const { data: entries } = await supabase
    .from('changelog')
    .select('*')
    .order('published_at', { ascending: false })
    .order('id', { ascending: true })
    .range(from, from + PER_PAGE - 1)

  const items = entries ?? []

  // Only link entries whose listing is live. A delisted or deactivated agent's page
  // redirects or 404s, and a link to it wastes a crawl (audit 2026-11-07).
  // Only the slugs on this page are looked up, so the 1,000-row limit cannot drop a live listing.
  const slugsHere = Array.from(new Set(items.map((e) => e.agent_slug as string | null).filter((s): s is string => !!s)))
  const { data: activeRows } = slugsHere.length > 0
    ? await supabase.from('agents').select('slug').eq('is_active', true).in('slug', slugsHere)
    : { data: [] as { slug: string }[] }
  const activeSlugs = new Set((activeRows ?? []).map((r: { slug: string }) => r.slug))
  const liveSlug = (slug: string | null) => (slug && activeSlugs.has(slug) ? slug : null)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'AI Agent Index Changelog',
    numberOfItems: total,
    itemListElement: items.map((entry, i) => ({
      '@type': 'ListItem',
      position: from + i + 1,
      name: entry.agent_name,
      description: entry.description,
      url: liveSlug(entry.agent_slug)
        ? `https://theaiagentindex.com/agents/${entry.agent_slug}`
        : pageHref(PAGE_URL, page),
    })),
  }

  return (
    <div style={{ maxWidth: '768px', margin: '0 auto', padding: '64px 24px' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div style={{ marginBottom: '48px' }}>
        <p style={{ fontSize: '11px', fontWeight: 700, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '12px' }}>
          Agent Updates
        </p>
        <h1 style={{ fontSize: '36px', fontWeight: 800, color: '#111827', marginBottom: '12px', letterSpacing: '-0.02em' }}>
          Changelog
        </h1>
        <p style={{ fontSize: '16px', color: '#6B7280', lineHeight: '1.6' }}>
          Pricing changes, new integrations, newly verified agents and new listings — curated weekly.
        </p>
      </div>

      {items.length === 0 ? (
        <p style={{ color: '#9CA3AF', fontSize: '15px' }}>No updates yet — check back soon.</p>
      ) : (
        <div style={{ position: 'relative', paddingLeft: '24px', borderLeft: '2px solid #F3F4F6' }}>
          {items.map((entry) => {
            const typeStyle = TYPE_STYLES[entry.change_type] ?? { label: String(entry.change_type ?? '').replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'Update', color: '#6B7280', bg: '#F9FAFB' }
            const date = new Date(entry.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
            return (
              <div key={entry.id} style={{ marginBottom: '40px', position: 'relative' }}>
                <div style={{ position: 'absolute', left: '-33px', top: '4px', width: '8px', height: '8px', borderRadius: '50%', background: typeStyle.color, border: '2px solid white' }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', color: '#9CA3AF', fontFamily: 'monospace' }}>{date}</span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: typeStyle.color, background: typeStyle.bg, borderRadius: '999px', padding: '2px 10px' }}>
                    {typeStyle.label}
                  </span>
                </div>
                <div style={{ fontWeight: 600, color: '#111827', fontSize: '15px', marginBottom: '4px' }}>
                {liveSlug(entry.agent_slug) ? (
                    <Link href={`/agents/${entry.agent_slug}`} style={{ color: '#111827', textDecoration: 'none' }}>
                      {entry.agent_name}
                    </Link>
                  ) : (
                    entry.agent_name
                  )}
                </div>
                <p style={{ fontSize: '14px', color: '#6B7280', lineHeight: '1.6', margin: 0 }}>
                  {entry.description}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Changelog pages" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginTop: '48px', paddingTop: '24px', borderTop: '1px solid #F3F4F6' }}>
          {page > 1 && <Link href={pageHref('/changelog', page - 1)} rel="prev" prefetch={false} style={PAGE_LINK}>Newer</Link>}
          {pageNumbers(page, pages).map((n, i) => n === 0
            ? <span key={'gap' + i} aria-hidden="true" style={{ color: '#6B7280' }}>...</span>
            : n === page
              ? <span key={n} aria-current="page" style={{ ...PAGE_LINK, color: '#FFFFFF', background: '#2563EB', border: '1px solid #2563EB' }}>{n}</span>
              : <Link key={n} href={pageHref('/changelog', n)} prefetch={false} aria-label={`Page ${n}`} style={PAGE_LINK}>{n}</Link>)}
          {page < pages && <Link href={pageHref('/changelog', page + 1)} rel="next" prefetch={false} style={PAGE_LINK}>Older</Link>}
        </nav>
      )}
    </div>
  )
}
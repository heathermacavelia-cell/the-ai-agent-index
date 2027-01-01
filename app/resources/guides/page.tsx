import type { Metadata } from 'next'
import { metadataWithYear, withAuditYear } from '@/lib/titleYear'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import ContentList from '@/components/ContentList'

export const dynamic = 'force-dynamic'

const baseMetadata: Metadata = {
  title: 'AI Agent Guides (2026) | The AI Agent Index',
  description: 'Practical guides on how to evaluate, build, and deploy AI agents for business automation. Covers sales, support, marketing, coding, HR, research, and more.',
  alternates: { canonical: 'https://theaiagentindex.com/resources/guides' },
  openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
    title: 'AI Agent Guides (2026)',
    description: 'Practical guides on how to evaluate, build, and deploy AI agents for business automation.',
    url: 'https://theaiagentindex.com/resources/guides',
    type: 'website',
    siteName: 'The AI Agent Index',
  },
  twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'],
    card: 'summary',
    title: 'AI Agent Guides (2026)',
    description: 'Practical guides on evaluating, building, and deploying AI agents for business automation.',
  },
}

// The year in the title is that of the newest guide audit.
export async function generateMetadata(): Promise<Metadata> {
  const supabase = createClient()
  const { data } = await supabase
    .from('guides')
    .select('last_audited_at')
    .eq('is_active', true)
    .not('last_audited_at', 'is', null)
    .order('last_audited_at', { ascending: false })
    .limit(1)
  return metadataWithYear(baseMetadata, data?.[0]?.last_audited_at)
}

export default async function GuidesPage() {
  const supabase = createClient()
  const { data: guides } = await supabase
    .from('guides')
    .select('slug, title, description, last_audited_at')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'AI Agent Guides',
    description: 'Practical guides on how to evaluate, build, and deploy AI agents for business automation.',
    url: 'https://theaiagentindex.com/resources/guides',
    publisher: { '@type': 'Organization', name: 'The AI Agent Index', url: 'https://theaiagentindex.com' },
  }

  return (
    <div className="hp-wrap" style={{ paddingBlock: '3rem 5rem' }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <Link href="/resources" style={{ fontSize: '0.8125rem', color: '#6B7280', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem' }}>
        ← Resources
      </Link>
      <p style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.5rem' }}>Guides</p>
      <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>AI Agent Guides</h1>
      <p style={{ color: '#6B7280', fontSize: '1rem', lineHeight: 1.6, maxWidth: '560px', marginBottom: '3rem' }}>
        Practical guides on evaluating, deploying, and building with AI agents for sales, support, marketing, research, coding, and operations.
      </p>
      <ContentList items={(guides ?? []).map(({ last_audited_at, ...g }) => ({ ...g, title: withAuditYear(g.title, last_audited_at) }))} basePath="/resources/guides/" linkLabel="Read guide" />
    </div>
  )
}
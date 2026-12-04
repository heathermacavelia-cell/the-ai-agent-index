import type { Metadata } from 'next'
import { pageOpenGraph } from '@/lib/og'

// /compare/build is an interactive tool, not content. Give it its own title and
// keep it out of search indexes (Bing Site Scan, 2026-10-23: it was indexable
// with the homepage title and no heading). Links on it are still followed.
export const metadata: Metadata = {
  title: 'Build a Comparison | The AI Agent Index',
  openGraph: pageOpenGraph('Build a Comparison | The AI Agent Index', 'Choose agents from the index and compare them side by side.', '/compare/build'),
  robots: { index: false, follow: true },
}

export default function CompareBuildLayout({ children }: { children: React.ReactNode }) {
  return children
}

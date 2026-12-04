// Open Graph tags for a page that has no openGraph block of its own.
//
// Why this exists (found 2026-12-04 in a full site check): a page that sets no
// openGraph inherits the WHOLE block from app/layout.tsx - the homepage's title,
// description and url. So 19 pages and every category + industry page told
// share cards and crawlers reading og:url that they were the homepage.
// Next.js replaces the openGraph block rather than merging it, so the shared
// fields (site name, type, image) are repeated here.
//
// Use it on any new page: openGraph: pageOpenGraph(title, description, '/path')
export function pageOpenGraph(title: string, description: string, path: string) {
  return {
    siteName: 'The AI Agent Index',
    type: 'website' as const,
    title,
    description,
    url: 'https://theaiagentindex.com' + path,
    images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }],
  }
}

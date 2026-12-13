import type { Metadata } from 'next'

// The unsubscribe page is opened from an email link. It had no title of its own and was
// open to search engines under the homepage title (site audit 2026-12-13).
export const metadata: Metadata = {
  title: 'Unsubscribe | The AI Agent Index',
  robots: { index: false, follow: false },
}

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return children
}

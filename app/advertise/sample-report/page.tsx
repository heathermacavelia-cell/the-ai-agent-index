import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

// RETIRED 2026-12-07. This page was a made-up example of a report sent "after
// every re-check", including a per-listing Google AI Overviews figure. The
// product no longer promises either: an Upgraded Listing comes with a stats
// dashboard and an email every two weeks. The address is kept so an old link
// or bookmark lands on the current offer and never on an error page.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
}

export default function SampleReportPage() {
  redirect('/advertise#placements')
}

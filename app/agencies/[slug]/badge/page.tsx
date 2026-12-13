// /agencies/{slug}/badge - the Verified Agency badge and the code to place it on the agency's own site
// (plan doc 4b item e, built 2026-12-13). Only for an agency that is Verified today; 404 for everyone else.
// Not indexed. Linked from the Recognition block on the agency's own profile (as agent listings link /badges/{slug}).
export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase'
import { isVerified } from '@/lib/agencyTier'
import type { Agency } from '@/types/agency'
import AgencyBadgeEmbed from '@/components/AgencyBadgeEmbed'

export const metadata: Metadata = {
  title: { absolute: 'Your Verified Agency badge | The AI Agent Index' },
  robots: { index: false, follow: false },
}

export default async function AgencyBadgePage({ params }: { params: { slug: string } }) {
  const { data } = await createClient()
    .from('agencies')
    .select('name, slug, listing_tier, verified_until')
    .eq('slug', params.slug)
    .eq('is_active', true)
    .maybeSingle()
  if (!data || !isVerified(data as Pick<Agency, 'listing_tier'> & { verified_until?: string | null })) notFound()
  const until = data.verified_until ? new Date(data.verified_until).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }) : null
  return (
    <div className="cp">
      <section className="cp-band ag-band">
        <div className="hp-wrap">
          <nav className="cp-crumb" aria-label="Breadcrumb">
            <Link href="/ai-automation-agencies">AI Automation Agencies</Link>
            <span aria-hidden="true">/</span>
            <Link href={'/agencies/' + data.slug}>{data.name}</Link>
            <span aria-hidden="true">/</span>
            <span>Badge</span>
          </nav>
          <h1 className="cp-h1">Your Verified Agency badge</h1>
          <p className="cp-intro">{data.name} is a Verified Agency on The AI Agent Index. Place this badge on your own website, for example in the footer or on your about page. It links to your profile.</p>
        </div>
      </section>
      <section className="cp-list">
        <div className="hp-wrap" style={{ maxWidth: '760px' }}>
          <AgencyBadgeEmbed slug={data.slug} name={data.name} />
          <h2 className="hp-h3-lg" style={{ marginTop: '36px', marginBottom: '8px' }}>How it works</h2>
          <ul style={{ paddingLeft: '20px', color: '#374151', fontSize: '15px', lineHeight: 1.7 }}>
            <li>Pick light, dark or outline to suit your page, then paste the code where you want the badge.</li>
            <li>The badge is drawn by our site each time your page loads, so it always shows the year of our last check.</li>
            <li>It shows while your Verified Agency listing is active{until ? ` (currently until ${until})` : ''}. If the listing lapses, the badge disappears from your page by itself and comes back when you renew.</li>
            <li>Please use the code as it is, with the link to your profile kept in place.</li>
          </ul>
        </div>
      </section>
    </div>
  )
}

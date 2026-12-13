// /ai-automation-agencies/get-matched (ruled 2026-12-12, Heather): one brief, sent to up
// to three agencies that fit. The rules are in lib/agencyMatch.ts and every sentence on
// this page says what that file and app/api/agency-match/route.ts do. A link from a
// service or country page carries ?service={page slug}&country={page slug} to fill the
// two boxes in; anything else in the address is ignored.
import Link from 'next/link'
import type { Metadata } from 'next'
import AgencyMatchForm from '@/components/AgencyMatchForm'
import { AGENCY_HUB_PATH, servicePageBySlug, countryPageBySlug } from '@/lib/agencyPages'
import { MATCH_MAX, MATCH_PATH } from '@/lib/agencyMatch'

const TITLE = 'Get Matched With an AI Automation Agency'
const DESC = 'Describe the job once. We send it to the three AI automation agencies on our list closest to the service, your country and your budget, and tell you which ones. Free.'
const URL = 'https://theaiagentindex.com' + MATCH_PATH

export const metadata: Metadata = {
  title: { absolute: TITLE + ' | The AI Agent Index' },
  description: DESC,
  alternates: { canonical: URL },
  openGraph: { images: [{ url: 'https://theaiagentindex.com/og-image-2026-11.png', width: 1200, height: 630 }], title: TITLE, description: DESC, url: URL, type: 'website', siteName: 'The AI Agent Index' },
  twitter: { images: ['https://theaiagentindex.com/og-image-2026-11.png'], card: 'summary', title: TITLE, description: DESC },
}

type Props = { searchParams?: { service?: string | string[]; country?: string | string[] } }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

export default function GetMatchedPage({ searchParams }: Props) {
  const service = servicePageBySlug(one(searchParams?.service))
  const country = countryPageBySlug(one(searchParams?.country))

  const crumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://theaiagentindex.com' },
      { '@type': 'ListItem', position: 2, name: 'AI Automation Agencies', item: 'https://theaiagentindex.com' + AGENCY_HUB_PATH },
      { '@type': 'ListItem', position: 3, name: 'Get matched', item: URL },
    ],
  }

  return (
    <div className="cp">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbLd) }} />

      <section className="cp-band ag-band">
        <div className="hp-wrap">
          <nav className="cp-crumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href={AGENCY_HUB_PATH}>AI Automation Agencies</Link>
            <span aria-hidden="true">/</span>
            <span>Get matched</span>
          </nav>
          <h1 className="cp-h1">Get matched with an AI automation agency</h1>
          <p className="cp-intro">Describe the job once. We send it to up to {MATCH_MAX === 3 ? 'three' : MATCH_MAX} agencies on our list that come closest to the service, your country and your budget, and we tell you which ones. It is free, and we take no fee from you or from the agency.</p>
        </div>
      </section>

      <section className="cp-list">
        <div className="hp-wrap">
          <AgencyMatchForm initialService={service?.key ?? ''} initialCountry={country?.code ?? ''} />
        </div>
      </section>

      <section className="hp-section-64 hp-tint">
        <div className="hp-wrap">
          <h2 className="hp-h3-lg" style={{ marginBottom: '16px' }}>How matching works</h2>
          <div className="cp-three" style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}>
            <div><h3 style={{ fontWeight: 600, color: '#111827', fontSize: '1rem', marginBottom: '0.5rem' }}>Who receives your request</h3><p>An agency fits when it lists the service you picked, names your part of the world among the regions it serves, and takes projects of your budget. Verified agencies that fit come first. If fewer than three do, we add agencies with a free listing, closest fit first: the service counts most, then where they work, then your budget.</p></div>
            <div><h3 style={{ fontWeight: 600, color: '#111827', fontSize: '1rem', marginBottom: '0.5rem' }}>What happens next</h3><p>Each agency gets your request by email and replies to you directly. You see their names on this page as soon as you send, and in the copy we email you. Three days later we ask whether anyone replied.</p></div>
            <div><h3 style={{ fontWeight: 600, color: '#111827', fontSize: '1rem', marginBottom: '0.5rem' }}>What it does not do</h3><p>Matching is not a recommendation, and we do not rate agencies. Verified agencies pay a yearly fee for a checked, full listing, which is why they come first among the agencies that fit. A Verified agency that does not fit never receives your request. A free listing we add may be a close fit rather than an exact one, for example an agency that works worldwide rather than naming your region. If no agency works in your part of the world, we tell you and send your request to no agency.</p></div>
          </div>
          <p style={{ marginTop: '24px' }}>Prefer to choose for yourself? <Link href={AGENCY_HUB_PATH} className="ag-green hp-strong">Browse all AI automation agencies</Link></p>
        </div>
      </section>
    </div>
  )
}

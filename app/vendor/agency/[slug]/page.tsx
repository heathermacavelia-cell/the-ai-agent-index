// THE PRIVATE AGENCY STATS PAGE (2026-12-13). Opened from the signed link in the
// monthly agency stats email: no login, and never linked from the public profile.
// A Verified Agency sees the full numbers. Any other listing sees three numbers,
// with the detail locked, and only once it clears the bar in lib/agencyStats.
// The /vendor layout keeps this out of search results, and /vendor paths are not
// counted as page views.
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase'
import {
  AGENCY_STATS_DAYS, CAP_NOTE, MIN_LIVE_DAYS, NO_NUMBERS, STATS_AGENCY_COLUMNS, TEASER_MIN_READS, TEASER_MIN_SYSTEMS,
  agencyStatsSignature, agencyStatsUnsubscribeUrl, readAgencyLogs, readQuoteCounts, statsDateLabel, statsKind, summariseAgencyLogs,
  type StatsAgency,
} from '@/lib/agencyStats'
import { VERIFIED_AGENCY_PAYMENT_LINK, VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD } from '@/lib/vendorPlans'
import type { AiKind } from '@/lib/vendorStats'

export const dynamic = 'force-dynamic'

const KIND_LABEL: Record<AiKind, string> = { live: 'Live answer', search: 'AI search', training: 'Training / research' }
const fmt = (n: number) => n.toLocaleString('en-US')
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const longDate = (iso: string) => { const d = new Date(iso); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear() }

const card: React.CSSProperties = { backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.875rem', padding: '1.25rem', marginBottom: '1rem' }
const h2: React.CSSProperties = { fontSize: '1rem', fontWeight: 700, color: '#111827', margin: '0 0 0.25rem' }
const sub: React.CSSProperties = { fontSize: '0.8125rem', color: '#6B7280', lineHeight: 1.55, margin: '0 0 0.875rem' }
const fine: React.CSSProperties = { fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, margin: '0 0 0.5rem' }

function Shell({ children }: { children: React.ReactNode }) {
  return <div style={{ maxWidth: '720px', margin: '0 auto', padding: '2.5rem 1.25rem 4rem' }}>{children}</div>
}
function Message({ title, text }: { title: string; text: string }) {
  return (
    <Shell>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: '0 0 0.75rem' }}>{title}</h1>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6 }}>{text}</p>
    </Shell>
  )
}
function Tile({ n, label, note, lead }: { n: number; label: string; note: string; lead?: boolean }) {
  return (
    <div style={{ border: '1px solid ' + (lead ? '#A7F3D0' : '#E5E7EB'), backgroundColor: lead ? '#ECFDF5' : 'white', borderRadius: '0.75rem', padding: '0.875rem 1rem', minWidth: 0 }}>
      <div style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.1, color: '#111827' }}>{fmt(n)}</div>
      <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#374151', marginTop: '0.25rem' }}>{label}</div>
      <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '0.125rem', lineHeight: 1.45 }}>{note}</div>
    </div>
  )
}
const tiles: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }

export default async function AgencyStatsPage({ params, searchParams }: { params: { slug: string }; searchParams: { t?: string } }) {
  const slug = params.slug
  const token = typeof searchParams?.t === 'string' ? searchParams.t : ''
  if (!/^[a-z0-9-]{1,100}$/.test(slug) || !token || token !== agencyStatsSignature(slug)) {
    return <Message title="This link is not valid" text="Please open the link from our email again. If it still does not work, reply to that email and we will help." />
  }
  const svc = createServiceClient()
  const { data } = await svc.from('agencies').select(STATS_AGENCY_COLUMNS).eq('slug', slug).eq('is_active', true).maybeSingle()
  const agency = data as unknown as StatsAgency | null
  if (!agency) {
    return <Message title="We could not find that listing" text="This agency is not listed at the moment. If that is a surprise, reply to our email and we will look into it." />
  }

  const now = Date.now()
  let numbers = NO_NUMBERS
  let quotes = 0
  try {
    const [rows, quoteCounts] = await Promise.all([readAgencyLogs(svc, slug, AGENCY_STATS_DAYS, now), readQuoteCounts(svc, agency.id, AGENCY_STATS_DAYS, now)])
    numbers = summariseAgencyLogs(rows).get(slug) ?? NO_NUMBERS
    quotes = quoteCounts.get(agency.id) ?? 0
  } catch {
    // Wrong numbers are worse than none: if the logs cannot be read, say so.
    return <Message title="Your numbers are not available right now" text="We could not read the logs just now. Please try the link again in a few minutes." />
  }
  const kind = statsKind(agency, numbers, now)
  const until = statsDateLabel(now)
  const top = numbers.systems[0]?.n ?? 0

  return (
    <Shell>
      <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 0.375rem' }}>Agency stats</p>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem', overflowWrap: 'break-word' }}>How {agency.name} is being found</h1>
      <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: '0 0 1.25rem' }}>
        The {AGENCY_STATS_DAYS} days to {until} on The AI Agent Index · <Link href={'/agencies/' + agency.slug} style={{ color: '#047857' }}>View your public listing</Link>
      </p>

      {kind === 'none' && (
        <div style={card}>
          <h2 style={h2}>Not enough to report yet</h2>
          <p style={{ ...sub, margin: 0 }}>
            Your numbers appear here once your listing has been live for {MIN_LIVE_DAYS} days and AI systems have read it at least {TEASER_MIN_READS} times, from at least {TEASER_MIN_SYSTEMS} different AI systems, in {AGENCY_STATS_DAYS} days. We do not show smaller numbers because they say little.
          </p>
        </div>
      )}

      {kind === 'teaser' && (
        <>
          <div style={tiles}>
            <Tile n={numbers.aiReads} label="AI reads of your page" note="Times an AI system fetched your profile" lead />
            <Tile n={numbers.systems.length} label={'AI ' + (numbers.systems.length === 1 ? 'system' : 'systems') + ' reading you'} note="Which ones is part of the full numbers" />
            <Tile n={numbers.liveReads} label="Live AI answers" note="Fetched while answering a person" />
          </div>
          <div style={{ ...card, backgroundColor: '#F9FAFB' }}>
            <h2 style={h2}>The full numbers come with a Verified Agency listing</h2>
            <ul style={{ margin: '0.5rem 0 1rem', paddingLeft: '1.25rem', fontSize: '0.875rem', color: '#374151', lineHeight: 1.7 }}>
              <li>Each AI system that read you, by name, with its count</li>
              <li>How many buyers clicked through to your own site</li>
              <li>Every quote request delivered as it arrives, and counted here</li>
              <li>Your full profile, your own description and logo, and the Verified Agency badge</li>
            </ul>
            <a href={VERIFIED_AGENCY_PAYMENT_LINK + '?client_reference_id=' + encodeURIComponent(agency.slug)}
              style={{ display: 'inline-block', backgroundColor: '#047857', color: 'white', padding: '0.6875rem 1.25rem', borderRadius: '0.5rem', fontWeight: 600, fontSize: '0.9375rem', textDecoration: 'none' }}>
              Verify for {VERIFIED_AGENCY_PRICE} {VERIFIED_AGENCY_PERIOD}
            </a>
            <p style={{ ...fine, margin: '0.625rem 0 0' }}>Use the same agency name at checkout so we can match it to your listing.</p>
          </div>
        </>
      )}

      {kind === 'full' && (
        <>
          <div style={tiles}>
            <Tile n={numbers.aiReads} label="AI reads" note="Times an AI system fetched your profile" lead />
            <Tile n={numbers.liveReads} label="Live AI answers" note="Fetched while answering a person" />
            <Tile n={quotes} label={'Quote ' + (quotes === 1 ? 'request' : 'requests')} note="Sent to you by buyers through our site" />
            <Tile n={numbers.clicks} label="Clicks to your site" note="From your profile and the agency list" />
          </div>

          <div style={card}>
            <h2 style={h2}>Which AI systems read you</h2>
            <p style={sub}>A live answer means the system fetched your page while answering someone. AI search builds the index those answers draw on. Training and research crawlers collect pages for models.</p>
            {numbers.systems.length === 0
              ? <p style={{ ...sub, margin: 0 }}>No AI system read your profile in this period.</p>
              : numbers.systems.map((s) => (
                <div key={s.bot} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(60px, 30%) 2.5rem', gap: '0.75rem', alignItems: 'center', padding: '0.375rem 0', borderTop: '1px solid #F3F4F6', fontSize: '0.875rem' }}>
                  <div style={{ minWidth: 0, overflowWrap: 'break-word', color: '#111827' }}>
                    {s.owner} <span style={{ color: '#9CA3AF' }}>({s.bot})</span>{' '}
                    <span style={{ fontSize: '0.6875rem', color: '#374151', backgroundColor: '#F3F4F6', borderRadius: '0.25rem', padding: '0.0625rem 0.375rem', whiteSpace: 'nowrap' }}>{KIND_LABEL[s.kind]}</span>
                  </div>
                  <div style={{ height: '6px', backgroundColor: '#F3F4F6', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: (top > 0 ? Math.max(4, Math.round((s.n / top) * 100)) : 0) + '%', backgroundColor: '#059669' }} />
                  </div>
                  <div style={{ textAlign: 'right', fontWeight: 700, color: '#111827' }}>{fmt(s.n)}</div>
                </div>
              ))}
          </div>

          <div style={card}>
            <h2 style={h2}>Clicks to your site</h2>
            <p style={sub}>Times a reader pressed Visit Website.</p>
            <div style={{ fontSize: '0.875rem', color: '#111827', lineHeight: 1.8 }}>
              <div>On your profile: <strong>{fmt(numbers.clicksProfile)}</strong></div>
              <div>On your card in the agency list: <strong>{fmt(numbers.clicksHub)}</strong></div>
            </div>
          </div>

          <div style={card}>
            <h2 style={h2}>Quote requests</h2>
            <p style={{ ...sub, margin: 0 }}>
              {quotes === 0
                ? 'No buyer sent you a quote request through our site in this period. When one does, it is emailed to you straight away.'
                : fmt(quotes) + (quotes === 1 ? ' request reached' : ' requests reached') + ' you in this period: from your own page, as a copy of a request to another agency, or through Get matched. Each was emailed to you when it arrived.'}
            </p>
          </div>

          <div style={card}>
            <h2 style={h2}>Change your listing</h2>
            <p style={{ ...sub, margin: 0 }}>
              Reply to our stats email, or write to <a href="mailto:hello@theaiagentindex.com" style={{ color: '#047857' }}>hello@theaiagentindex.com</a>, and we will update it.
              {agency.verified_until ? ' Your Verified Agency listing runs to ' + longDate(agency.verified_until) + '.' : ''}
            </p>
          </div>
        </>
      )}

      <p style={fine}>These are counts of page reads and clicks on your agency profile. We do not store anything that identifies a visitor, so we never report people or locations. {CAP_NOTE}</p>
      <p style={fine}>We email these numbers at most once a month. <a href={agencyStatsUnsubscribeUrl(agency.slug, '')} style={{ color: '#6B7280' }}>Stop the monthly email</a>. Your listing is not affected either way.</p>
    </Shell>
  )
}

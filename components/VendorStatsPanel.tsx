'use client'

import { useEffect, useState } from 'react'
import { EDITORIAL_REVIEW_PAYMENT_LINK, getTier } from '@/lib/vendorPlans'

// The stats panel at the top of the vendor dashboard. Data: /api/vendor/stats.
// A paying listing sees everything. Any other claimed listing sees three real
// numbers and what is locked. Every rule is scoped under .vsp so nothing here
// can leak into, or be changed by, the rest of the site's CSS.

interface Full {
  name: string; slug: string; days: number; paying: true; demo: boolean; human_since: string; last_verified_at: string | null
  totals: { human: number; human_prev: number | null; ai: number; ai_prev: number | null; search: number; clicks: number; clicks_prev: number | null }
  ai: { live: number; search: number; training: number; systems: { bot: string; owner: string; kind: string; n: number }[] }
  where: Record<'listing' | 'compare' | 'alternatives', { human: number; ai: number }>
  pages: { path: string; label: string; kind: string; human: number; ai: number }[]
  page_count: number
  clicks: { label: string; n: number }[]
  referrers: { domain: string; n: number }[]
  arrived?: { label: string; n: number }[]
  click_pages?: { label: string; n: number }[]
  internal_since?: string
  daily: { d: string; human: number; ai: number }[]
  find: { count: number; queries: string[] }
  mcp: { lookups: number; searches: number; queries: string[] }
  copilot: null | { pulled_on: string; window_days: number; citations: number; pages: number; query_count: number; queries: { q: string; citations: number }[] }
  shown?: null | { human: number; ai: number; first_day: string; last_day: string; since: string | null; rows: { label: string; path: string | null; human: number; ai: number }[]; guides: number; strip_listings: number; tip_listings?: number }
  shown_human_since?: string
  changes: { type: string; text: string; at: string }[]
}
interface Teaser {
  name: string; slug: string; days: number; paying: false; demo: boolean; human_since: string; last_verified_at: string | null
  headline: { ai_reads: number; ai_systems: number; pages: number }
}
type Stats = (Full | Teaser) & { email?: { frequency: 'biweekly' | 'monthly' | 'off'; full: boolean } }

const CSS = `
.vsp{border:1px solid #E5E7EB;border-radius:14px;background:#fff;padding:24px;margin-bottom:24px;color:#111827;font-size:14px;line-height:1.5}
.vsp *{box-sizing:border-box}
.vsp .vsp-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:18px}
.vsp .vsp-h{font-size:17px;font-weight:700;margin:0}
.vsp .vsp-sub{color:#6B7280;font-size:13px;margin:2px 0 0}
.vsp .vsp-tabs{display:flex;gap:4px;background:#F3F4F6;border-radius:9px;padding:3px}
.vsp .vsp-tab{border:0;background:transparent;padding:6px 12px;border-radius:7px;font-size:13px;font-weight:600;color:#4B5563;cursor:pointer}
.vsp .vsp-tab[aria-pressed="true"]{background:#fff;color:#111827;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.vsp .vsp-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:22px}
.vsp .vsp-tile{border:1px solid #E5E7EB;border-radius:11px;padding:14px}
.vsp .vsp-tile-lead{background:#EFF6FF;border-color:#BFDBFE}
.vsp .vsp-num{font-size:28px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.vsp .vsp-lab{font-size:12.5px;font-weight:600;color:#374151;margin-top:4px}
.vsp .vsp-note{font-size:12px;color:#6B7280;margin-top:2px}
.vsp .vsp-up{color:#15803D}.vsp .vsp-down{color:#B91C1C}
.vsp .vsp-sec{border-top:1px solid #F3F4F6;padding-top:18px;margin-top:18px}
.vsp .vsp-sec-h{font-size:14px;font-weight:700;margin:0 0 3px}
.vsp .vsp-sec-p{font-size:13px;color:#6B7280;margin:0 0 12px}
.vsp .vsp-row{display:grid;grid-template-columns:minmax(0,1fr) 150px 56px;gap:10px;align-items:center;padding:5px 0;font-size:13px}
.vsp .vsp-row-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vsp .vsp-bar{height:8px;border-radius:4px;background:#F3F4F6;overflow:hidden}
.vsp .vsp-bar > span{display:block;height:100%;border-radius:4px;background:#2563EB}
.vsp .vsp-val{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.vsp .vsp-tag{display:inline-block;font-size:11px;font-weight:600;border-radius:999px;padding:1px 8px;margin-left:6px;background:#F3F4F6;color:#4B5563}
.vsp .vsp-tag-live{background:#DCFCE7;color:#166534}
.vsp .vsp-chart{display:flex;align-items:flex-end;gap:2px;height:84px}
.vsp .vsp-col{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:1px;height:100%;min-width:2px}
.vsp .vsp-col > i{display:block;border-radius:2px 2px 0 0}
.vsp .vsp-legend{display:flex;gap:14px;font-size:12px;color:#6B7280;margin-top:8px}
.vsp .vsp-dot{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px}
.vsp .vsp-q{margin:0;padding:0;list-style:none}
.vsp .vsp-q li{padding:7px 10px;border-radius:8px;background:#F9FAFB;margin-bottom:5px;font-size:13px}
.vsp .vsp-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}
.vsp .vsp-empty{font-size:13px;color:#6B7280;background:#F9FAFB;border-radius:8px;padding:10px 12px;margin:0}
.vsp .vsp-lock{border:1px dashed #D1D5DB;border-radius:11px;padding:16px;background:#FAFAFA}
.vsp .vsp-lock ul{margin:8px 0 14px;padding-left:20px;color:#374151;font-size:13px;list-style:disc}
.vsp .vsp-lock li{margin:3px 0;list-style:disc}
.vsp .vsp-g{width:100%;border-collapse:collapse;font-size:13px}
.vsp .vsp-g th{text-align:right;font-size:12px;font-weight:600;color:#6B7280;padding:0 0 6px 12px;white-space:nowrap}
.vsp .vsp-g th:first-child{text-align:left;padding-left:0}
.vsp .vsp-g td{padding:7px 0 7px 12px;border-top:1px solid #F3F4F6;text-align:right;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.vsp .vsp-g td:first-child{text-align:left;font-weight:400;padding-left:0;white-space:normal;overflow-wrap:anywhere}
.vsp .vsp-gnum{font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
.vsp .vsp-two .vsp-row{grid-template-columns:minmax(0,1fr) 64px 36px}
.vsp .vsp-two .vsp-row-name{white-space:normal}
.vsp .vsp-cta{display:inline-block;background:#111827;color:#fff;font-weight:600;font-size:13.5px;padding:10px 16px;border-radius:9px;text-decoration:none}
.vsp .vsp-fine{font-size:12px;color:#6B7280;margin:16px 0 0}
.vsp .vsp-mail{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-top:1px solid #F3F4F6;padding-top:16px;margin-top:18px;font-size:13px;color:#374151}
.vsp .vsp-mail-note{font-size:12px;color:#6B7280}
.vsp .vsp-demo{background:#FEF3C7;color:#92400E;font-size:12.5px;border-radius:8px;padding:8px 12px;margin-bottom:14px}
@media (max-width:640px){.vsp{padding:16px}.vsp .vsp-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.vsp .vsp-two{grid-template-columns:1fr}.vsp .vsp-row{grid-template-columns:minmax(0,1fr) 70px 44px}}
`

const fmt = (n: number) => n.toLocaleString('en-US')
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

function Trend({ now, prev }: { now: number; prev: number | null }) {
  if (prev === null) return <div className="vsp-note">Not enough history yet for an earlier period</div>
  if (prev === 0 && now === 0) return <div className="vsp-note">Same as the period before</div>
  // Small numbers: a percentage of 4 or 5 says nothing ("Down 100%"), so show
  // the plain earlier figure, with no colour.
  if (now < 10 || prev < 10) return <div className="vsp-note">{fmt(prev)} in the period before</div>
  const pct = Math.round(((now - prev) / prev) * 100)
  if (pct === 0) return <div className="vsp-note">Same as the period before</div>
  return <div className={'vsp-note ' + (pct > 0 ? 'vsp-up' : 'vsp-down')}>{pct > 0 ? 'Up' : 'Down'} {Math.abs(pct)}% on the period before ({fmt(prev)})</div>
}

function Rows({ rows }: { rows: { name: React.ReactNode; n: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n))
  return (
    <div>
      {rows.map((r, i) => (
        <div className="vsp-row" key={i}>
          <div className="vsp-row-name">{r.name}</div>
          <div className="vsp-bar"><span style={{ width: Math.max(2, Math.round((r.n / max) * 100)) + '%' }} /></div>
          <div className="vsp-val">{fmt(r.n)}</div>
        </div>
      ))}
    </div>
  )
}

// "Email me these numbers": every two weeks (paying listings only), monthly or off.
// Saved on the vendor's own claim; the unsubscribe link in the email sets "off".
function EmailSwitch({ slug, token, stats, email }: { slug: string; token?: string; stats?: string; email?: { frequency: string; full: boolean } }) {
  const [freq, setFreq] = useState(email?.frequency ?? '')
  const [note, setNote] = useState('')
  useEffect(() => { setFreq(email?.frequency ?? '') }, [email?.frequency])
  if (!email) return null
  const options = (email.full ? ['biweekly', 'monthly', 'off'] : ['monthly', 'off'])
  const save = (f: string) => {
    if (f === freq) return
    setNote('Saving...')
    fetch('/api/vendor/stats-frequency', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_slug: slug, token: token || undefined, stats: stats || undefined, frequency: f }),
    })
      .then((r) => r.json())
      .then((d) => { if (d?.error) setNote(String(d.error)); else { setFreq(String(d.frequency)); setNote('Saved.') } })
      .catch(() => setNote('That did not save. Please try again.'))
  }
  return (
    <div className="vsp-mail">
      <span>Email me these numbers:</span>
      <div className="vsp-tabs" role="group" aria-label="Email frequency">
        {options.map((f) => (
          <button key={f} type="button" className="vsp-tab" aria-pressed={freq === f} onClick={() => save(f)}>{f === 'off' ? 'Off' : f === 'biweekly' ? 'Every 2 weeks' : 'Monthly'}</button>
        ))}
      </div>
      {note && <span className="vsp-mail-note" role="status">{note}</span>}
    </div>
  )
}

const KIND_LABEL: Record<string, string> = { live: 'Live answer', search: 'AI search', training: 'Training / research' }

export default function VendorStatsPanel({ slug, token, stats }: { slug: string; token?: string; stats?: string }) {
  const [days, setDays] = useState(28)
  const [data, setData] = useState<Stats | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    let off = false
    setErr('')
    const demo = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === '1'
    fetch('/api/vendor/stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent_slug: slug, token: token || undefined, stats: stats || undefined, days, demo }),
    })
      .then((r) => r.json())
      .then((d) => { if (off) return; if (d?.error) setErr(String(d.error)); else setData(d as Stats) })
      .catch(() => { if (!off) setErr('Stats are not available right now.') })
    return () => { off = true }
  }, [slug, token, stats, days])

  const tabs = (
    <div className="vsp-tabs" role="group" aria-label="Period">
      {[7, 28, 90].map((d) => (
        <button key={d} type="button" className="vsp-tab" aria-pressed={days === d} onClick={() => setDays(d)}>{d} days</button>
      ))}
    </div>
  )

  if (err) return <div className="vsp"><style dangerouslySetInnerHTML={{ __html: CSS }} /><p className="vsp-empty">{err}</p></div>
  if (!data) return <div className="vsp"><style dangerouslySetInnerHTML={{ __html: CSS }} /><p className="vsp-empty">Loading your stats...</p></div>

  if (!data.paying) {
    const h = data.headline
    return (
      <div className="vsp">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div className="vsp-top">
          <div>
            <h2 className="vsp-h">How {data.name} is being found</h2>
            <p className="vsp-sub">Last {data.days} days on The AI Agent Index</p>
          </div>
          {tabs}
        </div>
        <div className="vsp-tiles" style={{ gridTemplateColumns: data.last_verified_at ? 'repeat(3,minmax(0,1fr))' : 'repeat(2,minmax(0,1fr))' }}>
          <div className="vsp-tile vsp-tile-lead"><div className="vsp-num">{fmt(h.ai_reads)}</div><div className="vsp-lab">AI reads of your pages</div><div className="vsp-note">Times an AI system fetched your listing or a comparison you appear in</div></div>
          <div className="vsp-tile"><div className="vsp-num">{fmt(h.ai_systems)}</div><div className="vsp-lab">AI systems reading you</div><div className="vsp-note">Which ones is part of the full stats</div></div>
          {data.last_verified_at ? <div className="vsp-tile"><div className="vsp-num">{fmt(h.pages)}</div><div className="vsp-lab">Comparison pages you appear on</div><div className="vsp-note">Pages where buyers and AI weigh you against a rival</div></div> : null}
        </div>
        {data.last_verified_at ? (
        <div className="vsp-lock">
          <strong>The full stats come with an Upgraded Listing or a category sponsorship</strong>
          <ul>
            <li>Which AI systems read you, and whether it was a live answer for a person, AI search, or training</li>
            <li>Every comparison page you appear on, with its numbers, so you can see which rivals you are weighed against</li>
            <li>Clicks through to your site, by placement</li>
            <li>The searches where you were recommended: our buyer matcher, AI agents using our MCP server, and the questions Microsoft Copilot answered from your pages</li>
            <li>An email every two weeks with these numbers and one-click access</li>
          </ul>
          <a className="vsp-cta" href="/advertise#placements">See what an Upgraded Listing includes</a>
        </div>
        ) : (
        <div className="vsp-lock">
          <strong>This listing has not had our editorial audit yet</strong>
          <ul>
            <li>It has no rating and no strengths and limitations</li>
            <li>Its pricing, security and data-training details have not been researched</li>
            <li>Only audited listings are eligible for our guides and alternatives pages</li>
            <li>The {getTier('review').price} Editorial Review adds all of this: we check your listing against your own site and rate it, live within {getTier('review').timeline}</li>
          </ul>
          <a className="vsp-cta" href={EDITORIAL_REVIEW_PAYMENT_LINK + '?client_reference_id=' + encodeURIComponent(slug)}>Get the Editorial Review: {getTier('review').price}</a>
        </div>
        )}
        <EmailSwitch slug={slug} token={token} stats={stats} email={data.email} />
        <p className="vsp-fine">These are counts of page reads. We do not store anything that identifies a visitor, so we never report people or locations.</p>
      </div>
    )
  }

  const d = data
  const maxDay = Math.max(1, ...d.daily.map((x) => x.human + x.ai))
  const sinceNote = new Date(d.human_since).getTime() > Date.now() - d.days * 86400000 + 3600000
  return (
    <div className="vsp">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      {d.demo && <div className="vsp-demo">Preview only: this view shows every recorded view, including our own test visits.</div>}
      <div className="vsp-top">
        <div>
          <h2 className="vsp-h">How {d.name} is being found</h2>
          <p className="vsp-sub">Last {d.days} days on The AI Agent Index{d.last_verified_at ? ' · Listing last checked ' + day(d.last_verified_at) : ''}</p>
        </div>
        {tabs}
      </div>

      <div className="vsp-tiles">
        <div className="vsp-tile vsp-tile-lead"><div className="vsp-num">{fmt(d.totals.ai)}</div><div className="vsp-lab">AI reads</div><Trend now={d.totals.ai} prev={d.totals.ai_prev} /></div>
        {d.ai.live > 0
          ? <div className="vsp-tile"><div className="vsp-num">{fmt(d.ai.live)}</div><div className="vsp-lab">Live AI answers</div><div className="vsp-note">Fetched while answering a person</div></div>
          : <div className="vsp-tile"><div className="vsp-num">{fmt(d.ai.systems.length)}</div><div className="vsp-lab">AI systems reading you</div><div className="vsp-note">Named below, with what each read was for</div></div>}
        <div className="vsp-tile"><div className="vsp-num">{fmt(d.totals.human)}</div><div className="vsp-lab">Human views</div>{sinceNote ? <div className="vsp-note">Counted since {day(d.human_since)}</div> : <Trend now={d.totals.human} prev={d.totals.human_prev} />}</div>
        <div className="vsp-tile"><div className="vsp-num">{fmt(d.totals.clicks)}</div><div className="vsp-lab">Clicks to your site</div>{sinceNote ? <div className="vsp-note">Counted since {day(d.human_since)}</div> : <Trend now={d.totals.clicks} prev={d.totals.clicks_prev} />}</div>
      </div>

      {d.daily.length > 1 && (
        <div>
          <div className="vsp-chart" aria-hidden="true">
            {d.daily.map((x) => (
              <div className="vsp-col" key={x.d} title={x.d + ': ' + x.ai + ' AI reads, ' + x.human + ' human views'}>
                <i style={{ height: Math.round((x.human / maxDay) * 100) + '%', background: '#93C5FD' }} />
                <i style={{ height: Math.round((x.ai / maxDay) * 100) + '%', background: '#2563EB', borderRadius: x.human ? 0 : undefined }} />
              </div>
            ))}
          </div>
          <div className="vsp-legend"><span><span className="vsp-dot" style={{ background: '#2563EB' }} />AI reads</span><span><span className="vsp-dot" style={{ background: '#93C5FD' }} />Human views</span><span>{d.daily[0].d} to {d.daily[d.daily.length - 1].d}</span></div>
        </div>
      )}

      <div className="vsp-sec">
        <h3 className="vsp-sec-h">Which AI systems read you</h3>
        <p className="vsp-sec-p">A live answer means the system fetched your page while answering someone. AI search builds the index those answers draw on. Training and research crawlers collect pages for models.</p>
        {d.ai.systems.length === 0 ? <p className="vsp-empty">No AI reads in this period.</p> : (
          <Rows rows={d.ai.systems.map((s) => ({ n: s.n, name: <span>{s.owner}{s.owner !== s.bot ? <span style={{ color: '#9CA3AF' }}> ({s.bot})</span> : null}<span className={'vsp-tag' + (s.kind === 'live' ? ' vsp-tag-live' : '')}>{KIND_LABEL[s.kind]}</span></span> }))} />
        )}
      </div>

      <div className="vsp-sec">
        <h3 className="vsp-sec-h">Where you were seen</h3>
        <p className="vsp-sec-p">Your listing, plus {fmt(d.page_count)} comparison {d.page_count === 1 ? 'page' : 'pages'} you appear on. Comparison pages are where buyers and AI systems weigh you against a named rival.</p>
        <Rows rows={[
          { name: 'Your listing: AI reads', n: d.where.listing.ai },
          { name: 'Your listing: human views', n: d.where.listing.human },
          { name: 'Comparison pages: AI reads', n: d.where.compare.ai + d.where.alternatives.ai },
          { name: 'Comparison pages: human views', n: d.where.compare.human + d.where.alternatives.human },
        ]} />
        {d.pages.filter((p) => p.ai + p.human > 0).length > 0 && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Most-read comparisons (AI reads + human views)</div>
            <Rows rows={d.pages.filter((p) => p.ai + p.human > 0).slice(0, 8).map((p) => ({ n: p.ai + p.human, name: <a href={p.path} target="_blank" rel="noopener" style={{ color: '#2563EB', textDecoration: 'none' }}>{p.label}</a> }))} />
          </div>
        )}
      </div>

      {d.shown && d.shown.rows.length > 0 && (
        <div className="vsp-sec">
          <h3 className="vsp-sec-h">Other pages that showed you</h3>
          <p className="vsp-sec-p">Pages on The AI Agent Index, apart from your own listing and comparisons, that carry your card, spotlight, banner or tip. Each number is a view of a page that shows you, whether or not anyone clicked. It is not proof the reader scrolled to you, and it is not included in the totals at the top.</p>
          <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', marginBottom: 14 }}>
            <div><div className="vsp-gnum">{fmt(d.shown.human)}</div><div className="vsp-lab">Human views of those pages</div></div>
            <div><div className="vsp-gnum">{fmt(d.shown.ai)}</div><div className="vsp-lab">AI reads of those pages</div></div>
          </div>
          <table className="vsp-g">
            <thead><tr><th scope="col">Where you were shown</th><th scope="col">Human views</th><th scope="col">AI reads</th></tr></thead>
            <tbody>{d.shown.rows.map((r, i) => (
              <tr key={i}><td>{r.path ? <a href={r.path} target="_blank" rel="noopener" style={{ color: '#2563EB', textDecoration: 'none' }}>{r.label}</a> : r.label}</td><td>{fmt(r.human)}</td><td>{fmt(r.ai)}</td></tr>
            ))}</tbody>
          </table>
          {(() => {
            const notes: string[] = []
            if (d.shown.since) notes.push('Counted since ' + day(d.shown.since + 'T00:00:00Z') + ', the first day we have a record of where you were shown.')
            const sameDay = !!d.shown.since && !!d.shown_human_since && d.shown.since >= d.shown_human_since.slice(0, 10)
            if (!d.demo && !sameDay && d.shown_human_since && Date.parse(d.shown_human_since) > Date.parse(d.shown.first_day + 'T05:00:00Z')) notes.push('Human views are counted since ' + day(d.shown_human_since) + '.')
            return notes.length > 0 ? <p className="vsp-note" style={{ marginTop: 10 }}>{notes.join(' ')}</p> : null
          })()}
        </div>
      )}

      <div className="vsp-sec vsp-two">
        <div>
          <h3 className="vsp-sec-h">Clicks to your site</h3>
          <p className="vsp-sec-p">By the placement that was clicked.</p>
          {d.clicks.length === 0 ? <p className="vsp-empty">No clicks counted in this period.</p> : <Rows rows={d.clicks.map((c) => ({ name: c.label, n: c.n }))} />}
          {(d.click_pages ?? []).length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 4 }}>Clicks from other pages, by page{d.internal_since ? ' (counted since ' + day(d.internal_since) + ')' : ''}</div>
              <Rows rows={(d.click_pages ?? []).map((c) => ({ name: c.label, n: c.n }))} />
            </div>
          )}
        </div>
        <div>
          <h3 className="vsp-sec-h">How people arrived from other sites</h3>
          <p className="vsp-sec-p">Only where the visitor's browser told us. Most visits carry no source.</p>
          {d.referrers.length === 0 ? <p className="vsp-empty">No named sources in this period.</p> : <Rows rows={d.referrers.map((r) => ({ name: r.domain, n: r.n }))} />}
        </div>
      </div>

      <div className="vsp-sec">
        <h3 className="vsp-sec-h">Which of our pages sent readers to your listing</h3>
        <p className="vsp-sec-p">Views of your listing that came from another page on The AI Agent Index, such as a guide, a category page or our matcher.{d.internal_since ? ' Counted since ' + day(d.internal_since) + '.' : ''}</p>
        {(d.arrived ?? []).length === 0 ? <p className="vsp-empty">None counted yet in this period.</p> : <Rows rows={(d.arrived ?? []).map((a) => ({ name: a.label, n: a.n }))} />}
      </div>

      <div className="vsp-sec vsp-two">
        <div>
          <h3 className="vsp-sec-h">Buyer searches that recommended you</h3>
          <p className="vsp-sec-p">Searches on our matcher (/find) where you were one of the picks: {fmt(d.find.count)} in this period.</p>
          {d.find.queries.length === 0 ? <p className="vsp-empty">None yet in this period.</p> : <ul className="vsp-q">{d.find.queries.map((q, i) => <li key={i}>{q}</li>)}</ul>}
        </div>
        <div>
          <h3 className="vsp-sec-h">AI agents that looked you up</h3>
          <p className="vsp-sec-p">Through our MCP server: {fmt(d.mcp.lookups)} direct {d.mcp.lookups === 1 ? 'lookup' : 'lookups'} of your listing, and {fmt(d.mcp.searches)} {d.mcp.searches === 1 ? 'search' : 'searches'} that returned you. Counted since Dec 6, 2026.</p>
          {d.mcp.queries.length === 0 ? <p className="vsp-empty">No searches returned you yet in this period.</p> : <ul className="vsp-q">{d.mcp.queries.map((q, i) => <li key={i}>{q}</li>)}</ul>}
        </div>
      </div>

      {d.copilot && (
        <div className="vsp-sec">
          <h3 className="vsp-sec-h">Microsoft Copilot answers that cited you</h3>
          <p className="vsp-sec-p">Times Microsoft Copilot, or a partner that uses Bing, showed your listing or a comparison page you appear on as a source in an AI answer. This is always the {d.copilot.window_days} days to {day(d.copilot.pulled_on)}, whatever period is selected above. Source: Bing Webmaster Tools, which reports a sample of activity, so read it as a trend, not an exact count.</p>
          <div style={{ marginBottom: 14 }}><div className="vsp-gnum">{fmt(d.copilot.citations)}</div><div className="vsp-lab">Citations in AI answers{d.copilot.pages > 1 ? ', across ' + fmt(d.copilot.pages) + ' pages' : ''}</div></div>
          {d.copilot.citations === 0 ? <p className="vsp-empty">Bing reported no Copilot citations of your pages in this period.</p> : d.copilot.queries.length === 0 ? <p className="vsp-empty">Bing has not named the searches behind these citations.</p> : (
            <div>
              <table className="vsp-g">
                <thead><tr><th scope="col">What the AI searched for before citing you</th><th scope="col">Citations</th></tr></thead>
                <tbody>{d.copilot.queries.map((q, i) => <tr key={i}><td>{q.q}</td><td>{fmt(q.citations)}</td></tr>)}</tbody>
              </table>
              <p className="vsp-note" style={{ marginTop: 10 }}>{d.copilot.query_count > d.copilot.queries.length ? 'The ' + d.copilot.queries.length + ' most-cited of ' + fmt(d.copilot.query_count) + ' searches. ' : ''}These are the searches the AI ran itself while building an answer, not the exact words a person typed.</p>
            </div>
          )}
        </div>
      )}

      {d.changes.length > 0 && (
        <div className="vsp-sec">
          <h3 className="vsp-sec-h">What we updated on your listing</h3>
          <p className="vsp-sec-p">The latest entries from your listing's change log.</p>
          <ul className="vsp-q">{d.changes.map((c, i) => <li key={i}><strong>{day(c.at)}</strong> · {c.text}</li>)}</ul>
        </div>
      )}

      <EmailSwitch slug={slug} token={token} stats={stats} email={d.email} />
      <p className="vsp-fine">These are counts of page reads and clicks. We do not store anything that identifies a visitor, so we never report people or locations. Human views before Dec 6, 2026 leave out any day our editors were working on your listing, so our own checks are not counted as yours. AI systems do not tell us what a person asked them; the searches above are the ones made on our own site and server, plus the ones Bing reports for Copilot.</p>
    </div>
  )
}

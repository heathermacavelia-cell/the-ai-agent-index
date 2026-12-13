'use client'

import { useState } from 'react'

// Private admin page: send yourself a test vendor stats email, and see who the
// next daily run would email. Nothing here can email a vendor.

const box: React.CSSProperties = { backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '1.25rem' }
const input: React.CSSProperties = { font: 'inherit', fontSize: '0.9375rem', padding: '0.5rem 0.75rem', border: '1px solid #D1D5DB', borderRadius: '0.5rem', width: '100%', maxWidth: '320px', display: 'block', marginBottom: '0.75rem' }
const btn: React.CSSProperties = { font: 'inherit', fontSize: '0.875rem', fontWeight: 600, padding: '0.55rem 1rem', borderRadius: '0.5rem', border: 0, backgroundColor: '#111827', color: 'white', cursor: 'pointer' }

export default function AdminStatsEmailPage() {
  const [pass, setPass] = useState('')
  const [slug, setSlug] = useState('noded')
  const [busy, setBusy] = useState(false)
  const [testMsg, setTestMsg] = useState('')
  const [plan, setPlan] = useState<any>(null)
  const [planMsg, setPlanMsg] = useState('')
  const [placeMsg, setPlaceMsg] = useState('')
  const [agencySlug, setAgencySlug] = useState('ez-ai')
  const [agencyMsg, setAgencyMsg] = useState('')
  const [agencyPlan, setAgencyPlan] = useState<any>(null)

  const call = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/admin/stats-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': pass },
      body: JSON.stringify(payload),
    })
    return { ok: res.ok, data: await res.json() }
  }

  const sendTest = async () => {
    setBusy(true); setTestMsg('')
    try {
      const { ok, data } = await call({ action: 'test', slug })
      setTestMsg(ok
        ? 'Sent the ' + data.kind + ' email for ' + data.listing + ' to ' + data.sent_to + '. Numbers run to ' + data.through + '.' + (data.stale ? ' Note: last night\'s summary has not run, so these numbers are a day behind.' : '')
        : String(data.error))
    } catch { setTestMsg('That did not work. Try again.') }
    setBusy(false)
  }

  // The monthly AGENCY stats email (2026-12-13). Same two buttons as above.
  const sendAgencyTest = async () => {
    setBusy(true); setAgencyMsg('')
    try {
      const { ok, data } = await call({ action: 'agency-test', slug: agencySlug })
      setAgencyMsg(ok ? 'Sent the ' + (data.kind === 'full' ? 'full (Verified)' : 'teaser') + ' email for ' + data.agency + ' to ' + data.sent_to + ' (' + data.reads + ' AI reads).' : String(data.error))
    } catch { setAgencyMsg('That did not work. Try again.') }
    setBusy(false)
  }
  const showAgencyPlan = async () => {
    setBusy(true); setAgencyMsg(''); setAgencyPlan(null)
    try {
      const { ok, data } = await call({ action: 'agency-plan' })
      if (ok) setAgencyPlan(data); else setAgencyMsg(String(data.error))
    } catch { setAgencyMsg('That did not work. Try again.') }
    setBusy(false)
  }

  const showPlan = async () => {
    setBusy(true); setPlanMsg(''); setPlan(null)
    try {
      const { ok, data } = await call({ action: 'plan' })
      if (ok) setPlan(data); else setPlanMsg(String(data.error))
    } catch { setPlanMsg('That did not work. Try again.') }
    setBusy(false)
  }

  // Where each listing is shown on other pages (guides, category spotlight,
  // banner strips, homepage). Saved every night; this saves it now.
  const syncPlacements = async () => {
    setBusy(true); setPlaceMsg('')
    try {
      const res = await fetch('/api/admin/placements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-password': pass },
        body: JSON.stringify({ action: 'sync' }),
      })
      const data = await res.json()
      setPlaceMsg(res.ok
        ? 'Saved for ' + data.day + ': ' + data.rows + ' placements on the site now. New: ' + (data.result?.opened ?? '?') + '. Ended: ' + (data.result?.closed ?? '?') + '.'
        : String(data.error))
    } catch { setPlaceMsg('That did not work. Try again.') }
    setBusy(false)
  }

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '40px 24px', color: '#111827' }}>
      <h1 style={{ fontWeight: 700, fontSize: '1.5rem', marginBottom: '0.5rem' }}>Vendor stats emails</h1>
      <p style={{ color: '#6B7280', fontSize: '0.9375rem', marginBottom: '1.5rem' }}>Nothing on this page emails a vendor.</p>

      <div style={box}>
        <label style={{ fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.375rem' }}>Admin password</label>
        <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} style={input} autoComplete="current-password" />
      </div>

      <div style={box}>
        <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.375rem' }}>Send me a test</h2>
        <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '0.75rem' }}>Sends that listing&apos;s email, with its real numbers, to hello@theaiagentindex.com only.</p>
        <label style={{ fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.375rem' }}>Listing slug</label>
        <input value={slug} onChange={(e) => setSlug(e.target.value)} style={input} />
        <button type="button" style={btn} disabled={busy || !pass} onClick={sendTest}>Send test email</button>
        {testMsg && <p style={{ fontSize: '0.875rem', marginTop: '0.75rem' }}>{testMsg}</p>}
      </div>

      <div style={box}>
        <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.375rem' }}>Who would be emailed today</h2>
        <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '0.75rem' }}>Shows the list for a run happening right now. Sends nothing.</p>
        <button type="button" style={btn} disabled={busy || !pass} onClick={showPlan}>Show today&apos;s list</button>
        {planMsg && <p style={{ fontSize: '0.875rem', marginTop: '0.75rem' }}>{planMsg}</p>}
        {plan && (
          <div style={{ fontSize: '0.875rem', marginTop: '0.75rem', lineHeight: 1.7 }}>
            <div><strong>Sending is {plan.enabled ? 'ON' : 'OFF'}</strong> · today is {plan.weekday} · numbers run to {plan.through}{plan.stale ? ' (behind: nothing would be sent)' : ''}</div>
            <div>Two-week emails (paying listings): {plan.biweekly.length}{plan.biweekly.length ? ' (' + plan.biweekly.join(', ') + ')' : ''}</div>
            <div>Monthly teasers: {plan.monthly} (40 a day at most)</div>
            <div style={{ marginTop: '0.5rem', color: '#6B7280' }}>Left out today:</div>
            <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.25rem', color: '#6B7280' }}>
              {Object.entries(plan.skipped as Record<string, number>).map(([why, n]) => <li key={why}>{why}: {n}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div style={box}>
        <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.375rem' }}>Agency stats email (monthly)</h2>
        <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '0.75rem' }}>Verified agencies get the full numbers. A free listing gets three numbers, and only when it has been live 30 days and read 25 times by 3 AI systems. The test goes to hello@theaiagentindex.com only.</p>
        <label style={{ fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.375rem' }}>Agency slug</label>
        <input value={agencySlug} onChange={(e) => setAgencySlug(e.target.value)} style={input} />
        <button type="button" style={btn} disabled={busy || !pass} onClick={sendAgencyTest}>Send agency test email</button>{' '}
        <button type="button" style={btn} disabled={busy || !pass} onClick={showAgencyPlan}>Show today&apos;s agency list</button>
        {agencyMsg && <p style={{ fontSize: '0.875rem', marginTop: '0.75rem' }}>{agencyMsg}</p>}
        {agencyPlan && (
          <div style={{ fontSize: '0.875rem', marginTop: '0.75rem', lineHeight: 1.7 }}>
            <div><strong>Sending is {agencyPlan.enabled ? 'ON' : 'OFF'}</strong> · today is {agencyPlan.weekday} (emails go Monday to Thursday)</div>
            <div>Full, Verified: {agencyPlan.full.length}{agencyPlan.full.length ? ' (' + agencyPlan.full.join('; ') + ')' : ''}</div>
            <div>Teasers: {agencyPlan.teaser.length}{agencyPlan.teaser.length ? ' (' + agencyPlan.teaser.join('; ') + ')' : ''}</div>
            <div style={{ marginTop: '0.5rem', color: '#6B7280' }}>Left out today:</div>
            <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.25rem', color: '#6B7280' }}>
              {Object.entries(agencyPlan.skipped as Record<string, number>).map(([why, n]) => <li key={why}>{why}: {n}</li>)}
            </ul>
          </div>
        )}
      </div>

      <div style={box}>
        <h2 style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.375rem' }}>Where vendors are shown</h2>
        <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '0.75rem' }}>The stats panel and the two-week email count views of other pages that show a vendor: guide cards, the category spotlight, banner strips and the homepage. The list of those pages is saved by itself every night. Press this only if you changed a sponsor or a guide&apos;s cards today and want the numbers to pick it up now. It changes nothing a visitor sees and emails nobody.</p>
        <button type="button" style={btn} disabled={busy || !pass} onClick={syncPlacements}>Save the list now</button>
        {placeMsg && <p style={{ fontSize: '0.875rem', marginTop: '0.75rem' }}>{placeMsg}</p>}
      </div>
    </div>
  )
}

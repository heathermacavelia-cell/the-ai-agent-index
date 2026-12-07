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

  const showPlan = async () => {
    setBusy(true); setPlanMsg(''); setPlan(null)
    try {
      const { ok, data } = await call({ action: 'plan' })
      if (ok) setPlan(data); else setPlanMsg(String(data.error))
    } catch { setPlanMsg('That did not work. Try again.') }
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
    </div>
  )
}

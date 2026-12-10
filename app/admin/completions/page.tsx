'use client'
// ADMIN: answers vendors sent through 'complete your listing' (2026-12-10).
// Approve puts the answers on the listing, marked "per the vendor". Decline closes the request.
import { useState } from 'react'

const LABELS: Record<string, string> = {
  integrations: 'Integrations', security_certifications: 'Security certifications', data_training: 'Data training',
  human_in_loop: 'Human approval', starting_price: 'Starting price', billing_period: 'Billing period',
  contract_type: 'Contract terms', vendor_about: 'From the vendor',
}
const LINK_FOR: Record<string, string> = { integrations: 'integrations', security_certifications: 'security', data_training: 'data_training', starting_price: 'pricing', billing_period: 'pricing', contract_type: 'contract' }

function valueOf(field: string, a: any): string {
  if (field === 'integrations') return a.integrations_none ? 'No integrations' : (a.integrations ?? []).join(', ')
  if (field === 'security_certifications') return (a.security_certifications ?? []).join(', ')
  if (field === 'starting_price') return (a.price_currency ?? 'USD') + ' ' + a.starting_price
  return String(a[field] ?? '')
}

export default function AdminCompletionsPage() {
  const [password, setPassword] = useState('')
  const [pass, setPass] = useState('')
  const [data, setData] = useState<any>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const [sampleSlug, setSampleSlug] = useState('')

  async function load(p: string) {
    const res = await fetch('/api/admin/completions', { headers: { 'x-admin-password': p } })
    if (res.status === 401) { setMessage('Incorrect password.'); return }
    const json = await res.json()
    if (!res.ok) { setMessage(json.error ?? 'Could not load.'); return }
    setPass(p); setData(json); setMessage('')
  }
  async function act(body: Record<string, unknown>, key: string) {
    setBusy(key); setMessage('')
    const res = await fetch('/api/admin/completions', { method: 'POST', headers: { 'x-admin-password': pass, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const json = await res.json()
    setBusy('')
    if (!res.ok) { setMessage(json.error ?? 'That did not work.'); return }
    if (body.action === 'approve') setMessage('Applied to the listing: ' + (json.applied ?? []).map((f: string) => LABELS[f] ?? f).join(', ') + (json.emailed ? '. The vendor was emailed.' : '. No email was sent to the vendor.'))
    else if (body.action === 'sample-email') setMessage('A sample was sent to hello@theaiagentindex.com.')
    else setMessage('Declined. Nothing was changed on the listing.')
    await load(pass)
  }

  const box = { backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem' }
  const btn = (bg: string) => ({ padding: '6px 14px', borderRadius: '6px', backgroundColor: bg, color: 'white', border: 'none', fontSize: '0.8125rem', cursor: 'pointer', fontFamily: 'inherit' })

  if (!data) {
    return (
      <div style={{ maxWidth: '420px', margin: '6rem auto', padding: '0 24px' }}>
        <h1 style={{ fontWeight: 700, fontSize: '1.25rem', color: '#111827', marginBottom: '1rem' }}>Completed listings</h1>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && load(password)} placeholder="Password"
          style={{ width: '100%', padding: '0.625rem 0.875rem', border: '1px solid #E5E7EB', borderRadius: '0.5rem', fontSize: '0.9375rem', boxSizing: 'border-box' }} />
        <button onClick={() => load(password)} style={{ ...btn('#2563EB'), marginTop: '0.75rem' }}>Open</button>
        {message && <p style={{ color: '#B91C1C', fontSize: '0.875rem' }}>{message}</p>}
      </div>
    )
  }

  const pending = data.requests.filter((r: any) => r.status === 'pending')
  const handled = data.requests.filter((r: any) => r.status !== 'pending')
  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: '40px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <h1 style={{ fontWeight: 700, fontSize: '1.5rem', color: '#111827' }}>Completed listings</h1>
        <a href="/admin/reviews" style={{ fontSize: '0.875rem', color: '#6B7280' }}>Reviews queue</a>
      </div>
      <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: '0 0 24px' }}>
        Invitations sent: {data.invited}. Reminders sent: {data.reminded}. Daily sending is {data.sending_on ? 'ON' : 'OFF'}.
      </p>
      {message && <p style={{ ...box, fontSize: '0.875rem', color: '#111827', backgroundColor: '#F9FAFB', marginBottom: '16px' }}>{message}</p>}

      <h2 style={{ fontWeight: 600, fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6B7280', marginBottom: '12px' }}>Waiting for you ({pending.length})</h2>
      {pending.length === 0 && <p style={{ color: '#9CA3AF', fontSize: '0.9375rem', marginBottom: '32px' }}>Nothing waiting.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '40px' }}>
        {pending.map((r: any) => (
          <div key={r.id} style={box}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <div>
                <span style={{ fontWeight: 600, color: '#111827' }}>{r.name}</span>
                <span style={{ fontSize: '0.8125rem', color: '#9CA3AF' }}> &middot; sent {new Date(r.created_at).toLocaleDateString()}</span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                {r.slug && <a href={'/agents/' + r.slug} target="_blank" rel="noreferrer" style={{ padding: '6px 12px', borderRadius: '6px', border: '1px solid #E5E7EB', fontSize: '0.8125rem', color: '#374151', textDecoration: 'none' }}>View listing</a>}
                <button disabled={busy !== ''} onClick={() => act({ id: r.id, action: 'approve' }, r.id)} style={btn('#16A34A')}>{busy === r.id ? 'Working...' : 'Approve'}</button>
                <button disabled={busy !== ''} onClick={() => act({ id: r.id, action: 'decline' }, r.id)} style={btn('#6B7280')}>Decline</button>
              </div>
            </div>
            {r.audited && <p style={{ fontSize: '0.8125rem', color: '#B45309', margin: '0 0 8px' }}>This listing has been audited since the vendor answered. Approve will refuse; use the answers at the next audit.</p>}
            {r.answered.map((f: string) => {
              const linkKey = LINK_FOR[f]
              const src = linkKey ? r.answers.links?.[linkKey] : null
              const skipped = !r.would_apply.includes(f)
              return (
                <div key={f} style={{ fontSize: '0.875rem', color: '#374151', padding: '6px 0', borderTop: '1px solid #F3F4F6' }}>
                  <strong>{LABELS[f] ?? f}:</strong> {valueOf(f, r.answers)}
                  {skipped && <span style={{ color: '#B45309' }}> (already filled on the listing - will be skipped)</span>}
                  {src && <div style={{ fontSize: '0.75rem', color: '#6B7280', wordBreak: 'break-word' }}>Their source: <a href={src} target="_blank" rel="noreferrer nofollow" style={{ color: '#2563EB' }}>{src}</a></div>}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <h2 style={{ fontWeight: 600, fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6B7280', marginBottom: '12px' }}>Read the invitation email</h2>
      <div style={{ ...box, marginBottom: '40px' }}>
        <p style={{ fontSize: '0.875rem', color: '#374151', margin: '0 0 10px' }}>Type a free listing&apos;s slug (the last part of its page address) to send ONE sample of its invitation to hello@. Nothing is sent to the vendor and nothing is marked as sent.</p>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input value={sampleSlug} onChange={e => setSampleSlug(e.target.value)} placeholder="e.g. autoreception" style={{ flex: 1, padding: '0.5rem 0.75rem', border: '1px solid #E5E7EB', borderRadius: '0.5rem', fontSize: '0.875rem' }} />
          <button disabled={busy !== '' || !sampleSlug.trim()} onClick={() => act({ action: 'sample-email', slug: sampleSlug.trim() }, 'sample')} style={btn('#2563EB')}>{busy === 'sample' ? 'Sending...' : 'Send sample'}</button>
        </div>
      </div>

      <h2 style={{ fontWeight: 600, fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#6B7280', marginBottom: '12px' }}>Handled ({handled.length})</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {handled.map((r: any) => (
          <div key={r.id} style={{ fontSize: '0.875rem', color: '#6B7280' }}>
            {r.name}: {r.status}{r.decided_at ? ' ' + new Date(r.decided_at).toLocaleDateString() : ''} ({r.answered.map((f: string) => LABELS[f] ?? f).join(', ')})
          </div>
        ))}
      </div>
    </div>
  )
}

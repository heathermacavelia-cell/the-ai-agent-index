'use client'

import { useEffect, useState } from 'react'

// Private admin page for the weekly Bing reading (Microsoft Copilot citations).
//
// Heather pastes the import token here ONCE; it is kept in this browser only.
// The weekly scheduled task then opens this page and calls
// window.aaiBingImport(...), which sends the rows with the saved token. The
// task never sees or types the token itself.

const KEY = 'aai_bing_import'
const box: React.CSSProperties = { backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '0.75rem', padding: '1.25rem', marginBottom: '1.25rem' }
const input: React.CSSProperties = { font: 'inherit', fontSize: '0.9375rem', padding: '0.5rem 0.75rem', border: '1px solid #D1D5DB', borderRadius: '0.5rem', width: '100%', maxWidth: '420px', display: 'block', marginBottom: '0.75rem' }
const btn: React.CSSProperties = { font: 'inherit', fontSize: '0.875rem', fontWeight: 600, padding: '0.55rem 1rem', borderRadius: '0.5rem', border: 0, backgroundColor: '#111827', color: 'white', cursor: 'pointer', marginRight: '0.5rem' }

declare global {
  interface Window { aaiBingImport?: (payload: Record<string, unknown>) => Promise<unknown> }
}

export default function AdminBingImportPage() {
  const [value, setValue] = useState('')
  const [saved, setSaved] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let has = false
    try { has = !!window.localStorage.getItem(KEY) } catch { /* storage blocked */ }
    setSaved(has)
    // Sends one batch of rows. Returns the server's answer, never the token.
    window.aaiBingImport = async (payload) => {
      let token = ''
      try { token = window.localStorage.getItem(KEY) ?? '' } catch { /* storage blocked */ }
      if (!token) return { error: 'No import token is saved in this browser. Heather saves it on /admin/bing-import.' }
      const res = await fetch('/api/admin/bing-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-import-token': token },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({ error: 'The server did not answer in JSON' }))
      return { status: res.status, ...data }
    }
    return () => { delete window.aaiBingImport }
  }, [])

  const save = () => {
    const v = value.trim()
    if (v.length < 32) { setMsg('That is too short to be the token.'); return }
    try { window.localStorage.setItem(KEY, v); setSaved(true); setValue(''); setMsg('Saved in this browser.') } catch { setMsg('This browser would not save it.') }
  }
  const forget = () => {
    try { window.localStorage.removeItem(KEY) } catch { /* nothing to remove */ }
    setSaved(false); setMsg('Removed from this browser.')
  }

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '40px 24px', color: '#111827' }}>
      <h1 style={{ fontWeight: 700, fontSize: '1.5rem', marginBottom: '0.5rem' }}>Bing weekly reading</h1>
      <p style={{ color: '#6B7280', fontSize: '0.9375rem', marginBottom: '1.5rem' }}>Lets the weekly task save Microsoft Copilot citation numbers. It can only replace those numbers. Nothing here emails anyone or changes a listing.</p>
      <div style={box}>
        <p id="bing-token-state" style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: '0.75rem' }}>{saved ? 'An import token is saved in this browser.' : 'No import token is saved in this browser yet.'}</p>
        <label style={{ fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.375rem' }}>Import token</label>
        <input type="password" value={value} onChange={(e) => setValue(e.target.value)} style={input} autoComplete="off" />
        <button type="button" style={btn} onClick={save}>Save in this browser</button>
        {saved && <button type="button" style={{ ...btn, backgroundColor: '#6B7280' }} onClick={forget}>Remove</button>}
        {msg && <p role="status" style={{ fontSize: '0.875rem', marginTop: '0.75rem' }}>{msg}</p>}
      </div>
    </div>
  )
}

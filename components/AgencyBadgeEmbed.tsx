'use client'
// The copy-and-paste box for the Verified Agency badge (app/agencies/[slug]/badge).
import { useState } from 'react'

const THEMES = ['light', 'dark', 'outline'] as const
type Theme = (typeof THEMES)[number]
const SITE = 'https://theaiagentindex.com'

export default function AgencyBadgeEmbed({ slug, name }: { slug: string; name: string }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [copied, setCopied] = useState(false)
  const src = '/api/agency-badge/' + slug + '?theme=' + theme
  const snippet = '<a href="' + SITE + '/agencies/' + slug + '">\n'
    + '  <img src="' + SITE + src + '" alt="' + name.replace(/"/g, '&quot;') + ' is a Verified Agency on The AI Agent Index" width="214" height="54" />\n'
    + '</a>'
  async function copy() {
    try { await navigator.clipboard.writeText(snippet); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setCopied(false) }
  }
  return (
    <div>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
        {THEMES.map(t => (
          <button key={t} type="button" onClick={() => setTheme(t)} aria-pressed={theme === t}
            style={{ fontSize: '14px', fontWeight: 600, padding: '6px 16px', borderRadius: '999px', border: '1px solid', borderColor: theme === t ? '#047857' : '#D1D5DB', backgroundColor: theme === t ? '#047857' : '#FFFFFF', color: theme === t ? '#FFFFFF' : '#374151', cursor: 'pointer', textTransform: 'capitalize' }}>
            {t}
          </button>
        ))}
      </div>
      <div style={{ padding: '28px', borderRadius: '10px', border: '1px solid #E2E5EA', backgroundColor: theme === 'dark' ? '#111827' : '#F9FAFB', marginBottom: '20px' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={name + ' is a Verified Agency on The AI Agent Index'} width={214} height={54} />
      </div>
      <pre style={{ margin: 0, padding: '16px', borderRadius: '8px', backgroundColor: '#0F172A', color: '#E5E7EB', fontSize: '13px', lineHeight: 1.6, overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{snippet}</pre>
      <button type="button" onClick={copy} style={{ marginTop: '12px', padding: '10px 22px', borderRadius: '6px', border: 0, backgroundColor: '#047857', color: '#FFFFFF', fontSize: '15px', fontWeight: 600, cursor: 'pointer' }}>
        {copied ? 'Copied' : 'Copy the code'}
      </button>
    </div>
  )
}

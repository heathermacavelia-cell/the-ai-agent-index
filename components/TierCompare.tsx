import type { CSSProperties, ReactNode } from 'react'

// FREE VS PAID, SIDE BY SIDE (Heather 2026-12-09: the tier is chosen FIRST).
// One table for /submit, /submit-agency and the advertise pages. No hooks, so a
// server page can render it with links and a client form can render it with
// click handlers. Every row comes from lib/vendorPlans, never typed on a page.

export interface CompareRow { label: string; free: boolean | string; paid: boolean | string }
export interface CompareAction { label: string; href?: string; onClick?: () => void; newTab?: boolean }
export interface CompareColumn { name: string; price: string; priceNote?: string; action: CompareAction; selected?: boolean }

const PALETTE = {
  blue: { strong: '#2563EB', dark: '#1D4ED8', tint: '#EFF6FF', line: '#BFDBFE', darkTint: '#111C33', darkPrice: '#93C5FD' },
  green: { strong: '#059669', dark: '#047857', tint: '#ECFDF5', line: '#A7F3D0', darkTint: '#0B211C', darkPrice: '#6EE7B7' },
}

function Cell({ value, yes, no }: { value: boolean | string; yes: string; no: string }): ReactNode {
  if (value === true) return <span style={{ color: yes, fontWeight: 800 }} aria-label="Yes">&#10003;</span>
  if (value === false) return <span style={{ color: no, fontWeight: 800 }} aria-label="Not included">&#10005;</span>
  return <span>{value}</span>
}

function ActionButton({ action, style }: { action: CompareAction; style: CSSProperties }) {
  if (action.href) {
    return <a href={action.href} className="tc-btn" style={style} {...(action.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{action.label}</a>
  }
  return <button type="button" className="tc-btn" onClick={action.onClick} style={{ ...style, cursor: 'pointer', fontFamily: 'inherit' }}>{action.label}</button>
}

export default function TierCompare({ rows, free, paid, title = 'Choose your listing', note = 'The button under each column opens its form.', badge = 'Recommended', accent = 'blue', theme = 'light' }: {
  rows: CompareRow[]; free: CompareColumn; paid: CompareColumn; title?: string; note?: string; badge?: string; accent?: 'blue' | 'green'; theme?: 'light' | 'dark'
}) {
  const c = PALETTE[accent]
  const dark = theme === 'dark'
  const text = dark ? '#E5E7EB' : '#374151'
  const head = dark ? '#FFFFFF' : '#111827'
  const muted = dark ? '#9CA3AF' : '#6B7280'
  const line = dark ? '#1F2937' : '#E5E7EB'
  const paidBg = dark ? c.darkTint : c.tint
  const paidEdge = '2px solid ' + c.strong
  const th: CSSProperties = { padding: '0.875rem 0.75rem', textAlign: 'center', verticalAlign: 'middle', width: '29%' }
  const td: CSSProperties = { padding: '0.625rem 0.75rem', textAlign: 'center', fontSize: '0.8125rem', color: text, borderTop: '1px solid ' + line, lineHeight: 1.4 }
  const btn: CSSProperties = { display: 'inline-block', fontSize: '0.8125rem', fontWeight: 700, textDecoration: 'none', padding: '0.5625rem 0.75rem', borderRadius: '0.5rem', border: 'none', lineHeight: 1.3 }
  const freeBtn: CSSProperties = { ...btn, color: head, backgroundColor: dark ? '#1F2937' : 'white', border: '1px solid ' + (free.selected ? head : dark ? '#374151' : '#D1D5DB') }
  const paidBtn: CSSProperties = { ...btn, color: 'white', backgroundColor: c.strong }
  return (
    <div className="tier-compare" style={{ border: '1px solid ' + line, borderRadius: '0.875rem', backgroundColor: dark ? '#0F172A' : 'white', overflow: 'hidden' }}>
      {/* Phone widths: tighter cells and full-width buttons, so nothing is cut off.
          Scoped through .tier-compare; !important because the cells carry inline styles. */}
      <style>{'@media (max-width: 560px){.tier-compare th,.tier-compare td{padding:0.5rem 0.375rem !important;font-size:0.75rem !important;overflow-wrap:anywhere}.tier-compare thead th:first-child,.tier-compare tbody th{width:38% !important;padding-left:0.625rem !important}.tier-compare .tc-btn{display:block !important;width:100% !important;box-sizing:border-box;padding:0.5rem 0.25rem !important;font-size:0.75rem !important}.tier-compare .tc-price{font-size:1.125rem !important;overflow-wrap:normal !important;word-break:normal !important}.tier-compare .tc-price-long{font-size:0.875rem !important}.tier-compare .tc-badge{font-size:0.5625rem !important;letter-spacing:0.01em !important;padding:0.15rem 0.25rem !important;overflow-wrap:normal !important;word-break:keep-all !important;white-space:nowrap}.tier-compare .tc-title{font-size:0.9375rem !important}}'}</style>
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, tableLayout: 'fixed' }}>
        <thead>
          <tr>
            {/* The first header cell carries the heading, so it is never an empty box (Heather 2026-12-09). */}
            <th scope="col" style={{ ...th, width: '42%', textAlign: 'left', padding: '0.875rem 0.75rem 0.875rem 1rem' }}>
              <span className="tc-title" style={{ display: 'block', fontSize: '1.125rem', fontWeight: 800, color: head, letterSpacing: '-0.01em' }}>{title}</span>
              {note && <span style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 400, color: muted, lineHeight: 1.45, marginTop: '0.25rem' }}>{note}</span>}
            </th>
            <th scope="col" style={th}>
              <span style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: head }}>{free.name}</span>
              <span className="tc-price" style={{ display: 'block', fontSize: '1.375rem', fontWeight: 800, color: head, letterSpacing: '-0.02em' }}>{free.price}</span>
              {free.priceNote && <span style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 400, color: muted }}>{free.priceNote}</span>}
            </th>
            <th scope="col" style={{ ...th, backgroundColor: paidBg, borderLeft: paidEdge, borderRight: paidEdge, borderTop: paidEdge }}>
              {badge && <span className="tc-badge" style={{ display: 'inline-block', fontSize: '0.625rem', fontWeight: 700, color: 'white', backgroundColor: c.strong, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '0.15rem 0.4rem', borderRadius: '0.25rem', marginBottom: '0.25rem' }}>{badge}</span>}
              <span style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: head }}>{paid.name}</span>
              <span className={paid.price.length > 7 ? 'tc-price tc-price-long' : 'tc-price'} style={{ display: 'block', fontSize: '1.375rem', fontWeight: 800, color: dark ? c.darkPrice : c.dark, letterSpacing: '-0.02em' }}>{paid.price}</span>
              {paid.priceNote && <span style={{ display: 'block', fontSize: '0.6875rem', fontWeight: 400, color: muted, lineHeight: 1.3 }}>{paid.priceNote}</span>}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.label}>
              <th scope="row" style={{ ...td, textAlign: 'left', fontWeight: 500, padding: '0.625rem 0.75rem 0.625rem 1rem' }}>{r.label}</th>
              <td style={td}><Cell value={r.free} yes={muted} no={dark ? '#F87171' : '#DC2626'} /></td>
              <td style={{ ...td, backgroundColor: paidBg, borderLeft: paidEdge, borderRight: paidEdge, color: head, fontWeight: 600 }}><Cell value={r.paid} yes={c.strong} no={muted} /></td>
            </tr>
          ))}
          <tr>
            <td style={{ ...td }} />
            <td style={{ ...td, padding: '0.875rem 0.5rem' }}><ActionButton action={free.action} style={freeBtn} /></td>
            <td style={{ ...td, padding: '0.875rem 0.5rem', backgroundColor: paidBg, borderLeft: paidEdge, borderRight: paidEdge, borderBottom: paidEdge, borderRadius: '0 0 0.75rem 0' }}><ActionButton action={paid.action} style={paidBtn} /></td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

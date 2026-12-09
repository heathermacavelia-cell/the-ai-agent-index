import Link from 'next/link'

// Agents and agencies are sold apart (Heather 2026-12-09). Shown at the top of
// both advertise pages so a visitor on the wrong one can switch.
export default function AdvertiseSwitch({ active }: { active: 'agents' | 'agencies' }) {
  const pill = (on: boolean) => ({
    display: 'inline-block', padding: '0.375rem 0.875rem', borderRadius: '9999px', fontSize: '0.8125rem', fontWeight: 600,
    textDecoration: 'none', color: on ? '#030712' : '#D1D5DB', backgroundColor: on ? 'white' : 'transparent',
  })
  return (
    <nav aria-label="Advertise for" style={{ display: 'inline-flex', gap: '0.25rem', padding: '0.25rem', border: '1px solid #1F2937', borderRadius: '9999px', backgroundColor: '#0F172A', marginBottom: '1.5rem' }}>
      <Link href="/advertise" style={pill(active === 'agents')} aria-current={active === 'agents' ? 'page' : undefined}>For AI agents</Link>
      <Link href="/advertise/agencies" style={pill(active === 'agencies')} aria-current={active === 'agencies' ? 'page' : undefined}>For agencies</Link>
    </nav>
  )
}

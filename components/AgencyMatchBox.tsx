// The "tell us what you need" box under an agency list (hub redesign 2026-12-13, as on Clutch's list pages).
import Link from 'next/link'

export default function AgencyMatchBox({ href }: { href: string }) {
  return (
    <div className="ag-matchbox">
      <div className="hp-min0">
        <h2 className="hp-h3-lg">Not sure which agency to contact?</h2>
        <p>Tell us what you need built. Your brief goes to up to three agencies closest to your project, verified agencies first. It is free and takes about two minutes.</p>
      </div>
      <Link href={href} prefetch={false} className="ag-cta">Get matched</Link>
    </div>
  )
}

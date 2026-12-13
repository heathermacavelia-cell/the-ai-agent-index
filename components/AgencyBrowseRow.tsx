'use client'
// One "By service" / "By country" row on the agency directory's front page (Heather 2026-12-13).
// Every link is in the page; on a wide screen one row shows, the most populated first, and
// "Show all" opens the rest (as the integrations chips do on an agent page). On a phone the
// row is the sideways strip it always was, so nothing is hidden and there is no button.
import { useEffect, useId, useRef, useState, type FocusEvent } from 'react'
import Link from 'next/link'

export interface BrowsePill { path: string; label: string; count: number }

export default function AgencyBrowseRow({ label, what, links }: { label: string; what: string; links: BrowsePill[] }) {
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [more, setMore] = useState(false)

  // Does the list run past one row? Measured, because how many fit depends on the screen.
  useEffect(() => {
    const el = box.current
    if (!el || open) return
    const check = () => setMore(el.scrollHeight > el.clientHeight + 4)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [open, links.length])

  // Tabbing onto a link in a hidden row opens the list, so the keyboard never lands out of sight.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const el = box.current
    if (!el || open || !more) return
    const t = e.target as HTMLElement
    if (t.offsetTop - el.offsetTop > 4) setOpen(true)
  }

  return (
    <div className="ag-browse-row">
      <span className="ag-browse-label">{label}</span>
      <div ref={box} id={id} className={'ag-browse-pills' + (open ? '' : ' ag-browse-clip')} onFocus={onFocus}>
        {links.map(l => <Link key={l.path} href={l.path} prefetch={false} className="cp-ipill">{l.label} ({l.count})</Link>)}
      </div>
      {(more || open) && (
        <button type="button" className="ag-browse-more" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          {open ? 'Show fewer' : `Show all ${links.length} ${what}`}
        </button>
      )}
    </div>
  )
}

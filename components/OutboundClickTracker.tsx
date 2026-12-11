'use client'

import { useEffect } from 'react'
import { isInternalVisit } from '@/lib/internalVisit'

// Listens for clicks on any link carrying data-out="{slug}" (an agent) or
// data-out-agency="{slug}" (an agency) and reports them to /api/out. It does not change the link, its rel attributes or where it
// goes. Mounted once in app/layout.tsx.

export default function OutboundClickTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.type === 'auxclick' && e.button !== 1) return // middle-click only
      const target = e.target as Element | null
      const link = target && target.closest ? (target.closest('a[data-out], a[data-out-agency]') as HTMLAnchorElement | null) : null
      if (!link) return
      const agency = link.getAttribute('data-out-agency')
      const slug = agency ? null : link.getAttribute('data-out')
      if (!agency && !slug) return
      const from = link.getAttribute('data-out-from') || (agency ? 'profile' : 'listing')
      if (isInternalVisit()) return // our own clicks and preview builds are not counted
      // page = the page the click happened on (path only), so a sponsor can be
      // shown which listing its banner was clicked on.
      const body = JSON.stringify(agency ? { agency, from, page: window.location.pathname } : { slug, from, page: window.location.pathname })
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/out', new Blob([body], { type: 'application/json' }))
        } else {
          fetch('/api/out', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
        }
      } catch {
        // ignore
      }
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('auxclick', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('auxclick', onClick, true)
    }
  }, [])
  return null
}

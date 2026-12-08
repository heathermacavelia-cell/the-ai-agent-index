'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { isInternalVisit } from '@/lib/internalVisit'

// Counts one human page view per page shown in a real browser, including
// in-site navigation. The referrer is sent only with the first view of a
// visit, because later in-site pages would otherwise repeat it. Later views
// carry the path of the page the reader came from on our own site instead
// (a guide, a category page, /find), so a listing can be shown which of our
// pages sent it readers. Only the path is sent.
// Mounted once in app/layout.tsx. Changes nothing on the page.

export default function PageViewTracker() {
  const pathname = usePathname()
  const first = useRef(true)
  const prev = useRef<string | null>(null)

  useEffect(() => {
    if (!pathname) return
    try {
      if ((navigator as Navigator & { webdriver?: boolean }).webdriver) return // automated browser
      if (isInternalVisit()) return // our own visits and preview builds are not counted
      const ref = first.current ? document.referrer : ''
      const from = first.current ? '' : (prev.current ?? '')
      first.current = false
      prev.current = pathname
      const body = JSON.stringify({ path: pathname, ref, from })
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/pv', new Blob([body], { type: 'application/json' }))
      } else {
        fetch('/api/pv', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
      }
    } catch {
      // ignore
    }
  }, [pathname])

  return null
}

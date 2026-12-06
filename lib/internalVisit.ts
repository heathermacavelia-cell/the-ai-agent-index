// Keeps our own visits out of the traffic counts that vendors see.
// A browser is treated as internal when any of these is true:
//   - the page is not on the live site (a preview build or localhost)
//   - this browser has opened /admin, or any page with ?internal=1
//     (remembered in this browser until ?internal=0 is opened)
//   - the visit arrived from one of our preview builds
// Used by components/PageViewTracker.tsx and components/OutboundClickTracker.tsx.
// It changes nothing a reader sees.

const LIVE_HOSTS = new Set(['theaiagentindex.com', 'www.theaiagentindex.com'])
const KEY = 'aai_internal'

export function isInternalVisit(): boolean {
  try {
    if (!LIVE_HOSTS.has(window.location.hostname)) return true
    const flag = new URLSearchParams(window.location.search).get('internal')
    try {
      if (flag === '0') window.localStorage.removeItem(KEY)
      if (flag === '1' || window.location.pathname.startsWith('/admin')) window.localStorage.setItem(KEY, '1')
      if (window.localStorage.getItem(KEY) === '1') return true
    } catch {
      // storage can be unavailable (private mode); fall through to the referrer check
    }
    if (document.referrer) {
      const host = new URL(document.referrer).hostname
      if (host.endsWith('.vercel.app')) return true
    }
  } catch {
    // if anything here fails, count the visit as a normal one
  }
  return false
}

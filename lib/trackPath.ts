// One of our own page paths, cleaned for storage in traffic_logs.from_path:
// the page a reader was on when they opened another page or clicked out.
// Only the path is kept (no query string, no fragment), and nothing about the
// reader. Admin, vendor-dashboard and API paths are never stored.

const SKIP_PREFIXES = ['/api/', '/admin', '/_next/', '/vendor', '/claim/verify']

export function cleanTrackPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  let p = value.split('?')[0].split('#')[0]
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1)
  if (!p.startsWith('/') || p.length > 200 || !/^[a-zA-Z0-9\-_/.]+$/.test(p)) return null
  if (SKIP_PREFIXES.some((x) => p.startsWith(x))) return null
  return p
}

// The path of a full address, when the address is on our own live site.
export function ownSitePath(address: unknown): string | null {
  if (typeof address !== 'string' || !address) return null
  try {
    const u = new URL(address)
    if (u.hostname.replace(/^www\./, '') !== 'theaiagentindex.com') return null
    return cleanTrackPath(u.pathname)
  } catch {
    return null
  }
}

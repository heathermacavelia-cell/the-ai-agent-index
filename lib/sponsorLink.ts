// A sponsor's button link can carry the placeholder {page}. It is replaced by
// the page the button is shown on, so one stored link gives the vendor a
// different tracking tag per page: on /agents/heygen the placeholder becomes
// "heygen", on /agents/opus-clip it becomes "opus_clip". A link with no
// placeholder is returned unchanged. Added 2026-12-08 (Capsule asked for a
// campaign tag per competitor listing).

export function placementUrl(url: unknown, page: string): string {
  const u = typeof url === 'string' ? url : ''
  if (!u.includes('{page}')) return u
  const tag = page.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return u.split('{page}').join(tag)
}

'use client'
import { useEffect, useRef, useState } from 'react'

interface AgentLogoProps {
  name: string | null | undefined
  websiteUrl?: string | null
  faviconDomain?: string | null
  logoUrl?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
}

function getFaviconUrl(websiteUrl: string | null | undefined, faviconDomain: string | null | undefined): string | null {
  if (faviconDomain) {
    return `https://www.google.com/s2/favicons?domain=${faviconDomain}&sz=64`
  }
  if (!websiteUrl) return null
  try {
    const domain = new URL(websiteUrl).hostname.replace('www.', '')
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
  } catch {
    return null
  }
}

// Every PNG / JPG in public/logos has a small copy at public/logos/thumb/{file name}.webp
// (128px at most, a few KB). Lists and cards draw a logo at 20-40px, so they load the small
// copy; the listing header (xl) loads the full file. SVG logos are already small and have no copy.
// A logo with no small copy still works: the full file is tried next (2026-12-14).
function smallCopyOf(ownLogo: string): string | null {
  const path = ownLogo.replace('https://theaiagentindex.com', '')
  const m = path.match(/^\/logos\/([A-Za-z0-9._-]+\.(?:png|jpe?g))$/i)
  return m ? '/logos/thumb/' + m[1] + '.webp' : null
}

export default function AgentLogo({ name, websiteUrl, faviconDomain, logoUrl: directLogoUrl, size = 'sm' }: AgentLogoProps) {
  // Only a logo we host ourselves (a path on this site) is ever shown. An address typed
  // by a vendor is never hotlinked: the site icon is used until the logo is copied in.
  const ownLogo = directLogoUrl && (directLogoUrl.startsWith('/') || directLogoUrl.startsWith('https://theaiagentindex.com/')) ? directLogoUrl : null
  const favicon = getFaviconUrl(websiteUrl, faviconDomain)
  const smallCopy = ownLogo && size !== 'xl' && size !== 'lg' ? smallCopyOf(ownLogo) : null
  // Tried in this order; a file that fails to load moves on to the next one, then to the letter tile.
  const sources = [smallCopy, ownLogo, favicon].filter((s): s is string => !!s)
  const sourcesKey = sources.join('|')
  const [tried, setTried] = useState({ key: sourcesKey, step: 0 })
  const step = tried.key === sourcesKey ? tried.step : 0
  const src = step < sources.length ? sources[step] : null
  const isGoogleFavicon = !!src && src === favicon && src !== ownLogo
  const imgRef = useRef<HTMLImageElement>(null)

  // An image that failed before the page became interactive never fires onError, so look once.
  useEffect(() => {
    const img = imgRef.current
    if (!img || !src || !img.complete) return
    if (img.naturalWidth === 0 && !/\.svg$/i.test(src)) {
      setTried({ key: sourcesKey, step: step + 1 })
    } else if (isGoogleFavicon && img.naturalWidth > 0 && img.naturalWidth <= 16 && img.naturalHeight <= 16) {
      setTried({ key: sourcesKey, step: sources.length })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])

  // A missing name must never crash the page (homepage outage 2026-11-24: a changelog row
  // with no agent_name took down every page that showed it). Show a blank tile instead.
  const safeName = (name ?? '').trim()
  const initial = safeName.charAt(0).toUpperCase()
  const dimension = size === 'xl' ? '96px' : size === 'lg' ? '64px' : size === 'md' ? '48px' : size === 'xs' ? '24px' : '32px'
  const imgSize = size === 'xl' ? '80px' : size === 'lg' ? '42px' : size === 'md' ? '40px' : size === 'xs' ? '20px' : '27px'
  const fontSize = size === 'xl' ? '34px' : size === 'lg' ? '22px' : size === 'md' ? '16px' : size === 'xs' ? '11px' : '13px'
  const radius = size === 'xl' ? '16px' : size === 'lg' ? '12px' : size === 'xs' ? '5px' : '8px'
  const fallbackStyle: React.CSSProperties = {
    width: dimension, height: dimension, borderRadius: radius,
    backgroundColor: '#2563EB', display: 'flex',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  }

  if (src) {
    return (
      <div
        style={{ width: dimension, height: dimension, borderRadius: radius, border: '1px solid #E5E7EB', backgroundColor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, position: 'relative' }}
      >
        <img
          key={src}
          ref={imgRef}
          src={src}
          alt={safeName ? safeName + ' logo' : ''}
          loading={size === 'xl' ? undefined : 'lazy'}
          decoding="async"
          style={{ width: imgSize, height: imgSize, objectFit: 'contain', imageRendering: isGoogleFavicon && size !== 'xl' ? 'crisp-edges' : 'auto' }}
          onLoad={(e) => {
            const img = e.currentTarget
            // Only reject small images when using Google's favicon service
            // (catches the generic globe placeholder returned for domains with no favicon).
            // A logo we host always displays regardless of size.
            if (isGoogleFavicon && img.naturalWidth <= 16 && img.naturalHeight <= 16) {
              setTried({ key: sourcesKey, step: sources.length })
            }
          }}
          onError={() => setTried({ key: sourcesKey, step: step + 1 })}
        />
      </div>
    )
  }

  return (
    <div style={fallbackStyle}>
      <span style={{ color: 'white', fontSize: fontSize, fontWeight: 700 }}>{initial}</span>
    </div>
  )
}

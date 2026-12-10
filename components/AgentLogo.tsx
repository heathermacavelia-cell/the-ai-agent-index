'use client'
interface AgentLogoProps {
  name: string | null | undefined
  websiteUrl?: string | null
  faviconDomain?: string | null
  logoUrl?: string | null
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
}

function getLogoUrl(websiteUrl: string | null | undefined, faviconDomain: string | null | undefined): string | null {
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

export default function AgentLogo({ name, websiteUrl, faviconDomain, logoUrl: directLogoUrl, size = 'sm' }: AgentLogoProps) {
  // Only a logo we host ourselves (a path on this site) is ever shown. An address typed
  // by a vendor is never hotlinked: the site icon is used until the logo is copied in.
  const ownLogo = directLogoUrl && (directLogoUrl.startsWith('/') || directLogoUrl.startsWith('https://theaiagentindex.com/')) ? directLogoUrl : null
  const logoUrl = ownLogo || getLogoUrl(websiteUrl, faviconDomain)
  const isGoogleFavicon = !ownLogo && logoUrl?.includes('google.com/s2/favicons')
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

  if (logoUrl) {
    return (
      <div
        style={{ width: dimension, height: dimension, borderRadius: radius, border: '1px solid #E5E7EB', backgroundColor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0, position: 'relative' }}
      >
        <img
          src={logoUrl}
          alt={safeName ? safeName + ' logo' : ''}
          style={{ width: imgSize, height: imgSize, objectFit: 'contain', imageRendering: size === 'xl' ? 'auto' : 'crisp-edges' }}
          onLoad={(e) => {
            const img = e.currentTarget
            const parent = img.parentElement
            if (!parent) return
            // Only reject small images when using Google's favicon service
            // (catches the generic globe placeholder returned for domains with no favicon)
            // Direct logo_url images always display regardless of size
            if (isGoogleFavicon && img.naturalWidth <= 16 && img.naturalHeight <= 16) {
              parent.innerHTML = `<div style="width:${dimension};height:${dimension};border-radius:${radius};background-color:#2563EB;display:flex;align-items:center;justify-content:center;"><span style="color:white;font-size:${fontSize};font-weight:700">${initial}</span></div>`
            }
          }}
          onError={(e) => {
            const parent = e.currentTarget.parentElement
            if (!parent) return
            parent.innerHTML = `<div style="width:${dimension};height:${dimension};border-radius:${radius};background-color:#2563EB;display:flex;align-items:center;justify-content:center;"><span style="color:white;font-size:${fontSize};font-weight:700">${initial}</span></div>`
          }}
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
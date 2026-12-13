'use client'
import { useState, useRef, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import McpMark from '@/components/McpMark'
import SearchSuggest from '@/components/SearchSuggest'
import { getTier, VERIFIED_AGENCY_PRICE, VERIFIED_AGENCY_PERIOD } from '@/lib/vendorPlans'
import { CATEGORIES } from '@/lib/categories'

export default function Header() {
  // A search started on an agency page, the hub or its service / country pages lists Agencies first (ruled 2026-12-11).
  const pathname = usePathname() ?? ''
  const fromAgencies = pathname.startsWith('/agencies/') || pathname === '/ai-automation-agencies' || pathname.startsWith('/ai-automation-agencies/')
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [submitOpen, setSubmitOpen] = useState(false)
  const [advertiseOpen, setAdvertiseOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const submitRef = useRef<HTMLDivElement>(null)
  const advertiseRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setDropdownOpen(false)
      if (submitRef.current && !submitRef.current.contains(e.target as Node)) setSubmitOpen(false)
      if (advertiseRef.current && !advertiseRef.current.contains(e.target as Node)) setAdvertiseOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])
  // From the category registry (lib/categories.ts). The menu adds the word "Agents".
  const navLinks = CATEGORIES.map(c => ['/' + c.slug, c.menu])
  return (
    <header style={{ backgroundColor: '#030712', borderBottom: '1px solid #1F2937', position: 'sticky', top: 0, zIndex: 50 }}>
      <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '0 clamp(1rem, 3vw, 2.5rem)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', height: '3.5rem' }}>
          <a href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', textDecoration: 'none', flexShrink: 0 }}>
            <div style={{ width: '1.75rem', height: '1.75rem', backgroundColor: '#2563EB', borderRadius: '0.375rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <path d="M7 1L12.5 4V10L7 13L1.5 10V4L7 1Z" stroke="white" strokeWidth="1.5" strokeLinejoin="round"/>
                <circle cx="7" cy="7" r="1.5" fill="white"/>
              </svg>
            </div>
            <span style={{ color: 'white', fontWeight: 700, fontSize: '0.875rem', letterSpacing: '-0.01em' }}>AI Agent Index</span>
          </a>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0, marginRight: 'auto' }} className="desktop-nav">
            <div ref={dropdownRef} style={{ position: 'relative' }}>
              <button onClick={() => setDropdownOpen(!dropdownOpen)} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: dropdownOpen ? 'white' : '#9CA3AF', fontSize: '0.8125rem', padding: '0.375rem 0.625rem', borderRadius: '0.375rem', background: 'none', border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                Categories
                <svg width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.5' style={{ transform: dropdownOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}><path d='M6 9l6 6 6-6'/></svg>
              </button>
              {dropdownOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, backgroundColor: '#0F172A', border: '1px solid #1F2937', borderRadius: '0.75rem', padding: '0.5rem', minWidth: '460px', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', zIndex: 100 }}>
                  {/* Two columns: twelve categories in one column ran off short laptop screens. */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '0.25rem' }}>
                  {navLinks.map(([href, label]) => (
                    <a key={href} href={href} onClick={() => setDropdownOpen(false)} style={{ display: 'block', padding: '0.625rem 0.75rem', borderRadius: '0.5rem', textDecoration: 'none', color: 'white', fontSize: '0.8125rem', fontWeight: 600, whiteSpace: 'nowrap' }} onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'} onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>{label} Agents</a>
                  ))}
                  </div>
                  <div style={{ borderTop: '1px solid #1F2937', margin: '0.5rem 0' }} />
                  <a href='/ai-automation-agencies' onClick={() => setDropdownOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.75rem', borderRadius: '0.5rem', textDecoration: 'none', color: '#34D399', fontSize: '0.8125rem', fontWeight: 600 }} onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'} onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      AI Automation Agencies
                      <span style={{ fontSize: '0.5625rem', padding: '0.1rem 0.375rem', borderRadius: '9999px', backgroundColor: '#065F46', color: '#A7F3D0', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Services</span>
                    </span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </a>
                  <a href='/stacks' onClick={() => setDropdownOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.75rem', borderRadius: '0.5rem', textDecoration: 'none', color: '#60A5FA', fontSize: '0.8125rem', fontWeight: 600 }} onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'} onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    Browse Agent Stacks
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </a>
                  <a href='/mcp-servers' onClick={() => setDropdownOpen(false)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.625rem 0.75rem', borderRadius: '0.5rem', textDecoration: 'none', color: '#A78BFA', fontSize: '0.8125rem', fontWeight: 600 }} onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'} onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <McpMark size={14} />
                      Agents with MCP Servers
                      <span style={{ fontSize: '0.5625rem', padding: '0.1rem 0.375rem', borderRadius: '9999px', backgroundColor: '#4C1D95', color: '#DDD6FE', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Verified</span>
                    </span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  </a>
                  <a href='/' onClick={() => setDropdownOpen(false)} style={{ display: 'block', padding: '0.5rem 0.75rem', color: '#6B7280', fontSize: '0.75rem', fontWeight: 600, textDecoration: 'none' }}>Browse all categories</a>
                </div>
              )}
            </div>
            <a href='/find' style={{ color: '#60A5FA', fontSize: '0.8125rem', padding: '0.375rem 0.625rem', borderRadius: '0.375rem', textDecoration: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}>Find Agent</a>
          </nav>

          <form action="/search" method="GET" style={{ flex: 1, minWidth: 0, maxWidth: '280px' }} className="desktop-search">
            {fromAgencies && <input type="hidden" name="from" value="agencies" />}
            <SearchSuggest variant="header" agenciesFirst={fromAgencies} placeholder="Search agents, agencies and guides" ariaLabel="Search agents, agencies and guides"
              style={{ width: '100%', padding: '0.375rem 0.75rem 0.375rem 2rem', backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '0.5rem', fontSize: '0.8125rem', color: 'white', outline: 'none', boxSizing: 'border-box' }}
              adornments={
                /* The magnifying glass is the submit button (a search box needs one - NN/g, Baymard). */
                <button type="submit" aria-label="Search" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 0, padding: 0, color: '#9CA3AF', cursor: 'pointer' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                  </svg>
                </button>
              }
            />
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0, marginLeft: 'auto' }} className="desktop-actions">
            {/* Submit dropdown */}
            <div ref={submitRef} style={{ position: 'relative' }}>
              <button onClick={() => setSubmitOpen(!submitOpen)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.375rem 0.75rem', backgroundColor: '#1D4ED8', color: 'white', borderRadius: '0.375rem', fontSize: '0.8125rem', fontWeight: 600, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                + Submit
                <svg width='8' height='8' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='3' style={{ transform: submitOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}><path d='M6 9l6 6 6-6'/></svg>
              </button>
              {submitOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, backgroundColor: '#0F172A', border: '1px solid #1F2937', borderRadius: '0.75rem', padding: '0.5rem', minWidth: '280px', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', zIndex: 100 }}>
                  <a href='/submit' onClick={() => setSubmitOpen(false)}
                    style={{ display: 'block', padding: '0.75rem', borderRadius: '0.5rem', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <div style={{ color: 'white', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.25rem' }}>Submit an AI Agent</div>
                    <div style={{ color: '#9CA3AF', fontSize: '0.6875rem', lineHeight: 1.4 }}>Software product that automates tasks autonomously. List it free, or get a full audit for {getTier('review').price}.</div>
                  </a>
                  <div style={{ borderTop: '1px solid #1F2937', margin: '0.25rem 0' }} />
                  <a href='/submit-agency' onClick={() => setSubmitOpen(false)}
                    style={{ display: 'block', padding: '0.75rem', borderRadius: '0.5rem', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <span style={{ color: '#34D399', fontSize: '0.8125rem', fontWeight: 700 }}>Submit an Agency</span>
                      <span style={{ fontSize: '0.5rem', padding: '0.1rem 0.3rem', borderRadius: '9999px', backgroundColor: '#065F46', color: '#A7F3D0', fontWeight: 700, textTransform: 'uppercase' }}>Services</span>
                    </div>
                    <div style={{ color: '#9CA3AF', fontSize: '0.6875rem', lineHeight: 1.4, marginTop: '0.25rem' }}>Consulting or services firm that builds AI solutions for clients. Free listing, or Verified Agency for {VERIFIED_AGENCY_PRICE} {VERIFIED_AGENCY_PERIOD}.</div>
                  </a>
                </div>
              )}
            </div>
            <a href="/compare" style={{ color: '#9CA3AF', fontSize: '0.8125rem', padding: '0.375rem 0.5rem', textDecoration: 'none', whiteSpace: 'nowrap' }} className="desktop-only">Compare</a>
            <a href="/alternatives" style={{ color: '#9CA3AF', fontSize: '0.8125rem', padding: '0.375rem 0.5rem', textDecoration: 'none', whiteSpace: 'nowrap' }} className="desktop-only">Alternatives</a>
            <a href="/resources/guides" style={{ color: '#9CA3AF', fontSize: '0.8125rem', padding: '0.375rem 0.5rem', textDecoration: 'none', whiteSpace: 'nowrap' }} className="desktop-only">Guides</a>
            <a href="/stacks" style={{ color: '#9CA3AF', fontSize: '0.8125rem', padding: '0.375rem 0.5rem', textDecoration: 'none', whiteSpace: 'nowrap' }} className="desktop-only">Stacks</a>
            {/* Advertise dropdown (2026-12-09): agents and agencies are sold apart. */}
            <div ref={advertiseRef} style={{ position: 'relative' }} className="desktop-only">
              <button onClick={() => setAdvertiseOpen(!advertiseOpen)} aria-expanded={advertiseOpen}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: '#FBBF24', fontSize: '0.8125rem', padding: '0.375rem 0.5rem', fontWeight: 600, whiteSpace: 'nowrap', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
                Advertise
                <svg width='8' height='8' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='3' style={{ transform: advertiseOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}><path d='M6 9l6 6 6-6'/></svg>
              </button>
              {advertiseOpen && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, backgroundColor: '#0F172A', border: '1px solid #1F2937', borderRadius: '0.75rem', padding: '0.5rem', minWidth: '280px', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', zIndex: 100 }}>
                  <a href='/advertise' onClick={() => setAdvertiseOpen(false)}
                    style={{ display: 'block', padding: '0.75rem', borderRadius: '0.5rem', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <div style={{ color: 'white', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.25rem' }}>For AI agents</div>
                    <div style={{ color: '#9CA3AF', fontSize: '0.6875rem', lineHeight: 1.4 }}>Upgraded Listing, category and comparison placements, and the hands-on agent test.</div>
                  </a>
                  <div style={{ borderTop: '1px solid #1F2937', margin: '0.25rem 0' }} />
                  <a href='/advertise/agencies' onClick={() => setAdvertiseOpen(false)}
                    style={{ display: 'block', padding: '0.75rem', borderRadius: '0.5rem', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor='#1F2937'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor='transparent'}>
                    <div style={{ color: '#34D399', fontSize: '0.8125rem', fontWeight: 700, marginBottom: '0.25rem' }}>For agencies</div>
                    <div style={{ color: '#9CA3AF', fontSize: '0.6875rem', lineHeight: 1.4 }}>Upgrade a free listing to Verified Agency ({VERIFIED_AGENCY_PRICE} {VERIFIED_AGENCY_PERIOD}), or Agency Spotlight on the tool pages.</div>
                  </a>
                </div>
              )}
            </div>
            <a href="/api/agents" target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: '#4B5563', fontSize: '0.6875rem', fontFamily: 'monospace', textDecoration: 'none' }} className="desktop-only">
              <span style={{ width: '0.375rem', height: '0.375rem', borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }}/>
              API
            </a>
          </div>

          <button onClick={() => setMenuOpen(!menuOpen)} className="mobile-menu-btn"
            style={{ display: 'none', flexDirection: 'column', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', padding: '4px', flexShrink: 0 }}
            aria-label="Menu">
            <span style={{ width: '20px', height: '2px', backgroundColor: 'white', display: 'block' }}/>
            <span style={{ width: '20px', height: '2px', backgroundColor: 'white', display: 'block' }}/>
            <span style={{ width: '20px', height: '2px', backgroundColor: 'white', display: 'block' }}/>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div style={{ backgroundColor: '#0F172A', borderTop: '1px solid #1F2937', padding: '1rem 1.5rem', maxHeight: 'calc(100dvh - 3.5rem)', overflowY: 'auto' }} className="mobile-menu">
          <form action="/search" method="GET" style={{ marginBottom: '1rem' }}>
            {fromAgencies && <input type="hidden" name="from" value="agencies" />}
            <SearchSuggest variant="menu" agenciesFirst={fromAgencies} placeholder="Search agents, agencies and guides" ariaLabel="Search agents, agencies and guides"
              style={{ width: '100%', padding: '0.625rem 5.25rem 0.625rem 2rem', backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '0.5rem', fontSize: '1rem', color: 'white', outline: 'none', boxSizing: 'border-box' }}
              adornments={<>
                <svg style={{ position: 'absolute', left: '0.625rem', top: '50%', transform: 'translateY(-50%)', color: '#6B7280', pointerEvents: 'none' }}
                  width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                {/* A visible button beside the field: phone users look for it before the keyboard key (Baymard). */}
                <button type="submit" style={{ position: 'absolute', right: '4px', top: '4px', bottom: '4px', padding: '0 0.875rem', backgroundColor: '#1D4ED8', color: 'white', border: 0, borderRadius: '0.375rem', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>Search</button>
              </>}
            />
          </form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {navLinks.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}
                style={{ color: '#D1D5DB', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', borderBottom: '1px solid #1F2937' }}>
                {label} Agents
              </a>
            ))}
            <a href="/ai-automation-agencies" onClick={() => setMenuOpen(false)} style={{ color: '#34D399', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600, borderBottom: '1px solid #1F2937', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              AI Automation Agencies
              <span style={{ fontSize: '0.5625rem', padding: '0.1rem 0.375rem', borderRadius: '9999px', backgroundColor: '#065F46', color: '#A7F3D0', fontWeight: 700, textTransform: 'uppercase' }}>Services</span>
            </a>
            <a href="/stacks" onClick={() => setMenuOpen(false)} style={{ color: '#60A5FA', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600, borderBottom: '1px solid #1F2937' }}>Agent Stacks</a>
            <a href="/mcp-servers" onClick={() => setMenuOpen(false)} style={{ color: '#A78BFA', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600, borderBottom: '1px solid #1F2937', display: 'flex', alignItems: 'center', gap: '0.375rem' }}><McpMark size={14} />Agents with MCP Servers</a>
            <a href="/compare" onClick={() => setMenuOpen(false)} style={{ color: '#D1D5DB', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', borderBottom: '1px solid #1F2937' }}>Compare</a>
            <a href="/alternatives" onClick={() => setMenuOpen(false)} style={{ color: '#D1D5DB', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', borderBottom: '1px solid #1F2937' }}>Alternatives</a>
            <a href="/submit" onClick={() => setMenuOpen(false)} style={{ color: '#60A5FA', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600, borderBottom: '1px solid #1F2937' }}>+ Submit an Agent</a>
            <a href="/submit-agency" onClick={() => setMenuOpen(false)} style={{ color: '#34D399', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600, borderBottom: '1px solid #1F2937' }}>+ Submit an Agency</a>
            <a href="/advertise" onClick={() => setMenuOpen(false)} style={{ color: '#FBBF24', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600, borderBottom: '1px solid #1F2937' }}>Advertise: AI agents</a>
            <a href="/advertise/agencies" onClick={() => setMenuOpen(false)} style={{ color: '#FBBF24', fontSize: '0.9375rem', padding: '0.625rem 0.5rem', textDecoration: 'none', fontWeight: 600 }}>Advertise: agencies</a>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 960px) {
          .desktop-nav { display: none !important; }
          .desktop-search { display: none !important; }
          .desktop-only { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </header>
  )
}
'use client'
// THE SEARCH BOX WITH SUGGESTIONS (2026-12-13). One component for the header box, the phone menu box and
// the big box on /search. It renders the <input name="q"> of the form it sits in, so with no JavaScript,
// or if the name list fails to load, the box still works exactly as a plain search field.
// Rules (lib/searchSuggest.ts, after Baymard's autocomplete testing): a short list, every row says what it
// is, the untyped part is bold, arrow keys move and loop, the active row is copied into the box, Enter
// opens it, Escape closes. The last row always runs the full search.
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { CATEGORIES } from '@/lib/categories'
import { buildEntries, suggest, splitMatch, type SuggestEntry, type SuggestIndex } from '@/lib/searchSuggest'

// Loaded once per page view, shared by every search box on the page.
let indexPromise: Promise<SuggestEntry[]> | null = null
function loadEntries(): Promise<SuggestEntry[]> {
  if (!indexPromise) {
    const categories = [
      ...CATEGORIES.map((c) => ({ name: c.name, href: '/' + c.slug })),
      { name: 'AI Automation Agencies', href: '/ai-automation-agencies' },
    ]
    indexPromise = fetch('/api/search-index')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('index'))))
      .then((data: SuggestIndex) => buildEntries(data, categories))
      .catch(() => { indexPromise = null; return [] as SuggestEntry[] })
  }
  return indexPromise
}

type Props = {
  variant: 'header' | 'menu' | 'page'
  agenciesFirst?: boolean
  defaultValue?: string
  placeholder: string
  ariaLabel: string
  className?: string
  style?: CSSProperties
  /** The icon / button drawn over the field. Kept in the field's own box so the list below cannot move them. */
  adornments?: ReactNode
  wrapStyle?: CSSProperties
}

export default function SearchSuggest({ variant, agenciesFirst = false, defaultValue = '', placeholder, ariaLabel, className, style, adornments, wrapStyle }: Props) {
  const [typed, setTyped] = useState(defaultValue)   // what the reader typed (the list is built from this)
  const [shown, setShown] = useState(defaultValue)   // what the box shows (the active row while arrowing)
  const [entries, setEntries] = useState<SuggestEntry[]>([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)           // -1 = none; rows.length = the "search for" row
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const compact = variant === 'menu'

  const rows = useMemo(() => suggest(entries, typed, { agenciesFirst, compact }), [entries, typed, agenciesFirst, compact])
  const q = typed.trim()
  const showList = open && q.length >= 2 && entries.length > 0
  const lastIndex = rows.length // the "Search for ..." row

  useEffect(() => { setActive(-1) }, [typed])

  function onFocus() {
    setOpen(true)
    if (entries.length === 0) loadEntries().then((e) => { if (e.length) setEntries(e) })
  }

  function submitForm() {
    const form = inputRef.current?.form
    if (!form) return
    if (typeof form.requestSubmit === 'function') form.requestSubmit(); else form.submit()
  }

  function move(next: number) {
    setActive(next)
    // Copy the active row into the box so it can be read and edited (Baymard); the search row restores the typed text.
    setShown(next >= 0 && next < rows.length ? rows[next].name : typed)
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showList) { if (e.key === 'ArrowDown') setOpen(true); return }
    if (e.key === 'ArrowDown') { e.preventDefault(); move(active >= lastIndex ? 0 : active + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(active <= 0 ? lastIndex : active - 1) }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1); setShown(typed) }
    else if (e.key === 'Enter' && active >= 0 && active < rows.length) { e.preventDefault(); window.location.href = rows[active].href }
    // Enter with no row, or on the "search for" row, submits the form as usual.
  }

  const listStyle: CSSProperties = variant === 'menu'
    ? { marginTop: '6px', backgroundColor: '#FFFFFF', border: '1px solid #9CA3AF', borderRadius: '8px', overflow: 'hidden' }
    : { position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: variant === 'page' ? 0 : undefined, width: variant === 'header' ? 'max(100%, 380px)' : undefined, backgroundColor: '#FFFFFF', border: '1px solid #6B7280', borderRadius: '8px', boxShadow: '0 16px 40px rgba(0,0,0,0.35)', zIndex: 200, overflow: 'hidden' }
  const rowPad = variant === 'header' ? '8px 12px' : '11px 14px'
  const rowFont = variant === 'header' ? '14px' : '16px'

  return (
    <div style={{ position: 'relative', ...wrapStyle }}>
      <div style={{ position: 'relative', display: 'flex' }}>
      <input
        ref={inputRef}
        type="search"
        name="q"
        value={shown}
        onChange={(e) => { setTyped(e.target.value); setShown(e.target.value); setOpen(true) }}
        onFocus={onFocus}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        maxLength={200}
        enterKeyHint="search"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        className={className}
        style={style}
      />
      {adornments}
      </div>
      {showList && (
        <div id={listId} role="listbox" aria-label="Suggestions" style={listStyle}>
          {rows.map((r, i) => {
            const [before, mid, after] = splitMatch(r.name, typed)
            return (
              <a
                key={r.href}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                href={r.href}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                style={{ display: 'flex', alignItems: 'baseline', gap: '12px', padding: rowPad, fontSize: rowFont, lineHeight: 1.35, color: '#111827', textDecoration: 'none', cursor: 'pointer', backgroundColor: active === i ? '#EFF6FF' : '#FFFFFF', borderBottom: '1px solid #F3F4F6' }}
              >
                <span style={{ flex: '1 1 auto', minWidth: 0, fontWeight: mid ? 600 : 400 }}>
                  {before}<span style={{ fontWeight: 400 }}>{mid}</span>{after}
                </span>
                <span style={{ flex: '0 0 auto', fontSize: '12px', fontStyle: 'italic', color: r.kind === 'Agency' || r.kind === 'Agency list' ? '#047857' : '#4B5563', whiteSpace: 'nowrap' }}>{r.kind}</span>
              </a>
            )
          })}
          <button
            type="button"
            id={`${listId}-${lastIndex}`}
            role="option"
            aria-selected={active === lastIndex}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(lastIndex)}
            onClick={submitForm}
            style={{ display: 'block', width: '100%', textAlign: 'left', padding: rowPad, fontSize: rowFont, fontFamily: 'inherit', color: '#1D4ED8', fontWeight: 600, border: 0, cursor: 'pointer', backgroundColor: active === lastIndex ? '#EFF6FF' : '#F9FAFB' }}
          >
            {rows.length === 0 ? 'Search' : 'See all results'} for &ldquo;{q}&rdquo;
          </button>
        </div>
      )}
    </div>
  )
}

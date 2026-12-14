// A listing built from the vendor's own answers on the free form (Heather, 2026-12-10).
// It counts as "vendor-supplied" until we audit it. From the first audit stamp
// (last_verified_at) it is an ordinary audited listing and none of this applies.
//
// What follows from the flag, everywhere:
//  - no link out to the vendor's site or pricing page (the addresses stay in the
//    data feeds as data, and show on the page as plain text)
//  - the page, /api/agents, the MCP server, the markdown feed, llms-full.txt and
//    JSON-LD all say the details came from the vendor and were not audited
//  - the vendor's MCP and integration answers are CLAIMS. They are stored in
//    vendor_sources.claims and NOT in agents.mcp_status / agents.integrations,
//    so no shared list (/mcp-servers, the integration hub pages, badges, counts,
//    filters, /find) can pick up a claim nobody has checked. Confirming a claim
//    means copying it to the real column.
// Keep every test of the flag in this file so the rule cannot drift between surfaces.

type Row = { vendor_supplied?: boolean | null; last_verified_at?: string | null; vendor_sources?: unknown }

export const VENDOR_SUPPLIED_LABEL = 'Details supplied by the vendor, not audited'

export function isVendorSupplied(a: Row | null | undefined): boolean {
  return !!a && a.vendor_supplied === true && !a.last_verified_at
}

/** A vendor-supplied listing that WE filled in from the vendor's own site (old-queue
 *  rows, Heather 2026-12-14). Same rules as any vendor-supplied listing; only the
 *  wording changes, because the vendor did not fill in a form. */
export function builtByIndex(a: Row | null | undefined): boolean {
  const f = obj(a?.vendor_sources)?.form
  return isVendorSupplied(a) && typeof f === 'string' && f.startsWith('research')
}

/** Whether a listing may carry a link to the vendor's own site. */
export function hasVendorLink(a: Row | null | undefined): boolean {
  return !isVendorSupplied(a)
}

/** The one-line audit state shown beside a listing's name on comparison pages and the compare builder. */
export function auditStateLabel(a: Row | null | undefined): string {
  if (a && a.last_verified_at) return 'Editorially audited'
  return isVendorSupplied(a) ? VENDOR_SUPPLIED_LABEL : 'Not yet audited'
}

/** A vendor's unchecked MCP answer in words. Never shown as a badge. */
export function mcpClaimText(status: string | null | undefined): string {
  const l = status === 'server' ? 'Server' : status === 'both' ? 'Server + client' : status === 'client' ? 'Client' : status === 'none' ? 'No' : null
  return l ? l + ' (per the vendor)' : 'Not stated'
}

const MCP_VALUES = ['server', 'client', 'both', 'none']
const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null

export interface VendorClaims { mcp_status: string | null; integrations: string[] }

/** The vendor's unchecked MCP and integration answers. Empty when there are none. */
export function vendorClaims(a: Row | null | undefined): VendorClaims {
  const c = obj(obj(a?.vendor_sources)?.claims)
  const mcp = c && typeof c.mcp_status === 'string' && MCP_VALUES.includes(c.mcp_status) ? c.mcp_status : null
  const integrations = c && Array.isArray(c.integrations)
    ? c.integrations.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : []
  return { mcp_status: mcp, integrations }
}

// ---- 'Complete your listing' (2026-12-10) -----------------------------------
// An OLDER free listing (our write-up, link kept) can have single facts filled in
// by its vendor through lib/completeForm. Those rows are NOT vendor_supplied:
// only the named fields are the vendor's, and each surface marks just those.
// Like everything here, it stops applying at the first audit stamp.

/** The fields a vendor filled in on an older free listing. Empty once audited. */
export function vendorFields(a: Row | null | undefined): string[] {
  if (!a || a.last_verified_at) return []
  const f = obj(a.vendor_sources)?.fields
  return Array.isArray(f) ? f.filter((x): x is string => typeof x === 'string') : []
}

/** True when this one field is the vendor's own, unaudited answer. */
export function perVendor(a: Row | null | undefined, field: string): boolean {
  return isVendorSupplied(a) || vendorFields(a).includes(field)
}

/** True when the listing carries any unaudited vendor answer (whole listing or single fields). */
export function hasVendorDetails(a: Row | null | undefined): boolean {
  return isVendorSupplied(a) || vendorFields(a).length > 0
}

export const VENDOR_FIELD_LABELS: Record<string, string> = {
  integrations: 'integrations',
  security_certifications: 'security certifications',
  data_training: 'data training',
  human_in_loop: 'human approval',
  starting_price: 'starting price',
  billing_period: 'billing period',
  contract_type: 'contract terms',
  vendor_about: 'the "From the vendor" paragraph',
}

/** "integrations, data training" - the vendor's fields in words. Empty string when there are none. */
export function vendorFieldsText(a: Row | null | undefined): string {
  return vendorFields(a).map((f) => VENDOR_FIELD_LABELS[f]).filter(Boolean).join(', ')
}

export const VENDOR_SOURCE_LABELS: [string, string][] = [
  ['pricing', 'Pricing'],
  ['integrations', 'Integrations'],
  ['mcp', 'MCP'],
  ['security', 'Security'],
  ['data_training', 'Data training'],
  ['contract', 'Contract terms'],
]

export interface VendorSourceList { supplied: string | null; links: { label: string; url: string }[] }

/** The pages the vendor named for its answers, in a fixed order. Addresses only: never rendered as links. */
export function vendorSourceList(a: Row | null | undefined): VendorSourceList {
  const s = obj(a?.vendor_sources)
  const raw = obj(s?.links)
  const supplied = s && typeof s.supplied === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.supplied) ? s.supplied : null
  const links: { label: string; url: string }[] = []
  for (const [key, label] of VENDOR_SOURCE_LABELS) {
    const u = raw ? raw[key] : null
    if (typeof u === 'string' && /^https:\/\/[^\s]+$/.test(u)) links.push({ label, url: u })
  }
  return { supplied, links }
}

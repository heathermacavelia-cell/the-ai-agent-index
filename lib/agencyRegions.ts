// WHERE AN AGENCY WORKS - ONE RULE FILE (2026-12-13, from the site audit of that day).
// Read by the "Where you are" filter on the agency directory (components/AgencyListClient.tsx)
// and by Get matched (lib/agencyMatch.ts). No server-only imports.
//
// Two things were wrong before this file:
//   1. The filter listed every raw value found in "regions served", so seven listings that
//      name a country or province instead of a region ("Canada", "Ontario", "United States",
//      "Middle East", "Remote") created extra choices. A buyer who picked "Canada" was shown
//      only the agencies tagged "Canada" plus the worldwide ones, and none of the agencies
//      tagged "North America". The filter now offers the five regions of the agency form
//      and folds those values under their region.
//   2. An agency that gave NO regions at all appeared under no region and could never
//      receive a Get matched request. It is now taken to work where it is based: in the
//      filter under its headquarters' region, and in Get matched for buyers in its own
//      country only (the narrowest honest reading of a blank answer).
// Unchanged: "Global", "Global / Remote" and "Remote" alone still name no region
// (Heather 2026-12-12); such an agency shows under every region in the filter, as before.
import { hqCountry } from '@/lib/agencyPages'
import { LEAD_COUNTRIES, countryByCode, servesCountry, type LeadRegion } from '@/lib/agencyLeadForm'

/** The five regions on the agency form, in the order the filter shows them. */
export const AGENCY_REGIONS: LeadRegion[] = ['North America', 'Europe', 'Asia Pacific', 'Middle East & Africa', 'Latin America']

// A stored "regions served" value -> the region it belongs under. Lower case.
const REGION_OF: Record<string, LeadRegion> = {
  'north america': 'North America', 'canada': 'North America', 'ontario': 'North America', 'united states': 'North America', 'usa': 'North America',
  'europe': 'Europe',
  'asia pacific': 'Asia Pacific',
  'middle east & africa': 'Middle East & Africa', 'middle east': 'Middle East & Africa',
  'latin america': 'Latin America',
}

export function worksAnywhere(regions: string[] | null | undefined): boolean {
  return (regions ?? []).some(r => /global|remote|worldwide/i.test(r))
}

const CODE_BY_NAME = new Map(LEAD_COUNTRIES.map(c => [c.name.toLowerCase(), c.code]))

/**
 * The country an agency is based in, as an ISO code. lib/agencyPages hqCountry knows the
 * five countries that have a directory page (and US states / Canadian provinces); for the
 * rest, the last part of the headquarters text is looked up among the country names.
 */
export function hqCountryCode(headquarters: string | null | undefined): string | null {
  const known = hqCountry(headquarters)
  if (known) return known
  if (!headquarters) return null
  const parts = headquarters.split(';')[0].replace(/\([^)]*\)/g, ' ').split(',').map(p => p.trim()).filter(Boolean)
  if (parts.length === 0) return null
  const last = parts[parts.length - 1].replace(/\s+\d[\d-]*$/, '').trim().toLowerCase()
  return CODE_BY_NAME.get(last) ?? null
}

/**
 * The regions an agency is listed under in the "Where you are" filter: the regions it
 * named, or, when it named none at all, the region of its headquarters.
 */
export function listedRegions(regions: string[] | null | undefined, headquarters: string | null | undefined): LeadRegion[] {
  const found = new Set<LeadRegion>()
  const list = regions ?? []
  for (const raw of list) {
    const r = REGION_OF[raw.trim().toLowerCase()]
    if (r) found.add(r)
  }
  if (list.length === 0) {
    const code = hqCountryCode(headquarters)
    const home = code ? countryByCode(code)?.region : undefined
    if (home) found.add(home)
  }
  return AGENCY_REGIONS.filter(r => found.has(r))
}

/** Does the filter show this agency for a region? Named there, or working worldwide. */
export function inRegion(regions: string[] | null | undefined, headquarters: string | null | undefined, region: LeadRegion): boolean {
  return listedRegions(regions, headquarters).includes(region) || worksAnywhere(regions)
}

/**
 * Get matched: does the agency serve a buyer in this country? An agency that named regions
 * is judged on them alone (lib/agencyLeadForm servesCountry, unchanged). An agency that named
 * none serves buyers in the country it is based in, and nowhere else.
 */
export function servesBuyerCountry(regions: string[] | null | undefined, headquarters: string | null | undefined, code: string): boolean {
  if ((regions ?? []).length > 0) return servesCountry(regions, code)
  const home = hqCountryCode(headquarters)
  return !!home && !!code && home === code.toUpperCase()
}

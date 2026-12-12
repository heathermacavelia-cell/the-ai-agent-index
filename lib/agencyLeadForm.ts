// QUOTE REQUESTS TO AGENCIES (ruled 2026-12-11, Heather; claude/agency-monetization-plan.md).
// Shared by the form (components/AgencyQuoteForm.tsx) and the route
// (app/api/agency-quote/route.ts) so the browser and the server check the same
// things. No server-only imports in this file.
//
//   Verified (paid) agency  -> the request goes to the agency at once.
//   Any other live agency (ruled 2026-12-12, Heather):
//     - its FIRST request is free: delivered at once, "verify for the next";
//     - after that, the request is HELD for LEAD_HOLD_DAYS only when a Verified
//       agency serves the buyer (their country's region + their budget); the
//       buyer may also send it now to those Verified agencies;
//     - when no Verified agency serves the buyer, the agency gets it at once.
//   A request whose buyer looks like the agency itself is FLAGGED to hello@ and
//   sent to no agency (the route decides; see selfTestReason).

export const LEAD_BUDGETS = ['Under $5,000', '$5,000-$10,000', '$10,000-$25,000', '$25,000-$50,000', '$50,000+', 'Not sure yet'] as const
export const LEAD_TIMELINES = ['As soon as possible', 'Within a month', '1-3 months', 'Just exploring'] as const
export const LEAD_HOLD_DAYS = 14
export const LEAD_NEED_MIN = 30
export const LEAD_NEED_MAX = 3000
// A person needs a few seconds to fill the form in; a script does not.
export const LEAD_MIN_FILL_MS = 4000

export interface LeadInput {
  agency: string
  name: string
  email: string
  company: string
  need: string
  budget: string
  timeline: string
  country: string // ISO code from LEAD_COUNTRIES
  phone: string // optional
  share: boolean
  website: string // honeypot: hidden from people, filled in by bots
  started: number // when the form was opened (ms)
  page: string
}

export function cleanLead(raw: any): LeadInput {
  const s = (v: unknown, max: number) => (typeof v === 'string' ? v : '').slice(0, max)
  return {
    agency: s(raw?.agency, 100),
    name: s(raw?.name, 200).trim(),
    email: s(raw?.email, 300).trim().toLowerCase(),
    company: s(raw?.company, 300).trim(),
    need: s(raw?.need, LEAD_NEED_MAX + 500).trim(),
    budget: s(raw?.budget, 60),
    timeline: s(raw?.timeline, 60),
    country: s(raw?.country, 2).toUpperCase(),
    phone: s(raw?.phone, 60).trim(),
    share: raw?.share === true,
    website: s(raw?.website, 300),
    started: typeof raw?.started === 'number' ? raw.started : 0,
    page: s(raw?.page, 300),
  }
}

/** A message for the person, or null when the form is fine. */
export function validateLead(f: LeadInput): string | null {
  if (!f.name || f.name.length > 120) return 'Please enter your name.'
  if (f.email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return 'Please enter a valid email address.'
  if (f.company.length > 160) return 'Please shorten the company name.'
  if (f.need.length < LEAD_NEED_MIN) return 'Please describe what you need in at least ' + LEAD_NEED_MIN + ' characters.'
  if (f.need.length > LEAD_NEED_MAX) return 'Please keep the description under ' + LEAD_NEED_MAX + ' characters.'
  if ((f.need.match(/https?:\/\//gi) ?? []).length > 3) return 'Please include no more than three links.'
  if (!(LEAD_BUDGETS as readonly string[]).includes(f.budget)) return 'Please choose a budget.'
  if (f.timeline && !(LEAD_TIMELINES as readonly string[]).includes(f.timeline)) return 'Please choose a timeline.'
  if (!countryByCode(f.country)) return 'Please choose your country.'
  if (f.phone && !validPhone(f.phone)) return 'Please enter a valid phone number, or leave it blank.'
  return null
}

/** Signs of a script. The route answers these as if they worked and stores nothing. */
export function looksAutomated(f: LeadInput, now = Date.now()): boolean {
  return f.website.trim() !== '' || !f.started || now - f.started < LEAD_MIN_FILL_MS || now - f.started > 86400000
}

// ---------------------------------------------------------------------------
// COUNTRY, REGION, PHONE, BUDGET (ruled 2026-12-12, Heather)

export type LeadRegion = 'North America' | 'Latin America' | 'Europe' | 'Middle East & Africa' | 'Asia Pacific'
const REGION_CODES: Record<string, LeadRegion> = { NA: 'North America', LA: 'Latin America', EU: 'Europe', MEA: 'Middle East & Africa', APAC: 'Asia Pacific' }

// code|name|region; North America = US and Canada only, Mexico and the
// Caribbean are Latin America (the regions agencies pick on the submit form).
const COUNTRY_DATA = "AF|Afghanistan|APAC;AL|Albania|EU;DZ|Algeria|MEA;AS|American Samoa|APAC;AD|Andorra|EU;AO|Angola|MEA;AI|Anguilla|LA;AG|Antigua and Barbuda|LA;AR|Argentina|LA;AM|Armenia|APAC;AW|Aruba|LA;AU|Australia|APAC;AT|Austria|EU;AZ|Azerbaijan|APAC;BS|Bahamas|LA;BH|Bahrain|MEA;BD|Bangladesh|APAC;BB|Barbados|LA;BY|Belarus|EU;BE|Belgium|EU;BZ|Belize|LA;BJ|Benin|MEA;BM|Bermuda|NA;BT|Bhutan|APAC;BO|Bolivia|LA;BQ|Bonaire, Sint Eustatius and Saba|LA;BA|Bosnia and Herzegovina|EU;BW|Botswana|MEA;BR|Brazil|LA;IO|British Indian Ocean Territory|APAC;VG|British Virgin Islands|LA;BN|Brunei|APAC;BG|Bulgaria|EU;BF|Burkina Faso|MEA;BI|Burundi|MEA;KH|Cambodia|APAC;CM|Cameroon|MEA;CA|Canada|NA;CV|Cape Verde|MEA;KY|Cayman Islands|LA;CF|Central African Republic|MEA;TD|Chad|MEA;CL|Chile|LA;CN|China|APAC;CX|Christmas Island|APAC;CC|Cocos (Keeling) Islands|APAC;CO|Colombia|LA;KM|Comoros|MEA;CD|Congo (DRC)|MEA;CG|Congo (Republic)|MEA;CK|Cook Islands|APAC;CR|Costa Rica|LA;CI|Cote d'Ivoire|MEA;HR|Croatia|EU;CU|Cuba|LA;CW|Curacao|LA;CY|Cyprus|MEA;CZ|Czechia|EU;DK|Denmark|EU;DJ|Djibouti|MEA;DM|Dominica|LA;DO|Dominican Republic|LA;EC|Ecuador|LA;EG|Egypt|MEA;SV|El Salvador|LA;GQ|Equatorial Guinea|MEA;ER|Eritrea|MEA;EE|Estonia|EU;SZ|Eswatini|MEA;ET|Ethiopia|MEA;FK|Falkland Islands (Malvinas)|LA;FO|Faroe Islands|EU;FJ|Fiji|APAC;FI|Finland|EU;FR|France|EU;GF|French Guiana|LA;PF|French Polynesia|APAC;GA|Gabon|MEA;GM|Gambia|MEA;GE|Georgia|APAC;DE|Germany|EU;GH|Ghana|MEA;GI|Gibraltar|EU;GR|Greece|EU;GL|Greenland|NA;GD|Grenada|LA;GP|Guadeloupe|LA;GU|Guam|APAC;GT|Guatemala|LA;GG|Guernsey|EU;GN|Guinea|MEA;GW|Guinea-Bissau|MEA;GY|Guyana|LA;HT|Haiti|LA;HN|Honduras|LA;HK|Hong Kong|APAC;HU|Hungary|EU;IS|Iceland|EU;IN|India|APAC;ID|Indonesia|APAC;IR|Iran|MEA;IQ|Iraq|MEA;IE|Ireland|EU;IM|Isle of Man|EU;IL|Israel|MEA;IT|Italy|EU;JM|Jamaica|LA;JP|Japan|APAC;JE|Jersey|EU;JO|Jordan|MEA;KZ|Kazakhstan|APAC;KE|Kenya|MEA;KI|Kiribati|APAC;KW|Kuwait|MEA;KG|Kyrgyzstan|APAC;LA|Laos|APAC;LV|Latvia|EU;LB|Lebanon|MEA;LS|Lesotho|MEA;LR|Liberia|MEA;LY|Libya|MEA;LI|Liechtenstein|EU;LT|Lithuania|EU;LU|Luxembourg|EU;MO|Macao|APAC;MG|Madagascar|MEA;MW|Malawi|MEA;MY|Malaysia|APAC;MV|Maldives|APAC;ML|Mali|MEA;MT|Malta|EU;MH|Marshall Islands|APAC;MQ|Martinique|LA;MR|Mauritania|MEA;MU|Mauritius|MEA;YT|Mayotte|MEA;MX|Mexico|LA;FM|Micronesia|APAC;MD|Moldova|EU;MC|Monaco|EU;MN|Mongolia|APAC;ME|Montenegro|EU;MS|Montserrat|LA;MA|Morocco|MEA;MZ|Mozambique|MEA;MM|Myanmar|APAC;NA|Namibia|MEA;NR|Nauru|APAC;NP|Nepal|APAC;NL|Netherlands|EU;NC|New Caledonia|APAC;NZ|New Zealand|APAC;NI|Nicaragua|LA;NE|Niger|MEA;NG|Nigeria|MEA;NU|Niue|APAC;NF|Norfolk Island|APAC;KP|North Korea|APAC;MK|North Macedonia|EU;MP|Northern Mariana Islands|APAC;NO|Norway|EU;OM|Oman|MEA;PK|Pakistan|APAC;PW|Palau|APAC;PS|Palestine|MEA;PA|Panama|LA;PG|Papua New Guinea|APAC;PY|Paraguay|LA;PE|Peru|LA;PH|Philippines|APAC;PN|Pitcairn|APAC;PL|Poland|EU;PT|Portugal|EU;PR|Puerto Rico|LA;QA|Qatar|MEA;RO|Romania|EU;RU|Russia|EU;RW|Rwanda|MEA;RE|Reunion|MEA;BL|Saint Barthelemy|LA;SH|Saint Helena, Ascension and Tristan da Cunha|MEA;MF|Saint Martin (French part)|LA;PM|Saint Pierre and Miquelon|NA;WS|Samoa|APAC;SM|San Marino|EU;ST|Sao Tome and Principe|MEA;SA|Saudi Arabia|MEA;SN|Senegal|MEA;RS|Serbia|EU;SC|Seychelles|MEA;SL|Sierra Leone|MEA;SG|Singapore|APAC;SX|Sint Maarten (Dutch part)|LA;SK|Slovakia|EU;SI|Slovenia|EU;SB|Solomon Islands|APAC;SO|Somalia|MEA;ZA|South Africa|MEA;KR|South Korea|APAC;SS|South Sudan|MEA;ES|Spain|EU;LK|Sri Lanka|APAC;KN|St Kitts and Nevis|LA;LC|St Lucia|LA;VC|St Vincent and the Grenadines|LA;SD|Sudan|MEA;SR|Suriname|LA;SJ|Svalbard and Jan Mayen|EU;SE|Sweden|EU;CH|Switzerland|EU;SY|Syria|MEA;TW|Taiwan|APAC;TJ|Tajikistan|APAC;TZ|Tanzania|MEA;TH|Thailand|APAC;TL|Timor-Leste|APAC;TG|Togo|MEA;TK|Tokelau|APAC;TO|Tonga|APAC;TT|Trinidad and Tobago|LA;TN|Tunisia|MEA;TR|Turkey|MEA;TM|Turkmenistan|APAC;TC|Turks and Caicos Islands|LA;TV|Tuvalu|APAC;UM|US Minor Outlying Islands|NA;VI|US Virgin Islands|LA;UG|Uganda|MEA;UA|Ukraine|EU;AE|United Arab Emirates|MEA;GB|United Kingdom|EU;US|United States|NA;UY|Uruguay|LA;UZ|Uzbekistan|APAC;VU|Vanuatu|APAC;VA|Vatican City|EU;VE|Venezuela|LA;VN|Vietnam|APAC;WF|Wallis and Futuna|APAC;EH|Western Sahara|MEA;YE|Yemen|MEA;ZM|Zambia|MEA;ZW|Zimbabwe|MEA;AX|Aland Islands|EU"

export interface LeadCountry { code: string; name: string; region: LeadRegion }
export const LEAD_COUNTRIES: LeadCountry[] = COUNTRY_DATA.split(';').map(x => {
  const [code, name, r] = x.split('|')
  return { code, name, region: REGION_CODES[r] }
})
const BY_CODE = new Map(LEAD_COUNTRIES.map(c => [c.code, c]))
export function countryByCode(code: string): LeadCountry | undefined {
  return BY_CODE.get((code ?? '').toUpperCase())
}

/** 7 to 15 digits, with + ( ) - . and spaces allowed around them. */
export function validPhone(p: string): boolean {
  if (!/^[+0-9 ().-]{7,30}$/.test(p)) return false
  const digits = p.replace(/\D/g, '').length
  return digits >= 7 && digits <= 15
}

/**
 * Does an agency's "regions served" list cover a buyer's country?
 * NAMED REGIONS ONLY (Heather 2026-12-12): "Global", "Global / Remote" and
 * "Remote" match nobody on their own. A few rows name a country or province
 * instead of a region; those match that country only.
 */
export function servesCountry(regions: string[] | null | undefined, code: string): boolean {
  const c = countryByCode(code)
  if (!c) return false
  for (const raw of regions ?? []) {
    const r = raw.trim().toLowerCase()
    if (r === c.region.toLowerCase()) return true
    if (r === 'middle east' && c.region === 'Middle East & Africa') return true
    if ((r === 'canada' || r === 'ontario') && c.code === 'CA') return true
    if ((r === 'united states' || r === 'usa') && c.code === 'US') return true
  }
  return false
}

// The lowest dollar figure an agency's minimum budget names; 0 for none.
function agencyMinimum(min: string | null | undefined): number {
  const m = (min ?? '').trim()
  if (!m || /^under\b/i.test(m) || /no minimum/i.test(m)) return 0
  const n = m.replace(/,/g, '').match(/\d+/)
  return n ? Number(n[0]) : 0
}
// The most a buyer's budget band allows.
function buyerMaximum(budget: string): number {
  switch (budget) {
    case 'Under $5,000': return 5000
    case '$5,000-$10,000': return 10000
    case '$10,000-$25,000': return 25000
    case '$25,000-$50,000': return 50000
    default: return Infinity // '$50,000+', 'Not sure yet'
  }
}
/** Budget match (Heather 2026-12-12): only when the agency set a minimum; blank means no limit. */
export function budgetFits(agencyMin: string | null | undefined, buyerBudget: string): boolean {
  return agencyMinimum(agencyMin) < buyerMaximum(buyerBudget)
}

// The columns of a Verified agency that matching reads (page + route).
export const LEAD_MATCH_COLUMNS = 'id, name, slug, listing_tier, verified_until, primary_service, service_tags, regions_served, minimum_project_budget'

/** A Verified agency as the form and the route need it for matching. */
export interface LeadMatchCandidate {
  id: string
  name: string
  slug: string
  regions_served: string[] | null
  minimum_project_budget: string | null
}

/** The Verified agencies that serve this buyer: country first, then budget. The caller picks the closest few. */
export function servesBuyer<T extends LeadMatchCandidate>(candidates: T[], country: string, budget: string): T[] {
  return candidates.filter(c => servesCountry(c.regions_served, country) && budgetFits(c.minimum_project_budget, budget))
}

// Free mailboxes: two strangers can share one, so only a whole address counts there.
const FREE_MAIL = new Set(['gmail.com', 'googlemail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'live.com', 'icloud.com', 'me.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'gmx.de', 'mail.com', 'yandex.com', 'zoho.com', 'msn.com'])
export function hostOf(url: string | null | undefined): string {
  try { return new URL(url ?? '').hostname.toLowerCase().replace(/^www\./, '') } catch { return '' }
}

/**
 * Why a request looks like the agency writing to itself, or null.
 * Checked: the buyer's email against the agency's address and website, and the
 * company name. NOT checked: phone numbers - we hold none for agencies. (Gerard /
 * Uniamos on 2026-12-11 was only provable by the WhatsApp number on both sites.)
 */
export function selfTestReason(buyerEmail: string, buyerCompany: string, agency: { name: string; website_url: string | null; contact: string | null }): string | null {
  const email = buyerEmail.trim().toLowerCase()
  const domain = email.split('@')[1] ?? ''
  const contact = (agency.contact ?? '').trim().toLowerCase()
  if (contact && email === contact) return 'buyer email is the agency\'s own address'
  if (domain && !FREE_MAIL.has(domain)) {
    const site = hostOf(agency.website_url)
    if (site && (domain === site || domain.endsWith('.' + site) || site.endsWith('.' + domain))) return 'buyer email is on the agency\'s website domain (' + domain + ')'
    const cDomain = contact.split('@')[1] ?? ''
    if (cDomain && domain === cDomain) return 'buyer email is on the agency\'s email domain (' + domain + ')'
  }
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (buyerCompany && norm(buyerCompany) && norm(buyerCompany) === norm(agency.name)) return 'buyer company is the agency\'s name'
  return null
}

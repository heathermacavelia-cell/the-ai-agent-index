// 'COMPLETE YOUR LISTING' (Heather 2026-12-10). The older free listings were
// written up by us and are missing facts only the vendor can supply. Each one
// gets a personal link to a short form that asks ONLY for what its row lacks.
// The answers arrive as a request; Approve in /admin/completions applies them.
//
// What this never does: it never changes our write-up, description, category or
// link, never overwrites a value the row already holds, and never sets
// vendor_supplied (that flag removes the link - see lib/vendorSupplied).
// Every applied answer is named in vendor_sources.fields so each surface can
// show it as "per the vendor" until we audit the listing.
//
// This file has no server-only imports: the form and the routes both read it.
import {
  BILLING_PERIOD_OPTIONS, CERT_OPTIONS, CONTRACT_OPTIONS, CURRENCY_OPTIONS,
  DATA_TRAINING_OPTIONS, HUMAN_IN_LOOP_OPTIONS, LIMITS, siteOf,
} from '@/lib/vendorForm'

export const COMPLETE_FORM_VERSION = 'complete-v1'

export interface CompleteRow {
  website_url: string | null
  pricing_model: string | null
  starting_price: number | null
  billing_period: string | null
  integrations: string[] | null
  security_certifications: string[] | null
  data_training: string | null
  human_in_loop: string | null
  contract_type: string | null
  vendor_about: string | null
  vendor_sources: unknown
}
export const COMPLETE_ROW_COLUMNS = 'website_url, pricing_model, starting_price, billing_period, integrations, security_certifications, data_training, human_in_loop, contract_type, vendor_about, vendor_sources'

export interface Missing {
  integrations: boolean; security: boolean; data_training: boolean; human_in_loop: boolean
  price: boolean; billing: boolean; contract: boolean; about: boolean
}

const obj = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [])
const empty = (v: unknown) => !Array.isArray(v) || v.length === 0
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

/** What the row still lacks. Only these are asked, and only these are ever applied. */
export function missingFields(row: CompleteRow): Missing {
  const vs = obj(row.vendor_sources)
  const claimed = strings(obj(vs?.claims)?.integrations).length > 0 || vs?.integrations_none === true
  // A free or quote-only product has no starting price or billing period to give.
  const priced = !!row.pricing_model && row.pricing_model !== 'free' && row.pricing_model !== 'custom'
  return {
    integrations: empty(row.integrations) && !claimed,
    security: empty(row.security_certifications),
    data_training: !row.data_training,
    human_in_loop: !row.human_in_loop,
    price: priced && row.starting_price == null,
    billing: priced && row.pricing_model !== 'one-time' && !row.billing_period,
    contract: !row.contract_type,
    about: !row.vendor_about,
  }
}
export function anyMissing(m: Missing): boolean {
  return Object.values(m).some(Boolean)
}

export interface CompleteAnswers {
  form: string
  integrations?: string[]
  integrations_none?: boolean
  security_certifications?: string[]
  data_training?: string
  human_in_loop?: string
  starting_price?: number
  price_currency?: string
  billing_period?: string
  contract_type?: string
  vendor_about?: string
  links: Record<string, string>
}
export type CompleteResult = { ok: true; clean: CompleteAnswers } | { ok: false; error: string }

/** Checks the vendor's answers against what the row lacks. An answer for a field the
 *  row already holds is dropped, never an error. The route treats this as the authority. */
export function validateCompletion(b: Record<string, unknown>, row: CompleteRow): CompleteResult {
  const fail = (error: string): CompleteResult => ({ ok: false, error })
  const site = siteOf(row.website_url ?? '')
  if (!site) return fail('This listing has no website on record. Reply to our email and we will fix it.')
  const m = missingFields(row)
  const clean: CompleteAnswers = { form: COMPLETE_FORM_VERSION, links: {} }
  const BAD = 'bad'
  // A source link must be https and on the vendor's own site.
  const own = (v: unknown): string | null | typeof BAD => {
    const raw = str(v)
    if (!raw) return null
    try {
      const u = new URL(raw)
      return u.protocol === 'https:' && siteOf(u.toString()) === site ? u.toString() : BAD
    } catch { return BAD }
  }
  const needLink = (what: string) => fail(what + ' a link to the page on your own site (' + site + ') that states it, starting with https://.')

  if (m.integrations) {
    const none = b.no_integrations === true
    const names = none ? [] : Array.from(new Set(str(b.integrations).split(/[,\n]/).map(s => s.trim()).filter(Boolean)))
    if (names.length > LIMITS.integrations || names.some(n => n.length > LIMITS.integrationName)) return fail('List up to ' + LIMITS.integrations + ' integrations by name, separated by commas.')
    if (names.length > 0) {
      const u = own(b.integrations_url)
      if (!u || u === BAD) return needLink('Integrations need')
      clean.integrations = names
      clean.links.integrations = u
    } else if (none) {
      clean.integrations_none = true
    }
  }
  if (m.security) {
    const certs = Array.from(new Set(strings(b.security_certifications)))
    if (certs.some(c => !CERT_OPTIONS.includes(c))) return fail('Choose certifications from the list.')
    if (certs.length > 0) {
      const u = own(b.security_url)
      if (!u || u === BAD) return needLink('Certifications need')
      clean.security_certifications = certs
      clean.links.security = u
    }
  }
  if (m.data_training) {
    const v = str(b.data_training)
    if (v) {
      if (!DATA_TRAINING_OPTIONS.some(o => o.value === v)) return fail('Choose a data training answer from the list.')
      const u = own(b.data_training_url)
      if (!u || u === BAD) return needLink('The data training answer needs')
      clean.data_training = v
      clean.links.data_training = u
    }
  }
  if (m.human_in_loop) {
    const v = str(b.human_in_loop)
    if (v) {
      if (!HUMAN_IN_LOOP_OPTIONS.some(o => o.value === v)) return fail('Choose a human approval answer from the list.')
      clean.human_in_loop = v
    }
  }
  if (m.price || m.billing) {
    const priceRaw = m.price ? str(b.starting_price) : ''
    const billing = m.billing ? str(b.billing_period) : ''
    if (priceRaw !== '') {
      const n = Number(priceRaw)
      if (!Number.isFinite(n) || n < 0) return fail('Starting price must be a number, 0 or more.')
      const cur = str(b.price_currency) || 'USD'
      if (!CURRENCY_OPTIONS.includes(cur)) return fail('Please select a currency from the list.')
      if (m.billing && !billing) return fail('Please select how the starting price is billed.')
      clean.starting_price = n
      clean.price_currency = cur
    }
    if (billing) {
      if (billing === 'one-time' || !BILLING_PERIOD_OPTIONS.some(o => o.value === billing)) return fail('Please select how the starting price is billed.')
      clean.billing_period = billing
    }
    if (clean.starting_price !== undefined || clean.billing_period !== undefined) {
      const u = own(b.pricing_url)
      if (!u || u === BAD) return needLink('The price needs')
      clean.links.pricing = u
    }
  }
  if (m.contract) {
    const v = str(b.contract_type)
    if (v) {
      if (!CONTRACT_OPTIONS.some(o => o.value === v)) return fail('Choose contract terms from the list.')
      const u = own(b.contract_url)
      if (!u || u === BAD) return needLink('Contract terms need')
      clean.contract_type = v
      clean.links.contract = u
    }
  }
  if (m.about) {
    const v = str(b.vendor_about)
    if (v.length > LIMITS.about) return fail('The about paragraph can be up to ' + LIMITS.about + ' characters.')
    if (v) clean.vendor_about = v
  }
  if (answeredFields(clean).length === 0) return fail('Please answer at least one question before sending.')
  return { ok: true, clean }
}

/** The field names an answer set covers, in page order. These are the names stored in vendor_sources.fields. */
export function answeredFields(a: CompleteAnswers): string[] {
  const out: string[] = []
  if ((a.integrations && a.integrations.length > 0) || a.integrations_none) out.push('integrations')
  if (a.security_certifications && a.security_certifications.length > 0) out.push('security_certifications')
  if (a.data_training) out.push('data_training')
  if (a.human_in_loop) out.push('human_in_loop')
  if (a.starting_price !== undefined) out.push('starting_price')
  if (a.billing_period) out.push('billing_period')
  if (a.contract_type) out.push('contract_type')
  if (a.vendor_about) out.push('vendor_about')
  return out
}

/** Turns stored answers into the database update. Re-checks the row at approve time, so a
 *  field we filled in the meantime is left alone. Returns null when nothing is left to apply. */
export function buildCompletionUpdate(row: CompleteRow, raw: unknown, today: string): { update: Record<string, unknown>; applied: string[] } | null {
  const a = (obj(raw) ?? {}) as unknown as CompleteAnswers
  const m = missingFields(row)
  const links = obj(a.links) ?? {}
  const update: Record<string, unknown> = {}
  const applied: string[] = []
  const keepLinks: Record<string, string> = {}
  const link = (k: string) => { if (typeof links[k] === 'string') keepLinks[k] = links[k] as string }
  const prev = obj(row.vendor_sources) ?? {}
  const prevClaims = obj(prev.claims) ?? {}
  let claimIntegrations = strings(prevClaims.integrations)
  let integrationsNone = prev.integrations_none === true

  const names = strings(a.integrations)
  if (m.integrations && names.length > 0) { claimIntegrations = names; integrationsNone = false; applied.push('integrations'); link('integrations') }
  else if (m.integrations && a.integrations_none === true) { integrationsNone = true; applied.push('integrations') }
  const certs = strings(a.security_certifications).filter(c => CERT_OPTIONS.includes(c))
  if (m.security && certs.length > 0) { update.security_certifications = certs; applied.push('security_certifications'); link('security') }
  if (m.data_training && typeof a.data_training === 'string' && DATA_TRAINING_OPTIONS.some(o => o.value === a.data_training)) { update.data_training = a.data_training; applied.push('data_training'); link('data_training') }
  if (m.human_in_loop && typeof a.human_in_loop === 'string' && HUMAN_IN_LOOP_OPTIONS.some(o => o.value === a.human_in_loop)) { update.human_in_loop = a.human_in_loop; applied.push('human_in_loop') }
  let priced = false
  if (m.price && typeof a.starting_price === 'number' && Number.isFinite(a.starting_price) && a.starting_price >= 0) {
    update.starting_price = a.starting_price
    if (typeof a.price_currency === 'string' && CURRENCY_OPTIONS.includes(a.price_currency)) update.price_currency = a.price_currency
    applied.push('starting_price'); priced = true
  }
  if (m.billing && typeof a.billing_period === 'string' && a.billing_period !== 'one-time' && BILLING_PERIOD_OPTIONS.some(o => o.value === a.billing_period)) { update.billing_period = a.billing_period; applied.push('billing_period'); priced = true }
  if (priced) link('pricing')
  if (m.contract && typeof a.contract_type === 'string' && CONTRACT_OPTIONS.some(o => o.value === a.contract_type)) { update.contract_type = a.contract_type; applied.push('contract_type'); link('contract') }
  if (m.about && typeof a.vendor_about === 'string' && a.vendor_about.trim() && a.vendor_about.trim().length <= LIMITS.about) { update.vendor_about = a.vendor_about.trim(); applied.push('vendor_about') }

  if (applied.length === 0) return null
  update.vendor_sources = {
    ...prev,
    supplied: today,
    form: COMPLETE_FORM_VERSION,
    integrations_none: integrationsNone,
    fields: Array.from(new Set([...strings(prev.fields), ...applied])),
    links: { ...(obj(prev.links) ?? {}), ...keepLinks },
    claims: { mcp_status: typeof prevClaims.mcp_status === 'string' ? prevClaims.mcp_status : null, integrations: claimIntegrations },
  }
  update.updated_at = new Date().toISOString()
  return { update, applied }
}

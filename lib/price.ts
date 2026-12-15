export interface PriceInfo {
  starting_price?: number | null
  pricing_model?: string | null
  billing_period?: string | null
  price_unit?: string | null
  price_currency?: string | null
  annual_price?: number | null
}

/**
 * Format a price figure for display.
 *
 * Integers stay bare so "$49" does not become "$49.00".
 * Fractional values pad to at least two decimals so 0.4 renders "$0.40" and
 * 37.6 renders "$37.60". Values with more than two decimals keep their real
 * precision, so 0.041 renders "0.041" rather than being rounded to "0.04".
 *
 * Every price string in this file and in the local formatPrice copies elsewhere
 * must go through this. A bare `'$' + number` drops trailing zeros and publishes
 * a wrong price, including into JSON-LD.
 */
export function money(n: number): string {
  if (Number.isInteger(n)) return String(n)
  const decimals = (String(n).split('.')[1] ?? '').length
  return n.toFixed(Math.max(2, decimals))
}

/**
 * Format a price figure for a HUMAN-READABLE surface: tiles, cards and prose.
 *
 * Whole numbers of 1,000 or more get a thousands separator, so 1000 renders
 * "1,000" and 14400 renders "14,400". Everything else is exactly money().
 *
 * Added 2026-10-06 (backlog A18). money() itself is deliberately untouched,
 * because JSON-LD, llms-full.txt and the markdown API need the bare number.
 * Never use this for a machine-readable price.
 */
export function displayMoney(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) >= 1000) return n.toLocaleString('en-US')
  return money(n)
}

/**
 * The prefix that precedes a price figure, taken from the row's own
 * price_currency column.
 *
 * USD renders '$'. Every other currency renders its ISO code and a space, so
 * "EUR 12.99/mo" rather than a symbol that would have to survive email, JSON,
 * llms.txt and the markdown API. ASCII only, by ruling of 2026-08-14d.
 *
 * A row fetched by a query that forgot to select price_currency arrives here
 * as undefined and falls back to '$'. THAT FAILURE IS SILENT and renders as a
 * page that looks correct. Every price query in the app selects the column.
 * If you add a new one, add the column to it.
 */
export function currencyPrefix(info: PriceInfo): string {
  if (isPercentOfSpend(info)) return ''
  const code = info.price_currency ?? 'USD'
  return code === 'USD' ? '$' : code + ' '
}

/**
 * A fee charged as a percentage of what the customer spends elsewhere
 * (added 2026-11-06, Mindra: 5% of the ad spend it manages). Stored as
 * starting_price = the percentage, billing_period = 'usage', and a price_unit
 * that starts with 'percent' (e.g. 'percent of managed monthly ad spend').
 * It is not a currency amount: no currency prefix, no '/mo', no JSON-LD Offer.
 */
export function isPercentOfSpend(info: PriceInfo): boolean {
  return /^percent\b/i.test(info.price_unit ?? '')
}

/** "5% of managed monthly ad spend" for a percent-of-spend row. */
function percentLabel(info: PriceInfo): string {
  return displayMoney(info.starting_price as number) + '% ' + (info.price_unit ?? '').replace(/^percent\s*/i, '')
}

/**
 * A shut-down product. pricing_model = 'discontinued' with starting_price NULL
 * (added 2026-11-05, Fetcher). Every price surface says so rather than showing
 * a last-known price or "custom pricing", neither of which is true.
 */
export function isDiscontinued(info: PriceInfo): boolean {
  return info.pricing_model === 'discontinued'
}

/**
 * A ONE-TIME purchase (added 2026-11-22, Sales Agent OS: a $499 download paid
 * once). Stored as billing_period = 'one-time' and pricing_model = 'one-time';
 * either one is enough, so a row edited through a form that only sets
 * pricing_model still renders correctly. It is never a monthly price: no
 * '/mo', no unit, no recurring JSON-LD billing.
 */
export function isOneTime(info: PriceInfo): boolean {
  return info.billing_period === 'one-time' || info.pricing_model === 'one-time'
}

/**
 * The vendor's own YEARLY price, for a product that is billed once a year and
 * cannot be paid monthly (added 2026-12-14, AgentRidge: EUR 2,000 a year).
 *
 * Heather's rule (2026-12-14): show a yearly price ONLY for agents that bill
 * annually only. An annual rate that is billed monthly stays as it is.
 *
 * starting_price stays the MONTHLY EQUIVALENT (annual_price / 12), so every
 * card, comparison, sort and stack total keeps comparing like with like.
 * annual_price is only for showing the figure the vendor actually charges, on
 * surfaces that describe ONE listing (its own page, its markdown, llms-full).
 * Lists and side-by-side tables keep the monthly headline on purpose; the
 * template resolver ({{slug.starting_price}}) is deliberately NOT given this
 * column, because guide prose such as "{{x.starting_price}} a month" would
 * read wrong with a yearly figure in it.
 *
 * Returns null - and every surface falls back to the monthly figure exactly as
 * before - unless the row is consistent: billing_period 'annual', a positive
 * starting_price, not usage / percent / one-time / discontinued, and
 * annual_price within 1 unit (or 0.1%) of 12 x starting_price. The database
 * enforces the same, plus contract_type 'annual-only' (agents_annual_price_check).
 */
export function annualOnlyPrice(info: PriceInfo): number | null {
  const a = info.annual_price == null ? NaN : Number(info.annual_price)
  const m = info.starting_price == null ? NaN : Number(info.starting_price)
  if (!Number.isFinite(a) || a <= 0 || !Number.isFinite(m) || m <= 0) return null
  if (info.billing_period !== 'annual') return null
  if (isDiscontinued(info) || isOneTime(info) || isPercentOfSpend(info)) return null
  if (Math.abs(a - m * 12) > Math.max(1, a * 0.001)) return null
  return a
}

/**
 * The per-entity unit of a SUBSCRIPTION price, as a "/unit" slot that goes
 * before "/mo": "seat" -> "/seat", "per user/month" -> "/user". Returns ''
 * when there is nothing to show.
 *
 * Added 2026-11-22. Before this, every subscription price dropped price_unit,
 * so a per-seat price ("$19 per seat a month, billed annually") rendered as
 * "$19/mo billed annually" and read as a flat monthly price for the whole team.
 *
 * Shown only for a single-word entity (seat, user, agent, workspace, ...).
 * NOT shown for:
 *   - 'account' / 'business': the whole customer, adds nothing.
 *   - multi-word units ("per 50 tickets", "per WhatsApp number",
 *     "per year, including ..."): these are not a per-entity price and need
 *     their own wording; they render exactly as before.
 *   - usage and percent-of-spend rows, which already print their unit.
 */
export function subscriptionUnit(info: PriceInfo): string {
  const word = subscriptionUnitWord(info)
  return word ? '/' + word : ''
}

/**
 * The same per-entity unit as a bare word ("user", "employee", "workspace"),
 * or '' when there is none to show. Used by the JSON-LD unitText, which says
 * "per user, per month, annual commitment" rather than "/user".
 *
 * Accepts the old and the new vocabulary (2026-11-27, D2 controlled
 * vocabulary): 'seat', 'user', 'per user/month', 'per user', 'agent' all
 * still work; 'account', 'per account', 'business', 'per business' show
 * nothing.
 */
export function subscriptionUnitWord(info: PriceInfo): string {
  if (info.billing_period === 'usage' || isPercentOfSpend(info) || isOneTime(info)) return ''
  const word = (info.price_unit ?? '').trim().replace(/^per\s+/i, '').replace(/\s*\/\s*month$/i, '').trim()
  if (!/^[a-z]+$/i.test(word)) return ''
  if (/^(account|business)$/i.test(word)) return ''
  return word.toLowerCase()
}

/**
 * A unit longer than one word on a MONTHLY or YEARLY price ("per 2,000 credits",
 * "per WhatsApp number", "per 1,000 resolutions"), returned as stored so the
 * listing's own page can show what the price buys (2026-12-14, qodo / yuma-ai).
 * Returns '' for usage, percent, one-time and discontinued rows (they already
 * print their unit), for single-word units (subscriptionUnitWord shows those),
 * and for 'account' / 'business'. Cards, lists and comparisons do not use it.
 */
export function longUnitNote(info: PriceInfo): string {
  if (info.starting_price == null || info.starting_price <= 0) return ''
  if (info.billing_period === 'usage' || isPercentOfSpend(info) || isOneTime(info) || isDiscontinued(info)) return ''
  if (subscriptionUnitWord(info)) return ''
  const u = (info.price_unit ?? '').trim()
  if (!u || /^(per\s+)?(account|business)$/i.test(u)) return ''
  return u
}

/**
 * Full inline form, for prose and template variables.
 * e.g. "$7/mo billed annually", "$19/seat/mo billed annually".
 * opts.omitUnit: the surrounding prose already names the unit
 * ("{{x.starting_price}} per seat"), so do not print it twice.
 */
export function formatPrice(info: PriceInfo, opts?: { omitUnit?: boolean }): string {
  if (isDiscontinued(info)) return 'no longer sold'
  if (info.starting_price === 0 || info.pricing_model === 'free') return 'free'
  if (info.starting_price == null) return 'custom pricing'
  if (isPercentOfSpend(info)) return percentLabel(info)
  if (isOneTime(info)) return currencyPrefix(info) + displayMoney(info.starting_price) + ' one-time'
  // Usage pricing is per-unit, not per-month. Never append "/mo".
  if (info.billing_period === 'usage') {
    return currencyPrefix(info) + displayMoney(info.starting_price) + (info.price_unit ? ' ' + info.price_unit : ' usage-based')
  }
  const unit = opts?.omitUnit ? '' : subscriptionUnit(info)
  const base = currencyPrefix(info) + displayMoney(info.starting_price) + unit + '/mo'
  // Billed yearly only: lead with the vendor's yearly figure, keep the monthly
  // equivalent beside it so the reader can still compare (2026-12-14).
  const yearly = annualOnlyPrice(info)
  if (yearly !== null) return currencyPrefix(info) + displayMoney(yearly) + unit + '/yr (' + base + ')'
  if (info.billing_period === 'annual') return base + ' billed annually'
  return base
}

/**
 * Card form for a listing's OWN page (hero, quick stats): the vendor's yearly
 * figure when the product is billed yearly only ("From EUR 2,000/yr"),
 * otherwise exactly formatCardPrice. Never use this in a list or a
 * side-by-side table: those compare monthly figures (2026-12-14).
 */
export function formatOwnCardPrice(info: PriceInfo, prefix = ''): string {
  const yearly = annualOnlyPrice(info)
  if (yearly === null) return formatCardPrice(info, prefix)
  return prefix + currencyPrefix(info) + displayMoney(yearly) + subscriptionUnit(info) + '/yr'
}

/**
 * Compact card form. e.g. "From $7/mo" | "From $21/user/mo annual" |
 * "$0.99 per resolution" | "Free". Since 2026-11-27 it carries the same
 * one-word unit as formatPrice (todo A77), so a per-user price no longer
 * reads as a flat monthly price on tiles and cards.
 */
export function formatCardPrice(info: PriceInfo, prefix = ''): string {
  if (isDiscontinued(info)) return 'Discontinued'
  if (info.starting_price === 0 || info.pricing_model === 'free') return 'Free'
  if (info.starting_price == null) return 'Custom'
  if (isPercentOfSpend(info)) return percentLabel(info)
  // No "From" prefix: a one-time price is the whole price, not a floor.
  if (isOneTime(info)) return currencyPrefix(info) + displayMoney(info.starting_price) + ' one-time'
  if (info.billing_period === 'usage') {
    return currencyPrefix(info) + displayMoney(info.starting_price) + (info.price_unit ? ' ' + info.price_unit : '')
  }
  const base = prefix + currencyPrefix(info) + displayMoney(info.starting_price) + subscriptionUnit(info) + '/mo'
  if (info.billing_period === 'annual') return base + ' annual'
  return base
}

/** Small caption under a card price. e.g. "billed annually" | "" */
export function priceCaption(info: PriceInfo): string {
  if (!info.starting_price || info.starting_price <= 0) return ''
  // Billed yearly only: the card keeps the monthly headline, the caption names
  // the yearly figure the vendor actually charges (2026-12-14).
  const yearly = annualOnlyPrice(info)
  if (yearly !== null) {
    const word = subscriptionUnitWord(info)
    return currencyPrefix(info) + displayMoney(yearly) + (word ? ' per ' + word : '') + ' billed yearly'
  }
  if (info.billing_period === 'annual') return 'billed annually'
  return ''
}

export function formatStars(stars: number): string {
  if (stars >= 1000) {
    const k = stars / 1000
    return (k >= 100 ? Math.round(k).toString() : k.toFixed(1).replace(/\.0$/, '')) + 'k'
  }
  return String(stars)
}
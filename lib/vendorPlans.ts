import { CATEGORIES, CATEGORY_COUNT_WORD, categoryShort } from '@/lib/categories'

// SINGLE SOURCE OF TRUTH FOR EVERY PRICE AND CHECKOUT LINK ON THIS SITE.
//
// If a price appears on a page, it is imported from here. Never hardcode one.
// This exists because /advertise, /submit, the vendor dashboard, /methodology,
// /terms and the vendor emails all quote the rate card, and several copies of a
// price is several chances to be wrong on the page a customer is reading.
//
// THE LADDER, ruled 2026-09-25 (replaces the 2026-08-31 ladder):
//   self      - free. A lighter check of the basics. NO STATED TIMELINE.
//   review    - $39 one-time. Full editorial audit. Live in 3 business days.
//   featured  - $129/month. Sold as UPGRADED LISTING since 2026-12-07 (Heather;
//               was "Featured Listing" - in this market "featured" reads as a
//               short burst of attention). Everything in review, re-checked
//               every 14 days, the vendor's own banner and demo video, the stats
//               dashboard and an email every two weeks, homepage Featured spot.
//               The code keeps the id 'featured-listing' and the FEATURED_ names.
//   comparison- $199/month. Everything in featured, plus comparison placement.
//   category  - $199 to $499/month by category traffic (ruled 2026-09-27),
//               one per category. Everything in featured, plus the category
//               spotlight AND the banner on every listing in it.
//
// PRICING RULES, ruled 2026-09-27 and updated 2026-10-25 (Heather): prices
// follow traffic but a sponsor is never bid against. Own the Category is priced
// per category from that category's trailing 30-day visits, refreshed monthly.
// An UNSOLD category's price may move at any monthly refresh. A category WITH a
// paying sponsor gets 3 months' notice of any change to the sponsor's price, and
// an increase is capped at 25% at a time. The old 6-month start-price lock is
// dropped (2026-10-25). If a category's traffic falls below its band, the
// sponsor's price drops to the lower band. A sponsor keeps
// the category for as long as they keep paying. Stripe keeps every existing
// subscription on its own price, so a new rate reaches new buyers only; an
// increase for an existing sponsor is a manual change in Stripe at renewal.
// Editorial Managed ($99/mo) and Premium Featured ($129/mo) were MERGED into
// Featured Listing; Category Sponsor ($299) and Agent Listing Banner ($399)
// were MERGED into Own the Category. Nobody held any of them, so nothing was
// grandfathered. The newsletter perk was DROPPED from every product.
//
// THE BADGE MEANS AUDITED, NEVER PAID, AND IT CARRIES ITS DATE.
// Paid placement is labeled BOOSTED / SPONSORED so a first-time reader can tell.

// --- LEGACY: Vendor Managed, $9.99/mo ---------------------------------------
// RETIRED FOR NEW CUSTOMERS 2026-08-30. Removed from /submit and /advertise.
// ONE EXISTING CUSTOMER IS GRANDFATHERED PERMANENTLY, SO THIS STRIPE LINK MUST
// STAY LIVE AND UNTOUCHED. Nothing on the site offers it any more.
export const VENDOR_MANAGED_PAYMENT_LINK =
  'https://buy.stripe.com/5kQ6oH9cy4w57i36L7djO00'
export const VENDOR_MANAGED_PRICE = '$9.99'
export const VENDOR_MANAGED_PERIOD = 'USD/mo'
export const VENDOR_MANAGED_TRIAL_DAYS = 14

// --- LIVE CHECKOUT LINKS ----------------------------------------------------
// Created 2026-08-31. USD. Required "Agent name or listing URL" custom field.
// No free trial.
export const EDITORIAL_REVIEW_PAYMENT_LINK =
  'https://buy.stripe.com/28E5kD2Oa9Qp7i31qNdjO01'
// RETIRED 2026-09-25: the $99 Editorial Managed link
// (https://buy.stripe.com/3cI5kDcoKfaJ0TFglHdjO02) is no longer used anywhere.
// Archive it in Stripe. Do not delete it.

// --- PLACEMENT CHECKOUT LINKS, ruled 2026-09-25 -------------------------------
// Every placement is self-serve. Paste each Stripe Payment Link here once it is
// created (USD, monthly subscription, required custom field "Agent name or
// listing URL"; Own the Category also needs a required dropdown "Category").
// WHILE A LINK IS EMPTY THE PAGE FALLS BACK TO THE INQUIRY FORM, so an empty
// string is safe to deploy.
export const FEATURED_PAYMENT_LINK = 'https://buy.stripe.com/3cI4gzcoKe6FdGr2uRdjO04'
// FEATURED LISTING, ANNUAL (Heather 2026-11-10): $1,290 USD a year, two months
// free. Same Stripe product as the monthly link, its own yearly price, renews
// automatically. Opened by Claude 2026-11-10: per year, USD 1,290, both custom
// fields. Stripe's renewal-reminder email is OFF ON PURPOSE (it cannot be limited
// to yearly plans and would email every monthly subscriber every month). For each
// annual sale, Claude schedules a task ~30 days before renewal that drafts a
// reminder for Heather to send. Card-network rules require that reminder.
export const FEATURED_ANNUAL_PAYMENT_LINK = 'https://buy.stripe.com/eVqfZhbkG6Ed8m7b1ndjO0p'
export const FEATURED_ANNUAL_PRICE = '$1,290'

// THE EXAMPLE REPORT IS RETIRED (2026-12-07). The sample page showed a report
// "after every re-check" with a per-listing Google AI figure, which the product
// no longer promises: an Upgraded Listing comes with the stats dashboard and an
// email every two weeks. /advertise/sample-report now sends readers here, and
// nothing links to it. Kept as a constant so old imports still resolve.
export const FEATURED_EXAMPLE_REPORT = '/advertise#placements'
// FOUNDING PRICE (Heather 2026-11-10): the first 10 Featured vendors keep the
// price they signed up at while continuously subscribed. Nothing to set in
// Stripe: a later increase is a NEW price for new buyers only. Everyone else
// renews at the price of the day, with 60 days' notice and any increase capped
// at 25% at a time. When 10 vendors hold Featured, set this note to ''.
export const FEATURED_FOUNDING_NOTE = 'Founding price: the first 10 Upgraded Listing vendors keep the price they sign up at for as long as they stay subscribed.'
export const COMPARISON_PAYMENT_LINK = 'https://buy.stripe.com/cNibJ1dsO7Ih59Vc5rdjO05'
export const CATEGORY_PAYMENT_LINK = 'https://buy.stripe.com/14A00j2OabYx59V1qNdjO06'

// --- OWN THE CATEGORY, PRICED BY TRAFFIC (ruled 2026-09-27) -------------------
// ONE STRIPE PAYMENT LINK PER CATEGORY (Heather, 2026-09-27), so a price change
// touches one category only and a buyer can never pick the wrong category.
// Each link: USD, monthly subscription, product "Own the Category - {label}",
// required custom field "Agent name or listing URL". Paste each link here.
// WHILE A LINK IS EMPTY, THAT CATEGORY'S BUTTON FALLS BACK TO THE INQUIRY FORM,
// so empty is safe to deploy. CATEGORY_PAYMENT_LINK above (the old $499 link
// with a Category dropdown) is used by nothing once these are filled - DEACTIVATE
// it in Stripe only AFTER the new links are live and verified. Do not delete it.
// A PRICE CHANGE: re-price the existing link in place so its address stays the
// same (how: the 2026-12-04 note inside the list). Existing sponsors stay on
// their own subscription price.
// Created by Heather 2026-09-27; each opened by Claude 09-27 and confirmed:
// product "Own the Category - {label}", correct USD price, monthly.
export const CATEGORY_LINKS: Record<string, string> = {
  'ai-coding-agents': 'https://buy.stripe.com/cNi28rdsOfaJ59VedzdjO07',
  // 2026-12-04 monthly update (first count on the twelve-category layout):
  // Workflow $299 -> $249, Research $249 -> $299, Marketing and Sales $199 -> $249.
  // THE LINK ADDRESSES DID NOT CHANGE. A payment link CAN be re-priced in place
  // (found 12-04, replacing the old "price change = new link" rule): add the new
  // price to the link's product (Edit link > product ... > Edit product > Add
  // another price, set the currency to USD - the form defaults to CAD), reload the
  // edit page, then Remove product and pick the product again with the new price,
  // and Update link. The old price cannot be edited once Stripe counts it as used.
  // Each was read back in Stripe on 12-04: product name, USD amount, monthly,
  // the "Agent name or listing URL" field, same address.
  'ai-workflow-agents': 'https://buy.stripe.com/cNi3cv9cy3s16dZ0mJdjO08',
  'ai-research-agents': 'https://buy.stripe.com/aFa7sL4WibYx8m74CZdjO09',
  'ai-customer-support-agents': 'https://buy.stripe.com/14A3cvagC6EdcCn8TfdjO0o', // $249 from 2026-10-08 (Q4 review); the old $199 link 9B6cN52Oa0fP8m7glHdjO0a is deactivated
  'ai-marketing-agents': 'https://buy.stripe.com/cNibJ13Sed2B31N1qNdjO0b',
  'ai-sales-agents': 'https://buy.stripe.com/6oU3cv0G2aUtdGr4CZdjO0c',
  'ai-hr-agents': 'https://buy.stripe.com/cNibJ1bkG3s1eKv9XjdjO0d',
  'ai-customer-success-agents': 'https://buy.stripe.com/9B66oH9cy4w59qb1qNdjO0e',
  // The categories added 2026-12, priced from their first count on 2026-12-04.
  // Links created 12-04 by duplicating an existing Own the Category link in
  // Stripe (More options > Duplicate keeps every setting and copies the product).
  'ai-assistant-agents': 'https://buy.stripe.com/6oU4gzewS9Qp9qbglHdjO0s', // $299
  'ai-meeting-agents': 'https://buy.stripe.com/aFa00j9cy3s1dGrc5rdjO0t', // $199
  'ai-voice-agents': 'https://buy.stripe.com/5kQ00j88ue6FeKvd9vdjO0u', // $199
  // AI Video is promised to Capsule at an introductory $129/month for 6 months.
  // That link is sent to Capsule directly and is NOT used on the site:
  // "Own the Category - Video (introductory)", buy.stripe.com/cNibJ1gF0aUt6dZ6L7djO0v.
  // Stripe keeps charging $129 until the subscription is changed by hand.
  // EMPTY ON PURPOSE: the category shows "Reserved" with no buy button.
  'ai-video-agents': '',
}

// The bands. A category's band is set by hand at a monthly refresh from its
// visits in CATEGORY_SPONSORS below (unsold categories only - a sponsor's price
// changes only after 3 months' notice). Floor is $199 because Own the
// Category includes the Upgraded Listing ($129).
export const CATEGORY_BANDS = [
  { price: '$499', minVisits: 3000 },
  { price: '$299', minVisits: 1000 },
  { price: '$249', minVisits: 600 },
  { price: '$199', minVisits: 0 },
]

// Shown beside every price on /advertise. Plain language, one source.
export const PRICING_TERMS = [
  'Category prices follow each category\'s traffic, which we update monthly. A category nobody has bought can change price at any monthly update.',
  'Once you are the sponsor, you get 3 months\' notice of any change to your price, and any increase is capped at 25% at a time.',
  'If a category\'s traffic falls, its price falls too.',
  'While you keep paying, your category stays yours. Nobody can outbid you for it.',
]

// THE TRAFFIC SNAPSHOT behind the category prices. Vercel Web Analytics,
// production, Nov 4 - Dec 3 2026, pulled 2026-12-04 (claude/traffic-snapshot-2026-12-04.md).
// Each listing is counted in the category it sits in TODAY, for the whole 30 days.
// EXCLUDES Singapore, China and Hong Kong, whose traffic is spread thinly
// across every page and behaves like automated traffic. "Visits" = page
// visits summed per page, NOT unique people - never call them people.
// Category total = category page + its listings + comparison pages (counted
// under the first-named agent) + alternatives pages.
// CADENCE (Heather, 2026-09-27, updated 2026-10-25): TRAFFIC NUMBERS ARE
// REFRESHED MONTHLY. A monthly refresh updates visits and TRAFFIC_PERIOD, and may
// move the price and checkout of an UNSOLD category only. A sponsored category's
// price changes only after 3 months' notice to the sponsor.
export const TRAFFIC_PERIOD = 'Nov 4 - Dec 3, 2026'
// The price-change sentence on its own, so /advertise/agencies can strip it
// (Agency Spotlight has its own terms).
export const PRICE_CHANGE_NOTE = 'A category nobody has bought can change price at a monthly update. A sponsor gets 3 months\' notice of any change to their price.'
export const TRAFFIC_SOURCE_NOTE = 'Visits in the 30 days ' + TRAFFIC_PERIOD + ', from Vercel Web Analytics. These count page visits, not unique people, and exclude traffic from Singapore, China and Hong Kong, which behaves like automated traffic. Traffic is updated monthly. ' + PRICE_CHANGE_NOTE
// Across the whole site, same period and exclusions.
export const COMPARISON_SITE_VISITS = 2827
export const ALTERNATIVES_SITE_VISITS = 2419

// --- AGENCY INDEPENDENT REVIEW, ruled 2026-09-21b ----------------------------
// $39 one-time, the SAME price as the agent Editorial Review (ruling 12).
// Buys the "Independently Reviewed" badge, a place above free listings in the
// hub sort, and a self-hosted logo on the card and listing page (ruling 13).
// Its OWN Stripe link, separate from the agent one (ruled 2026-09-21c), so an
// agency payment can be told apart from an agent payment in Stripe.
// USD, one-time, required custom field "Agency name or website".
export const AGENCY_REVIEW_PAYMENT_LINK =
  'https://buy.stripe.com/eVq6oHewS5A9cCnd9vdjO03'
export const AGENCY_REVIEW_PRICE = '$39'
export const AGENCY_REVIEW_TIMELINE = '3 business days'
// RETIRED 2026-12-09: the $39 review is no longer sold. Nothing on the site
// reads the three constants above any more; they stay until the $39 Stripe
// link is deactivated, so an old email link can still be traced.

// --- VERIFIED AGENCY, ruled 2026-12-09 (Heather) -----------------------------
// $99 a year, a founding price, renewing yearly in Stripe (product
// prod_VmOV1VYvrWdc8d, link plink_1UkpjxGwsm1FxLxCTBdYN9vZ, USD, required field
// "Agency name or website"). Replaces the $39 Independent Review for new buyers.
// What it buys is exactly what lib/agencyTier.ts does for an active 'verified'
// row: the full profile page, the Verified Agency badge with its date, a
// self-hosted logo, a plain website link, a place above free listings, a place
// in "Similar verified agencies" on other agencies' pages, and a yearly re-check.
// Delivered by SQL: listing_tier 'verified', last_verified_at, verified_until.
export const VERIFIED_AGENCY_PAYMENT_LINK =
  'https://buy.stripe.com/5kQaEXewS2nX31N1qNdjO0w'
export const VERIFIED_AGENCY_PRICE = '$99'
export const VERIFIED_AGENCY_PERIOD = 'a year'
export const VERIFIED_AGENCY_TIMELINE = '3 business days'

// The two agency choices, as /submit-agency, the form and /advertise/agencies show
// them (Heather 2026-12-09: "done more like the agent side"). Every point is what
// lib/agencyTier does for that tier; change the code and this list together.
export interface AgencyTierCard { id: 'self' | 'review'; name: string; price: string; cadence: string; tag: string; summary: string; points: string[] }
export const AGENCY_TIERS: AgencyTierCard[] = [
  {
    id: 'self',
    name: 'Free listing',
    price: 'Free',
    cadence: '',
    tag: 'No set date',
    summary: 'A basic listing: your name, main service, location and a link to your site.',
    points: [
      'A basic page: your name, your main service, location, team size, budget, tools and a link to your site',
      'Published if it qualifies, when we reach it. There is no set date, and we email you the day it goes live',
      'The link to your site is marked as unreviewed (rel="ugc")',
      'Verified agencies are shown on your page',
      'Open to client reviews',
    ],
  },
  {
    id: 'review',
    name: 'Verified Agency',
    price: VERIFIED_AGENCY_PRICE,
    cadence: VERIFIED_AGENCY_PERIOD,
    tag: 'Live in ' + VERIFIED_AGENCY_TIMELINE,
    summary: 'Checked against your live site, with your full profile page and the Verified Agency badge.',
    points: [
      'Checked against your live site, with the Verified Agency badge and the date we checked',
      'Your full profile page: every service you offer and your own description',
      'Your own logo, and a plain link to your site',
      'Placed above free listings, and shown on other agencies\' pages as a similar verified agency',
      'No other agencies shown on your page',
      'Re-checked every year. Renews yearly, cancel any time',
      'Paid up front and refunded in full if your agency does not qualify',
    ],
  },
]

// 'managed' is no longer offered on the submit form. Since 2026-09-27 a row with
// submitted_tier = 'managed' is a PAYING Upgraded Listing holder: the homepage
// Featured table (app/page.tsx pickFeatured) always shows those rows first.
export type TierId = 'self' | 'review' | 'managed'

export interface Tier {
  id: TierId
  name: string
  price: string
  cadence: string
  timeline: string
  checkout: string
  summary: string
  points: string[]
  badge?: string
  // Optional yearly checkout shown beside the monthly price (Featured only).
  annualPrice?: string
  annualCheckout?: string
  note?: string
}

export const TIERS: Tier[] = [
  {
    id: 'self',
    name: 'Self-managed',
    price: 'Free',
    cadence: '',
    // 2026-12-21 (Heather): "weekly batches" was read as "mine is live within a
    // week". Free listings have no set date, and not every submission is listed.
    timeline: 'no set date',
    checkout: '',
    summary: 'Listed after a light check of the basics, with your data as you supply it.',
    points: [
      'A lighter check of the basics, and your listing says so',
      'The fields a reader needs: what it does, who it is for, category and pricing',
      'Published if it qualifies, when we reach it. There is no set date, and we email you the day it goes live',
      'The link to your site is marked as unreviewed (rel="ugc")',
      'Open to community reviews',
    ],
  },
  {
    id: 'review',
    name: 'Editorial Review',
    price: '$39',
    cadence: 'one-time',
    timeline: '3 business days',
    checkout: EDITORIAL_REVIEW_PAYMENT_LINK,
    summary: 'A full editorial audit, checked against your own site.',
    // 2026-12-01 (Heather): written positively. The old "Checked once. There is no
    // scheduled re-check..." point was there to steer buyers to Featured, which is
    // no longer offered on /submit. Re-checks are sold in the live-listing email.
    points: [
      'A full audit of your pricing, features, integrations, security and MCP, checked against your own site',
      'An audited badge with the date we checked it, and the vendor pages we checked listed on your listing',
      'The structured data AI assistants read: agent type, workflows, languages, deployment, contract and data-training terms, MCP role',
      'Your own tracking link on the Visit buttons',
      'Paid up front and refunded in full if your agent does not qualify',
    ],
  },
  {
    // Featured Listing as a submission tier (Heather 2026-11-09: "why pay for a
    // listing that goes stale?"). Default choice on /submit. A NEW listing goes
    // live within 3 business days (same audit as the review); an existing listing
    // upgrading keeps /advertise's 1 business day. On payment set
    // submitted_tier = 'managed' and vendor_managed = true: 'managed' is the one
    // marker for a paying Featured holder (homepage Featured table, vendor box).
    id: 'managed',
    name: 'Upgraded Listing',
    price: '$129',
    cadence: 'a month',
    timeline: '3 business days',
    badge: 'Recommended',
    checkout: FEATURED_PAYMENT_LINK,
    annualPrice: '$1,290',
    annualCheckout: FEATURED_ANNUAL_PAYMENT_LINK,
    note: FEATURED_FOUNDING_NOTE,
    summary: 'The full audit, re-checked every 14 days, with your own banner and stats dashboard.',
    points: [
      'Everything in the Editorial Review',
      'Re-checked every 14 days against your live pricing, plans and features, so what buyers and AI assistants read changes when your product does',
      'A stats dashboard and an email every two weeks: how often AI systems read your listing and which ones, the questions Microsoft Copilot answered from it, how many people viewed it and how many clicked through to your site',
      'Your own banner on your listing with your logo, headline, button and demo video, and a guaranteed homepage Featured spot',
      'Cancel anytime. Refunded in full if your agent does not qualify',
    ],
  },
]

export function getTier(id: TierId): Tier {
  return TIERS.find(t => t.id === id) ?? TIERS[0]
}

// --- PLACEMENTS -------------------------------------------------------------
// A ladder: each step up puts the vendor somewhere new. Every placement includes
// the full audit and a re-audit every 14 days, so a promoted listing is never a
// stale one - and the re-audit is work the index needs done anyway.

export interface Placement {
  id: string
  name: string
  price: string
  period: string
  checkout: string
  spots: string
  availability: string
  who: string
  lead: string
  short: string
  features: string[]
  note: string | null
  badge: string | null
  highlight: boolean
}

export const PLACEMENTS: Placement[] = [
  {
    id: 'featured-listing',
    // Renamed from "Featured Listing" 2026-12-07 (Heather). The id stays: it is
    // used in code and in the #placements links, never shown to a reader.
    name: 'Upgraded Listing',
    price: '$129',
    period: 'USD/mo',
    checkout: FEATURED_PAYMENT_LINK,
    spots: 'Cancel anytime',
    // Agents only from 2026-10-08 (Heather): the agencies directory is too new to
    // charge $129 for. Agencies buy Agency Spotlight instead (/advertise/agencies).
    availability: 'Agents only',
    // Wording approved by Heather 2026-12-07. EVERY SENTENCE IS A CLAIM (gate 10):
    // it describes what the stats panel and the email actually show. Google's AI
    // Overviews / AI Mode figure is NOT promised per listing (Google reports it
    // for the whole site only), and there is no "report after every re-check".
    who: 'Your listing, kept right and working for you.',
    lead: 'Your listing is fully audited, then re-checked against your own pricing, product and security pages every 14 days. You get your own banner on the page with your logo, your headline, your button and your demo video. And you can see what it is doing for you: a stats dashboard and an email every two weeks showing how often AI systems read your listing, which ones, the questions Microsoft Copilot answered from it, how many people viewed it and how many clicked through to your site.',
    short: 'Re-checked every 14 days, with your own banner, button and demo video on your listing, a stats dashboard with an email every two weeks, and a guaranteed homepage Featured spot.',
    features: [
      'Everything in the $39 Editorial Review, included: the full audit, the structured data AI systems read and the dated audited badge',
      'Re-checked every 14 days against your live pricing, plans, features and security pages',
      'Your own banner on your listing, with your logo, your headline, one button with your link and wording, and your product demo video',
      'A stats dashboard and an email every two weeks: how often AI systems read your listing and which ones, the questions Microsoft Copilot answered from it, how many people viewed it and how many clicked through to your site',
      'A guaranteed spot in the homepage Featured Agents table, which shows 5 listings at a time',
      'Your own tracking link on your Visit buttons',
      'Live within 1 business day if your agent is already listed, 3 if it is new',
    ],
    note: 'The homepage Featured Agents table shows 5 listings at a time. Upgraded Listing holders always appear first, and the remaining spots rotate among our partner listings. If more than 5 vendors hold an Upgraded Listing, their spots rotate.',
    badge: null,
    highlight: true,
  },
  {
    id: 'comparison-placement',
    name: 'Comparison Placement',
    price: '$199',
    period: 'USD/mo',
    checkout: COMPARISON_PAYMENT_LINK,
    spots: 'Limited spots',
    availability: 'Agents only',
    who: 'Show up where buyers compare you with your competitors.',
    lead: 'Comparison pages are where buyers arrive already deciding. This puts you on the alternatives page of your choice, gives you a comparison page written by our editorial team, and places you as an "Also Consider" on up to three competitor listings.',
    // Traffic proof shown on /advertise from COMPARISON_SITE_VISITS / ALTERNATIVES_SITE_VISITS.
    short: 'Everything in the Upgraded Listing, plus a place on the comparison and alternatives pages where buyers decide.',
    features: [
      'Everything in the Upgraded Listing',
      'Placement on one alternatives page of your choice, with a positioning snippet',
      'One custom comparison page written by our editorial team, on a matchup you pick',
      '"Also Consider" placement on up to three competitor listings of your choice',
      'Labeled "Sponsored" so readers know it is paid',
    ],
    note: 'Where a vendor shapes how their own side of a comparison reads, the page says so, and the other product stays our independent assessment. Any claim you supply is verified like every other claim on this site.',
    badge: null,
    highlight: false,
  },
  {
    id: 'own-the-category',
    name: 'Own the Category',
    // Priced per category since 2026-09-27. Emails and the dashboard quote this
    // as "from $199 a month"; the per-category price and checkout live in
    // CATEGORY_SPONSORS. checkout is empty ON PURPOSE: the buyer must pick a
    // category first, so buttons send them to /advertise#availability.
    price: 'from $199',
    period: 'USD/mo',
    checkout: '',
    spots: 'One per category, ' + CATEGORY_COUNT_WORD + ' in total',
    availability: 'Agents only',
    who: 'Be the first thing every buyer in your category sees.',
    lead: 'A full-width spotlight at the top of your category page, above every listing, and your banner at the top of every competitor listing in the category. Someone reading a competitor review has already narrowed their shortlist. This is the only placement that reaches them there.',
    short: 'Everything in the Upgraded Listing, plus the top of your category page and a banner on every competitor listing in it. One per category, priced by its traffic.',
    features: [
      'Everything in the Upgraded Listing',
      'A full-width spotlight on your category page, above the agent listings, with logo, description, capability tags and a button',
      'A banner at the top of every other agent listing in your category',
      'Never shown on your own listing, and never on another category',
      'Labeled "Sponsored" so readers know it is paid',
    ],
    note: CATEGORY_COUNT_WORD.charAt(0).toUpperCase() + CATEGORY_COUNT_WORD.slice(1) + ' categories, one sponsor each, each priced by its own traffic. Pick yours in the table below, which shows every category\'s visits and price.',
    badge: 'Highest reach',
    highlight: false,
  },
]

export function getPlacement(id: string): Placement {
  return PLACEMENTS.find(p => p.id === id) ?? PLACEMENTS[0]
}

// --- CATEGORY AVAILABILITY AND PRICE, for the Own the Category grid ---------
// sponsor: set to the sponsor's agent name when it sells, back to null when it
// ends. The grid on /advertise reads this directly.
// price / checkout: this category's band (CATEGORY_BANDS). Change at a
// monthly refresh only, and only for an unsold category - a current sponsor's
// price changes only after 3 months' notice.
// visits / comparisonVisits / alternativesVisits: TRAFFIC_PERIOD snapshot.
export interface CategorySponsor {
  slug: string
  label: string
  sponsor: string | null
  /** Promised to a vendor who has not paid yet. Shown as "Reserved", with no buy button. */
  reserved: boolean
  /** null = not priced yet (a new category waiting for its first traffic count). */
  price: string | null
  checkout: string
  /** null = there is NO count that describes this category as it stands today.
   *  Never print a remembered or estimated figure in its place: show trafficNote. */
  visits: number | null
  comparisonVisits: number | null
  alternativesVisits: number | null
  /** Shown in place of the visit lines while visits is null. */
  trafficNote: string
  /** Agency Spotlight only: the price band this category keeps until it is next
   *  measured. A category with no visits AND no held band is not offered to agencies. */
  heldSpotlightBand: 'high' | 'mid' | 'low' | null
}

// THE DECEMBER 2026 SPLIT. Four categories were added and 83 listings moved out
// of Workflow, Customer Support and Marketing on 2026-12-04. The count below is
// the first one taken on the twelve-category layout: every listing is counted
// in the category it sits in today, for the whole 30 days, so the three split
// categories no longer include the listings that left. The four new category
// PAGES only went live on 2026-12-04, so their totals are almost all listing
// and comparison traffic.
// Shown for a category that is in the registry but has no entry below.
const NEW_NOTE = 'New category. Its first traffic count comes with the next monthly update.'

type CategoryTraffic = Partial<Omit<CategorySponsor, 'slug' | 'label' | 'checkout'>>

// One entry per category, in the order the /advertise grid shows them (most
// visits first). A category in the registry (lib/categories.ts) with no entry
// here is shown as new and not yet measured, so a missing entry can never
// print a wrong number.
const CATEGORY_TRAFFIC: Record<string, CategoryTraffic> = {
  'ai-coding-agents': { price: '$499', visits: 5233, comparisonVisits: 824, alternativesVisits: 2160 },
  'ai-assistant-agents': { price: '$299', visits: 1188, comparisonVisits: 494, alternativesVisits: 91 },
  'ai-research-agents': { price: '$299', visits: 1100, comparisonVisits: 396, alternativesVisits: 58 },
  'ai-sales-agents': { price: '$249', visits: 921, comparisonVisits: 195, alternativesVisits: 17 },
  'ai-workflow-agents': { price: '$249', visits: 913, comparisonVisits: 162, alternativesVisits: 20 },
  'ai-marketing-agents': { price: '$249', visits: 815, comparisonVisits: 220, alternativesVisits: 13 },
  'ai-customer-support-agents': { price: '$249', visits: 748, comparisonVisits: 183, alternativesVisits: 17 },
  'ai-hr-agents': { price: '$199', visits: 472, comparisonVisits: 158, alternativesVisits: 22 },
  'ai-meeting-agents': { price: '$199', visits: 185, comparisonVisits: 60, alternativesVisits: 11 },
  'ai-customer-success-agents': { price: '$199', visits: 154, comparisonVisits: 32, alternativesVisits: 10 },
  // Capsule paid on 2026-12-07 (Stripe). $199 is the list price; Capsule's
  // introductory price is $129 for 6 months (ends ~2027-06, tell Brian first).
  'ai-video-agents': { sponsor: 'Capsule', price: '$199', visits: 102, comparisonVisits: 19, alternativesVisits: 0 },
  'ai-voice-agents': { price: '$199', visits: 95, comparisonVisits: 19, alternativesVisits: 0 },
}

const TRAFFIC_ORDER = Object.keys(CATEGORY_TRAFFIC)
export const CATEGORY_SPONSORS: CategorySponsor[] = [...CATEGORIES]
  .sort((a, b) => {
    const ia = TRAFFIC_ORDER.indexOf(a.slug)
    const ib = TRAFFIC_ORDER.indexOf(b.slug)
    return (ia < 0 ? TRAFFIC_ORDER.length : ia) - (ib < 0 ? TRAFFIC_ORDER.length : ib)
  })
  .map((c) => {
    const t = CATEGORY_TRAFFIC[c.slug] ?? {}
    const measured = t.visits != null
    return {
      slug: c.slug,
      label: categoryShort(c.slug),
      sponsor: t.sponsor ?? null,
      reserved: t.reserved ?? false,
      price: t.price ?? null,
      checkout: CATEGORY_LINKS[c.slug] ?? '',
      visits: measured ? t.visits! : null,
      comparisonVisits: measured ? t.comparisonVisits ?? 0 : null,
      alternativesVisits: measured ? t.alternativesVisits ?? 0 : null,
      trafficNote: measured ? '' : t.trafficNote ?? NEW_NOTE,
      heldSpotlightBand: t.heldSpotlightBand ?? null,
    }
  })

// --- INDEPENDENT AGENT TEST, ruled 2026-11-09e / priced 2026-11-10 (Heather) ---
// One-time. The vendor pays for the TEST, never the result: same published task
// list for every agent of its type, one retry per failed task in a fresh session,
// findings shown to the vendor before publication, retest after fixes, and the
// rating is never touched. Do NOT advertise that a vendor can block results.
// Task lists exist per agent_type; only 'workflow-builder' has one (v1, 2026-11-09).
// Stripe (created by Heather 2026-11-10, opened by Claude: USD one-time, fields
// Business name + Agent name or listing URL): test $799, retest $299.
export const AGENT_TEST = {
  name: 'Independent Agent Test',
  price: '$799',
  period: 'USD one-time',
  checkout: 'https://buy.stripe.com/8x2fZhgF08Ml31N8TfdjO0q',
  retestPrice: '$299',
  retestCheckout: 'https://buy.stripe.com/3cI3cvbkGd2B9qbd9vdjO0r',
  availability: 'Workflow builders',
  example: '/agents/zapier/test',
  who: 'Show buyers what your agent actually does.',
  lead: 'We run your agent through the same published task list as every agent of its type and publish the full results on their own page, linked from your listing. Buyers, and the AI systems that read this site, get a dated, hands-on record of what it did well and where it struggled.',
  features: [
    'The same published task list as every agent of its type, so results compare fairly',
    'One retry for any task that fails, in a fresh session',
    'You see our findings before publication, and we retest after you fix them',
    'A full report at its own page and a short summary in your listing hero',
    'The report says you paid for the test and saw the findings first. Paying never changes your rating',
    'Retest any time after you ship fixes or new features',
  ],
  note: 'Available now for workflow builders. For other agent types, ask us and we will tell you when the task list for your type is ready.',
}

// DEMO VIDEO ADD-ON RETIRED 2026-11-10 (Heather): nobody bought it. A demo video
// is now part of the Upgraded Listing (shown in the vendor's banner). Rows with
// demo_video_url still render it; nothing on the site sells it separately.
// --- AGENCY SPOTLIGHT, ruled 2026-10-08 (Heather) ------------------------------
// Agencies are placed where buyers already are: a small Sponsored box on an agent
// category's listing, comparison, alternatives and category pages, up to
// AGENCY_SPOTLIGHT_SLOTS agencies per category. Inside the box, an agency that
// lists the tool on the page (tool_specializations) shows first.
//
// TERMS (Heather 2026-10-08): 1, 3 or 6 months, PAID UP FRONT, NO AUTO-RENEW.
// 3 months is 10% off, 6 months 15% off. A term keeps the price it was bought
// at; renewing is a new purchase at the price of the day. Traffic is checked
// MONTHLY (refresh CATEGORY_SPONSORS visits); a category's price moves only when
// its visits cross into another band, so the Stripe links rarely change.
// Coding is NOT offered: its readers are developers who build it themselves.
//
// HOW A SALE GOES LIVE: one row in agency_spotlights (agency_slug, category_slug,
// start_date, end_date, term_months). The box reads it on every render and drops
// the agency the day after end_date. Nothing else to switch off.
//
// STRIPE: one ONE-TIME payment link per band and term (9 links), USD, custom
// field "Agency name or website". The category travels on the link as
// ?client_reference_id=spotlight-{category slug} and shows on the payment in
// Stripe. WHILE A LINK IS EMPTY THE BUTTON FALLS BACK TO THE CONTACT FORM.
export const AGENCY_SPOTLIGHT_SLOTS = 3
export const AGENCY_SPOTLIGHT_EXCLUDED = ['ai-coding-agents']
export type SpotlightTerm = 1 | 3 | 6
export const SPOTLIGHT_TERMS: SpotlightTerm[] = [1, 3, 6]

export interface SpotlightBand {
  id: 'high' | 'mid' | 'low'
  minVisits: number
  monthly: number
  prices: Record<SpotlightTerm, number>
}
export const AGENCY_SPOTLIGHT_BANDS: SpotlightBand[] = [
  { id: 'high', minVisits: 1000, monthly: 49, prices: { 1: 49, 3: 132, 6: 250 } },
  { id: 'mid', minVisits: 300, monthly: 29, prices: { 1: 29, 3: 78, 6: 148 } },
  { id: 'low', minVisits: 0, monthly: 19, prices: { 1: 19, 3: 51, 6: 97 } },
]

// Paste each Stripe link here once created (one-time payment, USD).
// Created by Heather 2026-10-08; each opened by Claude 2026-10-08 and confirmed:
// product name, USD amount, one-time, required field "Agency name or website".
// high = "High-traffic category", mid = "Mid-traffic category",
// low = "Lower-traffic category" (the Stripe product names, renamed 2026-12-04
// so a receipt names the price band and never a list of categories).
export const AGENCY_SPOTLIGHT_LINKS: Record<SpotlightBand['id'], Record<SpotlightTerm, string>> = {
  high: {
    1: 'https://buy.stripe.com/bJebJ1dsO5A945R8TfdjO0f',
    3: 'https://buy.stripe.com/8x24gz60m6EdcCn9XjdjO0g',
    6: 'https://buy.stripe.com/eVq3cv1K6d2Bauf3yVdjO0h',
  },
  mid: {
    1: 'https://buy.stripe.com/dRm5kD60m7Ih31Nc5rdjO0i',
    3: 'https://buy.stripe.com/fZu7sL2Oae6FfOz8TfdjO0j',
    6: 'https://buy.stripe.com/00wcN574qd2B0TF7PbdjO0k',
  },
  low: {
    1: 'https://buy.stripe.com/bJeaEX88ufaJ9qbc5rdjO0l',
    3: 'https://buy.stripe.com/6oUdR9bkG0fPfOz8TfdjO0m',
    6: 'https://buy.stripe.com/cNi28rgF0geNaufedzdjO0n',
  },
}

export interface SpotlightCategory {
  slug: string
  label: string
  /** null while the category is being re-measured: show trafficNote, never a number. */
  visits: number | null
  comparisonVisits: number | null
  alternativesVisits: number | null
  trafficNote: string
  band: SpotlightBand
}

export function spotlightBandFor(visits: number): SpotlightBand {
  return AGENCY_SPOTLIGHT_BANDS.find(b => visits >= b.minVisits) ?? AGENCY_SPOTLIGHT_BANDS[AGENCY_SPOTLIGHT_BANDS.length - 1]
}

// Same traffic snapshot as Own the Category (TRAFFIC_PERIOD), coding excluded.
export const SPOTLIGHT_CATEGORIES: SpotlightCategory[] = CATEGORY_SPONSORS
  .filter(c => !AGENCY_SPOTLIGHT_EXCLUDED.includes(c.slug))
  // No count and no held band means no price yet, so the category is not
  // offered to agencies until its first traffic count.
  .filter(c => c.visits != null || c.heldSpotlightBand != null)
  .map(c => ({
    slug: c.slug,
    label: c.label,
    visits: c.visits,
    comparisonVisits: c.comparisonVisits,
    alternativesVisits: c.alternativesVisits,
    trafficNote: c.trafficNote,
    band: c.visits != null
      ? spotlightBandFor(c.visits)
      : AGENCY_SPOTLIGHT_BANDS.find(b => b.id === c.heldSpotlightBand) ?? AGENCY_SPOTLIGHT_BANDS[AGENCY_SPOTLIGHT_BANDS.length - 1],
  }))

export function spotlightCheckout(category: string, term: SpotlightTerm): string {
  const cat = SPOTLIGHT_CATEGORIES.find(c => c.slug === category)
  if (!cat) return ''
  const link = AGENCY_SPOTLIGHT_LINKS[cat.band.id][term]
  return link ? link + '?client_reference_id=spotlight-' + category : ''
}

export function isSpotlightCategory(category: string | null | undefined): boolean {
  return !!category && SPOTLIGHT_CATEGORIES.some(c => c.slug === category)
}

// --- FREE VS PAID TABLES, ruled 2026-12-09 (Heather: the tier is chosen FIRST) --
// The rows of components/TierCompare on /submit and /submit-agency. true = a
// tick, false = a cross, text = shown as written. EVERY ROW IS WHAT THE CODE DOES
// FOR THAT TIER - change the code and the row together.
export interface CompareRow { label: string; free: boolean | string; paid: boolean | string }
export const AGENT_COMPARE_ROWS: CompareRow[] = [
  { label: 'A page in your category that AI assistants can read', free: true, paid: true },
  { label: 'Listing details', free: 'As you supply them, marked not audited', paid: 'Researched and written by our editors' },
  { label: 'Link to your site', free: false, paid: true },
  { label: 'Checked line by line against your own site', free: false, paid: true },
  { label: 'Editorial scores for autonomy, integrations, pricing, evidence and setup', free: false, paid: true },
  { label: 'Audited badge with the date we checked, and the pages we checked listed', free: false, paid: true },
  { label: 'Automatic comparison pages against other agents', free: true, paid: true },
  { label: 'Your logo on the listing', free: 'Your site icon', paid: true },
  { label: 'Eligible for our guides and alternatives pages', free: false, paid: true },
  { label: 'Marked "Editorially audited" in Find an Agent and placed first when the fit is equal', free: false, paid: true },
  { label: 'Goes live', free: 'Only if it qualifies, no set date', paid: 'Within 3 business days' },
]
// $99 a year shown by the month (Heather 2026-12-09). 99 / 12 = 8.25 exactly.
export const VERIFIED_AGENCY_MONTHLY = '$8.25'
export const AGENCY_COMPARE_ROWS: CompareRow[] = [
  { label: 'A page AI assistants can read', free: 'Basic page', paid: 'Full profile' },
  { label: 'Services shown', free: 'Main service only', paid: 'Every service you offer' },
  { label: 'Your own description of your agency', free: false, paid: true },
  { label: 'Verified Agency badge with the date we checked', free: false, paid: true },
  // Added 2026-12-13: app/agencies/[slug]/badge + app/api/agency-badge.
  { label: 'A Verified Agency badge for your own website', free: false, paid: true },
  { label: 'Your own logo', free: false, paid: true },
  { label: 'Link to your site', free: 'Marked unreviewed', paid: 'Plain link' },
  { label: 'Placed above free listings', free: false, paid: true },
  { label: 'Shown on other agencies\' pages as a similar verified agency', free: false, paid: true },
  { label: 'Other agencies shown on your page', free: 'Yes', paid: 'No' },
  // Leads (added 2026-12-13, Heather). Each cell says what the code does:
  // app/api/agency-quote/route.ts (a free listing's first request is delivered, later
  // ones are held while a Verified agency serves the buyer) and lib/agencyMatch.ts
  // (Verified agencies that fit come first; free listings only fill the places left).
  { label: 'Quote requests from buyers on your page', free: 'First one delivered, later ones may be held', paid: 'Every request, as it arrives' },
  { label: 'Get matched requests from buyers', free: 'Only when too few verified agencies fit', paid: 'First, whenever you fit' },
  // Stats (added 2026-12-13). Each cell is what lib/agencyStats.ts does: the full email and
  // page for a Verified Agency; three numbers for any other listing, and only once it has been
  // live 30 days and read 25 times by 3 AI systems in 30 days. Change the rule and this row together.
  { label: 'Monthly stats: how often AI systems read your page', free: 'Three headline numbers, once your page is read 25 times in a month', paid: 'Full numbers: each AI system, clicks to your site, quote requests' },
  { label: 'Open to client reviews', free: true, paid: true },
  { label: 'Goes live', free: 'Only if it qualifies, no set date', paid: 'Within ' + VERIFIED_AGENCY_TIMELINE },
]
export interface SubmitFaq { q: string; a: string }
export const AGENT_SUBMIT_FAQ: SubmitFaq[] = [
  { q: 'Can I start free and upgrade later?', a: 'Yes. Pay for the Editorial Review at any time. We collect the details from your own site and only email you if something cannot be found.' },
  { q: 'Why does a free listing not link to my site?', a: 'A free listing shows the details you supply and the source pages you cite, as text. A link to your site comes with the audited listing, once our editors have checked it.' },
  { q: 'Is the Editorial Review a subscription?', a: 'No. It is paid once.' },
  { q: 'What if my agent does not qualify?', a: 'A paid review is refunded in full, automatically. Once your listing is live the payment is final.' },
  { q: 'Does paying change my rating or ranking?', a: 'No. Paying buys the audit against your own site. Ratings and rankings are earned and never sold.' },
]
export const AGENCY_SUBMIT_FAQ: SubmitFaq[] = [
  { q: 'Can I start free and upgrade later?', a: 'Yes. A free listing can become a Verified Agency at any time.' },
  { q: 'How is Verified Agency billed?', a: VERIFIED_AGENCY_PRICE + ' ' + VERIFIED_AGENCY_PERIOD + ', paid up front. It renews each year and you can cancel any time before your renewal date.' },
  { q: 'What if my agency does not qualify?', a: 'The payment is refunded in full. Once your listing is live the payment for that year is final.' },
  { q: 'Do verified agencies get leads?', a: 'Verified agencies come first for them. A quote request sent from your page reaches you as it arrives, and when a buyer uses Get matched we send the request to the verified agencies that fit before any free listing. A free listing receives its first quote request, and later ones may be held until it verifies. We do not promise a number of leads, and we take no fee or share of any work that comes from one.' },
  { q: 'Does paying buy reviews or a rating?', a: 'No. Verified agencies are placed above free listings, and that is said on the page. Client reviews and ratings are earned and never sold.' },
]

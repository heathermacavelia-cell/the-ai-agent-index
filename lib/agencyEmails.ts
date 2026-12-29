// The "your listing is live" email for agencies. Added 2026-10-06 (Heather):
// approving an agency sent nothing, so a vendor never learned their listing was
// up. Same upsell logic as the agent approval email in
// app/api/admin/approve-agent/route.ts, on the agency ladder:
//   free (submitted_tier 'self')      -> Verified Agency ($99 a year since 2026-12-09), then Agency Spotlight
//   chose Verified ('review')          -> what Verified adds and when, then Agency Spotlight
//   already paid / legacy badge        -> Agency Spotlight only
// (Featured Listing was replaced by Agency Spotlight for agencies 2026-10-08.)
// Every price and link comes from lib/vendorPlans. Never hardcode one here.
import { Resend } from 'resend'
import {
  VERIFIED_AGENCY_PAYMENT_LINK,
  VERIFIED_AGENCY_PRICE,
  VERIFIED_AGENCY_PERIOD,
  VERIFIED_AGENCY_TIMELINE,
  SPOTLIGHT_CATEGORIES,
} from '@/lib/vendorPlans'
import { hasAgencyBadge, isThinListing } from '@/lib/agencyTier'
import type { Agency } from '@/types/agency'

export interface AgencyEmailRow {
  name: string
  slug: string
  contact_email: string | null
  submission_notes: string | null
  submitted_tier: string | null
  listing_tier: string | null
  verified_until?: string | null
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Returns true when an email was handed to Resend, false when there was no
// address to send to. Throws on a send error so the caller can report it.
export async function sendAgencyLiveEmail(agency: AgencyEmailRow): Promise<boolean> {
  if (!agency.contact_email) return false

  const site = 'https://theaiagentindex.com'
  const listingUrl = site + '/agencies/' + agency.slug
  const hubUrl = site + '/ai-automation-agencies'
  const spotlightUrl = site + '/advertise/agencies'
  const spotlightFrom = '$' + Math.min(...SPOTLIGHT_CATEGORIES.map(c => c.band.monthly))

  // Approve sets Claimed only on a self-submitted row (app/api/admin/agencies).
  const claimed = (agency.submission_notes ?? '').startsWith('Vendor submission')
  // Read through lib/agencyTier so the email can never promise what the page does not show.
  const tierRow = { listing_tier: (agency.listing_tier ?? 'basic') as Agency['listing_tier'], verified_until: agency.verified_until ?? null }
  const reviewed = hasAgencyBadge(tierRow)
  const basic = isThinListing(tierRow)
  const choseReview = !reviewed && agency.submitted_tier === 'review'

  const claimedText = claimed
    ? 'It shows as Claimed, because you submitted it yourself. '
    : ''

  // FREE. Every claim below is what lib/agencyTier does for an active 'verified'
  // row: full profile page (isThinListing false), badge with its date
  // (reviewedLabel), place above free listings (tierRank), self-hosted logo
  // (paidAgencyLogo), plain website link (hasReviewedLink) and the Similar
  // verified agencies box on other pages (pickSimilarAgencies).
  const basicLine = basic
    // 2026-12-28 (Heather): never promise the link for good. /terms says the same.
    ? 'Your free listing currently shows your name, main service, location and a link to your site. What a free listing includes can change (see theaiagentindex.com/terms). '
    : ''
  const verifiedWhat = 'we check your agency against your live site within ' + VERIFIED_AGENCY_TIMELINE + ', and your listing ' + (basic ? 'becomes a full profile page with all your services and your description, ' : 'gets ') + 'the Verified Agency badge with the date we checked, your own logo, a plain link to your site, a place above free listings, and a place in the "Similar verified agencies" box on other agencies\' pages. It renews yearly and you can cancel any time.'
  const reviewOfferText =
`${basicLine}Verified Agency is ${VERIFIED_AGENCY_PRICE} ${VERIFIED_AGENCY_PERIOD}: ${verifiedWhat}
${VERIFIED_AGENCY_PAYMENT_LINK}`

  const reviewOfferHtml =
`<p>${basicLine}<strong>Verified Agency is ${VERIFIED_AGENCY_PRICE} ${VERIFIED_AGENCY_PERIOD}</strong>: ${esc(verifiedWhat)}<br/>
<a href="${VERIFIED_AGENCY_PAYMENT_LINK}" style="color:#2563EB">Become a Verified Agency</a></p>`

  // CHOSE VERIFIED ON THE FORM. Choosing it is not paying for it, and paying
  // is not the check being done, so this says what happens next, not that it has.
  const reviewPendingText =
`You chose Verified Agency (${VERIFIED_AGENCY_PRICE} ${VERIFIED_AGENCY_PERIOD}). Once your payment is confirmed we check your agency against your live site within ${VERIFIED_AGENCY_TIMELINE}, and your full profile, the Verified Agency badge with its date and your own logo appear then. If you have not paid yet, this is the link:
${VERIFIED_AGENCY_PAYMENT_LINK}`

  const reviewPendingHtml =
`<p>You chose <strong>Verified Agency (${VERIFIED_AGENCY_PRICE} ${VERIFIED_AGENCY_PERIOD})</strong>. Once your payment is confirmed we check your agency against your live site within ${VERIFIED_AGENCY_TIMELINE}, and your full profile, the Verified Agency badge with its date and your own logo appear then. If you have not paid yet, this is the link:<br/>
<a href="${VERIFIED_AGENCY_PAYMENT_LINK}" style="color:#2563EB">Pay for Verified Agency</a></p>`

  // SPONSORED. Agency Spotlight (ruled 2026-10-08): the agency on the listing,
  // comparison and alternatives pages of one agent category, up to 3 per category,
  // 1/3/6 months paid up front, no auto-renew. Prices live on /advertise/agencies.
  const featuredText =
`${reviewed ? 'Your listing is reviewed. ' : ''}If you want businesses comparing AI tools to find you, Agency Spotlight puts ${agency.name} on the listing, comparison and alternatives pages of the AI tool category you choose, from ${spotlightFrom} a month. You pay for 1, 3 or 6 months up front, there is no auto-renew, and each category's traffic and price is published here:
${spotlightUrl}`

  const featuredHtml =
`<p>${reviewed ? 'Your listing is reviewed. ' : ''}If you want businesses comparing AI tools to find you, <strong>Agency Spotlight</strong> puts ${esc(agency.name)} on the listing, comparison and alternatives pages of the AI tool category you choose, from ${spotlightFrom} a month. You pay for 1, 3 or 6 months up front, there is no auto-renew, and each category's traffic and price is published.<br/>
<a href="${spotlightUrl}" style="color:#2563EB">See categories, traffic and prices</a></p>`

  const upgradeText = reviewed
    ? featuredText
    : (choseReview ? reviewPendingText : reviewOfferText) + '\n\n' + featuredText
  const upgradeHtml = reviewed
    ? featuredHtml
    : (choseReview ? reviewPendingHtml : reviewOfferHtml) + featuredHtml

  const text =
`Hi,

${agency.name} has been approved and is now live in the AI Automation Agencies directory on The AI Agent Index:
${listingUrl}

${claimedText}You can see it alongside the other agencies here:
${hubUrl}

Two things you can do right now:

1. Collect reviews. Clients can leave a review on your listing page, and every review is checked before it is published. Share this link with the clients you have worked with:
${listingUrl}

2. Keep it accurate. If anything on your listing is out of date, reply to this email and we will update it.

${upgradeText}

Ratings and rankings are the one thing money never touches. Those are earned, and we do not sell them.

Questions? Just reply to this email.

Heather
The AI Agent Index`

  const n = esc(agency.name)
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;font-size:15px;line-height:1.6">
      <p>Hi,</p>
      <p><strong>${n}</strong> has been approved and is now live in the AI Automation Agencies directory on The AI Agent Index:</p>
      <p><a href="${listingUrl}" style="color:#2563EB">${listingUrl.replace('https://', '')}</a></p>
      <p>${claimedText}You can see it alongside the other agencies in the <a href="${hubUrl}" style="color:#2563EB">directory</a>.</p>
      <p style="margin-top:20px"><strong>Two things you can do right now:</strong></p>
      <p><strong>1. Collect reviews.</strong> Clients can leave a review on your listing page, and every review is checked before it is published. Share your listing link with the clients you have worked with.</p>
      <p><strong>2. Keep it accurate.</strong> If anything on your listing is out of date, reply to this email and we will update it.</p>
      ${upgradeHtml}
      <p style="font-size:13px;color:#6B7280">Ratings and rankings are the one thing money never touches. Those are earned, and we do not sell them.</p>
      <p>Questions? Just reply to this email.</p>
      <p>Heather<br/>The AI Agent Index</p>
    </div>
  `

  const resend = new Resend(process.env.RESEND_API_KEY)
  const { error } = await resend.emails.send({
    from: 'Heather at The AI Agent Index <hello@theaiagentindex.com>',
    to: agency.contact_email,
    subject: agency.name + ' is now live on The AI Agent Index',
    text,
    html,
  })
  if (error) throw new Error(typeof error === 'string' ? error : (error as { message?: string }).message ?? 'Resend error')
  return true
}

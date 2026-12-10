export const dynamic = 'force-dynamic'
import { createServiceClient } from '@/lib/supabase'
import { categoryShortBare, isCategorySlug } from '@/lib/categories'
import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { randomBytes } from 'crypto'
import { isCompanyDomainMatch } from '@/lib/vendorDomain'
import { isVendorSupplied } from '@/lib/vendorSupplied'
import { getPlacement, getTier, EDITORIAL_REVIEW_PAYMENT_LINK, FEATURED_PAYMENT_LINK, CATEGORY_SPONSORS, TRAFFIC_PERIOD } from '@/lib/vendorPlans'

export async function POST(req: NextRequest) {
  const pass = req.headers.get('x-admin-password')
  if (pass !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await req.json()
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const supabase = createServiceClient()

  const { data: agent, error: fetchError } = await supabase
    .from('agents')
    .select('name, slug, submitter_email, short_description, website_url, favicon_domain, submitted_tier, editorial_rating, last_verified_at, primary_category, vendor_supplied, developer')
    .eq('id', id)
    .single()

  if (fetchError || !agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
  }

  // TEMPORARY GUARD (2026-12-10): a real listing from the new free form must not go
  // live until the submitter-email fix is deployed. (The listing-live email wording
  // shipped 2026-12-10, and there is no logo copy: a free listing shows the site icon.)
  // Test rows (slug starting "zz-test-") may be approved so the vendor-supplied page
  // can be checked on the live site. Remove this block when the email fix ships.
  if (agent.vendor_supplied && !String(agent.slug).startsWith('zz-test-')) {
    return NextResponse.json(
      { error: 'This is a new free-form listing. The email privacy fix it needs is not deployed yet, so it cannot be approved. Nothing was changed.' },
      { status: 400 }
    )
  }

  // A listing with no company name breaks pages that print "by {company}".
  if (!agent.developer || !String(agent.developer).trim()) {
    return NextResponse.json(
      { error: 'This listing has no company name. Add one before approving. Nothing was changed.' },
      { status: 400 }
    )
  }

  // Refuse to approve a listing that violates the description constraint.
  const shortDesc = agent.short_description ?? ''
  if (shortDesc.length < 120 || shortDesc.length > 220) {
    return NextResponse.json(
      { error: 'short_description is ' + shortDesc.length + ' chars; must be 120 to 220. Fix the listing before approving.' },
      { status: 400 }
    )
  }

  // A self-submission only proves control of the listing when the submitter's
  // email is at the product's own company domain. Free mailboxes never qualify.
  const domainMatch = isCompanyDomainMatch(agent.submitter_email, agent.favicon_domain || agent.website_url)

  // Approve: listing goes live. vendor_claimed is granted only on a real
  // domain match; is_verified stays false until the vendor confirms details.
  const { error } = await supabase
    .from('agents')
    .update({ is_active: true, vendor_claimed: domainMatch })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Create a claim for the submitter. Approved (dashboard access) on a domain
  // match; otherwise pending, so it lands in the Claims tab for review.
  if (agent.submitter_email) {
    const verification_token = randomBytes(32).toString('hex')

    const { data: existingClaim } = await supabase
      .from('agent_claims')
      .select('id')
      .eq('agent_id', id)
      .eq('claimant_email', agent.submitter_email)
      .single()

    if (!existingClaim) {
      const { error: claimError } = await supabase.from('agent_claims').insert({
        agent_id: id,
        agent_slug: agent.slug,
        agent_name: agent.name,
        claimant_name: agent.submitter_email.split('@')[0],
        claimant_email: agent.submitter_email,
        company_domain: agent.submitter_email.split('@')[1],
        domain_verified: domainMatch,
        status: domainMatch ? 'approved' : 'pending',
        reviewed_at: domainMatch ? new Date().toISOString() : null,
        admin_decision: domainMatch ? 'auto-approved-domain' : null,
        verification_token,
      })
      if (claimError) {
        console.error('Failed to create claim on agent approval:', claimError)
      }
    }

    // Vendor onboarding email: live link, badges, review flywheel, dashboard
    try {
      const resend = new Resend(process.env.RESEND_API_KEY)
      const site = 'https://theaiagentindex.com'
      const listingUrl = site + '/agents/' + agent.slug
      const badgesUrl = site + '/badges/' + agent.slug
      const reviewUrl = listingUrl + '#leave-review'
      const claimUrl = site + '/claim/' + agent.slug

      // RULING 21: the ask depends on what this vendor already holds. A paying
      // subscriber is never shown the $39 entry fee, and the grandfathered
      // $9.99 customer is never shown a listing tier at all.
      const tier = agent.submitted_tier ?? 'self'

      // A row with no editorial number has not been audited, and community reviews can never become
      // its displayed rating: lib/rating.ts line 140 requires editorialNumber != null before it will
      // blend. Telling an unrated vendor that reviews raise their score is a promise the code cannot
      // keep, so the review paragraph branches here rather than on tier - an audited row can still
      // be tier 'self'.
      const rated = agent.editorial_rating != null

      const reviewsLine = rated
        ? `Verified user reviews show on your listing, and once you have five they are folded into the rating buyers see.`
        // 2026-12-01 (Heather): warmer. Still no promise that reviews move a score
        // this row does not have yet.
        : `Reviews from your customers show right on your listing, as community reviews.`

      // Option B, ruled 2026-09-24e: an unaudited listing's link to the vendor carries rel="ugc".
      // Say so, as a fact that applies to every listing the same way. It is never sold as "a dofollow link".
      // A vendor-supplied listing (new free form, 2026-12-10) has NO link to the vendor's
      // site, so the rel="ugc" sentence does not apply to it.
      const vendorSupplied = isVendorSupplied(agent)
      const freeLead = vendorSupplied
        ? 'Your listing is live with the details you supplied on our form. The page says they were supplied by the vendor and not audited, and it has no rating and no link to your site. One way to make it more:'
        : 'Your free listing is live. It has had a lighter check of the basics, not our full audit, and the page says so. One way to make it more:'
      const reviewDoes = vendorSupplied
        ? 'We check your pricing, features, integrations, security and MCP against your own site within 3 business days, add the link to your site and the structured data AI assistants read, and give the listing an editorial rating once the evidence supports one'
        : 'We collect the details from your own site, check your pricing, features, integrations, security and MCP against your own site within 3 business days, and add the structured data AI assistants read'
      const linkLine = agent.last_verified_at || vendorSupplied
        ? ''
        : `The link to your site is marked as unreviewed (rel="ugc"), because your listing shows the details as you sent them. That applies to every listing we have not audited, free or paid. `

      // Ladder ruled 2026-09-25: $39 once, then Upgraded Listing (named Featured
      // Listing until 2026-12-07), then Comparison
      // Placement and Own the Category. Prices come from lib/vendorPlans.
      const featuredP = getPlacement('featured-listing')
      const comparisonP = getPlacement('comparison-placement')
      const categoryP = getPlacement('own-the-category')
      const reviewPrice = getTier('review').price

      // OWN THE CATEGORY OFFER, ruled 2026-09-27 (Heather): a PAID listing
      // ($39 review, Featured holder, or legacy) is shown the sponsorship for its
      // OWN category, with that category's traffic and price - but only while
      // the category is open. It drops out by itself the moment CATEGORY_SPONSORS
      // records a sponsor, and when the category has no checkout link.
      // Numbers are "visits", never "people" (see TRAFFIC_SOURCE_NOTE).
      const cat = CATEGORY_SPONSORS.find(c => c.slug === agent.primary_category)
      // No offer either while the category is reserved, not priced yet, or has no
      // traffic count that describes it as it stands today (visits is null).
      const catOffer = (tier === 'review' || tier === 'managed' || tier === 'legacy') && cat && !cat.sponsor && !cat.reserved && cat.checkout && cat.price && cat.visits != null ? cat : null
      const catVisits = catOffer?.visits ?? 0
      const catCmp = (catOffer?.comparisonVisits ?? 0) + (catOffer?.alternativesVisits ?? 0)
      const catText = catOffer
        ? `The ${catOffer.label} category is open for a sponsor. Own the Category puts you in the spotlight at the top of the ${catOffer.label} category page and puts your banner on every other listing in the category, where buyers are comparing your competitors. In the last 30 days (${TRAFFIC_PERIOD}) the ${catOffer.label} category drew ${catVisits.toLocaleString('en-US')} visits, ${catCmp.toLocaleString('en-US')} of them on comparison and alternatives pages. It is ${catOffer.price} a month, one sponsor per category, and once you are the sponsor you get 3 months' notice of any change to your price:
${catOffer.checkout}
Traffic and prices for every category: ${site}/advertise#availability

`
        : ''
      const catHtml = catOffer
        ? `<div style="background:#0B1220;color:#ffffff;border-radius:8px;padding:16px 20px;margin:20px 0">
            <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#34D399;text-transform:uppercase;letter-spacing:0.05em">${catOffer.label} is open for a sponsor</p>
            <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#D1D5DB"><strong style="color:#ffffff">Own the Category</strong> puts you in the spotlight at the top of the ${catOffer.label} category page and puts your banner on every other listing in the category, where buyers are comparing your competitors.</p>
            <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#D1D5DB">In the last 30 days (${TRAFFIC_PERIOD}) the ${catOffer.label} category drew <strong style="color:#ffffff">${catVisits.toLocaleString('en-US')} visits</strong>, ${catCmp.toLocaleString('en-US')} of them on comparison and alternatives pages.</p>
            <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#D1D5DB"><strong style="color:#ffffff">${catOffer.price} a month</strong>, one sponsor per category. Once you are the sponsor, you get 3 months' notice of any change to your price.</p>
            <p style="margin:0"><a href="${catOffer.checkout}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px">Own ${catOffer.label}, ${catOffer.price}/month</a></p>
            <p style="margin:10px 0 0;font-size:12px"><a href="${site}/advertise#availability" style="color:#93C5FD">Traffic and prices for every category</a></p>
          </div>`
        : ''

      // 2026-12-09 (Heather): a FREE listing is pitched the Editorial Review only;
      // the Upgraded Listing is offered to audited listings (the 'review' branch).
      // 2026-12-01 (Heather): the live email is where Featured is sold now that it
      // is off /submit. The case for re-checks is a real number from our own
      // changelog: vendor changes we LOGGED in the last 30 days (a floor, so the
      // copy says "we logged"). Category figure when it is 10 or more, otherwise
      // the whole catalog. If the query fails the sentence is simply left out.
      let changeLine = ''
      try {
        const since = new Date(Date.now() - 30 * 86400000).toISOString()
        const skip = '(new_listing,new_agent,verified,rating,rating_change,g2_update)'
        const { data: catRows } = await supabase.from('agents').select('slug').eq('is_active', true).eq('primary_category', agent.primary_category)
        const slugs = (catRows ?? []).map((r: { slug: string }) => r.slug)
        const count = (rows: { agent_slug: string | null }[] | null) => ({ n: (rows ?? []).length, m: new Set((rows ?? []).map(r => r.agent_slug)).size })
        let stat = { n: 0, m: 0 }
        if (slugs.length) {
          const { data } = await supabase.from('changelog').select('agent_slug').gte('published_at', since).not('change_type', 'in', skip).in('agent_slug', slugs)
          stat = count(data)
        }
        const catLabel = isCategorySlug(agent.primary_category) ? categoryShortBare(agent.primary_category) : undefined
        if (stat.n >= 10 && catLabel) {
          changeLine = `In the last 30 days we logged ${stat.n} pricing and feature changes across ${stat.m} ${catLabel} agents on the index.`
        } else {
          const { data } = await supabase.from('changelog').select('agent_slug').gte('published_at', since).not('change_type', 'in', skip)
          const all = count(data)
          if (all.n >= 10) changeLine = `In the last 30 days we logged ${all.n} pricing and feature changes across ${all.m} agents on the index.`
        }
      } catch (statErr) {
        console.error('Live email change count failed:', statErr)
      }
      const checkedOn = agent.last_verified_at
        ? ' on ' + new Date(agent.last_verified_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Toronto' })
        : ''
      // What the stats dashboard and the two-week email actually show (gate 10).
      const reportWhat = `how often AI systems read your listing and which ones, the questions Microsoft Copilot answered from it, how many people viewed it and how many clicked through to your site`

      const upgradeText =
        tier === 'managed' || tier === 'legacy'
          ? `Your listing is audited and kept current, so accuracy is handled. What it does not do is put you in front of buyers who are looking at someone else. Comparison Placement (${comparisonP.price} a month) puts you on the comparison and alternatives pages where buyers decide, and Own the Category (${categoryP.price} a month, one per category) puts you at the top of your category page and on every competitor listing in it:
${site}/advertise#placements`
          : tier === 'review'
            ? `We checked ${agent.name} against your own site${checkedOn}. AI products change fast. ${changeLine ? changeLine + ' ' : ''}Buyers and AI assistants read whatever your page says today.

Upgraded Listing (${featuredP.price} a month) re-checks your listing every 14 days and gives you a stats dashboard with an email every two weeks: ${reportWhat}. It also adds your own banner on your listing and a homepage Featured spot. Use the name ${agent.name} at checkout so we can match it:
${FEATURED_PAYMENT_LINK}
See what it includes: ${site}/advertise#placements`
            : `${freeLead}

Editorial Review, ${reviewPrice} once. ${reviewDoes}:
${EDITORIAL_REVIEW_PAYMENT_LINK}${linkLine ? '\n\n' + linkLine.trim() : ''}`

      const btn = (href: string, label: string) => `<a href="${href}" style="display:inline-block;background:#2563EB;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px">${label}</a>`
      const upgradeHtml =
        tier === 'managed' || tier === 'legacy'
          ? `<p>Your listing is audited and kept current, so accuracy is handled. What it does not do is put you in front of buyers who are looking at someone else. <strong>Comparison Placement (${comparisonP.price} a month)</strong> puts you on the comparison and alternatives pages where buyers decide, and <strong>Own the Category (${categoryP.price} a month, one per category)</strong> puts you at the top of your category page and on every competitor listing in it.<br/>
            <a href="${site}/advertise#placements" style="color:#2563EB">See the placements</a></p>`
          : tier === 'review'
            ? `<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px 20px;margin:20px 0">
            <p style="margin:0 0 10px">We checked <strong>${agent.name}</strong> against your own site${checkedOn}. AI products change fast. ${changeLine ? changeLine + ' ' : ''}Buyers and AI assistants read whatever your page says today.</p>
            <p style="margin:0 0 12px"><strong>Upgraded Listing (${featuredP.price} a month)</strong> re-checks your listing every 14 days and gives you a stats dashboard with an email every two weeks: ${reportWhat}. It also adds your own banner on your listing and a homepage Featured spot.</p>
            <p style="margin:0">${btn(FEATURED_PAYMENT_LINK, 'Keep ' + agent.name + ' current: ' + featuredP.price + '/month')}</p>
            <p style="margin:10px 0 0;font-size:13px;color:#6B7280"><a href="${site}/advertise#placements" style="color:#2563EB">See what it includes</a> &middot; Use the name ${agent.name} at checkout so we can match it.</p>
          </div>`
            : `<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:16px 20px;margin:20px 0">
            <p style="margin:0 0 10px">${freeLead}</p>
            <p style="margin:0 0 10px"><strong>Editorial Review, ${reviewPrice} once.</strong> ${reviewDoes}.<br/>
            ${btn(EDITORIAL_REVIEW_PAYMENT_LINK, 'Get the review: ' + reviewPrice)}</p>
            ${linkLine ? `<p style="margin:12px 0 0;font-size:12px;color:#6B7280">${linkLine.trim()}</p>` : ''}
          </div>`

      const manageText = domainMatch
        ? `3. Manage your listing. Your vendor dashboard has logo upload and listing updates:
${site}/vendor
Sign in with this email and your agent slug: ${agent.slug}`
        : `3. Manage your listing. To get vendor dashboard access, submit a claim and we will verify you:
${claimUrl}
Automatic access requires an email address at your company domain, so a claim from a free email account is reviewed by hand.`

      const manageHtml = domainMatch
        ? `<p><strong>3. Manage your listing.</strong> Your vendor dashboard has logo upload and listing updates.<br/>
            <a href="${site}/vendor" style="color:#2563EB">Open the vendor dashboard</a><br/>
            <span style="color:#6B7280;font-size:13px">Sign in with this email and your agent slug: ${agent.slug}</span></p>`
        : `<p><strong>3. Manage your listing.</strong> To get vendor dashboard access, submit a claim and we will verify you.<br/>
            <a href="${claimUrl}" style="color:#2563EB">Claim your listing</a><br/>
            <span style="color:#6B7280;font-size:13px">Automatic access requires an email address at your company domain, so a claim from a free email account is reviewed by hand.</span></p>`

      const text =
`Hi,

${agent.name} has been approved and is now live on The AI Agent Index:
${listingUrl}

${tier === 'managed' || tier === 'legacy' ? '' : upgradeText + '\n\n'}Three things you can do right now:

1. Grab your badges. Your listing has earned embeddable badges for your own site. They are free, update automatically, and link buyers back to your listing:
${badgesUrl}

2. Collect reviews. ${reviewsLine} Share this link with your customers:
${reviewUrl}
How scoring works: ${site}/methodology#s4

${manageText}

${catText}${tier === 'managed' || tier === 'legacy' ? upgradeText : ''}

Ratings and rankings are the one thing money never touches. Those are earned, and we do not sell them.

Questions? Just reply to this email.

Heather
The AI Agent Index`

      await resend.emails.send({
        from: 'Heather at The AI Agent Index <hello@theaiagentindex.com>',
        to: agent.submitter_email,
        subject: agent.name + ' is now live on The AI Agent Index',
        text,
        html: `
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;font-size:15px;line-height:1.6">
            <p>Hi,</p>
            <p><strong>${agent.name}</strong> has been approved and is now live on The AI Agent Index:</p>
            <p><a href="${listingUrl}" style="color:#2563EB">${listingUrl.replace('https://', '')}</a></p>
            ${tier === 'managed' || tier === 'legacy' ? '' : upgradeHtml}
            <p style="margin-top:20px"><strong>Three things you can do right now:</strong></p>
            <p><strong>1. Grab your badges.</strong> Your listing has earned embeddable badges for your own site. They are free, update automatically, and link buyers back to your listing.<br/>
            <a href="${badgesUrl}" style="color:#2563EB">Get your embed codes</a></p>
                  <p><strong>2. Collect reviews.</strong> ${reviewsLine} Share this link with your customers:<br/>
            <a href="${reviewUrl}" style="color:#2563EB">${listingUrl.replace('https://', '')}#leave-review</a><br/>
            <a href="${site}/methodology#s4" style="color:#6B7280;font-size:13px">How scoring works</a></p>
            ${manageHtml}
            ${catHtml}
            ${tier === 'managed' || tier === 'legacy' ? upgradeHtml : ''}
            <p style="font-size:13px;color:#6B7280">Ratings and rankings are the one thing money never touches. Those are earned, and we do not sell them.</p>
            <p>Questions? Just reply to this email.</p>
            <p>Heather<br/>The AI Agent Index</p>
          </div>
        `,
      })
    } catch (emailErr) {
      console.error('Failed to send vendor onboarding email:', emailErr)
    }
  }

  return NextResponse.json({ success: true })
}
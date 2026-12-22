import { createServiceClient } from '@/lib/supabase'
import { categoryShort } from '@/lib/categories'
import { NextRequest, NextResponse } from 'next/server'
import { screenSubmission } from '@/lib/submissionScreen'
import { validateFreeForm, FREE_FORM_VERSION } from '@/lib/vendorForm'

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      name, developer, website_url, pricing_url, logo_url, short_description,
      primary_category, pricing_model, starting_price, customer_segment, submitter_email,
      mcp_claim, mcp_docs_url, notes, interested_in_ads, selected_tier
    } = body
    // Vendor research pointers, preserved for the editorial audit. PRIVATE: they
    // go to the admin email and the agent_intake table (service role only), and
    // are NEVER stored on the agents row, whose columns are publicly readable
    // once a listing is live (2026-12-10). The variable keeps its old name
    // because the emails below read it.
    const long_description = [
      mcp_claim ? 'Vendor MCP claim: ' + mcp_claim + (mcp_docs_url ? ' (docs: ' + mcp_docs_url + ')' : '') + '.' : '',
      notes ? 'Vendor notes: ' + notes : '',
    ].filter(Boolean).join(' ') || null

    // A FREE listing (2026-12-10, Heather) is a full listing built from what the
    // vendor supplies. lib/vendorForm checks every field and returns the values
    // in the shape the database stores; anything it refuses stops here.
    const isFreeTier = selected_tier !== 'review' && selected_tier !== 'managed'
    const free = isFreeTier ? validateFreeForm(body) : null
    if (free && !free.ok) {
      return NextResponse.json({ error: free.error }, { status: 400 })
    }
    const c = free && free.ok ? free.clean : null
    const freeColumns = c ? {
      developer: c.developer, website_url: c.website_url, pricing_url: c.pricing_url, logo_url: c.logo_url || null,
      agent_type: c.agent_type, capability_tags: c.capability_tags, use_cases: c.use_cases,
      customer_segment: c.customer_segment, best_for: c.best_for,
      starting_price: c.starting_price, price_currency: c.price_currency, billing_period: c.billing_period,
      deployment_method: c.deployment_method, deployment_difficulty: c.deployment_difficulty,
      // The MCP and integration answers are unchecked claims: they are kept in
      // vendor_sources.claims, and these two public columns stay empty until a claim is confirmed.
      integrations: [], mcp_status: null, human_in_loop: c.human_in_loop,
      security_certifications: c.security_certifications, data_training: c.data_training, contract_type: c.contract_type,
      vendor_about: c.vendor_about, vendor_sources: c.vendor_sources, vendor_supplied: true,
    } : {}
    const dev: string = typeof developer === 'string' ? developer.trim() : ''
    if (!name?.trim() || !short_description?.trim() || !primary_category || !pricing_model) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    if (!isFreeTier && (!dev || !customer_segment)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const urlRegex = /^https?:\/\/.+\..+/
    if (!website_url?.trim() || !urlRegex.test(website_url.trim())) {
      return NextResponse.json({ error: 'A valid website URL is required' }, { status: 400 })
    }
    if (pricing_url?.trim() && !urlRegex.test(pricing_url.trim())) {
      return NextResponse.json({ error: 'Pricing page URL must be a valid link' }, { status: 400 })
    }
    const desc = short_description.trim()
    if (desc.length < 120 || desc.length > 220) {
      return NextResponse.json({ error: 'Description must be 120 to 220 characters' }, { status: 400 })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!submitter_email || !emailRegex.test(submitter_email)) {
      return NextResponse.json({ error: 'Valid contact email required' }, { status: 400 })
    }

    const supabase = createServiceClient()

    // Spam screen: log auto-rejects to rejected_submissions, then drop (no agents row, no email).
    const screen = screenSubmission({
      websiteUrl: website_url,
      contactEmail: submitter_email,
      text: [short_description, long_description, c?.vendor_about, ...(c?.use_cases ?? [])].filter(Boolean).join(' '),
    })
    if (screen.action === 'auto_reject') {
      try {
        await supabase.from('rejected_submissions').insert({
          name: name?.trim() || null,
          developer: dev || null,
          website_url: website_url?.trim() || null,
          short_description: short_description?.trim() || null,
          long_description: long_description?.trim() || null,
          primary_category: primary_category || null,
          pricing_model: pricing_model || null,
          starting_price: starting_price ? parseFloat(starting_price) : null,
          customer_segment: customer_segment || null,
          submitter_email: submitter_email.trim().toLowerCase(),
          reason: screen.reason,
          raw_payload: body,
        })
      } catch (logErr) {
        console.error('Failed to log rejected submission:', logErr)
      }
      console.log('Submission auto-rejected:', screen.reason, '| from:', submitter_email)
      return NextResponse.json({ success: true })
    }

    // Spam screen: quarantine borderline cases — log + notify, but do NOT queue.
    if (screen.action === 'quarantine') {
      try {
        await supabase.from('rejected_submissions').insert({
          name: name?.trim() || null,
          developer: dev || null,
          website_url: website_url?.trim() || null,
          short_description: short_description?.trim() || null,
          long_description: long_description?.trim() || null,
          primary_category: primary_category || null,
          pricing_model: pricing_model || null,
          starting_price: starting_price ? parseFloat(starting_price) : null,
          customer_segment: customer_segment || null,
          submitter_email: submitter_email.trim().toLowerCase(),
          reason: 'QUARANTINED: ' + screen.flags.join('; '),
          raw_payload: body,
        })
      } catch (logErr) {
        console.error('Failed to log quarantined submission:', logErr)
      }

      try {
        const { Resend } = await import('resend')
        const resend = new Resend(process.env.RESEND_API_KEY)
        const safe = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')
        await resend.emails.send({
          from: 'The AI Agent Index <hello@theaiagentindex.com>',
          to: 'hello@theaiagentindex.com',
          subject: `⚠️ Flagged submission needs review: ${name.trim()}`,
          html: `
            <div style="font-family:system-ui,sans-serif;max-width:600px">
              <div style="background:#FEF2F2;border:2px solid #EF4444;border-radius:8px;padding:12px 16px;margin:12px 0">
                <p style="margin:0;font-size:14px;font-weight:700;color:#B91C1C">⚠️ Auto-quarantined — NOT added to the pending queue.</p>
                <p style="margin:8px 0 0;font-size:13px;color:#7F1D1D">Do not open the website link. Review below and only add it manually if it is clearly legitimate.</p>
              </div>
              <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:8px;padding:16px;margin:12px 0;font-size:14px;color:#111827">
                <p style="margin:0 0 8px"><strong>Why flagged:</strong> ${safe(screen.flags.join('; '))}</p>
                <p style="margin:0 0 4px"><strong>Name:</strong> ${safe(name.trim())} · by ${safe(dev || 'company not given')}</p>
                <p style="margin:0 0 4px"><strong>Website (not linked):</strong> ${website_url?.trim() ? safe(website_url.trim()) : 'Not provided'}</p>
                <p style="margin:0 0 4px"><strong>Contact:</strong> ${safe(submitter_email)}</p>
                <p style="margin:0"><strong>Short description:</strong> ${safe(short_description.trim())}</p>
              </div>
              <p style="color:#9CA3AF;font-size:12px">— The AI Agent Index spam screen</p>
            </div>
          `,
        })
      } catch (emailErr) {
        console.error('Failed to send quarantine notification email:', emailErr)
      }

      console.log('Submission quarantined:', screen.flags.join('; '), '| from:', submitter_email)
      return NextResponse.json({ success: true })
    }

    let slug = slugify(name)
    const { data: existing } = await supabase.from('agents').select('slug').eq('slug', slug).single()
    if (existing) slug = slug + '-' + Date.now().toString().slice(-4)

      // search_text is public once the listing is live: no intake notes in it.
      const searchText = [name, dev, short_description, c?.best_for, ...(c?.use_cases ?? []), ...(c?.capability_tags ?? []), ...(c?.integrations ?? []), c?.vendor_about].filter(Boolean).join(' ')

      // The tier arrives from the browser and lands in a CHECK-constrained column.
      // Anything unrecognized becomes 'self' so a malformed value can never throw
      // away a real submission. 'legacy' is deliberately not settable here: it
      // belongs to the one grandfathered Vendor Managed customer and is set by hand.
      // 'managed' was the retired $99 tier (2026-09-25); since 2026-11-09 it is the
      // $129/month Upgraded Listing chosen on /submit.
      const safeTier = ['self', 'review', 'managed'].includes(selected_tier) ? selected_tier : 'self'

    const { data: inserted, error } = await supabase.from('agents').insert({
      name: name.trim(),
      slug,
      developer: dev || null,
      website_url: website_url.trim(),
      pricing_url: pricing_url?.trim() || null,
      logo_url: logo_url?.trim() || null,
      short_description: short_description.trim(),
      long_description: null,
      primary_category,
      pricing_model,
      starting_price: starting_price ? parseFloat(starting_price) : null,
      // A one-time price is not monthly (added 2026-11-22). billing_period is
      // otherwise left unset at submission and decided at the editorial check.
      ...(pricing_model === 'one-time' ? { billing_period: 'one-time' } : {}),
      customer_segment: customer_segment || null,
      submitter_email: submitter_email.trim().toLowerCase(),
      industry_tags: [],
      capability_tags: [],
      is_active: false,
      is_featured: false,
      is_verified: false,
      rating_avg: 0,
      rating_count: 0,
      editorial_rating: null,
      search_text: searchText,
      submitted_tier: safeTier,
      ...freeColumns,
    }).select('id').single()

    if (error) throw error

    // Private intake record. A failure here must never lose the submission.
    try {
      await supabase.from('agent_intake').insert({
        agent_id: inserted.id,
        mcp_claim: mcp_claim || null,
        mcp_docs_url: mcp_docs_url?.trim() || null,
        notes: notes?.trim() || null,
        form_version: c ? FREE_FORM_VERSION : 'paid-v1',
        raw_payload: { ...body, submitter_email: undefined },
      })
    } catch (intakeErr) {
      console.error('Failed to store the intake record:', intakeErr)
    }

    // Free-queue estimate for THIS submitter, read after their row exists, so
    // the count includes them (ruled 2026-09-27: estimate only, never a position).
    let waitWeeks: number | null = null
    if (safeTier === 'self') {
      const { freeQueueWeeks } = await import('@/lib/freeQueue')
      waitWeeks = await freeQueueWeeks(true)
    }

    try {
      const { Resend } = await import('resend')
      const resend = new Resend(process.env.RESEND_API_KEY)

      const domain = website_url?.trim() ? website_url.trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] : null
      const pricingDisplay = starting_price ? (pricing_model === 'one-time' ? `one-time — $${starting_price} paid once` : `${pricing_model} — $${starting_price}/mo`) : pricing_model
      const categoryDisplay = categoryShort(primary_category)

      await resend.emails.send({
        from: 'The AI Agent Index <hello@theaiagentindex.com>',
        to: 'hello@theaiagentindex.com',
        subject: `${selected_tier === 'managed' ? '[$129 FEATURED] ' : selected_tier === 'review' ? '[$39 REVIEW] ' : '[FREE] '}New agent submission: ${name.trim()}${interested_in_ads ? ' ⭐ WANTS ADS' : ''}`,
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:600px">
            <p style="font-size:15px;color:#111827">A new agent has been submitted and is pending your approval.</p>
            <div style="background:${selected_tier === 'self' ? '#F3F4F6' : '#EFF6FF'};border:2px solid ${selected_tier === 'self' ? '#D1D5DB' : '#2563EB'};border-radius:8px;padding:12px 16px;margin:12px 0">
              <p style="margin:0;font-size:14px;font-weight:700;color:${selected_tier === 'self' ? '#374151' : '#1E40AF'}">Tier chosen: ${selected_tier === 'managed' ? 'Upgraded Listing, $129/month - live in 3 business days, then the 14-day cohort' : selected_tier === 'review' ? 'Editorial Review, $39 one-time - live in 3 business days' : 'Self-managed, free - no timeline promised'}</p>
              ${selected_tier === 'self' ? '' : '<p style="margin:8px 0 0;font-size:13px;color:#1E3A5F">Check Stripe for a payment carrying this agent name before starting the clock.</p>'}
            </div>
            ${interested_in_ads ? `
              <div style="background:#FFFBEB;border:2px solid #F59E0B;border-radius:8px;padding:12px 16px;margin:12px 0">
                <p style="margin:0;font-size:14px;font-weight:700;color:#D97706">⭐ This vendor is interested in advertising options (Upgraded Listing, Sponsored Placement, Comparison Ads)</p>
              </div>
              ` : ''}

            <div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:8px;padding:20px;margin:16px 0">
              <h2 style="margin:0 0 4px;font-size:18px;color:#111827">${name.trim()}</h2>
              <p style="margin:0 0 12px;font-size:13px;color:#6B7280">${dev ? 'by ' + dev : 'company not given (free short form)'}${domain ? ' · ' + domain : ''}</p>

              <table style="border-collapse:collapse;width:100%;font-size:14px">
                <tr style="border-bottom:1px solid #F3F4F6">
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF;width:120px">Category</td>
                  <td style="padding:8px 0;color:#111827;text-transform:capitalize">${categoryDisplay}</td>
                </tr>
                <tr style="border-bottom:1px solid #F3F4F6">
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF">Pricing</td>
                  <td style="padding:8px 0;color:#111827">${pricingDisplay}</td>
                </tr>
                <tr style="border-bottom:1px solid #F3F4F6">
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF">Segment</td>
                  <td style="padding:8px 0;color:#111827">${customer_segment || 'Not asked (free short form)'}</td>
                </tr>
                <tr style="border-bottom:1px solid #F3F4F6">
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF">Website</td>
                  <td style="padding:8px 0">${website_url?.trim() ? '<a href="' + website_url.trim() + '" style="color:#2563EB">' + website_url.trim() + '</a>' : '<span style="color:#9CA3AF">Not provided</span>'}</td>
                </tr>
                <tr style="border-bottom:1px solid #F3F4F6">
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF">Pricing page</td>
                  <td style="padding:8px 0">${pricing_url?.trim() ? '<a href="' + pricing_url.trim() + '" style="color:#2563EB">' + pricing_url.trim() + '</a>' : '<span style="color:#9CA3AF">Not provided</span>'}</td>
                </tr>
                <tr style="border-bottom:1px solid #F3F4F6">
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF">MCP claim</td>
                  <td style="padding:8px 0;color:#111827">${mcp_claim ? mcp_claim + (mcp_docs_url?.trim() ? ' · <a href="' + mcp_docs_url.trim() + '" style="color:#2563EB">docs</a>' : '') : '<span style="color:#9CA3AF">Not stated</span>'}</td>
                </tr>
                <tr>
                  <td style="padding:8px 12px 8px 0;color:#9CA3AF">Contact</td>
                  <td style="padding:8px 0"><a href="mailto:${submitter_email}" style="color:#2563EB">${submitter_email}</a></td>
                </tr>
              </table>
            </div>

            <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:16px;margin:16px 0">
              <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#92400E;text-transform:uppercase;letter-spacing:0.05em">Short Description</p>
              <p style="margin:0;font-size:14px;color:#374151;line-height:1.5">${short_description.trim()}</p>
            </div>

            ${long_description?.trim() ? `
            <div style="background:white;border:1px solid #E5E7EB;border-radius:8px;padding:16px;margin:16px 0">
              <p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#9CA3AF;text-transform:uppercase;letter-spacing:0.05em">Detailed Description</p>
              <p style="margin:0;font-size:14px;color:#374151;line-height:1.6">${long_description.trim()}</p>
            </div>
            ` : ''}

            <div style="margin:20px 0">
              <a href="https://theaiagentindex.com/admin/reviews" style="display:inline-block;background:#2563EB;color:white;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px">Review in Admin →</a>
              <a href="${website_url?.trim() || '#'}" style="display:inline-block;background:#F3F4F6;color:#374151;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px;margin-left:8px">Visit Website →</a>
            </div>

            <p style="color:#9CA3AF;font-size:12px;margin-top:16px">— The AI Agent Index</p>
          </div>
        `,
      })
    } catch (emailErr) {
      console.error('Failed to send admin notification email:', emailErr)
    }

    // Confirmation to the vendor. This is transactional - the receipt for an
    // action they just took - and it is the first place the tier promise is
    // restated back to them. Sender identity and a contact address are included
    // because this is a commercial message sent from Canada. Payment links are
    // imported from lib/vendorPlans, never hardcoded here.
    try {
      const { Resend } = await import('resend')
      const { EDITORIAL_REVIEW_PAYMENT_LINK, FEATURED_PAYMENT_LINK } = await import('@/lib/vendorPlans')
      const resendVendor = new Resend(process.env.RESEND_API_KEY)
      const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      const button = (href: string, label: string) =>
        '<p style="margin:16px 0"><a href="' + href + '" style="display:inline-block;background:#2563EB;color:#ffffff;padding:11px 20px;border-radius:6px;text-decoration:none;font-weight:600;font-size:14px">' + label + '</a></p>'
 
      let tierLine = 'Self-managed - free'
      let nextSteps = ''
 
      if (selected_tier === 'managed') {
        tierLine = 'Upgraded Listing - $129 a month'
        nextSteps =
          '<p style="margin:0 0 12px;font-size:14px;color:#374151;line-height:1.6">Once payment clears, your listing goes live within <strong>3 business days</strong>, fully audited against your live sources, and is then re-audited every 14 days. You also get a stats dashboard for it, with an email every two weeks.</p>' +
          '<p style="margin:0 0 12px;font-size:14px;color:#374151;line-height:1.6">If you paid on the checkout page that opened after you submitted, you are all set and there is nothing more to do. We will email you when your listing is live.</p>' +
          '<p style="margin:0 0 12px;font-size:13px;color:#6B7280;line-height:1.6">If checkout did not finish, you can <a href="' + FEATURED_PAYMENT_LINK + '" style="color:#2563EB">complete payment here</a>.</p>' +
          '<p style="margin:0;font-size:13px;color:#6B7280;line-height:1.6">Cancel anytime. If your agent does not qualify for the index we refund your first payment in full and cancel the subscription.</p>'
      } else if (selected_tier === 'review') {
        tierLine = 'Editorial Review - $39 one-time'
        nextSteps =
          '<p style="margin:0 0 12px;font-size:14px;color:#374151;line-height:1.6">Once payment clears, your listing goes live within <strong>3 business days</strong>, fully audited against your live sources.</p>' +
          '<p style="margin:0 0 12px;font-size:14px;color:#374151;line-height:1.6">If you paid on the checkout page that opened after you submitted, you are all set and there is nothing more to do. We will email you when your listing is live.</p>' +
          '<p style="margin:0 0 12px;font-size:13px;color:#6B7280;line-height:1.6">If checkout did not finish, you can <a href="' + EDITORIAL_REVIEW_PAYMENT_LINK + '" style="color:#2563EB">complete payment here</a>.</p>' +
          '<p style="margin:0;font-size:13px;color:#6B7280;line-height:1.6">Paid up front and refunded in full, automatically, if your agent does not qualify. Once your listing is live the payment is final.</p>'
      } else {
        // 2026-11-25 (Heather): no week count and no $129 pitch to a free submitter.
        nextSteps =
          '<p style="margin:0 0 12px;font-size:14px;color:#374151;line-height:1.6">Your free submission is saved. We review free submissions as we reach them. There is no set date, and not every submission is listed. If yours qualifies, we publish the details you supplied as you wrote them, marked as supplied by the vendor and not audited, and email you the day it goes live. A free listing does not link to your site. If you have not heard from us, it is either still waiting or was not a fit.</p>' +
          '<p style="margin:0 0 12px;font-size:14px;color:#374151;line-height:1.6">If you would rather have the audited listing, a one-time Editorial Review is $39 and gets you live within 3 business days, with a link to your site. Our editors research and write it from your own site. Use the same agent name at checkout so we can match it.</p>' +
          button(EDITORIAL_REVIEW_PAYMENT_LINK, 'Get the Editorial Review: $39') +
          '<p style="margin:0;font-size:13px;color:#6B7280;line-height:1.6">Refunded in full if your agent does not qualify. Your free submission stands either way.</p>'
      }
 
      await resendVendor.emails.send({
        from: 'The AI Agent Index <hello@theaiagentindex.com>',
        to: submitter_email.trim().toLowerCase(),
        subject: 'We received your submission: ' + name.trim(),
        html:
          '<div style="font-family:system-ui,sans-serif;max-width:600px;color:#111827">' +
            '<p style="font-size:15px;line-height:1.6">Thanks for submitting <strong>' + esc(name.trim()) + '</strong> to The AI Agent Index.</p>' +
            '<p style="font-size:14px;color:#6B7280;line-height:1.6">' + (isFreeTier ? 'A free listing shows the details you supplied, marked as not audited. Audited listings are researched and written by our editorial team.' : 'Our editorial team researches and writes every audited listing independently. What you told us guides that research rather than being published as you wrote it.') + '</p>' +
            '<div style="background:#F9FAFB;border:1px solid #E5E7EB;border-radius:8px;padding:16px 20px;margin:20px 0">' +
              '<p style="margin:0 0 4px;font-size:12px;font-weight:700;color:#9CA3AF;text-transform:uppercase;letter-spacing:0.05em">You chose</p>' +
              '<p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#111827">' + esc(tierLine) + '</p>' +
              nextSteps +
            '</div>' +
            '<p style="font-size:13px;color:#6B7280;line-height:1.6">Ratings and rankings are the one thing money never touches. Those are earned, and we do not sell them.</p>' +
            '<p style="font-size:12px;color:#9CA3AF;line-height:1.6;margin-top:24px">The AI Agent Index &middot; theaiagentindex.com<br>Questions? Reply to this email, or write to hello@theaiagentindex.com</p>' +
          '</div>',
      })
    } catch (emailErr) {
      console.error('Failed to send vendor confirmation email:', emailErr)
    }
 
    return NextResponse.json({ success: true, slug, waitWeeks })
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? 'Submission failed' }, { status: 500 })
  }
}
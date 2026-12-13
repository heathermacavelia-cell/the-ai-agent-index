import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { TEST_ADDRESS, buildStatsEmail, planRun } from '@/lib/vendorStatsEmail'
import { AGENCY_STATS_TEST_ADDRESS, SITE_URL as AGENCY_SITE_URL, buildAgencyStatsEmail, planAgencyRun } from '@/lib/agencyStats'

// Admin only (/admin/stats-email).
//   action 'plan' - who would get a vendor stats email if the daily run
//                   happened right now. Sends nothing.
//   action 'test' - sends ONE listing's email to hello@theaiagentindex.com.
//                   The address is fixed in the code: this route cannot email
//                   a vendor, and it does not mark anything as sent.
//   action 'agency-plan' / 'agency-test' - the same two for the monthly AGENCY
//                   stats email (lib/agencyStats.ts, 2026-12-13). The test goes to
//                   hello@ only, and its links open on the site it was sent from,
//                   so a test from a preview build opens the preview build's page.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  if (req.headers.get('x-admin-password') !== process.env.ADMIN_PASSWORD || !process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const body = await req.json()
    const supabase = createServiceClient()

    if (body?.action === 'plan') {
      const plan = await planRun(supabase, Date.now())
      return NextResponse.json({
        enabled: process.env.VENDOR_STATS_EMAIL_ENABLED === 'true',
        through: plan.through,
        stale: plan.stale,
        weekday: plan.weekday,
        biweekly: plan.due.filter((d) => d.kind === 'biweekly').map((d) => d.listing.name),
        monthly: plan.due.filter((d) => d.kind === 'monthly').length,
        skipped: plan.skipped,
      })
    }

    if (body?.action === 'test') {
      const slug = typeof body?.slug === 'string' ? body.slug.toLowerCase().trim() : ''
      if (!/^[a-z0-9-]{1,100}$/.test(slug)) return NextResponse.json({ error: 'Enter the listing slug, for example noded' }, { status: 400 })
      if (!process.env.MAILING_ADDRESS) return NextResponse.json({ error: 'MAILING_ADDRESS is not set' }, { status: 500 })
      const plan = await planRun(supabase, Date.now(), slug)
      const d = plan.due[0]
      if (!d) {
        const why = Object.keys(plan.skipped)[0]
        return NextResponse.json({ error: why ? 'No email for this listing: ' + why + '.' : 'No approved claim on that listing.' }, { status: 404 })
      }
      const { subject, html } = buildStatsEmail(d, plan.medians)
      const resend = new Resend(process.env.RESEND_API_KEY)
      const { error } = await resend.emails.send({
        from: 'The AI Agent Index <hello@theaiagentindex.com>',
        to: TEST_ADDRESS,
        replyTo: 'hello@theaiagentindex.com',
        subject: '[TEST] ' + subject,
        html,
      })
      if (error) return NextResponse.json({ error: 'Resend refused it: ' + error.message }, { status: 500 })
      return NextResponse.json({ sent_to: TEST_ADDRESS, kind: d.kind, listing: d.listing.name, through: plan.through, stale: plan.stale })
    }

    if (body?.action === 'agency-plan') {
      const plan = await planAgencyRun(supabase, Date.now())
      return NextResponse.json({
        enabled: process.env.AGENCY_STATS_EMAIL_ENABLED === 'true',
        weekday: plan.weekday,
        full: plan.due.filter((d) => d.kind === 'full').map((d) => d.agency.name + ' (' + d.numbers.aiReads + ' AI reads)'),
        teaser: plan.due.filter((d) => d.kind === 'teaser').map((d) => d.agency.name + ' (' + d.numbers.aiReads + ' AI reads, ' + d.numbers.systems.length + ' systems)'),
        skipped: plan.skipped,
      })
    }

    if (body?.action === 'agency-test') {
      const slug = typeof body?.slug === 'string' ? body.slug.toLowerCase().trim() : ''
      if (!/^[a-z0-9-]{1,100}$/.test(slug)) return NextResponse.json({ error: 'Enter the agency slug, for example ez-ai' }, { status: 400 })
      if (!process.env.MAILING_ADDRESS) return NextResponse.json({ error: 'MAILING_ADDRESS is not set' }, { status: 500 })
      const now = Date.now()
      const plan = await planAgencyRun(supabase, now, slug)
      const d = plan.due[0]
      if (!d) {
        const why = Object.keys(plan.skipped)[0]
        return NextResponse.json({ error: why ? 'No email for this agency: ' + why + '.' : 'No live agency with that slug.' }, { status: 404 })
      }
      const host = (req.headers.get('host') ?? '').toLowerCase()
      const base = host && host.replace(/^www\./, '') !== 'theaiagentindex.com' ? 'https://' + host : AGENCY_SITE_URL
      const { subject, html } = buildAgencyStatsEmail(d, now, base)
      const resend = new Resend(process.env.RESEND_API_KEY)
      const { error } = await resend.emails.send({
        from: 'The AI Agent Index <hello@theaiagentindex.com>',
        to: AGENCY_STATS_TEST_ADDRESS,
        replyTo: 'hello@theaiagentindex.com',
        subject: '[TEST] ' + subject,
        html,
      })
      if (error) return NextResponse.json({ error: 'Resend refused it: ' + error.message }, { status: 500 })
      return NextResponse.json({ sent_to: AGENCY_STATS_TEST_ADDRESS, kind: d.kind, agency: d.agency.name, reads: d.numbers.aiReads })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Failed' }, { status: 500 })
  }
}

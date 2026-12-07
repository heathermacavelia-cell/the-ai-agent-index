import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { TEST_ADDRESS, buildStatsEmail, planRun } from '@/lib/vendorStatsEmail'

// Admin only (/admin/stats-email).
//   action 'plan' - who would get a vendor stats email if the daily run
//                   happened right now. Sends nothing.
//   action 'test' - sends ONE listing's email to hello@theaiagentindex.com.
//                   The address is fixed in the code: this route cannot email
//                   a vendor, and it does not mark anything as sent.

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

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? 'Failed' }, { status: 500 })
  }
}

import { createServiceClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { buildStatsEmail, planRun } from '@/lib/vendorStatsEmail'

// Daily: send the vendor stats emails that are due (lib/vendorStatsEmail.ts).
// Weekly emails go on Mondays, monthly teasers Monday to Thursday, at most
// MAX_PER_RUN a day, so the first month's teasers spread over a week.
//
// OFF until Heather sets VENDOR_STATS_EMAIL_ENABLED=true in Vercel. Until then
// this route sends nothing, whatever the day.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_PER_RUN = 40 // small daily batches protect the sending domain
const PAUSE_MS = 600 // stays under Resend's request rate limit

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  if (process.env.VENDOR_STATS_EMAIL_ENABLED !== 'true') {
    return NextResponse.json({ skipped: 'VENDOR_STATS_EMAIL_ENABLED is not true' })
  }
  // Canadian commercial email needs a mailing address (see queue-reminders).
  if (!process.env.MAILING_ADDRESS) {
    return NextResponse.json({ error: 'MAILING_ADDRESS is not set' }, { status: 500 })
  }

  try {
    const supabase = createServiceClient()
    const plan = await planRun(supabase, Date.now())
    if (plan.stale) {
      // Last night's summary did not run. Old numbers are worse than no email:
      // send nothing today and try again tomorrow.
      console.error('vendor stats email: summary table ends at ' + plan.through + ', nothing sent')
      return NextResponse.json({ error: 'summary table is behind', through: plan.through }, { status: 500 })
    }

    const resend = new Resend(process.env.RESEND_API_KEY)
    let sent = 0
    const failed: string[] = []
    for (const d of plan.due.slice(0, MAX_PER_RUN)) {
      const { subject, html, unsub } = buildStatsEmail(d, plan.medians)
      const { error } = await resend.emails.send({
        from: 'The AI Agent Index <hello@theaiagentindex.com>',
        to: d.claim.claimant_email,
        replyTo: 'hello@theaiagentindex.com',
        subject,
        html,
        headers: {
          'List-Unsubscribe': `<${unsub}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      })
      if (error) {
        failed.push(d.listing.slug)
      } else {
        // Stamped only after a successful send, so a failure retries tomorrow.
        await supabase.from('agent_claims').update({ stats_last_sent_at: new Date().toISOString() }).eq('id', d.claim.id)
        sent++
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
    }

    return NextResponse.json({
      sent, failed, due: plan.due.length, waiting: Math.max(0, plan.due.length - MAX_PER_RUN),
      through: plan.through, skipped: plan.skipped,
    })
  } catch (err: any) {
    console.error('vendor stats email failed:', err?.message)
    return NextResponse.json({ error: err?.message ?? 'Stats email run failed' }, { status: 500 })
  }
}

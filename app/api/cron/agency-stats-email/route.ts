import { createServiceClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { AGENCY_STATS_TEST_ADDRESS, buildAgencyStatsEmail, planAgencyRun } from '@/lib/agencyStats'

// DAILY: the monthly agency stats emails that are due (lib/agencyStats.ts).
// Verified agencies get the full numbers; a free listing gets the teaser only
// when it clears the bar (30 days live, 25 AI reads, 3 AI systems). Sent Monday
// to Thursday, never sooner than 27 days after the last one, at most MAX_PER_RUN
// a day.
//
// OFF until AGENCY_STATS_EMAIL_ENABLED=true is set in Vercel. Add ?dry=1 to see
// who a run would email, with their numbers, without sending or saving anything
// (dry works while sending is off).

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const MAX_PER_RUN = 40 // small daily batches protect the sending domain
const PAUSE_MS = 600 // stays under Resend's request rate limit

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const dry = new URL(req.url).searchParams.get('dry') === '1'
  if (!dry && process.env.AGENCY_STATS_EMAIL_ENABLED !== 'true') {
    return NextResponse.json({ skipped: 'AGENCY_STATS_EMAIL_ENABLED is not true' })
  }
  // Canadian commercial email needs a mailing address (see queue-reminders).
  if (!process.env.MAILING_ADDRESS) {
    return NextResponse.json({ error: 'MAILING_ADDRESS is not set' }, { status: 500 })
  }

  try {
    const supabase = createServiceClient()
    const now = Date.now()
    const plan = await planAgencyRun(supabase, now)
    const summary = plan.due.map((d) => d.agency.slug + ' (' + d.kind + ', ' + d.numbers.aiReads + ' reads)')
    if (dry) return NextResponse.json({ dry, weekday: plan.weekday, due: summary, skipped: plan.skipped })

    // A preview build shares the live database: every email it sends goes to hello@ instead.
    // The scheduled run does NOT arrive on theaiagentindex.com (2026-12-14: the first run saw
    // another host, so every email went to hello@ as a test). Ask Vercel which build this is instead.
    const live = process.env.VERCEL_ENV === 'production'
    const resend = new Resend(process.env.RESEND_API_KEY)
    let sent = 0
    const failed: string[] = []
    for (const d of plan.due.slice(0, MAX_PER_RUN)) {
      const { subject, html, unsub } = buildAgencyStatsEmail(d, now)
      const { error } = await resend.emails.send({
        from: 'The AI Agent Index <hello@theaiagentindex.com>',
        to: live ? d.to : AGENCY_STATS_TEST_ADDRESS,
        replyTo: 'hello@theaiagentindex.com',
        subject: live ? subject : '[PREVIEW TEST] ' + subject,
        html,
        headers: {
          'List-Unsubscribe': `<${unsub}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      })
      if (error) {
        failed.push(d.agency.slug)
      } else {
        // Stamped only after a successful send from the live site, so a failure retries tomorrow.
        if (live) await supabase.from('agency_stats_emails').upsert({ agency_id: d.agency.id, last_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { onConflict: 'agency_id' })
        sent++
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
    }
    return NextResponse.json({ sent, failed, due: plan.due.length, waiting: Math.max(0, plan.due.length - MAX_PER_RUN), skipped: plan.skipped })
  } catch (err: any) {
    console.error('agency stats email failed:', err?.message)
    return NextResponse.json({ error: err?.message ?? 'Agency stats email run failed' }, { status: 500 })
  }
}

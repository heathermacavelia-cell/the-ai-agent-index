// DAILY: invites the older free listings to fill in their missing details
// (Heather 2026-12-10). One email per vendor address in small batches, one
// reminder after 14 days, then nothing more. Skipped: anyone who opted out of
// our emails, anyone who already sent the form, and listings with no blanks.
// OFF until COMPLETE_LISTING_ENABLED=true is set in Vercel.
// Add ?dry=1 to see what a run would send without sending anything.
import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createServiceClient } from '@/lib/supabase'
import { loadAgentContacts } from '@/lib/privateContacts'
import { isRelayAddress } from '@/lib/queueReminders'
import { COMPLETE_ROW_COLUMNS, missingFields, type CompleteRow } from '@/lib/completeForm'
import { REMINDER_AFTER_DAYS, buildInvite, buildReminder, worthAsking, type InviteListing } from '@/lib/completeListing'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const DAY = 86400000
const MAX_PER_RUN = 20 // small daily batches protect the sending domain
const PAUSE_MS = 600

type Row = CompleteRow & { id: string; slug: string; name: string; queue_emails_opt_out: boolean; link_outreach_opt_out: boolean; contact_email: string | null; submitter_email: string | null }

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  const dry = new URL(req.url).searchParams.get('dry') === '1'
  if (!dry && process.env.COMPLETE_LISTING_ENABLED !== 'true') {
    return NextResponse.json({ skipped: 'COMPLETE_LISTING_ENABLED is not true' })
  }
  if (!process.env.MAILING_ADDRESS) {
    return NextResponse.json({ error: 'MAILING_ADDRESS is not set' }, { status: 500 })
  }

  const supabase = createServiceClient()
  const now = Date.now()
  const { data, error } = await supabase
    .from('agents')
    .select('id, slug, name, queue_emails_opt_out, link_outreach_opt_out, contact_email, submitter_email, ' + COMPLETE_ROW_COLUMNS)
    .eq('is_active', true)
    .is('last_verified_at', null)
    .eq('vendor_supplied', false)
    .limit(2000)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const rows = (data ?? []) as unknown as Row[]
  const contacts = await loadAgentContacts(supabase)
  const { data: inviteRows, error: inviteError } = await supabase.from('agent_completion_invites').select('agent_id, sent_at, reminder_sent_at')
  const { data: requestRows, error: requestError } = await supabase.from('agent_completion_requests').select('agent_id')
  // Without these two tables we cannot tell who was already written to: send nothing.
  if (inviteError || requestError) return NextResponse.json({ error: 'completion tables are not readable' }, { status: 500 })
  const invites = new Map((inviteRows ?? []).map((i) => [i.agent_id as string, i]))
  const answered = new Set((requestRows ?? []).map((r) => r.agent_id as string))

  // Group by vendor address: one email per address, never one per listing.
  const byEmail = new Map<string, { row: Row; listing: InviteListing }[]>()
  for (const a of rows) {
    if (a.queue_emails_opt_out || a.link_outreach_opt_out) continue
    if (answered.has(a.id)) continue
    const missing = missingFields(a)
    if (!worthAsking(missing)) continue
    const priv = contacts.get(a.id)
    const email = String(a.contact_email || priv?.contact_email || a.submitter_email || priv?.submitter_email || '').trim().toLowerCase()
    if (!email || !email.includes('@') || isRelayAddress(email)) continue
    byEmail.set(email, [...(byEmail.get(email) ?? []), { row: a, listing: { slug: a.slug, name: a.name, missing } }])
  }

  const reminders: [string, { row: Row; listing: InviteListing }[]][] = []
  const firsts: [string, { row: Row; listing: InviteListing }[]][] = []
  for (const entry of Array.from(byEmail.entries())) {
    const group = entry[1]
    const inv = group.map((g) => invites.get(g.row.id)).filter(Boolean)
    if (inv.some((i) => i!.reminder_sent_at)) continue // the conversation is finished
    const sent = inv.map((i) => i!.sent_at as string | null).filter(Boolean).sort()[0]
    if (sent) {
      if (now - Date.parse(sent) >= REMINDER_AFTER_DAYS * DAY) reminders.push(entry)
    } else {
      firsts.push(entry)
    }
  }
  firsts.sort((a, b) => a[1][0].row.slug.localeCompare(b[1][0].row.slug))
  const queue = [...reminders.map((x) => ({ kind: 'reminder' as const, x })), ...firsts.map((x) => ({ kind: 'first' as const, x }))]
  const batch = queue.slice(0, MAX_PER_RUN)

  if (dry) {
    return NextResponse.json({
      dry: true, addresses: byEmail.size, firstsWaiting: firsts.length, remindersDue: reminders.length,
      thisRun: batch.map(({ kind, x }) => ({ kind, listings: x[1].map((g) => g.row.slug) })),
    })
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  let sentFirst = 0, sentReminder = 0
  const failed: string[] = []
  for (const { kind, x: [email, group] } of batch) {
    const main = group[0].listing
    const msg = kind === 'first' ? buildInvite(main, group.slice(1).map((g) => g.listing)) : buildReminder(main)
    const { error: sendError } = await resend.emails.send({
      from: 'Heather at The AI Agent Index <hello@theaiagentindex.com>',
      to: email,
      replyTo: 'hello@theaiagentindex.com',
      subject: msg.subject,
      html: msg.html,
      headers: { 'List-Unsubscribe': `<${msg.unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    })
    if (sendError) {
      failed.push(main.slug)
    } else {
      // Stamped only after a successful send, so a failure retries tomorrow.
      const stamp = new Date().toISOString()
      for (const g of group) {
        if (kind === 'first') await supabase.from('agent_completion_invites').upsert({ agent_id: g.row.id, sent_at: stamp }, { onConflict: 'agent_id' })
        else await supabase.from('agent_completion_invites').upsert({ agent_id: g.row.id, sent_at: invites.get(g.row.id)?.sent_at ?? stamp, reminder_sent_at: stamp }, { onConflict: 'agent_id' })
      }
      if (kind === 'first') sentFirst++; else sentReminder++
    }
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
  }
  return NextResponse.json({ sentFirst, sentReminder, failed, firstsWaiting: Math.max(0, firsts.length - sentFirst), addresses: byEmail.size })
}

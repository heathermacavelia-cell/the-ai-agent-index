// ADMIN: 'complete your listing' requests (2026-12-10).
// Approve APPLIES the vendor's answers to the listing (unlike edit requests,
// which are applied by hand): only into fields the row still lacks, each named
// in vendor_sources.fields so the page shows it as "per the vendor". The
// vendor's integrations are stored as a claim and stay off the shared lists.
export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createServiceClient } from '@/lib/supabase'
import { COMPLETE_ROW_COLUMNS, answeredFields, buildCompletionUpdate, missingFields, type CompleteAnswers, type CompleteRow } from '@/lib/completeForm'
import { buildAppliedEmail, buildInvite, isCompletable } from '@/lib/completeListing'
import { VENDOR_FIELD_LABELS } from '@/lib/vendorSupplied'
import { agentEmails } from '@/lib/privateContacts'
import { ADMIN_INBOX } from '@/lib/adminNotify'

type AgentRow = CompleteRow & { id: string; slug: string; name: string; is_active: boolean; last_verified_at: string | null; vendor_supplied: boolean }
const AGENT_COLUMNS = 'id, slug, name, is_active, last_verified_at, vendor_supplied, ' + COMPLETE_ROW_COLUMNS
const authed = (req: NextRequest) => req.headers.get('x-admin-password') === process.env.ADMIN_PASSWORD
const torontoDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date())

export async function GET(req: NextRequest) {
  if (!authed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const supabase = createServiceClient()
  const { data: requests, error } = await supabase
    .from('agent_completion_requests')
    .select('id, agent_id, answers, status, created_at, decided_at')
    .order('created_at', { ascending: false })
    .limit(300)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const ids = Array.from(new Set((requests ?? []).map((r) => r.agent_id)))
  const { data: agents } = ids.length
    ? await supabase.from('agents').select(AGENT_COLUMNS).in('id', ids)
    : { data: [] as unknown[] }
  const byId = new Map(((agents ?? []) as unknown as AgentRow[]).map((a) => [a.id, a]))
  const { data: invites } = await supabase.from('agent_completion_invites').select('agent_id, sent_at, reminder_sent_at')
  const rows = (requests ?? []).map((r) => {
    const a = byId.get(r.agent_id)
    const answers = (r.answers ?? {}) as CompleteAnswers
    // What Approve would write today (a field we filled since the vendor answered is skipped).
    const wouldApply = a && r.status === 'pending' ? (buildCompletionUpdate(a, answers, torontoDay())?.applied ?? []) : []
    return {
      id: r.id, status: r.status, created_at: r.created_at, decided_at: r.decided_at,
      slug: a?.slug ?? null, name: a?.name ?? '(listing removed)',
      audited: !!a?.last_verified_at,
      answers, answered: answeredFields(answers), would_apply: wouldApply,
    }
  })
  return NextResponse.json({
    requests: rows,
    invited: (invites ?? []).filter((i) => i.sent_at).length,
    reminded: (invites ?? []).filter((i) => i.reminder_sent_at).length,
    sending_on: process.env.COMPLETE_LISTING_ENABLED === 'true',
  })
}

export async function POST(req: NextRequest) {
  if (!authed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { id, action, slug } = await req.json()
    const supabase = createServiceClient()
    const resend = new Resend(process.env.RESEND_API_KEY)

    // Sends ONE copy of the invitation for a listing to our own inbox, so the
    // wording can be read before the daily sending is switched on. It marks nothing as sent.
    if (action === 'sample-email') {
      const { data } = await supabase.from('agents').select(AGENT_COLUMNS).eq('slug', String(slug ?? '')).maybeSingle()
      const a = data as unknown as AgentRow | null
      if (!a || !isCompletable(a)) return NextResponse.json({ error: 'That listing does not get this email (not found, audited, or built from the new form).' }, { status: 400 })
      const msg = buildInvite({ slug: a.slug, name: a.name, missing: missingFields(a) }, [])
      const { error } = await resend.emails.send({ from: 'Heather at The AI Agent Index <hello@theaiagentindex.com>', to: ADMIN_INBOX, subject: '[SAMPLE] ' + msg.subject, html: msg.html })
      if (error) return NextResponse.json({ error: 'The sample could not be sent.' }, { status: 500 })
      return NextResponse.json({ success: true })
    }

    if (!id || (action !== 'approve' && action !== 'decline')) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    const { data: request } = await supabase.from('agent_completion_requests').select('id, agent_id, answers, status').eq('id', id).maybeSingle()
    if (!request) return NextResponse.json({ error: 'Request not found' }, { status: 404 })
    if (request.status !== 'pending') return NextResponse.json({ error: 'This request was already handled.' }, { status: 409 })

    if (action === 'decline') {
      await supabase.from('agent_completion_requests').update({ status: 'declined', decided_at: new Date().toISOString() }).eq('id', id)
      return NextResponse.json({ success: true })
    }

    const { data } = await supabase.from('agents').select(AGENT_COLUMNS).eq('id', request.agent_id).maybeSingle()
    const a = data as unknown as AgentRow | null
    if (!a) return NextResponse.json({ error: 'The listing no longer exists.' }, { status: 404 })
    if (!isCompletable(a)) return NextResponse.json({ error: 'This listing has been audited (or is not live) since the vendor answered. Nothing was applied. Decline the request and use the answers at the next audit.' }, { status: 409 })
    const built = buildCompletionUpdate(a, request.answers, torontoDay())
    if (!built) return NextResponse.json({ error: 'Every field the vendor answered is already filled on the listing. Nothing was applied. Decline the request.' }, { status: 409 })

    const { error: writeError } = await supabase.from('agents').update(built.update).eq('id', a.id)
    if (writeError) {
      console.error('[completions] update failed:', writeError)
      return NextResponse.json({ error: 'The listing could not be updated: ' + writeError.message }, { status: 500 })
    }
    await supabase.from('agent_completion_requests').update({ status: 'approved', decided_at: new Date().toISOString() }).eq('id', id)

    // Tell the vendor. A failed email never undoes the approval.
    let emailed = false
    try {
      const emails = await agentEmails(supabase, a.id)
      const to = (emails.contact_email || emails.submitter_email || '').trim()
      if (to) {
        const msg = buildAppliedEmail(a.name, a.slug, built.applied.map((f) => VENDOR_FIELD_LABELS[f] ?? f))
        const { error } = await resend.emails.send({ from: 'Heather at The AI Agent Index <hello@theaiagentindex.com>', to, replyTo: 'hello@theaiagentindex.com', subject: msg.subject, html: msg.html })
        emailed = !error
      }
    } catch (e) {
      console.error('[completions] email failed:', e)
    }
    return NextResponse.json({ success: true, applied: built.applied, emailed })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

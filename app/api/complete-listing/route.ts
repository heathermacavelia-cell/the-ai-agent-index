// Receives a 'complete your listing' form (lib/completeForm). It only stores a
// request: nothing reaches the listing until Approve in /admin/completions.
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import { COMPLETE_ROW_COLUMNS, answeredFields, validateCompletion, type CompleteRow } from '@/lib/completeForm'
import { completeSignature, isCompletable } from '@/lib/completeListing'
import { VENDOR_FIELD_LABELS } from '@/lib/vendorSupplied'
import { notifyAdmin } from '@/lib/adminNotify'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const slug = typeof body?.slug === 'string' ? body.slug : ''
    const token = typeof body?.token === 'string' ? body.token : ''
    if (!slug || !token || token !== completeSignature(slug)) {
      return NextResponse.json({ error: 'This link is not valid. Please use the link in our email.' }, { status: 403 })
    }
    const supabase = createServiceClient()
    const { data: agent } = await supabase
      .from('agents')
      .select('id, slug, name, is_active, last_verified_at, vendor_supplied, ' + COMPLETE_ROW_COLUMNS)
      .eq('slug', slug)
      .maybeSingle()
    const row = agent as unknown as (CompleteRow & { id: string; slug: string; name: string; is_active: boolean; last_verified_at: string | null; vendor_supplied: boolean }) | null
    if (!row || !isCompletable(row)) {
      return NextResponse.json({ error: 'This listing can no longer be completed with this form. Reply to our email and we will help.' }, { status: 409 })
    }
    const check = validateCompletion(body, row)
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 })

    // One waiting request per listing: a second send replaces the first.
    await supabase.from('agent_completion_requests').delete().eq('agent_id', row.id).eq('status', 'pending')
    const { error } = await supabase.from('agent_completion_requests').insert({ agent_id: row.id, answers: check.clean })
    if (error) {
      console.error('[complete-listing] insert failed:', error)
      return NextResponse.json({ error: 'We could not save your answers. Please try again.' }, { status: 500 })
    }
    const fields = answeredFields(check.clean).map((f) => VENDOR_FIELD_LABELS[f] ?? f)
    await notifyAdmin('Listing details sent: ' + row.name, [['Listing', row.name + ' (' + row.slug + ')'], ['Answered', fields.join(', ')]], '/admin/completions', 'A vendor filled in the complete-your-listing form. Nothing is on the listing until you approve it.')
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[complete-listing] failed:', err)
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}

import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { isPayingListing } from '@/lib/vendorStats'
import { FREQUENCIES, Frequency, effectiveFrequency } from '@/lib/vendorStatsEmail'

// The "email me these numbers" switch in the stats panel: every two weeks, monthly or
// off, saved on the vendor's own claim (agent_claims.stats_frequency).
// Either link opens it: the 24-hour login link or the stats-only link. Weekly
// is for paying listings only.

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const slug = typeof body?.agent_slug === 'string' ? body.agent_slug.toLowerCase().trim() : ''
    const token = typeof body?.token === 'string' ? body.token : ''
    const stats = typeof body?.stats === 'string' ? body.stats : ''
    const frequency = body?.frequency as Frequency
    if (!/^[a-z0-9-]{1,100}$/.test(slug) || (!token && !stats) || !FREQUENCIES.includes(frequency)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = createServiceClient()
    let claim: { id: string; agent_id: string } | null = null
    if (token) {
      const { data } = await supabase
        .from('agent_claims')
        .select('id, agent_id, access_token_expires')
        .eq('agent_slug', slug).eq('access_token', token).eq('status', 'approved')
        .maybeSingle()
      if (data && data.access_token_expires && new Date(data.access_token_expires) >= new Date()) claim = data
    } else if (stats.length >= 32) {
      const { data } = await supabase
        .from('agent_claims')
        .select('id, agent_id')
        .eq('agent_slug', slug).eq('stats_token', stats).eq('status', 'approved')
        .maybeSingle()
      if (data) claim = data
    }
    if (!claim) return NextResponse.json({ error: 'This link is not valid any more.' }, { status: 401 })

    const { data: agent } = await supabase
      .from('agents')
      .select('name, slug, submitted_tier, last_verified_at')
      .eq('id', claim.agent_id)
      .maybeSingle()
    const paying = !!agent && isPayingListing(agent)
    if (frequency === 'biweekly' && !paying) {
      return NextResponse.json({ error: 'The email every two weeks comes with a paid listing.' }, { status: 400 })
    }

    const { error } = await supabase.from('agent_claims').update({ stats_frequency: frequency }).eq('id', claim.id)
    if (error) throw new Error(error.message)
    return NextResponse.json({ frequency: effectiveFrequency(frequency, paying) })
  } catch (err) {
    console.error('stats frequency failed:', err)
    return NextResponse.json({ error: 'That did not save. Please try again.' }, { status: 500 })
  }
}

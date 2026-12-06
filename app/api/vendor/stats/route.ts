import { createServiceClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { randomBytes } from 'crypto'
import { getVendorStats, isPayingListing } from '@/lib/vendorStats'
import { effectiveFrequency } from '@/lib/vendorStatsEmail'

// Stats for one listing, for its vendor.
// Two ways in:
//   token - the 24-hour dashboard login link (also allows editing elsewhere)
//   stats - the stats-only link carried by the vendor emails. It opens these
//           numbers and nothing else, so a forwarded email cannot edit a listing.
// A listing that does not pay gets the three-number teaser only.

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const slug = typeof body?.agent_slug === 'string' ? body.agent_slug.toLowerCase().trim() : ''
    const token = typeof body?.token === 'string' ? body.token : ''
    const stats = typeof body?.stats === 'string' ? body.stats : ''
    const days = Number(body?.days) || 28
    if (!/^[a-z0-9-]{1,100}$/.test(slug) || (!token && !stats)) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const supabase = createServiceClient()
    let agentId: string | null = null
    let storedFrequency: string | null = null

    if (token) {
      const { data: claim } = await supabase
        .from('agent_claims')
        .select('id, agent_id, access_token_expires, stats_token, stats_frequency')
        .eq('agent_slug', slug)
        .eq('access_token', token)
        .eq('status', 'approved')
        .maybeSingle()
      if (claim && claim.access_token_expires && new Date(claim.access_token_expires) >= new Date()) {
        agentId = claim.agent_id
        storedFrequency = claim.stats_frequency
        if (!claim.stats_token) {
          await supabase.from('agent_claims').update({ stats_token: randomBytes(32).toString('hex') }).eq('id', claim.id)
        }
      }
    } else if (stats.length >= 32) {
      const { data: claim } = await supabase
        .from('agent_claims')
        .select('agent_id, stats_frequency')
        .eq('agent_slug', slug)
        .eq('stats_token', stats)
        .eq('status', 'approved')
        .maybeSingle()
      if (claim) { agentId = claim.agent_id; storedFrequency = claim.stats_frequency }
    }

    if (!agentId) {
      return NextResponse.json({ error: 'This link is not valid any more. Request a new one from the vendor page.' }, { status: 401 })
    }

    const { data: agent } = await supabase
      .from('agents')
      .select('name, slug, submitted_tier, last_verified_at')
      .eq('id', agentId)
      .eq('is_active', true)
      .maybeSingle()
    if (!agent) return NextResponse.json({ error: 'Listing not found' }, { status: 404 })

    // demo shows the full panel with pre-launch data. Preview builds only.
    const demo = body?.demo === true && process.env.VERCEL_ENV !== 'production'
    // How often this claim gets the stats email, for the switch in the panel.
    const paying = isPayingListing(agent)
    const email = { frequency: effectiveFrequency(storedFrequency, paying), weekly: paying }
    return NextResponse.json({ ...(await getVendorStats(agent, days, demo)), email })
  } catch (err) {
    console.error('vendor stats failed:', err)
    return NextResponse.json({ error: 'Stats are not available right now.' }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'
import { createClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { publicServices, isVerifiedListing } from '@/lib/agencyTier'

export async function GET(req: NextRequest) {
  const supabase = createClient()
  const { searchParams } = new URL(req.url)

  let query = supabase
    .from('agencies')
    .select('id, name, slug, website_url, favicon_domain, short_description, headquarters, team_size, company_type, service_tags, industry_tags, tool_specializations, pricing_model, hourly_rate_range, minimum_project_budget, is_featured, rating_avg, rating_count, clutch_url, clutch_rating, trustpilot_url, trustpilot_rating, linkedin_url, regions_served, created_at, updated_at, listing_tier, verified_until, primary_service')
    .eq('is_active', true)

  const service = searchParams.get('service')
  // Filtered again below: a basic listing is found under its main service only.
  if (service) query = query.contains('service_tags', [service])

  const tool = searchParams.get('tool')
  if (tool) query = query.contains('tool_specializations', [tool])

  const industry = searchParams.get('industry')
  if (industry) query = query.contains('industry_tags', [industry])

  // ?verified=true is applied below, on the tier (2026-12-13).
  const verified = searchParams.get('verified')

  const { data, error } = await query.order('name', { ascending: true })

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch agencies' }, { status: 500 })
  }

  // Basic listings carry their main service only (ruled 2026-12-09); the tier
  // columns are read for that and not published.
  // is_verified = a current Verified Agency listing (2026-12-13). It used to publish the
  // agencies.is_verified column, which predates the paid tier: it said false for every
  // paying agency and true for one that does not pay.
  const rows = (data ?? [])
    .map(({ listing_tier, verified_until, primary_service, ...rest }) => ({ ...rest, is_verified: isVerifiedListing({ listing_tier, verified_until }), service_tags: publicServices({ ...rest, listing_tier, verified_until, primary_service }) }))
    .filter(r => !service || r.service_tags.includes(service))
    .filter(r => verified !== 'true' || r.is_verified)

  return NextResponse.json(rows, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600',
      'Content-Type': 'application/json',
    },
  })
}
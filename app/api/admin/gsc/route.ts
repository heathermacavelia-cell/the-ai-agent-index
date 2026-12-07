import { NextRequest, NextResponse } from 'next/server'
import { GscError, googleAccessToken, isoDay, searchAnalytics } from '@/lib/gsc'

// Admin only. One action, 'check': tests the keyless Google sign-in step by
// step and reports counts only (no search text, no page list, no token). It
// also asks Google which search types its API accepts, which is how we watch
// for AI Overviews / AI Mode data becoming available to pull automatically.
// On a PREVIEW build it runs without the password. It writes nothing.

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  let body: any = null
  try { body = await req.json() } catch { /* handled below */ }
  const authed = !!process.env.ADMIN_PASSWORD && req.headers.get('x-admin-password') === process.env.ADMIN_PASSWORD
  const previewCheck = body?.action === 'check' && process.env.VERCEL_ENV === 'preview'
  if (!authed && !previewCheck) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const now = Date.now()
  try {
    const oidc = req.headers.get('x-vercel-oidc-token')

    if (body?.action === 'check') {
      const steps: Record<string, string> = { 'vercel-token': oidc ? 'ok' : 'missing' }
      const token = await googleAccessToken(oidc)
      steps['google-exchange'] = 'ok'
      steps['robot-account'] = 'ok'
      const from = isoDay(now - 13 * 86400000)
      const to = isoDay(now)
      const filter = [{ filters: [{ dimension: 'page', operator: 'includingRegex', expression: 'theaiagentindex\\.com/(agents|compare|alternatives)/' }] }]
      const byDay = await searchAnalytics(token, { startDate: from, endDate: to, type: 'web', dimensions: ['date'], dimensionFilterGroups: filter, rowLimit: 100 })
      steps['search-console'] = 'ok'
      const days = byDay.map((r) => ({ day: r.keys?.[0] ?? '', impressions: Math.round(Number(r.impressions) || 0), clicks: Math.round(Number(r.clicks) || 0) })).sort((a, b) => a.day.localeCompare(b.day))
      const last = days[days.length - 1]?.day ?? null
      // How big one day is, to size the nightly copy.
      let pageRows = 0
      let searchRows = 0
      if (last) {
        pageRows = (await searchAnalytics(token, { startDate: last, endDate: last, type: 'web', dimensions: ['page'], dimensionFilterGroups: filter, rowLimit: 25000 })).length
        searchRows = (await searchAnalytics(token, { startDate: last, endDate: last, type: 'web', dimensions: ['page', 'query'], dimensionFilterGroups: filter, rowLimit: 25000 })).length
      }
      // Which "search appearance" types the API reports for the whole site
      // (this is where an AI Overviews or AI Mode value would show up).
      let appearance: Awaited<ReturnType<typeof searchAnalytics>> = []
      let appearanceError: string | null = null
      try {
        appearance = await searchAnalytics(token, { startDate: isoDay(now - 27 * 86400000), endDate: to, type: 'web', dimensions: ['searchAppearance'], rowLimit: 100 })
      } catch (e: any) { appearanceError = String(e?.message ?? e) }
      // Ask for a search type that does not exist: Google's refusal lists the
      // types it does accept, which shows whether an AI type has been added.
      let typeProbe = 'accepted'
      try {
        await searchAnalytics(token, { startDate: to, endDate: to, type: 'generativeAi', dimensions: ['date'], rowLimit: 1 })
      } catch (e: any) { typeProbe = String(e?.message ?? e) }
      return NextResponse.json({
        steps,
        days,
        last_day_with_data: last,
        one_day: { day: last, page_rows: pageRows, search_rows: searchRows },
        search_appearance_error: appearanceError,
        type_probe: typeProbe,
        search_appearance: appearance.map((r) => ({ type: r.keys?.[0] ?? '', impressions: Math.round(Number(r.impressions) || 0), clicks: Math.round(Number(r.clicks) || 0) })),
      })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err: any) {
    const step = err instanceof GscError ? err.step : 'unknown'
    console.error('admin gsc failed at ' + step + ': ' + (err?.message ?? err))
    return NextResponse.json({ error: err?.message ?? 'Failed', step }, { status: 500 })
  }
}

// Google Search Console, read with NO stored key.
//
// How the sign-in works (set up 2026-12-06, record: claude/vendor-stats-dashboard.md):
//   1. Vercel puts a short-lived identity token on every request to a function
//      (the x-vercel-oidc-token header). It says "this is the-ai-agent-index".
//   2. Google's token service swaps it for a Google token, because the Google
//      Cloud project ai-agent-index-reports trusts this Vercel project.
//   3. That token may act as the robot account gsc-reader, which is a
//      read-only (Restricted) user on our Search Console property.
// None of the values below is a secret. There is no key to leak or rotate.
// Renaming the Vercel team or project breaks step 2 until Google is updated.

const GCP_PROJECT_NUMBER = '41630144163'
const AUDIENCE = `//iam.googleapis.com/projects/${GCP_PROJECT_NUMBER}/locations/global/workloadIdentityPools/vercel/providers/vercel`
const SERVICE_ACCOUNT = 'gsc-reader@ai-agent-index-reports.iam.gserviceaccount.com'
const PROPERTY = 'sc-domain:theaiagentindex.com'

// Which step failed, in words the admin page can show.
export class GscError extends Error {
  step: string
  constructor(step: string, message: string) {
    super(message)
    this.step = step
  }
}

// Never let anything shaped like a token reach a log or a response.
const scrub = (s: string) => s.replace(/[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{8,}/g, '[token]').slice(0, 400)

async function googleJson(step: string, url: string, init: RequestInit): Promise<any> {
  let res: Response
  try {
    res = await fetch(url, { ...init, cache: 'no-store' })
  } catch (e: any) {
    throw new GscError(step, 'could not reach Google: ' + scrub(String(e?.message ?? e)))
  }
  const text = await res.text()
  let body: any = null
  try { body = JSON.parse(text) } catch { /* not JSON */ }
  if (!res.ok) {
    const said = body?.error_description ?? body?.error?.message ?? (typeof body?.error === 'string' ? body.error : null) ?? text
    throw new GscError(step, res.status + ' ' + scrub(String(said)))
  }
  return body
}

// A Google access token that can read Search Console and nothing else.
export async function googleAccessToken(oidcToken: string | null): Promise<string> {
  if (!oidcToken) throw new GscError('vercel-token', 'this request carried no Vercel identity token')
  const sts = await googleJson('google-exchange', 'https://sts.googleapis.com/v1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grantType: 'urn:ietf:params:oauth:grant-type:token-exchange',
      audience: AUDIENCE,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      requestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
      subjectToken: oidcToken,
      subjectTokenType: 'urn:ietf:params:oauth:token-type:jwt',
    }),
  })
  const federated = sts?.access_token ?? sts?.accessToken
  if (!federated) throw new GscError('google-exchange', 'Google answered without a token')
  const robot = await googleJson('robot-account', `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${SERVICE_ACCOUNT}:generateAccessToken`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + federated },
    body: JSON.stringify({ scope: ['https://www.googleapis.com/auth/webmasters.readonly'] }),
  })
  if (!robot?.accessToken) throw new GscError('robot-account', 'Google answered without a token')
  return robot.accessToken as string
}

interface ApiRow { keys?: string[]; clicks?: number; impressions?: number; position?: number }

export async function searchAnalytics(token: string, body: Record<string, unknown>): Promise<ApiRow[]> {
  const data = await googleJson('search-console', `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(PROPERTY)}/searchAnalytics/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
  })
  return (data?.rows ?? []) as ApiRow[]
}

export const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

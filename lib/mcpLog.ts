import { createServiceClient } from '@/lib/supabase'

// Records one MCP tool call in the mcp_queries table: which tool, the search
// text and filters the AI client sent, and which listings were returned.
// This is what the vendor dashboard reads for "AI agents that looked you up".
// It never changes what the tool returns, and a failure here is swallowed.
// No IP address or other visitor identifier is stored.

interface McpExtra {
  requestInfo?: { headers?: Record<string, string | string[] | undefined> }
}

function clientLabel(extra: unknown): string | null {
  try {
    const h = (extra as McpExtra | undefined)?.requestInfo?.headers
    const ua = h ? h['user-agent'] : undefined
    const s = Array.isArray(ua) ? ua[0] : ua
    return s ? String(s).slice(0, 120) : null
  } catch {
    return null
  }
}

export async function logMcpCall(
  tool: string,
  slugs: string[],
  query: string | null,
  filters: Record<string, unknown> | null,
  extra: unknown
): Promise<void> {
  try {
    const clean: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(filters ?? {})) {
      if (v !== undefined && v !== null && v !== '') clean[k] = v
    }
    const write = createServiceClient().from('mcp_queries').insert({
      tool,
      query: query ? query.slice(0, 300) : null,
      filters: Object.keys(clean).length > 0 ? clean : null,
      slugs: slugs.slice(0, 20),
      client: clientLabel(extra),
    })
    // Never hold an answer back for more than a moment.
    await Promise.race([write, new Promise((r) => setTimeout(r, 1500))])
  } catch {
    // logging must never break the tool
  }
}

import { NextRequest, NextResponse, NextFetchEvent } from 'next/server';

// ============================================
// MIDDLEWARE — MERGED
// 1. Rate limiting
// 2. Markdown content negotiation
// 3. Traffic classification + logging
//    - Referrer domain capture on human requests
//    - Deduplication: same IP+path counted once per minute window
// ============================================

// --- Rate limiter ---

const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_REQUESTS = 60;  // per IP per window
// Requests a browser makes BEHIND a page a person opened: link prefetches, in-site
// navigations and the counting beacons. Chrome, Safari and Firefox mark them
// "Sec-Fetch-Dest: empty" + "Sec-Fetch-Site: same-origin"; a page load is "document".
// They get their own, larger budget, because one page can prefetch 60 to 110 links
// and a reader on two or three pages a minute was being shown "Too Many Requests"
// (found 2026-12-12). Anything without those two headers - every page load, and every
// script that does not send them - still counts against RATE_LIMIT_MAX_REQUESTS.
const RATE_LIMIT_MAX_BACKGROUND = 600; // per IP per window
const RATE_LIMIT_CLEANUP_INTERVAL_MS = 120_000; // purge stale entries every 2 min

interface RateLimitEntry {
  count: number;
  windowStart: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();
let lastRateLimitCleanup = Date.now();

// IPs to block permanently (known malicious scrapers)
const BLOCKED_IPS = new Set([
  '36.133.36.179', // China Mobile scraper, June 2026
]);

function cleanupRateLimitMap() {
  const now = Date.now();
  if (now - lastRateLimitCleanup < RATE_LIMIT_CLEANUP_INTERVAL_MS) return;

  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  for (const [ip, entry] of rateLimitMap) {
    if (entry.windowStart < cutoff) {
      rateLimitMap.delete(ip);
    }
  }
  lastRateLimitCleanup = now;
}

function isRateLimited(ip: string, max: number = RATE_LIMIT_MAX_REQUESTS): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    // New window
    rateLimitMap.set(ip, { count: 1, windowStart: now });
    return false;
  }

  entry.count++;
  return entry.count > max;
}

function isExemptFromRateLimit(userAgent: string): boolean {
  for (const pattern of Object.keys(AI_CRAWLERS)) {
    if (userAgent.includes(pattern)) return true;
  }
  for (const pattern of Object.keys(SEARCH_BOTS)) {
    if (userAgent.includes(pattern)) return true;
  }
  return false;
}

// --- Bot detection maps ---

const AI_CRAWLERS: Record<string, string> = {
  'GPTBot':          'GPTBot',
  'ChatGPT-User':   'ChatGPT-User',
  // Added 2026-11-09 from each vendor's crawler docs. The two -User fetchers act
  // live for a person's question; their user agents contain no 'bot', so before
  // this they were classified human and never logged. The two -SearchBot
  // crawlers build AI search indexes and were logged as 'unknown-bot'.
  'OAI-SearchBot':   'OAI-SearchBot',
  'Perplexity-User': 'Perplexity-User',
  'Claude-User':     'Claude-User',
  'Claude-SearchBot': 'Claude-SearchBot',
  'ClaudeBot':       'ClaudeBot',
  'Claude-Web':      'Claude-Web',
  'PerplexityBot':   'PerplexityBot',
  'Bytespider':      'Bytespider',
  'CCBot':           'CCBot',
  'GoogleOther':     'GoogleOther',
  'Google-CloudVertexBot': 'Google-CloudVertexBot',
  'FacebookBot':     'FacebookBot',
  'anthropic-ai':    'anthropic-ai',
  'cohere-ai':       'cohere-ai',
  'Diffbot':         'Diffbot',
  'YouBot':          'YouBot',
  'Applebot':        'Applebot',
  'NotebookLM':      'NotebookLM',
  // Added 2026-12-06. Microsoft publishes no page for this crawler. Identified
  // from our own traffic: every request (1,100 in a day) came from Microsoft's
  // network, from address blocks Azure reserves for its own services.
  'AzureAI-SearchBot': 'AzureAI-SearchBot',
};

const SEARCH_BOTS: Record<string, string> = {
  'Googlebot':            'Googlebot',
  'Googlebot-Image':      'Googlebot-Image',
  'Googlebot-Video':      'Googlebot-Video',
  'Google-InspectionTool': 'Google-InspectionTool',
  'Storebot-Google':      'Storebot-Google',
  'AdsBot-Google':        'AdsBot-Google',
  'Mediapartners-Google': 'Mediapartners-Google',
  'bingbot':              'bingbot',
  'Bingbot':              'bingbot',
  'msnbot':               'msnbot',
  'Slurp':                'Yahoo-Slurp',
  'DuckDuckBot':          'DuckDuckBot',
  'Baiduspider':          'Baiduspider',
  'YandexBot':            'YandexBot',
  'Sogou':                'Sogou',
  'SemrushBot':           'SemrushBot',
  'AhrefsBot':            'AhrefsBot',
  'MJ12bot':              'MJ12bot',
  'DotBot':               'DotBot',
  'Rogerbot':             'Rogerbot',
  'DataForSeoBot':        'DataForSeoBot',
  'SiteAuditBot':         'SemrushBot-SiteAudit',
  'SemrushBot-SI':        'SemrushBot-SI',
  // Huawei's Petal Search crawler. A search engine, not an AI assistant.
  // Moved out of AI_CRAWLERS 2026-09-25.
  'PetalBot':             'PetalBot',
};

// --- Known AI referrer domains ---
// When a human visitor arrives from one of these domains, we capture it

const AI_REFERRER_DOMAINS = new Set([
  'chatgpt.com',
  'chat.openai.com',
  'claude.ai',
  'perplexity.ai',
  'gemini.google.com',
  'copilot.microsoft.com',
  'copilot.com',
  'notebooklm.google.com',
  'you.com',
  'poe.com',
  'deepseek.com',
  'grok.x.ai',
]);

// --- Deduplication set ---
// Tracks IP+path combinations seen in the current minute window
// to count unique page views, not repeat navigations

const dedupeSet = new Set<string>();
let currentDedupeWindow = '';

function isDuplicate(ip: string, path: string, windowStart: string): boolean {
  // Reset the set when the minute window changes
  if (windowStart !== currentDedupeWindow) {
    dedupeSet.clear();
    currentDedupeWindow = windowStart;
  }

  const key = `${ip}|${path}`;
  if (dedupeSet.has(key)) {
    return true;
  }

  dedupeSet.add(key);

  // Safety cap: prevent unbounded memory growth
  if (dedupeSet.size > 50_000) {
    dedupeSet.clear();
  }

  return false;
}

// --- In-memory aggregation buffer ---

interface BufferKey {
  windowStart: string;
  path: string;
  visitorType: 'human' | 'ai_crawler' | 'search_bot' | 'api_consumer';
  botName: string | null;
  referrerDomain: string | null;
}

const buffer = new Map<string, { key: BufferKey; count: number }>();
let lastFlush = Date.now();
const FLUSH_INTERVAL_MS = 15_000; // 15 seconds - a shorter buffer loses less when an instance shuts down

function makeBufferKeyString(key: BufferKey): string {
  return `${key.windowStart}|${key.path}|${key.visitorType}|${key.botName ?? ''}|${key.referrerDomain ?? ''}`;
}

function getMinuteWindow(): string {
  const now = new Date();
  now.setSeconds(0, 0);
  return now.toISOString();
}

function classifyVisitor(userAgent: string): { type: BufferKey['visitorType']; botName: string | null } {
  for (const [pattern, name] of Object.entries(AI_CRAWLERS)) {
    if (userAgent.includes(pattern)) {
      return { type: 'ai_crawler', botName: name };
    }
  }

  for (const [pattern, name] of Object.entries(SEARCH_BOTS)) {
    if (userAgent.includes(pattern)) {
      return { type: 'search_bot', botName: name };
    }
  }

  const genericBotPatterns = /bot|crawler|spider|scraper|fetcher|curl|wget|python-requests|axios|node-fetch|Go-http-client|Java\/|HeadlessChrome/i;
  if (genericBotPatterns.test(userAgent)) {
    // Keep the crawler's own name where it gives one (2026-12-06). Before this
    // every unrecognised crawler was stored as 'unknown-bot' and could never be
    // identified afterwards, because the user agent itself is not stored.
    const named = userAgent.match(/[A-Za-z0-9._-]*(?:bot|crawler|spider|scraper|fetcher|curl|wget|python-requests|axios|node-fetch|Go-http-client|HeadlessChrome)[A-Za-z0-9._-]*/i);
    const label = named && named[0].length > 2 ? 'unknown:' + named[0].slice(0, 40) : 'unknown-bot';
    return { type: 'search_bot', botName: label };
  }

  return { type: 'human', botName: null };
}

function extractReferrerDomain(referer: string | null): string | null {
  if (!referer) return null;
  try {
    const url = new URL(referer);
    return url.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

async function flushBuffer() {
  if (buffer.size === 0) return;

  const rows = Array.from(buffer.values()).map(({ key, count }) => ({
    window_start: key.windowStart,
    path: key.path,
    visitor_type: key.visitorType,
    bot_name: key.botName,
    referrer_domain: key.referrerDomain,
    hit_count: count,
  }));

  buffer.clear();
  lastFlush = Date.now();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) return;

  try {
    await fetch(`${supabaseUrl}/rest/v1/traffic_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseServiceKey,
        'Authorization': `Bearer ${supabaseServiceKey}`,
        'Prefer': 'return=minimal',
      },
      body: JSON.stringify(rows),
    });
  } catch {
    // Silent fail: don't break the site if Supabase is unreachable
  }
}

// --- Traffic logging helper ---

function logTraffic(pathname: string, userAgent: string, ip: string, referer: string | null): Promise<void> | undefined {
  const windowStart = getMinuteWindow();
  const { type, botName } = classifyVisitor(userAgent);
  const isApiAgents = pathname.startsWith('/api/agents');

  // The two counting endpoints are in the matcher for rate limiting only.
  if (pathname.startsWith('/api/pv') || pathname.startsWith('/api/out')) return undefined;

  // Human page views are counted from the reader's browser (/api/pv) since
  // 2026-09-25. Counting them here counted scrapers that claim to be browsers,
  // about 6x Vercel's figure. Bots, AI crawlers and API use stay here.
  if (type === 'human' && !isApiAgents) return undefined;

  // Deduplication: only for human visitors
  // Bots and API consumers are counted every time (they represent crawl volume)
  if (type === 'human' && isDuplicate(ip, pathname, windowStart)) {
    return undefined; // Already counted this IP+path in this minute
  }

  let normalizedPath = pathname;
  if (pathname.startsWith('/api/agents')) {
    normalizedPath = '/api/agents';
  }

  // Extract referrer domain for human visitors only, exclude self-referrals
  const rawReferrer = type === 'human' ? extractReferrerDomain(referer) : null;
  const referrerDomain = rawReferrer === 'theaiagentindex.com' ? null : rawReferrer;

  const key: BufferKey = {
    windowStart,
    path: normalizedPath,
    visitorType: isApiAgents ? 'api_consumer' : type,
    botName: isApiAgents ? (type !== 'human' ? botName : 'direct-api') : botName,
    referrerDomain: isApiAgents ? null : referrerDomain,
  };

  const keyString = makeBufferKeyString(key);
  const existing = buffer.get(keyString);
  if (existing) {
    existing.count++;
  } else {
    buffer.set(keyString, { key, count: 1 });
  }

  if (Date.now() - lastFlush >= FLUSH_INTERVAL_MS) {
    return flushBuffer();
  }
  return undefined;
}

// --- Middleware ---

export function middleware(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get('user-agent') ?? '';

  // --- Rate limiting (runs first, before traffic logging) ---
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? request.headers.get('x-real-ip')
    ?? 'unknown';

  // Block permanently banned IPs immediately
  if (BLOCKED_IPS.has(ip)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  // Rate limit unknown/human traffic only (exempt known good bots)
  if (!isExemptFromRateLimit(userAgent) && ip !== 'unknown') {
    cleanupRateLimitMap();

    // Two separate counters per address: page loads (60 a minute, as before) and the
    // browser's own background requests (RATE_LIMIT_MAX_BACKGROUND).
    const isBackground = request.headers.get('sec-fetch-dest') === 'empty' && request.headers.get('sec-fetch-site') === 'same-origin';
    const limited = isBackground ? isRateLimited(ip + '|bg', RATE_LIMIT_MAX_BACKGROUND) : isRateLimited(ip);

    if (limited) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: {
          'Retry-After': '60',
          'Content-Type': 'text/plain',
        },
      });
    }
  }

  // --- Traffic logging (runs on all requests that pass rate limiting) ---
  const referer = request.headers.get('referer');
  // waitUntil keeps the function alive until the write to Supabase finishes.
  // Without it the write could be cut off once the page was sent.
  const pendingFlush = logTraffic(pathname, userAgent, ip, referer);
  if (pendingFlush) event.waitUntil(pendingFlush);

  // --- Markdown content negotiation (existing behavior) ---
  const accept = request.headers.get('accept') || '';

  // Only for the pages /api/markdown can actually build: the homepage, a
  // listing and a category page. Until 2026-12-04 every other page (comparisons,
  // alternatives, guides, industry pages) was rewritten too and answered a
  // markdown request with a two-line stub; those now fall through to the page.
  const hasMarkdownVersion =
    pathname === '/' || /^\/agents\/[^/]+\/?$/.test(pathname) || /^\/ai-[a-z-]+-agents\/?$/.test(pathname);

  if (accept.includes('text/markdown') && hasMarkdownVersion) {
    const url = request.nextUrl.clone();
    url.pathname = '/api/markdown';
    url.searchParams.set('path', pathname);
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

// --- Route matcher ---

export const config = {
  // The category paths below are typed out on purpose: Next.js reads this list
  // at build time and cannot take it from lib/categories.ts. A category that
  // is in the registry but not here gets no rate limit, no markdown version and
  // NO TRAFFIC LOGGING. Keep the two in step.
  matcher: [
    '/',
    '/agents/:path*',
    '/compare/:path*',
    '/alternatives/:path*',
    '/resources/guides/:path*',
    '/definitions/:path*',
    '/stacks/:path*',
    '/integrations/:path*',
    '/ai-automation-agencies/:path*',
    '/agencies/:path*',
    '/ai-sales-agents/:path*',
    '/ai-customer-support-agents/:path*',
    '/ai-research-agents/:path*',
    '/ai-marketing-agents/:path*',
    '/ai-coding-agents/:path*',
    '/ai-hr-agents/:path*',
    '/ai-workflow-agents/:path*',
    '/ai-customer-success-agents/:path*',
    '/ai-assistant-agents/:path*',
    '/ai-meeting-agents/:path*',
    '/ai-voice-agents/:path*',
    '/ai-video-agents/:path*',
    '/api/agents/:path*',
    '/admin/:path*',
    '/advertise',
    '/submit',
    '/search',
    '/blog/:path*',
    '/methodology',
    '/api/pv',
    '/api/out',
  ],
};
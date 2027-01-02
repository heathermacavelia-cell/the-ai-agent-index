import { withSentryConfig } from '@sentry/nextjs';
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Skew Protection (2026-12-14): Vercel's setting is on, but Next.js 14.1.0 only
  // tags its script files with the deployment ID when this flag is set (built in
  // from 14.1.4). Without it, a page loaded just before a deploy asks for script
  // files the new deploy no longer has (Ahrefs 14 Dec: 62 old chunks, 4,186 pages).
  experimental: {
    useDeploymentId: true,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Link',
            value: '</.well-known/api-catalog>; rel="api-catalog", </sitemap.xml>; rel="sitemap", </llms.txt>; rel="ai-content"',
          },
        ],
      },
    ]
  },
  async redirects() {
    return [
      // Bare /agents has no index page and returned a 404, while /agents/<slug>
      // works. Visitors trim the URL by hand to look for a directory, so send them
      // to the real one. Added 2026-08-23.
      // NOTE: this matches ONLY the exact path /agents. Individual agent pages such
      // as /agents/opencode are untouched, because there is no /:slug wildcard here.
      {
        source: '/agents',
        destination: '/find',
        permanent: true,
      },
      // The old "implementation specialist" waitlist (2 sign-ups, last 2026-04). Get matched
      // does that job now (Heather 2026-12-13). The page file stays; nothing links to it.
      {
        source: '/partner-waitlist',
        destination: '/ai-automation-agencies/get-matched',
        permanent: true,
      },
      // Bare /agencies had no index page and drew human visits (12 in the 30 days
      // to 2026-12-09). Exact path only: /agencies/<slug> profiles are untouched.
      {
        source: '/agencies',
        destination: '/ai-automation-agencies',
        permanent: true,
      },
      {
        source: '/agents/people-ai',
        destination: '/agents/backstory',
        permanent: true,
      },
      {
        source: '/agents/phrasee',
        destination: '/agents/jacquard',
        permanent: true,
      },
      {
        source: '/mcp',
        destination: '/mcp/mcp',
        permanent: true,
      },
      {
        source: '/agents/elicit-systematic',
        destination: '/agents/elicit',
        permanent: true,
      },
      {
        source: '/agents/amazon-codewhisperer',
        destination: '/agents/amazon-q-developer',
        permanent: true,
      },
      {
        source: '/agents/drift',
        destination: '/agents/drift-conversational-marketing',
        permanent: true,
      },
      {
        source: '/alternatives/chatgpt',
        destination: '/alternatives/chatgpt-alternatives',
        permanent: true,
      },
      {
        source: '/alternatives/jasper',
        destination: '/alternatives/jasper-alternatives',
        permanent: true,
      },
      // Both 404 live and both sit in Google's Not found (404) report.
      // Found in the 2026-09-12 GSC audit.
      {
        source: '/alternatives/hubspot-sales-hub-alternatives',
        destination: '/alternatives/hubspot-alternatives',
        permanent: true,
      },
      {
        source: '/alternatives/bamboohr-alternatives',
        destination: '/ai-hr-agents',
        permanent: true,
      },
      // Segment "industry" pages stopped existing on 2026-09-12: B2B, SaaS,
      // SMB and the rest describe company shape, not industry, and the pages
      // were thin or empty. Send them to the category page, which lists every
      // agent in that category, rather than 404ing URLs Google already knows.
      {
        source: '/:category(ai-[a-z-]+-agents)/:segment(b2b|b2c|saas|enterprise|mid-market|smb|startups|agencies|devtools|open-source|cloud|aws|dtc|solo-professionals|career|hr|recruiting)',
        destination: '/:category',
        permanent: true,
      },
      // Eight parked listings that still 404 while still ranking. Measured
      // 2026-09-14: 229 impressions in 28 days, five at average position 4-9,
      // one real click into a 404. lindy-ai-sales-agent is a known duplicate of
      // live lindy (inactive-population.md section 2). The rest have no live
      // equivalent, so they go to their category page rather than to another
      // vendor's listing, which would mislead the visitor.
      { source: '/agents/lindy-ai-sales-agent', destination: '/agents/lindy', permanent: true },
      { source: '/agents/scholarcy', destination: '/ai-research-agents', permanent: true },
      { source: '/agents/tabnine', destination: '/ai-coding-agents', permanent: true },
      { source: '/agents/x-agent', destination: '/ai-workflow-agents', permanent: true },
      { source: '/agents/scilit', destination: '/ai-research-agents', permanent: true },
      { source: '/agents/connected-papers', destination: '/ai-research-agents', permanent: true },
      { source: '/agents/aident-ai', destination: '/ai-workflow-agents', permanent: true },
      { source: '/agents/ploy', destination: '/ai-marketing-agents', permanent: true },
      { source: '/agents/albert-ai', destination: '/ai-marketing-agents', permanent: true },
      { source: '/agents/smartwriter-ai', destination: '/ai-sales-agents', permanent: true },
      { source: '/agents/bing-deep-search', destination: '/ai-research-agents', permanent: true },
      { source: '/agents/plandex', destination: '/ai-coding-agents', permanent: true },
      { source: '/agents/iqanai', destination: '/ai-sales-agents', permanent: true },
      { source: '/agents/growthbar', destination: '/ai-marketing-agents', permanent: true },
      { source: '/agents/tycoon-ai', destination: '/ai-workflow-agents', permanent: true },
      { source: '/agents/aurionx', destination: '/ai-customer-support-agents', permanent: true },
      { source: '/agents/sweep-ai', destination: '/ai-coding-agents', permanent: true },
      { source: '/agents/lately', destination: '/ai-marketing-agents', permanent: true },
      // JetBrains AI Assistant was folded into JetBrains Air (Heather, 2027-01-01):
      // JetBrains ends its support on January 8, 2027 and Air replaces it. Specific
      // compare pages come first, the two patterns below catch every other pair.
      { source: '/agents/jetbrains-ai-assistant', destination: '/agents/jetbrains-air', permanent: true },
      { source: '/compare/jetbrains-ai-assistant-vs-github-copilot', destination: '/compare/github-copilot-vs-jetbrains-air', permanent: true },
      { source: '/compare/jetbrains-ai-assistant-vs-jetbrains-air', destination: '/agents/jetbrains-air', permanent: true },
      { source: '/compare/jetbrains-air-vs-jetbrains-ai-assistant', destination: '/agents/jetbrains-air', permanent: true },
      { source: '/compare/:a-vs-jetbrains-ai-assistant-vs-:b', destination: '/compare/:a-vs-jetbrains-air-vs-:b', permanent: true },
      { source: '/compare/jetbrains-ai-assistant-vs-:other', destination: '/compare/jetbrains-air-vs-:other', permanent: true },
      { source: '/compare/:other-vs-jetbrains-ai-assistant', destination: '/compare/:other-vs-jetbrains-air', permanent: true },
    ]
  },
};

export default withSentryConfig(nextConfig, {
  org: "the-ai-agent-index",
  project: "javascript-nextjs",
  silent: !process.env.CI,
  widenClientFileUpload: true,
  webpack: {
    automaticVercelMonitors: true,
    treeshake: {
      removeDebugLogging: true,
    },
  }
});
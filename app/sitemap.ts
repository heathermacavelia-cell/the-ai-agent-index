export const dynamic = 'force-dynamic'

import { MetadataRoute } from "next";
import { fetchAllAgents, createClient } from "@/lib/supabase";
import {
  PRIMARY_CATEGORIES,
  CATEGORY_SLUGS,
  INDUSTRY_TAGS,
  INDUSTRY_SLUGS
} from "@/lib/taxonomy";
import { getAgentTest, testedSlugs } from "@/lib/agentTests";
import { agencyPageLinks } from "@/lib/agencyPages";

// The newest of several timestamps, as an ISO string. A page that shows a
// "verified on" or "audited on" date changes when that date changes, even when
// updated_at does not move (a verify-only stamp never bumps updated_at), so
// lastModified takes the later of the two. 2026-11-07.
function latest(...dates: (string | null | undefined)[]): string | undefined {
  let best = 0
  for (const d of dates) {
    const t = d ? Date.parse(d) : NaN
    if (!Number.isNaN(t) && t > best) best = t
  }
  return best > 0 ? new Date(best).toISOString() : undefined
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://theaiagentindex.com";
  const supabase = createClient()

  const agents = await fetchAllAgents();

  // Category and industry pages show "Updated" = the newest verification date
  // of the agents on them, so their lastModified is the newest agent change.
  const newestByCategory = new Map<string, string>();
  const newestByCombo = new Map<string, string>();
  let newestOverall: string | undefined;
  for (const agent of agents) {
    const changed = latest(agent.updated_at, agent.last_verified_at);
    if (!changed) continue;
    newestByCategory.set(agent.primary_category, latest(newestByCategory.get(agent.primary_category), changed)!);
    newestOverall = latest(newestOverall, changed);
    for (const tag of (agent.industry_tags ?? [])) {
      const key = `${agent.primary_category}|${String(tag).toLowerCase()}`;
      newestByCombo.set(key, latest(newestByCombo.get(key), changed)!);
    }
  }

  const categoryEntries: MetadataRoute.Sitemap = PRIMARY_CATEGORIES.map(
    (category) => ({
      url: `${baseUrl}/${CATEGORY_SLUGS[category]}`,
      lastModified: newestByCategory.get(CATEGORY_SLUGS[category]),
      changeFrequency: "daily",
      priority: 0.7
    })
  );

  // Only list an industry page that actually has agents on it. Inviting Google
  // to crawl empty pages is how 60 of the old 176 combinations ended up
  // crawled and dropped. 2026-09-12.
  const combosWithAgents = new Set<string>();
  for (const agent of agents) {
    for (const tag of (agent.industry_tags ?? [])) {
      combosWithAgents.add(`${agent.primary_category}|${String(tag).toLowerCase()}`);
    }
  }

  const categoryIndustryEntries: MetadataRoute.Sitemap = [];
  for (const category of PRIMARY_CATEGORIES) {
    const categorySlug = CATEGORY_SLUGS[category];
    for (const industry of INDUSTRY_TAGS) {
      const industrySlug = INDUSTRY_SLUGS[industry];
      if (!combosWithAgents.has(`${categorySlug}|${industrySlug}`)) continue;
      categoryIndustryEntries.push({
        url: `${baseUrl}/${categorySlug}/${industrySlug}`,
        lastModified: newestByCombo.get(`${categorySlug}|${industrySlug}`),
        changeFrequency: "weekly",
        priority: 0.6
      });
    }
  }
  const agentEntries: MetadataRoute.Sitemap = agents.map((agent) => ({
    url: `${baseUrl}/agents/${agent.slug}`,
    lastModified: latest(agent.updated_at, agent.last_verified_at),
    changeFrequency: "weekly",
    priority: 0.8
  }));

  // Hands-on test pages (2026-11-10): only for agents that are live in the index.
  const activeSlugs = new Set(agents.map((a) => a.slug));
  const testEntries: MetadataRoute.Sitemap = testedSlugs()
    .filter((slug) => activeSlugs.has(slug))
    .map((slug) => ({
      url: `${baseUrl}/agents/${slug}/test`,
      lastModified: getAgentTest(slug)?.publishedOn,
      changeFrequency: "monthly" as const,
      priority: 0.7
    }));

  // Agency pages
  const { data: agencies } = await supabase
    .from('agencies')
    .select('slug, updated_at, headquarters, service_tags, listing_tier, verified_until, primary_service')
    .eq('is_active', true)

  const agencyEntries: MetadataRoute.Sitemap = (agencies ?? []).map((a) => ({
    url: `${baseUrl}/agencies/${a.slug}`,
    lastModified: a.updated_at,
    changeFrequency: "weekly",
    priority: 0.8
  }))

  // Agency service / country pages that are indexed (10+ agencies, lib/agencyPages.ts, 2026-12-12).
  const agencyPageEntries: MetadataRoute.Sitemap = agencyPageLinks((agencies ?? []) as Parameters<typeof agencyPageLinks>[0])
    .filter(l => l.indexed)
    .map(l => ({ url: `${baseUrl}${l.path}`, changeFrequency: "weekly" as const, priority: 0.7 }))

  const [
    guidesRes,
    comparisonsRes,
    definitionsRes,
    integrationsRes,
    alternativesRes,
    stacksRes,
    blogRes,
  ] = await Promise.all([
    supabase.from('guides').select('slug, updated_at, last_audited_at').eq('is_active', true),
    supabase.from('comparisons').select('slug, updated_at, last_audited_at').eq('is_active', true),
    supabase.from('definitions').select('slug, updated_at').eq('is_active', true),
    supabase.from('integrations').select('slug, updated_at').eq('is_active', true),
    supabase.from('alternatives').select('slug, updated_at, last_audited_at').eq('is_active', true),
    supabase.from('stacks').select('slug, updated_at').eq('is_active', true).eq('is_approved', true),
    supabase.from('blog_posts').select('slug, updated_at').eq('is_published', true),
  ])

  const guideEntries: MetadataRoute.Sitemap = (guidesRes.data ?? []).map((g) => ({
    url: `${baseUrl}/resources/guides/${g.slug}`,
    lastModified: latest(g.updated_at, g.last_audited_at),
    changeFrequency: "weekly",
    priority: 0.8
  }))

  const compareEntries: MetadataRoute.Sitemap = (comparisonsRes.data ?? []).map((c) => ({
    url: `${baseUrl}/compare/${c.slug}`,
    lastModified: latest(c.updated_at, c.last_audited_at),
    changeFrequency: "weekly",
    priority: 0.7
  }))

  const definitionEntries: MetadataRoute.Sitemap = (definitionsRes.data ?? []).map((d) => ({
    url: `${baseUrl}/definitions/${d.slug}`,
    lastModified: d.updated_at,
    changeFrequency: "monthly",
    priority: 0.7
  }))

  const integrationEntries: MetadataRoute.Sitemap = (integrationsRes.data ?? []).map((i) => ({
    url: `${baseUrl}/integrations/${i.slug}`,
    lastModified: i.updated_at,
    changeFrequency: "weekly",
    priority: 0.8
  }))

  const alternativeEntries: MetadataRoute.Sitemap = (alternativesRes.data ?? []).map((a) => ({
    url: `${baseUrl}/alternatives/${a.slug}`,
    lastModified: latest(a.updated_at, a.last_audited_at),
    changeFrequency: "weekly",
    priority: 0.8
  }))

  const stackEntries: MetadataRoute.Sitemap = (stacksRes.data ?? []).map((s) => ({
    url: `${baseUrl}/stacks/${s.slug}`,
    lastModified: s.updated_at,
    changeFrequency: "weekly",
    priority: 0.8
  }))

  const blogEntries: MetadataRoute.Sitemap = (blogRes.data ?? []).map((b) => ({
    url: `${baseUrl}/blog/${b.slug}`,
    lastModified: b.updated_at,
    changeFrequency: "weekly",
    priority: 0.8
  }))

  // Hub pages list the rows below them, so a hub changes when its newest row does.
  // Audit 2026-11-07: these had no lastModified at all.
  // A future date (a vendor's announced change) is never a lastModified.
  const nowMs = Date.now()
  const newestOf = (rows: any[] | null | undefined, ...keys: string[]) =>
    latest(...(rows ?? []).flatMap((r) => keys.map((k) => r[k])).filter((d) => !d || Date.parse(d) <= nowMs))
  // The changelog page changes when an entry is added. published_at is the vendor's
  // date and can be back-dated, so also take the newest verified_at.
  const [{ data: clByPublished }, { data: clByVerified }] = await Promise.all([
    supabase.from('changelog').select('published_at').order('published_at', { ascending: false, nullsFirst: false }).limit(1),
    supabase.from('changelog').select('verified_at').order('verified_at', { ascending: false, nullsFirst: false }).limit(1),
  ])
  const changelogRows = [...(clByPublished ?? []), ...(clByVerified ?? [])]
  const newestCompare = newestOf(comparisonsRes.data, 'updated_at', 'last_audited_at')
  const newestGuide = newestOf(guidesRes.data, 'updated_at', 'last_audited_at')

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/compare`, lastModified: newestCompare, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/alternatives`, lastModified: newestOf(alternativesRes.data, 'updated_at', 'last_audited_at'), changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/definitions`, lastModified: newestOf(definitionsRes.data, 'updated_at'), changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/submit`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/submit-agency`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/ai-automation-agencies/get-matched`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/search`, changeFrequency: "daily", priority: 0.5 },
    // The two text feeds for AI systems (2026-12-13).
    // Dated by the newest real change to any agent, never by "now".
    { url: `${baseUrl}/llms.txt`, lastModified: newestOverall, changeFrequency: "daily", priority: 0.5 },
    { url: `${baseUrl}/llms-full.txt`, lastModified: newestOverall, changeFrequency: "daily", priority: 0.4 },
    { url: `${baseUrl}/integrations`, lastModified: newestOf(integrationsRes.data, 'updated_at'), changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/resources`, lastModified: latest(newestGuide, newestCompare), changeFrequency: "weekly", priority: 0.5 },
    { url: `${baseUrl}/resources/comparisons`, lastModified: newestCompare, changeFrequency: "weekly", priority: 0.5 },
    { url: `${baseUrl}/resources/guides`, lastModified: newestGuide, changeFrequency: "weekly", priority: 0.5 },
    { url: `${baseUrl}/resources/newsletter`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/changelog`, lastModified: newestOf(changelogRows, 'published_at', 'verified_at'), changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/find-your-stack`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/stacks`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/stacks/submit`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/advertise`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/advertise/agencies`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/methodology`, changeFrequency: "monthly", priority: 0.6 },
    // Added 2026-11-16: these four were live and indexable but missing from the sitemap.
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/mcp-servers`, lastModified: newestOverall, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/find`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${baseUrl}/blog`, lastModified: newestOf(blogRes.data, 'updated_at'), changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/ai-automation-agencies`, lastModified: newestOf(agencies, 'updated_at'), changeFrequency: "daily", priority: 0.8 },
  ];

  // Newsletter issues are hand-built pages (app/resources/newsletter/<date>/),
  // linked from /resources/newsletter but in no table, so until 2026-12-04 none
  // of them was in the sitemap. ADD THE DATE HERE WHEN AN ISSUE IS PUBLISHED
  // (the folder name is the date).
  const NEWSLETTER_ISSUES = ['2026-07-14', '2026-07-28', '2026-08-12', '2026-09-08', '2026-09-22', '2026-10-07', '2026-10-21', '2026-11-04', '2026-11-18', '2026-12-02', '2026-12-16', '2026-12-30']
  const newsletterEntries: MetadataRoute.Sitemap = NEWSLETTER_ISSUES.map((d) => ({
    url: `${baseUrl}/resources/newsletter/${d}`,
    lastModified: new Date(d + 'T00:00:00Z'),
    changeFrequency: 'yearly',
    priority: 0.4,
  }))

  return [
    { url: baseUrl, lastModified: newestOverall, changeFrequency: "daily", priority: 1 },
    ...staticEntries,
    ...categoryEntries,
    ...categoryIndustryEntries,
    ...definitionEntries,
    ...compareEntries,
    ...guideEntries,
    ...integrationEntries,
    ...alternativeEntries,
    ...stackEntries,
    ...blogEntries,
    ...newsletterEntries,
    ...agentEntries,
    ...testEntries,
    ...agencyEntries,
    ...agencyPageEntries,
  ];
}
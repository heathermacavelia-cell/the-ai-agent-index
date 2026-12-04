import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Agent } from "@/types/agent";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "Supabase env vars NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are not set."
  );
}

// ---------------------------------------------------------------------------
// PREVIEW SWITCH for the 2026-12 category move. TEMPORARY - REMOVE AT CUTOVER.
//
// Vercel preview builds read the SAME database as the live site, so agents
// cannot be moved to their new categories just to look at a preview: the live
// site would lose them. Instead the checked placement list sits in the table
// `category_moves`, and the view `agents_category_preview` is the `agents`
// table with primary_category replaced for the rows on that list.
//
// On a PREVIEW build only (Vercel sets VERCEL_ENV to "preview" itself), every
// READ of `agents` goes to that view. Writes still go to the real table, and
// production never takes this path. Every Supabase client in the app is made
// in this file, so this one wrapper covers every page, feed and API route.
//
// AT CUTOVER: one UPDATE copies category_moves into agents.primary_category,
// then this block and the three withPreviewCategories() calls come out, and
// the view and table are dropped.
// ---------------------------------------------------------------------------
const PREVIEW_AGENTS_VIEW = "agents_category_preview";
const IS_CATEGORY_PREVIEW = process.env.VERCEL_ENV === "preview";

function withPreviewCategories<T>(client: T): T {
  if (!IS_CATEGORY_PREVIEW || !client) return client;
  const c = client as any;
  const from = c.from.bind(c);
  c.from = (table: string) => {
    if (table !== "agents") return from(table);
    const real = from("agents");
    return new Proxy(real, {
      get(target, prop, receiver) {
        if (prop === "select") {
          return (...args: unknown[]) => from(PREVIEW_AGENTS_VIEW).select(...args);
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
  };
  return client;
}

// Public anon client — safe for browser, read-only after RLS is enabled
export const supabase = supabaseUrl && supabaseAnonKey
  ? withPreviewCategories(createSupabaseClient(supabaseUrl, supabaseAnonKey))
  : null as any;

export function createClient() {
  return withPreviewCategories(createSupabaseClient(supabaseUrl ?? "", supabaseAnonKey ?? ""));
}

// Server-side only — bypasses RLS, never exposed to browser
// Use this in all API routes that do writes
export function createServiceClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return withPreviewCategories(createSupabaseClient(supabaseUrl ?? "", serviceKey));
}

export async function fetchAllAgents(): Promise<Agent[]> {
  if (!supabaseUrl || !supabaseAnonKey) return [];
  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });
  if (error) {
    console.error("Error fetching agents", error);
    return [];
  }
  return (data as Agent[] | null) ?? [];
}

export async function fetchFeaturedAgents(): Promise<Agent[]> {
  if (!supabaseUrl || !supabaseAnonKey) return [];
  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("name", { ascending: true });
  if (error) {
    console.error("Error fetching featured agents", error);
    return [];
  }
  return (data as Agent[] | null) ?? [];
}

export async function fetchAgentsByCategory(categorySlug: string): Promise<Agent[]> {
  if (!supabaseUrl || !supabaseAnonKey) return [];
  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("is_active", true)
    .eq("primary_category", categorySlug)
    .order("name", { ascending: true });
  if (error) {
    console.error("Error fetching agents by category", error);
    return [];
  }
  return (data as Agent[] | null) ?? [];
}

export async function fetchAgentsByCategoryAndIndustry(
  categorySlug: string,
  industry: string
): Promise<Agent[]> {
  if (!supabaseUrl || !supabaseAnonKey) return [];
  const { data, error } = await supabase
    .from("agents")
    .select("id, slug, name, developer, website_url, favicon_domain, short_description, primary_category, customer_segment, pricing_model, capability_tags, last_verified_at, is_featured")
    .eq("is_active", true)
    .eq("primary_category", categorySlug)
    .contains("industry_tags", [industry])
    .order("editorial_rating", { ascending: false, nullsFirst: false });
  if (error) {
    console.error("Error fetching agents by category and industry", error);
    return [];
  }
  return (data as Agent[] | null) ?? [];
}

export async function fetchAgentBySlug(slug: string): Promise<Agent | null> {
  if (!supabaseUrl || !supabaseAnonKey) return null;
  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) {
    console.error("Error fetching agent by slug", error);
    return null;
  }
  return (data as Agent | null) ?? null;
}
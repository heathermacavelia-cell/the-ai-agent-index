export interface Agency {
    id: string
    name: string
    slug: string
    website_url: string | null
    logo_url: string | null
    favicon_domain: string | null
    short_description: string
    long_description: string | null
    meta_title: string | null
    meta_description: string | null
    founded_year: number | null
    headquarters: string | null
    regions_served: string[]
    team_size: string | null
    company_type: string | null
    service_tags: string[]
    industry_tags: string[]
    tool_specializations: string[]
    pricing_model: string | null
    hourly_rate_range: string | null
    minimum_project_budget: string | null
    is_verified: boolean
    is_featured: boolean
    is_active: boolean
    vendor_claimed: boolean
    vendor_managed: boolean
    vendor_hook: string | null
    clutch_url: string | null
    clutch_rating: number | null
    trustpilot_url: string | null
    trustpilot_rating: number | null
    linkedin_url: string | null
    same_as_urls: string[]
    rating_avg: number
    rating_count: number
    portfolio_count: number
    client_segments?: string[]
    // PRIVATE. Never render these and never pass them to a client component
    // un-stripped - see lib/agencyTier.ts toPublicAgency (2026-09-21c leak).
    contact_email: string | null
    submission_notes: string | null
    // See lib/agencyTier.ts for what each tier shows (rebuilt 2026-12-09).
    listing_tier: 'basic' | 'free' | 'legacy' | 'reviewed' | 'verified'
    // What the submit form captured ('review' = chose Verified Agency since
    // 2026-12-09, the $39 review before). Never drives the badge.
    submitted_tier?: 'self' | 'review' | null
    // The service the agency ranks under; the first one it picked on the form.
    primary_service?: string | null
    // End of the paid Verified Agency year. Set by SQL with listing_tier 'verified'.
    verified_until?: string | null
    // When the listing first went live (trigger agencies_went_live, 2026-12-11).
    went_live_at?: string | null
    // Opted out of our emails: no quote form on the page, no quote button on the card.
    queue_emails_opt_out?: boolean | null
    // Verified only: the agency's own split of its work, {service tag: percent}. See lib/agencyList.ts.
    service_focus?: Record<string, number> | null
    created_at: string
    updated_at: string
    last_verified_at: string | null
    // Set by Heather (SQL) when she has editorially reviewed a FREE agency. Only effect: the
    // outbound links lose rel="ugc". No badge, logo or placement - those stay paid. 2026-09-25.
    editorial_reviewed_at?: string | null
    featured_hook: string | null;
  featured_subhook: string | null;
  banner_image_url: string | null;
  banner_color: string | null;
  cta_text: string | null;
  cta_url: string | null;
  demo_video_url: string | null;
  demo_video_type: string | null;
  }
  
  export interface AgencyReview {
    id: string
    agency_id: string
    rating: number
    comment: string | null
    reviewer_name: string | null
    reviewer_company: string | null
    project_type: string | null
    is_approved: boolean
    created_at: string
  }
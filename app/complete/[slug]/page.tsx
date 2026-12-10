// The personal 'complete your listing' page (2026-12-10). Opened from a signed
// link in our email: no login. It shows only the questions this listing lacks.
import type { Metadata } from 'next'
import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase'
import { COMPLETE_ROW_COLUMNS, anyMissing, missingFields, type CompleteRow } from '@/lib/completeForm'
import { completeSignature, isCompletable } from '@/lib/completeListing'
import { siteOf } from '@/lib/vendorForm'
import CompleteListingForm from '@/components/CompleteListingForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Complete your listing | The AI Agent Index',
  robots: { index: false, follow: false },
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div style={{ maxWidth: '720px', margin: '0 auto', padding: '2.5rem 1.25rem 4rem' }}>{children}</div>
}
function Message({ title, text }: { title: string; text: string }) {
  return (
    <Shell>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: '0 0 0.75rem' }}>{title}</h1>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6 }}>{text}</p>
    </Shell>
  )
}

export default async function CompleteListingPage({ params, searchParams }: { params: { slug: string }; searchParams: { t?: string } }) {
  const slug = params.slug
  const token = typeof searchParams?.t === 'string' ? searchParams.t : ''
  if (!token || token !== completeSignature(slug)) {
    return <Message title="This link is not valid" text="Please open the link from our email again. If it still does not work, reply to that email and we will help." />
  }
  const supabase = createServiceClient()
  const { data } = await supabase
    .from('agents')
    .select('id, slug, name, is_active, last_verified_at, vendor_supplied, price_currency, ' + COMPLETE_ROW_COLUMNS)
    .eq('slug', slug)
    .maybeSingle()
  const row = data as unknown as (CompleteRow & { id: string; slug: string; name: string; is_active: boolean; last_verified_at: string | null; vendor_supplied: boolean; price_currency: string | null }) | null
  if (!row || !isCompletable(row)) {
    return <Message title="Nothing to complete here" text="This listing does not use this form. If you want something changed on it, reply to our email and we will help." />
  }
  const missing = missingFields(row)
  if (!anyMissing(missing)) {
    return <Message title="This listing is complete" text="Every detail this form asks for is already on the listing. Thank you." />
  }
  const { data: waiting } = await supabase.from('agent_completion_requests').select('id').eq('agent_id', row.id).eq('status', 'pending').limit(1)

  return (
    <Shell>
      <h1 style={{ fontSize: '1.625rem', fontWeight: 800, color: '#111827', margin: '0 0 0.5rem' }}>Complete the {row.name} listing</h1>
      <p style={{ fontSize: '0.9375rem', color: '#374151', lineHeight: 1.6, margin: '0 0 0.5rem' }}>
        Your listing: <Link href={'/agents/' + row.slug} target="_blank" style={{ color: '#2563EB' }}>theaiagentindex.com/agents/{row.slug}</Link>
      </p>
      {waiting && waiting.length > 0 && (
        <p style={{ fontSize: '0.875rem', color: '#92400E', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '0.5rem', padding: '0.625rem 0.875rem', margin: '0.75rem 0 0' }}>
          We already have answers from you waiting for review. Sending this form again replaces them.
        </p>
      )}
      <CompleteListingForm slug={row.slug} token={token} name={row.name} site={siteOf(row.website_url ?? '')} missing={missing} currency={row.price_currency ?? 'USD'} />
    </Shell>
  )
}

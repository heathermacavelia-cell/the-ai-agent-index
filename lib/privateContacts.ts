// PRIVATE CONTACT ADDRESSES (2026-12-10).
//
// The database lets the site's public key read every column of a LIVE row in
// `agents`, `agencies` and `stacks`. So a person's email address must never sit
// on a live row. A database trigger moves it into a private table the moment a
// row goes live (agent_contacts, agency_contacts, stack_contacts: service role
// only), and clears the column. A WAITING row keeps its address in the column,
// because waiting rows are not readable by the public key and the queue code
// filters on that column.
//
// THE RULE FOR CODE: never read submitter_email / contact_email straight off a
// row that may be live. Go through the helpers here. They return the address on
// the row when there is one, and the private copy otherwise, so they are right
// for waiting rows, live rows, and rows from before the move.
//
// Every helper needs the SERVICE client. A failed read of a private table (for
// instance before the table exists) is treated as "no private copy".
import type { SupabaseClient } from '@supabase/supabase-js'

type Db = SupabaseClient<any, any, any>

export interface AgentEmails {
  submitter_email: string | null
  contact_email: string | null
}

const val = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null)

async function privateRow(db: Db, table: string, key: string, id: string, columns: string): Promise<Record<string, unknown> | null> {
  try {
    const { data, error } = await db.from(table).select(columns).eq(key, id).maybeSingle()
    if (error) return null
    return (data as Record<string, unknown> | null) ?? null
  } catch {
    return null
  }
}

async function privateRows(db: Db, table: string, columns: string): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = []
  try {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select(columns).range(from, from + 999)
      if (error) return out
      const rows = (data ?? []) as unknown as Record<string, unknown>[]
      out.push(...rows)
      if (rows.length < 1000) return out
    }
  } catch {
    return out
  }
}

// ---------- agents ----------

export async function agentEmails(db: Db, id: string, row?: Partial<AgentEmails> | null): Promise<AgentEmails> {
  const priv = await privateRow(db, 'agent_contacts', 'agent_id', id, 'submitter_email, contact_email')
  return {
    submitter_email: val(row?.submitter_email) ?? val(priv?.submitter_email),
    contact_email: val(row?.contact_email) ?? val(priv?.contact_email),
  }
}

// Every private agent address, keyed by agent id. For jobs that walk all live listings.
export async function loadAgentContacts(db: Db): Promise<Map<string, AgentEmails>> {
  const map = new Map<string, AgentEmails>()
  for (const r of await privateRows(db, 'agent_contacts', 'agent_id, submitter_email, contact_email')) {
    map.set(String(r.agent_id), { submitter_email: val(r.submitter_email), contact_email: val(r.contact_email) })
  }
  return map
}

// Ids of listings whose PRIVATE copy holds this address (either kind).
export async function agentIdsByPrivateEmail(db: Db, email: string): Promise<string[]> {
  const ids = new Set<string>()
  for (const column of ['contact_email', 'submitter_email']) {
    try {
      const { data, error } = await db.from('agent_contacts').select('agent_id').ilike(column, email)
      if (!error) for (const r of (data ?? []) as { agent_id: string }[]) ids.add(r.agent_id)
    } catch { /* no private copy */ }
  }
  return Array.from(ids)
}

// Belt and braces beside the database trigger: called right after a row is set
// live. Clears the column ONLY after the private copy was written.
export async function moveAgentContactOffRow(db: Db, id: string): Promise<void> {
  try {
    const { data: row } = await db.from('agents').select('is_active, submitter_email, contact_email').eq('id', id).maybeSingle()
    if (!row || !row.is_active || (!val(row.submitter_email) && !val(row.contact_email))) return
    const priv = await privateRow(db, 'agent_contacts', 'agent_id', id, 'submitter_email, contact_email')
    const { error } = await db.from('agent_contacts').upsert({
      agent_id: id,
      submitter_email: val(row.submitter_email) ?? val(priv?.submitter_email),
      contact_email: val(row.contact_email) ?? val(priv?.contact_email),
      updated_at: new Date().toISOString(),
    })
    if (error) { console.error('agent_contacts write failed, address left on the row:', error.message); return }
    await db.from('agents').update({ submitter_email: null, contact_email: null }).eq('id', id)
  } catch (e) {
    console.error('moveAgentContactOffRow failed:', e)
  }
}

// ---------- agencies ----------

export async function agencyEmail(db: Db, id: string, rowValue?: string | null): Promise<string | null> {
  if (val(rowValue)) return val(rowValue)
  const priv = await privateRow(db, 'agency_contacts', 'agency_id', id, 'contact_email')
  return val(priv?.contact_email)
}

export async function loadAgencyContacts(db: Db): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  for (const r of await privateRows(db, 'agency_contacts', 'agency_id, contact_email')) {
    const email = val(r.contact_email)
    if (email) map.set(String(r.agency_id), email)
  }
  return map
}

export async function moveAgencyContactOffRow(db: Db, id: string): Promise<void> {
  try {
    const { data: row } = await db.from('agencies').select('is_active, contact_email').eq('id', id).maybeSingle()
    if (!row || !row.is_active || !val(row.contact_email)) return
    const { error } = await db.from('agency_contacts').upsert({ agency_id: id, contact_email: row.contact_email, updated_at: new Date().toISOString() })
    if (error) { console.error('agency_contacts write failed, address left on the row:', error.message); return }
    await db.from('agencies').update({ contact_email: null }).eq('id', id)
  } catch (e) {
    console.error('moveAgencyContactOffRow failed:', e)
  }
}

// ---------- stacks ----------

export async function stackEmail(db: Db, id: string, rowValue?: string | null): Promise<string | null> {
  if (val(rowValue)) return val(rowValue)
  const priv = await privateRow(db, 'stack_contacts', 'stack_id', id, 'submitter_email')
  return val(priv?.submitter_email)
}

export async function moveStackContactOffRow(db: Db, id: string): Promise<void> {
  try {
    const { data: row } = await db.from('stacks').select('is_active, is_approved, submitter_email').eq('id', id).maybeSingle()
    if (!row || !row.is_active || !row.is_approved || !val(row.submitter_email)) return
    const { error } = await db.from('stack_contacts').upsert({ stack_id: id, submitter_email: row.submitter_email, updated_at: new Date().toISOString() })
    if (error) { console.error('stack_contacts write failed, address left on the row:', error.message); return }
    await db.from('stacks').update({ submitter_email: null }).eq('id', id)
  } catch (e) {
    console.error('moveStackContactOffRow failed:', e)
  }
}

// Ids of agencies whose PRIVATE copy holds this address.
export async function agencyIdsByPrivateEmail(db: Db, email: string): Promise<string[]> {
  try {
    const { data, error } = await db.from('agency_contacts').select('agency_id').ilike('contact_email', email)
    if (error) return []
    return ((data ?? []) as { agency_id: string }[]).map((r) => r.agency_id)
  } catch {
    return []
  }
}

// ONE PLACE FOR "TELL HEATHER" (2026-12-10). Every form a visitor or vendor can
// submit must put a line in the hello@ inbox, or nobody knows to look.
// Sent with Resend directly, NOT lib/email.ts sendEmail(), because sendEmail()
// adds every recipient to the newsletter list.
// It never throws: a failed notice must not fail the visitor's submission.
import { Resend } from 'resend'

export const ADMIN_INBOX = 'hello@theaiagentindex.com'
const SITE = 'https://theaiagentindex.com'

export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** lines: [label, value] pairs, escaped here. adminPath: where to act, e.g. '/admin/reviews'. */
export async function notifyAdmin(subject: string, lines: [string, unknown][], adminPath?: string | null, note?: string): Promise<boolean> {
  try {
    if (!process.env.RESEND_API_KEY) return false
    const resend = new Resend(process.env.RESEND_API_KEY)
    const rows = lines
      .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
      .map(([k, v]) => `<p style="margin:0 0 6px"><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</p>`)
      .join('')
    const html =
      `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;font-size:14px;color:#111827">` +
      (note ? `<p style="margin:0 0 12px">${escapeHtml(note)}</p>` : '') + rows +
      (adminPath ? `<p style="margin:14px 0 0"><a href="${SITE}${adminPath}" style="color:#2563EB">Open the admin page</a></p>` : '') +
      `</div>`
    const { error } = await resend.emails.send({
      from: 'The AI Agent Index <hello@theaiagentindex.com>',
      to: ADMIN_INBOX,
      subject: subject.slice(0, 180),
      html,
    })
    if (error) { console.error('[notifyAdmin] send failed:', error); return false }
    return true
  } catch (e) {
    console.error('[notifyAdmin] failed:', e)
    return false
  }
}

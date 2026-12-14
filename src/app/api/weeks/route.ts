// Weeks-lived count for the main site (yizhouyu.dev) — returns the number only, never the birth date.
import { SERVER_CONFIG } from '../../lib/server-config'
import { weeksLived } from '../../utils/weeks-lived'

export const dynamic = 'force-dynamic'

export function GET() {
  const weeks = weeksLived(SERVER_CONFIG.BIRTH_DATE, Date.now())
  // not cached: a cached answer stayed on last week's number after the week turned, while /weeks/ showed the new one
  return Response.json({ weeks }, { headers: { 'Cache-Control': 'no-store' } })
}

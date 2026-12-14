// Weeks lived: one formula for the page, the hero and /weeks/api/weeks (which yizhouyu.dev's home page reads), so the
// numbers always agree. Counted from midnight UTC of the birth date, so the server's render and the visitor's browser
// (any time zone) give the same number and nothing changes after the page loads.
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

export function weeksLived(birthDate: string, now: number): number {
  const [y, m, d] = birthDate.split('-').map(Number)
  return Math.max(0, Math.floor((now - Date.UTC(y, m - 1, d)) / WEEK_MS))
}

// The grid's years. Each one starts in the week of the same calendar day as the timeline's start (the first of the birth
// month, lib/server-config.ts), so every "Age N" marker sits at the same place in its year.

const DAY = 24 * 60 * 60 * 1000
const utc = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** The Sunday that starts the week of a 'YYYY-MM-DD' date, as 'YYYY-MM-DD' (UTC, so every time zone agrees). */
export function sundayOf(date: string): string {
  const t = utc(date)
  return iso(t - new Date(t).getUTCDay() * DAY)
}

/** The Sunday that starts each year of the grid, from the start year to endYear + 1 (index 0: the first week). */
export function birthdayWeeks(startDate: string, endYear: number): string[] {
  const [y0, m, d] = startDate.split('-')
  const out: string[] = []
  for (let y = Number(y0); y <= endYear + 1; y++) out.push(sundayOf(`${y}-${m}-${d}`))
  return out
}

// What the browser gets instead of the birth date. The grid only needs to know in which week each birthday falls (the
// Sunday that week starts on), so that is all that leaves the server: never the day itself, in any form. The events
// that sit on the birth date's day and month (being born, the life-expectancy markers) move to the Sunday of their week,
// which puts them in exactly the same box. tests/no-birth-date.test.mjs checks the page for the date.
import type { EventsData } from '../data/life-events'

const DAY = 24 * 60 * 60 * 1000
const utc = (s: string) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** The Sunday that starts the week of a 'YYYY-MM-DD' date, as 'YYYY-MM-DD' (UTC, so every time zone agrees). */
export function sundayOf(date: string): string {
  const t = utc(date)
  return iso(t - new Date(t).getUTCDay() * DAY)
}

/** The Sunday of the birthday's week in every year from the birth year to endYear + 1 (index 0: the week of birth). */
export function birthdayWeeks(birthDate: string, endYear: number): string[] {
  const [y0, m, d] = birthDate.split('-')
  const out: string[] = []
  for (let y = Number(y0); y <= endYear + 1; y++) out.push(sundayOf(`${y}-${m}-${d}`))
  return out
}

/** The events, with those on the birth date's day and month (any year) moved to the Sunday of their week. */
export function publicEvents(events: EventsData, birthDate: string): EventsData {
  const md = birthDate.slice(4) // '-MM-DD'
  const out: EventsData = {}
  for (const [date, list] of Object.entries(events)) {
    const key = date.slice(4) === md ? sundayOf(date) : date
    out[key] = (out[key] || []).concat(list)
  }
  return out
}

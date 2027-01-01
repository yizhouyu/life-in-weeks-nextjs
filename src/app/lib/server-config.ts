// Server-side configuration. Runs only on the server.
//
// The timeline starts on the first day of the birth month: REAL_BIRTH_DATE ('YYYY-MM-DD' or 'YYYY-MM') gives the year and
// month, and nothing else of it is used. Every year of the grid, the hero count and both APIs count from that day.
function startOfBirthMonth(): string {
  const m = /^(\d{4})-(\d{2})/.exec(process.env.REAL_BIRTH_DATE || '')
  if (!m) throw new Error('Environment variable REAL_BIRTH_DATE (YYYY-MM-DD or YYYY-MM) is required. Please check your .env.local file.')
  return `${m[1]}-${m[2]}-01`
}

export const SERVER_CONFIG = {
  /** 'YYYY-MM-01': the first day of the birth month */
  START_DATE: startOfBirthMonth(),
}

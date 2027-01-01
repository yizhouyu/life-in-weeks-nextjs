// Test helper, preloaded into `next start` with --import: while FAKE_NOW_FILE is set, Date.now() returns the number of
// milliseconds written in that file (read on every call, so the test can move the clock between requests).
import { readFileSync } from 'node:fs'

const file = process.env.FAKE_NOW_FILE
if (file) {
  const real = Date.now
  Date.now = () => {
    try {
      const n = Number(readFileSync(file, 'utf8'))
      return Number.isFinite(n) && n > 0 ? n : real()
    } catch { return real() }
  }
}

// The birth date never reaches the browser: not in the page's HTML (nor the props React sends with it), not in the APIs,
// and not in the grid once it is drawn (tooltips, attributes). The birthday markers say "Birthday · Turned 25" / "Turns 85".
//   yarn build && yarn test                       (starts `next start` on a free port; REAL_BIRTH_DATE from .env.local)
//   BASE_URL=https://… REAL_BIRTH_DATE=… yarn test (checks a running copy instead)
// The grid check runs in Chrome through playwright-core when it is there (npm i --no-save playwright-core); else skipped.
// Nothing here prints the date: a failure names only the format that was found.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const fromEnvFile = () => {
  try { return (readFileSync(ROOT + '.env.local', 'utf8').match(/^REAL_BIRTH_DATE\s*=\s*["']?([\d-]+)/m) || [])[1] } catch { return undefined }
}
const BIRTH = process.env.REAL_BIRTH_DATE || fromEnvFile()

// the date in the forms a page could write it
function forms(date) {
  const [y, m, d] = date.split('-').map(Number), dt = new Date(Date.UTC(y, m - 1, d))
  const mon = dt.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }), month = dt.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })
  const p = n => String(n).padStart(2, '0')
  return {
    iso: `${y}-${p(m)}-${p(d)}`, slashes: `${y}/${p(m)}/${p(d)}`, us: `${m}/${d}/${y}`, usPadded: `${p(m)}/${p(d)}/${y}`,
    short: `${mon} ${d}, ${y}`, long: `${month} ${d}, ${y}`, dayFirst: `${d} ${mon} ${y}`, zh: `${y}年${m}月${d}日`,
  }
}
const found = (text, date) => Object.entries(forms(date)).filter(([, f]) => text.includes(f)).map(([k]) => k)

let base = process.env.BASE_URL, server = null
const freePort = () => new Promise(r => { const s = createServer(); s.listen(0, () => { const { port } = s.address(); s.close(() => r(port)) }) })
test.before(async () => {
  if (base || !BIRTH) return
  assert.ok(existsSync(ROOT + '.next/BUILD_ID'), 'run `yarn build` first')
  const port = await freePort()
  server = spawn(ROOT + 'node_modules/.bin/next', ['start', '-p', String(port)], { cwd: ROOT, stdio: 'ignore' })
  base = `http://localhost:${port}`
  for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/api/weeks')).ok) return } catch { } await new Promise(r => setTimeout(r, 200)) }
  throw new Error('next start did not answer')
})
test.after(() => { if (server) server.kill() })
const skip = BIRTH ? false : 'REAL_BIRTH_DATE is not set (.env.local)'

test('the page and its props never carry the birth date', { skip }, async () => {
  const html = await (await fetch(base + '/')).text()
  assert.ok(html.includes('weeks-title'), 'the page rendered')
  assert.deepEqual(found(html, BIRTH), [], 'the birth date is in the HTML')
  for (const key of ['startDate', 'startMonth', 'startDay', 'birthMonth', 'birthDay', 'lifeExpectancyDate']) assert.ok(!html.includes(`"${key}"`), `prop ${key} is sent`)
})

test('the APIs give a count and months, never the birth date', { skip }, async () => {
  for (const path of ['/api/weeks', '/api/milestones']) assert.deepEqual(found(await (await fetch(base + path)).text(), BIRTH), [], path)
})

let chromium = null
try { ({ chromium } = await import('playwright-core')) } catch { }
test('the drawn grid never shows the birth date; a birthday says "Turned N" or "Turns N"', { skip: skip || (!chromium && 'playwright-core is not installed') }, async () => {
  const browser = await chromium.launch({ channel: 'chrome', downloadsPath: `/tmp/weeks-test-dl-${process.pid}` })
  try {
    for (const tz of ['America/New_York', 'Asia/Shanghai']) {
      const page = await (await browser.newContext({ timezoneId: tz, viewport: { width: 1440, height: 900 } })).newPage()
      await page.goto(base + '/')
      await page.waitForSelector('.weeks-grid-container.is-ready .btn.birthday')
      assert.deepEqual(found(await page.content(), BIRTH), [], `${tz}: the birth date is in the drawn page`)
      const tips = await page.$$eval('.btn.birthday', bs => bs.map(b => b.getAttribute('title') || ''))
      assert.ok(tips.length > 50, 'birthday markers drawn')
      for (const t of tips) assert.match(t, /^(Birthday · Turned \d+|Birthday · Turns \d+|Turns \d+)$/)
      const dates = await page.$$eval('.row-cells .btn:not(.birthday)', bs => bs.map(b => b.dataset.date))
      assert.equal(new Set(dates).size, dates.length, `${tz}: every week once`)
    }
  } finally { await browser.close() }
})

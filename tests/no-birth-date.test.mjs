// The timeline counts from the first day of the birth month (src/app/lib/server-config.ts): the grid's years, the "Age N"
// markers, the hero count and both APIs. These checks run the built app (`next start`):
//   yarn build && yarn test
//   BASE_URL=https://… REAL_BIRTH_DATE=… yarn test   (checks a running copy; the checks that start their own servers skip)
// REAL_BIRTH_DATE comes from the environment or .env.local; without one a made-up date in the same format is used, which
// tests the same code. The grid check runs in a browser through playwright-core when it is there
// (npm i --no-save playwright-core; PW_CHANNEL= picks the browser, default chrome, empty for Playwright's Chromium).
// Nothing here prints a date: a failure names the format that was found, or gives counts.
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync, existsSync, writeFileSync, mkdtempSync, rmSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:net'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const fromEnvFile = () => {
  try { return (readFileSync(ROOT + '.env.local', 'utf8').match(/^REAL_BIRTH_DATE\s*=\s*["']?([\d-]+)/m) || [])[1] } catch { return undefined }
}
const MADE_UP = '1990-07-17'
const BIRTH = process.env.REAL_BIRTH_DATE || fromEnvFile() || MADE_UP
const MONTH = BIRTH.slice(0, 7)
const DAYS_IN_MONTH = new Date(Date.UTC(+MONTH.slice(0, 4), +MONTH.slice(5, 7), 0)).getUTCDate()
const dayOf = d => `${MONTH}-${String(d).padStart(2, '0')}`
// the timeline's own start day is on the page by design; a birth date on the 1st is that day
const formsCheck = BIRTH.slice(8) === '01' ? 'the birth date is the first of the month, the start of the timeline' : false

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

// A `next start` of the built app with its own REAL_BIRTH_DATE and, with a clock file, its own clock (tests/helpers/fake-clock.mjs)
const freePort = () => new Promise(r => { const s = createServer(); s.listen(0, () => { const { port } = s.address(); s.close(() => r(port)) }) })
async function startApp(birthDate, clockFile) {
  const port = await freePort()
  const env = { ...process.env, REAL_BIRTH_DATE: birthDate, PORT: String(port) }
  if (clockFile) {
    env.FAKE_NOW_FILE = clockFile
    env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ''} --import ${pathToFileURL(ROOT + 'tests/helpers/fake-clock.mjs').href}`.trim()
  }
  const proc = spawn(ROOT + 'node_modules/.bin/next', ['start', '-p', String(port)], { cwd: ROOT, stdio: 'ignore', env })
  const stop = () => new Promise(r => { if (proc.exitCode !== null) return r(); proc.once('exit', r); proc.kill() })
  const url = `http://localhost:${port}`
  for (let i = 0; i < 300; i++) {
    try { if ((await fetch(url + '/api/weeks')).ok) return { url, stop } } catch { }
    await new Promise(r => setTimeout(r, 200))
  }
  await stop()
  throw new Error('next start did not answer')
}
// What anyone can fetch: the page's source (with the props React sends) and the two APIs
async function look(url) {
  const [page, weeks, milestones] = await Promise.all(['/', '/api/weeks', '/api/milestones'].map(async p => (await fetch(url + p)).text()))
  return { page, weeks, milestones }
}
const hash = s => createHash('sha256').update(s).digest('hex')
const built = existsSync(ROOT + '.next/BUILD_ID')
const local = process.env.BASE_URL ? 'BASE_URL is set (these checks start their own servers)' : !built ? 'run `yarn build` first' : false

// the first three checks share one server, stopped before the checks that start their own
let base = process.env.BASE_URL, app = null
const shared = async () => {
  if (!base) { assert.ok(built, 'run `yarn build` first'); app = await startApp(BIRTH); base = app.url }
  return base
}
const stopShared = async () => { if (app) { await app.stop(); app = null; base = undefined } }
test.after(stopShared)

test('the page and its props never carry the birth date', { skip: formsCheck }, async () => {
  const html = await (await fetch((await shared()) + '/')).text()
  assert.ok(html.includes('weeks-title'), 'the page rendered')
  assert.deepEqual(found(html, BIRTH), [], 'the birth date is in the HTML')
  for (const key of ['startDate', 'startMonth', 'startDay', 'birthMonth', 'birthDay', 'lifeExpectancyDate']) assert.ok(!html.includes(`"${key}"`), `prop ${key} is sent`)
})

test('the APIs give a count and months, never the birth date', { skip: formsCheck }, async () => {
  for (const path of ['/api/weeks', '/api/milestones']) assert.deepEqual(found(await (await fetch((await shared()) + path)).text(), BIRTH), [], path)
})

test('the JavaScript sent to the browser never carries the birth date', { skip: formsCheck || local }, () => {
  const files = []
  const walk = dir => { for (const f of readdirSync(dir)) { const p = join(dir, f); statSync(p).isDirectory() ? walk(p) : files.push(p) } }
  walk(ROOT + '.next/static')
  assert.ok(files.some(f => f.endsWith('.js')), 'the build has scripts')
  const hits = files.filter(f => found(readFileSync(f, 'utf8'), BIRTH).length)
  assert.equal(hits.length, 0, `${hits.length} file(s) in .next/static carry the birth date`)
})

let chromium = null
try { ({ chromium } = await import('playwright-core')) } catch { }
const channel = process.env.PW_CHANNEL ?? 'chrome'
test('the drawn grid never shows the birth date; a birthday says "Turned N" or "Turns N"', { skip: formsCheck || (!chromium && 'playwright-core is not installed') }, async () => {
  const browser = await chromium.launch({ ...(channel ? { channel } : {}), downloadsPath: `/tmp/weeks-test-dl-${process.pid}` })
  try {
    for (const tz of ['America/New_York', 'Asia/Shanghai']) {
      const page = await (await browser.newContext({ timezoneId: tz, viewport: { width: 1440, height: 900 } })).newPage()
      await page.goto((await shared()) + '/')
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

// The way the birth date was once worked out from this page: for every year take the days of the birth month that would
// put that year's "Age N" marker where it is, keep the days every year agrees on, then narrow them further with the
// week boundaries, the number of weeks, the hero count and the APIs. Here the app is started once for every day of the
// month as the birth date, at one fixed moment, and a day stays a candidate while everything it gives matches what the
// real one gives. All of them have to stay.
test('every day of the birth month stays a candidate', { skip: local }, async () => {
  await stopShared()
  const dir = mkdtempSync(join(tmpdir(), 'weeks-test-'))
  const clock = join(dir, 'now')
  writeFileSync(clock, String(Date.UTC(2026, 0, 15, 12)))
  const signals = ({ page, weeks, milestones }) => {
    const markers = JSON.parse((page.match(/birthdayWeeks\\?":(\[[^\]]*\])/) || [, '[]'])[1].replace(/\\"/g, '"'))
    const cells = markers.slice(1).map((s, i) => (Date.parse(s) - Date.parse(markers[i])) / 6048e5)
    return { markers, cells: cells.join(','), weeks, milestones, page: hash(page) }
  }
  const out = new Map()
  try {
    for (let d = 1; d <= DAYS_IN_MONTH; d++) { // one server at a time
      const a = await startApp(dayOf(d), clock)
      try { out.set(d, signals(await look(a.url))) } finally { await a.stop() }
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
  const real = out.get(Number(BIRTH.slice(8, 10)))
  assert.ok(real.markers.length > 50, 'the markers were read from the page')
  let candidates = [...out.keys()]
  const years = real.markers.length
  for (let y = 0; y < years; y++) candidates = candidates.filter(d => out.get(d).markers[y] === real.markers[y])
  const byMarkers = candidates.length
  for (const k of ['cells', 'weeks', 'milestones', 'page']) candidates = candidates.filter(d => out.get(d)[k] === real[k])
  assert.equal(byMarkers, DAYS_IN_MONTH, `the markers leave ${byMarkers} of ${DAYS_IN_MONTH} days`)
  assert.equal(candidates.length, DAYS_IN_MONTH, `the page and the APIs leave ${candidates.length} of ${DAYS_IN_MONTH} days`)
})

// Looking again every day does not help either: one visit a day for a year (366 days, at noon UTC), with a few different
// days of the month as the birth date, gives the same page and APIs on every one of those days.
test('a year of daily visits looks the same for any day of the birth month', { skip: local }, async () => {
  await stopShared()
  const dir = mkdtempSync(join(tmpdir(), 'weeks-test-'))
  const clock = join(dir, 'now')
  const day0 = Date.UTC(new Date().getUTCFullYear(), 0, 1, 12)
  writeFileSync(clock, String(day0))
  const births = [...new Set([Number(BIRTH.slice(8, 10)), 1, 9, 16, 23, DAYS_IN_MONTH])].map(dayOf)
  const runs = [] // per birth date: what the 366 visits saw
  try {
    for (const b of births) { // one server at a time
      const a = await startApp(b, clock), seen = []
      try {
        for (let i = 0; i < 366; i++) {
          writeFileSync(clock, String(day0 + i * 864e5))
          const s = await look(a.url)
          seen.push({ key: hash(s.page) + hash(s.weeks) + hash(s.milestones), weeks: s.weeks })
        }
      } finally { await a.stop() }
      runs.push(seen)
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
  const weeksChanged = runs[0].filter((s, i) => i && s.weeks !== runs[0][i - 1].weeks).length
  assert.ok(weeksChanged >= 50, `the clock moved the count (${weeksChanged} changes)`)
  const differ = runs[0].filter((s, i) => runs.some(r => r[i].key !== s.key)).length
  assert.equal(differ, 0, `${differ} of 366 days look different for different days of birth`)
})

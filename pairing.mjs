import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
const fallback =
  homedir() +
  '/Library/Caches/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-mac-arm64/chrome-headless-shell'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(fallback) ? fallback : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
import assert from 'node:assert/strict'
const online = process.argv.includes('--online')
// Keep automated clients out of the real Play Now discovery queue.
let queue
function isolate() {
  queue =
    'T' +
    Math.floor(Math.random() * 36 ** 5)
      .toString(36)
      .toUpperCase()
      .padStart(5, '0')
}
isolate()
async function open(mobile = false) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1024, height: 720 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.on('pageerror', (e) => {
    throw e
  })
  await page.route(/\/matchmaking\.js(\?.*)?$/, async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    assert.ok(source.includes('FIND03'))
    await route.fulfill({ response, body: source.replaceAll('FIND03', queue) })
  })
  await page.route(/\/main\.js(\?.*)?$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
 window.probe=()=>({id,map:s?.map,number:s?.number,humans:Object.keys(members).length,ai:s?.players.filter(p=>p.bot).length,time:s?.time,host:amHost(),code:roomCode,role:mine()?.seeking,mode:net?.stats.mode})
 window.seenFace=face=>s.players.some(p=>p.stats?.manual?.[0]===face)
 window.beginHunt=()=>{s.time=-.01}
 window.finishHunt=()=>{s.time=s.limit-.04}
 `,
    })
  })
  if (dropFirst)
    await page.route(/\/lan\.js(\?.*)?$/, async (route) => {
      const response = await route.fetch()
      const source = await response.text()
      const target = 'signal(from, pc.localDescription.toJSON())'
      assert.ok(source.includes(target))
      await route.fulfill({
        response,
        body: source.replace(
          target,
          "{ if(!window.dropped && pc.localDescription.type==='offer'){window.dropped=true}else " +
            target +
            ' }',
        ),
      })
    })
  await page.goto('http://localhost:5173/' + (online ? '?online' : ''))
  await page.fill('#nickname', mobile ? 'Mobile' : 'Desktop')
  return page
}
const probe = (p) => p.evaluate(() => probe())
async function joined(p) {
  await p.waitForFunction(
    () => probe().humans === 2 && probe().ai === 4,
    null,
    { timeout: 20000 },
  )
}
let failures = 0,
  dropFirst = false
try {
  for (let i = 0; i < Number(process.argv[2] || 6); i++) {
    isolate()
    dropFirst = i % 4 === 3
    const [a, b] = await Promise.all([open(), open(true)])
    const pages = [a, b],
      start = Date.now()
    try {
      const play = [() => a.click('#play'), () => b.tap('#play')]
      if (i % 3 === 0) await Promise.all(play.map((fn) => fn()))
      else {
        await play[i % 2]()
        await a.waitForTimeout(700)
        await play[1 - (i % 2)]()
      }
      await Promise.all(
        pages.map((p) =>
          p.waitForFunction(
            () =>
              probe().humans === 2 &&
              probe().ai === 4 &&
              probe().mode === 'WebRTC · direct',
            null,
            { timeout: 20000, polling: 100 },
          ),
        ),
      )
      const [x, y] = await Promise.all(pages.map(probe))
      assert.equal(x.code, y.code)
      assert.notEqual(x.host, y.host)
      assert.equal(x.map, y.map)
      if (dropFirst)
        assert.ok(
          (
            await Promise.all(
              pages.map((p) => p.evaluate(() => window.dropped)),
            )
          ).some(Boolean),
        )
      console.log(
        dropFirst ? 'RECOVERED' : 'PASS',
        i + 1,
        x.host ? 'desktop' : 'mobile',
        Date.now() - start,
      )
    } catch (err) {
      failures++
      console.log(
        'FAIL',
        i + 1,
        err.message,
        await Promise.all(pages.map(probe)),
      )
    } finally {
      await Promise.all(pages.map((p) => p.close()))
    }
  }
  assert.equal(failures, 0)
} finally {
  await browser.close()
}

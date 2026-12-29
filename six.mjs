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
 window.probe=()=>({id,notice,map:s?.map,number:s?.number,humans:Object.keys(members).length,ai:s?.players.filter(p=>p.bot).length,time:s?.time,host:amHost(),code:roomCode,role:mine()?.seeking,mode:net?.stats.mode})
 window.seenFace=face=>s.players.some(p=>p.stats?.manual?.[0]===face)
 window.beginHunt=()=>{s.time=-.01}
 window.finishHunt=()=>{s.time=s.limit-.04}
 `,
    })
  })
  await page.goto('http://localhost:5173/' + (online ? '?online' : ''))
  await page.fill('#nickname', mobile ? 'Mobile' : 'Desktop')
  return page
}
const probe = (p) => p.evaluate(() => probe())

try {
  for (let map = 0; map < 6; map++) {
    isolate()
    const [host, guest] = await Promise.all([open(), open(true)])
    try {
      await host.click('#host')
      await host.selectOption('#mapChoice', String(map))
      if (map === 0) {
        await host.click('summary')
        await host.waitForSelector('details canvas')
      }
      if (map % 2 === 0) {
        await host.check('#fill')
        await host.click('#start')
        await guest.tap('#play')
      } else {
        await guest.tap('#join')
        await guest.fill('#room', await host.innerText('#code'))
        await guest.tap('#go')
        await host.waitForFunction(() => probe().humans === 2)
        await host.click('#start')
      }
      await Promise.all(
        [host, guest].map((p) =>
          p.waitForFunction(
            (map) =>
              probe().map === map &&
              probe().ai === 4 &&
              probe().humans === 2 &&
              probe().mode === 'WebRTC · direct',
            map,
            { timeout: 24000 },
          ),
        ),
      )
      assert.equal((await probe(guest)).code, (await probe(host)).code)
      await guest.tap('#chat')
      await guest.locator('.social button').nth(1).tap()
      await host.waitForFunction(() => probe().notice.includes('Tara!'))
      await host.evaluate(() => beginHunt())
      await guest.waitForFunction(() => probe().time > 0.3)
      await guest.tap('#party')
      await guest.locator('.social button').first().tap()
      await guest.tap('#resume')
      console.log(
        'PASS',
        map,
        map % 2 ? 'invite' : 'open party',
        '2 peers + 4 AI, chat and favorite',
      )
    } finally {
      await Promise.all([host.close(), guest.close()])
    }
  }
} finally {
  await browser.close()
}

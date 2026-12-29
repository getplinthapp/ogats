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
 window.probe=()=>({map:s?.map,number:s?.number,humans:Object.keys(members).length,ai:s?.players.filter(p=>p.bot).length,time:s?.time,host:amHost(),code:roomCode,role:mine()?.seeking,mode:net?.stats.mode})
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
async function joined(p) {
  await p.waitForFunction(
    () => probe().humans === 2 && probe().ai === 4,
    null,
    { timeout: 20000 },
  )
}
try {
  const a = await open(),
    b = await open(true)
  await a.screenshot({ path: '/tmp/orbit-home.png' })
  await b.screenshot({ path: '/tmp/orbit-mobile.png' })
  await Promise.all([a.click('#play'), b.tap('#play')])
  try {
    await Promise.all([joined(a), joined(b)])
  } catch (error) {
    console.log('Join state', await probe(a), await probe(b))
    throw error
  }
  const one = await probe(a),
    two = await probe(b)
  console.log('Matched', one, two)
  assert.equal(one.code, two.code)
  assert.equal(one.map, two.map)
  assert.notEqual(one.host, two.host)
  await b.waitForFunction(() => probe().mode === 'WebRTC · direct')
  await b.screenshot({ path: '/tmp/orbit-match.png' })
  if (!online) {
    const host = one.host ? a : b,
      guest = one.host ? b : a
    await host.evaluate(() => beginHunt())
    await Promise.all(
      [a, b].map((p) => p.waitForFunction(() => probe().time >= 0)),
    )
    await a.keyboard.down('q')
    await a.hover('#wheel [aria-label="Laugh"]')
    await a.keyboard.up('q')
    await b.waitForFunction(() => seenFace('😂'))
    await b.tap('#taunt')
    await b.screenshot({ path: '/tmp/orbit-wheel.png' })
    await b.tap('#wheel [aria-label="Love"]')
    await a.waitForFunction(() => seenFace('❤️'))
    console.log('Both emotes replicated')
    await guest.waitForFunction(() => probe().time > 2)
    await host.evaluate(() => finishHunt())
    await guest.waitForSelector('#earned', { timeout: 6000 })
    assert.match(await guest.locator('article h2').innerText(), /win/)
    const vote = await guest
      .locator('#votes button')
      .first()
      .getAttribute('data-map')
    await guest.locator('#votes button').first().click()
    const download = guest.waitForEvent('download', { timeout: 5000 })
    await guest.getByText('Save replay').click()
    const file = await download
    await file.saveAs('/tmp/ogats-test.html')
    await guest.screenshot({ path: '/tmp/orbit-earned.png' })
    await guest.waitForFunction(() => probe().number === 2, null, {
      timeout: 14000,
    })
    assert.equal((await probe(guest)).map, Number(vote))
    console.log('Rematch', await probe(guest))
    const count = (await probe(guest)).ai
    await host.close()
    await guest.waitForFunction(
      (count) => probe().host && probe().ai === count + 1,
      count,
      { timeout: 18000 },
    )
    console.log('Migration', await probe(guest))
    await guest.reload()
    await guest.click('#career')
    assert.match(await guest.locator('article').innerText(), /1 rounds?/)
    await guest.click('#close')
    await guest.click('#host')
    const code = await guest.locator('#code').innerText()
    await guest.click('#start')
    await guest.waitForFunction(() => probe().time > -15)
    const newcomer = await open(two.host)
    await newcomer.click('#join')
    await newcomer.fill('#room', code)
    await newcomer.click('#go')
    await joined(newcomer)
    console.log('Late private join', await probe(newcomer))
    await newcomer.click('#party')
    await newcomer.click('#quit')
    await guest.waitForFunction(
      () => probe().humans === 1 && probe().ai === 5,
      null,
      { timeout: 10000 },
    )
    console.log('Bot took over', await probe(guest))
  }
} finally {
  await browser.close()
}

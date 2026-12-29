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
const phone = {
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
}
const context = await browser.newContext(
  process.env.SHOOT === 'phone' ? phone : {},
)
const page = await context.newPage()
if (process.env.SHOOT !== 'phone')
  await page.setViewportSize({ width: 900, height: 620 })
page.on('pageerror', (err) => {
  throw err
})
const lan = process.argv.includes('--lan')
const base = 'http://localhost:5173/' + (lan ? '' : '?online')
await context.addInitScript(() =>
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      writeText: async (text) => {
        window.invite = text
      },
    },
  }),
)
function impaired() {
  const send = RTCDataChannel.prototype.send
  window.samples = 0
  RTCDataChannel.prototype.send = function (data) {
    if (this.label === 'movement' && ++window.samples % 10 === 0) return
    const ms = this.label === 'movement' ? 45 + Math.random() * 15 : 50
    setTimeout(() => {
      if (this.readyState === 'open') send.call(this, data)
    }, ms)
  }
}
if (process.env.IMPAIR) await page.addInitScript(impaired)
await page.goto(base)
await page.click('#host')
let peer = await browser.newPage({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
})
peer.on('pageerror', (err) => {
  throw err
})
for (let p of [page, peer]) {
  p.on('pageerror', console.error)
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 105))
  })
}
let code = await page.locator('#code').innerText()
await page.click('#copy')
const link = await page.evaluate(() => window.invite)
if (lan && new URL(link).hostname === 'localhost')
  throw Error('Expected LAN invite')
console.log('Testing invite', link)
if (process.env.IMPAIR) await peer.addInitScript(impaired)
await peer.goto(link)
await peer.click('#go')
await page.waitForSelector('#start:enabled', { timeout: 20000 })
await peer.waitForFunction(() =>
  document.querySelector('#roster')?.textContent.includes('2/8'),
)
console.log(
  await peer.locator('article').innerText(),
  await page.locator('article').innerText(),
)
if (!(await page.locator('#start').isEnabled())) throw Error('No connection')
{
  // Two human seats exercise the non-bot roles.
  await page.selectOption('#capacity', '2')
  await page.click('#start')
  await peer.waitForSelector('#clock', { timeout: 8000 })
  await peer.waitForSelector('#intro', { state: 'hidden', timeout: 30000 })
  console.log(await peer.locator('#clock').innerText())
  if (process.env.SHOOT) {
    const touch = process.env.SHOOT === 'phone'
    const shooter = page
    await shooter.waitForFunction(
      () =>
        document
          .querySelector('#clock')
          .textContent.includes('Seeker · 1:30') ||
        document.querySelector('#clock').textContent.includes('Seeker · 1:2'),
      null,
      { timeout: 65000 },
    )
    const { width, height } = shooter.viewportSize()
    for (let i = 0; i < 8; i++) {
      const x = width / 2 + Math.cos(i * 0.8) * Math.min(width, height) * 0.21,
        y = height * 0.43 + Math.sin(i * 0.8) * Math.min(width, height) * 0.21
      if (touch) await shooter.touchscreen.tap(x, y)
      else await shooter.mouse.click(x, y)
      await shooter.waitForTimeout(280)
      if ((await shooter.locator('#info').innerText()).includes('○')) break
      await shooter.waitForTimeout(1000)
    }
    await shooter.waitForFunction(
      () => document.querySelector('#info').textContent.includes('○'),
      null,
      { timeout: 2000 },
    )
    console.log(
      'Fired',
      process.env.SHOOT,
      await shooter.locator('#info').innerText(),
    )
    await shooter.screenshot({
      path: '/tmp/orbit-' + process.env.SHOOT + '.png',
    })
    await shooter.waitForFunction(
      () => document.querySelector('#info').textContent.includes('●●●'),
      null,
      { timeout: 7000 },
    )
    console.log('Reloaded')
  } else {
    const pad = await peer.locator('#pad').boundingBox()
    await peer.mouse.move(pad.x + 56, pad.y + 56)
    await peer.mouse.down()
    await peer.mouse.move(pad.x + 56, pad.y + 10)
    await peer.waitForFunction(
      () => document.querySelector('#skill')?.textContent.includes('Wait'),
      null,
      { timeout: 4000 },
    )
    await peer.mouse.up()
    await peer.click('#stats')
    await peer.waitForSelector('#meter', { timeout: 2500 })
    await peer.waitForFunction(
      () => document.querySelector('#meter').textContent.includes('WebRTC'),
      null,
      { timeout: 6500 },
    )
    await peer.waitForTimeout(2200)
    console.log(await peer.locator('#meter').innerText())
    await peer.screenshot({ path: '/tmp/globe.png' })
    await peer.click('#view')
    await peer.waitForTimeout(300)
    await peer.mouse.up()
    console.log(
      await peer.locator('#info').innerText(),
      await peer.locator('#world').getAttribute('width'),
    )
  }
}
await browser.close()

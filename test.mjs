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
const context = await browser.newContext()
const page = await context.newPage()
await page.setViewportSize({ width: 900, height: 620 })
page.on('pageerror', (err) => {
  throw err
})
await page.goto('http://localhost:5173/')
async function snap(name) {
  await page.waitForTimeout(600)
  await page.screenshot({ path: '/tmp/' + name + '.png' })
}
await snap('home')
await page.click('#solo')
await page.click('#seek')
await page.waitForFunction(
  () => document.querySelector('#tip').textContent.includes('range'),
  null,
  { timeout: 15000 },
)
await snap('game')
await page.click('#hit')
await snap('hit')
await page.reload()
await page.setViewportSize({ width: 390, height: 844 })
await snap('mobile')
await page.click('#solo')
await page.click('#hide')
await page.click('#skill')
await snap('hide')
await page.reload()
await page.click('#host')
let code = await page.locator('#code').innerText()
let peer = await page.context().newPage()
peer.on('pageerror', (err) => {
  throw err
})
await peer.goto('http://localhost:5173/#' + code)
await peer.click('#go')
await page.waitForFunction(() =>
  document.querySelector('#roster')?.textContent.includes('2/8'),
)
await page.click('#start', { timeout: 8000 })
await peer.waitForSelector('#clock', { timeout: 8000 })
console.log(
  await peer.locator('#clock').textContent(),
  await page.locator('#clock').textContent(),
)
await browser.close()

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
try {
  for (const mobile of [true, false])
    for (let map = 0; map < 6; map++) {
      const page = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 960, height: 680 },
        isMobile: mobile,
        hasTouch: mobile,
      })
      page.on('pageerror', (err) => {
        throw err
      })
      await page.route(/\/audio\.js(\?.*)?$/, async (route) => {
        const response = await route.fetch()
        await route.fulfill({
          response,
          body:
            (await response.text()) +
            `
 window.mixState=()=>({playing:ctx?.state==='running'&&loop?.loop,decoded:Object.keys(clips).length,level:master?.gain.value,volume:loop?.volume.gain.value})
 `,
        })
      })
      await page.goto('http://localhost:5173/')
      await page.click('#solo')
      await page.selectOption('#mapChoice', String(map))
      if (mobile) await page.tap('#hide')
      else await page.click('#hide')
      await page.waitForFunction(
        () =>
          mixState().decoded === 3 &&
          mixState().playing &&
          mixState().volume > 0.25,
      )
      await page.waitForTimeout(3300)
      await page.screenshot({
        path: '/tmp/ogats-world' + (mobile ? 'm' : 'd') + map + '.png',
      })
      console.log(map, await page.evaluate(() => mixState()))
      await page.click('#sound')
      await page.waitForFunction(() => mixState().level < 0.001)
      await page.click('#sound')
      await page.waitForFunction(() => mixState().level > 0.99)
      await page.click('#help')
      assert.equal(await page.locator('.mix input').count(), 2)
      await page.close()
    }
} finally {
  await browser.close()
}

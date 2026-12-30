import { chromium } from 'playwright'
import assert from 'node:assert/strict'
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
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname
  if (!path.startsWith('/ogats/')) return res.writeHead(404).end()
  const file = path.slice(7) || 'index.html'
  try {
    const data = await readFile('dist/' + file)
    const types = {
      html: 'text/html',
      js: 'text/javascript',
      css: 'text/css',
      webmanifest: 'application/manifest+json',
      png: 'image/png',
      svg: 'image/svg+xml',
      wav: 'audio/wav',
      woff2: 'font/woff2',
    }
    res
      .writeHead(200, {
        'Content-Type':
          types[file.split('.').pop()] || 'application/octet-stream',
      })
      .end(data)
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url =
  process.argv[2] || 'http://127.0.0.1:' + server.address().port + '/ogats/'
try {
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile
        ? { width: 375, height: 812 }
        : { width: 1024, height: 720 },
    })
    page.on('pageerror', (e) => {
      throw e
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('Offline setup'))
        console.log(msg.text().slice(0, 160))
    })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Page.enable')
    await page.goto(url)
    await page.waitForSelector('#install')
    await page.waitForFunction(
      () => !!navigator.serviceWorker.controller,
      null,
      { timeout: 45000 },
    )
    const manifest = await cdp.send('Page.getAppManifest')
    assert.equal(manifest.errors.length, 0)
    assert.equal(JSON.parse(manifest.data).display, 'standalone')
    const result = await cdp.send('Page.getInstallabilityErrors')
    console.log(mobile ? 'Mobile' : 'Desktop', url, result)
    assert.deepEqual(result.installabilityErrors, [])
    await page.screenshot({ path: '/tmp/ogats-install-' + mobile + '.png' })
    await page.context().setOffline(true)
    await page.reload()
    await page.click('#solo')
    await page.selectOption('#mapChoice', '5')
    await page.click('#hide')
    await page.waitForSelector('#hud')
    assert.ok(
      await page.evaluate(async () => (await fetch('./audio/map5.wav')).ok),
    )
    console.log('Offline practice and music available')
    await page.close()
  }
} finally {
  server.close()
  await browser.close()
}

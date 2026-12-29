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
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1100, height: 740 },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: mobile ? 'reduce' : 'no-preference',
    })
    page.on('pageerror', (e) => {
      throw e
    })
    // Read the local game pose without adding test hooks to production.
    await page.route(/\/main\.js(\?.*)?$/, async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
 window.probe=()=>{
 const p=mine()
 return {k:p.k,offset:orbit.offset,n:p.n.toArray(),f:p.f.toArray(),q:camera.quaternion.toArray(),heading:p.heading,energy:p.energy,velocity,stick,dash:p.dash,angle:aimStick?.angle}
 }
 window.hiding=()=>{s.time=-10;mine().still=3;for(const p of s.players)p.bot=false}
 window.openField=()=>{s.items=[];s.next=999;s.time=1;for(const p of s.players)if(p!==mine()){p.bot=false;p.n.copy(mine().n).negate()}}
 `,
      })
    })
    await page.goto('http://localhost:5173/')
    await page.click('#solo')
    await page.click('#seek')
    await page.evaluate(() => window.openField())
    await page.waitForTimeout(500)
    const read = () => page.evaluate(() => window.probe())
    const initial = await read()
    const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0)
    const right = ([x, y, z], [a, b, c]) => [
      y * c - z * b,
      z * a - x * c,
      x * b - y * a,
    ]
    const moved = (a, b) => [dot(b.n, right(a.f, a.n)), dot(b.n, a.f)]
    const screenshot = (name) =>
      page.screenshot({ path: '/tmp/orbit-controls-' + name + '.png' })
    if (!mobile) {
      await page.mouse.move(200, 300)
      await page.waitForTimeout(200)
      await page.mouse.move(850, 340)
      await page.waitForTimeout(220)
      assert.ok(Math.abs(dot(initial.q, (await read()).q)) > 0.999999)
      console.log('Aim sweep without camera rotation')
      for (const [code, axis, sign] of [
        ['ArrowRight', 0, 1],
        ['ArrowLeft', 0, -1],
        ['ArrowUp', 1, 1],
        ['ArrowDown', 1, -1],
        ['w', 1, 1],
        ['a', 0, -1],
        ['s', 1, -1],
        ['d', 0, 1],
      ]) {
        const before = await read()
        await page.keyboard.down(code)
        await page.waitForTimeout(225)
        const after = await read()
        await page.keyboard.up(code)
        await page.waitForTimeout(110)
        assert.ok(moved(before, after)[axis] * sign > 0.005, code)
        if (code === 'a')
          assert.ok(after.heading > 0, 'aim right while moving left')
      }
      console.log('Arrow keys, WASD and independent aim passed')
      await page.mouse.click(820, 330)
      await page.waitForFunction(() => probe().energy === 2)
      await screenshot('desktop')
      await page.keyboard.press('v')
      await page.keyboard.press('m')
      await page.waitForTimeout(400)
      await screenshot('close')
    } else {
      assert.equal(
        await page.locator('#motion').getAttribute('aria-pressed'),
        'true',
      )
      const cdp = await page.context().newCDPSession(page)
      const touch = async (type, ...touchPoints) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      const left = { x: 85, y: 600, id: 1 }
      await touch('touchStart', left)
      await touch('touchMove', { ...left, x: 89 })
      await page.waitForTimeout(150)
      assert.deepEqual((await read()).stick, [0, 0])
      const pos = await page.locator('#hit').boundingBox()
      const aim = { x: pos.x + pos.width / 2, y: pos.y + pos.height / 2, id: 2 }
      const moving = { ...left, x: 145 }
      await touch('touchMove', moving)
      await touch('touchStart', moving, aim)
      await touch('touchMove', moving, { ...aim, x: aim.x - 68 })
      await page.waitForTimeout(300)
      const holding = await read()
      assert.ok(moved(initial, holding)[0] > 0.01)
      assert.ok(holding.heading < -1)
      assert.equal(holding.energy, 3)
      await screenshot('touch')
      await touch('touchEnd')
      await page.waitForFunction(() => probe().energy === 2)
      await page.waitForTimeout(240)
      assert.deepEqual((await read()).velocity, [0, 0])
      console.log(
        'Mobile floating stick, dead zone, dual touch, release to shoot and reduced-motion default passed',
      )
      await page.setViewportSize({ width: 844, height: 390 })
      await page.waitForTimeout(300)
      await screenshot('landscape')
    }
    if (mobile) await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await page.click('#solo')
    await page.click('#hide')
    await page.evaluate(() => hiding())
    await page.click('#skill')
    await page.waitForFunction(() => probe().k >= 0)
    await page.waitForTimeout(450)
    const hidden = await read()
    const drag = async () => {
      if (mobile) {
        const cdp = await page.context().newCDPSession(page)
        for (const [type, x, y] of [
          ['touchStart', 115, 460],
          ['touchMove', 210, 385],
          ['touchMove', 277, 365],
          ['touchEnd'],
        ]) {
          await cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: x ? [{ x, y, id: 1 }] : [],
          })
        }
        await cdp.detach()
      } else {
        await page.mouse.move(390, 370)
        await page.mouse.down()
        await page.mouse.move(765, 260, { steps: 5 })
        await page.mouse.up()
      }
      await page.waitForSelector('#center')
    }
    await drag()
    const scouted = await read()
    assert.deepEqual(scouted.n, hidden.n)
    assert.deepEqual(scouted.f, hidden.f)
    assert.equal(scouted.k, hidden.k)
    assert.ok(Math.abs(dot(hidden.q, scouted.q)) < 0.94)
    await screenshot(mobile ? 'mobile-pan' : 'desktop-pan')
    if (mobile) await page.tap('#center')
    else await page.keyboard.press('r')
    await page.waitForFunction(() => !probe().offset)
    assert.ok(Math.abs(dot(hidden.q, (await read()).q)) > 0.999)
    await drag()
    if (mobile) {
      const cdp = await page.context().newCDPSession(page)
      const box = await page.locator('#pad').boundingBox()
      for (const dx of [0, 46])
        await cdp.send('Input.dispatchTouchEvent', {
          type: dx ? 'touchMove' : 'touchStart',
          touchPoints: [
            { x: box.x + box.width / 2 + dx, y: box.y + box.height / 2, id: 2 },
          ],
        })
      await page.waitForFunction(() => probe().k < 0 && !probe().offset)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      })
    } else {
      await page.keyboard.down('ArrowUp')
      await page.waitForFunction(() => probe().k < 0 && !probe().offset)
      await page.keyboard.up('ArrowUp')
    }
    console.log(
      mobile ? 'Mobile' : 'Desktop',
      'pan, disguise, recenter and movement passed',
    )
    await page.close()
  }
} finally {
  await browser.close()
}

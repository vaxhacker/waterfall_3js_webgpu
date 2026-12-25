import assert from 'node:assert/strict'

// Docked windows on a touch screen: a sheet over the lower half of a phone,
// its right half held sideways, and panels at the sides of a tablet.

const phone = { width: 393, height: 659 }, sideways = { width: 734, height: 343 }
const tablet = { width: 1180, height: 820 }, upright = { width: 820, height: 1180 }

const openApp = (app, id) => app.evaluate((el, id) => el.openApp(new CustomEvent('app', { detail: id })), id)
const settled = (page) => page.evaluate(() => new Promise((done) => {
  let frames = 6
  const next = () => frames-- ? requestAnimationFrame(next) : done()
  next()
}))
/** Everything that is open, where it stands and what the falls keep. */
const look = async (page) => {
  await settled(page)
  return page.locator('cascade-lab').evaluate((app) => {
    const root = app.shadowRoot, canvas = root.querySelector('canvas')
    let seen = 0, all = 0
    for (let y = 5; y < innerHeight; y += 10) for (let x = 5; x < innerWidth; x += 10) {
      all++
      if (root.elementFromPoint(x, y) === canvas) seen++
    }
    const { shift } = app.lab.camera
    return {
      share: Math.round(100 * seen / all), canvas: [canvas.width, canvas.height], covered: root.host.getAttribute('covered'),
      shift: shift && [shift.scale, shift.x, shift.y].map((v) => +v.toFixed(3)),
      windows: Object.fromEntries([...root.querySelectorAll('studio-window')].filter((el) => el.offsetWidth).map((el) => {
        const { left, top, right, bottom, height } = el.getBoundingClientRect()
        return [el.id, { dock: el.getAttribute('dock'), tall: el.hasAttribute('tall'), folded: el.folded, box: [left, top, right, bottom].map(Math.round), height: Math.round(height) }]
      })),
    }
  })
}
const handle = (page, id) => page.locator(`studio-window#${id} .handle`)
/** A finger that moves in steps, as in the browser's own touch events. */
async function drag(page, from, to, { steps = 8, pause = 30 } = {}) {
  const touch = await page.context().newCDPSession(page)
  const send = (type, x, y) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await send('touchStart', ...from)
  for (let i = 1; i <= steps; i++) {
    await send('touchMove', from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps)
    await page.waitForTimeout(pause)
  }
  await page.waitForTimeout(120)
  await send('touchEnd')
  await touch.detach()
}
const middle = async (page, id) => {
  const box = await handle(page, id).boundingBox()
  return [box.x + box.width / 2, box.y + box.height / 2]
}

export async function checkSheets(open) {
  await onPhone(await open({ viewport: phone, isMobile: true }))
  await onTablet(await open({ viewport: tablet, isMobile: true }))
  // A laptop with a touch screen has a mouse as its main pointer.
  await onLaptop(await open({ viewport: { width: 1280, height: 800 }, isMobile: false }))
}

async function onPhone(page) {
  const app = page.locator('cascade-lab')
  const before = await look(page)
  assert.equal(before.shift, undefined)

  // Open. The falls keep the upper half, and the picture its size.
  await openApp(app, 'caldera')
  await page.locator('#caldera .handle').waitFor()
  const half = await look(page)
  assert.deepEqual(half.windows.caldera.box, [0, 330, 393, 659])
  assert.equal(half.windows.caldera.dock, 'sheet')
  assert.ok(half.share >= 40, `the falls keep ${half.share}% of the screen`)
  assert.deepEqual(half.canvas, before.canvas, 'the picture keeps its size')
  assert.ok(half.shift[2] > .1, 'the falls move up')
  assert.ok(await page.locator('#caldera .handle').evaluate((el) => el.getRootNode().activeElement === el), 'the title has the keyboard')

  // A tap on the title bar, and the button beside Close.
  await handle(page, 'caldera').tap()
  const full = await look(page)
  assert.ok(full.windows.caldera.tall && full.windows.caldera.box[1] <= 8)
  assert.deepEqual(full.shift, half.shift, 'under a whole sheet the picture stays')
  await page.getByRole('button', { name: 'Show the falls above Caldera' }).tap()
  assert.deepEqual((await look(page)).windows, half.windows)

  // Drag it up, down to the title alone, and back.
  const [x, y] = await middle(page, 'caldera')
  await drag(page, [x, y], [x, 60])
  assert.ok((await look(page)).windows.caldera.tall)
  await drag(page, await middle(page, 'caldera'), [x, y])
  assert.equal((await look(page)).windows.caldera.tall, false)
  await drag(page, [x, y], [x, 640])
  const bar = await look(page), tools = await page.locator('.dock').boundingBox()
  assert.ok(bar.windows.caldera.folded && bar.windows.caldera.height < 60)
  assert.ok(bar.windows.caldera.box[3] <= tools.y, 'the title stands above the tools')
  assert.equal(bar.shift, undefined, 'the picture goes back')
  await handle(page, 'caldera').tap()
  assert.deepEqual((await look(page)).windows, half.windows)

  // The same with keys.
  await handle(page, 'caldera').focus()
  for (const [key, tall, folded] of [['ArrowUp', true, false], ['ArrowDown', false, false], ['ArrowDown', false, true], ['ArrowUp', false, false], ['Enter', true, false], ['Home', false, false]]) {
    await page.keyboard.press(key)
    const { caldera } = (await look(page)).windows
    assert.deepEqual([caldera.tall, caldera.folded], [tall, folded], key)
  }

  // Undo stands in the title bar, because the sheet covers the tools.
  const undo = page.locator('#caldera header .undo')
  const flow = () => app.evaluate((el) => el.lab.settings.flow)
  const start = await flow()
  await app.evaluate((el, flow) => el.change(new CustomEvent('tune', { detail: { flow } })), start + 2)
  await page.waitForFunction(() => document.querySelector('cascade-lab').edits.canUndo)
  await settled(page)
  assert.equal(await undo.getAttribute('aria-disabled'), 'false')
  await undo.tap()
  assert.equal(await flow(), start)

  // Another app replaces it. The first comes back to the same place.
  const scroll = (id) => page.locator(`studio-window#${id}`).evaluate((el) => el.shadowRoot.querySelector('#content').scrollTop)
  await page.locator('studio-window#caldera').evaluate((el) => {
    const content = el.shadowRoot.querySelector('#content')
    content.dispatchEvent(new WheelEvent('wheel'))
    content.scrollTop = 140
  })
  await openApp(app, 'foam')
  await page.locator('#foam .handle').waitFor()
  assert.deepEqual(Object.keys((await look(page)).windows), ['foam'])
  await openApp(app, 'caldera')
  await page.locator('#caldera .handle').waitFor()
  assert.deepEqual(Object.keys((await look(page)).windows), ['caldera'])
  assert.equal(await scroll('caldera'), 140, 'it is scrolled to where it was')

  // Turned sideways it stands on the right, and both rows of buttons on the left.
  await page.setViewportSize(sideways)
  const turned = await look(page)
  assert.deepEqual(turned.windows.caldera.box, [367, 0, 734, 343])
  assert.ok(turned.share >= 25, `sideways the falls keep ${turned.share}%`)
  for (const bar of ['.top', '.dock']) {
    const box = await page.locator(bar).boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= 367, `${bar} stays on the left`)
  }
  await page.setViewportSize(phone)
  assert.deepEqual((await look(page)).windows, half.windows)

  // Escape closes it, and the picture is as before.
  await handle(page, 'caldera').focus()
  await page.keyboard.press('Escape')
  await page.locator('studio-window#caldera').waitFor({ state: 'detached' })
  const after = await look(page)
  // The tools may say that something was undone.
  assert.ok(Math.abs(after.share - before.share) <= 2, `${after.share}% as before`)
  assert.deepEqual({ ...after, share: before.share }, before)
  // A half sheet starts at its first slider, with the preset and the picture above it.
  await openApp(app, 'bash')
  await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot.querySelector('studio-window#bash')?.shadowRoot.querySelector('#content').scrollTop > 40)
  assert.ok(!(await look(page)).windows.bash.tall)
  await page.getByRole('button', { name: /^Close Glitch/ }).tap()
  await page.locator('studio-window#bash').waitFor({ state: 'detached' })
  // A window that is as tall as the screen by itself scrolls to its end.
  await openApp(app, 'wrlds')
  await page.locator('#wrlds .handle').waitFor()
  await page.waitForFunction(() => {
    const content = document.querySelector('cascade-lab').shadowRoot.querySelector('#wrlds').shadowRoot.querySelector('#content')
    return content.scrollHeight > content.clientHeight + 100 && getComputedStyle(content).overflowY === 'auto'
  })
  await page.getByRole('button', { name: /^Close WRLDS/ }).tap()
  await page.locator('studio-window#wrlds').waitFor({ state: 'detached' })
  // These open whole.
  await openApp(app, 'steel')
  await page.locator('#steel .handle').waitFor()
  assert.ok((await look(page)).windows.steel.tall)
  await page.getByRole('button', { name: 'Close Steel pan' }).tap()
  await page.locator('studio-window#steel').waitFor({ state: 'detached' })
  await page.close()
  console.log('Phone sheets · half, whole, folded, replaced, turned and closed')
}

async function onTablet(page) {
  const app = page.locator('cascade-lab')
  const before = await look(page)
  await openApp(app, 'foam')
  await page.locator('#foam .handle').waitFor()
  const one = await look(page)
  assert.equal(one.windows.foam.dock, 'right')
  assert.equal(one.windows.foam.box[2] - one.windows.foam.box[0], 400)
  assert.deepEqual(one.canvas, before.canvas)
  assert.ok(one.shift[1] < -.2, 'the falls move to the left')
  const rows = await Promise.all(['.top', '.dock'].map((bar) => page.locator(bar).boundingBox()))
  assert.ok(one.windows.foam.box[1] >= rows[0].y + rows[0].height && one.windows.foam.box[3] <= rows[1].y, 'it stands between the toolbar and the tools')

  await openApp(app, 'caldera')
  await page.locator('#caldera .handle').waitFor()
  const two = await look(page)
  assert.equal(two.windows.caldera.dock, 'left')
  assert.deepEqual(two.windows.foam, one.windows.foam, 'nothing open moves')
  assert.ok(two.windows.foam.box[0] - two.windows.caldera.box[2] >= 350)
  await openApp(app, 'mixer')
  await page.locator('#mixer .handle').waitFor()
  const three = await look(page)
  assert.equal(three.windows.mixer.dock, 'bottom')
  for (const id of ['foam', 'caldera']) assert.ok(three.windows[id].box[3] <= three.windows.mixer.box[1], `${id} ends above the mixer`)
  await page.getByRole('button', { name: 'Close Channel mixer' }).tap()

  // Pulled off its edge it floats at its own size. Dropped at an edge it docks.
  await drag(page, await middle(page, 'foam'), [600, 300])
  const loose = await look(page)
  assert.equal(loose.windows.foam.dock, null)
  assert.ok(loose.windows.foam.box[2] - loose.windows.foam.box[0] > 420)
  assert.ok(loose.windows.foam.box[0] < 600 && loose.windows.foam.box[2] > 600, 'the finger still holds the title bar')
  await drag(page, await middle(page, 'foam'), [1172, 300])
  assert.deepEqual((await look(page)).windows.foam, one.windows.foam)

  // Held upright there is room for one.
  await page.setViewportSize(upright)
  assert.equal(Object.keys((await look(page)).windows).length, 1)
  await openApp(app, 'foam')
  await page.locator('#foam[dock=right]').waitFor()
  await settled(page)
  const buttons = await app.evaluate((el) => {
    const root = el.shadowRoot
    return [...root.querySelectorAll('.corner button, .dock button, .top button')].filter((button) => button.offsetWidth && !button.disabled).map((button) => {
      const { left, top, width, height } = button.getBoundingClientRect(), hit = root.elementFromPoint(left + width / 2, top + height / 2)
      return hit === button || button.contains(hit) ? '' : button.getAttribute('aria-label') ?? button.textContent.trim()
    }).filter(Boolean)
  })
  assert.deepEqual(buttons, [], 'nothing covers the buttons around the panel')
  await page.close()
  console.log('Tablet panels · one, two and the mixer, pulled off, docked again and turned')
}

async function onLaptop(page) {
  const app = page.locator('cascade-lab')
  assert.ok(await page.evaluate(() => navigator.maxTouchPoints > 0 && matchMedia('(pointer: fine)').matches), 'a touch screen beside a mouse')
  for (const id of ['foam', 'caldera']) await openApp(app, id)
  await page.locator('#caldera .handle').waitFor()
  const { windows, shift, covered } = await look(page)
  assert.deepEqual(Object.values(windows).map(({ dock }) => dock), [null, null])
  assert.equal(shift, undefined)
  assert.equal(covered, null)
  await page.close()
  console.log('A laptop with a touch screen keeps its windows')
}

// node tests/sheets.mjs [URL]: with the graphics card, against dist.
if (import.meta.url === `file://${process.argv[1]}`) {
  const { chromium } = await import('playwright-core'), { context } = await import('esbuild')
  const server = process.argv[2] ? undefined : await context({ stdin: { contents: '' }, write: false, logLevel: 'silent' })
  const url = process.argv[2] ?? `http://127.0.0.1:${(await server.serve({ host: '127.0.0.1', servedir: 'dist' })).port}/`
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] })
  try {
    await checkSheets(sheetPages(browser, url))
  } finally {
    await browser.close()
    await server?.dispose()
  }
}

/** Opens the app on a screen with fingers, its scene paused. */
export function sheetPages(browser, url, errors = []) {
  return async ({ viewport, isMobile }) => {
    const page = await browser.newPage({ viewport, screen: viewport, isMobile, hasTouch: isMobile, reducedMotion: 'reduce' })
    // Playwright's touch screen always comes first. On a laptop the mouse does.
    if (!isMobile) await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 10 }))
    page.setDefaultTimeout(120000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.addInitScript(() => {
      // The first request can fail while the driver starts.
      const { gpu } = navigator, ask = gpu?.requestAdapter.bind(gpu)
      if (ask) gpu.requestAdapter = async (options) => {
        for (let i = 0; i < 8; i++) {
          const adapter = await ask(options)
          if (adapter) return adapter
          await new Promise((next) => setTimeout(next, 250))
        }
        return null
      }
    })
    await page.goto(url, { timeout: 60000 })
    await page.waitForFunction(() => {
      const app = document.querySelector('cascade-lab')
      if (app?.error) throw Error(app.error)
      return app?.lab?.ready
    }, undefined, { timeout: 240000, polling: 250 })
    await page.locator('cascade-lab').evaluate(({ lab }) => { lab.sim.paused = true })
    return page
  }
}

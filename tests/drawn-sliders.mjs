import assert from 'node:assert/strict'

/** An app in its own view. `live` is what automation makes of the scene. */
async function mount(page, app, scene) {
  await page.evaluate(({ app, scene }) => {
    const { applyPatch, defaults, Sidechain } = window.model
    document.getElementById('drawn-test')?.remove()
    const view = document.createElement('instrument-view')
    view.id = 'drawn-test'
    view.style.cssText = 'display:block;position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:9999'
    view.live = {}
    view.writes = []
    view.show = () => { view.settings = { ...view.base, ...view.live } }
    Object.assign(view, { app, standalone: true, playing: false, pins: [], base: { ...defaults, ...scene } })
    view.show()
    const chain = new Sidechain(() => undefined, () => view.settings)
    view.addEventListener('get-chain', ({ detail }) => detail(chain))
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.base = applyPatch(view.base, detail)
      view.show()
    })
    document.body.append(view)
  }, { app, scene })
  return page.locator('#drawn-test')
}
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const shown = input => input.evaluate(el => el.valueAsNumber)
const writes = view => view.evaluate(el => el.writes.splice(0))

/** The sliders an app draws itself, under a finger. */
export async function checkDrawnSliders(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 900 })
  try {
    await checkFingers(page)
  } finally {
    await page.evaluate(() => document.getElementById('drawn-test')?.remove())
    await page.setViewportSize(viewport)
  }
  console.log('Drawn sliders under a finger passed')
}

// Chrome moves a native range to wherever a finger lands, also when the page
// has taken the press. Each of these drags from the value it has.
async function checkFingers(page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const middle = share => box => [box.x + box.width * share, box.y + box.height / 2]
  try {
    for (const [app, css, scene, at, dx, dy] of [
      ['lens', 'input[data-setting=fStop]', { fStop: 4 }, middle(.9), 60, 0],
      ['skybox', '[aria-label="Move panorama"]', { skyYaw: 20 }, middle(.85), -60, 0],
      ['hall', '[aria-label="Look around the gallery"]', {}, middle(.8), 60, 0],
      ['rainmaker', '[data-setting=audioRainmakerTilt]', { audioRainmakerTilt: -8 }, middle(.8), 0, 40],
      // On the edge of the bar, which the press keeps.
      ['drums', '[data-setting=audioBreakVelocity3]', { audioBreakVelocity3: 100 }, middle(.5), 0, -14],
      // On the far end of the flag, which stands beside its slice.
      ['infinity', '[data-setting=audioInfinityStart]', { audioInfinity: 60, audioInfinityStart: 4 }, (_, flag) => [flag.x + flag.width - 3, flag.y + flag.height / 2], 90, 0],
    ]) {
      const view = await mount(page, app, scene)
      const input = view.locator(css)
      await input.waitFor()
      await input.scrollIntoViewIfNeeded()
      await settle(page)
      const start = await shown(input)
      const box = await input.boundingBox(), flag = app === 'infinity' ? await view.locator('.flag').boundingBox() : undefined
      let [x, y] = at(box, flag)
      if (app === 'drums') y = await input.evaluate(el => {
        const { bottom, height } = el.closest('.bank').getBoundingClientRect()
        return bottom - 8 - el.valueAsNumber * (height - 16) / el.max + 6
      })
      await send('touchStart', { x, y })
      await page.waitForTimeout(80)
      assert.equal(await shown(input), start, `${app}: a finger that lands leaves ${start}`)
      assert.deepEqual(await writes(view), [], app)
      const way = []
      for (let i = 1; i <= 6; i++) {
        await send('touchMove', { x: x + dx * i / 6, y: y + dy * i / 6 })
        await settle(page)
        way.push(await shown(input))
      }
      await send('touchEnd')
      await settle(page)
      const last = way.at(-1), up = last > start
      assert.notEqual(last, start, `${app} follows the finger: ${way}`)
      assert.deepEqual(way, way.toSorted((a, b) => up ? a - b : b - a), `${app} from ${start}`)
      assert.equal(await shown(input), last, app)
      // The keyboard goes on from there.
      if (app !== 'drums' && app !== 'skybox') {
        await input.press('ArrowRight')
        await settle(page)
        assert.ok(Math.abs(await shown(input) - last) <= 5 && await shown(input) !== last, `${app}: an arrow key after ${last}`)
      }
    }
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await cdp.detach()
  }
}

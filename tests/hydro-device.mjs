import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkHydro(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'hydro'
    shell.className = 'instrument'
    shell.heading = 'Hydrodynamics'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'hydro'
    view.standalone = true
    view.settings = view.base = { ...defaults }
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const event of ['map-lfo', 'pin-setting'])
      view.addEventListener(event, ({ detail }) => view.signals.push([event, detail]))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#hydro'), host = shell.locator('instrument-view'), panel = shell.locator('hydro-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  const merged = async () => Object.assign({}, ...await asked())
  const set = patch => host.evaluate((el, patch) => { el.settings = el.base = window.model.applyPatch(el.base, patch) }, patch)
  const now = key => host.evaluate((el, key) => el.base[key], key)
  const near = (value, wanted, by, why) => assert.ok(Math.abs(value - wanted) <= by, `${why}: ${value}, not ${wanted}`)
  /** Pixels that a hand goes before a pull begins, and one more. */
  const slack = 6
  const chart = panel.locator('flow-chart'), dial = panel.locator('whirl-dial')
  /** The middle of a handle. */
  const at = async handle => { const box = await handle.boundingBox(); return [box.x + box.width / 2, box.y + box.height / 2] }
  const drag = async (handle, across, down) => {
    const [x, y] = await at(handle)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + across, y + down, { steps: 6 })
    await page.mouse.up()
  }
  /** The chart follows the whirlpool, and is at rest again. */
  const settled = async () => {
    await page.evaluate(() => { window.__view = undefined })
    await wait()
    await page.waitForFunction(() => {
      const chart = document.querySelector('#hydro instrument-view').shadowRoot.querySelector('hydro-studio').shadowRoot.querySelector('flow-chart')
      const place = JSON.stringify(chart.view), same = window.__view === place && !chart.frame
      window.__view = place
      return same
    }, null, { polling: 120 })
  }
  const scale = () => chart.evaluate(el => el.view.scale)
  try {
    await button('Start a whirlpool').waitFor()
    await settled()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 4, 'the stream, and the speed that starts a whirlpool')
    assert.equal(await dial.count(), 0)
    await button('Start a whirlpool').click()
    assert.deepEqual(await asked(), [{ whirlSpeed: 1.56 }])
    assert.equal(await button('Start a whirlpool').count(), 0)
    assert.equal(await panel.locator('h3 output').textContent(), 'Custom · 1.56 m/s')
    assert.equal(await dial.evaluate(el => el.speed), await now('whirlSpeed'))
    assert.ok(await slider('Swirl speed').evaluate(el => el.matches(':focus')), 'the speed has the focus once the button is gone')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 11)

    // The water runs with the scene, holds still with it, and still shows what is set.
    const water = chart.locator('flow-water')
    /** What is on the canvas. It can only be read while it is painted, so the same picture is painted once more. */
    const picture = async () => {
      await page.waitForTimeout(160)
      return water.evaluate(async el => {
        // The first one waits for the shaders.
        while (el.stale) await new Promise(requestAnimationFrame)
        el.paint(0)
        return el.shadowRoot.querySelector('canvas').toDataURL()
      })
    }
    await settled()
    const paused = await picture()
    assert.ok(paused.length > 20000, 'there is a picture')
    assert.equal(await picture(), paused, 'a paused scene has a still picture')
    // A handle can light up without asking WebGL for another picture.
    await water.evaluate(el => { el.lastUpdate = el.updateComplete })
    await dial.locator('drag-target.spin').hover()
    await chart.getByText('Swirl speed', { exact: false }).waitFor()
    await page.mouse.move(0, 0)
    await chart.locator('.reading').waitFor({ state: 'detached' })
    assert.ok(await water.evaluate(el => el.lastUpdate === el.updateComplete), 'a readout leaves the paused water alone')
    await host.evaluate(el => { el.playing = true })
    const running = await picture()
    // A busy software renderer can still be on the same frame after 160 ms.
    const time = await water.evaluate(el => el.time)
    await page.waitForFunction(([el, before]) => el.time > before, [await water.elementHandle(), time], { timeout: 5000 })
    assert.ok(await picture() !== running, 'it moves with the scene')
    await host.evaluate(el => { el.playing = false })
    const rest = await picture()
    await set({ whirlArms: 7 })
    assert.notEqual(await picture(), rest, 'and shows a new value at rest')
    await set({ whirlArms: 3 })
    // It comes back after the graphics card has dropped it.
    const whole = await picture()
    await water.evaluate(async el => {
      const old = el.shadowRoot.querySelector('canvas')
      old.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
      while (el.shadowRoot.querySelector('canvas') === old) await new Promise(requestAnimationFrame)
    })
    for (let i = 0; i < 20 && await picture() !== whole; i++);
    assert.equal(await picture(), whole, 'a lost picture is drawn again')
    // Only the strip of the name is drawn twice. The whole page twice gives the same name.
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await settled()
      const strip = await picture()
      await water.evaluate(el => { el.shadowRoot.querySelector('canvas').getContext('webgl2').scissor = () => {} })
      await water.evaluate(el => {
        const canvas = el.shadowRoot.querySelector('canvas'), gl = canvas.getContext('webgl2')
        WebGL2RenderingContext.prototype.scissor.call(gl, 0, 0, canvas.width, canvas.height)
        el.requestUpdate('settings')
      })
      assert.ok(await picture() === strip, `the name is whole at ${width} px`)
      await water.evaluate(el => { delete el.shadowRoot.querySelector('canvas').getContext('webgl2').scissor })
    }
    await page.setViewportSize({ width: 1440, height: 900 })

    // Each part of the dial is a value of its own, in the metres of the chart.
    await settled()
    const metres = await scale(), [x0, z0] = [await now('whirlX'), await now('whirlZ')]
    await drag(dial.locator('drag-target.place'), 60, 40)
    let got = await merged()
    assert.deepEqual(Object.keys(got).sort(), ['whirlX', 'whirlZ'])
    near(got.whirlX, x0 + 60 / metres, slack / metres, 'to the right')
    near(got.whirlZ, z0 + 40 / metres, slack / metres, 'and away from the falls')
    await settled()
    const radius = await now('whirlRadius'), size = await scale()
    await drag(dial.locator('drag-target.ring'), 20, 20)
    got = await merged()
    assert.deepEqual(Object.keys(got), ['whirlRadius'])
    near(got.whirlRadius, radius + 20 * Math.SQRT2 / size, 1.5 * slack / size, 'the ring')
    await settled()
    const draw = await now('whirlDraw')
    await drag(dial.locator('drag-target.pull'), await dial.evaluate(el => el.mirrored ? 21 : -21), 0)
    got = await merged()
    assert.deepEqual(Object.keys(got), ['whirlDraw'])
    near(got.whirlDraw, draw + 21 / await dial.evaluate(el => el.reach), slack / 15, 'the pull')
    const [cx] = await at(dial.locator('drag-target.place')), [sx, sy] = await at(dial.locator('drag-target.spin'))
    assert.ok(sx > cx, 'it turns clockwise')
    await drag(dial.locator('drag-target.spin'), 2 * (cx - sx), 0)
    got = await merged()
    assert.deepEqual(Object.keys(got), ['whirlSpeed'])
    near(got.whirlSpeed, -1.56, .3, 'the other side turns the other way')
    near((await at(dial.locator('drag-target.spin')))[1], sy, slack, 'as fast')
    // Slowly it goes through still water, where there is no whirlpool for a moment. Its handles stay in the hand.
    const [tx, ty] = await at(dial.locator('drag-target.spin')), speeds = [await now('whirlSpeed')]
    await page.mouse.move(tx, ty)
    await page.mouse.down()
    for (let i = 1; i <= 60; i++) {
      await page.mouse.move(tx + 2 * (cx - tx) * i / 60, ty)
      await wait()
      assert.equal(await dial.count(), 1, `the handles are there after step ${i}`)
      speeds.push(await now('whirlSpeed'))
    }
    await page.mouse.up()
    assert.ok(speeds.every((speed, i) => !i || speed >= speeds[i - 1]), `it only turns one way: ${speeds}`)
    assert.ok(speeds.some(speed => Math.abs(speed) < .06), 'and passes still water')
    near(speeds.at(-1), 1.56, .3, 'and turns the other way again')
    await asked()

    // A tap on open water brings the whirlpool there. One beside the picture changes nothing.
    await settled()
    const frame = await chart.boundingBox(), view = await chart.evaluate(el => el.view)
    await page.mouse.click(frame.x + 180, frame.y + frame.height * .72)
    got = await merged()
    near(got.whirlX, view.left + 180 / view.scale, .02, 'tapped across')
    near(got.whirlZ, view.top + frame.height * .72 / view.scale, .02, 'tapped down')

    // The stream runs down the chart, or up with the arrow the other way.
    const stream = panel.locator('stream-arrow drag-target')
    await drag(stream, 0, 30)
    assert.ok((await merged()).current > .5)
    await drag(stream, 0, -200)
    assert.ok((await merged()).current < -.3)
    await button('Off').click()
    assert.deepEqual(await asked(), [{ whirlSpeed: 0 }])
    // A tap can also start it here, leaving the shape alone.
    await settled()
    const before = await chart.evaluate(el => el.view)
    await page.mouse.click(frame.x + 240, frame.y + frame.height * .6)
    const placed = await merged()
    assert.deepEqual(Object.keys(placed).sort(), ['whirlSpeed', 'whirlX', 'whirlZ'])
    assert.equal(placed.whirlSpeed, 1.56)
    near(placed.whirlX, before.left + 240 / before.scale, .02, 'started across')
    near(placed.whirlZ, before.top + frame.height * .6 / before.scale, .02, 'started down')
    await button('Maelstrom').click()
    assert.deepEqual(await asked(), [{ whirlRadius: 2.08, whirlSpeed: 5.36, whirlDraw: 1.37, whirlFoam: 1.58, whirlArms: 3 }])
    assert.equal(await button('Maelstrom').getAttribute('aria-pressed'), 'true')
    assert.equal(await panel.locator('h3 output').textContent(), 'Maelstrom · 5.36 m/s')
    assert.equal(await dial.evaluate(el => el.speed), await now('whirlSpeed'))

    // With a quarter turn and no draw, the two arrows are on the same line.
    await set({ whirlSpeed: -3.6, whirlDraw: 0, whirlX: 0, whirlZ: 3.1 })
    await settled()
    for (const [part, label] of [['spin', 'Swirl speed'], ['pull', 'Inward pull']]) {
      await dial.locator(`drag-target.${part}`).hover()
      assert.ok((await chart.locator('.reading').textContent()).includes(label))
    }

    // The cut: down is deeper.
    await set({ whirlSpeed: 2, whirlDepth: 1 })
    await wait()
    const funnel = panel.locator('funnel-section')
    await drag(funnel.locator('drag-target'), 0, 10)
    got = await merged()
    assert.deepEqual(Object.keys(got), ['whirlDepth'])
    assert.ok(got.whirlDepth > 1.1)
    // A responsive chart stretches the cut horizontally. Equal vertical
    // pulls at the same height must still produce exactly the same setting.
    const firstDepth = got.whirlDepth
    await set({ whirlDepth: 1 })
    await funnel.evaluate(el => { el.style.width = '65%' })
    await wait()
    await drag(funnel.locator('drag-target'), 0, 10)
    assert.equal((await merged()).whirlDepth, firstDepth)
    await funnel.evaluate(el => { el.style.width = '' })
    await slider('Funnel depth').press('Home')
    assert.deepEqual(await asked(), [{ whirlDepth: 0 }])
    assert.match(await funnel.locator('span').textContent(), /^0\.00 m$/)
    await slider('Whirlpool X').press('ArrowRight')
    await slider('Spiral arms').press('ArrowRight')
    got = await merged()
    assert.equal(got.whirlArms, 4)
    assert.ok('whirlX' in got)

    // Another scene takes what is in the hand, and gets nothing from it.
    for (const [name, handle, across, down] of [
      ['ring', dial.locator('drag-target.ring'), 24, 24], ['turn', dial.locator('drag-target.spin'), 30, 30], ['pull', dial.locator('drag-target.pull'), 24, 0],
      ['place', dial.locator('drag-target.place'), 30, 20], ['stream', stream, 0, 24], ['funnel', funnel.locator('drag-target'), 0, 10],
    ]) for (const whirlSpeed of [3, 0]) {
      await set({ whirlSpeed: 2, whirlRadius: 1.4, whirlX: 0, whirlZ: 3.1, whirlDraw: 1, whirlDepth: 1, current: .3 })
      await settled()
      await asked()
      const [x, y] = await at(handle)
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + across, y + down, { steps: 4 })
      assert.ok((await asked()).length, `the ${name} is in the hand`)
      const scene = await host.evaluate((el, whirlSpeed) => {
        el.owner = {}
        el.settings = el.base = window.model.applyPatch(window.model.defaults, { whirlSpeed, whirlRadius: 2.2 })
        return JSON.stringify(el.base)
      }, whirlSpeed)
      await wait()
      await page.mouse.move(x + 2 * across, y + 2 * down, { steps: 4 })
      await page.mouse.up()
      assert.deepEqual(await asked(), [], `the ${name} writes nothing into the next scene`)
      assert.equal(await host.evaluate(el => JSON.stringify(el.base)), scene)
      assert.equal(await dial.count(), whirlSpeed ? 1 : 0)
    }
    await set({ whirlSpeed: 2 })
    await settled()

    await button('Pin Current').click()
    await button('Map LFO · Eddy speed').click()
    await button('LFO A · Eddy speed').click()
    await button('Map LFO · Eddy speed').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [['pin-setting', 'current'], ['map-lfo', { key: 'eddies', bit: 1 }]])

    // The chart shows what automation makes of a value. Typing starts from the set one.
    await set({ whirlRadius: 1 })
    await settled()
    const still = await dial.evaluate(el => el.ring)
    await host.evaluate(el => { el.settings = { ...el.base, whirlRadius: 1.5 } })
    await settled()
    assert.ok(await dial.evaluate(el => el.ring) > 1.2 * still)
    const reading = chart.locator('.reading')
    await dial.locator('drag-target.ring').hover()
    assert.match(await reading.textContent(), /Core radius\s+1\.5 m$/)
    await page.mouse.move(0, 0)
    await reading.waitFor({ state: 'detached' })
    // A pull goes on from the set value too.
    await drag(dial.locator('drag-target.ring'), 14, 14)
    near((await merged()).whirlRadius, 1 + 14 * Math.SQRT2 / await scale(), 1.5 * slack / await scale(), 'the hand moves what was set')
    await host.evaluate(el => { el.base = window.model.applyPatch(el.base, { whirlRadius: 1 }); el.settings = { ...el.base, whirlRadius: 1.5 } })
    await wait()
    const figure = button('Edit value · Core radius')
    assert.match(await figure.textContent(), /1\.50?\s*m/)
    await figure.click()
    assert.equal(await panel.getByLabel('Exact value · Core radius').inputValue(), '1')
    await page.keyboard.press('Escape')
    await host.evaluate(el => { el.settings = el.base })

    // The river has the same turbulence while it is linked, and none of the pool is left on a hard floor.
    const shared = panel.getByText('The river above the falls shares it.')
    assert.equal(await shared.count(), 0)
    await set({ riverEnabled: true, riverLinked: true })
    await shared.waitFor()
    await set({ riverLinked: false })
    await shared.waitFor({ state: 'detached' })
    await set({ hardFloor: true })
    await panel.locator('[slot=start]').getByText('Hard floor is on, so there is no pool.').waitFor()
    assert.equal(await dial.count() + await stream.count(), 0)
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 1)
    assert.equal(await water.isVisible(), false, 'no moving pool on a solid floor')
    const notice = await panel.locator('[slot=start]').boundingBox(), pool = await chart.boundingBox()
    near(notice.x + notice.width / 2, pool.x + pool.width / 2, 1, 'the notice stays centred in the chart')
    await set({ hardFloor: false, riverEnabled: false, freeze: 100 })
    await panel.getByText('The water is frozen.', { exact: true }).first().waitFor()
    assert.equal(await water.isVisible(), false, 'no moving pool when frozen')
    await page.mouse.click(frame.x + 180, frame.y + frame.height * .72)
    assert.deepEqual(await asked(), [], 'a tap on ice changes nothing')
    await set({ freeze: 0 })
    await water.waitFor()

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.hydro.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    assert.deepEqual(await asked(), [])

    await checkMovedLevels(page, shell, panel, { whirlSpeed: 2 })
    assert.deepEqual(await asked(), [])
    for (const [width, height] of [[1600, 1000], [1440, 900], [1366, 768], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait()
      const [room, content] = await shell.evaluate(el => {
        const box = el.shadowRoot.querySelector('#content')
        return [box.clientHeight, box.scrollHeight]
      })
      assert.ok(content <= room, `at ${width} × ${height} everything is on one page: ${content} px in ${room}`)
    }
    for (const width of [920, 768, 680, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const bounds = await shell.boundingBox()
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width, `inside the screen at ${width} px`)
      const coast = await chart.evaluate(el => {
        const beside = el.nextElementSibling.getBoundingClientRect().left >= el.getBoundingClientRect().right
        return el.shore.side === (beside ? 'right' : 'bottom')
      })
      assert.ok(coast, `the coast meets the sliders at ${width} px`)
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('article, section, .land, .levels, .level, .kinds, flow-slider')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.className ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    // A finger has room for each handle on a phone, and pulls the whirlpool there too.
    await page.setViewportSize({ width: 390, height: 844 })
    await settled()
    for (const part of ['place', 'ring', 'pull', 'spin']) {
      const target = await dial.locator(`drag-target.${part}`).boundingBox(), water = await chart.boundingBox()
      assert.ok(target.width >= 44 && target.height >= 44, part)
      assert.ok(target.x + target.width / 2 > water.x && target.x + target.width / 2 < water.x + water.width && target.y + target.height / 2 > water.y && target.y + target.height / 2 < water.y + water.height, `${part} lies in the picture`)
    }
    await drag(dial.locator('drag-target.place'), 30, 0)
    assert.ok('whirlX' in await merged())
    // The lowest control can be used without losing sight of the water.
    const top = (await chart.boundingBox()).y
    await slider('Spiral arms').scrollIntoViewIfNeeded()
    assert.equal((await chart.boundingBox()).y, top)
    assert.ok((await slider('Spiral arms').boundingBox()).y >= top + (await chart.boundingBox()).height)
    // Also those of the widest whirlpool with the strongest pull.
    for (const [width, height] of [[390, 844], [1440, 900]]) for (const whirlX of [-10, 10]) {
      await page.setViewportSize({ width, height })
      await set({ whirlRadius: 5, whirlDraw: 4, whirlSpeed: -10, whirlX, whirlZ: 24 })
      await settled()
      const water = await chart.boundingBox()
      for (const part of ['place', 'ring', 'pull', 'spin']) {
        const [x, y] = await at(dial.locator(`drag-target.${part}`))
        assert.ok(x > water.x + 4 && x < water.x + water.width - 4 && y > water.y + 4 && y < water.y + water.height - 4, `${part} at ${x} ${y} of ${JSON.stringify(water)}`)
      }
    }
    console.log('Hydrodynamics · 11 settings, chart, whirlpool, stream and funnel')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}

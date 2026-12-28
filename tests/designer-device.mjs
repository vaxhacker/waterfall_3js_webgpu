import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

/** The dedicated Designer has one map strip for the selected destination.
 * Probe, fit, camera movement and navigation never change scene state. */
export async function checkDesigner(page) {
  const viewport = page.viewportSize()
  const host = page.locator('#designer-test')
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        ),
    )
  await page.setViewportSize({ width: 1180, height: 840 })
  await page.evaluate(() => {
    const el = document.createElement('waterfall-designer')
    el.id = 'designer-test'
    el.style.cssText =
      'position:fixed;top:6px;left:6px;width:min(904px,100vw - 12px);max-height:100dvh;overflow:auto;z-index:999'
    const { defaults, applyPatch } = window.model
    el.settings = { ...defaults, flow: 11, wind: 0.25, routes: { lip: 2 } }
    el.pins = []
    el.readTime = () => 1.8
    el.changes = []
    el.maps = []
    el.addEventListener('tune', ({ detail }) => {
      el.changes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    el.addEventListener('map-lfo', ({ detail }) => el.maps.push(detail))
    document.body.append(el)
  })
  const control = (role, name) => host.getByRole(role, { name, exact: true })
  const preset = (name) => control('combobox', `${name} preset`)
  const dial = (key) => host.locator(`designer-dial input[data-setting="${key}"]`)
  const read = (key) => host.evaluate((el, key) => el.settings[key], key)
  const writes = () => host.evaluate((el) => el.changes.length)
  const canvas = host.locator('designer-screen canvas')
  const image = async () => {
    await settle()
    return canvas.evaluate((node) => {
      const pixels = node.getContext('2d').getImageData(0, 0, node.width, node.height).data
      let code = 0
      for (let i = 0; i < pixels.length; i += 17) code = (31 * code + pixels[i]) >>> 0
      return code
    })
  }
  const center = async (target) => {
    const { x, y, width, height } = await target.boundingBox()
    return [x + width / 2, y + height / 2]
  }
  try {
    await settle()
    assert.equal(await host.locator('button:has-text("Apply")').count(), 0)
    const view = await image()
    // Check a running transport in place. The simulator mutates one
    // transit object, while readTime and the authored dials can stay still.
    const size = await canvas.evaluate(node => {
      const bounds = node.getBoundingClientRect()
      return [node.width / bounds.width, node.height / bounds.height]
    })
    assert.ok(size.every(ratio => Math.abs(ratio - 2) < 0.01), 'full-size survey backing resolution')
    await host.evaluate(el => {
      const transit = new window.model.CascadeTransit()
      transit.advance(el.settings, 0.04, 11, 1)
      el.running = true
      el.reads = 0
      el.readTransit = () => {
        el.reads++
        el.painted = transit.cycles
        return transit
      }
      el.transit = transit
    })
    const first = await image()
    await host.evaluate(el => el.transit.advance(el.settings, 0.14, 11, 1))
    await page.waitForFunction(() => {
      const host = document.getElementById('designer-test')
      const raster = host.shadowRoot.querySelector('designer-screen').raster
      return host.painted === host.transit.cycles && !raster.present
    }, null, { timeout: 3000 })
    assert.notEqual(await image(), first, 'water advances without changing scene settings')
    const supported = await host.evaluate(el => {
      if (!window.Worker || !window.OffscreenCanvas?.prototype.transferToImageBitmap) return false
      const worker = el.shadowRoot.querySelector('designer-screen').raster.worker
      if (!worker) throw Error('moving Designer never started its raster worker')
      const send = worker.postMessage
      el.transfers = 0
      worker.postMessage = function (...args) {
        el.transfers++
        return send.apply(this, args)
      }
      return true
    })
    if (supported) {
      const [x, y] = await center(canvas)
      await page.mouse.move(x, y)
      await page.mouse.down()
      await settle()
      try {
        // Hold a real completed animation frame until after a drag. The
        // new camera must respond immediately and reject the stale bitmap.
        await host.evaluate(el => {
          const raster = el.shadowRoot.querySelector('designer-screen').raster
          const worker = raster.worker
          const show = worker.onmessage
          worker.onmessage = function (event) {
            // The worker has finished. Do not time the test's deliberate hold
            // as a worker stall. The real handler still clears the pending job.
            window.clearTimeout(raster.timeout)
            this.onmessage = show
            el.deliver = () => {
              show.call(this, event)
              delete el.deliver
              return event.data.image.width
            }
          }
          el.transit.advance(el.settings, 0.15, 11, 1)
        })
        await page.waitForFunction(() => !!document.getElementById('designer-test').deliver)
        await page.mouse.move(x + 75, y + 24)
        const rotated = await image()
        assert.equal(await host.evaluate(el => el.deliver()), 0, 'superseded bitmap was closed')
        assert.equal(await image(), rotated, 'a late animation cannot undo the drag')
      } finally {
        await page.mouse.up()
      }
      await canvas.press('Home')
      await page.mouse.move(1, 1)
      await settle()
      assert.equal(await host.evaluate(el => el.transfers), 1, 'no repeat transfers for a held strip')
      // Narrow windows still animate off the main thread. A resize itself
      // paints immediately. The following transit tick belongs to the worker.
      const width = await host.evaluate(el => {
        const before = el.style.width
        el.style.width = '368px'
        return before
      })
      await settle()
      assert.ok((await canvas.boundingBox()).width < 460)
      await host.evaluate(el => el.transit.advance(el.settings, 0.12, 11, 1))
      await page.waitForFunction(() => {
        const app = document.getElementById('designer-test')
        return app.transfers > 1 && !app.shadowRoot.querySelector('designer-screen').raster.present
      })
      await host.evaluate((el, value) => { el.style.width = value }, width)
      await settle()
      await host.evaluate(el => { el.style.display = 'none' })
      await page.waitForFunction(() =>
        !document.getElementById('designer-test').shadowRoot.querySelector('designer-screen').raster.worker,
      )
      const reads = await host.evaluate(el => {
        el.transit.advance(el.settings, 0.15, 11, 1)
        return el.reads
      })
      await settle()
      await settle()
      assert.equal(await host.evaluate(el => el.reads), reads, 'hidden glass retires its worker and meter')
    }
    await host.evaluate(el => {
      el.style.display = ''
      el.running = false
      el.readTransit = undefined
      delete el.transit
    })
    assert.equal(await image(), view, 'return to the still preview')
    assert.equal(await writes(), 0)
    const shape = control('combobox', 'Waterfall shape')
    assert.equal(await host.locator('.selector > svg.diagram').count(), 5)
    const graphical = await page.evaluate(
      () => CSS.supports('appearance', 'base-select') && CSS.supports('selector(select::picker(select))'),
    )
    if (graphical) {
      for (const [field, name] of [
        [preset('Waterfall'), 'Tumpak Sewu'],
        [shape, 'Corkscrew'],
        [preset('Ribbons'), 'Worn lip'],
        [preset('Nozzle'), 'Mist halo'],
        [preset('Direction'), 'Upstream'],
      ]) {
        const names = await field.locator('option:enabled').allTextContents()
        const diagrams = await field
          .locator('option:enabled svg.diagram')
          .evaluateAll((nodes) => nodes.map((node) => node.outerHTML))
        assert.equal(new Set(diagrams).size, names.length, `distinct diagrams for ${name}`)
        const value = await field.inputValue()
        await field.click()
        const option = field.locator('option').filter({ hasText: name })
        await option.hover()
        assert.notEqual(await image(), view, `local preview for ${name}`)
        assert.equal(await field.inputValue(), value)
        assert.equal(await writes(), 0)
        await page.mouse.move(1140, 800)
        assert.equal(await image(), view, `pointer leaves ${name}`)
        await option.hover()
        await page.keyboard.press('Escape')
        assert.equal(await image(), view, `cancel ${name}`)
        assert.equal(await writes(), 0)
      }
      await shape.focus()
      await page.keyboard.press('Space')
      await page.keyboard.press('ArrowDown')
      assert.notEqual(await image(), view, 'keyboard preview')
      assert.equal(await shape.inputValue(), 'Natural')
      await page.keyboard.press('Escape')
      assert.equal(await image(), view, 'keyboard cancel')
      assert.equal(await writes(), 0)
    }
    const [x, y] = await center(canvas)
    await page.mouse.move(x, y)
    assert.notEqual(await image(), view, 'probe changes pixels')
    assert.notEqual(await canvas.getAttribute('data-probing'), null)
    await page.mouse.move(1, 1)
    assert.equal(await image(), view, 'probe clears')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 96, y - 18, { steps: 7 })
    await page.mouse.up()
    await page.mouse.move(1, 1)
    const rotated = await image()
    assert.notEqual(rotated, view, 'orbit')
    await canvas.press('Shift+ArrowDown')
    const panned = await image()
    assert.notEqual(panned, rotated, 'pan')
    await canvas.press('=')
    assert.notEqual(await image(), panned, 'zoom')
    await control('button', 'Fit waterfall').click()
    assert.notEqual(await image(), rotated, 'fit')
    await control('button', 'Reset wireframe view').click()
    await canvas.focus()
    assert.equal(await image(), view, 'home')
    await canvas.press('ArrowLeft')
    await page.mouse.dblclick(x + 125, y + 30)
    await page.mouse.move(1, 1)
    assert.equal(await image(), view, 'double-click reset')
    assert.equal(await writes(), 0)

    // Change live inputs without moving the authored dial or editing it.
    const initial = await dial('flow').boundingBox()
    await host.evaluate((el) => {
      el.live = { ...el.settings, flow: 2.8, fallTwist: 160 }
    })
    assert.notEqual(await image(), view)
    assert.equal(await dial('flow').inputValue(), '11')
    assert.match(await dial('flow').getAttribute('aria-valuetext'), /Live 2.8/)
    await host.evaluate((el) => {
      el.live = undefined
    })
    assert.equal(await image(), view)
    const all = await host.evaluate(async (el) => {
      const keys = new Set()
      const original = el.settings
      for (const tab of el.shadowRoot.querySelectorAll('[role=tab]')) {
        // The Rock controls only take focus with a slope under the falls.
        if (tab.id === 'bank-Rock') el.settings = { ...original, slideRun: 3, slideSteps: 3, riverEnabled: false }
        tab.click()
        await el.updateComplete
        for (const dial of el.shadowRoot.querySelectorAll('designer-dial')) {
          if (!dial.checkVisibility({ visibilityProperty: true })) continue
          const key = dial.param
          if (!(await el.reveal(key))) throw Error(`Missing control ${key}`)
          const input = dial.shadowRoot.querySelector('input')
          if (!input.matches(':focus') || !input.ariaLabel || !input.getAttribute('aria-description'))
            throw Error(`Focus ${key}`)
          const route = el.shadowRoot.querySelector('parameter-routes')
          await route.updateComplete
          if (
            route.param !== key ||
            // Only a hand shapes the rock under the falls.
            route.shadowRoot.querySelectorAll('.channels button[data-bit]').length !== (key.startsWith('slide') ? 0 : 5)
          )
            throw Error(`Mapping target ${key}`)
          keys.add(key)
        }
      }
      el.settings = original
      if (!(await el.reveal('lipPlan'))) throw Error('Missing lip editor')
      if (el.shadowRoot.activeElement?.ariaLabel !== 'Left shelf') throw Error('Layout focus')
      if (!(await el.reveal('waterfallShape'))) throw Error('Missing profile')
      if (el.shadowRoot.activeElement?.dataset.setting !== 'waterfallShape') throw Error('Profile focus')
      return keys.size
    })
    assert.equal(all, 54)
    assert.equal(await writes(), 0, 'search and navigation only')
    assert.deepEqual(await dial('flow').boundingBox(), initial)

    const profileDiagram = () =>
      host.locator('[data-setting=waterfallShape] + svg.diagram').evaluate((node) => node.outerHTML)
    const natural = await profileDiagram()
    if (graphical) {
      await shape.focus()
      await page.keyboard.press('Space')
      const names = await shape.locator('option').allTextContents()
      for (let i = 0; i < names.indexOf('Corkscrew'); i++) await page.keyboard.press('ArrowDown')
      assert.equal(await writes(), 0)
      await page.keyboard.press('Enter')
    } else await shape.selectOption({ label: 'Corkscrew' })
    assert.equal(await read('waterfallShape'), 'Corkscrew')
    assert.notEqual(await profileDiagram(), natural)
    assert.equal(await writes(), 1)
    await shape.selectOption({ label: 'Natural' })
    assert.equal(await profileDiagram(), natural)
    assert.equal(await writes(), 2)
    for (const group of ['Waterfall', 'Nozzle', 'Ribbons', 'Direction']) {
      const field = preset(group)
      const names = await field.locator('option:not([disabled])').allTextContents()
      for (const name of names) {
        if ((await field.inputValue()) === name) continue
        const count = await writes()
        await field.selectOption({ label: name })
        assert.equal(await field.inputValue(), name)
        assert.equal(await writes(), count + 1, `${group} / ${name}`)
        await field.selectOption({ label: name })
        assert.equal(await writes(), count + 1, 'repeated preset')
      }
    }
    assert.equal(await read('wind'), 0.25)
    assert.deepEqual(await read('routes'), { lip: 2 })
    await preset('Waterfall').selectOption({ label: 'Natural' })
    await control('tab', 'Shape').click()
    await control('tab', 'Shape').press('ArrowRight')
    const rapids = control('tab', 'Rapids')
    assert.equal(await rapids.getAttribute('aria-selected'), 'true')
    assert.ok(await rapids.evaluate(b => b.matches(':focus')))
    await page.keyboard.press('ArrowRight')
    assert.equal(await control('tab', 'Ribbons').getAttribute('aria-selected'), 'true')
    await control('tab', 'Ribbons').press('Home')
    await dial('lip').press('ArrowRight')
    assert.equal(await read('lip'), 1.06)
    const sidechain = control('button', 'Sidechain · Lip width')
    const beforeSC = await host.evaluate(el => el.maps.length)
    await checkSidechain(sidechain, 'lip', 'ArrowDown')
    await checkSidechain(sidechain, 'lip')
    assert.equal(await host.evaluate(el => el.maps.length), beforeSC)
    assert.deepEqual(await read('routes'), { lip: 2 })
    // Rock under the falls is cut to their width, so modulation rests there.
    const maps = () => host.evaluate((el) => el.maps.length)
    const [free, mapped] = [control('button', 'LFO A · Lip width'), control('button', 'LFO B · Lip width')]
    const plain = await free.getAttribute('aria-description'), mapping = await maps()
    await host.evaluate((el) => (el.settings = { ...el.settings, slideRun: 3 }))
    await settle()
    assert.match(await free.getAttribute('aria-description'), /^Modulation rests here\./)
    assert.equal(await free.getAttribute('aria-disabled'), 'true')
    // Playwright waits for an enabled button.
    await free.dispatchEvent('click')
    await free.press('ArrowDown')
    assert.equal(await maps(), mapping, 'nothing connects')
    assert.equal(await control('group', 'LFO A mapping · Lip width').count(), 0)
    assert.match(await mapped.getAttribute('aria-description'), /rests here/)
    assert.equal(await mapped.getAttribute('aria-disabled'), null)
    await mapped.click()
    await control('button', 'Disconnect').click()
    assert.deepEqual(await host.evaluate((el) => el.maps.at(-1)), { key: 'lip', bit: 2 })
    // The rock leads the water, so the dials that shape a free fall rest and say so.
    const rests = (key) => host.evaluate((el, key) => el.shadowRoot.querySelector('designer-screen').parentElement.parentElement
      .querySelectorAll('designer-dial').values().find((dial) => dial.param === key)?.getAttribute('inactive'), key)
    assert.equal(await rests('fallWaist'), 'On rock')
    assert.equal(await rests('breakup'), 'On rock')
    assert.equal(await rests('fallStrength'), null)
    await host.evaluate((el) => (el.settings = { ...el.settings, slideRun: 0 }))
    await settle()
    assert.equal(await rests('fallWaist'), null)
    assert.equal(await free.getAttribute('aria-disabled'), null)
    assert.equal(await free.getAttribute('aria-description'), plain)
    const exact = control('textbox', 'Exact value · Lip width')
    await control('button', 'Edit value · Lip width').click()
    await exact.fill('1.235')
    await exact.press('Enter')
    assert.equal(await read('lip'), 1.235)
    assert.equal(await preset('Waterfall').inputValue(), '')
    await control('button', 'Edit value · Lip width').click()
    await exact.fill('.93')
    await exact.press('Escape')
    assert.equal(await read('lip'), 1.235)
    await control('button', 'Edit value · Lip width').click()
    await exact.fill('.93')
    const [lipX, lipY] = await center(dial('lip'))
    await page.mouse.move(lipX, lipY)
    await page.mouse.down()
    await page.mouse.move(lipX + 13, lipY)
    assert.equal(await read('lip'), 1.08)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('lip'), .93, 'cancel only the turn after numeric entry')
    await dial('lip').dblclick()
    assert.equal(await read('lip'), 1.05)
    const [fx, fy] = await center(dial('flow'))
    await page.mouse.move(fx, fy)
    await page.mouse.down()
    const before = await image()
    await page.mouse.move(fx, fy - 22, { steps: 4 })
    const intermediate = await image()
    await page.mouse.move(fx, fy - 48, { steps: 5 })
    assert.notEqual(intermediate, before)
    assert.notEqual(await image(), intermediate, 'water redraws during the drag')
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('flow'), 10.5)
    assert.deepEqual(await dial('flow').boundingBox(), initial)

    // A second control can edit the same setting without changing visits.
    await page.mouse.move(fx, fy)
    await page.mouse.down()
    await page.mouse.move(fx, fy - 22)
    await host.evaluate(el => { el.settings = { ...el.settings, flow: 8.75 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('flow'), 8.75)
    await host.evaluate(el => { el.settings = { ...el.settings, flow: 10.5 } })

    const handle = control('slider', 'Waist width handle')
    const [wx, wy] = await center(handle)
    await page.mouse.move(wx, wy)
    await page.mouse.down()
    await page.mouse.move(wx - 14, wy + 25, { steps: 5 })
    assert.ok((await read('fallWaist')) > 1)
    assert.ok((await read('fallFocus')) > 45)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('fallWaist'), 1)
    assert.equal(await read('fallFocus'), 45)
    await page.mouse.move(wx, wy)
    await page.mouse.down()
    await page.mouse.move(wx - 14, wy + 25, { steps: 4 })
    await host.evaluate(el => { el.settings = { ...el.settings, fallFocus: 57 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('fallWaist'), 1, 'the dragged axis goes back')
    assert.equal(await read('fallFocus'), 57, 'a newer edit on the other axis remains')
    await host.evaluate(el => { el.settings = { ...el.settings, fallFocus: 45 } })
    await handle.press('ArrowDown')
    assert.equal(await read('fallFocus'), 46)

    const open = await writes()
    const unchanged = async () => host.evaluate(el => {
      const scene = { ...el.settings }
      for (const key of ['lipRocks', 'lipPlan', 'lipFoam']) delete scene[key]
      return JSON.stringify(scene)
    })
    const original = await unchanged()
    await rapids.click()
    const rock = control('button', 'Rock 3')
    const guide = host.locator('lip-designer .allowed')
    const firstGuide = await guide.getAttribute('d')
    await rock.click()
    assert.notEqual(await guide.getAttribute('d'), firstGuide, 'travel follows the selected rock’s width')
    assert.equal(await writes(), open, 'the plan is a preview until edited')
    const smart = control('button', 'Smart placement')
    await smart.click()
    const fitted = await read('lipPlan')
    assert.ok(fitted)
    assert.equal(await read('lipRocks'), 92)
    assert.equal(await smart.getAttribute('aria-pressed'), 'true')
    await smart.click()
    assert.equal(await writes(), open + 1, 'one edit places and raises the rocks')
    await dial('lipRocks').press('ArrowLeft')
    await control('button', 'Scattered stones').click()
    const scattered = await read('lipPlan')
    assert.notEqual(scattered, fitted)
    await host.evaluate(el => el.reveal('lipPlan'))
    assert.ok(await control('button', 'Scattered stones').evaluate(b => b.matches(':focus')))
    await control('button', 'Split chute').click()
    const split = await read('lipPlan')
    assert.ok(split)
    assert.notEqual(split, scattered)
    assert.equal(await read('lipRocks'), 91, 'keep the chosen exposure')
    await rock.press('ArrowUp')
    const moved = await read('lipPlan')
    assert.notEqual(moved, split)
    assert.equal(await host.locator('.layouts button[aria-pressed=true]').count(), 0, 'custom layout')
    const [rx, ry] = await center(rock)
    await page.mouse.move(rx, ry)
    await page.mouse.down()
    await page.mouse.move(rx + 58, ry - 16, { steps: 4 })
    assert.notEqual(await read('lipPlan'), moved)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('lipPlan'), moved, 'cancel just the drag')
    await page.mouse.move(rx, ry)
    await page.mouse.down()
    await host.evaluate(el => { el.scene = {} })
    const afterCut = await writes()
    await page.mouse.move(rx + 58, ry - 16)
    await page.mouse.up()
    assert.equal(await writes(), afterCut, 'a pin cannot write to an identical plan in a new visit')
    // The default layout has no stored plan. Its interrupted touch must
    // never replace a complete custom bank with that empty encoding.
    await host.evaluate(el => { el.scene = {}; el.settings = { ...el.settings, lipPlan: '' } })
    await rock.scrollIntoViewIfNeeded()
    const [tx, ty] = await center(rock)
    const client = await page.context().newCDPSession(page)
    const touch = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    try {
      await touch('touchStart', { x: tx, y: ty })
      await touch('touchMove', { x: tx + 16, y: ty - 12 })
      assert.ok(await read('lipPlan'))
      assert.notEqual(await read('lipPlan'), moved)
      await host.evaluate((el, lipPlan) => { el.scene = {}; el.settings = { ...el.settings, lipPlan } }, moved)
      const received = await writes()
      await touch('touchCancel')
      assert.equal(await read('lipPlan'), moved)
      assert.equal(await writes(), received)
    } finally {
      await client.detach()
    }
    // A retained thumb and its repeated key belong to the selected rock.
    const rockPicker = control('combobox', 'Selected rock')
    const heightInput = control('slider', 'Height')
    await heightInput.focus()
    await page.keyboard.down('ArrowLeft')
    await rockPicker.selectOption({ index: 1 })
    const otherRock = await read('lipPlan')
    await heightInput.focus()
    await page.keyboard.down('ArrowLeft')
    await page.keyboard.up('ArrowLeft')
    assert.equal(await read('lipPlan'), otherRock)
    await rockPicker.selectOption({ index: 2 })
    for (const key of ['Width', 'Height', 'Turn']) {
      const before = await read('lipPlan')
      await control('slider', key).press('ArrowLeft')
      assert.notEqual(await read('lipPlan'), before)
    }
    await dial('lipFoam').press('ArrowLeft')
    assert.equal(await read('lipFoam'), 99)
    await control('button', 'Done').click()
    assert.ok(await canvas.isVisible())
    assert.ok(await control('tab', 'Shape').evaluate(b => b.matches(':focus')))
    await rapids.click()
    await control('button', 'Left shelf').click()
    assert.equal(await read('lipFoam'), 99, 'keep the chosen whitewater')
    assert.equal(await read('lipPlan'), '')
    await control('button', 'Reset lip').click()
    await control('button', 'Raise rocks').click()
    assert.equal(await read('lipRocks'), 92)
    await control('button', 'Reset lip').click()
    await rock.press('Escape')
    assert.equal(await read('lipPlan'), '')
    assert.equal(await read('lipRocks'), 0)
    assert.equal(await read('lipFoam'), 100)
    assert.equal(await unchanged(), original, 'keep flow, camera, mappings and Boulder intact')

    for (const [width, height] of [
      [1160, 560],
      [658, 720],
      [390, 820],
      [320, 714],
      [282, 630],
      [257, 620],
    ]) {
      await page.setViewportSize({ width, height })
      if (graphical) {
        await host.evaluate((el) => (el.scrollTop = 0))
        for (const field of [shape, preset('Ribbons')]) {
          const changes = await writes()
          await field.click()
          const box = await field.boundingBox()
          const list = await field.locator('option:not([hidden])').first().boundingBox()
          const gap = list.y - (box.y + box.height)
          const edge = Math.min(Math.abs(list.x - box.x), Math.abs(list.x + list.width - box.x - box.width))
          assert.ok(edge <= 6 && gap >= 0 && gap <= 10, `menu attached at ${width}: ${edge}, ${gap}`)
          assert.ok(list.x >= 0 && list.x + list.width <= width, `in bounds at ${width}`)
          await page.keyboard.press('Escape')
          assert.equal(await writes(), changes)
        }
      }
      const sizes = await host.evaluate(async (el) => {
        const sizes = [], tabs = [...el.shadowRoot.querySelectorAll('[role=tab]')]
        const rows = new Set(tabs.map((tab) => tab.offsetTop)).size
        if (rows !== (el.clientWidth < 505 ? 2 : 1)) throw Error(`${rows} rows of tabs at ${innerWidth}`)
        for (const tab of tabs) {
          const text = document.createRange()
          text.selectNodeContents(tab)
          if (text.getBoundingClientRect().width > tab.clientWidth) throw Error(`${tab.textContent.trim()} is cut off at ${innerWidth}`)
          tab.click()
          await el.updateComplete
          const chrome = el.shadowRoot.querySelector('designer-screen').getBoundingClientRect()
          const bank = el.shadowRoot.querySelector('#bank').getBoundingClientRect()
          if (el.scrollWidth > el.clientWidth + 1) throw Error(`horizontal overflow at ${innerWidth}`)
          if (tab.id === 'bank-Rapids') {
            for (const tile of el.shadowRoot.querySelectorAll('.layouts button')) {
              if (tile.scrollWidth > tile.clientWidth + 1 || tile.scrollHeight > tile.clientHeight + 1 ||
                  tile.querySelector('svg').getBoundingClientRect().height < 15)
                throw Error(`${tile.ariaLabel} is clipped at ${innerWidth}`)
            }
            if (el.clientWidth < 610) {
              if (bank.top >= sizes[0][3]) throw Error('No extra room for the waterfall')
              continue
            }
          }
          sizes.push([chrome.width, chrome.height, chrome.top, bank.top])
        }
        return sizes
      })
      for (const size of sizes) assert.deepEqual(size, sizes[0], `stable glass at ${width}`)
      await rapids.click()
      await settle()
      const fits = await host.locator('lip-designer').evaluate(el => {
        const section = el.shadowRoot.querySelector('section')
        const box = el.shadowRoot.querySelector('.plot').getBoundingClientRect()
        return section.scrollWidth <= el.clientWidth + 1 && section.scrollHeight <= el.clientHeight + 1 && box.height >= 80
      })
      assert.ok(fits, `lip plan fits at ${width}`)
      await control('button', 'Done').click()
    }
    assert.equal(await host.locator('[data-setting=waterwayEntry]').count(), 0)
    assert.equal(await host.evaluate(el => el.reveal('waterwayEntry')), false)
    for (const width of [1180, 390, 282]) {
      await page.setViewportSize({ width, height: 844 })
      await host.evaluate(el => {
        const { preset, presets } = window.model
        el.settings = preset(presets.findIndex(scene => scene.name === 'Carmine Returns'))
        el.addEventListener('open-instrument', e => { el.destination = e.detail }, { once: true })
      })
      const count = await writes()
      const tab = control('tab', 'Rock')
      await tab.click()
      assert.match(await tab.getAttribute('aria-description'), /Upstream river is on.*Direct feed/)
      assert.match(await host.locator('.rock-note').innerText(), /Direct feed stops the dye/)
      assert.equal(await host.locator('#bank designer-dial[inert] input:disabled').count(), 8)
      assert.equal(await host.locator('designer-screen [role=slider]').count(), 0)
      assert.equal(await preset('Waterfall').locator('option[value="Sable steps"]').isDisabled(), true)
      assert.ok(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1), `blocked Rock fits at ${width}`)
      assert.match(await host.evaluate(el => el.reveal('slideSteps')), /Upstream river is on/)
      await dial('slideSteps').dispatchEvent('dblclick')
      await control('button', 'Upstream River').click()
      assert.deepEqual(await host.evaluate(el => el.destination), { app: 'river', field: 'riverEnabled' })
      assert.equal(await writes(), count, 'opening the river leaves the feed and dye alone')
      await host.evaluate(el => { el.settings = { ...el.settings, riverEnabled: false } })
      assert.match(await host.locator('.rock-note').innerText(), /Raise Slope/)
      assert.equal(await dial('slideRun').isEnabled(), true)
      assert.equal(await dial('slideSteps').isDisabled(), true)
      await dial('slideRun').press('ArrowRight')
      assert.equal(await dial('slideSteps').isEnabled(), true)
      await dial('slideSteps').press('Home')
      assert.equal(await dial('slideLedge').isDisabled(), true)
      assert.match(await host.locator('.rock-note').innerText(), /Steps to 2/)
      await dial('slideSteps').press('ArrowRight')
      assert.equal(await read('slideSteps'), 2)
      assert.equal(await dial('slideLedge').isEnabled(), true)
      assert.equal(await host.locator('.rock-note').count(), 0)
      assert.equal(await host.locator('designer-screen [role=slider]').count(), 3)
      await preset('Waterfall').selectOption('Mosquito steps')
      assert.equal(await read('slideSteps'), 5)
      assert.equal(await read('dyeEnabled'), true)
      await host.evaluate(el => { el.settings = { ...el.settings, riverEnabled: true } })
      assert.equal(await dial('slideSteps').isDisabled(), true)
      assert.equal(await read('slideSteps'), 5, 'keep the stored steps')
    }
  } finally {
    await host.evaluate((el) => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}

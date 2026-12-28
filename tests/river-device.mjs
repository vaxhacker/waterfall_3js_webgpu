import assert from 'node:assert/strict'

/** The first visible river already has its final bend, detail and labels.
 * Reopening a plate at any size must draw from the current scene. */
async function checkOpening(view) {
  const open = (patch = {}, { width = 600, density = 1, next } = {}) => view.evaluate(async (host, { patch, width, density, next }) => {
    const { applyPatch } = window.model, base = applyPatch(host.base, { riverEnabled: true })
    const el = document.createElement('river-block'), frame = () => new Promise(requestAnimationFrame)
    const own = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: density })
    try {
      el.settings = applyPatch(base, patch)
      el.style.cssText = `display:block;position:fixed;left:0;top:0;width:${width}px;height:440px;z-index:10000`
      document.body.append(el)
      const layer = (at) => el.shadowRoot.querySelectorAll('canvas')[at]
      const pixels = (c) => c?.width ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data : []
      const look = () => `${layer(0).width} ${pixels(layer(0)).reduce((sum, v) => Math.imul(sum, 31) + v | 0, 0)}`
      const loose = () => pixels(layer(2)).some((v) => v) ||
        [...el.shadowRoot.querySelectorAll('.call, figure-grip')].some((e) => getComputedStyle(e).opacity !== '0')
      let frames = 0, bare = 0
      for (; frames < 2000 && !pixels(layer(0)).some((v) => v); frames++) {
        if (loose()) bare++
        await frame()
      }
      const early = look(), marked = loose()
      await el.updateComplete
      if (next) {
        el.settings = applyPatch(base, next)
        await el.updateComplete
      }
      return { frames, bare, marked, early, picture: look() }
    } finally {
      el.remove()
      Object.defineProperty(window, 'devicePixelRatio', own)
    }
  }, { patch, width, density, next })
  const first = await open(), again = await open()
  assert.equal(first.bare, 0, `something lay on an empty sheet for ${first.bare} frames`)
  assert.ok(first.marked && again.marked)
  assert.equal(first.early, first.picture, 'no draft flashes before the finished picture')
  assert.ok(again.frames <= 4, `a second plate took ${again.frames} frames`)
  assert.deepEqual([again.early, again.picture], [first.picture, first.picture])

  // Reach moves the bed under the lip without being a river setting.
  const reach = { reach: 1.9 }, far = await open(reach)
  assert.notEqual(far.picture, first.picture, 'a changed Reach repaints the bed')
  // The shared textures must work across sizes and display densities.
  const wide = await open({}, { width: 800 }), sharp = await open({}, { density: 2 })
  assert.equal(new Set([first, wide, sharp].map((o) => o.picture)).size, 3)
  for (const [name, old, ...how] of [['Reach', far, reach], ['plain', first, {}], ['wide', wide, {}, { width: 800 }], ['sharp', sharp, {}, { density: 2 }]]) {
    const fresh = await open(...how)
    assert.equal(fresh.early, fresh.picture, `${name} changed after opening`)
    assert.equal(fresh.picture, old.picture, `the ${name} plate differs from a fresh painting`)
  }
  // A view that is already open follows it too.
  assert.equal((await open({}, { next: reach })).picture, far.picture)
}

/** The river window through the same .base and .settings split as the desktop.
 * The unlink rule itself is in river-link.test.mjs. */
export async function checkRiver(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1080, height: 900 })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'river-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:660px;height:100dvh;overflow:auto;z-index:9999'
    Object.assign(el, { standalone: true, app: 'river', base: { ...defaults }, edits: [], opened: [] })
    // `live` stands for what automation makes of the scene.
    el.set = (patch, live = {}) => {
      el.base = applyPatch(el.base, patch)
      el.settings = { ...el.base, ...live }
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', (e) => { el.edits.push(e.detail); el.set(e.detail) })
    for (const way of ['open-section', 'open-apps']) el.addEventListener(way, (e) => el.opened.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  const view = page.locator('#river-test'), app = view.locator('upstream-river')
  const radio = (name) => app.getByRole('radio', { name, exact: true })
  const link = app.getByRole('checkbox', { name: 'Link to waterfall' }), shot = app.getByRole('button', { name: 'River view' })
  const grip = (name) => app.locator('river-block').getByRole('slider', { name, exact: true })
  const base = (key) => view.evaluate((el, key) => el.base[key], key)
  const set = (patch, live) => view.evaluate((el, args) => el.set(...args), [patch, live])
  const sliders = () => app.evaluate((el) => [...el.shadowRoot.querySelectorAll('flow-slider')].map((s) => s.param).sort())
  const pull = async (at, dx, dy) => {
    await at.scrollIntoViewIfNeeded()
    const b = await at.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    return { x, y }
  }
  const painted = () => app.locator('river-block').evaluate(async (el) => {
    await el.updateComplete
    const c = document.createElement('canvas'), from = el.shadowRoot.querySelector('canvas')
    c.width = 157; c.height = 115
    const ink = c.getContext('2d', { willReadFrequently: true })
    ink.drawImage(from, 0, 0, 157, 115)
    return [...ink.getImageData(0, 0, 157, 115).data]
  })
  const differs = (a, b) => a.filter((v, i) => Math.abs(v - b[i]) > 24).length / a.length
  try {
    // Opening edits nothing, and direct feed takes the stops away.
    await app.locator('river-block[painted]').waitFor()
    await checkOpening(view)
    assert.equal(await app.locator('figure-grip').count(), 0)
    assert.equal(await shot.count(), 0)
    assert.equal(await app.locator('header maker-mark').count(), 1)
    assert.equal(await view.evaluate((el) => el.edits.length), 0)
    const channel = app.getByRole('combobox', { name: 'Upstream style', exact: true })
    await channel.selectOption('Aqueduct')
    await channel.selectOption('Aqueduct')
    assert.deepEqual(await view.evaluate(el => el.edits), [{ waterwaySource: 'Aqueduct' }])
    assert.equal(await base('riverEnabled'), false)
    await radio('River channel').check()
    assert.equal(await channel.inputValue(), 'Aqueduct')
    await channel.selectOption('Match')
    assert.equal(await base('riverEnabled'), true)
    assert.equal(await shot.count(), 0)
    // Each distinct bank position is visible on the very next frame, even
    // during reversals. Sample the illustration itself, without its guides.
    const motion = await app.locator('river-block').evaluate(async el => {
      const host = document.querySelector('#river-test'), original = host.base
      const paper = el.shadowRoot.querySelector('canvas')
      const sample = document.createElement('canvas')
      sample.width = 120
      sample.height = 84
      const ink = sample.getContext('2d', { willReadFrequently: true })
      const pictures = []
      for (const [meander, riverWidth] of [[0, 4], [1, 4], [1, 6], [-1, 6], [-1, 3], [1, 4], [0, 4]]) {
        host.set({ meander, riverWidth })
        await new Promise(requestAnimationFrame)
        ink.clearRect(0, 0, 120, 84)
        ink.drawImage(paper, 0, 0, 120, 84)
        pictures.push(ink.getImageData(0, 0, 120, 84).data.reduce((h, v) => Math.imul(31, h) + v | 0, 0))
      }
      host.set({ meander: original.meander, riverWidth: original.riverWidth })
      return pictures
    })
    assert.equal(new Set(motion.slice(0, 5)).size, 5)
    assert.deepEqual(motion.slice(5), [motion[1], motion[0]])

    // Start directly in the water, away from the red stops.
    const surface = app.locator('river-block')
    const grab = await surface.evaluate(el => {
      const { x, y, width, height } = el.getBoundingClientRect()
      const hit = el.shadowRoot.querySelector('.bend')
      for (let j = .55; j > .25; j -= .02) for (let i = .48; i < .76; i += .02) {
        const px = x + width * i, py = y + height * j
        if (el.shadowRoot.elementFromPoint(px, py) === hit) return { x: px, y: py }
      }
    })
    assert.ok(grab, 'bend has a direct grab area')
    const start = await base('meander')
    await page.mouse.move(grab.x, grab.y)
    await page.mouse.down()
    await page.mouse.move(grab.x - 36, grab.y, { steps: 6 })
    assert.ok(await base('meander') < start)
    await page.keyboard.press('Escape')
    await page.mouse.move(grab.x + 15, grab.y)
    await page.mouse.up()
    assert.equal(await base('meander'), start)

    // Each stop moves its own setting, stays under the pointer and repaints the block.
    for (const [name, key, dx, dy, sign] of [
      ['Length', 'riverLength', 0, -12, 1], ['Meander', 'meander', -25, 0, -1], ['Width', 'riverWidth', -12, 0, 1],
      ['Width at the opposite bank', 'riverWidth', 12, 0, 1], ['Slope', 'riverGrade', 0, -10, 1], ['Depth', 'riverDepth', 0, 15, 1],
    ]) {
      const before = await base(key), edits = await view.evaluate((el) => el.edits.length), picture = await painted()
      const from = await pull(grip(name), dx, dy), during = await base(key)
      assert.ok((during - before) * sign > 0, `${name} ${before} to ${during}`)
      const keys = await view.evaluate((el, n) => [...new Set(el.edits.slice(n).flatMap(Object.keys))], edits)
      assert.deepEqual(keys, [key])
      const b = await grip(name).boundingBox()
      // It may slide along with the river in the other direction.
      const off = dx ? b.x + b.width / 2 - from.x - dx : b.y + b.height / 2 - from.y - dy
      assert.ok(Math.abs(off) < 4, `${name} is ${off} from the pointer`)
      const share = differs(picture, await painted())
      assert.ok(share > .01, `${name} repainted ${share}`)
      await page.keyboard.press('Escape')
      assert.equal(await base(key), before, `${name} Escape`)
      await page.mouse.up()
    }
    // A scene cut retires a held bank before a stray move can rewrite the new river.
    const width = await base('riverWidth')
    const bank = await pull(grip('Width'), -18, 0)
    await view.evaluate(el => { el.owner = {}; el.set({ riverWidth: 3.5 }) })
    await page.mouse.move(bank.x + 5, bank.y)
    await page.mouse.up()
    assert.equal(await base('riverWidth'), 3.5)
    await set({ riverWidth: width })
    // An exact entry survives a press, and keys, Home, End and reset agree.
    await set({ meander: 1.234 })
    const bend = grip('Meander')
    await pull(bend, 0, 0)
    await page.mouse.up()
    assert.equal(await base('meander'), 1.234)
    // The river bends the way the stop goes, here as in the scene.
    await bend.press('ArrowRight')
    assert.equal(await base('meander'), 1.24)
    await bend.press('End')
    assert.equal(await base('meander'), 3)
    await bend.press('Home')
    assert.equal(await base('meander'), -3)
    await bend.dblclick()
    assert.equal(await base('meander'), .8)
    const call = app.locator('river-block [data-setting="riverDepth"]')
    await call.getByRole('button').click()
    await call.getByRole('textbox').fill('1.115')
    await call.getByRole('textbox').press('Enter')
    assert.equal(await base('riverDepth'), 1.115)

    // The river's water is the waterfall's while linked and its own otherwise.
    for (const [riverLinked, keys] of [[true, ['turbulence', 'chop', 'foam']], [false, ['riverTurbulence', 'riverChop', 'riverFoam']]]) for (const key of keys) {
      const looks = []
      for (const at of [1, 2]) {
        await view.evaluate((el, { riverLinked, key, at }) => el.set({ riverLinked, rapids: .6, [key]: window.model.controls[key][at] }), { riverLinked, key, at })
        await page.waitForTimeout(350)
        looks.push(await painted())
      }
      assert.ok(differs(...looks) > .01, `${key} repainted ${differs(...looks)}`)
      await set({ [key]: await page.evaluate((key) => window.model.defaults[key], key) })
    }
    await set({ riverLinked: true, rapids: await page.evaluate(() => window.model.defaults.rapids) })

    // Changed behind the scene library, a tour or Help, it never comes back as it was.
    for (const first of [{}, { meander: 2 }]) {
      const seen = await app.locator('river-block').evaluate(async (el, first) => {
        const host = document.querySelector('#river-test'), wait = (ms) => new Promise((done) => setTimeout(done, ms))
        const land = el.shadowRoot.querySelector('canvas')
        const look = () => {
          const data = land.width ? land.getContext('2d').getImageData(0, 0, land.width, land.height).data : []
          return data.some((v) => v) ? data.reduce((sum, v) => Math.imul(sum, 31) + v | 0, 0) : 0
        }
        await el.updateComplete
        // Hide both immediately and after the browser has displayed the edit.
        host.set(first)
        await wait(first.meander ? 60 : 0)
        const before = look()
        host.style.display = 'none'
        await wait(100)
        host.set({ meander: -2.5, riverWidth: 7 })
        await wait(first.meander ? 0 : 400)
        host.style.display = 'block'
        const looks = new Set()
        for (const from = performance.now(); performance.now() - from < 1500;) {
          looks.add(look())
          await new Promise(requestAnimationFrame)
        }
        await el.updateComplete
        looks.add(look())
        looks.delete(0)
        host.set({ meander: .8, riverWidth: 4.2 })
        return { old: looks.has(before), looks: looks.size }
      }, first)
      assert.equal(seen.old, false, 'the old river came back')
      assert.equal(seen.looks, 1, `${seen.looks} pictures on the way back`)
    }

    // Automation shows beside the authored value and is never written back.
    await set({}, { meander: 2.1, riverWidth: 5 })
    const meander = app.locator('river-block [data-setting="meander"]')
    assert.equal(await meander.getByRole('button').innerText(), '0.80 m')
    assert.equal(await meander.locator('small').innerText(), 'now 2.10 m')
    assert.equal(await bend.getAttribute('aria-valuenow'), '0.8')
    assert.equal(await base('meander'), .8)
    await set({})

    // Every setting has one home here, and its signals and pin are in the index.
    const shape = ['meander', 'rapids', 'riverDepth', 'riverGrade', 'riverLength', 'riverRiffles', 'riverShear', 'riverSilt', 'riverWidth']
    const own = ['riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'], rulers = ['rapids', 'riverRiffles', 'riverShear', 'riverSilt']
    const signals = () => app.evaluate((el) => [...el.shadowRoot.querySelectorAll('parameter-routes')].map((s) => s.param).sort())
    assert.deepEqual(await sliders(), [...rulers, 'riverSpeed', ...own].sort())
    assert.deepEqual(await signals(), [...shape, 'riverSpeed', ...own].sort())
    // Settings that rest in the present link state keep their value and say why.
    const resting = () => app.evaluate((el) => [...el.shadowRoot.querySelectorAll('flow-slider')].filter((s) => s.shadowRoot.querySelector('input').disabled).map((s) => s.param).sort())
    assert.deepEqual(await resting(), [...own].sort())
    await app.evaluate((el) => el.shadowRoot.querySelectorAll('.away').forEach((b) => { b.click() }))
    assert.deepEqual(await view.evaluate((el) => el.opened), ['flow', 'turbulence', 'chop', 'foam'])
    await link.uncheck()
    assert.deepEqual(await resting(), ['riverSpeed'])
    const named = await app.locator('precise-value').evaluateAll((all) => [...new Set(all.map((v) => v.param))].sort())
    assert.deepEqual(named, [...shape, 'riverSpeed', ...own].sort())
    await link.check()
    const index = app.locator('.index'), tab = app.locator('summary')
    await tab.click()
    assert.ok(await app.getByRole('slider', { name: 'Feed velocity' }).isVisible())
    // Direct rulers have no sockets. The Index must let a new scene make its first connection.
    await view.evaluate(el => el.addEventListener('map-lfo', e => { el.mapping = e.detail }, { once: true }))
    await index.getByRole('button', { name: 'LFO A · Width', exact: true }).click()
    assert.deepEqual(await view.evaluate(el => el.mapping), { key: 'riverWidth', bit: 1 })
    await page.keyboard.press('Escape')
    assert.equal(await index.evaluate((el) => el.open), false)

    // Readings, and the three recipes.
    const reading = app.locator('.formula')
    for (const [name, flow] of [['Quiet bend', '6.54'], ['Alpine run', '12.37'], ['Flood tide', '24.00']]) {
      await app.getByRole('combobox', { name: 'River preset' }).selectOption(name)
      await app.locator('preset-picker').evaluate((el) => el.updateComplete)
      assert.match((await reading.innerText()).replace(/\s+/g, ' '), new RegExp(`${flow} m³/s`))
    }
    await set({ fallDirection: -1 })
    assert.match(await reading.innerText(), /-\d.* m\/s/)
    await set({ fallDirection: 1, freeze: 100 })
    assert.match(await reading.innerText(), /0\.00 thawed[\s\S]*0\.00 m\/s/)
    // Still water has no moving glints.
    assert.ok(await app.locator('river-block').evaluate(async (el) => {
      await new Promise((done) => setTimeout(done, 150))
      const c = el.shadowRoot.querySelectorAll('canvas')[1]
      return !c.width || c.getContext('2d').getImageData(0, 0, c.width, c.height).data.every((v) => !v)
    }))
    await set({ freeze: 0 })
    // Asking for less motion stops the glints at once.
    const glints = () => app.locator('river-block').evaluate(async (el) => {
      await new Promise((done) => setTimeout(done, 200))
      const c = el.shadowRoot.querySelectorAll('canvas')[1]
      return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v)
    })
    assert.equal(await glints(), true)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await glints(), false)
    await page.emulateMedia({ reducedMotion: null })

    // On a phone everything fits, and no two measurements touch.
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate((el) => { el.style.width = '360px'; el.set({ meander: .8, riverWidth: 4.2, riverDepth: .75, riverLength: 12 }) })
    assert.ok(await app.evaluate((el) => el.scrollWidth <= el.clientWidth))
    const clashes = await app.locator('river-block').evaluate((el) => {
      const calls = [...el.shadowRoot.querySelectorAll('.call')].map((c) => ({ name: c.dataset.setting, box: c.getBoundingClientRect() }))
      const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      return calls.flatMap((a) => calls.filter((b) => a.name < b.name && over(a.box, b.box)).map((b) => `${a.name} over ${b.name}`))
    })
    assert.deepEqual(clashes, [])
    // The two hit areas overlap for the narrowest channel. Pull each bank outward.
    for (const [name, dx] of [['Width', -9], ['Width at the opposite bank', 9]]) {
      await set({ riverWidth: 1, riverLength: 20, lip: 1, meander: -3 })
      await pull(grip(name), dx, 0)
      await page.mouse.up()
      assert.ok(await base('riverWidth') > 1, name)
    }
  } finally {
    await view.evaluate((el) => el.remove())
    await page.setViewportSize(viewport)
  }
}

/** Include the real title bar, frame, and scrollbar gutter. A picture of the
 * instrument alone can look fine with several rows below the window. */
export async function checkRiverWindow(fixture, page) {
  const start = page.viewportSize()
  const shell = fixture.locator('studio-window#river'), app = shell.locator('upstream-river')
  await fixture.evaluate(el => el.openInstrument('river'))
  try {
    await app.locator('river-block[painted]').waitFor()
    const tab = app.locator('summary')
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720], [1024, 768], [390, 844], [320, 640]]) {
      await page.setViewportSize({ width, height })
      for (const open of [false, true]) {
        if (open) await tab.click()
        const at = `${width} × ${height} ${open ? 'Index' : 'drawing'}`
        const check = await app.evaluate(async el => {
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
          const root = el.shadowRoot
          const frame = el.getRootNode().host.closest('studio-window').shadowRoot.getElementById('content')
          const panel = root.querySelector('.index[open] .leaf') ?? root.querySelector('river-block')
          const fits = node => node.scrollHeight <= node.clientHeight && node.scrollWidth <= node.clientWidth
          const controls = [...panel.querySelectorAll('parameter-routes, .pin')]
          const box = panel.getBoundingClientRect()
          const inside = controls.every(control => {
            const b = control.getBoundingClientRect()
            return b.width && b.height && b.top >= box.top && b.bottom <= box.bottom && b.left >= box.left && b.right <= box.right
          })
          return {
            window: fits(frame) && frame.clientWidth === frame.offsetWidth,
            panel: box.height > 0 && fits(panel) && inside,
            routes: panel.querySelectorAll('parameter-routes').length,
            pins: panel.querySelectorAll('.pin').length,
          }
        })
        assert.deepEqual(check, { window: true, panel: true, routes: open ? 14 : 0, pins: open ? 16 : 0 }, at)
      }
      await page.keyboard.press('Escape')
      assert.ok(await tab.evaluate(el => el.matches(':focus') && !el.parentElement.open))
    }
  } finally {
    await shell.getByRole('button', { name: /^Close / }).first().click()
    await page.setViewportSize(start)
  }
}

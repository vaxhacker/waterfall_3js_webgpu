import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Exercise the optical instrument itself, including a pixel check at the
// waist. Two changed numbers alone cannot establish that the bridge parted.
export async function checkGallium(page) {
  const viewport = page.viewportSize()
  const device = page.locator('#gallium-test')
  const canvas = device.locator('gallium-drop canvas')
  const role = (kind, name) => device.getByRole(kind, { name, exact: true })
  const button = name => role('button', name)
  const preset = role('combobox', 'Gallium preset')
  const power = role('switch', 'Liquid metal')
  const read = key => device.evaluate((el, key) => el.settings[key], key)
  const set = (patch, live = {}) => device.evaluate((el, args) => el.apply(...args), [patch, live])
  const paint = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
  const sample = async () => {
    await paint()
    return canvas.evaluate(el => {
      const {width, height} = el
      const pixels = el.getContext('2d').getImageData(0, Math.floor(.55 * height), width, 1).data
      let beads = 0, length = 0, light = 0
      for (let i = 0; i < pixels.length; i += 4) {
        length = pixels[i + 3] > 230 ? length + 1 : 0
        if (length === 6) beads++
        light += pixels[i + 1]
      }
      return { beads, light: light / width }
    })
  }
  const drag = async (x, y, endX, endY, cancel = false) => {
    const b = await canvas.boundingBox()
    const move = (x, y) => page.mouse.move(b.x + x * b.width, b.y + y * b.height)
    await move(x, y)
    await page.mouse.down()
    await move(endX, endY)
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
  }
  await page.setViewportSize({width: 1080, height: 1360})
  await page.evaluate(() => {
    const {defaults, applyPatch, updateWindowStyle} = window.model
    const el = document.createElement('gallium-studio')
    el.id = 'gallium-test'
    el.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;width:900px'
    el.settings = defaults
    el.pins = []
    el.edits = []
    el.links = []
    el.apply = (patch, live) => {
      el.settings = applyPatch(el.settings, patch)
      el.live = live ? {...el.settings, ...live} : el.settings
      updateWindowStyle(el.style, el.settings)
    }
    el.addEventListener('tune', e => {
      el.edits.push(e.detail)
      el.apply(e.detail)
    })
    for (const name of ['pin-setting', 'map-lfo']) {
      el.addEventListener(name, e => el.links.push([name, e.detail]))
    }
    el.apply({liquid: 'Water', liquidMix: 0, metalNeck: .76, dropAspect: 1, tension: 103, ior: 1.42,
      temperature: 41, boilingPoint: 93, density: 967, viscosity: 2, absorption: .16})
    document.body.append(el)
  })
  try {
    await canvas.waitFor()
    await page.waitForFunction(() => {
      const c = document.querySelector('#gallium-test').shadowRoot.querySelector('gallium-drop')?.shadowRoot.querySelector('canvas')
      return c && c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[3] > 200
    })
    const keys = await device.locator('flow-slider').evaluateAll(nodes => nodes.map(n => n.param).sort())
    assert.deepEqual(keys, ['metalK', 'metalRough', 'metalReflect', 'metalNeck', 'metalCords', 'metalWobble',
      'metalMouth', 'metalRise', 'metalSpread', 'metalWake', 'tension', 'dropMax', 'dropBias', 'dropAspect'].sort())
    assert.equal(await device.evaluate(el => window.model.revealSetting(el, 'metalNeck')), true)
    assert.equal(await device.evaluate(el => el.shadowRoot.activeElement.param), 'metalNeck')
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    await canvas.click()
    assert.equal(await device.evaluate(el => el.edits.length), 0)

    const recipe = () => device.evaluate(el => {
      const keys = ['liquid', 'temperature', 'boilingPoint', 'density', 'viscosity', 'absorption', 'tension', 'ior', 'metalNeck', 'dropAspect']
      return keys.map(key => el.settings[key])
    })
    const initial = await recipe()
    await drag(.55, .55, .83, .4, true)
    assert.deepEqual(await recipe(), initial)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    // A pure B feed owns the edit. If metal is already present in a side
    // dose, dragging must preserve the primary material and that dose.
    await set({liquidMix: 100, liquidB: 'Water'})
    await drag(.55, .55, .65, .55)
    assert.equal(await read('liquid'), 'Water')
    assert.equal(await read('liquidB'), 'Liquid metal')
    await role('slider', 'Tension').press('Home')
    assert.equal(await read('tension'), 103)
    assert.equal(await read('metalTension'), 1)
    await button('Pin Tension').click()
    await button('Map LFO · Tension').click()
    await button('LFO B · Tension').click()
    await button('Map LFO · Tension').click()
    assert.deepEqual(await device.evaluate(el => el.links.splice(0)), [
      ['pin-setting', 'metalTension'], ['map-lfo', {key: 'metalTension', bit: 2}],
    ])
    await power.click()
    assert.equal(await read('liquidB'), 'Water')
    await set({liquidMix: 0, liquidC: 'Liquid metal', mixDoseC: 20})
    await drag(.55, .55, .45, .55)
    assert.equal(await read('liquid'), 'Water')
    assert.equal(await read('mixDoseC'), 20)
    assert.equal(await read('liquidC'), 'Liquid metal')
    await preset.selectOption('Drawn wire')
    assert.equal(await read('metalTension'), 270)
    assert.equal(await read('tension'), 103)
    assert.equal(await read('liquid'), 'Water')
    assert.equal(await read('mixDoseC'), 20)
    assert.equal(await preset.inputValue(), 'Drawn wire')
    await preset.selectOption('Quicksilver')
    await power.click()
    await set({mixDoseC: 0, metalNeck: .76})
    await drag(.54, .55, .82, .55)
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await read('metalNeck'), 1.5)
    assert.equal((await sample()).beads, 2)
    await drag(.24, .54, .69, .54)
    assert.equal(await read('metalNeck'), 0)
    assert.equal((await sample()).beads, 1)
    await drag(.5, .59, .5, .32)
    assert.ok(await read('dropAspect') > 2.2)
    await canvas.press('End')
    assert.equal(await read('metalNeck'), 1.5)
    await canvas.press('Shift+ArrowLeft')
    assert.equal(await read('metalNeck'), 1.49)
    const length = await read('dropAspect')
    await canvas.press('ArrowDown')
    assert.equal(await read('dropAspect'), Number((length - .05).toFixed(2)))
    await canvas.press('Home')
    assert.equal(await read('metalNeck'), 0)

    const rect = await canvas.boundingBox()
    const pull = x => page.mouse.move(rect.x + x * rect.width, rect.y + .5 * rect.height)
    await pull(.56)
    await page.mouse.down()
    await pull(.74)
    const coarse = await read('metalNeck')
    await page.keyboard.down('Shift')
    try {
      await pull(.82)
      const fine = await read('metalNeck')
      assert.ok(fine > coarse && fine - coarse < .06)
    } finally { await page.keyboard.up('Shift') }
    await pull(1.12)
    assert.equal(await read('metalNeck'), 1.5)
    await pull(1.1)
    assert.ok(await read('metalNeck') < 1.45)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('metalNeck'), 0)

    await power.click()
    await preset.selectOption('Split atom')
    assert.equal(await read('liquid'), 'Liquid metal')
    assert.equal(await read('metalNeck'), 1.5)
    assert.equal((await sample()).beads, 2)
    await preset.selectOption('Mirror lake')
    assert.equal((await sample()).beads, 1)
    await preset.selectOption('Quicksilver')
    const silver = await sample()
    await set({metalReflect: 0})
    assert.ok((await sample()).light < silver.light * .6)
    await set({metalReflect: 1})
    await button('Edit value · Beading').click()
    const value = device.getByLabel('Exact value · Beading', {exact: true})
    await value.fill('0.55')
    await value.press('Enter')
    assert.equal(await read('metalNeck'), .55)
    await button('Pin Beading').click()
    await button('LFO A · Beading').click()
    await checkSidechain(button('Sidechain · Length'), 'dropAspect')
    const frame = () => device.evaluate(el => {
      const r = el.shadowRoot
      return [el.offsetHeight, r.querySelector('gallium-drop').offsetHeight,
        ...Array.from(r.querySelectorAll('flow-slider'), s => s.getBoundingClientRect().top)]
    })
    const closed = await frame()
    await button('Map LFO · Spread').click()
    assert.deepEqual(await frame(), closed)
    await button('LFO C · Spread').click()
    await button('Map LFO · Spread').click()
    assert.deepEqual(await frame(), closed)
    assert.deepEqual(await device.evaluate(el => el.links), [
      ['pin-setting', 'metalNeck'], ['map-lfo', {key: 'metalNeck', bit: 1}],
      ['map-lfo', {key: 'metalSpread', bit: 4}],
    ])
    await set({routes: {metalNeck: 1}}, {metalNeck: 1.5})
    assert.equal(await read('metalNeck'), .55)
    assert.equal((await sample()).beads, 2)
    assert.equal(await device.locator('.dial output').first().textContent(), '→ 1.5×')
    await set({routes: {}})
    assert.equal((await sample()).beads, 1)
    await set({metalNeck: .76})

    await device.evaluate(el => { el.style.width = '390px' })
    await paint()
    const box = await canvas.boundingBox()
    const client = await page.context().newCDPSession(page)
    const touch = (type, ...xs) => client.send('Input.dispatchTouchEvent', {type,
      touchPoints: xs.map((x, id) => ({id, x: box.x + x * box.width, y: box.y + .54 * box.height}))})
    try {
      const previous = await device.evaluate(el => el.edits.length)
      await touch('touchStart', .3, .7)
      await touch('touchMove', .36, .76)
      await touch('touchEnd')
      assert.equal(await device.evaluate(el => el.edits.length), previous)
      await touch('touchStart', .4, .6)
      await touch('touchMove', .15, .85)
      await touch('touchEnd')
      assert.equal(await read('metalNeck'), 1.5)
      await touch('touchStart', .15, .85)
      await touch('touchMove', .47, .53)
      await touch('touchEnd')
      const joined = await read('metalNeck')
      assert.ok(joined < .4)
      await touch('touchStart', .54)
      await touch('touchMove', .9)
      await paint()
      assert.ok(await read('metalNeck') > 1.3)
      await touch('touchCancel')
      assert.equal(await read('metalNeck'), joined)
    } finally { await client.detach() }

    for (const [width, theme] of [[900, 'Windows 98'], [700, 'Atari ST'], [600, 'Amiga Workbench'],
      [390, 'Windows XP'], [360, 'Atari ST'], [330, 'Windows 98'], [250, 'GEOS 64']]) {
      const layout = await device.evaluate(async (el, [w, theme]) => {
        el.style.width = `${w}px`
        el.apply({theme})
        await el.updateComplete
        const dials = Array.from(el.shadowRoot.querySelectorAll('.dial flow-slider'))
        const rails = Array.from(el.shadowRoot.querySelectorAll('.rail flow-slider'))
        const bounds = el.getBoundingClientRect()
        const labels = rails.every(rail => rail.shadowRoot.querySelector('label').offsetHeight < 25)
        const rows = side => [...el.shadowRoot.querySelectorAll('.' + side + ' .rail')].map(node => node.getBoundingClientRect())
        const contact = rows('contact')
        const aligned = w < 326 || rows('surface').every(({ top, height }, i) =>
          Math.abs(top - contact[i].top) < 1 && Math.abs(height - contact[i].height) < 1)
        return [el.scrollWidth, el.offsetHeight, aligned && labels && dials.every(dial => {
          const rect = dial.getBoundingClientRect()
          const elements = [...dial.shadowRoot.querySelectorAll('label, .letters button, precise-value'), dial.querySelector('.pin')]
          return elements.every(node => {
            const r = node.getBoundingClientRect()
            return r.left >= rect.left - 1 && r.right <= rect.right + 1 && r.width > 10 && r.bottom < bounds.bottom
          })
        })]
      }, [width, theme])
      assert.ok(layout[0] <= width && layout[1] <= (width >= 700 ? 615 : 1350) && layout[2], `${theme} ${width} · ${layout}`)
    }
    await paint()
    await canvas.evaluate(el => {
      const c = el.getContext('2d')
      const clear = c.clearRect.bind(c)
      el.draws = 0
      c.clearRect = (...args) => { el.draws++; clear(...args) }
    })
    await set({}, {flow: 7})
    await paint()
    assert.equal(await canvas.evaluate(el => el.draws), 0)
    // A continuous route can share the transport's animation frame. Allow a
    // single coalesced change on startup, but never half-rate updates.
    await device.evaluate(async el => {
      for (let i = 0; i < 8; i++) {
        await new Promise(done => requestAnimationFrame(done))
        el.live = { ...el.settings, metalNeck: .4 + i * .1 }
      }
    })
    await paint()
    assert.ok(await canvas.evaluate(el => el.draws >= 7 && el.draws <= 8))
    await canvas.evaluate(el => { el.draws = 0 })
    await device.evaluate(el => { el.style.display = 'none' })
    await paint()
    await set({metalNeck: 1.5})
    await paint()
    assert.equal(await canvas.evaluate(el => el.draws), 0)
    await device.evaluate(el => { el.style.display = '' })
    await canvas.waitFor()
    await paint()
    assert.equal((await sample()).beads, 2)
    await device.evaluate(el => { el.preview = true })
    await canvas.dispatchEvent('keydown', {key: 'ArrowLeft'})
    assert.equal(await read('metalNeck'), 1.5)
    assert.ok(await device.locator('article').evaluate(el => el.inert))
  } finally {
    await device.evaluate(el => el.remove())
    await page.setViewportSize(viewport)
  }
  console.log('Gallium split, fuse, stretch, touch, cancellation, optical response, routes and visibility passed')
}

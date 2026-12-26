import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkGrowroom(page) {
  // A canvas with an existing 2D context cannot switch to bitmaprenderer.
  const pixel = await page.evaluate(() => {
    const source = new OffscreenCanvas(1, 1)
    const ink = source.getContext('2d')
    ink.fillStyle = '#24af60'
    ink.fillRect(0, 0, 1, 1)
    const display = document.createElement('canvas')
    const context = display.getContext('2d')
    window.model.showPicture(display, source)
    return Array.from(context.getImageData(0, 0, 1, 1).data)
  })
  assert.deepEqual(pixel, [36, 175, 96, 255])
  const original = page.viewportSize()
  const size = (width, height = 880) => page.setViewportSize({ width, height })
  await size(1210)
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'growroom'
    shell.className = 'instrument'
    shell.heading = 'Growroom'
    shell.subtitle = 'Hemp Garden'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'growroom'
    view.standalone = true
    view.settings = view.base = { ...defaults }
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const event of ['map-lfo', 'pin-setting', 'get-audio', 'toggle-audio'])
      view.addEventListener(event, ({ detail }) => view.signals.push([event, detail]))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#growroom')
  const host = shell.locator('instrument-view')
  const panel = shell.locator('growroom-studio')
  const menu = panel.getByRole('combobox', { name: 'Hemp appearance' })
  const layout = panel.getByRole('combobox', { name: 'Planting pattern' })
  const power = panel.getByRole('switch', { name: 'Vegetation', exact: true })
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const writes = () => host.evaluate(el => el.writes)
  const wait = () => page.evaluate(() =>
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))))
  // The picture is drawn over several frames. An update is complete when it is up.
  const drawn = async () => {
    await wait()
    await panel.evaluate(el => el.shadowRoot.querySelector('growroom-view').updateComplete)
    await wait()
  }
  await page.evaluate(() => {
    /** Every drawn layer inside an element, back to front, through all of its parts. */
    window.pictureLayers = root => [...(root.shadowRoot ?? root).querySelectorAll('*')].flatMap(el =>
      el.localName === 'canvas' ? [el] : el.shadowRoot ? window.pictureLayers(el) : [])
    /** The layers as one small picture, the way they are stacked on screen. */
    window.snapPicture = (view, width = 300, height = 100) => {
      const sample = new OffscreenCanvas(width, height), c = sample.getContext('2d', { willReadFrequently: true })
      const box = view.getBoundingClientRect(), x = width / box.width, y = height / box.height
      for (const layer of window.pictureLayers(view)) {
        const at = layer.getBoundingClientRect()
        if (layer.width && at.width) c.drawImage(layer, (at.x - box.x) * x, (at.y - box.y) * y, at.width * x, at.height * y)
      }
      return c.getImageData(0, 0, width, height).data
    }
    window.pictureChange = (a, b) => a.reduce((total, value, i) => total + Math.abs(value - b[i]), 0)
  })
  try {
    await menu.waitFor()
    await drawn()
    assert.deepEqual(await writes(), [])
    assert.equal(await panel.locator('flow-slider').count(), 13)
    assert.equal(await panel.getByRole('slider').count(), 8)
    assert.equal(await panel.locator('.details .level[aria-disabled=true] [inert]').count(), 5)
    const locked = await panel.locator('.level[data-param=hempWidth]').boundingBox()
    await page.mouse.click(locked.x + locked.width * 0.75, locked.y + locked.height - 9)
    assert.deepEqual(await writes(), [], 'locked controls leave stored values intact')
    const entry = key => host.evaluate((el, field) => window.model.instrumentEntry(field, el.base).focus, key)
    assert.equal(await entry('hempWidth'), 'hempForm')
    await shell.screenshot({ path: '.cache/growroom-desktop.png' })
    await menu.click()
    await menu.press('End')
    assert.equal(await panel.getByRole('option').count(), 7)
    assert.equal(await panel.locator('[role=option] svg').count(), 7)
    await panel.getByRole('option', { name: 'Northern Lights' }).hover()
    await checkBrowsing(panel)
    await page.screenshot({ path: '.cache/growroom-options.png' })
    await menu.press('Escape')
    assert.deepEqual(await writes(), [], 'browsing shapes preserves the live bank')
    await power.click()
    await menu.click()
    await panel.getByRole('option', { name: 'Northern Lights' }).click()
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    await menu.click()
    await menu.press('Enter')
    assert.equal((await writes()).length, 2)
    await layout.click()
    assert.equal(await panel.getByRole('option').count(), 4)
    await layout.press('End')
    await layout.press('Enter')
    await power.click()
    await slider('Hemp density').press('End')
    await slider('Hemp tint').press('ArrowRight')
    assert.deepEqual(await writes(), [
      { foliage: false }, { hempForm: 'Northern Lights' }, { plantLayout: 'Cultivated' },
      { foliage: true }, { hemp: 100 }, { hempTint: 1 },
    ])
    assert.equal(await host.evaluate(el => el.settings.hempForm), 'Northern Lights')
    assert.equal(await panel.getByRole('slider').count(), 13)
    assert.equal(await entry('hempWidth'), 'hempWidth')
    await drawn()
    await shell.screenshot({ path: '.cache/growroom-detailed.png' })
    await button('Pin Hemp appearance').click()
    await button('Unpin Hemp appearance').click()
    await button('Map LFO · Hemp tint').click()
    await button('LFO A · Hemp tint').click()
    await toggleSidechain(button('Sidechain · Hemp tint'))
    await button('Map LFO · Hemp tint').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'hempForm'], ['pin-setting', 'hempForm'],
      ['map-lfo', { key: 'hempTint', bit: 1 }], ['map-lfo', { key: 'hempTint', bit: 16 }],
    ])

    // Compare the rendered layers, including motion values that differ from
    // the authored sliders. Every parameter should visibly affect the plate.
    const results = await host.evaluate(async el => {
      const { controls, instruments, revealSetting } = window.model
      const plate = el.shadowRoot.querySelector('growroom-studio').shadowRoot.querySelector('growroom-view')
      const snap = async settings => {
        el.settings = settings
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        await plate.updateComplete
        return window.snapPicture(plate)
      }
      const bank = el.base
      const before = await snap(bank)
      const deltas = {}
      for (const key of instruments.growroom.keys) {
        const alternate = { foliage: false, hempForm: 'Indica', plantLayout: 'Grove' }[key] ?? controls[key][1]
        deltas[key] = window.pictureChange(await snap({ ...bank, [key]: alternate }), before)
      }
      await snap(bank)
      const missing = []
      for (const key of instruments.growroom.keys) if (!(await revealSetting(el, key))) missing.push(key)
      return { deltas, missing, intact: el.base === bank }
    })
    assert.deepEqual(results.missing, [])
    assert.ok(results.intact)
    assert.equal(Object.keys(results.deltas).length, 16)
    for (const [key, pixels] of Object.entries(results.deltas)) assert.ok(pixels > 0, key)
    assert.equal((await writes()).length, 6)
    await checkGrowth(host)
    await checkSway(host)
    const change = async next => {
      await host.evaluate((el, next) => { el.settings = el.base = { ...el.settings, ...next } }, next)
      await wait()
    }
    await change({ hempFlower: 0 })
    assert.equal(await panel.getByRole('slider').count(), 12)
    assert.equal(await entry('hempResin'), 'hempFlower')
    await change({ routes: { hempFlower: 1 } })
    assert.equal(await panel.getByRole('slider').count(), 13)
    await change({ hempForm: 'Classic fans', routes: {} })
    assert.equal(await panel.getByRole('slider').count(), 8)
    await change({ hempForm: 'Northern Lights', hempFlower: 72 })
    assert.equal(await slider('Hemp tint').inputValue(), '1')
    assert.equal((await writes()).length, 6)
    await shell.evaluate(el => el.shadowRoot.getElementById('content').scrollTop = 0)
    for (const width of [920, 810, 768, 562, 520, 390, 355, 320, 280, 256]) {
      await size(width, width <= 390 ? 815 : 768)
      await wait()
      const errors = await panel.evaluate(el => {
        const nodes = [el, ...el.shadowRoot.querySelectorAll(
          'article,header,section,figure,.controls,.level,flow-slider,face-picker,device-power',
        )]
        for (const node of [...nodes]) {
          const row = node.shadowRoot?.querySelector('.row, button[role=combobox], button[role=switch]')
          if (row) nodes.push(row)
        }
        return nodes.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName)
      })
      assert.deepEqual(errors, [], width + ' px')
      await drawn()
      const layers = await panel.evaluate(el => {
        const view = el.shadowRoot.querySelector('growroom-view')
        const part = name => view.shadowRoot.querySelector(name).getBoundingClientRect()
        return {
          stretched: window.pictureLayers(view).filter(({ width, height, offsetWidth, offsetHeight }) =>
            offsetWidth && Math.abs(width / offsetWidth * offsetHeight / height - 1) > 0.03).length,
          clear: part('hemp-bank').right <= part('potting-bench').left + 1,
        }
      })
      assert.deepEqual(layers, { stretched: 0, clear: true }, width + ' px')
      if (width === 390) {
        assert.ok(await host.evaluate(el => window.model.revealSetting(el, 'rootShade')))
        await wait()
        await slider('Root shade').press('Home')
        assert.deepEqual((await writes()).at(-1), { rootShade: 0 })
        await shell.screenshot({ path: '.cache/growroom-390-bank.png' })
        await shell.evaluate(el => el.shadowRoot.getElementById('content').scrollTop = 0)
        await wait()
      }
      if ([920, 390, 256].includes(width)) await shell.screenshot({ path: '.cache/growroom-' + width + '.png' })
    }
    await menu.click()
    await menu.press('Home')
    const popup = await menu.evaluate(el => el.getRootNode().querySelector('#picker').getBoundingClientRect().toJSON())
    assert.ok(popup.left >= 0 && popup.right <= 256 && popup.top >= 0 && popup.bottom <= 815)
    await menu.press('Escape')
    await checkClosing(shell)
    console.log('Growroom · 16 illustrated controls', results.deltas)
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}

/** Pointing at one choice after another always shows a picture, never an empty pane. */
async function checkBrowsing(panel) {
  const empty = await panel.evaluate(async el => {
    const picker = el.shadowRoot.querySelector('face-picker').shadowRoot
    const frame = () => new Promise(requestAnimationFrame)
    const view = () => window.pictureLayers(picker.querySelector('app-preview'))
    const filled = () => {
      const [back] = view()
      if (!back?.width) return false
      const c = new OffscreenCanvas(1, 1).getContext('2d')
      c.drawImage(back, 0, 0, 1, 1)
      return c.getImageData(0, 0, 1, 1).data[3] === 255
    }
    for (let i = 0; i < 90 && !filled(); i++) await frame()
    const gaps = []
    for (const option of picker.querySelectorAll('[role=option]')) {
      option.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, composed: true, pointerType: 'mouse' }))
      for (let i = 0; i < 8; i++) {
        await frame()
        if (!filled()) gaps.push(option.dataset.id + ' ' + i)
      }
    }
    return gaps
  })
  assert.deepEqual(empty, [], 'the preview goes blank between choices')
}

/** The first plants change the picture about as much as the next ones. */
async function checkGrowth(host) {
  const steps = await host.evaluate(async el => {
    const saved = el.settings, plate = el.shadowRoot.querySelector('growroom-studio').shadowRoot.querySelector('growroom-view')
    const rows = {}
    for (const key of ['hemp', 'shrubs', 'grass']) {
      let before
      rows[key] = []
      for (let level = 0; level <= 12; level += 2) {
        el.settings = { ...saved, hemp: 0, shrubs: 0, grass: 0, foreground: 0, rootShade: 1.5, [key]: level }
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        await plate.updateComplete
        const now = window.snapPicture(plate)
        if (before) rows[key].push(window.pictureChange(before, now))
        before = now
      }
    }
    el.settings = saved
    return rows
  })
  for (const [key, changes] of Object.entries(steps)) {
    const rest = changes.slice(1).reduce((sum, value) => sum + value, 0) / (changes.length - 1)
    assert.ok(changes.every(value => value > 0), `${key} has a dead step: ${changes}`)
    assert.ok(changes[0] < rest * 3, `the first step of ${key} changes the whole bank: ${changes}`)
  }
}

/** The wind can change its speed and stop without a jump in any layer. */
async function checkSway(host) {
  const jumps = await host.evaluate(async el => {
    const saved = [el.settings, el.playing], plate = el.shadowRoot.querySelector('growroom-studio').shadowRoot.querySelector('growroom-view')
    const frame = () => new Promise(requestAnimationFrame)
    const pose = () => window.pictureLayers(plate).map(layer => {
      const { transform } = getComputedStyle(layer)
      return transform === 'none' ? 0 : new DOMMatrix(transform).c
    })
    el.playing = true
    el.settings = { ...saved[0], foliage: true, hemp: 80, sway: 2, hempFlex: 3, breeze: 0.6 }
    for (let i = 0; i < 40; i++) await frame()
    const change = async apply => {
      // Both poses belong to one moment of the animation clock.
      for (let i = 0; i < 20; i++) {
        await frame()
        const clock = document.timeline.currentTime, before = pose()
        apply()
        for (let k = 0; k < 12; k++) await null
        const after = pose()
        if (document.timeline.currentTime === clock) return Math.max(...after.map((lean, j) => Math.abs(lean - before[j])))
      }
      return NaN
    }
    const lean = Math.max(...pose().map(Math.abs)), speed = []
    for (const breeze of [2.4, 0.9, 3.7, 0.4]) {
      speed.push(await change(() => { el.settings = { ...el.settings, breeze } }))
      for (let i = 0; i < 25; i++) await frame()
    }
    const pause = await change(() => { el.playing = false })
    el.settings = saved[0]
    el.playing = saved[1]
    return { lean, speed, pause }
  })
  assert.ok(jumps.lean > 0.001, 'the bank leans in the wind')
  assert.ok(jumps.speed.every(jump => jump < 1e-4), `a new wind speed jumps by ${jumps.speed}`)
  assert.ok(jumps.pause < 1e-4, `a pause snaps by ${jumps.pause}`)
}

/** The browser keeps an endless animation, and everything it moves, until somebody cancels it. */
async function checkClosing(shell) {
  const seen = await shell.evaluate(async el => {
    const view = el.querySelector('instrument-view'), page = el.parentNode
    const bank = view.shadowRoot.querySelector('growroom-studio').shadowRoot.querySelector('growroom-view')
    const saved = [view.settings, view.playing]
    const gusts = async () => {
      for (let i = 0; i < 40; i++) await new Promise(requestAnimationFrame)
      return window.pictureLayers(bank).flatMap(layer => layer.getAnimations())
    }
    const states = moves => [...new Set(moves.map(move => move.playState))]
    view.playing = true
    view.settings = { ...saved[0], foliage: true, hemp: 80, sway: 2, hempFlex: 3, breeze: 0.6 }
    const moves = await gusts(), open = states(moves)
    el.remove()
    const closed = states(moves)
    page.append(el)
    const again = states(await gusts())
    view.settings = saved[0]
    view.playing = saved[1]
    return { open, closed, again }
  })
  assert.deepEqual(seen, { open: ['running'], closed: ['idle'], again: ['running'] }, 'the sway outlives its window')
}

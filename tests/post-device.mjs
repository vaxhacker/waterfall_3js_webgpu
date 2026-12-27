import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkPost(page) {
  const original = page.viewportSize()
  const slates = !!process.env.CASCADE_POST_SLATES
  await page.setViewportSize({ width: 920, height: 780 })
  await page.evaluate(() => {
    const { applyPatch, defaults, palette, updateWindowStyle } = window.model
    const view = document.createElement('instrument-view')
    view.id = 'post-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:900px;max-height:100dvh;display:block;overflow:auto;z-index:999'
    view.app = 'demo'
    view.owner = {}
    view.holds = []
    view.addEventListener('hold-setting', ({ detail }) => view.holds.push(detail.key))
    view.pins = []
    view.standalone = true
    view.time = 1.37
    view.readTime = () => view.time
    view.playing = true
    view.writes = []
    view.maps = []
    view.starts = view.stops = 0
    view.attach = canvas => {
      view.starts++
      view.output = canvas
      return () => view.stops++
    }
    view.settings = view.base = { ...defaults, framePitch: 7, audioPad: 31, routes: { wind: 2 } }
    view.theme = name => updateWindowStyle(view.style, { ...view.base, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    view.addEventListener('map-lfo', ({ detail }) => view.maps.push(detail))
    document.body.append(view)
  })
  const host = page.locator('#post-test')
  const face = host.locator('scene-exe, julia-fracter')
  const scope = face.locator('post-display,orbit-display')
  const power = face.getByRole('switch')
  const program = face.locator('header face-picker')
  const mode = face.locator('face-picker[setting="demo"]')
  const button = name => face.getByRole('button', { name, exact: true })
  const glass = scope.locator('.glass')
  const metrics = []
  const get = key => host.evaluate((el, key) => el.base[key], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const frame = async () => host.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
  })
  const settled = async () => {
    await frame()
    await page.waitForFunction(el => !!(el.frame || el.rough) && !el.pending, await scope.elementHandle())
  }
  const sample = () => face.locator('canvas.sample, orbit-display canvas').evaluate(el => el.toDataURL())
  const edit = async (label, value) => {
    await button('Edit value · ' + label).click()
    const input = face.getByLabel('Exact value · ' + label)
    await input.fill(String(value))
    await input.press('Enter')
  }
  const checkAxes = async orbit => {
    const [horizontal, vertical] = orbit ? ['juliaX', 'juliaY'] : ['demoScale', 'demoRate']
    await host.evaluate(el => { el.previous = el.base; el.holds = [] })
    const held = () => glass.evaluate(el => el.hasAttribute('data-manual-hold'))
    await glass.focus()
    await page.keyboard.down('ArrowRight')
    try {
      assert.equal(await held(), true)
      assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1))), [horizontal])
    } finally {
      await page.keyboard.up('ArrowRight')
    }
    assert.equal(await held(), false)
    await glass.scrollIntoViewIfNeeded()
    const box = await glass.boundingBox()
    const move = (dx, dy = 0) => page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy)
    const replace = (key, value) => host.evaluate((el, { key, value }) => {
      el.settings = el.base = { ...el.base, [key]: value }
    }, { key, value })
    await move(0)
    await page.mouse.down()
    try {
      await move(12)
      assert.equal(await held(), true)
      await replace(vertical, .6123)
      await move(26)
      assert.equal(await get(vertical), .6123, 'a horizontal drag leaves a later vertical edit alone')
      assert.deepEqual(await host.evaluate(el => el.holds), [horizontal, horizontal, horizontal])
      await move(26, -12)
      assert.notEqual(await get(vertical), .6123)
      await replace(horizontal, .911)
      await page.keyboard.press('Escape')
      assert.equal(await get(horizontal), .911, 'cancel preserves the newer horizontal edit')
      assert.equal(await get(vertical), .6123, 'cancel returns to the value before the first vertical move')
      assert.equal(await held(), false)
    } finally {
      await page.mouse.up()
    }
    await move(0)
    await page.mouse.down()
    try {
      await move(14)
      assert.equal(await held(), true)
      const count = await writes()
      await host.evaluate(el => { el.owner = {} })
      await frame()
      assert.equal(await held(), false)
      assert.ok(await face.locator('.knob flow-slider').evaluateAll(dials =>
        dials.length && dials.every(dial => dial.scene === document.getElementById('post-test').owner)),
      'cached dials and the pad follow the same visit')
      await move(35)
      assert.equal(await writes(), count, 'the old drag cannot write through a scene change')
    } finally {
      await page.mouse.up()
    }
    await host.evaluate(el => { el.settings = el.base = el.previous })
    await settled()
  }
  const exercise = async orbit => {
    const key = orbit ? 'orbitX' : 'demoScale'
    const strength = orbit ? 'julia' : 'demoMix'
    const bypass = orbit ? 'juliaBypass' : 'demoBypass'
    const title = orbit ? 'Real' : 'Phase speed'
    const count = await writes()
    const picker = program.getByRole('combobox')
    await picker.press('ArrowDown')
    await picker.press('Escape')
    assert.equal(await writes(), count)
    const state = await host.evaluate((el, key) => el.pins.includes(key), orbit ? 'juliaX' : 'demoRate')
    await button((state ? 'Unpin ' : 'Pin ') + title).click()
    await button((state ? 'Pin ' : 'Unpin ') + title).click()
    await button(orbit ? 'LFO C · Real' : 'LFO A · Phase speed').click()
    await toggleSidechain(button(orbit ? 'Sidechain · Orbit light' : 'Sidechain · Radial folds'))
    const maps = await host.evaluate(el => el.maps.slice(-2))
    assert.deepEqual(maps, orbit
      ? [{ key: 'juliaX', bit: 4 }, { key: 'orbitLight', bit: 16 }]
      : [{ key: 'demoRate', bit: 1 }, { key: 'demoFolds', bit: 16 }])
    assert.equal(await writes(), count)
    const mix = await get(strength)
    const titleBefore = await picker.textContent()
    await power.press('Space')
    assert.equal(await get(bypass), true)
    assert.equal(await get(strength), mix)
    assert.equal(await picker.textContent(), titleBefore)
    if (!orbit) {
      await settled()
      const counts = await face.evaluate(async panel => {
        const display = panel.shadowRoot.querySelector('post-display')
        const context = display.shadowRoot.querySelector('canvas.sample').getContext('2d')
        const put = context.putImageData
        const saved = panel.live
        let draws = 0
        context.putImageData = function (...args) { draws++; put.apply(this, args) }
        try {
          // Register the next LFO tick before Lit flushes each sample.
          // Cancel-and-requeue starves the preview until the sweep ends.
          for (let i = 0; i < 8; i++) {
            panel.live = { ...saved, demoScale: 1 + i / 10 }
            await new Promise(requestAnimationFrame)
          }
          await new Promise(requestAnimationFrame)
          const moving = draws
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
          return { moving, idle: draws - moving }
        } finally {
          context.putImageData = put
          panel.live = saved
        }
      })
      assert.ok(counts.moving >= 6 && counts.moving <= 8, JSON.stringify(counts))
      assert.equal(counts.idle, 0)
    }
    await power.click()
    assert.equal(await get(bypass), false)
    await settled()
    await checkAxes(orbit)
    if (orbit) {
      // Shape changes the constant, Pan moves the rotated viewing plane.
      const baseline = await sample()
      const x = await get('juliaX'), y = await get('juliaY')
      const centre = await get('orbitX')
      await glass.press('ArrowRight')
      await settled()
      assert.equal(await get('juliaX'), x + .01)
      assert.equal(await get('orbitX'), centre)
      const nudged = await sample()
      assert.notEqual(nudged, baseline)
      const grip = await glass.boundingBox()
      await page.mouse.move(grip.x + 35, grip.y + 50)
      await page.mouse.down()
      await page.mouse.move(grip.x + 65, grip.y + 35, { steps: 4 })
      assert.ok(await get('juliaX') > x + .01)
      assert.ok(await get('juliaY') > y)
      await settled()
      assert.notEqual(await sample(), nudged, 'shape should redraw before release')
      await page.keyboard.press('Escape')
      await page.mouse.up()
      assert.equal(await get('juliaX'), x + .01)
      assert.equal(await get('juliaY'), y)
      await settled()
      assert.equal(await sample(), nudged, 'Escape should restore the original field')
      const count = await writes()
      await scope.getByRole('radio', { name: 'Pan' }).check()
      assert.equal(await writes(), count)
    }
    const before = await sample()
    const was = await get(key)
    await glass.press('ArrowRight')
    const now = await get(key)
    assert.ok(orbit ? now < was : now > was)
    const rect = await glass.boundingBox()
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 25, y - 12, { steps: 4 })
    await page.mouse.up()
    assert.notEqual(await get(key), now)
    await settled()
    assert.ok((await sample()) !== before, 'Editing the display left its sample unchanged')
    await edit(title, orbit ? -.75 : -.76)
    assert.equal(await get(orbit ? 'juliaX' : 'demoRate'), orbit ? -.75 : -.76)
    const updates = await face.evaluate(async (panel, orbit) => {
      const saved = panel.live
      let count = 0
      const hook = { hostUpdated() { count++ } }
      panel.addController(hook)
      const set = async patch => {
        panel.live = { ...panel.live, ...patch }
        await panel.updateComplete
        return count
      }
      const unrelated = await set({ audioPad: 32 })
      const relevant = await set(orbit ? { juliaX: -.244 } : { demoRate: 1.43 })
      const label = panel.shadowRoot.querySelector('.knob output')?.textContent
      panel.removeController(hook)
      panel.live = saved
      await panel.updateComplete
      return { unrelated, relevant, label }
    }, orbit)
    assert.equal(updates.unrelated, 0)
    assert.equal(updates.relevant, 1)
    assert.match(updates.label, orbit ? /Live -0.244/ : /Live 1.43/)
    const previous = await host.evaluate(el => el.starts)
    const stream = async (starts, stops) => page.waitForFunction(({ starts, stops }) => {
      const el = document.querySelector('#post-test')
      return el.starts === starts && el.stops === stops
    }, { starts: previous + starts, stops: previous + stops }, { timeout: 4000 })
    await host.evaluate(el => { el.watchVideo = el.attach })
    if (orbit) {
      await frame()
      assert.equal(await host.evaluate(el => el.starts), previous, 'orbit must not mirror the stage')
      assert.equal(await scope.locator('canvas').count(), 1)
      await settled()
      const field = await sample()
      await host.evaluate(el => { el.time += 10 })
      await page.waitForFunction(({ el, field }) => el.shadowRoot.querySelector('canvas').toDataURL() !== field,
        { el: await scope.elementHandle(), field })
      const pictures = await scope.evaluate(async el => {
        const host = document.querySelector('#post-test'), read = host.readTime
        const pen = el.shadowRoot.querySelector('canvas').getContext('2d'), put = pen.putImageData
        let count = 0
        pen.putImageData = function (...args) { count++; put.apply(this, args) }
        host.readTime = () => host.time + performance.now() / 1000
        await new Promise(done => setTimeout(done, 700))
        host.readTime = read
        pen.putImageData = put
        return count
      })
      assert.ok(pictures >= 2, 'the plane stopped turning')
      await host.evaluate(el => { el.style.display = 'none' })
      await page.waitForFunction(el => !el.visible && !el.tick && !el.pending && !el.painter.worker, await scope.elementHandle())
      await host.evaluate(el => { el.style.display = 'block'; el.watchVideo = undefined })
    } else {
      await stream(1, 0)
      assert.equal(await scope.locator('.stage').isVisible(), true)
      assert.deepEqual(await host.evaluate(el => [el.output.width, el.output.height]), [640, 360])
      await glass.press('ArrowDown')
      await frame()
      await face.evaluate(async (panel, strength) => {
        const live = panel.live
        panel.live = { ...live, [strength]: 0, routes: { ...live.routes, [strength]: 1 } }
        await panel.updateComplete
        await new Promise(requestAnimationFrame)
        panel.live = live
        await panel.updateComplete
      }, strength)
      await stream(1, 0)
      await host.evaluate(el => { el.style.display = 'none' })
      await stream(1, 1)
      await host.evaluate(el => { el.style.display = 'block' })
      await stream(2, 1)
      await power.click()
      await stream(2, 2)
      await power.click()
      await stream(3, 2)
      await host.evaluate(el => { el.watchVideo = undefined })
      await stream(3, 3)
    }
    await settled()
    const missing = await host.evaluate(async el => {
      const missing = []
      for (const key of window.model.instruments[el.app].keys) {
        if (!window.model.legacyColorKey(key) && !await window.model.revealSetting(el, key)) missing.push(key)
      }
      const panel = el.shadowRoot.querySelector('scene-exe,julia-fracter')
      for (const detail of panel.shadowRoot.querySelectorAll('settings-details')) detail.removeAttribute('open')
      el.scrollTop = 0
      return missing
    })
    assert.deepEqual(missing, [])
    assert.equal(await get('framePitch'), 7)
    assert.equal(await get('audioPad'), 31)
    assert.deepEqual(await get('routes'), { wind: 2 })
  }
  const sheet = async (name, width) => {
    await page.setViewportSize({ width: Math.max(width, 320), height: 838 })
    await host.evaluate((el, width) => {
      el.style.width = width + 'px'
      el.scrollTop = 0
      el.theme(width < 650 ? 'Atari ST' : 'Lagoon')
    }, width)
    await settled()
    const info = await face.evaluate(el => {
      const roots = [el.shadowRoot, ...Array.from(el.shadowRoot.querySelectorAll(
        'flow-slider,face-picker,device-power,post-display,orbit-display'), f => f.shadowRoot)]
      const over = roots.flatMap(root => Array.from(root.querySelectorAll(
        'article,header,.glasses,.glass,figcaption,.knobs,.knob,h2,.letters,label,.row,precise-value,section'),
        node => [node.localName, node.className, node.scrollWidth - node.clientWidth, node.textContent.trim().slice(0, 18)])
      ).filter(row => row[2] > 2)
      return { width: el.clientWidth, height: el.scrollHeight, spill: el.scrollWidth - el.clientWidth, over }
    })
    metrics.push({ name, ...info })
    if (!slates) return
    console.log(name, JSON.stringify(info))
    await host.evaluate(el => { el.style.maxHeight = 'none' })
    await face.screenshot({ path: '.cache/' + name + '-' + width + '.png', animations: 'disabled' })
    await host.evaluate(el => { el.style.maxHeight = '100dvh' })
  }
  const select = async (target, name, photo) => {
    const trigger = target.getByRole('combobox')
    const count = await writes()
    await trigger.click()
    const option = target.getByRole('option', { name, exact: true })
    assert.equal(await option.locator('.still').count(), 1)
    await option.hover()
    await frame()
    if (slates && photo) await page.screenshot({ path: '.cache/' + photo + '.png' })
    assert.equal(await writes(), count)
    await option.click()
    await frame()
  }
  try {
    await scope.waitFor()
    await page.waitForFunction(el => !!el.frame, await scope.elementHandle())
    await sheet('demo-off', 900)
    await select(mode, 'Tunnel', 'demo-choice')
    await sheet('demo-tunnel', 900)
    await select(program, 'Glass rosette', 'demo-menu')
    for (const width of [900, 780, 650, 390, 270, 245]) await sheet('scene', width)
    await sheet('scene', 900)
    await exercise(false)
    await sheet('scene-edited', 390)
    await select(mode, 'Copper bars', 'demo-phone')
    await sheet('bars', 390)
    await power.click()
    assert.equal(await get('demoBypass'), true)
    await host.evaluate(el => { el.app = 'julia' })
    await sheet('julia-off', 900)
    await select(program, 'Peacock tail', 'julia-menu')
    for (const width of [900, 780, 650, 390, 270, 245]) await sheet('fracter', width)
    await sheet('fracter', 900)
    await exercise(true)
    await sheet('fracter-edited', 390)
    await select(program, 'Seahorse', 'julia-phone')
    await sheet('seahorse', 390)
    assert.ok(await scope.getByRole('radio', { name: 'Shape' }).isDisabled())
    assert.ok(await scope.getByRole('radio', { name: 'Pan' }).isChecked())
    const folders = await page.evaluate(async () => {
      const { defaults, explore, readFolder } = window.model
      const explorer = explore({ ...defaults, demo: 'Tunnel', julia: .71, detailGain: .7 })
      const opened = []
      explorer.addEventListener('open-instrument', e => opened.push(e.detail))
      document.body.append(explorer)
      try {
        for (const root of await readFolder(explorer, 'Render')) for (const button of root.querySelectorAll('button.replay')) {
          if (/Open SCENE.EXE|Open JUL1A FRACTER/.test(button.textContent ?? '')) button.click()
        }
        const [quick] = await readFolder(explorer, '~scene')
        const fields = [...quick.querySelectorAll('flow-slider,flow-select')].map(el => el.field || el.param)
        return { opened, fields }
      } finally { explorer.remove() }
    })
    assert.deepEqual(folders.opened, ['demo', 'julia'])
    for (const field of ['demo', 'julia', 'detailGain']) assert.ok(folders.fields.includes(field), field)
    assert.deepEqual(metrics.filter(m => m.spill > 1 || m.over.length), [])
  } finally {
    await host.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}

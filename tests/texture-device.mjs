import { openSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkTextureDevice(page) {
  await page.evaluate(() => {
    const { defaults, applyPatch, editMapping, palette, updateWindowStyle } = window.model
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'textures', standalone: true, playing: false, id: 'texture-test' })
    view.style.cssText = 'display:block;position:absolute;top:0;left:0;width:900px;z-index:500'
    view.theme = name => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.base = view.settings = { ...defaults, gravity: 6.7, brushKnife: .23 }
    view.events = []
    for (const name of ['tune', 'map-lfo', 'route-amount', 'get-audio', 'toggle-audio']) {
      view.addEventListener(name, ({ detail }) => {
        view.events.push([name, detail])
        if (name === 'map-lfo') {
          const { key, bit } = detail
          const routes = {...view.base.routes, [key]:(view.base.routes[key] ?? 0) ^ bit}
          view.settings = view.base = {...view.base, routes}
        } else if (name === 'route-amount') {
          view.settings = view.base = {...view.base, ...editMapping(view.base, detail)}
        } else if (name === 'tune') {
          view.settings = view.base = applyPatch(view.base, detail)
        }
      })
    }
    document.body.append(view)
  })
  const host = page.locator('#texture-test')
  const editor = host.locator('texture-studio')
  const button = name => editor.getByRole('button', {name, exact:true})
  const slider = name => editor.getByRole('slider', {name, exact:true})
  const choose = name => editor.getByRole('combobox', {name, exact:true})
  const mode = choose('Texture mode')
  const preset = choose('Texture preset')
  const pick = async id => {
    await mode.click()
    await editor.getByRole('option', { name: id, exact: true }).click()
  }
  const read = key => host.evaluate((el, key) => el.base[key], key)
  const draws = () => editor.locator('texture-sample canvas').evaluateAll(nodes => nodes.map(canvas => canvas.toDataURL()))
  const state = () => host.evaluate(el => el.events.length)
  try {
    await mode.waitFor()
    assert.equal(await state(), 0)
    assert.equal(await editor.locator('button[aria-label^="Apply"]').count(), 0)
    assert.equal(await editor.locator('texture-sample').count(), 2)
    for (const key of ['look','textureScale','surfaceHue','microDetail']) {
      const focus = await host.evaluate(async (el, key) => {
        if (!await window.model.revealSetting(el, key)) return
        const field = el.shadowRoot.querySelector('texture-studio').shadowRoot.activeElement
        return field.param ?? field.setting
      }, key)
      assert.equal(focus, key)
    }
    assert.equal(await state(), 0, 'Focus must leave the scene alone')
    const original = await draws()
    const profile = editor.getByRole('group', {name:'Surface profile'})
    const pad = await profile.boundingBox()
    const x = pad.x + pad.width * .65, y = pad.y + pad.height * .72
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.equal(await state(), 0, 'Grab away from the crosshair must not snap to the press')
    await page.mouse.move(x + .1 * pad.width, y - .12 * pad.height)
    assert.equal(await read('textureScale'), 1.3)
    assert.ok(await read('relief') > 1.2)
    await page.mouse.move(x + pad.width, y - pad.height * .7)
    await page.mouse.up()
    assert.equal(await read('textureScale'), 3)
    assert.equal(await read('relief'), 2)
    await profile.dblclick()
    assert.equal(await read('textureScale'), 1)
    assert.equal(await read('relief'), 1)
    await profile.press('ArrowLeft')
    await profile.press('ArrowUp')
    assert.equal(await read('textureScale'), .95)
    assert.equal(await read('relief'), 1.01)
    await profile.press('Home')
    await host.evaluate(el => {
      const peer = document.createElement('instrument-view')
      Object.assign(peer, { id: 'texture-peer', app: el.app, base: el.base, settings: el.settings,
        standalone: true, playing: false, owner: el.owner })
      peer.style.cssText = 'display:block;position:fixed;top:0;right:0;width:420px;max-height:100dvh;overflow:auto'
      peer.addEventListener('tune', ({ detail }) => el.dispatchEvent(new CustomEvent('tune', { detail })))
      el.sync = () => { peer.base = peer.settings = el.base }
      el.addEventListener('tune', el.sync)
      document.body.append(peer)
    })
    const peer = page.locator('#texture-peer')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await peer.getByRole('slider', { name: 'Surface relief', exact: true }).press('ArrowRight')
    assert.equal(await read('relief'), 1.01)
    await page.mouse.move(x + .1 * pad.width, y)
    assert.deepEqual(await host.evaluate(el => el.events.at(-1)), ['tune', { textureScale: 1.3 }])
    assert.deepEqual(await peer.evaluate(el => [el.base.textureScale, el.base.relief]), [1.3, 1.01])
    await host.evaluate(el => { el.removeEventListener('tune', el.sync); delete el.sync })
    await peer.evaluate(el => el.remove())
    const beforeCut = await state()
    await host.evaluate(el => { el.owner = {} })
    await page.mouse.move(x - .15 * pad.width, y + .1 * pad.height)
    await page.mouse.up()
    assert.equal(await state(), beforeCut, 'the old sample cannot edit another visit')
    await profile.focus()
    await page.keyboard.down('ArrowRight')
    await host.evaluate(el => { el.owner = {} })
    const beforeRepeat = await state()
    await page.keyboard.down('ArrowRight')
    await page.keyboard.up('ArrowRight')
    assert.equal(await state(), beforeRepeat, 'an auto-repeating key cannot edit another visit')
    await profile.press('Home')
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - .1 * pad.height)
    assert.ok(await read('relief') > 1)
    assert.deepEqual(await host.evaluate(el => Object.keys(el.events.at(-1)[1])), ['relief'])
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual([await read('textureScale'), await read('relief')], [1, 1])
    // A second pointer cannot cancel a drag. Escape gives back just the
    // axis the first pointer still owns.
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + .1 * pad.width, y - .1 * pad.height)
    await profile.dispatchEvent('pointercancel', { pointerId: 79, pointerType: 'pen' })
    assert.equal(await profile.getAttribute('data-manual-hold'), '')
    await host.evaluate(el => { el.base = el.settings = { ...el.base, relief: 1.6 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('textureScale'), 1)
    assert.equal(await read('relief'), 1.6)
    assert.equal(await profile.getAttribute('data-manual-hold'), null)
    await profile.press('Home')
    // A temporarily collapsed profile has no pixel scale.
    const empty = await state()
    await profile.evaluate(el => { el.getBoundingClientRect = () => new DOMRect() })
    try {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 10, y - 10)
      await page.mouse.up()
    } finally {
      await profile.evaluate(el => { delete el.getBoundingClientRect })
    }
    assert.equal(await state(), empty)
    const scale = slider('Texture scale')
    const exactScale = editor.getByLabel('Exact value · Texture scale', { exact: true })
    const typeScale = async () => {
      await button('Edit value · Texture scale').click()
      await exactScale.fill('2')
      const box = await scale.boundingBox()
      return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) }
    }
    const client = await page.context().newCDPSession(page)
    try {
      const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
      await touch('touchStart', [{ x, y }])
      assert.equal(await read('textureScale'), 1)
      await touch('touchMove', [{ x: x - 25, y: y - 30 }])
      await touch('touchEnd', [])
      assert.ok(await read('textureScale') < 1)
      assert.ok(await read('relief') > 1)
      await profile.press('Home')
      // In a scrolling panel the turn begins on the first sideways move.
      await scale.evaluate(el => el.style.setProperty('--dial-touch', 'pan-y'))
      const point = await typeScale()
      await touch('touchStart', [point])
      assert.equal(await read('textureScale'), 1)
      assert.equal(await exactScale.getAttribute('data-manual-hold'), '')
      await touch('touchMove', [{ x: point.x + 32, y: point.y }])
      await touch('touchEnd', [])
      assert.ok(await read('textureScale') > 2, 'the first turn must survive the deferred blur')
      await profile.press('Home')
    } finally {
      await scale.evaluate(el => el.style.removeProperty('--dial-touch'))
      await client.detach()
    }
    const beforeTurn = await state()
    const point = await typeScale()
    await scale.click({ modifiers: ['Control'] })
    await scale.dispatchEvent('pointerdown', { pointerId: 89, pointerType: 'touch', isPrimary: false })
    await scale.evaluate(el => {
      el.disabled = true
      el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 90, isPrimary: true }))
      el.disabled = false
    })
    assert.equal(await state(), beforeTurn)
    assert.equal(await exactScale.getAttribute('data-manual-hold'), '')
    assert.equal(await scale.getAttribute('data-manual-hold'), null)
    await page.mouse.move(point.x, point.y)
    await page.mouse.down()
    assert.equal(await scale.inputValue(), '2')
    await page.mouse.move(point.x, point.y - 13)
    assert.notEqual((await draws())[0], original[0])
    await page.mouse.up()
    assert.deepEqual(await host.evaluate((el, at) => el.events.slice(at), beforeTurn), [
      ['tune', { textureScale: 2 }], ['tune', { textureScale: 2.25 }],
    ], 'commit the typed origin once and turn from there')
    await scale.dblclick()
    assert.equal(await read('textureScale'), 1)
    await slider('Surface relief').press('ArrowRight')
    assert.equal(await read('relief'), 1.01)
    await slider('Surface relief').dblclick()
    await button('Edit value · Material hue').click()
    const exact = editor.getByLabel('Exact value · Material hue', {exact:true})
    await exact.fill('127')
    await exact.press('Enter')
    assert.equal(await read('surfaceHue'), 127)
    assert.notEqual((await draws())[1], original[1])
    await slider('Material hue').dblclick()
    assert.ok((await draws()).every((drawing, i) => drawing === original[i]))
    await button('Pin Texture scale').click()
    await button('Unpin Texture scale').click()
    await button('LFO A · Texture scale').click()
    const sc = await openSidechain(button('Sidechain · Texture scale'), 'textureScale', 'ArrowDown')
    assert.equal((await read('routes')).textureScale, 1)
    await sc.getByRole('button', { name: 'Scene', exact: true }).click()
    assert.equal((await read('routes')).textureScale, 1)
    await sc.locator('button[data-lane="8"]').click()
    await sc.locator('route-amount').waitFor()
    assert.equal((await read('routes')).textureScale, 17)
    await sc.locator('route-amount').getByRole('slider').press('Escape')
    await sc.waitFor({ state: 'hidden' })
    const location = await scale.boundingBox()
    await host.evaluate(el => { el.settings = { ...el.base, textureScale: 1.75 } })
    assert.equal(await scale.inputValue(), '1')
    assert.deepEqual(await scale.boundingBox(), location)
    assert.match(await editor.getByLabel('Live Texture scale').innerText(), /1\.75/)
    assert.notEqual((await draws())[0], original[0])
    await host.evaluate(el => { el.settings = el.base })

    const all = new Set()
    const options = await editor.locator('face-picker').evaluate(el => el.options.map(item => item.id))
    await mode.click()
    await mode.press('End')
    assert.equal(await editor.locator('[role=option] .still').count(), 18)
    assert.equal(await editor.locator('app-preview .still').getAttribute('data-mode'), 'Film')
    await page.screenshot({ path: '.cache/texture-examples.png' })
    await mode.press('Escape')
    assert.equal(await read('look'), 'Ultra photorealistic')
    for (const look of options) {
      await pick(look)
      const fields = await editor.locator('flow-slider').evaluateAll(sliders => sliders.map(el => el.param))
      assert.equal(new Set(fields).size, fields.length)
      for (const key of fields) all.add(key)
      assert.equal(await editor.locator('button[data-bit]').count(), 5 * fields.length, `${look} routes`)
      assert.equal(fields.includes('celEra'), look === 'Anime')
      assert.equal(fields.includes('blockSize'), look === 'Voxel')
    }
    const catalog = await page.evaluate(() => window.model.instruments.textures.keys)
    assert.deepEqual([...all, 'look'].sort(), [...catalog].sort())
    await preset.selectOption('Risograph')
    assert.equal(await mode.innerText(), 'Comic ink')
    assert.equal(await read('misprint'), 3)
    const count = await state()
    await preset.selectOption('Risograph')
    assert.equal(await state(), count)
    await slider('Plate offset').press('ArrowUp')
    assert.equal(await preset.inputValue(), '')
    await slider('Halftone').press('Home')
    assert.equal(await slider('Dot spacing').count(), 0)
    await slider('Halftone').press('End')
    assert.equal(await slider('Dot spacing').count(), 1)
    await preset.selectOption('Midnight cel')
    assert.equal(await mode.innerText(), 'Anime')
    assert.equal(await read('celEra'), 100)
    await pick('Comic ink')
    assert.equal(await read('misprint'), 3.1)
    assert.equal(await read('brushKnife'), .23)
    assert.equal(await read('gravity'), 6.7)
    assert.equal((await read('routes')).textureScale, 17)

    for (const width of [900, 890, 880, 765, 761, 656, 650, 555, 468, 446, 390, 341, 320, 270, 245]) {
      const result = await host.evaluate(async (view, width) => {
        view.style.width = `${width}px`
        view.theme(width <= 650 ? 'Windows 3.11' : 'Lagoon')
        const panel = view.shadowRoot.querySelector('texture-studio')
        const root = panel.shadowRoot
        const failures = []
        let height = 0
        const bed = view.base.bed
        const looks = ['Ultra photorealistic','Photorealistic','Elden Ring','PlayStation','Voxel','Pulse','Anime','Comic ink','N64']
        for (const look of looks) {
          view.settings = view.base = { ...view.base, look, bed: look === 'Photorealistic' ? 'Glacial ice' : bed }
          await view.updateComplete
          await panel.updateComplete
          const dials = [...root.querySelectorAll('flow-slider')]
          await Promise.all(dials.map(dial => dial.updateComplete))
          for (const el of [panel, ...root.querySelectorAll('article,header,section,figure,flow-slider,.dial,.controls')]) {
            if (el.scrollWidth > el.clientWidth + 1) failures.push(`${look} overflow ${el.param ?? el.localName}`)
          }
          for (const dial of dials) {
            const knob = dial.shadowRoot.querySelector('[part=knob]').getBoundingClientRect()
            const pin = dial.querySelector('.pin').getBoundingClientRect()
            if (pin.left < knob.right) failures.push(`${look} pin ${dial.param}`)
          }
          if (look === 'Ultra photorealistic' || look === 'Pulse') height = Math.max(height, panel.offsetHeight)
        }
        return { failures, height }
      }, width)
      assert.deepEqual(result.failures, [], `${width}px`)
      if (width === 900) assert.ok(result.height <= 620, `${result.height}px`)
    }

    await host.evaluate(el => {
      el.counts = { start:0, stop:0 }
      el.watchVideo = () => {
        el.counts.start++
        return () => { el.counts.stop++ }
      }
    })
    await editor.getByRole('img', {name:'Rendered scene'}).waitFor()
    await pick('N64')
    await slider('Texture grid').press('End')
    assert.equal(await read('n64Size'), 128)
    assert.deepEqual(await host.evaluate(el => el.counts), {start:1, stop:0})
    const reference = editor.getByRole('button', { name: 'Ochre reference' })
    await reference.click()
    await editor.getByRole('img', {name:'Shaded material sample'}).waitFor()
    assert.deepEqual(await host.evaluate(el => el.counts), {start:1, stop:1})
    await reference.click()
    await editor.getByRole('img', {name:'Rendered scene'}).waitFor()
    assert.equal(await read('n64Size'), 128)
    await host.evaluate(el => { el.watchVideo = undefined })
    await editor.getByRole('img', {name:'Shaded material sample'}).waitFor()
    assert.deepEqual(await host.evaluate(el => el.counts), {start:2, stop:2})
    assert.equal(await host.evaluate(el => el.events.some(([name]) => name.includes('audio'))), false)
    console.log('Textures modes, presets, input, routing, preview and responsive layout passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}

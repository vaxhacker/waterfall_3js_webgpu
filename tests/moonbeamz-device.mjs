import assert from 'node:assert/strict'

const night = {
  orreryEnabled: false, moon: 5, moonX: -14, moonY: 22, moonLight: 8, moonPhase: 0, moonSpeed: 0, worldSunHeight: 0,
  mist: 40, bowGain: 1, moonShafts: 100,
}

/** The small parts on their own, with no instrument around them. */
async function checkParts(page) {
  await page.evaluate(() => {
    const box = document.createElement('div')
    box.id = 'moon-parts'
    box.style.cssText = 'position:fixed;left:0;top:0;width:320px;height:320px;z-index:600;background:#222'
    box.events = []
    for (const name of ['pick', 'adjust', 'open-apps', 'open-section', 'tune'])
      box.addEventListener(name, e => box.events.push([name, e.detail]))
    const lamps = Object.assign(document.createElement('status-lamps'), {
      label: 'Effects', hint: 'Go to it.',
      lamps: [
        { id: 'a', label: 'First', state: 'lit', text: '2×' }, { id: 'b', label: 'Second', state: 'held', text: 'No mist' },
        { id: 'c', label: 'Third', state: 'off', text: 'Off' },
      ],
    })
    const picture = document.createElement('div')
    picture.style.cssText = 'position:relative;width:200px;height:100px'
    picture.append(Object.assign(document.createElement('picture-dial'), {
      width: 400, height: 200,
      spec: { id: 'x', label: 'Reach', value: 1, min: 0, max: 4, step: .5, text: '1.0×', hint: 'Pull it.', at: [100, 100], along: [40, 0] },
    }))
    const readouts = ['mist', 'bowGain'].map(field => Object.assign(document.createElement('linked-readout'), { field, label: field, value: '12%' }))
    box.append(lamps, picture, ...readouts)
    document.body.append(box)
  })
  const box = page.locator('#moon-parts')
  const drain = () => box.evaluate(el => el.events.splice(0))
  try {
    assert.deepEqual(await box.getByRole('list', { name: 'Effects' }).getByRole('button').allInnerTexts().then(all => all.map(t => t.replace(/\s+/g, ' ').trim())),
      ['First 2×', 'Second No mist', 'Third Off'])
    await box.getByRole('button', { name: 'Second' }).click()
    assert.deepEqual(await drain(), [['pick', 'b']])
    const grip = box.getByRole('slider', { name: 'Reach' })
    assert.equal(await grip.getAttribute('aria-valuetext'), '1.0×')
    const { x, y, width, height } = await grip.boundingBox()
    assert.ok(width >= 44 && height >= 44, 'the grip is large enough for a finger')
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + 40, y + height / 2, { steps: 4 })
    await page.mouse.up()
    assert.deepEqual((await drain()).at(-1), ['adjust', 3])
    await grip.press('ArrowRight')
    assert.equal((await drain()).at(-1)[0], 'adjust')
    await box.locator('linked-readout').first().getByRole('button').click()
    await box.locator('linked-readout').last().getByRole('button').click()
    assert.deepEqual(await drain(), [['open-apps', 'mist'], ['open-section', 'bowGain']])
  } finally {
    await box.evaluate(el => el.remove())
  }
}

export async function checkMoonbeamz(page) {
  await checkParts(page)
  const size = page.viewportSize()
  await page.evaluate(night => {
    const { defaults, applyPatch } = window.model
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'moonbeamz', standalone: true, id: 'moonbeamz-test', playing: false })
    view.style.cssText = 'display:block;position:fixed;top:0;left:0;width:min(1000px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    view.base = view.settings = { ...defaults, ...night }
    view.time = 0
    view.readTime = () => view.time
    view.events = []
    view.apply = patch => { view.settings = view.base = applyPatch(view.base, patch) }
    for (const name of ['tune', 'pin-setting', 'map-lfo', 'open-apps', 'open-section', 'open-instrument', 'pick']) {
      view.addEventListener(name, ({ detail }) => {
        view.events.push([name, detail])
        if (name === 'tune') view.apply(detail)
      })
    }
    document.body.append(view)
  }, night)
  const view = page.locator('#moonbeamz-test')
  const app = view.locator('moonbeamz-studio'), window_ = app.locator('moon-observatory')
  const read = key => view.evaluate((el, k) => el.base[k], key)
  const drain = () => view.evaluate(el => el.events.splice(0))
  const apply = patch => view.evaluate(async (el, changes) => { el.apply(changes); await el.updateComplete }, patch)
  const lamp = id => window_.locator(`[data-lamp=${id}]`)
  const status = () => window_.locator('.status b').innerText()
  const picture = () => window_.locator('canvas').evaluate(canvas => {
    const small = document.createElement('canvas')
    small.width = 64
    small.height = 44
    const c = small.getContext('2d')
    c.drawImage(canvas, 0, 0, 64, 44)
    return [...c.getImageData(0, 0, 64, 44).data]
  })
  const differs = (a, b) => a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0)
  const grip = name => window_.getByRole('slider', { name, exact: true })
  try {
    await window_.locator('canvas').waitFor()
    assert.deepEqual(await drain(), [], 'opening the app wrote to the scene')
    const owned = await page.evaluate(() => window.model.instruments.moonbeamz.keys)
    const sliders = await app.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(n => n.param))
    assert.deepEqual(sliders.sort(), [...owned].sort())

    // The five states of the sky, drawn and named.
    assert.equal(await status(), 'Full moon')
    const full = await picture()
    for (const [patch, name, reason] of [
      [{ moonPhase: 118 }, 'Crescent', ''], [{ moonPhase: 180 }, 'New moon', 'New moon'], [{ moonPhase: 0, moonY: -8 }, 'Below horizon', 'Below horizon'],
      [{ moonY: 22, moon: 0 }, 'No moon', 'No moon'],
    ]) {
      await apply(patch)
      assert.equal(await status(), name)
      assert.ok(differs(await picture(), full) > 3000, name + ' looks like a full moon')
      if (reason) assert.match(await lamp('beams').innerText(), new RegExp(reason))
      assert.equal(await window_.locator('.status control-path').count(), reason ? 1 : 0, name)
    }
    await view.evaluate(el => {
      const { patch } = window.model.orreryPrograms.find(p => p.name === "Copper moon")
      el.apply({ ...patch, moon: 5 })
    })
    if (await read('orreryEnabled')) {
      assert.equal(await status(), 'Lunar eclipse')
      assert.ok(differs(await picture(), full) > 3000)
    }
    await apply(night)
    assert.equal(differs(await picture(), full), 0, 'the same sky draws the same picture')
    await apply({ mist: 0, spray: 0, moonBeamMist: 2, bowMoon: 2 })
    assert.match(await lamp('mist').innerText(), /No mist or spray/)
    assert.match(await lamp('bow').innerText(), /No mist or spray/)
    await apply({ mist: 40, spray: 80 })
    assert.equal(await lamp('mist').getAttribute('data-state'), 'lit')
    await drain()

    // Grips on the picture and the dials below edit the same values.
    for (const [name, key] of [['Moon glow', 'moonCorona'], ['Moon beams', 'moonShafts'], ['Moonlit mist', 'moonBeamMist'], ['Silver glint', 'moonGlint'], ['Moonbow', 'bowMoon']]) {
      const before = await read(key)
      await grip(name).focus()
      await grip(name).press('ArrowRight')
      assert.ok(await read(key) > before, name)
      const events = await drain()
      assert.deepEqual([...new Set(events.flatMap(([type, detail]) => type === 'tune' ? Object.keys(detail) : type))], [key])
    }
    await grip('Silver glint').scrollIntoViewIfNeeded()
    const from = await read('moonGlint'), box = await grip('Silver glint').boundingBox()
    await page.mouse.move(box.x + 22, box.y + 22)
    await page.mouse.down()
    await page.mouse.move(box.x + 82, box.y + 22, { steps: 5 })
    await page.mouse.up()
    assert.ok(await read('moonGlint') > from + .5)
    await drain()
    await lamp('ring').click()
    assert.equal(await app.evaluate(el => el.shadowRoot.activeElement?.param), 'moonRing')
    assert.deepEqual(await drain(), [], 'a lamp only moves the focus')

    // Presets write this app's keys only. Neighbors are links, not editors.
    await app.getByLabel('Moonlight preset', { exact: true }).selectOption({ label: 'Ice ring' })
    const [[, patch]] = await drain()
    for (const key of Object.keys(patch)) assert.ok(owned.includes(key), key)
    assert.equal(await read('moonRing'), 1.4)
    for (const row of await app.locator('linked-readout').all()) {
      assert.equal(await row.getByRole('slider').count(), 0)
      await row.getByRole('button').click()
    }
    const jumps = await drain()
    assert.equal(jumps.length, 8)
    assert.ok(jumps.every(([type, field]) => type.startsWith('open-') && !owned.includes(field)))
    const found = await page.evaluate(async keys => {
      const studio = document.querySelector('#moonbeamz-test').shadowRoot.querySelector('moonbeamz-studio')
      const missed = []
      for (const key of keys) if (!await window.model.revealSetting(studio, key)) missed.push(key)
      return missed
    }, owned)
    assert.deepEqual(found, [])

    // Modulation moves the picture and prints the live value. It stays out
    // of the authored scene.
    await drain()
    const still = await picture()
    await view.evaluate(async el => { el.settings = { ...el.base, moonCorona: 2.5 }; await el.updateComplete })
    await app.getByText('→ 2.5×').waitFor()
    assert.ok(differs(await picture(), still) > 300)
    assert.deepEqual(await drain(), [])
    await apply({})

    for (const width of [1000, 860, 760, 640, 560, 430, 390, 320, 245]) {
      await page.setViewportSize({ width, height: 900 })
      const issues = await app.evaluate(async el => {
        await el.updateComplete
        const nodes = [el, ...el.shadowRoot.querySelectorAll('article,header,section,.pair,.rails,preset-picker,flow-slider,linked-readout,moon-observatory')]
        const inner = [...el.shadowRoot.querySelector('moon-observatory').shadowRoot.querySelectorAll('.bezel,.telemetry,.telemetry div,status-lamps')]
        return [...nodes, ...inner].filter(n => n.scrollWidth > n.clientWidth + 1 && n.clientWidth).map(n => n.param ?? (n.className || n.localName))
      })
      assert.deepEqual(issues, [], 'overflow at ' + width)
    }
    console.log('Moonbeamz sky states, grips, lamps, presets, links, modulation and layout passed')
  } finally {
    await view.evaluate(el => el.remove())
    await page.setViewportSize(size)
  }
}

import assert from 'node:assert/strict'

// Use the real window, chain and history boundary. The app-menu checks
// deliberately isolate their own copy so opening a window is read-only.
export async function checkOctopusHandoff(app, page) {
  const restore = await app.evaluateHandle(el => {
    const { lab, inputScene } = el
    const original = lab.settings
    el.inputScene = {}
    lab.settings = {
      ...original, mist: 40, wind: 0, octopusInput: 50,
      octopus: { source: 'octopusInput', targets: [] },
      routes: { octopusInput: 1 }, depthA: 55, routeRanges: {}, routeAmounts: {},
    }
    el.requestUpdate()
    return async () => {
      if (el.apps.has('octopus')) el.toggleStudio('octopus')
      el.inputScene = inputScene
      lab.settings = original
      el.requestUpdate()
      await el.updateComplete
    }
  })
  try {
    await app.evaluate(el => el.openInstrument('octopus'))
    const studio = app.locator('#octopus octopus-studio')
    const pick = name => studio.locator('.destinations').getByRole('button', { name, exact: true }).click()
    await pick('Mist density')
    await pick('Crosswind')
    await studio.getByRole('button', { name: 'Edit arm 2 · Crosswind' }).click()
    await studio.getByRole('button', { name: 'Reverse', exact: true }).click()
    const input = studio.locator('.source flow-slider input#v')
    const state = () => app.evaluate(async el => {
      await el.updateComplete
      const light = el.shadowRoot.querySelector('manual-indicator')
      await light.updateComplete
      const { lab } = el, s = lab.settings
      return {
        reading: [s.octopusInput, s.mist, s.wind],
        mapped: s.routes.octopusInput,
        held: !!lab.chain.held(s)?.has('octopusInput'),
        lamp: light.shadowRoot.querySelector('output').textContent.trim(),
      }
    })
    assert.deepEqual((await state()).reading, [50, 40, 0])
    await input.focus()
    await page.keyboard.down('End')
    try {
      await page.keyboard.press('Shift')
      const { reading, mapped, held, lamp } = await state()
      assert.equal(reading[0], 100)
      assert.ok(reading[1] > 40 && reading[2] < 0, JSON.stringify(reading))
      assert.ok(held && mapped === 1)
      assert.match(lamp, /Manual hold.*Octopus input/is)
    } finally { await page.keyboard.up('End') }
    const released = await state()
    assert.equal(released.held, false)
    assert.equal(released.lamp, '')
    assert.equal(released.mapped, 1)
    // Apply the same scene edit from outside the closed window.
    await app.evaluate(async el => {
      el.toggleStudio('octopus')
      await el.updateComplete
      el.change({ detail: { octopusInput: 0 } })
    })
    assert.equal(await studio.count(), 0)
    const { reading, mapped } = await state()
    assert.equal(reading[0], 0)
    assert.ok(reading[1] < 40 && reading[2] > 0, JSON.stringify(reading))
    assert.equal(mapped, 1)
  } finally {
    await restore.evaluate(done => done())
    await restore.dispose()
  }
}

// Fixed LFO ranges make each playback sample independent of wall time.
export async function checkOctopusRestore(app, page) {
  const clean = await app.evaluate(el => {
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.explorerOpen = false
    el.lab.sim.paused = true
    return el.lab.json()
  })
  const octopus = { source: 'octopusInput', targets: [
    { key: 'skyPower', low: .25, high: 3, at: 50, home: 1, curve: 2, scale: 'Linear' },
    { key: 'wind', low: 2, high: -2, at: 50, home: 0, curve: 1, scale: 'Linear' },
  ] }
  const drive = value => ({ routeRanges: { octopusInput: { 1: { min: value, max: value, curve: 1, scale: 1 } } } })
  const edit = patch => app.evaluate((el, detail) => el.change({ detail }), patch)
  const open = id => app.evaluate((el, id) => el.openInstrument(id), id)
  const load = scene => app.evaluate((el, json) => el.applyShared(json), scene)
  const studio = app.locator('#octopus octopus-studio')
  const ports = () => studio.evaluate(async el => {
    await el.updateComplete
    return el.shadowRoot.querySelectorAll('.port[data-connected]').length
  })
  const sample = () => app.evaluate(async el => {
    await el.updateComplete
    const { lab } = el, s = lab.settings
    const values = x => [x.octopusInput, x.skyPower, x.wind]
    return { saved: values(s), live: values(lab.live), held: [...(lab.chain.held(s)?.keys() ?? [])] }
  })
  try {
    await edit({ octopus, octopusInput: 50, skyPower: 1, wind: 0, routes: { octopusInput: 1 }, depthA: 100, ...drive(75) })
    const wired = await app.evaluate(el => el.lab.json())
    await open('octopus')
    assert.equal(await ports(), 2)
    await load(clean)
    assert.equal(await ports(), 0, 'a different scene clears both ports in the open editor')
    await app.evaluate(el => el.toggleStudio('octopus'))
    await studio.waitFor({ state: 'detached' })
    await load(wired)
    await open('octopus')
    assert.equal(await ports(), 2)
    assert.deepEqual(await app.evaluate(el => el.lab.settings.octopus), octopus)
    assert.deepEqual(await sample(), { saved: [50, 1, 0], live: [75, 1.5, -1], held: [] })

    await app.evaluate(el => el.toggleStudio('octopus'))
    await open('skybox')
    const brightness = app.locator('#skybox skybox-studio').getByRole('slider', { name: 'Brightness', exact: true })
    await brightness.scrollIntoViewIfNeeded()
    await brightness.focus()
    await page.keyboard.down('ArrowRight')
    let manual
    try {
      const pressed = await sample()
      manual = pressed.saved[1]
      assert.ok(manual > 1 && manual < 3)
      assert.deepEqual(pressed.live, [75, manual, -1])
      await edit(drive(100))
      assert.deepEqual(await sample(), { saved: [50, manual, 0], live: [100, manual, -2], held: ['skyPower'] })
    } finally { await page.keyboard.up('ArrowRight') }
    assert.deepEqual(await sample(), { saved: [50, manual, 0], live: [100, 3, -2], held: [] })
    assert.equal(await app.evaluate(el => el.lab.settings.octopus.targets[0].home), manual)
  } finally {
    await app.evaluate((el, json) => {
      for (const id of ['skybox', 'octopus']) if (el.apps.has(id)) el.toggleStudio(id)
      el.applyText(json, false)
    }, clean)
  }
}

// Both copies have the same macro and Octopus keys. A physical deck keeps
// the hand when the fader swaps the letters under an open editor.
export async function checkOctopusDecks(app, page) {
  const drive = value => ({ routeRanges: { macro1: { 1: { min: value, max: value, curve: 1, scale: 1 } } } })
  const wiring = {
    macro1: 50, octopusInput: 50, skyPower: 1, wind: 0, routes: { macro1: 1 }, routeAmounts: {}, depthA: 100,
    macroMap: Array.from({ length: 8 }, (_, i) => ({
      label: 'Dial ' + i, targets: i ? [] : [{ key: 'octopusInput', low: 0, home: 50, high: 100, at: 50, curve: 1 }],
    })),
    octopus: { source: 'octopusInput', targets: [
      { key: 'skyPower', low: .25, high: 3, at: 50, home: 1, curve: 2, scale: 'Linear' },
      { key: 'wind', low: 2, high: -2, at: 50, home: 0, curve: 1, scale: 'Linear' },
    ] },
    ...drive(75),
  }
  const frame = () => app.evaluate(async el => {
    await el.updateComplete
    const { lab } = el
    return ['A', 'B'].map(side => {
      const slot = lab.crossfader.slot(side)
      const values = s => [s.macro1, s.octopusInput, s.skyPower, s.wind]
      const live = el.mixerSample(slot)
      return { saved: values(slot.settings), live: values(live), held: [...(lab.chain.held(slot.settings)?.keys() ?? [])] }
    })
  })
  const setClock = (side, value) => app.evaluate((el, { side, patch }) =>
    el.tuneMixer(el.lab.crossfader.slot(side), patch), { side, patch: drive(value) })
  await app.evaluate(async (el, detail) => {
    el.explorerOpen = false
    el.lab.sim.paused = true
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.lab.ready = true
    el.choosePreset(1)
    el.change({ detail })
    el.openMix(el.index)
    el.finishMix('keep')
    el.tuneMixer(el.lab.crossfader.slot('B'), structuredClone(detail))
    await el.openInstrument('skybox')
  }, wiring)
  const initial = { saved: [50, 50, 1, 0], live: [75, 75, 1.5, -1], held: [] }
  assert.deepEqual(await frame(), [initial, initial])
  const brightness = app.locator('#skybox skybox-studio').getByRole('slider', { name: 'Brightness', exact: true })
  await brightness.scrollIntoViewIfNeeded()
  await brightness.focus()
  await page.keyboard.down('ArrowRight')
  let manual
  const other = { ...initial, live: [0, 0, .25, 2] }
  try {
    const [active, idle] = await frame()
    assert.deepEqual(idle, initial)
    manual = active.saved[2]
    assert.ok(manual > 1 && manual < 3)
    assert.deepEqual(active.held, ['skyPower'])
    assert.deepEqual(active.live, [75, 75, manual, -1])
    await app.evaluate(el => { el.lab.crossfader.swap(); el.requestUpdate() })
    await setClock('A', 0)
    await setClock('B', 100)
    assert.deepEqual(await frame(), [other, { ...active, live: [100, 100, manual, -2] }])
  } finally { await page.keyboard.up('ArrowRight') }
  assert.deepEqual(await frame(), [other, { saved: [50, 50, manual, 0], live: [100, 100, 3, -2], held: [] }])

  await app.evaluate(el => el.openInstrument('octopus'))
  const dial = app.locator('#octopus .source flow-slider input#v')
  await dial.focus()
  await page.keyboard.down('End')
  try {
    await setClock('B', 25)
    const [idle, active] = await frame()
    assert.deepEqual(idle, other)
    assert.deepEqual(active.held, ['octopusInput'])
    assert.deepEqual(active.live, [25, 100, 3, -2])
  } finally { await page.keyboard.up('End') }
  const [idle, active] = await frame()
  assert.deepEqual(idle, other)
  assert.deepEqual(active.held, [])
  assert.equal(active.live[0], 25)
  assert.ok(active.live[1] < active.saved[1] && active.live[3] > -2, 'the macro drives both arms again')
}

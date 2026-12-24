import { strict as assert } from 'node:assert'

const settle = app => app.evaluate(el => el.updateComplete)

/** A held key repeats. A shortcut that opens, hides or loads acts once. */
async function checkHeldKeys(app, page) {
  const state = () => app.evaluate(el => ({ hidden: el.hiddenUI, popup: el.popup, index: el.index }))
  const hold = async key => {
    await page.keyboard.down(key)
    for (let i = 0; i < 3; i++) await page.keyboard.down(key)
    await page.keyboard.up(key)
    await settle(app)
    return state()
  }
  const start = await state()
  assert.equal((await hold('h')).hidden, true)
  assert.equal((await hold('h')).hidden, false)
  await hold('h')
  assert.deepEqual(await hold('?'), { hidden: false, popup: 'help', index: start.index }, 'Help brings the interface back')
  await app.evaluate(el => el.menu(null))
  await settle(app)
  assert.equal((await hold(']')).index, start.index + 1)
  assert.equal((await hold('[')).index, start.index)
}

/** Space pauses after a click on a button. It presses one reached by Tab. */
async function checkSpace(app, page) {
  const state = () => app.evaluate(el => ({ paused: el.lab.sim.paused, index: el.index, popup: el.popup }))
  const press = async key => {
    await page.keyboard.press(key)
    await settle(app)
    return state()
  }
  await app.getByRole('button', { name: 'Previous preset', exact: true }).click()
  await settle(app)
  const start = await state()
  assert.deepEqual(await press('Space'), { ...start, paused: !start.paused }, 'Space pauses after a click')
  assert.deepEqual(await press('Space'), start)
  await press('Tab')
  await press('Shift+Tab')
  const { paused, index } = await press('Space')
  assert.equal(paused, start.paused, 'Space presses the clicked button once Tab has come back to it')
  assert.notEqual(index, start.index)
  await app.evaluate(el => el.tours.stepScene(1))
  await settle(app)
  await press('Tab')
  assert.deepEqual(await press('Space'), { ...start, popup: 'presets' }, 'Space presses a button reached by Tab')
  await app.evaluate(el => {
    el.menu(null)
    el.tours.stepScene(1)
  })
  await settle(app)
}

/** While the last picture waits for the next scene, the hourglass shows over
 * the water and over the button just pressed. It follows the interface. */
async function checkHourglass(app) {
  const pointers = (waiting, theme) => app.evaluate(async (el, [waiting, theme]) => {
    const before = el.lab.settings
    if (theme) el.lab.settings = { ...before, theme }
    try {
      el.waiting = waiting
      el.requestUpdate()
      await el.updateComplete
      const button = el.shadowRoot.querySelector('button[aria-label="Next preset"]')
      return [button, el.shadowRoot.querySelector('canvas')].map((at) => getComputedStyle(at).cursor)
    } finally {
      el.lab.settings = before
    }
  }, [waiting, theme])
  const rest = await pointers(false)
  assert.match(rest[0], /^url\(.*, pointer$/)
  const glass = await pointers(true)
  const desktop = await pointers(true, 'Windows 95')
  for (const [button, water] of [glass, desktop]) {
    assert.match(button, /^url\("data:image\/svg.*, wait$/)
    assert.equal(water, button)
  }
  assert.notEqual(desktop[0], glass[0], 'each interface has its own hourglass')
  assert.deepEqual(await pointers(false), rest)
}

/** The Probe takes the canvas away from a pour in progress. */
async function checkProbeStopsPour(app, page) {
  const pour = () => app.evaluate(el => ({ at: !!el.lab.sim.pourAt, fingers: el.lab.pointers.size }))
  await app.evaluate(el => {
    const { lab } = el
    el.handoff = { canvas: lab.canvas, tool: lab.tool }
    lab.canvas = { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) }
    lab.tool = 'Pour'
    lab.down(new PointerEvent('pointerdown', { pointerId: 7, clientX: 400, clientY: 300 }))
  })
  try {
    assert.deepEqual(await pour(), { at: true, fingers: 1 })
    await page.keyboard.press('p')
    await settle(app)
    assert.deepEqual(await pour(), { at: false, fingers: 0 }, 'Opening the Probe ends the pour')
    await page.keyboard.press('p')
    await settle(app)
  } finally {
    await app.evaluate(el => {
      Object.assign(el.lab, el.handoff)
      delete el.handoff
    })
  }
}

/** A tour that moves on takes away the field being typed in. */
async function checkInterruptedTyping(app, page) {
  const state = () => app.evaluate(el => ({ hidden: el.hiddenUI, popup: el.popup, index: el.index, paused: el.lab.sim.paused }))
  await app.evaluate(el => el.windows.toggle('macros'))
  await settle(app)
  const macros = app.locator('scene-macros')
  await macros.evaluate(el => {
    el.editing = 0
    return el.updateComplete
  })
  const name = macros.locator('section input[type=text]').first()
  await name.click()
  const start = await state()
  const field = await name.elementHandle()
  await app.evaluate((el, input) => input.addEventListener('input', () => el.tours.stepScene(1), { once: true }), field)
  await page.keyboard.type('mist? his]')
  await settle(app)
  assert.equal(await field.evaluate(el => el.isConnected), false)
  assert.deepEqual(await state(), { ...start, index: start.index + 1 }, 'The rest of the words are not shortcuts')
  await page.waitForTimeout(1100)
  await page.keyboard.press('[')
  await settle(app)
  assert.deepEqual(await state(), start, 'Shortcuts work again after a pause')
  await app.evaluate(el => el.windows.toggle('macros'))
  // Enter ends the typing itself, as when an app saves a name.
  await app.evaluate(el => {
    const input = document.createElement('input')
    input.type = 'text'
    input.addEventListener('keydown', e => { if (e.key === 'Enter') input.remove() })
    el.shadowRoot.append(input)
    input.focus()
  })
  await page.keyboard.type('mist\nh')
  await settle(app)
  assert.equal((await state()).hidden, true, 'A shortcut works right after Enter')
  await page.keyboard.press('h')
  await settle(app)
}

/** Help and the scene library cover every window, Input included. */
async function checkCoveredWindows(app) {
  await app.evaluate(el => {
    el.windows.toggle('input')
    el.windows.toggle('mixer')
  })
  await settle(app)
  const hidden = () => app.evaluate(el => ['input', 'mixer'].map(id => el.shadowRoot.querySelector('studio-window#' + id).hidden))
  assert.deepEqual(await hidden(), [false, false])
  for (const popup of ['help', 'presets']) {
    await app.evaluate((el, name) => el.menu(name), popup)
    await settle(app)
    assert.deepEqual(await hidden(), [true, true], popup)
    await app.evaluate(el => el.menu(null))
    await settle(app)
    assert.deepEqual(await hidden(), [false, false])
  }
  await app.evaluate(el => {
    el.windows.toggle('input')
    el.windows.toggle('mixer')
  })
  await settle(app)
}

/** Choosing an open Input or Mixer in Apps brings it out from behind the library. */
async function checkCoveredLaunch(app) {
  for (const id of ['input', 'mixer']) {
    const launch = () => app.evaluate((el, id) => el.shadowRoot.querySelector('instrument-menu')
      .dispatchEvent(new CustomEvent('open-instrument', { detail: id })), id)
    await launch()
    await settle(app)
    await app.evaluate(el => el.menu('presets'))
    await settle(app)
    await launch()
    await settle(app)
    assert.deepEqual(await app.evaluate((el, id) => [el.popup, el[id + 'Open'], el.shadowRoot.querySelector('studio-window#' + id).hidden], id), [null, true, false], id)
    await app.evaluate((el, id) => el.windows.toggle(id), id)
    await settle(app)
  }
}

/** Windows spread their settings to try a change, and a spread sees only the
 * keys an object holds itself. HEADWORKS must not hide the scene from it. */
async function checkWorksSettings(app) {
  const { before, off, on } = await app.evaluate(async el => {
    const before = el.lab.settings
    const seen = async worksEnabled => {
      el.lab.settings = { ...before, liquidB: 'Methane', liquidMix: 50, worksEnabled }
      el.requestUpdate()
      await el.updateComplete
      const { settings } = el.shadowRoot.querySelector('#hall instrument-view')
      return { keys: Object.keys({ ...settings }).length, bays: { ...settings }.hallBays, works: settings.worksEnabled }
    }
    await el.jumps.toApp('hall')
    try {
      return { before: Object.keys(before).length, off: await seen(false), on: await seen(true) }
    } finally {
      el.lab.settings = before
      el.windows.toggle('hall')
      await el.updateComplete
    }
  })
  assert.deepEqual(off, { keys: before, bays: off.bays, works: false })
  assert.deepEqual(on, { ...off, works: true })
  assert.equal(typeof on.bays, 'number')
}

export async function checkHandoffs(app, page) {
  await checkCoveredWindows(app)
  await checkCoveredLaunch(app)
  await checkWorksSettings(app)
  // The fixture leaves out start-up, which is where the app begins to listen.
  await app.evaluate(el => {
    window.addEventListener('keydown', el.key)
    el.canvas ??= el.shadowRoot.querySelector('canvas')
  })
  try {
    await checkHeldKeys(app, page)
    await checkHourglass(app)
    await checkSpace(app, page)
    await checkProbeStopsPour(app, page)
    await checkInterruptedTyping(app, page)
  } finally {
    await app.evaluate(el => window.removeEventListener('keydown', el.key))
  }
  console.log('Covered windows, settings beside HEADWORKS, held keys, the hourglass and the Probe handoff passed')
}

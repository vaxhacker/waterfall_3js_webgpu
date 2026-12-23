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

/** Help and the scene library cover every window, Input included. */
async function checkCoveredWindows(app) {
  await app.evaluate(el => {
    el.toggleInput()
    el.toggleMixer()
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
    el.toggleInput()
    el.toggleMixer()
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
    await app.evaluate((el, id) => id === 'input' ? el.toggleInput() : el.toggleMixer(), id)
    await settle(app)
  }
}

export async function checkHandoffs(app, page) {
  await checkCoveredWindows(app)
  await checkCoveredLaunch(app)
  // The fixture leaves out start-up, which is where the app begins to listen.
  await app.evaluate(el => {
    window.addEventListener('keydown', el.key)
    el.canvas ??= el.shadowRoot.querySelector('canvas')
  })
  try {
    await checkHeldKeys(app, page)
    await checkProbeStopsPour(app, page)
  } finally {
    await app.evaluate(el => window.removeEventListener('keydown', el.key))
  }
  console.log('Covered windows, held keys and the Probe handoff passed')
}

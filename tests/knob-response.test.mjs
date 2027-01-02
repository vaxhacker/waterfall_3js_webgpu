import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { deskAlias } from './midi/desk-alias.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from '@waterfallsim/studio/ui/knob-response'
    export { KnobPreferences } from '@waterfallmusic/sdk/knob-settings'
    export { fourControls } from '@waterfallmusic/sdk/four-controls'
    export { makeBank, makeConfig } from '@waterfallmusic/sdk/four-model'
  `,
  },
  bundle: true,
  alias: deskAlias,
  write: false,
  format: 'iife',
  globalName: 'controls',
  loader: { '.css': 'text', '.svg': 'text' },
})
const script = new Script(outputFiles[0].text + '\ncontrols')
const point = (clientX, clientY, shiftKey = false) => ({
  clientX,
  clientY,
  shiftKey,
})
const hz = { min: 20, max: 20000, step: 1, unit: 'Hz' }

function desk(t) {
  const dom = new JSDOM('', {
    runScripts: 'outside-only',
    url: 'https://desk.test',
  })
  const { window } = dom
  t.after(() => window.close())
  const api = script.runInContext(dom.getInternalVMContext())
  const root = window.document.createElement('main')
  const nested = root.attachShadow({ mode: 'open' }).appendChild(window.document.createElement('div'))
  const input = nested.attachShadow({ mode: 'open' }).appendChild(window.document.createElement('input'))
  Object.assign(input, {
    type: 'range',
    min: '20',
    max: '20000',
    step: '1',
    value: '1200',
  })
  input.dataset.knobUnit = 'Hz'
  input.dataset.response = 'dial'
  window.document.body.append(root)
  const life = new window.AbortController()
  const settings = new api.KnobPreferences(true)
  api.bindKnobs(root, settings, life.signal)
  return { ...api, window, settings, input, life }
}

test('Four sends only changed shelf values while a pointer crosses its graph', t => {
  const { window, fourControls, makeBank, makeConfig } = desk(t)
  const root = window.document.createElement('div').attachShadow({ mode: 'open' })
  root.innerHTML = '<details id="channel"></details><div id="retro"></div><canvas id="graph"></canvas>'
  const canvas = root.getElementById('graph')
  canvas.setPointerCapture = () => {}
  canvas.getBoundingClientRect = () => ({ x: 0, y: 0, width: 600, height: 300 })
  const bank = makeBank(false), sent = []
  Object.assign(bank[6], { eq: 1, lf: 100, lo: 0 })
  fourControls({ root, bank, cfg: makeConfig(), invalidate() {}, tell() {}, push(i) { sent.push([i, bank[i].lo]) } })
  const at = (clientX, clientY) => ({ pointerId: 4, button: 0, clientX, clientY, preventDefault() {} })
  canvas.onpointerdown(at(140, 150))
  for (let i = 0; i < 100; i++) canvas.onpointermove(at(140 + i, 150))
  assert.deepEqual(sent, [])
  canvas.onpointermove(at(250, 120))
  canvas.onpointermove(at(280, 120.1))
  canvas.onpointermove(at(300, 150))
  assert.deepEqual(sent, [[6, 3], [6, 0]])
})

test('a new desk keeps original handling until chosen, independent of projects and other desks', t => {
  const { settings, input, life, knobTurn, KnobPreferences } = desk(t)
  assert.equal(knobTurn(input, point(0, 0), 1200, hz), undefined)
  settings.choose('Lab Custom')
  const turn = knobTurn(input, point(0, 0), 1200, hz)
  assert.equal(turn(point(35, 0)), undefined)
  assert.equal(Math.round(turn(point(35, -26))), 2394)
  assert.equal(Math.round(turn(point(35, 182, true))), 1200)
  assert.equal(new KnobPreferences(false).response, undefined)
  assert.equal(new KnobPreferences(true).response.travel, 260)
  life.abort()
  assert.equal(knobTurn(input, point(0, 0), 1200, hz), undefined)
})

test('edits, named snapshots and active choice survive switching and reopening', t => {
  const { KnobPreferences, settings, window } = desk(t)
  settings.choose('Balanced')
  settings.edit({ travel: 510, motion: 'twice', slider: 0 })
  settings.choose('Quick')
  settings.choose('Edited')
  assert.equal(settings.response.travel, 510)
  settings.save('  My show  ')
  settings.edit({ travel: 370 })
  settings.save('My show')
  settings.save('Quick')
  settings.choose('My show')
  const reloaded = new KnobPreferences(true)
  assert.equal(reloaded.selected, 'My show')
  assert.equal(reloaded.response.motion, 'twice')
  assert.equal(reloaded.response.slider, 0)
  assert.equal(reloaded.response.travel, 510)
  reloaded.remove('My show')
  assert.equal(new KnobPreferences(true).presets.has('My show'), false)
  reloaded.remove('Quick')
  reloaded.choose('Quick')
  assert.equal(reloaded.response.travel, 190)
  window.localStorage.setItem(
    'waterfallmusic.knobs.v1',
    JSON.stringify({
      selected: 'bad',
      saved: [['bad', { ...reloaded.response, travel: 0 }]],
    }),
  )
  assert.equal(new KnobPreferences(true).response, undefined)
  window.localStorage.setItem('waterfallmusic.knobs.v1', '{')
  assert.equal(new KnobPreferences(true).response, undefined)
})

test('arrows use musical steps, Shift uses the device step, and repeats accelerate', t => {
  const { input, window, settings } = desk(t)
  const key = (mods = {}) =>
    input.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key: 'ArrowUp',
        bubbles: true,
        composed: true,
        cancelable: true,
        ...mods,
      }),
    )
  assert.equal(key(), true)
  settings.choose('Lab Custom')
  assert.equal(key(), false)
  assert.equal(input.valueAsNumber, 1271)
  key({ shiftKey: true })
  assert.equal(input.valueAsNumber, 1272)
  for (let i = 0; i < 4; i++) key({ repeat: true })
  const v = input.valueAsNumber
  key({ repeat: true })
  assert.equal(input.valueAsNumber, Math.round(v * 2 ** (2 / 12)))
  input.removeAttribute('data-response')
  assert.equal(key(), true)
})

test('turns clamp at the ends, reverse immediately, snap at center and cross the circular seam', t => {
  const { input, settings, knobTurn } = desk(t)
  const pan = { min: -100, max: 100, step: 1 }
  settings.choose('Balanced')
  const turn = knobTurn(input, point(0, 0), 0, pan)
  assert.equal(turn(point(4, 1)), 0)
  assert.equal(turn(point(320, 900)), 100)
  assert.equal(turn(point(304, 900)), 90)
  const pickup = knobTurn(input, point(0, 0), 1, pan)
  assert.ok(pickup(point(2, 0)) > 1)
  const fine = knobTurn(input, point(0, 0), 0, pan)
  assert.ok(fine(point(12, 0, true)) > 0)
  assert.ok(fine(point(13, 0)) > 1)
  fine(point(50, 0))
  assert.equal(fine(point(13, 0)), 0)
  settings.choose('Rotary')
  input.getBoundingClientRect = () => ({
    left: -10,
    top: -10,
    width: 20,
    height: 20,
  })
  const cross = knobTurn(input, point(-10, 1), 0, pan)
  assert.equal(cross(point(10, 1)), undefined)
  assert.ok(cross(point(10, 3)) > 0)
  const around = knobTurn(input, point(-10, 1), 0, pan)
  assert.ok(Math.abs(around(point(-10, -1)) - 8.46) < 0.1)
  settings.edit({ slider: 0 })
  assert.equal(knobTurn(input, point(0, 0), 0, pan, 'slider'), undefined)
})

test('marked sliders start from their value, honor orientation and release one edit', t => {
  const { input, window, settings } = desk(t)
  input.dataset.response = 'slider'
  input.dataset.knobUnit = '%'
  Object.assign(input, { min: '0', max: '100', value: '50' })
  input.style.writingMode = 'vertical-lr'
  input.setPointerCapture = () => {}
  settings.choose('Lab Custom')
  let commits = 0
  input.addEventListener('change', () => commits++)
  const fire = (name, x, y) =>
    input.dispatchEvent(
      new window.MouseEvent(name, {
        clientX: x,
        clientY: y,
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    )
  assert.equal(fire('pointerdown', 4, 90), false)
  assert.equal(input.valueAsNumber, 50)
  fire('pointermove', 90, 58)
  assert.equal(input.valueAsNumber, 60)
  fire('pointerup', 90, 26)
  assert.equal(input.valueAsNumber, 70)
  fire('pointermove', 90, 0)
  assert.equal(input.valueAsNumber, 70)
  assert.equal(commits, 1)
  settings.edit({ slider: 0 })
  assert.equal(fire('pointerdown', 4, 90), true)
})

test('the cap of a mixer fader stays under the hand, whatever the slider throw', t => {
  // 128 steps, so that every distance below is an exact fraction.
  const level = { min: 0, max: 128, step: 1 }
  const strip = desk(t)
  const grab = ({ input, knobTurn }) => knobTurn(input, point(0, 0), 64, level, 'fader')
  // jsdom keeps the first computed style of an element, so style it before any grab.
  strip.input.style.writingMode = 'vertical-lr'
  strip.input.style.setProperty('--thumb', '15px')
  strip.settings.choose('Lab Custom')
  // A fader without a layout, as in a hidden window, keeps the 320 px throw.
  assert.equal(grab(strip)(point(0, 80)), 32)
  // A 79 px track and a 15 px cap leave 64 px of travel, so 16 px are a quarter.
  strip.input.getBoundingClientRect = () => ({ width: 29, height: 79 })
  for (const name of ['Quick', 'Lab Custom', 'Balanced', 'Long']) {
    strip.settings.choose(name)
    assert.equal(grab(strip)(point(0, 16)), 32, name)
    // Shift still divides the movement by 8.
    assert.equal(grab(strip)(point(0, 16, true)), 60, name)
  }
  strip.settings.edit({ slider: 0 })
  assert.equal(grab(strip), undefined)
})

test('a fader with a cap of its own takes its throw from the box that cap runs in', t => {
  const { input, window, settings, knobTurn } = desk(t)
  const groove = window.document.createElement('div')
  const run = window.document.createElement('span')
  run.dataset.capRun = ''
  run.getBoundingClientRect = () => ({ width: 128, height: 44 })
  input.replaceWith(groove)
  groove.append(input, run)
  settings.choose('Lab Custom')
  const drag = knobTurn(input, point(0, 0), 64, { min: 0, max: 128, step: 1 }, 'fader')
  assert.equal(drag(point(32, 0)), 96)
})

test('only the focused dial takes the wheel and a notch is a fraction of its octave sweep', t => {
  const { input, settings, window } = desk(t)
  settings.choose('Lab Custom')
  const roll = () =>
    input.dispatchEvent(
      new window.WheelEvent('wheel', {
        deltaY: -100,
        composed: true,
        bubbles: true,
        cancelable: true,
      }),
    )
  assert.equal(roll(), true)
  assert.equal(input.valueAsNumber, 1200)
  input.focus()
  assert.equal(roll(), false)
  assert.equal(input.valueAsNumber, Math.round(1200 * 1000 ** 0.01))
})

test('a held slider owns its gesture, ignores passive refreshes and releases with the desk', t => {
  const { input, window, settings, life } = desk(t)
  settings.choose('Lab Custom')
  Object.assign(input, { min: '0', max: '100', value: '50' })
  input.dataset.response = 'slider'
  input.setPointerCapture = () => {}
  const changes = [], inputs = []
  input.addEventListener('input', () => inputs.push(input.valueAsNumber))
  input.addEventListener('change', () => changes.push(input.valueAsNumber))
  const send = (type, clientX, pointerId = 1, target = input) => {
    const e = new window.MouseEvent(type, { clientX, bubbles: true, cancelable: true, composed: true })
    Object.defineProperty(e, 'pointerId', { value: pointerId })
    target.dispatchEvent(e)
  }
  send('pointerdown', 0)
  input.value = '40'
  send('pointerup', 0)
  assert.deepEqual(changes, [])
  assert.equal(input.value, '40')
  input.value = '50'
  send('pointerdown', 0)
  send('pointermove', 1)
  input.value = '40'
  send('pointerup', 1)
  assert.equal(input.value, '40', 'a move smaller than one step cannot undo a refresh')
  assert.deepEqual(changes, [])
  send('pointerdown', 0)
  send('pointerdown', 0, 2)
  send('pointermove', 160, 2)
  send('pointerup', 160, 2)
  assert.equal(input.value, '40')
  send('pointermove', 32)
  input.value = '90'
  send('pointerup', 32)
  assert.deepEqual(inputs, [50, 50], 'the release also tells input-only views about the restored value')
  assert.deepEqual(changes, [50])
  assert.equal(input.value, '50')
  send('pointerdown', 0)
  const parent = input.parentNode
  input.remove()
  send('lostpointercapture', 0, 1, window.document)
  parent.append(input)
  send('pointermove', 32)
  assert.equal(input.value, '50')
  send('pointerdown', 0)
  send('pointermove', 32)
  window.dispatchEvent(new window.Event('blur'))
  send('pointermove', 64)
  assert.deepEqual(inputs, [50, 50, 60], 'a matching release makes no duplicate edit')
  assert.deepEqual(changes, [50, 60])
  send('pointerdown', 0)
  life.abort()
  send('pointermove', 32)
  assert.equal(input.value, '60')
})

test('a mapped slider saves the return step even when a redraw already shows it', t => {
  const { input, window, settings } = desk(t)
  settings.choose('Lab Custom')
  Object.assign(input, { min: '0', max: '127', value: '52' })
  input.dataset.response = 'slider'
  input.setPointerCapture = () => {}
  const edits = []
  input.addEventListener('input', () => edits.push(input.valueAsNumber))
  let changes = 0
  input.addEventListener('change', () => changes++)
  const send = (type, clientX) =>
    input.dispatchEvent(new window.MouseEvent(type, { clientX, bubbles: true, composed: true, cancelable: true }))

  for (const returning of ['pointermove', 'pointerup']) {
    edits.length = 0
    send('pointerdown', 0)
    send('pointermove', 78)
    assert.deepEqual(edits, [83])
    input.value = '52' // Passive MIDI refresh, with the saved volume still at 83.
    send(returning, 0)
    assert.deepEqual(edits, [83, 52])
    if (returning === 'pointermove') {
      send('pointermove', 1)
      send('pointerup', 1)
    }
    assert.equal(input.valueAsNumber, 52)
    assert.deepEqual(edits, [83, 52], 'no repeat for a sub-step move or release')
    assert.equal(changes, 0, 'the gesture ended where it started')
  }
})

test('reused controls discard wheel fractions on a new scale and arrow repeats never skip switches', t => {
  const { input, settings, window } = desk(t)
  settings.choose('Lab Custom')
  Object.assign(input, { min: '0', max: '10', value: '5' })
  input.dataset.knobUnit = ''
  input.focus()
  const roll = deltaY =>
    input.dispatchEvent(new window.WheelEvent('wheel', { deltaY, composed: true, bubbles: true, cancelable: true }))
  roll(-42)
  assert.equal(input.value, '5')
  input.max = '100'
  roll(-100)
  assert.equal(input.value, '6')
  input.max = '12'
  input.value = '0'
  for (let i = 0; i < 8; i++) {
    input.dispatchEvent(new window.KeyboardEvent('keydown', {
      key: 'ArrowUp', repeat: i > 0, composed: true, bubbles: true, cancelable: true,
    }))
    assert.equal(input.valueAsNumber, i + 1)
  }
})

test('a second tab can change response without erasing another tab’s saved preset', t => {
  const { settings, KnobPreferences } = desk(t)
  const other = new KnobPreferences(true)
  settings.choose('Long')
  settings.save('Encore')
  other.choose('Quick')
  assert.equal(new KnobPreferences(true).presets.get('Encore').travel, 440)
  settings.save('Stage')
  assert.equal(other.save('Stage'), false)
  assert.equal(other.presets.get('Stage').travel, 440)
  settings.remove('Encore')
  other.edit({ travel: 290 })
  other.save('Spare')
  const fresh = new KnobPreferences(true)
  assert.equal(fresh.presets.has('Encore'), false)
  assert.equal(fresh.presets.get('Stage').travel, 440)
  assert.equal(fresh.presets.get('Spare').travel, 290)
  assert.equal(fresh.selected, 'Spare')
})

test('sliders follow the track scale and exact editors keep their offset between coarse steps', t => {
  const { input, settings, knobTurn, knobKey, window } = desk(t)
  settings.choose('Lab Custom')
  const q = { min: 0.1, max: 10, step: 0.01, unit: 'Q' }
  const slide = knobTurn(input, point(0, 0), q.min, q, 'slider')
  const dial = knobTurn(input, point(0, 0), q.min, q)
  assert.equal(slide(point(160, 0)), 5.05)
  assert.equal(dial(point(0, -130)), 1)
  const domain = { min: 0, max: 1, step: 0.04, preserveOffset: true }
  const up = new window.KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true })
  let edited
  assert.ok(knobKey(input, up, 0.01, domain, n => { edited = n }))
  assert.equal(edited, 0.05)
})

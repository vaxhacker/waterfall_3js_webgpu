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
  settings.choose('Rotary')
  input.getBoundingClientRect = () => ({
    left: -10,
    top: -10,
    width: 20,
    height: 20,
  })
  const around = knobTurn(input, point(-10, 1), 0, pan)
  assert.ok(Math.abs(around(point(-10, -1)) - 8.46) < 0.1)
  settings.edit({ slider: 0 })
  assert.equal(knobTurn(input, point(0, 0), 0, pan, true), undefined)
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
  const changes = []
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
  send('pointerdown', 0)
  send('pointerdown', 0, 2)
  send('pointermove', 160, 2)
  send('pointerup', 160, 2)
  assert.equal(input.value, '40')
  send('pointermove', 32)
  input.value = '90'
  send('pointerup', 32)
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
  assert.deepEqual(changes, [50, 60])
  send('pointerdown', 0)
  life.abort()
  send('pointermove', 32)
  assert.equal(input.value, '60')
})

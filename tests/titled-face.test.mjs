import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: `import '@waterfallsim/studio/ui/device-strip'
      import '@waterfallsim/studio/ui/equalizer'
      import '@waterfallsim/studio/ui/leaky-pipe-studio'
      import '@waterfallsim/studio/ui/mix-strip'
      import '@waterfallsim/studio/ui/pan-ford'
      import '@waterfallsim/studio/ui/space-pad'
      import '@waterfallsim/studio/ui/wf2080-studio'
      import '@waterfallsim/studio/ui/vintage-panel'
      export { vintageUnits, starting } from '@waterfallsim/studio/scene/vintage-design'
      export { boards } from '@waterfallsim/studio/scene/vintage-circuit'
      export { closestAround } from '@waterfallsim/studio/ui/titled-face'
      export { defaults } from '@waterfallsim/studio/scene/settings'`,
    resolveDir: resolve('src'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'studio', outdir: 'out',
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
})

function desk(t) {
  const dom = new JSDOM('<!doctype html><body><main></main><section data-titled></section></body>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' })
  const { window } = dom
  t.after(() => window.close())
  // Every canvas in this DOM stays blank.
  window.HTMLCanvasElement.prototype.getContext = () => null
  const idle = class { observe() {} unobserve() {} disconnect() {} }
  Object.assign(window, { IntersectionObserver: idle, ResizeObserver: idle, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })
  const { closestAround, defaults, vintageUnits, starting, boards } = new Script(outputFiles[0].text + '\nstudio').runInContext(dom.getInternalVMContext())
  const { document } = window
  const [plain, titled] = ['main', 'section'].map(tag => document.querySelector(tag))
  /** Behind a shadow root, as every face in a device is. */
  const mount = async (place, tag, props) => {
    const shell = document.createElement('div')
    const face = Object.assign(document.createElement(tag), props)
    shell.attachShadow({ mode: 'open' }).append(face)
    place.append(shell)
    await face.updateComplete
    return face
  }
  return { closestAround, defaults, document, plain, titled, mount, vintageUnits, starting, boards }
}
const has = (face, selector) => !!face.shadowRoot.querySelector(selector)

test('a strip with the same labels edits the current host sends and name', async t => {
  const { defaults, document, plain, mount } = desk(t)
  const window = document.defaultView
  const edits = []
  const info = owner => ({
    name: 'Hall', input: 'Track 1', letter: 'A',
    rename: name => edits.push([owner, name]),
    sends: [
      { id: 'C', label: 'Room', caption: 'Room', value: -6, max: 0, set: db => edits.push([owner, db]) },
      { id: 'D', label: 'Echo', caption: 'Echo', value: -60, max: 0, off: true, enable: () => edits.push([owner, 'on']) },
    ],
  })
  const strip = await mount(plain, 'mix-strip', { track: 'TapeA', settings: defaults, audioStrip: info(1) })
  strip.audioStrip = info(2)
  await strip.updateComplete
  const send = (selector, type, detail) => strip.shadowRoot.querySelector(selector).dispatchEvent(new window.CustomEvent(type, { detail }))
  send('.send-C', 'dial-value', -8)
  send('.send-D', 'dial-enable')
  send('mixer-channel-name', 'channel-name-change', { name: 'Church' })
  assert.deepEqual(edits, [[2, -8], [2, 'on'], [2, 'Church']])
})

test('Escape never saves a default channel name that changed during editing', async t => {
  const { plain, mount, document } = desk(t)
  const field = await mount(plain, 'mixer-channel-name', { kind: 'MIDI', channel: 1, value: '', fallback: 'Bass' })
  const input = field.shadowRoot.querySelector('input')
  const names = []
  field.addEventListener('channel-name-change', event => names.push(event.detail.name))
  input.focus()
  input.value = 'Draft'
  field.fallback = 'Keys'
  await field.updateComplete
  assert.equal(input.value, 'Draft')
  input.dispatchEvent(new document.defaultView.KeyboardEvent('keydown', { key: 'Escape' }))
  assert.equal(input.value, 'Keys')
  assert.deepEqual(names, [])
})

test('a disabled dial cannot be switched on', async t => {
  const { plain, mount } = desk(t)
  const dial = await mount(plain, 'pad-dial', { label: 'Send', min: -60, max: 0, value: -60, off: true, disabled: true })
  let enabled = 0
  dial.addEventListener('dial-enable', () => enabled++)
  dial.shadowRoot.querySelector('button').click()
  assert.equal(enabled, 0)
  dial.disabled = false
  await dial.updateComplete
  dial.shadowRoot.querySelector('button').click()
  assert.equal(enabled, 1)
})

test('a strip under a titlebar keeps only its own controls, and gets the rest back when it moves', async t => {
  const { closestAround, defaults, document, plain, titled, mount } = desk(t)
  const props = { field: 'audioTapeBypass', label: 'Tape', settings: { ...defaults }, recipes: { Warm: {} } }
  const one = await mount(plain, 'device-strip', props)
  assert.deepEqual(['device-power', 'preset-picker', '[data-bare]'].map(part => has(one, part)), [true, true, false])
  const two = await mount(titled, 'device-strip', props)
  assert.deepEqual(['device-power', 'preset-picker', '[data-bare]'].map(part => has(two, part)), [false, false, true])
  assert.ok(has(two, 'slot[name=modulation]') && has(two, 'slot:not([name])'))
  // The sources of the switch stay here, with a name. It goes when a row without a source does.
  const named = two.shadowRoot.querySelector('[part=bypass]')
  assert.equal(named.textContent, 'Bypass')
  assert.match(named.getAttribute('style'), /--unused-routes/)
  two.settings = { ...props.settings, routes: { audioTapeBypass: 1 } }
  await two.updateComplete
  assert.equal(named.getAttribute('style'), '')
  two.settings = props.settings
  assert.equal(closestAround(two, '[data-titled]'), titled)
  assert.equal(closestAround(one, '[data-titled]'), undefined)

  plain.append(two.getRootNode().host)
  await two.updateComplete
  assert.equal(two.shadowRoot.innerHTML.replace(/<!--.*?-->/gs, ''), one.shadowRoot.innerHTML.replace(/<!--.*?-->/gs, ''))
  assert.equal(document.querySelectorAll('[data-titled]').length, 1)
})

test('a list of presets hides under a titlebar', async t => {
  const { defaults, plain, titled, mount } = desk(t)
  const props = { subject: 'Tape', settings: { ...defaults }, recipes: { Warm: {} } }
  const one = await mount(plain, 'preset-picker', props)
  assert.equal(one.hidden, false)
  assert.ok(one.shadowRoot.childElementCount > 0)
  const two = await mount(titled, 'preset-picker', props)
  assert.equal(two.hidden, true)
  assert.equal(has(two, 'button, select, input'), false)
  plain.append(two.getRootNode().host)
  await two.updateComplete
  assert.equal(two.hidden, false)
  const hidden = await mount(plain, 'preset-picker', { ...props, hidden: true })
  assert.equal(hidden.hidden, true, 'the host can hide its own picker')
})

test('the Equalizer keeps its name, mode and undo under a titlebar. A host without files has no file buttons', async t => {
  const { defaults, document, plain, titled, mount } = desk(t)
  const props = { bus: 'audio', track: 'Falls', settings: { ...defaults } }
  const buttons = face => [...face.shadowRoot.querySelectorAll('button')].map(el => el.textContent.trim())
  const parts = face => ['device-power', 'preset-picker', '.identity', '#mode', '.history'].map(part => has(face, part))
  const one = await mount(plain, 'eq-studio', props)
  assert.deepEqual(parts(one), [true, true, true, true, true])
  const two = await mount(titled, 'eq-studio', props)
  assert.deepEqual(parts(two), [false, false, true, true, true])
  assert.equal(buttons(two).includes('My EQs'), false)

  const files = ['Export bank', 'Import bank', 'Export CSV', 'Open CSV']
  const open = async face => {
    ;[...face.shadowRoot.querySelectorAll('button')].find(el => el.textContent === 'My EQs').click()
    await face.updateComplete
    return files.filter(name => buttons(face).includes(name))
  }
  assert.deepEqual(await open(one), files)
  const host = document.createElement('div')
  host.setAttribute('data-internal-sources', '')
  plain.append(host)
  const three = await mount(host, 'eq-studio', props)
  assert.deepEqual(await open(three), [])
  assert.ok(buttons(three).includes('Recall'))
  assert.equal(has(three, 'input[type=file]'), false)
})

test('sound keys on a faceplate go when the titlebar has the same presets', async t => {
  const { defaults, plain, titled, mount } = desk(t)
  for (const tag of ['leakypipe-studio', 'pan-ford-studio']) {
    const props = { settings: { ...defaults } }
    const own = await mount(plain, tag, props), bare = await mount(titled, tag, props)
    assert.deepEqual([has(own, '.presets'), has(bare, '.presets')], [true, false], tag)
    assert.equal(bare.shadowRoot.querySelectorAll('header').length, own.shadowRoot.querySelectorAll('header').length)
  }
})

test('EQ+ starts with knobs and keeps every circuit control available', async t => {
  const { titled, mount, document, vintageUnits, starting, boards } = desk(t)
  const face = await mount(titled, 'vintage-panel', { inline: true, track: 'Master', rack: {} })
  const root = face.shadowRoot
  const model = root.querySelector('select.model')
  assert.equal(model.options.length, vintageUnits.length)
  for (const unit of vintageUnits) {
    face.rack = { Master: { id: unit.id, on: true, values: starting(unit) } }
    await face.updateComplete
    assert.equal(model.value, unit.id)
    assert.equal(root.querySelector('svg, .scope, .options[open]'), null)
    const controls = [...root.querySelectorAll('[data-key]')].map(el => el.dataset.key)
    const available = unit.dials.filter(d => d.key !== 'core' || boards[unit.id].iron)
    assert.deepEqual(controls.sort(), Array.from(available, d => d.key).sort(), unit.name)
    for (const dial of unit.dials.filter(d => d.unit === 'Hz')) {
      assert.ok(root.querySelector(`.bands [data-key="${dial.key}"] input[type=range]`), dial.key)
    }
  }
  face.addEventListener('tune', event => { face.rack = event.detail.vintageEQ })
  const change = (input, value) => {
    input.value = value
    input.dispatchEvent(new document.defaultView.Event('change'))
    return face.updateComplete
  }
  await change(model, 'programEx')
  const bass = root.querySelector('[data-key=bass]')
  await change(bass.querySelector('select'), '100')
  assert.equal(face.rack.Master.values.bass, 100)
  await change(model, 'console')
  await change(model, 'programEx')
  assert.equal(root.querySelector('[data-key=bass] select').value, '100')
  const options = root.querySelector('.options')
  options.open = true
  const response = options.querySelector('details')
  response.open = true
  response.dispatchEvent(new document.defaultView.Event('toggle'))
  await face.updateComplete
  assert.ok(root.querySelector('.scope polyline'))
  options.open = false
  options.dispatchEvent(new document.defaultView.Event('toggle'))
  await face.updateComplete
  assert.equal(response.open, false)
  assert.equal(root.querySelector('.scope'), null)
})

test('EQ+ leaves its switch and Try sound to the titlebar. A vintage stage keeps both', async t => {
  const { plain, titled, mount } = desk(t)
  const labels = face => [...face.shadowRoot.querySelectorAll('.power, .actions button')].map(button => button.textContent.trim())
  const props = { inline: true, track: 'Master', rack: {} }
  assert.deepEqual(labels(await mount(plain, 'vintage-panel', props)), ['Switch in', 'Try sound', 'Reset', 'Store A', 'Swap A/B'])
  assert.deepEqual(labels(await mount(titled, 'vintage-panel', props)), ['Reset', 'Store A', 'Swap A/B'])
  const stage = await mount(titled, 'vintage-panel', { track: 'Master', effect: 'Drive', fx: {} })
  stage.opened = true
  await stage.updateComplete
  assert.deepEqual(labels(stage).slice(0, 2), ['Switch in', 'Try sound'])
})

test('a PAN•FORD jump exposes the inactive clock without changing the echo', async t => {
  const { defaults, document, titled, mount } = desk(t)
  const settings = { ...defaults, audioPanFordTail: 1, audioPanFordSync: 1 }
  const face = await mount(titled, 'pan-ford-studio', { settings })
  const seconds = face.shadowRoot.querySelector('[data-cell=audioPanFordTime]')
  const beats = face.shadowRoot.querySelector('[data-cell=audioPanFordBeats]')
  let target
  document.defaultView.Element.prototype.scrollIntoView = function() { target = this }
  assert.ok(seconds.hasAttribute('data-rest') && !beats.hasAttribute('data-rest'))
  face.openSetting('audioPanFordTime')
  await face.updateComplete
  assert.equal(target, seconds)
  assert.ok(!seconds.hasAttribute('data-rest') && seconds.hasAttribute('inert'))
  assert.equal(settings.audioPanFordSync, 1)
  face.settings = { ...settings, audioPanFordSync: 0 }
  await face.updateComplete
  assert.ok(beats.hasAttribute('data-rest') && !seconds.hasAttribute('inert'))
})

test('WF-2080 layer keys show the matching waveform under a titlebar and retain their numbers elsewhere', async t => {
  const { defaults, plain, titled, mount } = desk(t)
  const props = { settings: { ...defaults } }
  const one = await mount(plain, 'wf2080-studio', props)
  const two = await mount(titled, 'wf2080-studio', props)
  const keys = face => [...face.shadowRoot.querySelectorAll('.layers .pad')]
  assert.deepEqual(keys(one).map(el => el.textContent.trim()), ['1', '2', '3', '4'])
  const labels = keys(one).map(el => el.getAttribute('aria-label'))
  assert.deepEqual(keys(two).map(el => el.getAttribute('aria-label')), labels)
  assert.deepEqual(keys(two).map(el => el.textContent.trim()),
    labels.map(name => name.replace('Layer ', '').replace(', ', ' · ')))
})

test('the pad title leaves the full XY range below it for both effects', async t => {
  const { defaults, document, plain, titled, mount } = desk(t)
  document.defaultView.Path2D = class {}
  const canvas = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, {
    get: (object, key) => object[key] ?? (() => {}),
  })
  for (const effect of ['SPACEDUB', 'Comb']) {
    const props = { settings: { ...defaults }, effect, track: 'Falls' }
    const original = await mount(plain, 'space-pad', props)
    const framed = await mount(titled, 'space-pad', props)
    // 44 CSS px of lettering above an unchanged 136 px playing surface.
    framed.style.setProperty('--pad-inset', '44px')
    original.draw(canvas, 600, 136)
    framed.draw(canvas, 600, 180)
    const play = original.drag(300, 60, 600, 136)
    const move = framed.drag(300, 104, 600, 180)
    for (const y of [12, 57, 102]) assert.deepEqual(move(300, y + 44), play(300, y))
    assert.notDeepEqual(move(300, 56), move(300, 146))
    assert.equal(framed.drag(50, 10, 600, 180)(50, 10), undefined)
  }
})

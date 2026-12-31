// The transport bar and the key, knob and ruler it is made of, on a real project.
// Layout, pointers and sound are checked in the browser, in sdk-music-toolbar.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const music = manifest('examples/mixer')
const { outputFiles } = await build({
  stdin: {
    contents: ['monitor', 'project', 'transport'].map(name => `export * from '@waterfallmusic/sdk/${name}'`)
      .concat("export { iconPath } from '@waterfallsim/studio/ui/icons'").join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])
    .concat(Object.entries(music.exports).map(([id, file]) => ['@waterfallmusic/sdk' + id.slice(1), resolve('examples/mixer', file)]))),
  plugins: [litStyles], bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'sdk', outdir: 'out',
  loader: { '.svg': 'text', '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'dataurl' },
})
const source = outputFiles.find(file => file.path.endsWith('.js')).text

function page(t) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/' })
  const { window } = dom
  t.after(() => window.close())
  window.HTMLElement.prototype.setPointerCapture = () => {}
  // What jsdom leaves out.
  window.structuredClone = structuredClone
  window.PointerEvent ??= class extends window.MouseEvent {
    constructor(type, { pointerId, isPrimary, ...rest }) {
      super(type, rest)
      Object.assign(this, { pointerId, isPrimary, pointerType: 'mouse' })
    }
  }
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  const sdk = new Script(source + '\nsdk').runInContext(dom.getInternalVMContext())
  const mount = async (tag, props = {}) => {
    const el = Object.assign(window.document.createElement(tag), props)
    window.document.body.append(el)
    await el.updateComplete
    return el
  }
  const heard = (el, ...names) => {
    const events = []
    for (const name of names) el.addEventListener(name, e => events.push([name.split('-')[1], e.detail]))
    return events
  }
  return { window, sdk, mount, heard }
}
/** The mouse and keys as the browser sends them. */
const hand = ({ window }, target) => {
  const pointer = (type, x = 0, y = 0) =>
    target.dispatchEvent(new window.PointerEvent(type, { pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }))
  const key = (type, name) =>
    target.dispatchEvent(new window.KeyboardEvent(type, { key: name, bubbles: true, cancelable: true, composed: true }))
  const send = type => target.dispatchEvent(new window.Event(type, { bubbles: true }))
  return { pointer, key, send }
}
const knobs = { label: 'BPM', value: 120, min: 30, max: 300, reset: 120 }

test('a knob reports each number while it turns and one result when the hand lets go', async t => {
  const tab = page(t)
  const knob = await tab.mount('music-knob', knobs)
  const events = tab.heard(knob, 'knob-input', 'knob-change')
  const dial = knob.shadowRoot.querySelector('[type=range]'), field = knob.shadowRoot.querySelector('[type=number]')
  const { pointer, key } = hand(tab, dial)
  pointer('pointerdown', 100, 100)
  pointer('pointermove', 110, 100)
  pointer('pointermove', 110, 90)
  const live = events.length
  assert.equal(live, 2)
  assert.ok(events.every(([name]) => name === 'input') && events[1][1] > events[0][1], 'Right and up both raise it')
  await knob.updateComplete
  assert.equal(field.value, String(events[1][1]), 'The number follows the hand before the owner has applied it')
  pointer('lostpointercapture', 110, 90)
  assert.deepEqual(events.slice(live), [['change', events[1][1]]])
  // A click that turns nothing is no edit.
  events.length = 0
  pointer('pointerdown', 100, 100)
  pointer('lostpointercapture', 100, 100)
  assert.deepEqual(events, [])
  // Escape gives the old number back, and leaves the window in front open.
  pointer('pointerdown', 100, 100)
  pointer('pointermove', 130, 100)
  let escaped = false
  tab.window.document.addEventListener('keydown', () => { escaped = true })
  key('keydown', 'Escape')
  pointer('pointermove', 180, 100)
  pointer('lostpointercapture', 180, 100)
  assert.equal(escaped, false)
  assert.deepEqual(events.at(-1), ['input', 120])
  assert.ok(!events.some(([name]) => name === 'change'))
})

test('a knob takes an exact number, resets on a double-click and joins a held key into one edit', async t => {
  const tab = page(t)
  const knob = await tab.mount('music-knob', { ...knobs, label: 'Concert A', value: 432, min: 400, max: 480, step: 0.1, reset: 440 })
  const events = tab.heard(knob, 'knob-input', 'knob-change')
  const dial = knob.shadowRoot.querySelector('[type=range]'), field = knob.shadowRoot.querySelector('[type=number]')
  const typed = hand(tab, field), turned = hand(tab, dial)
  field.value = '441.5'
  typed.send('change')
  assert.deepEqual(events, [['input', 441.5], ['change', 441.5]])
  knob.value = 441.5
  await knob.updateComplete
  events.length = 0
  for (const wrong of ['', '399', '481']) {
    field.value = wrong
    typed.send('change')
    assert.equal(field.value, '441.5', 'Refuse ' + wrong)
  }
  assert.deepEqual(events, [])
  dial.dispatchEvent(new tab.window.Event('dblclick'))
  assert.deepEqual(events, [['input', 440], ['change', 440]])
  knob.value = 440
  await knob.updateComplete
  events.length = 0
  for (const n of [440.1, 440.2, 440.3]) {
    turned.key('keydown', 'ArrowUp')
    dial.value = String(n)
    turned.send('input')
    turned.send('change')
  }
  assert.ok(events.every(([name]) => name === 'input'))
  turned.key('keyup', 'ArrowUp')
  assert.deepEqual(events.filter(([name]) => name === 'change'), [['change', 440.3]])
  // Enter leads to the number. Tab stops at the knob alone.
  turned.key('keydown', 'Enter')
  assert.equal(knob.shadowRoot.activeElement, field)
  assert.equal(field.tabIndex, -1)
  // The first click takes the whole number, so typing replaces it. The next one places the caret.
  field.blur()
  let taken = 0
  field.select = () => { taken++ }
  for (const expected of [1, 1]) {
    typed.pointer('pointerdown', 0, 0)
    field.focus()
    typed.send('click')
    assert.equal(taken, expected)
  }
})

test('a key draws a solid shape or any shared icon, and reports what it switches', async t => {
  const { mount, sdk } = page(t)
  const key = await mount('music-key', { label: 'Play mix', shape: 'play' })
  const button = key.shadowRoot.querySelector('button'), path = () => key.shadowRoot.querySelector('svg path')
  assert.equal(path().classList.contains('line'), false)
  assert.equal(button.getAttribute('aria-label'), 'Play mix')
  for (const name of ['aria-pressed', 'aria-expanded']) assert.equal(button.hasAttribute(name), false, name)
  Object.assign(key, { shape: 'repeat', pressed: false, expanded: true })
  await key.updateComplete
  assert.equal(path().getAttribute('d'), sdk.iconPath('repeat'))
  assert.deepEqual([button.getAttribute('aria-pressed'), button.getAttribute('aria-expanded')], ['false', 'true'])
})

test('keys, knobs and rulers take their look from their own variables alone', () => {
  for (const [file, family] of [['panel-key', 'key'], ['value-knob', 'knob'], ['time-ruler', 'ruler']]) {
    const source = readFileSync(`examples/mixer/waterfallmusic/${file}.ts`, 'utf8')
    const own = new Set([...source.matchAll(/(--[a-z-]+):/g)].map(([, name]) => name))
    const asked = [...source.matchAll(/var\((--[a-z-]+)/g)].map(([, name]) => name).filter(name => !own.has(name))
    assert.ok(asked.length > 2)
    assert.deepEqual(asked.filter(name => !name.startsWith(`--${family}-`)), [], file)
  }
  // The bar keeps its look in one block of variables, so a new one never touches a rule.
  const css = readFileSync('examples/mixer/waterfallmusic/transport.css', 'utf8')
  const rules = css.slice(css.indexOf('\n}\n'))
  assert.deepEqual(rules.match(/#[0-9a-f]{3,8}\b|rgba?\(|gradient\(/g), null)
  assert.deepEqual([...rules.matchAll(/^ *(?!--)(font-size|width|height|border-radius|background|color|box-shadow|gap|padding): (?!var|none|inherit|0|1px 0|100%|calc)[^;]+/gm)].map(([line]) => line.trim()), [])
})

test('the ruler numbers beats, bars or groups of bars, and never too many', async t => {
  const { mount } = page(t)
  const ruler = await mount('music-ruler', { label: 'Song position', duration: 2, bar: 2, beats: 4, steps: 16 })
  const labels = () => [...ruler.shadowRoot.querySelectorAll('span')].map(el => el.textContent)
  assert.deepEqual(labels(), ['1.1', '1.2', '1.3', '1.4'])
  for (const [bars, expected] of [[2, ['1', '2']], [4, ['1', '2', '3', '4']], [16, ['1', '3', '5', '7', '9', '11', '13', '15']]]) {
    ruler.duration = bars * 2
    await ruler.updateComplete
    assert.deepEqual(labels(), expected)
  }
  ruler.duration = 2000
  await ruler.updateComplete
  assert.ok(labels().length <= 8)
})

test('the ruler steps by sixteenths and bars, follows a drag and lets go of one that went nowhere', async t => {
  const tab = page(t)
  const ruler = await tab.mount('music-ruler', { label: 'Song position', duration: 8, bar: 2, beats: 4, steps: 16 })
  const events = tab.heard(ruler, 'ruler-seek')
  const slider = ruler.shadowRoot.querySelector('input'), { key, pointer, send } = hand(tab, slider)
  ruler.show(2.05)
  for (const name of ['ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp']) key('keydown', name)
  assert.deepEqual(events.map(([, at]) => at), [2.125, 2, 4, 2])
  ruler.show(8)
  key('keydown', 'PageDown')
  assert.equal(events.at(-1)[1], 8)
  slider.value = '5'
  send('input')
  assert.equal(ruler.dragged, 5)
  ruler.show(3)
  assert.equal(slider.value, '5', 'The song does not pull the playhead out of the hand')
  send('change')
  assert.deepEqual([ruler.dragged, events.at(-1)[1]], [undefined, 5])
  slider.value = '6'
  send('input')
  pointer('pointerup')
  await new Promise(done => tab.window.requestAnimationFrame(done))
  assert.equal(ruler.dragged, undefined)
})

async function desk(t) {
  const tab = page(t)
  const project = new tab.sdk.MusicProject()
  const transport = new tab.sdk.MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  let bounces = 0
  const bar = await tab.mount('music-toolbar', {
    transport, save() {}, encode: async () => { bounces++; return { blob: undefined, clipped: true } },
  })
  const root = bar.shadowRoot
  const settle = async () => {
    for (let i = 0; i < 3; i++) await new Promise(done => tab.window.setTimeout(done))
  }
  return {
    ...tab, project, transport, bar, root, settle, bounced: () => bounces,
    knob: name => [...root.querySelectorAll('music-knob')].find(el => el.label === name),
    key: name => [...root.querySelectorAll('music-key')].find(el => [el.label, el.textContent.trim()].includes(name)),
    state: () => root.querySelector('.state').textContent.replace(/\s+/g, ' '),
    read: () => root.querySelector('output').textContent,
  }
}

test('every control of the bar edits the song, and shows edits made elsewhere', async t => {
  const { project, knob, key, settle, transport, bounced, root } = await desk(t)
  const type = async (name, n) => {
    const field = knob(name).shadowRoot.querySelector('[type=number]')
    field.value = String(n)
    field.dispatchEvent(new field.ownerDocument.defaultView.Event('change', { bubbles: true }))
    await settle()
    assert.equal(knob(name).shadowRoot.querySelector('[type=number]').value, String(n))
  }
  await type('BPM', 97)
  await type('Swing', 35)
  await type('Root Hz', 196)
  await type('Concert A', 432.5)
  await type('Main volume', 31)
  assert.deepEqual([project.sequence.tempo, project.settings.audioSwing, project.settings.audioRoot, project.receiver.tuning, project.settings.audioLevel],
    [97, 35, 196, 432.5, 31])
  project.sequence.clock(140)
  project.receiver.tuneA(442)
  await settle()
  assert.deepEqual([knob('BPM').value, knob('Concert A').value], [140, 442])
  const { loop } = transport
  key('Loop').click()
  await settle()
  assert.equal(transport.loop, !loop)
  assert.equal(key('Loop').pressed, !loop)
  key('Export WAV').click()
  await settle()
  assert.equal(bounced(), 1)
  assert.match(root.querySelector('[role=alert]').textContent, /Clipping detected/)
})

test('turning the tempo knob changes the clock once, when the hand lets go', async t => {
  const tab = await desk(t)
  const { project, knob, settle } = tab
  let clocks = 0
  const { clock } = project.sequence
  project.sequence.clock = function (...args) { clocks++; return clock.apply(this, args) }
  const { pointer } = hand(tab, knob('BPM').shadowRoot.querySelector('[type=range]'))
  pointer('pointerdown', 50, 50)
  for (let x = 51; x < 70; x++) pointer('pointermove', x, 50)
  await settle()
  assert.deepEqual([clocks, project.sequence.tempo], [0, 120])
  pointer('lostpointercapture', 69, 50)
  await settle()
  assert.equal(clocks, 1)
  assert.equal(project.sequence.tempo, knob('BPM').value)
  assert.ok(project.sequence.tempo > 120)
})

test('a removed track can still be brought back after tempo, tuning and volume edits', async t => {
  const { project, knob } = await desk(t)
  project.addMidiTrack()
  const [n] = project.tracks.midi
  project.sequence.renameChannel(n, 'Bass')
  project.addMidiTrack()
  project.removeMidiTrack(n)
  const label = project.removedTrack
  assert.ok(label)
  for (const [name, value] of [['BPM', 90], ['Swing', 10], ['Root Hz', 98], ['Concert A', 443], ['Main volume', 40]])
    knob(name).dispatchEvent(Object.assign(new (knob(name).ownerDocument.defaultView.CustomEvent)(name === 'BPM' ? 'knob-change' : 'knob-input', { detail: value })))
  assert.equal(project.removedTrack, label)
  assert.equal(project.undoRemoveTrack(), true)
  assert.equal(project.sequence.channelName(n), 'Bass')
  assert.equal(project.sequence.tempo, 90)
})

test('the readout names the state and counts bars across the whole song', async t => {
  const { project, transport, settle, state, read, root } = await desk(t)
  assert.deepEqual([state(), read()], ['StoppedLoop', '01.01.01  0.00s'])
  project.sequence.setStep(1, 5, { velocity: 90, bar: 4 })
  transport.seek(4.5)
  await settle()
  assert.deepEqual([state(), read()], ['PausedLoop', '03.02.01  4.50s'])
  assert.equal(root.querySelector('music-ruler').duration, 8)
  transport.loop = false
  await settle()
  assert.equal(state(), 'PausedOnce')
  transport.stop()
  await settle()
  assert.deepEqual([state(), read()], ['StoppedOnce', '01.01.01  0.00s'])
})

test('a tick writes to the readout and the playhead and to nothing else', async t => {
  const { window, project, bar, root, settle, state } = await desk(t)
  const clock = Object.assign(new window.EventTarget(), {
    project, position: 0, playing: true, starting: false, loop: true, duration: 2, error: '', midi: new window.EventTarget(),
    at: 'playing',
    describe() { return { state: this.at } },
  })
  bar.transport = clock
  await settle()
  const touched = new Set()
  const observer = new window.MutationObserver(list => {
    for (const { target } of list) {
      const el = target.nodeType === 3 ? target.parentElement : target
      touched.add(el.closest('output') ? 'output' : el.localName + '.' + el.className)
    }
  })
  const watch = node => {
    observer.observe(node, { subtree: true, childList: true, characterData: true, attributes: true })
    for (const el of node.querySelectorAll('*')) if (el.shadowRoot) watch(el.shadowRoot)
  }
  watch(root)
  let renders = 0
  const { requestUpdate } = bar
  bar.requestUpdate = function (...args) { renders++; return requestUpdate.apply(this, args) }
  for (let i = 1; i < 60; i++) {
    clock.position = i / 60
    clock.dispatchEvent(new window.Event('tick'))
  }
  await settle()
  assert.equal(renders, 0)
  assert.equal(state(), 'PlayingLoop')
  assert.deepEqual([...touched].sort(), ['div.head', 'div.past', 'input.', 'output'])
  observer.disconnect()
  // The word is the transport's own state, not a guess from the position.
  Object.assign(clock, { at: 'stopped', playing: false })
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.equal(state(), 'StoppedLoop')
})

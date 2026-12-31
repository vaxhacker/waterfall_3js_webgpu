// The transport bar and the elements it is made of, on a real project.
// Layout, pointers and sound are checked in the browser, in sdk-music-toolbar.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { openMenu, popovers } from './music-dropdown.mjs'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const music = manifest('examples/mixer')
const { outputFiles } = await build({
  stdin: {
    contents: ['controllers', 'documents', 'history', 'metronome', 'monitor', 'project', 'transport'].map(name => `export * from '@waterfallmusic/sdk/${name}'`).join('\n'),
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
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  // Nothing has a size here. `resize` tells every observer of an element that it has one.
  const sizes = new Set()
  window.ResizeObserver = class {
    constructor(run) { this.run = run; this.seen = new Set(); sizes.add(this) }
    observe(el) { this.seen.add(el) }
    unobserve(el) { this.seen.delete(el) }
    disconnect() { sizes.delete(this) }
  }
  window.matchMedia = () => Object.assign(new window.EventTarget(), { matches: false })
  const resize = async (el, width) => {
    Object.defineProperty(el, 'clientWidth', { value: width, configurable: true })
    for (const size of sizes) if (size.seen.has(el)) size.run([], size)
    await el.updateComplete
  }
  const sdk = new Script(source + '\nsdk').runInContext(dom.getInternalVMContext())
  const mount = async (tag, props = {}) => {
    const el = Object.assign(window.document.createElement(tag), props)
    window.document.body.append(el)
    await el.updateComplete
    return el
  }
  const heard = (el, ...names) => {
    const events = []
    for (const name of names) el.addEventListener(name, e => events.push([name.split('-').at(-1), e.detail]))
    return events
  }
  return { window, sdk, mount, heard, resize }
}
/** The mouse and keys as the browser sends them. */
const hand = ({ window }, target) => {
  const pointer = (type, x = 0, y = 0) =>
    target.dispatchEvent(new window.PointerEvent(type, { pointerId: 1, isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }))
  const key = (type, name, rest) =>
    target.dispatchEvent(new window.KeyboardEvent(type, { key: name, bubbles: true, cancelable: true, composed: true, ...rest }))
  const send = type => target.dispatchEvent(new window.Event(type, { bubbles: true }))
  const type = text => { target.value = text; send('input') }
  return { pointer, key, send, type }
}
const tempo = { label: 'BPM', value: 120, min: 30, max: 300, reset: 120 }

test('Shift+Space respects a host popup and blocked controls', t => {
  const tab = page(t)
  let plays = 0, popup = null, blocked = false
  const controls = tab.sdk.createMusicControllers({ playOn: () => plays++ }, () => {})
  const disconnect = controls.connect({ popup: () => popup, blocked: () => blocked })
  const press = () => hand(tab, tab.window.document.body).key('keydown', ' ', { shiftKey: true })
  try {
    press()
    assert.equal(plays, 1)
    popup = 'help'
    press()
    assert.equal(plays, 1, 'help is open')
    popup = null
    blocked = true
    press()
    assert.equal(plays, 1, 'controls are blocked')
  } finally {
    disconnect()
  }
})

test('Home, L, O and S work the transport, and a field keeps its own keys', t => {
  const tab = page(t)
  const heard = []
  const tell = name => () => heard.push(name)
  const controls = tab.sdk.createMusicControllers({
    playOn: tell('on'), stop: tell('stop'), seek: at => heard.push(at), toggleLoop: tell('loop'),
    toggleMetronome: tell('metronome'), tapTempo: tell('tap'),
  }, () => {})
  const disconnect = controls.connect()
  const { document } = tab.window
  const press = (key, rest, target = document.body) => {
    heard.length = 0
    hand(tab, target).key('keydown', key, rest)
    hand(tab, target).key('keyup', key, rest)
    return heard.join()
  }
  try {
    assert.deepEqual(['Home', 'l', 'o', 's'].map(key => press(key)), ['0', 'loop', 'metronome', 'stop'])
    for (const rest of [{ shiftKey: true }, { ctrlKey: true }, { altKey: true }, { metaKey: true }]) assert.equal(press('Home', rest), '')
    controls.invoke('@transport.tap')
    assert.deepEqual(heard, ['tap'])
    // Each of these goes to its own start with Home.
    for (const [tag, role] of [['input'], ['textarea'], ['select'], ['div', 'slider'], ['div', 'listbox'], ['div', 'tablist']]) {
      const field = document.body.appendChild(document.createElement(tag))
      if (role) field.setAttribute('role', role)
      assert.equal(press('Home', {}, field), '', role ?? tag)
      field.remove()
    }
    // The title of a window and many drawn controls take it without such a role.
    const title = document.body.appendChild(document.createElement('div'))
    let docked = 0
    title.addEventListener('keydown', event => { docked++; event.preventDefault() })
    assert.deepEqual([press('Home', {}, title), docked], ['', 1])
    title.remove()
  } finally {
    disconnect()
  }
  // A plain mixer has no such keys, and Home still works.
  const plain = tab.sdk.createMusicControllers({ seek: at => heard.push(at) }, () => {})
  const off = plain.connect()
  try {
    assert.deepEqual([press('Home'), press('l'), press(' ', { shiftKey: true })], ['0', '', ''])
  } finally {
    off()
  }
})

test('a number reports each step of a drag and one result when the hand lets go', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const events = tab.heard(number, 'number-input', 'number-change')
  const field = number.shadowRoot.querySelector('input'), { pointer } = hand(tab, number.shadowRoot.querySelector('label'))
  pointer('pointerdown', 100, 100)
  pointer('pointermove', 118, 100)
  pointer('pointermove', 118, 82)
  assert.deepEqual(events, [['input', 123], ['input', 129]], 'Right and up both raise it')
  await number.updateComplete
  assert.equal(field.value, '129', 'The number follows the hand before the owner has applied it')
  pointer('pointerup', 118, 82)
  assert.deepEqual(events.slice(2), [['change', 129]])
  // A click that turns nothing is no edit. It takes the number to be typed over.
  events.length = 0
  pointer('pointerdown', 100, 100)
  pointer('pointerup', 101, 100)
  assert.deepEqual(events, [])
  assert.equal(number.shadowRoot.activeElement, field)
})

test('a number takes what is typed, holds it to its range and gives up on Escape', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', { ...tempo, label: 'Concert A', value: 432, min: 400, max: 480, step: 0.1, reset: 440 })
  const events = tab.heard(number, 'number-input', 'number-change')
  const field = number.shadowRoot.querySelector('input'), { key, type } = hand(tab, field)
  const enter = async text => { type(text); key('keydown', 'Enter'); await number.updateComplete }
  await enter('441.5')
  assert.deepEqual(events, [['input', 441.5], ['change', 441.5]])
  number.value = 441.5
  await number.updateComplete
  events.length = 0
  await enter('')
  assert.deepEqual([events, field.value], [[], '441.5'])
  await enter('9')
  assert.deepEqual(events, [['input', 400], ['change', 400]])
  await number.updateComplete
  events.length = 0
  let escaped = false
  tab.window.document.addEventListener('keydown', () => { escaped = true })
  type('455')
  assert.equal(key('keydown', 'Escape'), false, 'Taken, so that a popover around it stays open')
  assert.deepEqual([events, field.value, escaped], [[], '441.5', false], 'The window in front stays open')
  assert.equal(key('keydown', 'Escape'), true, 'The next one closes what is around it')
  number.shadowRoot.querySelector('label').dispatchEvent(new tab.window.Event('dblclick'))
  assert.deepEqual(events, [['input', 440], ['change', 440]])
  number.value = 440
  await number.updateComplete
  events.length = 0
  for (let i = 0; i < 3; i++) key('keydown', 'ArrowUp')
  key('keyup', 'ArrowUp')
  assert.deepEqual(events, [['input', 440.1], ['input', 440.2], ['input', 440.3], ['change', 440.3]], 'A held key is one edit')
})

test('digits after an arrow key replace the number, and Escape stays inside it', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const field = number.shadowRoot.querySelector('input'), { KeyboardEvent } = tab.window
  const press = key => field.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }))
  field.focus()
  press('ArrowUp')
  await number.updateComplete
  assert.equal(field.value, '121')
  assert.deepEqual([field.selectionStart, field.selectionEnd], [0, 3], 'The next digit takes its place')
  assert.equal(press('Escape'), false, 'Escape closes no panel around the number')
  assert.equal(field.value, '120')
})

test('the next digit replaces the number after every step, also one that lands on what was typed', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const label = number.shadowRoot.querySelector('label'), field = label.querySelector('input'), { key, type } = hand(tab, field)
  const all = () => [field.value, field.selectionStart, field.selectionEnd]
  field.focus()
  for (const [name, step] of [
    ['arrow', () => key('keydown', 'ArrowUp')],
    ['wheel', () => label.dispatchEvent(new tab.window.WheelEvent('wheel', { deltaY: -1, cancelable: true }))],
  ]) {
    number.value = 120
    await number.updateComplete
    // The cursor stands behind the last digit, as it does after typing.
    type('121')
    field.setSelectionRange(3, 3)
    step()
    await number.updateComplete
    assert.deepEqual(all(), ['121', 0, 3], name)
    key('keydown', 'Escape')
  }
  // A double-click between two typed digits takes the number back to its start.
  const events = tab.heard(number, 'number-change')
  type('98')
  label.dispatchEvent(new tab.window.Event('dblclick'))
  field.blur()
  assert.deepEqual([events, field.value], [[], '120'])
})

test('a number, a place and a slider drop what the hand has not finished, and say nothing', async t => {
  const tab = page(t)
  const { mount, heard, window, resize } = tab
  const wait = ms => new Promise(done => window.setTimeout(done, ms))
  const number = await mount('drag-number', tempo), told = heard(number, 'number-input', 'number-change')
  const label = number.shadowRoot.querySelector('label'), digits = label.querySelector('input')
  // The owner has another number by now. What was typed belongs to the one before.
  const next = async value => { number.discard(); number.value = value; await number.updateComplete; told.length = 0 }
  digits.focus()
  hand(tab, digits).type('177')
  await next(90)
  assert.deepEqual([digits.value, digits.selectionStart, digits.selectionEnd], ['90', 0, 2])
  hand(tab, digits).key('keydown', 'Enter')
  digits.blur()
  digits.focus()
  label.dispatchEvent(new window.WheelEvent('wheel', { deltaY: -1, cancelable: true }))
  await next(80)
  await wait(400)
  hand(tab, digits).key('keydown', 'ArrowUp')
  await next(70)
  hand(tab, digits).key('keyup', 'ArrowUp')
  const { pointer } = hand(tab, label)
  pointer('pointerdown', 100, 100)
  pointer('pointermove', 100, 70)
  await next(60)
  pointer('pointermove', 100, 40)
  pointer('pointerup', 100, 40)
  assert.deepEqual([told, digits.value], [[], '60'])

  const place = await mount('place-field', { label: 'Position', bar: 16, unit: 4, song: 64 }), moved = heard(place, 'place-input', 'place-change')
  const text = place.shadowRoot.querySelector('input'), surface = hand(tab, place.shadowRoot.querySelector('div'))
  text.focus()
  hand(tab, text).type('3.1.1')
  place.discard()
  place.value = 4
  await 0
  assert.equal(text.value, '1.2.1')
  hand(tab, text).key('keydown', 'Enter')
  surface.pointer('pointerdown', 0, 100)
  surface.pointer('pointermove', 0, 60)
  place.discard()
  moved.length = 0
  surface.pointer('pointermove', 0, 20)
  surface.pointer('pointerup', 0, 20)
  assert.deepEqual([moved, text.value], [[], '1.2.1'])

  const slider = await mount('song-slider', { label: 'Song position', bars: 4, beats: 4, loop: { start: 0, length: 4 } })
  const asked = heard(slider, 'seek', 'loop-change')
  await resize(slider, 1020)
  const cap = slider.shadowRoot.querySelector('input'), thumb = hand(tab, cap)
  thumb.pointer('pointerdown')
  thumb.type('9')
  slider.discard()
  slider.position = 2
  // The mouse is still down, and the browser goes on moving its own handle.
  thumb.type('10')
  thumb.send('change')
  assert.deepEqual([asked, slider.position], [[], 2])
  const mark = hand(tab, slider.shadowRoot.querySelector('.mark.end'))
  mark.pointer('pointerdown', 260)
  mark.pointer('pointermove', 400)
  slider.discard()
  mark.pointer('pointermove', 500)
  mark.pointer('pointerup', 500)
  assert.deepEqual(asked, [])
  // The next hold of either one counts again.
  thumb.pointer('pointerdown')
  thumb.type('8')
  thumb.send('change')
  mark.pointer('pointerdown', 260)
  mark.pointer('pointermove', 510)
  mark.pointer('pointerup', 510)
  assert.deepEqual(asked.map(([name]) => name), ['seek', 'change'])
})

test('a click on a highlighted number keeps the highlight, and it can still be dragged', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const events = tab.heard(number, 'number-change')
  const field = number.shadowRoot.querySelector('input'), label = number.shadowRoot.querySelector('label')
  const { pointer } = hand(tab, label)
  // The browser drops the highlight on every press that nobody has prevented.
  let left = 0
  number.shadowRoot.addEventListener('pointerdown', e => { if (!e.defaultPrevented) left++ })
  field.focus()
  pointer('pointerdown', 100, 100)
  pointer('pointerup', 100, 100)
  assert.deepEqual([left, field.selectionStart, field.selectionEnd], [0, 0, 3])
  pointer('pointerdown', 100, 100)
  pointer('pointermove', 100, 91)
  pointer('pointerup', 100, 91)
  assert.deepEqual([left, events], [0, [['change', 123]]])
  // Between typed digits the cursor goes where the click is.
  hand(tab, field).type('98')
  pointer('pointerdown', 100, 100)
  assert.equal(left, 1)
})

test('only the pointer dragging the number can turn or release it', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const events = tab.heard(number, 'number-input', 'number-change')
  const label = number.shadowRoot.querySelector('label')
  const { pointer } = hand(tab, label)
  pointer('pointerdown', 100, 100)
  for (const type of ['pointermove', 'pointerdown', 'pointerup'])
    label.dispatchEvent(new tab.window.PointerEvent(type, { pointerId: 2, clientX: 10, clientY: 10 }))
  pointer('pointermove', 100, 91)
  pointer('pointerup', 100, 91)
  assert.deepEqual(events, [['input', 123], ['change', 123]])
})

test('reset ends a typed edit so leaving the field cannot undo it', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', { ...tempo, value: 90 })
  const events = tab.heard(number, 'number-change')
  const field = number.shadowRoot.querySelector('input')
  field.focus()
  hand(tab, field).type('95')
  hand(tab, field).send('dblclick')
  field.blur()
  assert.deepEqual(events, [['change', 120]])
})

test('a turn of the wheel ends by itself, so a new tempo is heard without leaving the number', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const events = tab.heard(number, 'number-change')
  const turn = () => number.shadowRoot.querySelector('label').dispatchEvent(new tab.window.WheelEvent('wheel', { deltaY: -1, cancelable: true }))
  turn()
  assert.deepEqual(events, [], 'The wheel scrolls the page until the keyboard is on the number')
  number.shadowRoot.querySelector('input').focus()
  turn()
  turn()
  await new Promise(done => tab.window.setTimeout(done, 400))
  assert.deepEqual(events, [['change', 122]])
})

test('between two edits a number leaves the shortcuts to the page', async t => {
  const tab = page(t)
  const number = await tab.mount('drag-number', tempo)
  const heard = []
  tab.window.addEventListener('keydown', e => heard.push([e.key, e.composedPath()[0].localName]))
  const { key, type } = hand(tab, number.shadowRoot.querySelector('input'))
  key('keydown', ' ')
  key('keydown', 's')
  assert.deepEqual(heard, [[' ', 'drag-number'], ['s', 'drag-number']], 'Seen as a key on the element, not in a text field')
  type('9')
  key('keydown', ' ')
  assert.equal(heard.length, 2, 'A slip while typing plays nothing')
  key('keydown', 'Enter')
  key('keydown', ' ')
  assert.equal(heard.at(-1)[0], ' ')
  assert.ok(!key('keydown', 'x'), 'A letter never lands in the number')
})

/** Numbers under the slot, and how many ticks stand on it. */
const drawn = slider => [[...slider.shadowRoot.querySelectorAll('b')].map(el => el.textContent), slider.shadowRoot.querySelectorAll('.tick').length]

test('the song slider numbers beats, bars or groups of bars, and never lets them touch', async t => {
  const { mount, resize } = page(t)
  const slider = await mount('song-slider', { label: 'Song position', bars: 1, beats: 4 })
  await resize(slider, 1020)
  assert.deepEqual(drawn(slider), [['1.1', '1.2', '1.3', '1.4'], 5])
  for (const [bars, beats, names, ticks] of [
    [4, 4, ['1', '2', '3', '4'], 17], [2, 3.5, ['1', '2'], 9], [16, 4, Array.from({ length: 16 }, (_, i) => String(i + 1)), 65],
    [64, 4, ['1', '5', '9'], 65], [1, 0.25, ['1.1'], 2], [2000, 4, ['1', '129', '257'], 126],
  ]) {
    Object.assign(slider, { bars, beats })
    await slider.updateComplete
    const [labels, count] = drawn(slider)
    assert.deepEqual([labels.slice(0, names.length), count], [names, ticks], bars + ' bars of ' + beats)
    assert.ok(labels.length <= 25 && count <= 130)
  }
})

test('a narrow single bar keeps space for its beat numbers in 24/16', async t => {
  const { mount, resize } = page(t)
  const slider = await mount('song-slider', { bars: 1, beats: 24, steps: 1 })
  await resize(slider, 260)
  const labels = drawn(slider)[0]
  assert.ok(labels.length > 1)
  assert.equal(labels[0], '1.1')
  assert.ok(labels.length <= 6, 'at least 40 pixels per number')
})

test('the song slider steps by beats and bars, follows a drag and ignores the song meanwhile', async t => {
  const tab = page(t)
  const slider = await tab.mount('song-slider', { label: 'Song position', bars: 4, beats: 4 })
  const events = [], held = []
  slider.addEventListener('scrub', e => held.push(e.detail))
  slider.addEventListener('seek', e => events.push(['seek', e.detail]))
  const input = slider.shadowRoot.querySelector('input'), { key, pointer, type, send } = hand(tab, input)
  const cap = () => Number(slider.shadowRoot.querySelector('.carrier').style.transform.match(/[\d.]+/)[0])
  const to = async (name, rest) => {
    key('keydown', name, rest)
    const at = events.at(-1)[1]
    slider.position = at
    await 0
    return at
  }
  slider.position = 4.2
  assert.deepEqual([await to('ArrowRight'), await to('ArrowLeft'), await to('PageUp'), await to('PageDown'), await to('ArrowRight', { shiftKey: true })], [5, 4, 8, 4, 8])
  assert.deepEqual([await to('End'), await to('Home')], [12, 0])
  assert.equal(cap(), 0)
  pointer('pointerdown')
  type('10')
  slider.position = 3
  await 0
  assert.deepEqual([held, cap()], [[10], 62.5], 'The song does not pull the cap out of the hand')
  const { length } = events
  pointer('pointerup')
  send('change')
  assert.deepEqual(events.slice(length).map(([, at]) => at), [10], 'It asks once, when the hand lets go')
  slider.position = 3
  await 0
  assert.equal(cap(), 18.75)
})

test('the digits slide without a new layout and count the places they need', async t => {
  const { mount } = page(t)
  const digits = await mount('slide-digits', { label: 'Bar and beat', value: '1.1.1' })
  const strips = () => [...digits.shadowRoot.querySelectorAll('.strip')]
  const [first] = strips()
  const read = () => strips().map(el => -Number(el.style.transform.match(/-?\d+/)[0]) / 10).join('')
  digits.value = '3.4.2'
  await 0
  assert.equal(read(), '342')
  assert.equal(strips()[0], first)
  digits.value = '16.4.2'
  await digits.updateComplete
  assert.equal(read(), '1642')
})

test('keys, numbers and faders name themselves and report what they switch', async t => {
  const { mount, heard, window } = page(t)
  const key = await mount('soft-key', { label: 'Loop' })
  const button = key.shadowRoot.querySelector('button')
  assert.deepEqual([button.getAttribute('aria-label'), button.hasAttribute('aria-pressed')], ['Loop', false])
  Object.assign(key, { pressed: false, disabled: true })
  await key.updateComplete
  assert.deepEqual([button.getAttribute('aria-pressed'), button.disabled], ['false', true])
  Object.assign(key, { disabled: false, busy: true })
  await key.updateComplete
  assert.deepEqual([button.getAttribute('aria-busy'), button.disabled], ['true', true])
  // A host only listens for the click. It never has to ask whether the key waits.
  let clicks = 0
  key.addEventListener('click', () => clicks++)
  for (const [state, heard] of [[{ busy: true }, 0], [{ busy: false, disabled: true }, 0], [{ disabled: false }, 2]]) {
    clicks = 0
    Object.assign(key, state)
    await key.updateComplete
    // On the button, and on the element around it.
    button.dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true, cancelable: true }))
    key.click()
    assert.equal(clicks, heard, JSON.stringify(state))
  }
  const orb = await mount('water-orb', { label: 'Play' }), asked = heard(orb, 'orb-toggle')
  const ball = orb.shadowRoot.querySelector('button')
  ball.click()
  assert.deepEqual([asked, orb.on, ball.hasAttribute('aria-pressed')], [[['toggle', true]], false, false], 'The owner decides')
  Object.assign(orb, { on: true, toggle: true })
  await orb.updateComplete
  assert.equal(ball.getAttribute('aria-pressed'), 'true')
})

test('every element takes its look from its own variables alone', () => {
  for (const [file, families] of [
    ['soft-key', ['key']], ['drag-number', ['number']], ['song-slider', ['slider']], ['water-orb', ['orb']], ['slide-digits', ['digits']],
    ['stream-fader', ['fader']], ['twin-meter', ['meter']], ['still-glass', ['glass']], ['orb-bar', ['bar']],
    // It is slide-digits with a hand on it, so their size is its size.
    ['place-field', ['place', 'digits']],
  ]) {
    const source = readFileSync('examples/mixer/waterfallmusic/' + file + '.ts', 'utf8')
    const own = new Set([...source.matchAll(/(--[a-z-]+):/g)].map(([, name]) => name))
    const asked = [...source.matchAll(/var\((--[a-z-]+)/g)].map(([, name]) => name).filter(name => !own.has(name))
    assert.ok(asked.length > 0, file)
    assert.deepEqual(asked.filter(name => !families.some(family => name.startsWith('--' + family + '-'))), [], file)
    // None of them may know that there is a song project.
    assert.doesNotMatch(source, /sdk\/(transport|project|sequence|monitor)'/, file)
  }
})

async function desk(t) {
  const tab = page(t)
  // jsdom has no popovers.
  tab.window.HTMLElement.prototype.hidePopover = () => {}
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
  const named = (tag, name) => [...root.querySelectorAll(tag)].find(el => el.label === name)
  return {
    ...tab, project, transport, bar, root, settle, bounced: () => bounces,
    number: name => named('drag-number', name), key: name => named('soft-key', name),
    slider: root.querySelector('song-slider'), orb: root.querySelector('water-orb'), fader: root.querySelector('stream-fader'),
    place: root.querySelector('place-field'), named,
    read: () => [root.querySelector('place-field').shadowRoot.querySelector('slide-digits').value, root.querySelector('.time').value],
  }
}

test('every control of the bar edits the song, and shows edits made elsewhere', async t => {
  const tab = await desk(t)
  const { project, number, key, settle, transport, bounced, root, fader } = tab
  const field = name => number(name).shadowRoot.querySelector('input')
  const type = async (name, n) => {
    const { type, key } = hand(tab, field(name))
    type(String(n))
    key('keydown', 'Enter')
    await settle()
    assert.equal(field(name).value, String(n))
  }
  await type('BPM', 97)
  await type('Swing', 35)
  await type('Root Hz', 196)
  await type('Concert A', 432.5)
  await type('Main volume', 31)
  const read = () => [project.sequence.tempo, project.settings.audioSwing, project.settings.audioRoot, project.receiver.tuning, project.settings.audioLevel]
  assert.deepEqual(read(), [97, 35, 196, 432.5, 31])
  const range = fader.shadowRoot.querySelector('input')
  assert.equal(range.value, '31')
  hand(tab, range).type('64')
  await settle()
  assert.deepEqual([project.settings.audioLevel, field('Main volume').value], [64, '64'])
  project.sequence.clock(140)
  project.receiver.tuneA(442)
  await settle()
  assert.deepEqual([number('BPM').value, number('Concert A').value], [140, 442])
  const { loop } = transport
  key('Loop').click()
  await settle()
  assert.equal(transport.loop, !loop)
  assert.equal(key('Loop').pressed, !loop)
  key('Export WAV').click()
  assert.equal(root.querySelector('[role=alert]'), null)
  await settle()
  assert.equal(bounced(), 1)
  assert.match(root.querySelector('[role=alert]').textContent, /Clipping detected/)
})

test('the export key waits for the song and then says what went wrong', async t => {
  const { bar, key, root, settle } = await desk(t)
  let fail
  bar.encode = () => new Promise((_, reject) => { fail = reject })
  key('Export WAV').click()
  await settle()
  assert.equal(key('Rendering…').shadowRoot.querySelector('button').disabled, true)
  fail(Error('Nothing to export'))
  await settle()
  assert.equal(key('Export WAV').shadowRoot.querySelector('button').disabled, false)
  assert.equal(root.querySelector('[role=alert]').textContent, 'Nothing to export')
})

test('two clicks on the export key render the song once', async t => {
  const { bar, key, settle } = await desk(t)
  const done = []
  let started = 0
  bar.encode = () => { started++; return new Promise(resolve => done.push(resolve)) }
  key('Export WAV').click()
  await settle()
  key('Rendering…').click()
  await settle()
  assert.equal(started, 1)
  for (const resolve of done) resolve({ blob: undefined, clipped: false })
  await settle()
  key('Export WAV').click()
  assert.equal(started, 2, 'Once it is done, the next click counts')
  for (const resolve of done) resolve({ blob: undefined, clipped: false })
})

test('a host with an export window opens it, and the panel gets out of its way', async t => {
  const { bar, key, root, bounced, window, resize } = await desk(t)
  const done = []
  window.HTMLElement.prototype.hidePopover = function () { done.push('close ' + this.className) }
  await resize(root.querySelector('orb-bar'), 360)
  bar.openExport = () => done.push('open')
  key('Export WAV').click()
  assert.deepEqual([done, bounced()], [['close panel', 'open'], 0])
  assert.equal(root.querySelector('[role=alert]'), null)
})

test('dragging the tempo changes the clock once, when the hand lets go', async t => {
  const tab = await desk(t)
  const { project, number, settle } = tab
  let clocks = 0
  const { clock } = project.sequence
  project.sequence.clock = function (...args) { clocks++; return clock.apply(this, args) }
  const { pointer } = hand(tab, number('BPM').shadowRoot.querySelector('label'))
  pointer('pointerdown', 50, 50)
  for (let x = 51; x < 90; x++) pointer('pointermove', x, 50)
  await settle()
  assert.deepEqual([clocks, project.sequence.tempo], [0, 120])
  pointer('pointerup', 89, 50)
  await settle()
  assert.equal(clocks, 1)
  assert.equal(project.sequence.tempo, number('BPM').value)
  assert.ok(project.sequence.tempo > 120)
})

test('tempo, tuning and track removal can be undone in order', async t => {
  const { project, number, window, sdk, transport } = await desk(t)
  project.addMidiTrack()
  const [n] = project.tracks.midi
  project.sequence.renameChannel(n, 'Bass')
  project.addMidiTrack()
  const history = new sdk.MusicHistory(new sdk.MusicDocuments(project, transport))
  t.after(() => history.close())
  project.removeMidiTrack(n)
  history.look()
  for (const [name, value] of [['BPM', 90], ['Swing', 10], ['Root Hz', 98], ['Concert A', 443], ['Main volume', 40]])
    number(name).dispatchEvent(new window.CustomEvent(name === 'BPM' ? 'number-change' : 'number-input', { detail: value }))
  assert.equal(project.sequence.tempo, 90)
  assert.ok(history.undo())
  assert.equal(project.sequence.tempo, 120)
  assert.ok(history.undo())
  assert.equal(project.sequence.channelName(n), 'Bass')
})

test('the slider and the digits follow songs of any length, tempo and meter', async t => {
  const { project, transport, settle, read, slider, window } = await desk(t)
  const { sequence: s } = project
  const seek = beat => slider.dispatchEvent(new window.CustomEvent('seek', { detail: beat }))
  assert.deepEqual([slider.bars, slider.beats, read()], [1, 4, ['1.1.1', '0:00.0']])
  s.setStep(1, 5, { velocity: 90, bar: 4 })
  transport.seek(4.5)
  await settle()
  assert.deepEqual([slider.bars, slider.position, read()], [4, 9, ['3.2.1', '0:04.5']])
  // A beat is a repeating fraction of a second at most tempos. No step may read as the one before it.
  for (const tempo of [30, 97, 133, 187, 300]) {
    s.clock(tempo)
    await settle()
    assert.equal(slider.bars, 4)
    for (let beat = 0; beat < 16; beat++) {
      seek(beat)
      await settle()
      assert.deepEqual([read()[0], Math.round(slider.position * 1e6) / 1e6], [1 + Math.floor(beat / 4) + '.' + (beat % 4 + 1) + '.1', beat], tempo + ' BPM, beat ' + beat)
    }
  }
  s.clock(50)
  seek(9)
  await settle()
  assert.deepEqual(read(), ['3.2.1', '0:10.8'], 'A tenth is not lost in rounding')
  // Seven eighths: seven beats of two sixteenths each.
  s.clock(120, 14)
  seek(7)
  await settle()
  assert.deepEqual([slider.beats, slider.steps, read()[0]], [7, 2, '2.1.1'])
  // The same twelve sixteenths, in threes and in sixes.
  for (const [beats, unit, at, time] of [[3, 4, '2.3.1', '0:02.5'], [6, 8, '2.5.1', '0:02.5'], [12, 16, '2.9.1', '0:02.5']]) {
    s.setSignature(beats, unit)
    seek((20 * unit) / 16)
    await settle()
    assert.deepEqual([slider.beats, read()], [beats, [at, time]], beats + '/' + unit)
  }
  // One single step, an eighth of a second long. It is a bar of 1/16.
  s.setStep(1, 5, { velocity: 90 })
  s.clock(120, 1)
  await settle()
  const range = slider.shadowRoot.querySelector('input')
  assert.deepEqual([transport.duration, range.max], [0.125, '1'])
  seek(1)
  await settle()
  assert.equal(transport.position, 0.125)
  assert.equal(slider.shadowRoot.querySelector('.played').style.transform, 'scaleX(1.00000)', 'The end of the song is the end of the slot')
})

test('a hand on the slider reads out where the song would land, and moves it only on release', async t => {
  const tab = await desk(t)
  const { transport, settle, read, slider } = tab
  tab.project.sequence.setStep(1, 5, { velocity: 90, bar: 4 })
  await settle()
  const seeks = [], { seek } = transport
  transport.seek = at => { seeks.push(at); seek(at) }
  const { pointer, type } = hand(tab, slider.shadowRoot.querySelector('input'))
  pointer('pointerdown')
  type('5')
  type('9.5')
  await settle()
  assert.deepEqual([read(), seeks, transport.position], [['3.2.3', '0:04.7'], [], 0])
  pointer('pointerup')
  await settle()
  assert.deepEqual([seeks, read()], [[4.75], ['3.2.3', '0:04.7']])
})

test('another song in the same bar shows its own length, tempo and tuning', async t => {
  const { sdk, bar, settle, slider, number } = await desk(t)
  const project = new sdk.MusicProject(), transport = new sdk.MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  project.sequence.clock(90)
  project.sequence.setStep(1, 5, { velocity: 90, bar: 2 })
  project.receiver.tuneA(432)
  bar.transport = transport
  await settle()
  assert.deepEqual([slider.bars, number('BPM').value, number('Concert A').value], [2, 90, 432])
  transport.seek(2)
  await settle()
  assert.equal(slider.position, 3)
})

test('nothing that was begun in one song ends in the next one', async t => {
  const tab = await desk(t)
  const { sdk, bar, project, transport, settle, number, place, slider, window, resize } = tab
  const field = name => number(name).shadowRoot.querySelector('input')
  const documents = new sdk.MusicDocuments(project, transport)
  await resize(slider, 1020)
  /** A saved song of four bars. */
  const saved = tempo => {
    project.sequence.clock(tempo)
    project.sequence.setStep(1, 5, { velocity: 90, bar: 4 })
    project.receiver.tuneA(tempo + 340)
    return documents.save()
  }
  const songs = [saved(90), saved(100)]
  const other = async () => {
    // The last song we saved is still loaded. Open the other one first.
    documents.load(songs[0])
    songs.reverse()
    await settle()
    return project.sequence.tempo
  }
  const read = () => [project.sequence.tempo, project.receiver.tuning, project.settings.audioSwing, transport.position]
  const begin = {
    'typed tempo': () => hand(tab, field('BPM')).type('177'),
    'typed tuning': () => hand(tab, field('Concert A')).type('466'),
    'typed swing': () => hand(tab, field('Swing')).type('31'),
    'typed place': () => hand(tab, place.shadowRoot.querySelector('input')).type('3.1.1'),
    'turned wheel': () => number('BPM').shadowRoot.querySelector('label').dispatchEvent(new window.WheelEvent('wheel', { deltaY: -1, cancelable: true })),
    'dragged tempo': () => {
      const { pointer } = hand(tab, number('BPM').shadowRoot.querySelector('label'))
      pointer('pointerdown', 100, 100)
      pointer('pointermove', 100, 70)
    },
    'dragged song': () => {
      const cap = hand(tab, slider.shadowRoot.querySelector('input'))
      cap.pointer('pointerdown')
      cap.type('9')
    },
  }
  const end = {
    'typed tempo': () => hand(tab, field('BPM')).key('keydown', 'Enter'),
    'typed tuning': () => hand(tab, field('Concert A')).key('keydown', 'Enter'),
    'typed swing': () => field('Swing').blur(),
    'typed place': () => hand(tab, place.shadowRoot.querySelector('input')).key('keydown', 'Enter'),
    'turned wheel': () => new Promise(done => window.setTimeout(done, 400)),
    'dragged tempo': () => hand(tab, number('BPM').shadowRoot.querySelector('label')).pointer('pointerup', 100, 70),
    'dragged song': () => hand(tab, slider.shadowRoot.querySelector('input')).send('change'),
  }
  const wrong = []
  for (const name of Object.keys(begin)) {
    const focus = { 'typed tempo': 'BPM', 'turned wheel': 'BPM', 'typed tuning': 'Concert A', 'typed swing': 'Swing' }[name]
    if (focus) field(focus).focus()
    begin[name]()
    await settle()
    const tempo = await other()
    await end[name]()
    await settle()
    const now = read()
    if (now.join() !== [tempo, tempo + 340, 0, 0].join()) wrong.push(name + ' ' + now)
    window.document.activeElement?.blur()
  }
  assert.deepEqual(wrong, [])
  // Another transport is another song as well.
  const project2 = new sdk.MusicProject(), transport2 = new sdk.MusicTransport(project2)
  t.after(() => { transport2.close(); project2.close() })
  hand(tab, field('BPM')).type('177')
  bar.transport = transport2
  await settle()
  hand(tab, field('BPM')).key('keydown', 'Enter')
  assert.equal(project2.sequence.tempo, 120)
})

test('the place in the song is dragged, typed and stepped number by number', async t => {
  const tab = page(t)
  const place = await tab.mount('place-field', { label: 'Position', bar: 12, unit: 8, song: 120 })
  const events = tab.heard(place, 'place-input', 'place-change')
  const root = place.shadowRoot, field = root.querySelector('input'), digits = root.querySelector('slide-digits')
  const shown = async () => { await 0; await digits.updateComplete; return digits.value }
  place.value = 12
  assert.equal(await shown(), '02.1.1', 'Ten bars need two places from the start')
  place.value = -4
  assert.equal(await shown(), '-01.5.1', 'A count-in counts up to the first bar')
  place.value = 12
  await shown()
  // Three numbers of 20 px, side by side. Eight pixels are one step of the number that is held.
  ;[...digits.shadowRoot.querySelectorAll('.group')].forEach((group, i) => {
    group.getBoundingClientRect = () => ({ left: 20 * i })
  })
  const { pointer } = hand(tab, root.querySelector('div'))
  for (const [x, step] of [[10, 12], [30, 2], [50, 1]]) {
    pointer('pointerdown', x, 100)
    pointer('pointermove', x, 98)
    pointer('pointermove', x, 76)
    pointer('pointermove', x, 84)
    assert.deepEqual(events.splice(0), [['input', 12 + 3 * step], ['input', 12 + 2 * step]], 'A drag at ' + x)
    assert.equal(await shown(), step === 12 ? '04.1.1' : step === 2 ? '02.3.1' : '02.2.1')
    pointer('pointerup', x, 84)
    assert.deepEqual(events.splice(0), [['change', 12 + 2 * step]])
    assert.equal(await shown(), '02.1.1', 'The owner has not moved')
  }
  // A click takes one number to type over.
  pointer('pointerdown', 30, 100)
  pointer('pointerup', 31, 100)
  assert.deepEqual([events, root.activeElement, field.value.slice(field.selectionStart, field.selectionEnd)], [[], field, '1'])
  const { key, type } = hand(tab, field)
  type('3.2.2')
  place.value = 13
  await 0
  assert.equal(field.value, '3.2.2', 'The song does not type into it')
  key('keydown', 'Enter')
  key('keyup', 'Enter')
  assert.deepEqual(events.splice(0), [['input', 27], ['change', 27]])
  // Past the end is the last sixteenth. What is no place changes nothing.
  type('99')
  key('keydown', 'Enter')
  assert.deepEqual(events.splice(0), [['input', 119], ['change', 119]])
  type('1.2.3.4')
  key('keydown', 'Enter')
  assert.deepEqual([events, field.value], [[], '02.1.2'])
  // Escape gives up without closing the window in front.
  let escaped = 0
  tab.window.addEventListener('keydown', e => { if (e.key === 'Escape') escaped++ })
  type('7')
  key('keydown', 'Escape')
  assert.deepEqual([events, field.value, escaped], [[], '02.1.2', 0])
  key('keydown', 'Escape')
  assert.equal(escaped, 1)
  // Arrows walk between the numbers and turn one. A held key is one edit.
  key('keydown', 'ArrowLeft')
  key('keydown', 'ArrowLeft')
  key('keydown', 'ArrowUp')
  key('keydown', 'ArrowUp')
  key('keyup', 'ArrowUp')
  assert.deepEqual(events.splice(0), [['input', 25], ['input', 37], ['change', 37]])
  assert.match(field.getAttribute('aria-valuetext'), /^Bar 4, beat 1, sixteenth 2$/, 'A reader hears what the keys did')
  // Space is a shortcut of the page.
  const heard = []
  tab.window.addEventListener('keydown', e => heard.push([e.key, e.composedPath()[0].localName]))
  key('keydown', ' ')
  assert.deepEqual(heard, [[' ', 'place-field']])
})

test('a typed place moves a stopped song at once and a running one when the hand lets go', async t => {
  const { project, transport, place, settle, read, window } = await desk(t)
  project.sequence.setStep(1, 5, { velocity: 90, bar: 4 })
  await settle()
  const cues = [], cue = transport.cue
  transport.cue = step => { cues.push(step); cue(step) }
  const tell = (name, detail) => place.dispatchEvent(new window.CustomEvent(name, { detail }))
  tell('place-input', 21)
  await settle()
  assert.deepEqual([cues, read()], [[21], ['2.2.2', '0:02.6']])
  // Swing makes an even sixteenth late. The cursor goes where it sounds.
  project.tune({ audioSwing: 50 })
  tell('place-change', 23)
  await settle()
  assert.equal(read()[0], '2.2.4')
  Object.defineProperty(transport, 'starting', { value: true, configurable: true })
  tell('place-input', 40)
  assert.deepEqual(cues, [21, 23])
  tell('place-change', 41)
  assert.deepEqual(cues, [21, 23, 41])
})

test('two marks under the song set the part that repeats', async t => {
  const tab = page(t)
  const slider = await tab.mount('song-slider', { label: 'Song position', bars: 4, beats: 4 })
  // 640 px for 16 beats, from x = 10 on: a beat is 40 px and a sixteenth ten.
  await tab.resize(slider, 660)
  const marks = () => [...slider.shadowRoot.querySelectorAll('.mark')]
  const line = () => slider.shadowRoot.querySelector('.line')
  assert.equal(marks().length, 0, 'Nothing repeats')
  slider.loop = { start: 0, length: 16 }
  await slider.updateComplete
  assert.deepEqual(marks().map(el => el.getAttribute('aria-label')), ['Loop start', 'Loop end'])
  assert.equal(line(), null, 'The whole song needs no line')
  const scrubs = [], events = []
  // The page has an Object of its own, so copy what it sends.
  slider.addEventListener('loop-change', ({ detail }) => events.push({ ...detail }))
  slider.addEventListener('seek', () => assert.fail('No mark moves the cursor'))
  slider.addEventListener('scrub', e => scrubs.push(e.detail))
  const pull = async (el, from, ...to) => {
    const { pointer } = hand(tab, el)
    pointer('pointerdown', from, 40)
    for (const x of to) pointer('pointermove', x, 40)
    await slider.updateComplete
    const drawn = marks().map(el => el.getAttribute('aria-valuetext'))
    pointer('pointerup', to.at(-1), 40)
    if (events.length) slider.loop = events.at(-1)
    await slider.updateComplete
    return drawn
  }
  assert.deepEqual(await pull(marks()[0], 10, 90, 172), ['Bar 2, beat 1, sixteenth 1', 'Bar 5, beat 1, sixteenth 1'])
  assert.deepEqual([scrubs, events], [[2, 4], [{ start: 4, length: 12 }]], 'One edit, when the hand lets go')
  await pull(marks()[1], 650, 341)
  assert.deepEqual(events.at(-1), { start: 4, length: 4.25 }, 'It rests on a sixteenth')
  assert.ok(line())
  await pull(line(), 200, 239)
  assert.deepEqual(events.at(-1), { start: 5, length: 4.25 }, 'The line moves both')
  await pull(line(), 200, 2000)
  assert.deepEqual(events.at(-1), { start: 11.75, length: 4.25 }, 'It stays in the song')
  // The two marks never pass each other.
  await pull(marks()[0], 480, 2000)
  assert.deepEqual(events.at(-1), { start: 15.75, length: 0.25 })
  // They lie under one finger now. The left half is the start, whichever mark is on top.
  await pull(marks()[1], 641, 561)
  assert.deepEqual(events.at(-1), { start: 13.75, length: 2.25 })
  // In a long song a hand can only hit bars.
  Object.assign(slider, { bars: 64, loop: { start: 0, length: 256 } })
  await slider.updateComplete
  await pull(marks()[0], 10, 57)
  assert.deepEqual(events.at(-1), { start: 20, length: 236 })
  // The keyboard reaches every sixteenth.
  Object.assign(slider, { bars: 4, loop: { start: 4, length: 4 } })
  await slider.updateComplete
  for (const [mark, name, rest, start, length] of [
    [0, 'ArrowRight', {}, 4.25, 3.75], [0, 'ArrowLeft', { shiftKey: true }, 3, 5], [1, 'PageUp', {}, 4, 8], [1, 'End', {}, 4, 12],
    [1, 'Home', {}, 4, 0.25], [0, 'Home', {}, 0, 8], [0, 'End', {}, 7.75, 0.25],
  ]) {
    hand(tab, marks()[mark]).key('keydown', name, rest)
    assert.deepEqual(events.at(-1), { start, length }, name)
  }
  // The line has the keys of Live's loop brace, and Ctrl or Cmd works on all three.
  for (const [mark, name, rest, start, length] of [
    ['line', 'ArrowRight', {}, 4.25, 4], ['line', 'ArrowUp', {}, 8, 4], ['line', 'ArrowDown', {}, 0, 4], ['line', 'End', {}, 12, 4],
    ['line', 'ArrowUp', { ctrlKey: true }, 4, 8], ['line', 'ArrowDown', { metaKey: true }, 4, 2],
    ['line', 'ArrowRight', { ctrlKey: true }, 4, 4.25], [0, 'ArrowLeft', { ctrlKey: true }, 4, 3.75], [1, 'ArrowUp', { ctrlKey: true }, 4, 8],
  ]) {
    hand(tab, mark === 'line' ? line() : marks()[mark]).key('keydown', name, rest)
    assert.deepEqual(events.at(-1), { start, length }, [mark, name].join())
  }
  const count = events.length
  hand(tab, line()).key('keydown', 'ArrowUp', { altKey: true })
  hand(tab, line()).key('keydown', 'PageUp', { ctrlKey: true })
  assert.equal(events.length, count, 'The browser keeps the other keys')
  slider.loop = { start: 0, length: 0.25 }
  await slider.updateComplete
  hand(tab, marks()[1]).key('keydown', 'ArrowDown', { ctrlKey: true })
  assert.deepEqual(events.at(-1), { start: 0, length: 0.25 }, 'A sixteenth is the shortest loop')
  line().dispatchEvent(new tab.window.MouseEvent('dblclick', { bubbles: true }))
  assert.deepEqual(events.at(-1), { start: 0, length: 16 })
})

test('the marks belong to the loop of the song, in any meter', async t => {
  const { project, transport, slider, key, settle, read, window } = await desk(t)
  const { sequence: s } = project
  s.setStep(1, 5, { velocity: 90, bar: 4 })
  s.clock(120, 12)
  s.setSignature(6, 8)
  await settle()
  const tell = (name, detail) => slider.dispatchEvent(new window.CustomEvent(name, { detail }))
  assert.deepEqual({ ...slider.loop }, { start: 0, length: 24 })
  tell('scrub', 7.5)
  await settle()
  assert.equal(read()[0], '2.2.2', 'The digits read out the mark while it moves')
  tell('loop-change', { start: 6, length: 6.5 })
  await settle()
  assert.deepEqual([{ ...transport.loopRange }, { ...slider.loop }, read()[0]], [{ start: 12, length: 13 }, { start: 6, length: 6.5 }, '1.1.1'])
  key('Loop').click()
  await settle()
  assert.equal(slider.loop, undefined, 'A song that ends has no marks')
  key('Loop').click()
  await settle()
  assert.deepEqual({ ...slider.loop }, { start: 6, length: 6.5 })
  tell('loop-change', { start: 0, length: 24 })
  await settle()
  assert.equal(transport.chosenRange, undefined)
})

test('the loop can be typed as a start and a length', async t => {
  const tab = await desk(t)
  const { project, transport, named, settle } = tab
  project.sequence.setStep(1, 1, { velocity: 90, bar: 4 })
  await settle()
  const field = name => named('place-field', name)
  const shown = () => ['Loop start', 'Loop length'].map(name => field(name).shadowRoot.querySelector('slide-digits').value)
  const type = async (name, text) => {
    const { type, key } = hand(tab, field(name).shadowRoot.querySelector('input'))
    type(text)
    key('keydown', 'Enter')
    await settle()
  }
  assert.deepEqual(shown(), ['1.1.1', '4.0.0'])
  assert.equal(transport.chosenRange, undefined)
  await type('Loop length', '1.2')
  assert.deepEqual({ ...transport.loopRange }, { start: 0, length: 24 })
  await type('Loop start', '2.3.2')
  assert.deepEqual({ ...transport.loopRange }, { start: 25, length: 24 })
  assert.deepEqual(shown(), ['2.3.2', '1.2.0'])
  await type('Loop start', '4.1')
  assert.deepEqual({ ...transport.loopRange }, { start: 48, length: 16 }, 'It ends with the song')
  await type('Loop length', '9')
  assert.deepEqual({ ...transport.loopRange }, { start: 48, length: 16 })
  await type('Loop length', '0')
  assert.deepEqual({ ...transport.loopRange }, { start: 48, length: 1 }, 'A loop is never nothing')
  assert.equal(shown()[1], '0.0.1')
  await type('Loop start', '1')
  await type('Loop length', '4')
  assert.equal(transport.chosenRange, undefined, 'All of it is no range')
})

test('the beats, the metronome and the tapped tempo have one control each', async t => {
  const tab = await desk(t)
  const { project, transport, number, key, settle, window, named } = tab
  const { sequence: s } = project
  const menu = name => named('music-dropdown', name)
  const pick = async (name, id) => {
    menu(name).dispatchEvent(new window.CustomEvent('drop-choose', { detail: id }))
    await settle()
    assert.equal(menu(name).value, id, name)
  }
  const { type, key: press } = hand(tab, number('Beats in a bar').shadowRoot.querySelector('input'))
  type('7')
  press('keydown', 'Enter')
  await settle()
  // Seven quarters do not fit in 24 steps, so six is the most.
  assert.deepEqual([{ ...s.signature }, s.length], [{ beats: 6, unit: 4 }, 24])
  type('3')
  press('keydown', 'Enter')
  await settle()
  await pick('Beat length', '8')
  assert.deepEqual([{ ...s.signature }, s.length], [{ beats: 3, unit: 8 }, 6])
  s.setSignature(12, 8)
  await settle()
  assert.deepEqual([number('Beats in a bar').value, menu('Beat length').value], [12, '8'], 'An edit from elsewhere shows')
  menu('Beat length').dispatchEvent(new window.CustomEvent('drop-choose', { detail: '4' }))
  assert.deepEqual({ ...s.signature }, { beats: 12, unit: 8 }, 'Twelve quarters do not fit')
  // The switch, from the bar and from elsewhere.
  key('Metronome').click()
  await settle()
  assert.deepEqual([transport.metronome.describe().on, key('Metronome').pressed], [true, true])
  transport.metronome.set({ on: false })
  await settle()
  assert.equal(key('Metronome').pressed, false)
  for (const [name, id] of [['Count-in', '2'], ['Metronome rhythm', '1/8T'], ['Metronome sound', 'Wood']]) await pick(name, id)
  assert.deepEqual({ ...transport.metronome.describe() }, { on: false, countIn: 2, rhythm: '1/8T', sound: 'Wood' })
  assert.doesNotMatch(tab.bar.shadowRoot.textContent, /Plays|While recording/)
  // Seven sixteenths have no room for triplets. The choice waits for a bar that has.
  s.setSignature(7, 16)
  await settle()
  assert.equal(menu('Metronome rhythm').value, 'auto')
  s.setSignature(4, 4)
  await settle()
  assert.equal(menu('Metronome rhythm').value, '1/8T')
  // Until then the list shows Auto. Choosing it there is a choice like any other.
  popovers(window)
  s.setSignature(7, 16)
  await settle()
  const rhythm = menu('Metronome rhythm')
  ;(await openMenu(rhythm)).find(row => row.dataset.id === 'auto').click()
  await settle()
  assert.equal(transport.metronome.describe().rhythm, 'auto')
  s.setSignature(4, 4)
  await settle()
  assert.equal(rhythm.value, 'auto')
  // Every tap counts once, with a finger, a mouse or a key.
  const taps = []
  transport.tap = at => taps.push(at)
  const tap = key('Tap tempo'), button = tap.shadowRoot.querySelector('button')
  hand(tab, button).pointer('pointerdown')
  assert.equal(taps.length, 0, 'A press outside of the shadow root is not heard without composed')
  tap.dispatchEvent(new window.PointerEvent('pointerdown', { button: 0 }))
  tap.dispatchEvent(new window.MouseEvent('click', { detail: 1 }))
  assert.equal(taps.length, 1)
  tap.dispatchEvent(new window.MouseEvent('click', { detail: 0 }))
  assert.equal(taps.length, 2)
})

test('what does not fit in the bar is behind its one key', async t => {
  const { root, resize } = await desk(t)
  const bar = root.querySelector('orb-bar')
  const slots = where => [...bar.shadowRoot.querySelectorAll(where + ' slot')].map(slot => slot.name)
  for (const [width, ...panel] of [
    [1440, 'settings', 'tuning'], [1200, 'settings', 'tuning'],
    [1199, 'beat', 'settings', 'tuning', 'output'], [940, 'beat', 'settings', 'tuning', 'output'],
    [939, 'beat', 'settings', 'feel', 'tuning', 'output'], [320, 'beat', 'settings', 'feel', 'tuning', 'output'],
  ]) {
    await resize(bar, width)
    assert.deepEqual(slots('.panel'), panel, 'Behind the key at ' + width)
    const row = slots('.row')
    for (const name of ['keys', 'clock', 'pace', 'level', 'more-icon']) assert.ok(row.includes(name), name + ' at ' + width)
    // Each control has one place. Only what the volume shows twice is left out.
    const all = [...row, ...panel]
    assert.deepEqual([...new Set(all)], all)
    for (const el of bar.children)
      assert.ok(['orb', 'slider', ...all].includes(el.slot) || (width < 940 && /^level-/.test(el.slot)), el.slot + ' at ' + width)
  }
})

test('Escape closes the panel of the bar and nothing else', async t => {
  const { window, root } = await desk(t)
  const section = root.querySelector('orb-bar').shadowRoot.querySelector('section')
  const panel = section.querySelector('.panel')
  // jsdom has no popovers. This is all the bar uses of one.
  const toggle = newState => panel.dispatchEvent(Object.assign(new window.Event('beforetoggle'), { newState }))
  let closed = 0
  panel.hidePopover = () => { closed++; toggle('closed') }
  // What the page would do with the key: it closes the window in front.
  let reached = 0
  window.addEventListener('keydown', () => reached++)
  const press = (from, key) => {
    const event = new window.KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true })
    from.dispatchEvent(event)
    return event.defaultPrevented
  }
  const key = section.querySelector('.row soft-key').shadowRoot.querySelector('button')
  assert.deepEqual([press(key, 'Escape'), reached, closed], [false, 1, 0], 'Closed, the bar leaves the key alone')
  for (const from of [key, panel, root.querySelector('[slot="settings"]')]) {
    reached = closed = 0
    toggle('open')
    assert.deepEqual([press(from, 'a'), reached, closed], [false, 1, 0], 'Other keys go on to the page')
    assert.deepEqual([press(from, 'Escape'), reached, closed], [true, 1, 1])
    assert.equal(section.querySelector('.row soft-key').shadowRoot.activeElement, key, 'The key that opened it has the focus')
    assert.deepEqual([press(from, 'Escape'), reached, closed], [false, 2, 1], 'The next one belongs to the page again')
  }
})

/** A clock that ticks by hand. */
const byHand = ({ window, project, sdk }) => Object.defineProperty(Object.assign(new window.EventTarget(), {
  project, position: 0, playing: true, starting: false, loop: true, duration: 2, error: '', midi: new window.EventTarget(),
  metronome: new sdk.Metronome(), songSteps: 16, loopRange: { start: 0, length: 16 },
}), 'place', { get() { return project.sequence.stepAt(this.position) } })

test('a tick moves the cap, the digits and the light, and nothing else', async t => {
  const tab = await desk(t)
  const { window, bar, root, settle, orb } = tab
  const clock = byHand(tab)
  bar.transport = clock
  await settle()
  assert.deepEqual([orb.on, orb.label], [true, 'Pause mix'])
  const touched = new Set()
  const observer = new window.MutationObserver(list => {
    for (const { target, attributeName, type } of list) touched.add(target.localName + '.' + target.className + ' ' + (attributeName ?? type))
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
    await 0
  }
  await settle()
  assert.equal(renders, 0)
  // The hidden range and the texts follow once a beat, for a screen reader.
  assert.deepEqual([...touched].sort(), ['div.carrier style', 'i.played style', 'input. aria-valuenow', 'input. aria-valuetext', 'span.strip style'])
  observer.disconnect()
  Object.assign(clock, { playing: false })
  clock.dispatchEvent(new window.Event('change'))
  await settle()
  assert.deepEqual([orb.on, orb.label], [false, 'Play mix'])
})

test('the light ends at the handle of the volume, and dies away after the song', async t => {
  const tab = await desk(t)
  const { bar, project, settle, fader, orb } = tab
  let peaks = [1, 0.1]
  project.audio.enabled = true
  project.audio.meterLevels = id => (assert.equal(id, 'Master'), peaks)
  const clock = byHand(tab)
  bar.transport = clock
  await settle()
  const round = levels => Array.from(levels, n => Math.round(n * 100) / 100)
  // The output is taken after the volume, which is 1 at 55 and 0.4 at 22.
  bar.shine(1000)
  assert.deepEqual(round(fader.levels), [0.55, 0.37])
  assert.equal(orb.level, fader.levels)
  project.tune({ audioLevel: 22 })
  peaks = [0.4, 0]
  bar.shine(9000)
  assert.deepEqual(round(fader.levels), [0.22, 0])
  Object.assign(clock, { playing: false })
  project.audio.enabled = false
  bar.shine(9050)
  assert.deepEqual(round(fader.levels), [0.14, 0])
  assert.equal(bar.alive, true)
  bar.shine(9500)
  assert.deepEqual([round(fader.levels), bar.alive], [[0, 0], false])
})

import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { test } from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'

// Keep the DOM and controller stand-ins local, including in the shared suite.
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { focusedKey } from './src/controls/focused-key'
    export { InputDispatcher } from './src/controls/input-dispatcher'
    export { Devices } from './src/controls/devices'
    export { PilotControls } from './src/controls/pilot'
    export { route } from './src/controls/bindings'
  ` },
  banner: { js: `
    // Node's EventTarget needs an options object to remove capture listeners.
    class TestWindow extends EventTarget {
      removeEventListener(type, listener, options) {
        super.removeEventListener(type, listener, options === true ? { capture: true } : options)
      }
    }
    export const window = new TestWindow(), document = new EventTarget()
    document.getSelection = () => ({ isCollapsed: true })
    export class HTMLElement extends EventTarget { matches() { return false } }
    export class HTMLButtonElement extends HTMLElement {}
    export class HTMLInputElement extends HTMLElement {}
    class HTMLTextAreaElement extends HTMLElement {}
    class HTMLSelectElement extends HTMLElement {}
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { focusedKey, InputDispatcher, Devices, PilotControls, route, window, document, HTMLElement, HTMLButtonElement, HTMLInputElement } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function fixture(t) {
  const actions = [], dispatcher = new InputDispatcher()
  const canvas = new HTMLElement()
  const devices = new Devices(action => actions.push(action))
  const host = {
    devices, blocked: () => false, modal: () => false, busy: () => false,
    clear: () => { devices.clear(); devices.owner?.suspend() }, advance: () => actions.push('advance'),
    popup: () => null, copy: () => !!actions.push('copy'), history: () => actions.push('history'),
    escape: () => actions.push('escape'), help: () => actions.push('help'), probe: () => undefined,
    cues: () => undefined, jump: index => actions.push(['jump', index]), step: by => actions.push(['step', by]),
    hold: () => actions.push('hold'), browse: by => !!actions.push(['browse', by]),
  }
  const event = (key, extra = {}, target = canvas) => Object.assign(new Event('keydown', { cancelable: true }),
    { key, composedPath: () => [target], ...extra })
  const press = (key, extra, target) => window.dispatchEvent(event(key, extra, target))
  const up = key => window.dispatchEvent(Object.assign(new Event('keyup'), { key }))
  const learn = () => {
    const session = new AbortController()
    const cancel = () => session.abort()
    dispatcher.learn(devices, () => true, id => { actions.push(id); cancel() }, cancel, session.signal)
  }
  dispatcher.connect(host)
  t.after(() => dispatcher.disconnect(host))
  return { dispatcher, actions, host, devices, event, press, up, learn, canvas }
}

test('disconnecting the last host removes both keyboard phases and pointer capture', t => {
  const counts = () => ['keydown', 'keyup', 'pointerdown'].map(type => getEventListeners(window, type).length)
  const [down, up, pointer] = counts()
  const { dispatcher, host } = fixture(t)
  assert.deepEqual(counts(), [down + 2, up + 1, pointer + 1])
  dispatcher.disconnect(host)
  assert.deepEqual(counts(), [down, up, pointer])
})

test('one dispatch per press, priority across modes and newest first within a mode, with immediate teardown', t => {
  const { dispatcher, actions, host, press } = fixture(t)
  dispatcher.connect(host)
  const watch = new AbortController()
  const register = (mode, name) => dispatcher.register(mode, e => {
    if (e.key !== 'Escape') return
    actions.push(name)
    e.preventDefault()
  }, watch.signal)
  const old = register('drag', 'old')
  const recent = register('drag', 'recent')
  const mapping = register('mapping', 'mapping')
  register('preview', 'preview')
  register('popover', 'popover')
  for (const end of [recent, old, mapping, () => watch.abort()]) {
    press('Escape')
    end()
  }
  press('Escape')
  dispatcher.disconnect(host)
  press('Escape')
  assert.deepEqual(actions, ['recent', 'old', 'mapping', 'popover', 'escape'])
})

test('a drag can outlive the host and release its listeners before the view aborts', t => {
  const view = new AbortController()
  const listeners = () => [
    ...['pointerdown', 'keydown', 'keyup', 'blur'].map(type => getEventListeners(window, type)),
    getEventListeners(document, 'visibilitychange'),
    getEventListeners(view.signal, 'abort'),
  ]
  const before = listeners()
  const { dispatcher, host, actions, press } = fixture(t)
  const leave = dispatcher.register('drag', e => actions.push(e.key), view.signal)
  dispatcher.disconnect(host)
  press('Escape')
  assert.deepEqual(actions, ['Escape'])
  leave()
  assert.deepEqual(listeners(), before)
  dispatcher.connect(host)
  view.abort()
  press('Escape')
  assert.deepEqual(actions, ['Escape', 'escape'])
  dispatcher.disconnect(host)
  assert.deepEqual(listeners(), before)
})

test('a focused child claims once, keeps its receiver and leaves composition and keyup alone', t => {
  const { dispatcher, actions, host, event } = fixture(t)
  const field = new HTMLElement()
  const child = function(e) { assert.equal(this, field); actions.push('child'); e.preventDefault() }
  const parent = dispatcher.focused(() => actions.push('parent'))
  assert.equal(dispatcher.focused, focusedKey)
  assert.equal(dispatcher.focused(child), focusedKey(child))
  assert.equal(focusedKey(undefined), undefined)
  const absent = Symbol()
  assert.equal(focusedKey(absent), absent)
  for (const e of [event('h'), event('h', { isComposing: true }), event('h', { keyCode: 229 })]) {
    focusedKey(child).call(field, e)
    parent(e)
    dispatcher.dispatch(host, e)
  }
  const release = new Event('keyup', { cancelable: true })
  release.preventDefault()
  parent(release)
  assert.deepEqual(actions, ['child', 'parent'])
})

test('Learn consumes Escape ahead of a drag and waits for a true lone Shift or a complete chord', t => {
  const { dispatcher, devices, press, up, learn, actions } = fixture(t)
  const done = new AbortController()
  dispatcher.register('drag', () => actions.push('drag'), done.signal)
  learn()
  press('Escape')
  assert.equal(devices.learn, undefined)
  learn()
  up('Shift')
  assert.ok(devices.learn)
  press('Shift')
  press('C', { shiftKey: true })
  up('Shift')
  learn()
  press('Shift')
  up('Shift')
  done.abort()
  press('h')
  assert.deepEqual(actions, ['key:shift+c', 'key:shift', 'hide'])
})

test('Learn discards a pending Shift even when the chord cannot be assigned', t => {
  const { devices, press, up, learn, actions } = fixture(t)
  learn()
  for (const [key, modifiers] of [['?'], ['F2'], ['Control', { ctrlKey: true }], ['Process', { isComposing: true }]]) {
    press('Shift')
    press(key, { shiftKey: true, ...modifiers })
    up(key)
    up('Shift')
    assert.ok(devices.learn, `Shift+${key} must leave Learn listening`)
  }
  press('h')
  assert.deepEqual(actions, ['key:h'])
})

test('focused input, interrupted typing, native range, selection and dialogs protect browser actions', t => {
  const { press, host, actions } = fixture(t)
  const text = Object.assign(new HTMLInputElement(), { type: 'text', isConnected: false })
  const range = Object.assign(new HTMLInputElement(), { type: 'range' })
  press('h', {}, text)
  press('h')
  text.isConnected = true
  press('ArrowLeft', {}, range)
  press('c', { ctrlKey: true }, text)
  press('c', { ctrlKey: true }, range)
  const selection = t.mock.method(document, 'getSelection', () => ({ isCollapsed: false }))
  press('c', { metaKey: true })
  selection.mock.restore()
  press(' ', {}, new HTMLButtonElement())
  host.modal = () => true
  press('h')
  host.modal = () => false
  host.popup = () => 'presets'
  press('h')
  press('Escape')
  assert.deepEqual(actions, ['copy', 'escape'])
})

test('Escape from tour search returns shortcuts immediately after the picker unmounts', t => {
  const { actions, press, host } = fixture(t)
  const search = Object.assign(new HTMLInputElement(), { type: 'search', isConnected: true })
  host.popup = () => 'tours'
  press('Escape', {}, search)
  search.isConnected = false
  host.popup = () => null
  press('f')
  assert.deepEqual(actions, ['escape', 'tours'])
})

test('Undo, Redo and Copy leave a nested native dialog alone even when the host cannot see it', t => {
  const { actions, press } = fixture(t)
  const button = new HTMLButtonElement()
  const dialog = new HTMLElement()
  dialog.matches = selectors => selectors.includes('dialog[open]')
  const composedPath = () => [button, dialog]
  for (const modifiers of [{ ctrlKey: true }, { metaKey: true }]) {
    for (const key of ['z', 'y', 'c']) press(key, { ...modifiers, composedPath }, button)
    press('Z', { ...modifiers, shiftKey: true, composedPath }, button)
  }
  assert.deepEqual(actions, [])
  press('z', { ctrlKey: true }, button)
  press('c', { metaKey: true }, button)
  assert.deepEqual(actions, ['history', 'copy'])
})

test('Tab returns Space to a button and native undo stays in a text field', t => {
  const { press, up, actions, devices } = fixture(t)
  const button = new HTMLButtonElement()
  const text = Object.assign(new HTMLInputElement(), { type: 'text', isConnected: true })
  window.dispatchEvent(Object.assign(new Event('pointerdown'), { composedPath: () => [button], isPrimary: true }))
  press(' ', {}, button)
  up(' ')
  press('Tab', {}, button)
  press(' ', {}, button)
  press('z', { ctrlKey: true }, text)
  press('z', { metaKey: true }, button)
  press('w', {}, button)
  assert.equal(devices.level('key:w'), 1)
  button.dispatchEvent(new Event('blur'))
  assert.equal(devices.level('key:w'), 0)
  assert.deepEqual(actions, ['pause', 'history'])
})

test('blur and visibility loss clear holds, cancel Learn and require a new pad edge', t => {
  const { dispatcher, host, devices, press, actions } = fixture(t)
  let value = 0
  devices.gamepads = () => [{ index: 0, id: 'tester', mapping: 'standard', connected: true,
    axes: [], buttons: [{ get value() { return value } }] }]
  dispatcher.frame(host, .016)
  press('w')
  window.dispatchEvent(new Event('blur'))
  value = 1
  dispatcher.frame(host, .016)
  assert.equal(devices.level('key:w'), 0)
  assert.equal(devices.level('pad:b0'), 0)
  const session = new AbortController()
  dispatcher.learn(devices, () => true, id => actions.push(id), () => session.abort(), session.signal)
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(session.signal.aborted, true)
  assert.equal(devices.learn, undefined)
  dispatcher.frame(host, .016)
  assert.equal(devices.level('pad:b0'), 0)
  value = 0
  dispatcher.frame(host, .016)
  value = 1
  dispatcher.frame(host, .016)
  assert.deepEqual(actions.filter(name => name !== 'advance'), ['pause'])
})

test('app dialogs block scene input through close, removal and a fresh pad edge', t => {
  const { dispatcher, devices, actions, host, press } = fixture(t)
  const dialog = () => ({ open: false, isConnected: true, showModal() { this.open = true } })
  const presets = dialog(), vintage = dialog()
  const button = { value: 0 }
  devices.gamepads = () => [{ index: 0, id: 'tester', mapping: 'standard', connected: true,
    axes: [], buttons: [button] }]
  const frame = () => dispatcher.frame(host, .016)
  frame()
  actions.length = 0
  dispatcher.showModal(presets)
  frame()
  button.value = 1
  frame()
  press('ArrowRight')
  dispatcher.showModal(vintage)
  presets.open = false
  frame()
  assert.deepEqual(actions, [])
  vintage.isConnected = false
  frame()
  assert.deepEqual(actions, ['advance'])
  button.value = 0
  frame()
  button.value = 1
  frame()
  assert.deepEqual(actions.filter(action => action !== 'advance'), ['pause'])
})

test('Test, Probe, cue keys, custom arrow routes and scene browsing resolve in order', t => {
  const { devices, host, press, up, actions, canvas } = fixture(t)
  devices.bind('key:arrowleft', [route('hide')])
  devices.bind('key:t', [route('home')])
  host.cues = () => 4
  host.probe = () => ({ canvas, key: () => actions.push('probe') })
  devices.test(true)
  press('t')
  assert.equal(devices.level('key:t'), 1)
  up('t')
  devices.test(false)
  press('ArrowLeft')
  host.probe = () => undefined
  press('t')
  press('End')
  press('PageUp')
  press('ArrowLeft')
  press('ArrowLeft', { repeat: true })
  host.cues = () => undefined
  press('ArrowLeft')
  up('ArrowLeft')
  press('ArrowRight')
  assert.deepEqual(actions, ['probe', 'hold', ['jump', 3], ['step', -1], ['step', -1], 'hide', ['browse', 1]])
})

test('PATHFINDER, Test and Learn share one physical poll, rearming after every handoff', t => {
  const { dispatcher, host, devices, actions, press, up } = fixture(t)
  const pilot = new PilotControls(), polls = []
  let value = 0
  const pad = { connected: true, index: 0, id: 'test', mapping: 'standard', buttons: [{ get value() { return value } }], axes: [] }
  devices.gamepads = () => { polls.push('scene'); return [pad] }
  pilot.device.gamepads = () => { polls.push('pilot'); return [pad] }
  const fire = name => actions.push(name)
  const flight = {
    controls: pilot, app: 'PATHFINDER', active: () => true, key: e => pilot.key(e, fire, () => fire('exit')),
    suspend: () => pilot.clear(), update: (dt, pads, _enabled, zone) => pilot.read(dt, pads, zone, fire),
  }
  const leave = devices.acquire(flight)
  t.after(leave)
  const frame = () => dispatcher.frame(host, .016)
  frame()
  press('r')
  up('r')
  pilot.testing = true
  press('r')
  assert.equal(pilot.device.level('key:r'), 1)
  assert.equal(devices.level('key:r'), 0)
  up('r')
  pilot.learn('Climb')
  press('Escape')
  assert.equal(pilot.learning, undefined)
  press('Escape')
  pilot.testing = false
  frame()
  value = 1
  frame()
  devices.test(true)
  frame()
  assert.equal(pilot.device.hasPad, false)
  assert.equal(devices.level('pad:b0'), 0)
  value = 0
  frame()
  value = 1
  frame()
  assert.equal(devices.level('pad:b0'), 1)
  devices.test(false)
  frame()
  assert.equal(pilot.device.level('pad:b0'), 0)
  const learn = new AbortController()
  dispatcher.learn(devices, () => true, id => { fire(id); learn.abort() }, () => learn.abort(), learn.signal)
  value = 0
  frame()
  value = 1
  frame()
  frame()
  assert.deepEqual(polls, ['pilot', 'pilot', 'pilot', 'scene', 'scene', 'scene', 'pilot', 'scene', 'scene', 'pilot'])
  assert.deepEqual(actions.filter(v => v !== 'advance'), ['Record', 'Controls', 'Play', 'pad:b0'])
  devices.enabled = false
  frame()
  assert.equal(polls.length, 10)
  assert.equal(pilot.device.hasPad, false)
})

test('PATHFINDER Pad keeps pilot commands on focused sliders and leaves native navigation alone', t => {
  const { devices, press, up, actions } = fixture(t)
  const pilot = new PilotControls()
  const range = Object.assign(new HTMLInputElement(), { type: 'range' })
  const fire = name => actions.push(name)
  const leave = devices.acquire({
    controls: pilot, app: 'PATHFINDER', active: () => true,
    key: e => pilot.key(e, fire, () => fire('exit')), suspend: () => pilot.clear(),
  })
  t.after(leave)
  pilot.testing = true
  assert.equal(press('ArrowRight', {}, range), true)
  assert.equal(press('Home', {}, range), true)
  assert.equal(pilot.device.level('key:arrowright'), 0)
  press('r', {}, range)
  assert.equal(pilot.device.level('key:r'), 1)
  assert.equal(devices.level('key:r'), 0)
  up('r')
  press('c', {}, range)
  up('c')
  pilot.learn('Climb')
  press('Escape', {}, range)
  assert.equal(pilot.learning, undefined)
  press('Escape', {}, range)
  assert.deepEqual(actions, ['Controls', 'Controls'])
})

test('an exclusive adapter owns keys and one poll until invalidated, with idempotent release', t => {
  const { dispatcher, host, devices, actions, press } = fixture(t)
  const device = new Devices(() => assert.fail())
  const assignments = new Map([['key:h', 'Hold']])
  let active = true
  device.gamepads = () => { actions.push('poll'); return [] }
  const mode = {
    app: 'Test owner', controls: { device, assignments }, active: () => active,
    key: e => { actions.push(e.key); return true }, suspend: () => actions.push('suspend'),
    update: () => actions.push('frame'),
  }
  const release = devices.acquire(mode)
  assert.equal(devices.acquire(mode), undefined)
  assert.equal(devices.monitor.assignments, assignments)
  press('h')
  dispatcher.frame(host, .016)
  active = false
  press('h')
  assert.equal(devices.monitor, undefined)
  active = true
  const leave = devices.acquire(mode)
  release()
  assert.equal(devices.owner, mode)
  leave()
  leave()
  assert.deepEqual(actions, ['h', 'poll', 'frame', 'suspend', 'hide', 'suspend'])
})

test('app assignments protect reserved keys, stale editors, malformed storage and existing scene routes', t => {
  const { devices } = fixture(t)
  const { apps } = devices
  for (const id of ['key:shift', 'key: ', 'key:arrowup', 'key:?', 'key:ctrl+c', '__proto__'])
    assert.equal(apps.assign('timeline', id, 'play'), false)
  assert.equal(apps.assign('timeline', 'key:h', 'next'), true)
  assert.equal(apps.assign('timeline', 'key:h', 'play'), false)
  assert.equal(apps.assign('timeline', 'key:h', undefined, 'play'), false)
  assert.equal(apps.lookup('timeline', 'key:h'), 'next')
  assert.equal(apps.assign('timeline', 'key:h', undefined, 'next'), true)
  apps.restore({ timeline: { 'key:h': 'next', 'key:z': '__proto__', 'pad:b0': 'unknown', 'raw:a3+': 'play' } })
  assert.deepEqual(apps.layout, { timeline: { 'key:h': 'next', 'raw:a3+': 'play' } })
  assert.equal(devices.routes['key:h'][0].target, 'hide')
})

test('app shortcuts follow the innermost instance, skip typing, repeats and Test, then release focus', t => {
  const { dispatcher, devices, actions, press } = fixture(t)
  const first = new HTMLElement(), second = new HTMLElement(), field = new HTMLInputElement()
  const register = (host, name) => dispatcher.registerApp(host, 'timeline', { next: () => actions.push(name) })
  const remove = register(first, 'first')
  const done = register(second, 'second')
  document.activeElement = first
  t.after(() => { delete document.activeElement })
  devices.apps.assign('timeline', 'key:h', 'next')
  press('h', {}, first)
  press('h', { repeat: true }, first)
  first.shadowRoot = { activeElement: second }
  press('h', {}, second)
  field.type = 'text'
  field.isConnected = true
  second.shadowRoot = { activeElement: field }
  press('h', {}, field)
  devices.test(true)
  delete second.shadowRoot
  press('h', {}, second)
  assert.equal(devices.level('key:h'), 1)
  devices.test(false)
  done()
  delete first.shadowRoot
  press('h', {}, first)
  remove()
  press('h', {}, first)
  assert.deepEqual(actions, ['first', 'second', 'first', 'hide'])
})

test('only bound pad channels change owners, with hysteresis, neutral on transfer and disconnect', t => {
  const { devices, actions } = fixture(t)
  const app = { scope: 'timeline', handlers: { next: () => actions.push('next cue') }, enabled: () => true }
  const pad = { index: 0, id: 'pad', connected: true, mapping: 'standard', axes: [], buttons: [] }
  const sample = (value, focused = app, b = 0) => {
    pad.buttons = [{ value }, { value: b }]
    devices.poll([pad], focused || undefined)
  }
  devices.apps.assign('timeline', 'pad:b0', 'next')
  sample(0)
  sample(.52)
  sample(.55)
  sample(.48)
  sample(.8, app, 1)
  sample(.2)
  sample(1)
  sample(1, false)
  sample(0, false)
  sample(1, false)
  sample(1)
  devices.poll([], app)
  sample(1)
  sample(0)
  sample(1)
  assert.deepEqual(actions, ['next cue', 'home', 'next cue', 'pause', 'next cue'])
})

test('a learned Sony D-pad shortcut suppresses its scene alias through focus transfer', t => {
  const { devices, actions } = fixture(t)
  const app = { scope: 'timeline', handlers: { next: () => actions.push('next cue') }, enabled: () => true }
  const raw = { index: 0, id: 'DualSense', connected: true, mapping: '', buttons: [] }
  const sample = (x, focus) => devices.poll([{ ...raw, axes:[0,0,-1,0,0,-1,x,0] }], focus)
  devices.learn = id => {
    assert.equal(id, 'raw:a6-')
    assert.ok(devices.apps.assign('timeline', id, 'next'))
    devices.learn = undefined
    devices.clear()
  }
  sample(0)
  sample(-1)
  sample(0, app)
  sample(-1, app)
  sample(-1)
  assert.deepEqual(actions, ['next cue'])
  sample(0)
  sample(-1)
  sample(-1, app)
  sample(0, app)
  sample(1, app)
  assert.deepEqual(actions, ['next cue', 'previous', 'next'])
})

test('the simulator and every app use the dispatcher for keyboard listeners and controller polling', () => {
  const missed = []
  for (const file of readdirSync('src', { recursive: true })) {
    if (!file.endsWith('.ts') || file.endsWith('input-dispatcher.ts')) continue
    const lines = readFileSync(`src/${file}`, 'utf8').split('\n')
    for (const [i, line] of lines.entries()) {
      if (/@key(?:down|up)=\$\{(?!(?:inputDispatcher\.focused|focusedKey)\()|(?:add|remove)EventListener\(['"]key(?:up|down)['"],\s*(?!\s|inputDispatcher\.focused\()|\.gamepads\(/.test(line))
        missed.push(`${file}:${i + 1}`)
    }
  }
  assert.deepEqual(missed, [])
})

test('a held MIDI note stops driving the scene when focus moves, with gamepads off and no new message', t => {
  const { dispatcher, host, devices } = fixture(t)
  const source = 'midi:1:2:note60', fired = []
  devices.enabled = false
  devices.routes = { [source]: [route('forward')] }
  assert.ok(devices.apps.assign('timeline', source, 'next'))
  let focus
  dispatcher.focusedApp = () => focus
  const send = velocity => devices.midi.enqueue(1, [0x91, 60, velocity])
  send(127)
  dispatcher.frame(host, .016)
  assert.equal(devices.level(source), 1)
  focus = { scope: 'timeline', enabled: () => true, handlers: { next: () => fired.push('next') } }
  dispatcher.frame(host, .016)
  assert.equal(devices.level(source), 0)
  assert.deepEqual(fired, [])
  send(0)
  dispatcher.frame(host, .016)
  send(127)
  dispatcher.frame(host, .016)
  assert.deepEqual(fired, ['next'])
})

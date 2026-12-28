import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'

// Keep the DOM and controller stand-ins local, including in the shared suite.
const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { InputDispatcher } from './src/controls/input-dispatcher'
    export { Devices } from './src/controls/devices'
    export { PilotControls } from './src/controls/pilot'
    export { route } from './src/controls/bindings'
  ` },
  banner: { js: `
    export const window = new EventTarget(), document = new EventTarget()
    document.getSelection = () => ({ isCollapsed: true })
    export class HTMLElement extends EventTarget { matches() { return false } }
    export class HTMLButtonElement extends HTMLElement {}
    export class HTMLInputElement extends HTMLElement {}
    class HTMLTextAreaElement extends HTMLElement {}
    class HTMLSelectElement extends HTMLElement {}
  ` },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { InputDispatcher, Devices, PilotControls, route, window, document, HTMLElement, HTMLButtonElement, HTMLInputElement } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function fixture(t) {
  const actions = [], dispatcher = new InputDispatcher()
  const canvas = new HTMLElement()
  const devices = new Devices(action => actions.push(action))
  const host = {
    devices, pilot: () => undefined, blocked: () => false, modal: () => false, busy: () => false,
    clear: () => { devices.clear(); host.pilot()?.suspend() }, advance: () => actions.push('advance'),
    popup: () => null, copy: () => !!actions.push('copy'), history: () => actions.push('history'),
    escape: () => actions.push('escape'), help: () => actions.push('help'), probe: () => undefined,
    cues: () => undefined, jump: index => actions.push(['jump', index]), step: by => actions.push(['step', by]),
    hold: () => actions.push('hold'), browse: by => !!actions.push(['browse', by]),
  }
  const event = (key, extra = {}, target = canvas) => Object.assign(new Event('keydown', { cancelable: true }),
    { key, composedPath: () => [target], ...extra })
  const press = (key, extra, target) => window.dispatchEvent(event(key, extra, target))
  const up = key => window.dispatchEvent(Object.assign(new Event('keyup'), { key }))
  dispatcher.connect(host)
  t.after(() => dispatcher.disconnect(host))
  return { dispatcher, actions, host, devices, event, press, up, canvas }
}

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

test('a focused child claims once, keeps its receiver and leaves composition and keyup alone', t => {
  const { dispatcher, actions, host, event } = fixture(t)
  const field = new HTMLElement()
  const child = function(e) { assert.equal(this, field); actions.push('child'); e.preventDefault() }
  const parent = dispatcher.focused(() => actions.push('parent'))
  assert.equal(dispatcher.focused(child), dispatcher.focused(child))
  for (const e of [event('h'), event('h', { isComposing: true }), event('h', { keyCode: 229 })]) {
    dispatcher.focused(child).call(field, e)
    parent(e)
    dispatcher.dispatch(host, e)
  }
  const release = new Event('keyup', { cancelable: true })
  release.preventDefault()
  parent(release)
  assert.deepEqual(actions, ['child', 'parent'])
})

test('Learn consumes Escape ahead of a drag and waits for a true lone Shift or a complete chord', t => {
  const { dispatcher, devices, press, up, actions } = fixture(t)
  const done = new AbortController()
  dispatcher.register('drag', () => actions.push('drag'), done.signal)
  const learn = () => {
    const session = new AbortController()
    const cancel = () => session.abort()
    dispatcher.learn(devices, () => true, id => { actions.push(id); cancel() }, cancel, session.signal)
  }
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
    controls: pilot, command: fire, escape: () => fire('exit'),
    suspend: () => pilot.clear(), update: (dt, pads, _enabled, zone) => pilot.read(dt, pads, zone, fire),
  }
  host.pilot = () => flight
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

test('the simulator and every app use the dispatcher for keyboard listeners and controller polling', () => {
  const missed = []
  for (const file of readdirSync('src', { recursive: true })) {
    if (!file.endsWith('.ts') || file.endsWith('input-dispatcher.ts')) continue
    const lines = readFileSync(`src/${file}`, 'utf8').split('\n')
    for (const [i, line] of lines.entries()) {
      if (/@key(?:down|up)=\$\{(?!inputDispatcher\.focused\()|(?:add|remove)EventListener\(['"]key(?:up|down)['"],\s*(?!\s|inputDispatcher\.focused\()|\.gamepads\(/.test(line))
        missed.push(`${file}:${i + 1}`)
    }
  }
  assert.deepEqual(missed, [])
})

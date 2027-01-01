import './core-sdk.mjs'
import { binding, drawnKeys } from '../music-key.mjs'
import assert from 'node:assert/strict'
const { device } = await import('../../packages/waterfall-core/music/waterfallmusic/devices/phasewell.ts')

// The first program, started from silence on every pass.
const defaults = {
  ...Object.fromEntries(device.dials.map(d => [d.key, d.value])),
  ...device.presets[0].patch,
  repeats: 0,
}
const rowNames = ['pitch', 'amp', 'fm', 'am', 'high', 'low', 'time', 'back']
const row = (key, value) => Object.fromEntries(Array.from({ length: 8 }, (_, i) => [key + (i + 1), value]))
const makePatch = values => Object.freeze({ ...defaults, ...values })
const common = { channel: 7, notes: [], controls: [], length: 4, tempo: 120 }
const rms = data => Math.sqrt(data.reduce((s, n) => s + n * n, 0) / data.length)
const difference = (a, b) => a.findIndex((x, i) => x !== b[i])
const heard = (a, b, msg) => assert.ok(difference(a, b) >= 0, msg)
const unity = data => assert.ok(data.every(x => Number.isFinite(x) && Math.abs(x) < 1))

function run(values = {}, options = {}) {
  const settings = { rate: 8000, root: 440, sources: [], scheduled: true, ...common, ...options }
  const frames = Math.ceil((settings.rate * 15 * settings.length) / settings.tempo)
  const left = new Float32Array(frames).fill(1)
  const right = new Float32Array(frames).fill(-1)
  device.render(makePatch(values), Object.freeze({ ...settings, left, right }))
  unity(left)
  unity(right)
  return { left, right }
}

assert.equal(device.id, 'phasewell')
assert.equal(device.kind, 'instrument')
assert.equal(device.continuous(defaults), true)
assert.equal(device.dials.length, Object.keys(defaults).length)
assert.ok(!device.dials.some(field => /tempo|swing|reference|tuneA/i.test(field.key)))

function checkFields(p) {
  for (const [key, value] of Object.entries(p)) {
    const field = device.dials.find(f => f.key === key)
    assert.ok(field, key)
    assert.ok(value >= field.min && value <= field.max && Number.isInteger(value), key)
  }
}
checkFields(defaults)
const dry = run()
const programs = []
for (const { patch } of device.presets) {
  checkFields(patch)
  const { left, right } = run(patch)
  assert.ok(rms(left) > 0.005 && rms(right) > 0.005)
  heard(left, right)
  for (const before of programs) heard(left, before)
  programs.push(left)
}
assert.ok(programs.length >= 6)

// Presets and a silent pass between two identical patches cannot alter
// initial phase, map state or the contents of any delay.
const silent = run({ mute: 1 })
assert.equal(rms(silent.left) + rms(silent.right), 0)
assert.deepEqual(run(JSON.parse(JSON.stringify(defaults))), dry)
assert.equal(rms(run({ ...row('amp', 0) }).left), 0)
assert.equal(rms(run({ volume: 0 }).right), 0)
const mono = run({ width: 0 })
assert.deepEqual(mono.left, mono.right)
const atFull = run({ volume: 100 })
assert.ok(Math.abs(rms(run({ volume: 25 }).left) / rms(atFull.left) - 0.25) < 1e-6)
assert.deepEqual(run({ scale: 1, seed: 420, row: 7, tool: 1, scatter: 1 }), dry)
heard(dry.left, run({}, { root: 432 }).left)
heard(dry.left, run({}, { tempo: 60, length: 2 }).left)
assert.deepEqual(run({ flow: 0 }), run({ flow: 0, coupling: 0, drift: 0 }, { tempo: 60, length: 2 }))

for (const name of rowNames) {
  for (const key of Object.keys(row(name, 1))) {
    heard(dry.left, run({ [key]: defaults[key] > 50 ? 0 : 100 }).left, key)
  }
}
for (const key of ['contour', 'aperture', 'span', 'flow', 'drift', 'coupling', 'width', 'volume'])
  heard(run({ [key]: 0 }).left, run({ [key]: 100 }).left, key)
for (const engine of [0, 1, 2]) {
  const dark = run({ engine, aperture: 0 }).left
  const bright = run({ engine, aperture: 100, low1: 84, high5: 40 }).left
  if (engine === 2) assert.deepEqual(dark, bright)
  else heard(dark, bright)
}

// The source is filtered identically in both pulse paths. At a low drive
// the first difference must occur where the *return* first reaches that
// filter. Its onset moves independently of the stored drawing.
const one = {
  ...row('amp', 0), amp1: 25, fm1: 0, am1: 0, flow: 0, high1: 0,
  low1: 8, time1: 64, back1: 0, span: 50,
}
assert.deepEqual(run(one), run({ ...one, engine: 1 }))
const onset = []
for (const span of [0, 50, 100]) {
  const plain = run({ ...one, span }).left
  const loop = run({ ...one, span, back1: 99 }).left
  const ahead = run({ ...one, span, back1: 99, engine: 1 }).left
  const start = difference(plain, ahead)
  assert.equal(difference(loop, ahead), start)
  assert.ok(Math.abs(loop[start] - plain[start]) < Math.abs(ahead[start] - plain[start]))
  onset.push(start)
}
assert.ok(onset[0] > 0 && onset[0] < onset[1] && onset[1] < onset[2])

// Period measurements before the delay returns distinguish a curved
// frequency remap from a constant transposition.
const arc = { ...one, engine: 2, span: 100, time1: 100 }
const crossings = data => data.reduce((n, y, i) => n + (y > 0 && data[i - 1] <= 0 ? 1 : 0), 0)
const count = (pitch1, contour) => crossings(run({ ...arc, pitch1, contour }).left.subarray(120, 2600))
const lower = count(68, 32) / count(68, 50)
const upper = count(94, 32) / count(94, 50)
assert.ok(lower < upper && upper < 1)
function variation(flow) {
  const { left } = run({ ...arc, pitch1: 76, fm1: 73, flow, coupling: 42 }, { length: 16 })
  const counts = Array.from({ length: 16 }, (_, i) => crossings(left.subarray(1000 * i, 1000 * i + 1000)))
  return Math.max(...counts) - Math.min(...counts)
}
assert.ok(variation(95) > variation(0) + 5)

// Undo the final soft knee before testing superposition. A distant
// unmodulated section alters the first section only with cross feed.
function crossError(coupling) {
  const render = (amp1, amp8) => run({
    ...arc, coupling, amp1, amp8, fm1: 82, fm8: 0, am8: 0, flow: 91, volume: 100,
  }).left
  const both = render(75, 78), first = render(75, 0), last = render(0, 78)
  const undo = y => y / (1 - Math.abs(y))
  return rms(both.map((x, i) => undo(x) - undo(first[i]) - undo(last[i])).subarray(100, 3700))
}
assert.ok(crossError(0) < 1e-6)
assert.ok(crossError(94) > 0.01)

for (const engine of [0, 1, 2]) {
  const hot = {
    ...row('amp', 100), ...row('back', 100), ...row('fm', 100), ...row('am', 100),
    ...row('low', 100), ...row('high', 0), engine, flow: 100, width: 100,
    drift: 100, coupling: 100, volume: 100, contour: 93,
  }
  run({ ...hot, span: 100 }, { rate: 44100, length: 8, tempo: 97 })
  run({ ...hot, span: 0 }, { rate: 96000, length: 1, tempo: 300 })
}


// Exercise the face callbacks directly. The host rebuilds its template
// between edits and rejects writes aimed at an obsolete patch.
const tag = (strings, ...values) => ({ strings, values })
function collect(value, out = []) {
  if (Array.isArray(value)) {
    for (const v of value) collect(v, out)
  } else if (value?.strings) {
    out.push(value)
    collect(value.values, out)
  }
  return out
}
function screen(values = {}, tick = 0, channel = 7) {
  const state = { patch: makePatch(values) }
  function change(edits, expected) {
    if (expected && Object.entries(expected).some(([k, v]) => state.patch[k] !== v)) return
    checkFields(edits)
    state.patch = makePatch({ ...state.patch, ...edits })
  }
  const tree = device.face({ ...common, html: tag, svg: tag, change, tick, channel, patch: state.patch })
  const blocks = collect(tree)
  const fragments = blocks.flatMap(b => b.values)
  const board = blocks.find(t => t.strings[0].includes('class="pwEdit"'))
  const down = binding(board, '@pointerdown')
  const keys = drawnKeys(tree)
  const press = name => keys.find(k => k.name === name || k.name.startsWith(name + ' · ')).press()
  const key = (name, key, shiftKey = false) => {
    const slider = blocks.find(t => binding(t, 'aria-label') === name)
    binding(slider, '@keydown')({ key, shiftKey, preventDefault() {} })
  }
  const path = fragments.find(v => typeof v === 'string' && /^M-?[0-9.]+ -?[0-9.]+L/.test(v))
  return { state, change, down, fragments, path, press, key }
}

function gesture(ui, x, y) {
  const listeners = new Map()
  let captured
  const pad = {
    ownerDocument: new EventTarget(),
    children: [],
    getBoundingClientRect: () => ({ left: 10, width: 160, bottom: 114, height: 100 }),
    setPointerCapture: id => { captured = id },
    hasPointerCapture: id => captured === id,
    addEventListener: (key, listener) => listeners.set(key, listener),
    removeEventListener: key => listeners.delete(key),
  }
  const event = (type, clientX, clientY) => ({
    type, isPrimary: true, button: 0, pointerId: 2, currentTarget: pad, clientX, clientY,
  })
  ui.down(event('pointerdown', x, y))
  return {
    move: (a, b) => listeners.get('pointermove')(event('pointermove', a, b)),
    end(name = 'pointerup') {
      // The browser lets go of the pointer before it says so.
      captured = undefined
      listeners.get(name)(event(name, x, y))
      assert.equal(listeners.size, 0)
    },
  }
}

const single = screen({ row: 6 })
const touch = gesture(single, 100, 54)
touch.move(100, 27)
touch.end()
assert.deepEqual(single.state.patch, makePatch({ time5: 87 }))
const feedback = screen(single.state.patch)
feedback.press('Feedback')
const edited = screen(feedback.state.patch)
edited.key('Phase Well Feedback 5', 'Home')
edited.key('Phase Well Feedback 4', 'ArrowUp', true)
edited.press('Delay')
assert.equal(edited.state.patch.row, 6)
assert.equal(edited.state.patch.time5, 87)
assert.equal(edited.state.patch.back5, 0)
assert.equal(edited.state.patch.back4, defaults.back4 + 10)

const stroke = screen({ row: 0 })
const line = gesture(stroke, 20, 104)
line.move(160, 34)
line.end()
for (let i = 1; i <= 8; i++) assert.equal(stroke.state.patch['pitch' + i], i * 10)
const frozen = screen()
const stale = gesture(frozen, 40, 20)
frozen.change({ row: 2 })
stale.move(40, 80)
stale.end('pointercancel')
assert.equal(frozen.state.patch.time2, 94)

const pivot = screen({ time2: 95, time4: 25 })
pivot.press('Reflect')
const fan = screen(pivot.state.patch)
const group = gesture(fan, 50, 80)
group.move(50, 75)
assert.equal(fan.state.patch.time2, 100)
assert.equal(fan.state.patch.time4, 30)
group.move(50, 55)
assert.equal(fan.state.patch.time2, 80)
assert.equal(fan.state.patch.time4, 50)
group.move(50, 80)
assert.deepEqual(fan.state.patch, pivot.state.patch)
group.end('lostpointercapture')
fan.press('Draw')
assert.equal(fan.state.patch.tool, 0)

const local = screen({ row: 1 })
local.press('Stir row')
for (const [key, value] of Object.entries(defaults)) {
  if (key === 'row' || key === 'seed') continue
  assert.equal(value !== local.state.patch[key], key.startsWith('amp'), key)
}
const all = screen()
all.press('Stir all')
const replay = screen()
replay.press('Stir all')
assert.deepEqual(replay.state.patch, all.state.patch)
for (const prefix of rowNames) {
  for (const name of Object.keys(row(prefix, 0))) assert.notEqual(all.state.patch[name], defaults[name])
}
const fine = screen({ scatter: 1 })
fine.press('Stir row')
assert.equal(Math.abs(fine.state.patch.time5 - defaults.time5), 1)
const switching = screen({ row: 5 })
switching.press('Arc')
const noFilters = screen(switching.state.patch)
assert.ok(!noFilters.fragments.includes('High pass'))
assert.ok(!noFilters.fragments.includes('Low pass'))
assert.ok(noFilters.fragments.includes('Phase Well Delay 5'))
noFilters.press('Intake')
assert.ok(screen(noFilters.state.patch).fragments.includes('Phase Well Low pass 5'))

// Scope coordinates use actual output L/R samples after output gain. A
// different channel or a newly edited patch gets a labelled preview.
const pass = run()
const recorded = screen()
assert.ok(recorded.fragments.includes('Stereo output phase trace'))
assert.ok(screen({}, 0, 8).fragments.includes('Dry oscillator phase preview'))
assert.ok(screen({ pitch3: 5 }).fragments.includes('Dry oscillator phase preview'))
const firstSample = 200
const prefix = zoom => 'M' + (pass.left[firstSample] * zoom * 77).toFixed(1) + ' ' +
  (-pass.right[firstSample] * zoom * 77).toFixed(1) + 'L'
assert.ok(recorded.path.startsWith(prefix(defaults.scale)))
assert.ok(screen({ scale: 7 }).path.startsWith(prefix(7)))
assert.notEqual(recorded.path, screen({}, 2).path)
pass.left.fill(0)
assert.equal(recorded.path, screen().path)
assert.deepEqual(run(), dry)

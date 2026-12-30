import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { devicePanel } from '@waterfallmusic/sdk/constellation/faces/host'
      export { devices, ids, fresh, readRack } from '@waterfallmusic/sdk/constellation/bank'
      export { device as bufferBend } from '@waterfallmusic/sdk/devices/bufferbend'
      export { renderDevices } from '@waterfallmusic/sdk/devices/audio'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
    `,
  },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { devices, ids, fresh, devicePanel, readRack, bufferBend, renderDevices, StepSequence } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

// Inspect Lit's actual controls without mounting a desktop or starting a clock.
function* templates(part) {
  if (Array.isArray(part)) {
    for (const child of part) yield* templates(child)
  } else if (part?.strings && Array.isArray(part.values)) {
    yield part
    for (const child of part.values) yield* templates(child)
  }
}
function field(panel, name) {
  const item = [...templates(panel.render())].find(t => t.strings.join('').includes('aria-label="' + name + '"'))
  assert.ok(item, name)
  return item
}
function choose(item, number) {
  const index = item.strings.findIndex(s => s.endsWith('@change='))
  assert.notEqual(index, -1)
  item.values[index]({ currentTarget: { value: String(number) } })
}
function selected(panel) {
  const menu = field(panel, 'Sequence input')
  const options = menu.values.find(Array.isArray)
  assert.deepEqual(options.map(o => o.values[0]), Array.from({ length: 16 }, (_, i) => i + 1))
  const values = options.filter(o => o.values[1]).map(o => o.values[0])
  if (menu.values[menu.strings.findIndex(s => s.endsWith('.selected='))]) values.push(0)
  assert.equal(values.length, 1)
  return values[0]
}
function editor(id, rack) {
  devicePanel(id, { settings: { constellation: rack } })
  const Studio = customElements.get('music-' + id + '-studio')
  const panel = new Studio()
  const events = []
  panel.settings = Object.freeze({ audioTempo: 133, audioSwing: 27, constellation: rack })
  panel.readTick = () => assert.fail('Stopped editor read the transport')
  panel.dispatchEvent = event => {
    if (event.type === 'tune') {
      assert.equal(event.bubbles && event.composed, true)
      assert.deepEqual(Object.keys(event.detail), ['constellation'])
      const next = readRack(event.detail.constellation)
      events.push(next)
      panel.settings = Object.freeze({ ...panel.settings, constellation: next })
    }
    return true
  }
  return { panel, events }
}

test('Music MIDI editors select Internal or CH 1–16 without powering a device or editing another slot', () => {
  const receivers = ids.filter(id => devices[id].midi)
  assert.ok(receivers.includes('darwin') && receivers.includes('cascade8'))
  assert.throws(() => devicePanel('unknown-device', { settings: {} }), /Unknown device/)
  for (const id of receivers) {
    const original = { millwheel: fresh('millwheel') }
    const { panel, events } = editor(id, original)
    assert.equal(selected(panel), 0, id)
    assert.equal(events.length, 0)
    for (const ch of [-1, 17, 1.5]) choose(field(panel, 'Sequence input'), ch)
    assert.equal(events.length, 0)
    for (const channel of [16, 1, 0]) {
      const count = events.length
      choose(field(panel, 'Sequence input'), channel)
      assert.equal(events.length, count + 1)
      const rack = events.at(-1)
      assert.equal(rack[id].channel, channel)
      assert.equal(rack[id].on, false)
      assert.equal(selected(panel), channel)
      assert.deepEqual(rack.millwheel, original.millwheel)
      assert.equal(panel.settings.audioTempo, 133)
      assert.equal(panel.settings.audioSwing, 27)
      if (id === 'cascade8') assert.equal(rack[id].patch.noteSource, Number(channel > 0))
    }
    assert.deepEqual(original, { millwheel: fresh('millwheel') })
  }
})

test('Cascade Eight exposes the same trigger mode in both selectors after recall', () => {
  const slot = fresh('cascade8')
  slot.patch.noteSource = 1
  const { panel, events } = editor('cascade8', { cascade8: slot })
  assert.equal(selected(panel), 1, 'legacy channel fallback')
  panel.settings = { ...panel.settings, constellation: { cascade8: { ...slot, channel: 0 } } }
  assert.equal(selected(panel), 0)
  assert.equal(events.length, 0)
  choose(field(panel, 'Trigger source'), 1)
  assert.equal(events.at(-1).cascade8.channel, 1)
  assert.equal(selected(panel), 1)
  choose(field(panel, 'Trigger source'), 0)
  assert.equal(events.at(-1).cascade8.channel, 0)
  assert.equal(selected(panel), 0)
})

test('Music effect inputs remain internal strips and never offer a MIDI or file selector', () => {
  const { panel, events } = editor('millwheel', {})
  const markup = [...templates(panel.render())].map(t => t.strings.join('')).join(' ')
  assert.doesNotMatch(markup, /Sequence input|type=["']?file|parameter-routes|music-toolbar|Pulse levels/i)
  choose(field(panel, 'Input strip'), 'Synth')
  assert.equal(events.length, 1)
  assert.equal(events[0].millwheel.source, 'Synth')
  assert.equal(events[0].millwheel.on, false)
})

test('A routed dial identifies its sender and drops the label when disconnected', () => {
  const source = fresh('cascade8')
  source.on = true
  source.destinations[1] = 'trailglass/transpose'
  const { panel, events } = editor('trailglass', readRack({ cascade8: source }))
  const senders = () => [...templates(panel.render())]
    .filter(t => t.strings.join('').includes('class="sender"'))
    .map(t => t.values[0])
  assert.deepEqual(senders(), [devices.cascade8.title + ' · 2'])
  panel.settings = { ...panel.settings, constellation: {} }
  assert.deepEqual(senders(), [])
  assert.equal(events.length, 0)
})

const silence = side => side.every(n => n === 0)
const peak = side => side.reduce((high, n) => Math.max(high, Math.abs(n)), 0)
function bend(patch, options = {}) {
  const frame = {
    left: new Float32Array(512),
    right: new Float32Array(512),
    channel: 1, length: 1, tempo: 120, rate: 8000, root: 440, scheduled: true,
    controls: [], notes: [],
    sources: [{ id: 'pad-3', rate: 8000, left: Float32Array.of(0.5), right: Float32Array.of(-0.25) }],
    ...options,
  }
  bufferBend.render({ source: 2, pad: 3, steps: 0, amount: 100, ...patch }, frame)
  return frame
}

test('Buffer Bend follows each side of the insert and keeps the SDK standalone pad player', () => {
  const preview = bend({}, { scheduled: false })
  assert.equal(preview.left[0], 0.5)
  assert.equal(preview.right[0], -0.25)
  for (const source of [1, 2]) {
    const idle = bend({ source })
    assert.ok(silence(idle.left) && silence(idle.right))
    const hit = new Float32Array(512)
    hit[42] = 0.25
    const active = bend({ source }, { left: hit })
    assert.ok(silence(active.left.subarray(0, 42)) && peak(active.left) > 0)
    assert.ok(silence(active.right))
    const dry = Float32Array.of(0.25, 0, -0.5, 0.125)
    assert.deepEqual(bend({ source, amount: 0 }, { left: dry.slice() }).left, dry)
    assert.ok(silence(bend({ source, mode: 1, amount: 0 }, { left: dry.slice() }).left))
  }
  const left = () => new Float32Array(512).fill(0.25)
  assert.equal(bend({ amount: 50 }, { left: left() }).left[0], 0.1875)
  assert.equal(bend({ amount: 100 }, { left: left() }).left[0], 0.125)
})

test('Buffer Bend treats zero-velocity MIDI as a release, even with input on the strip', () => {
  const play = velocity => bend({ mode: 1 }, {
    left: new Float32Array(512).fill(0.5),
    notes: [{ note: 60, velocity, at: 0, length: 1 }],
  })
  assert.ok(silence(play(0).left))
  assert.ok(peak(play(96).left) > 0)
})

test('Buffer Bend in the Music rack respects channel gain and leaves a silent second bus silent', t => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'AudioBuffer', saved)
    else delete globalThis.AudioBuffer
  })
  globalThis.AudioBuffer = class {
    constructor({ length, numberOfChannels }) {
      this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(side) { return this.data[side] }
  }
  const sequence = new StepSequence()
  sequence.clock(240, 2)
  sequence.editChain(1, { add: 'glassfin' })
  sequence.editChain(1, { add: 'bufferbend' })
  const patch = { ...sequence.chain(1).patches.bufferbend, source: 2, pad: 1, amount: 100, steps: 0, midi: 0 }
  sequence.editChain(1, { configure: 'bufferbend', patch })
  const song = { sequence, receiver: { tuning: 440 } }
  const render = (loop, channel = {}) => {
    sequence.setChannel(1, { volume: 127, expression: 127, pan: 64, ...channel })
    const buffer = new AudioBuffer({ length: Math.ceil(48000 * sequence.seconds), numberOfChannels: 2 })
    const parts = renderDevices(song, song, [{ channel: 1, source: 'Wf33', buffer }], loop)
    const wf = parts.find(part => part.source === 'Wf33').buffer
    assert.ok(silence(wf.getChannelData(0)) && silence(wf.getChannelData(1)))
    return parts.find(part => part.source === 'Synth').buffer.data
  }
  sequence.editChain(1, { configure: 'bufferbend', patch: { mode: 0, amount: 0 } })
  const dry = new AudioBuffer({ length: 6000, numberOfChannels: 2 })
  dry.getChannelData(0).fill(0.27)
  const original = { channel: 1, source: 'Wf33', buffer: dry }
  assert.ok(renderDevices(song, song, [original], true).includes(original))
  sequence.editChain(1, { configure: 'bufferbend', patch })
  for (const loop of [false, true]) {
    sequence.setStep(1, 1, { note: 60, velocity: 0, gate: 90 })
    assert.ok(render(loop).every(silence))
    sequence.setStep(1, 1, { note: 60, velocity: 100, gate: 90 })
    assert.ok(render(loop, { volume: 0 }).every(silence))
    assert.ok(render(loop, { expression: 0 }).every(silence))
    const [left, right] = render(loop, { pan: 0 })
    assert.ok(peak(left) > 0 && silence(right))
    const [quiet] = render(loop, { pan: 0, volume: 32 })
    assert.ok(peak(quiet) > 0 && peak(quiet) < peak(left) / 2)
    const [silent, active] = render(loop, { pan: 127 })
    assert.ok(silence(silent) && peak(active) > 0)
  }
})

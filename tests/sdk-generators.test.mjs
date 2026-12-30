import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// The clean SDK job runs before Studio is installed. Resolve its public
// exports from the package itself, even when imported by the Music transport.
const studio = createRequire(resolve('src/package.json'))

async function api(directory, contents, loader) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: resolve(directory) },
    loader,
    plugins: [{
      name: 'studio-exports',
      setup(builder) {
        builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
      },
    }],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

const { StepSequence, generators, generatorDefaults, generate } = await api(
  'examples/mixer',
  "export * from '@waterfallmusic/sdk/sequence'; export * from '@waterfallmusic/sdk/generators/bank'",
)
const { devices, destinations, fresh, readRack, routed } = await api(
  'src',
  "export * from '@waterfallsim/studio/scene/constellation/bank'",
)

test('each launcher has one model, title and public control key per parameter', () => {
  const specs = { ...generators, ...devices }
  assert.equal(Object.keys(specs).length, Object.keys(generators).length + Object.keys(devices).length)
  assert.equal(new Set(Object.values(specs).map(spec => spec.title)).size, Object.keys(specs).length)
  for (const [id, spec] of Object.entries(specs)) {
    assert.equal(spec.id, id)
    assert.equal(new Set(spec.dials.map(d => d.key)).size, spec.dials.length)
    assert.ok(spec.presets.length, id)
  }
})

for (const [id, spec] of Object.entries(generators)) {
  test(id + ' runs without MIDI, repeats and gives back the unmodified steps', () => {
    const s = new StepSequence()
    s.setStep(1, 1, { note: 63, velocity: 121, gate: 75 })
    const original = s.messages()
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const state = {
        active: id,
        patches: { [id]: { ...generatorDefaults(spec), ...patch } },
      }
      s.setGenerator(1, state)
      assert.deepEqual(s.generator(1), state)
      for (let length = 1; length <= 24; length++) {
        s.clock(153, length)
        const hits = generate(state, length)
        assert.deepEqual(generate(state, length), hits)
        if (length === 24 && !Object.keys(patch).length) assert.ok(hits.length)
        const wire = s.messages().filter(e => e.voice !== undefined)
        assert.equal(wire.length, hits.length * 2)
        const open = new Set()
        for (const { seconds, voice, bytes } of wire) {
          assert.ok(seconds >= 0 && seconds <= s.seconds + 1e-9)
          if (bytes[0] === 0x90) open.add(voice)
          else assert.ok(open.delete(voice))
        }
        assert.equal(open.size, 0)
      }
    }
    const copy = new StepSequence()
    copy.replaceFrom(s)
    assert.deepEqual(s.messages(), copy.messages())
    const before = s.generator(1)
    assert.throws(() => s.setGenerator(1, { active: id, patches: { [id]: {} } }))
    assert.deepEqual(s.generator(1), before)
    s.setGenerator(1, { ...before, active: null })
    s.clock(new StepSequence().tempo, new StepSequence().length)
    assert.deepEqual(s.messages(), original)
  })
}
for (const [id, spec] of Object.entries(devices)) {
  test(id + ' is silent by default and restores its patches without transient modulation', () => {
    const slot = fresh(id)
    assert.equal(slot.on, false)
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const rack = { [id]: { ...slot, patch: { ...slot.patch, ...patch } } }
      assert.deepEqual(readRack(JSON.parse(JSON.stringify(rack))), rack)
      assert.deepEqual(routed(rack, 0), {})
    }
    assert.throws(() => readRack({ [id]: { ...slot, source: 'Grains' } }))
    if (!spec.modulate) return
    const name = destinations.keys().next().value
    if (!name) return
    const { id: to, dial } = destinations.get(name)
    const rack = {
      [id]: { ...slot, on: true },
      [to]: { ...fresh(to), on: true },
    }
    rack[id].destinations[0] = name
    const snapshot = structuredClone(rack)
    for (let k = 0; k < 64; k++) {
      const v = routed(rack, k / 2)[to][dial.key]
      assert.ok(v >= dial.min && v <= dial.max)
    }
    assert.deepEqual(rack, snapshot)
    rack[id].destinations[0] = ''
    assert.deepEqual(routed(rack, 0), {})
  })
}

test('preview MIDI file encodes tempo, release before retrigger, and the silent tail', async () => {
  const { clipBytes } = await api('examples/mixer', "export * from '@waterfallmusic/sdk/generators/clip'")
  const note = { at: 0, length: 1, note: 60, velocity: 96 }
  const bytes = clipBytes([note, { ...note, at: 1 }], 4, 120)
  assert.equal(new DataView(bytes.buffer).getUint32(18), bytes.length - 22)
  assert.deepEqual(
    [...bytes.slice(22)],
    [
      0, 255, 81, 3, 7, 161, 32, 0, 144, 60, 96, 120, 128, 60, 0, 0, 144, 60, 96, 120, 128, 60, 0, 129, 112,
      255, 47, 0,
    ],
  )
  assert.throws(() => clipBytes([{ ...note, note: 128 }], 4, 120))
  for (const channel of [0, 1.5, 17]) assert.throws(() => clipBytes([note], 4, 120, channel))
  for (const channel of [1, 3, 16]) {
    const clip = clipBytes([note], 4, 120, channel)
    assert.equal(clip[30], 0x90 | (channel - 1))
    assert.equal(clip[34], 0x80 | (channel - 1))
  }
})

test('A preview can change its patch without interrupting the playing generator', () => {
  const [active, idle] = Object.keys(generators)
  if (!idle) return
  const s = new StepSequence()
  s.setGenerator(1, { active, patches: {} })
  const before = s.messages()
  const playing = s.performanceVersion
  let events = 0
  s.addEventListener('change', () => events++)
  s.setGenerator(1, { active, patches: { [idle]: generatorDefaults(generators[idle]) } })
  assert.equal(events, 0)
  assert.equal(s.performanceVersion, playing)
  assert.deepEqual(s.messages(), before)
})
test('A pending generator recall follows transport without opening its panel', () => {
  const id = Object.keys(generators).find(key => generators[key].advance)
  if (!id) return
  const s = new StepSequence()
  const patch = { ...generatorDefaults(generators[id]), armed: 1, boundary: 2, cue: 1 }
  s.setGenerator(1, { active: id, patches: { [id]: patch } })
  s.advanceGenerators(15 / s.tempo)
  assert.equal(s.generator(1).patches[id].cue, 1)
  s.advanceGenerators(30 / s.tempo)
  assert.equal(s.generator(1).patches[id].cue, 0)
})
test('The running clock recalls a queued generator before scheduling MIDI with no UI attached', async () => {
  const id = Object.keys(generators).find(key => generators[key].advance)
  if (!id) return
  const { MusicTransport } = await api(
    'examples/mixer',
    "export { MusicTransport } from '@waterfallmusic/sdk/transport'",
    { '.css': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  )
  const sequence = new StepSequence()
  const patch = { ...generatorDefaults(generators[id]), armed: 1, boundary: 2, cue: 1 }
  sequence.setGenerator(1, { active: id, patches: { [id]: patch } })
  const context = { currentTime: 15 / sequence.tempo }
  const project = Object.assign(new EventTarget(), {
    sequence,
    audio: { context },
    clips: { events: new EventTarget() },
    sampler: new EventTarget(),
    update() {},
  })
  const clock = new MusicTransport(project)
  const scheduled = []
  clock.midi.schedule = () => scheduled.push(sequence.generator(1).patches[id].cue)
  // Drive the actual timer callback without opening a sound card or MIDI port.
  clock.activeDuration = sequence.seconds
  clock.state = 'playing'
  clock.tick()
  context.currentTime = 30 / sequence.tempo
  clock.state = 'paused'
  clock.tick()
  assert.equal(sequence.generator(1).patches[id].cue, 1)
  clock.state = 'playing'
  clock.tick()
  assert.deepEqual(scheduled, [1, 0])
})
test('Rhythms round trip and accept only the six named bank positions', () => {
  for (const id of Object.keys(devices)) {
    for (let rhythm = 0; rhythm < 6; rhythm++) {
      const slot = { ...fresh(id), rhythm }
      assert.deepEqual(readRack({ [id]: slot })[id], slot)
    }
    for (const rhythm of [-1, 1.5, 6, NaN]) assert.throws(() => readRack({ [id]: { ...fresh(id), rhythm } }))
  }
})

test('generated and layered notes share the receiving channel rack and input meter', () => {
  const sequence = new StepSequence()
  const active = Object.keys(generators)[0]
  if (!active) return
  sequence.setGenerator(9, { active, patches: {}, layer: true })
  sequence.setTrack(9, { channel: 3 })
  sequence.setStep(9, 1, { note: 70, velocity: 77 })
  sequence.setStep(3, 1, { note: 62, velocity: 90 })
  sequence.setEffects(9, { highNote: 120 })
  const wire = stage => sequence.messages(stage).filter(e => e.voice !== undefined)
  const input = wire('input')
  const on = input.filter(e => e.bytes[0] === 0x92)
  assert.ok(on.length > 2)
  assert.equal(input.length, on.length * 2)
  assert.equal(new Set(on.map(e => e.voice)).size, on.length)
  sequence.editChain(3, { add: 'pitch' })
  sequence.editChain(3, { set: { semitones: 5 } })
  assert.deepEqual(wire('input'), input)
  assert.deepEqual(wire('output'), input.map(e => ({
    ...e, bytes: [e.bytes[0], e.bytes[1] + 5, e.bytes[2]],
  })))
  sequence.editChain(3, { bypass: 'pitch', off: true })
  assert.deepEqual(wire('output'), input)
  sequence.setChannel(3, {mute:true})
  assert.deepEqual(wire('input'), input)
  assert.deepEqual(wire('output'), [])
})

test('a shared effect preserves receiver buses and cannot overwrite reusable dry signals', async t => {
  const { renderDevices, deviceBank } = await api(
    'examples/mixer',
    "export * from '@waterfallmusic/sdk/devices/audio'; export { deviceBank } from '@waterfallmusic/sdk/devices/bank'",
  )
  class Buffer {
    constructor({ length }) {
      this.data = [new Float32Array(length), new Float32Array(length)]
    }
    getChannelData(n) {
      return this.data[n]
    }
  }
  const old = globalThis.AudioBuffer
  globalThis.AudioBuffer = Buffer
  t.after(() => {
    if (old) globalThis.AudioBuffer = old
    else delete globalThis.AudioBuffer
  })
  const sequence = new StepSequence()
  sequence.clock(120, 2)
  const pool = []
  const project = { sequence, receiver: { tuning: 440 }, sampler: { instrumentSources: () => pool } }
  const make = (source, value) => {
    const buffer = new Buffer({ length: 12000 })
    buffer.getChannelData(0)[0] = value
    return { channel: 1, source, buffer }
  }
  const a = make('Wf33', .25)
  const b = make('Grains', .5)
  const passes = []
  const effect = deviceBank.get('frostmill')
  const instrument = deviceBank.get('glassfin')
  t.mock.method(effect, 'render', (_, f) => { f.left[0] *= .5 })
  t.mock.method(instrument, 'render', (_, f) => {
    passes.push(f.loop)
    assert.equal(!!f.opening, f.loop)
    if (f.opening) f.opening.left[0] = .5
    f.left[0] = 1
  })
  const run = loop => Object.fromEntries(renderDevices(project, project, [a, b], loop)
    .map(r => [r.source, r.buffer.getChannelData(0)[0]]))
  sequence.editChain(1, { add: 'glassfin' })
  const dry = run(true)
  assert.ok(dry.Synth > 0)
  assert.deepEqual([dry.Wf33, dry.Grains], [.25, .5])
  sequence.editChain(1, { add: 'frostmill' })
  const wet = run(true)
  assert.deepEqual([wet.Wf33, wet.Grains, wet.Synth], [.125, .25, dry.Synth / 2])
  assert.deepEqual(run(true), wet)
  assert.deepEqual(passes, [true])
  sequence.setChannel(1, { volume: 50 })
  assert.equal(run(true).Synth, wet.Synth / 2)
  assert.deepEqual(passes, [true])
  run(false)
  sequence.setStep(1, 1, { velocity: 64 })
  run(false)
  assert.deepEqual(passes, [true, false, false])
  assert.deepEqual([a.buffer.data[0][0], b.buffer.data[0][0]], [.25, .5])
})

test('timed CC volume and expression do not silence the gate that triggered them', async () => {
  const { gateEnvelope } = await api('examples/mixer', "export { gateEnvelope } from '@waterfallmusic/sdk/gates'")
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 110, gate: 80 })
  const before = gateEnvelope(1, s.messages())
  assert.ok(before.some(e => e.level > 0))
  s.editChain(1, { add: 'tideglass' })
  s.editChain(1, { configure: 'tideglass', patch: { route1: 8, route2: 12, base: 0 } })
  assert.ok(s.messages().some(e => e.automation && e.bytes[2] === 0))
  assert.deepEqual(gateEnvelope(1, s.messages()), before)
})

test('reading a queued recall through a send and a monitored channel leaves the current loop intact', () => {
  const score = new StepSequence()
  const original = generatorDefaults(generators.onedrop)
  const choose = patch => score.setGenerator(1, { active: 'onedrop', patches: { onedrop: patch } })
  choose(original)
  score.setRouting(1, { to: 2 })
  score.setRouting(3, { feed: { source: 2, stage: 'channel', monitor: 'in', armed: false, onStrip: true } })
  const current = score.messages()
  const first = () => score.messages().find(e => e.bytes[0] === 0x92).bytes[1]
  assert.equal(first(), 50)
  choose({ ...original, cue: 2, armed: 15, boundary: 16 })
  assert.equal(score.nextLap(first), 47)
  assert.deepEqual(score.messages(), current)
  assert.throws(() => score.nextLap(() => {
    assert.equal(first(), 47)
    throw Error('Cancelled render')
  }), /Cancelled render/)
  choose(original)
  assert.deepEqual(score.messages(), current)
  assert.equal(score.nextLap(first), undefined)
})

test('a queued recall schedules the built-in receiver at the same boundary and can be cancelled', async () => {
  const { MusicTransport } = await api(
    'examples/mixer',
    "export { MusicTransport } from '@waterfallmusic/sdk/transport'",
    { '.css': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  )
  const sequence = new StepSequence()
  const original = generatorDefaults(generators.onedrop)
  const choose = patch => sequence.setGenerator(1, { active: 'onedrop', patches: { onedrop: patch } })
  choose(original)
  const starts = [], mutes = []
  let stops = 0
  const context = {
    currentTime: sequence.seconds - .06,
    createGain: () => ({ context, gain: { value: 1 }, connect: node => node, disconnect() {} }),
    createBufferSource: () => ({
      connect() {}, disconnect() {}, stop() { stops++ },
      start(at, phase) { starts.push([at, phase, this.buffer.pitch]) },
    }),
  }
  const project = Object.assign(new EventTarget(), {
    sequence, audio: { context, input: () => ({}) },
    clips: { events: new EventTarget(), clipBuffer() {} },
    sampler: Object.assign(new EventTarget(), { render() {} }),
    destination: (_, source) => source,
    receiver: {
      channel: 1,
      render: () => ({ pitch: sequence.messages().find(e => e.bytes[0] === 144).bytes[1] }),
    },
  })
  const transport = new MusicTransport(project)
  transport.clock = { start: 0, origin: 0, end: Infinity }
  transport.state = 'playing'
  transport.stopVoice = Object.assign(() => {}, { muteAt: at => mutes.push(at) })
  choose({ ...original, cue: 2, armed: 15, boundary: 16 })
  assert.deepEqual(starts, [[sequence.seconds, 0, 47]])
  assert.equal(sequence.generator(1).patches.onedrop.cue, 2)
  choose(original)
  assert.deepEqual(mutes, [sequence.seconds, undefined])
  assert.equal(stops, 1)
})

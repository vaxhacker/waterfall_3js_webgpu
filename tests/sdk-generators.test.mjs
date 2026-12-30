import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

async function api(directory, contents, loader) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: resolve(directory) },
    loader,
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
// Its elements register globally, so load the transport once.
let playback
const loadPlayback = () => (playback ??= api(
  'examples/mixer',
  "export { MusicTransport } from '@waterfallmusic/sdk/transport'; export { MidiGates } from '@waterfallmusic/sdk/gates'; export { MidiQueue } from '@waterfallmusic/sdk/midi-output'",
  { '.css': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
))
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
  const { MusicTransport } = await loadPlayback()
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
    f.left[0] = 1
  })
  const run = loop => Object.fromEntries(renderDevices(project, project, [a, b], loop)
    .map(r => [r.source, r.buffer.getChannelData(0)[0]]))
  sequence.editChain(1, { add: 'glassfin' })
  const dry = run(true)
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
  s.editChain(1, { configure: 'tideglass', patch: { route1: 21, base: 0 } })
  // No device can send the strip's controllers. Readdress its contour on the wire.
  for (const cc of [7, 11]) {
    const wire = s.messages().map(e => e.automation ? { ...e, bytes: [e.bytes[0], cc, e.bytes[2]] } : e)
    assert.ok(wire.some(e => e.automation && e.bytes[1] === cc && e.bytes[2] === 0))
    assert.deepEqual(gateEnvelope(1, wire), before)
  }
})

test('a queued recall schedules the built-in receiver at the same boundary and can be cancelled', async () => {
  const { MusicTransport } = await loadPlayback()
  const sequence = new StepSequence()
  const original = generatorDefaults(generators.onedrop)
  const choose = patch => sequence.setGenerator(1, { active: 'onedrop', patches: { onedrop: patch } })
  choose(original)
  const starts = [], mutes = []
  let stops = 0
  const context = {
    currentTime: sequence.seconds - .06,
    createGain: () => ({ connect() {}, disconnect() {} }),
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

test('PX and generator notes keep distinct voices across all sixteen bars and MIDI channels', () => {
  const sequence = new StepSequence()
  sequence.clock(120, 24)
  sequence.setStep(1, 1, { velocity: 80, bar: 16, shift: 15 })
  const layer = { active: 'onedrop', layer: true, patches: { onedrop: generatorDefaults(generators.onedrop) } }
  for (const channel of [2, 16]) {
    sequence.setGenerator(channel, layer)
    sequence.setStep(channel, 24, { note: 50, velocity: 98 })
  }
  sequence.editChain(16, { add: 'lightlog' })
  const attacks = () => sequence.messages().filter(event => event.bytes[0] >> 4 === 9)
  const wire = attacks()
  const ids = wire.map(event => event.voice)
  assert.equal(sequence.bars, 16)
  assert.equal(new Set(ids).size, ids.length)
  for (const channel of [2, 16]) {
    const part = wire.filter(event => event.bytes[0] === 0x90 + channel - 1)
    assert.ok(part.length > 16)
    assert.equal(new Set(part.map(event => Math.floor(event.seconds / 3))).size, 16)
  }
  sequence.setStep(1, 2, { velocity: 80 })
  assert.deepEqual(attacks().filter(event => event.bytes[0] !== 0x90), wire.filter(event => event.bytes[0] !== 0x90))
})

test('strip gates and the audio buffers follow MIDI when a delayed note crosses the loop', async () => {
  const { MusicTransport, MidiGates, MidiQueue } = await loadPlayback()
  const saved = { AudioBuffer: globalThis.AudioBuffer, window: globalThis.window }
  globalThis.AudioBuffer = class {
    constructor({ numberOfChannels, length, sampleRate }) {
      Object.assign(this, { length, sampleRate, ears: Array.from({ length: numberOfChannels }, () => new Float32Array(length)) })
    }
    getChannelData(side) { return this.ears[side] }
  }
  globalThis.window = globalThis
  const frames = 48000
  const song = (tempo, length) => {
    const sequence = new StepSequence()
    sequence.clock(tempo, length)
    sequence.setStep(1, 1, { note: 40, velocity: 60, gate: 20 })
    sequence.setStep(1, length, { note: 72, velocity: 90, gate: 20, delayMs: 499 })
    sequence.setTrackDelay(1, 90)
    return sequence
  }
  const midi = (sequence, start, end) => {
    const attacks = []
    const queue = new MidiQueue({ send: (bytes, at) => bytes[0] === 144 && attacks.push([at / 1000, bytes[2]]), clear() {} },
      sequence, { origin: 0, start, end }, new Set([1]))
    // Never clear: only the first call fills an empty queue.
    for (let t = start; t < end; t += .01) queue.schedule(t, t * 1000)
    return attacks
  }
  try {
    for (const [tempo, length] of [[120, 16], [137, 7], [300, 3], [300, 1]]) for (const loop of [true, false]) {
      const sequence = song(tempo, length), span = sequence.seconds
      const started = []
      const context = {
        currentTime: 0,
        createGain: () => ({ connect() {}, disconnect() {}, gain: { cancelScheduledValues() {}, setValueAtTime() {} } }),
        createBufferSource: () => ({
          connect() {}, disconnect() {}, stop() {},
          start(at, offset) { started.push({ at, offset, buffer: this.buffer, from: this.loopStart, to: this.loopEnd }) },
        }),
      }
      const quiet = () => {}
      const project = Object.assign(new EventTarget(), {
        sequence, update: quiet, gateRouting: () => new Map(), destination: (_, source) => source,
        instruments: { source: node => node },
        audio: { context, resume: async () => {}, close: quiet, playbackWindow: quiet, input: () => ({}) },
        clips: { events: new EventTarget(), clipBuffer: quiet, playbackContext: quiet, stop: quiet, patchClips: () => ({ close: quiet, schedule: quiet }) },
        sampler: Object.assign(new EventTarget(), { render: quiet, stopAudition: quiet }),
        receiver: {
          channel: 1, staticPatch: () => '',
          // One click per attack, as loud as its velocity.
          render() {
            const buffer = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil((span + 1.5) * frames), sampleRate: frames })
            for (const e of sequence.messages()) if (e.bytes[0] === 144) buffer.getChannelData(0)[Math.round(e.seconds * frames)] = e.bytes[2]
            return buffer
          },
        },
      })
      const transport = new MusicTransport(project)
      transport.loop = loop
      await transport.play()
      assert.equal(transport.error, '')
      const { origin } = transport.clock
      transport.stop()
      const [voice] = started
      const end = loop ? span * 16 : span
      const heard = []
      const data = voice.buffer.getChannelData(0)
      const add = (from, to, at) => {
        for (let i = Math.round(from * frames); i < Math.round(to * frames); i++) if (data[i] && at + i / frames - from < end - 1e-6) heard.push([at + i / frames - from, data[i]])
      }
      add(voice.offset, voice.to, voice.at - origin)
      for (let at = voice.at - origin + voice.to - voice.offset; at < end; at += voice.to - voice.from) add(voice.from, voice.to, at)
      const due = midi(sequence, 0, end)
      const label = tempo + '/' + length + (loop ? ' looped' : ' once')
      assert.equal(heard.length, due.length, label)
      due.forEach(([at, velocity], i) => {
        assert.ok(Math.abs(heard[i][0] - at) < 1e-4, label + ' at ' + at)
        assert.equal(heard[i][1], velocity)
      })
      if (!loop) assert.ok(heard.every(([, velocity]) => velocity === 60), 'a single take ends before the late note')

      const opened = []
      const gain = { cancelScheduledValues() {}, setValueAtTime: (level, at) => opened.push([at, level]) }
      const gates = new MidiGates(
        Object.assign(new EventTarget(), {
          sequence, gateRouting: () => new Map([['Field', 1]]), destination: (_, bus) => bus, instruments: { connect: () => gain },
        }),
        { input: () => ({}) }, context, 0, 0, end,
      )
      for (; context.currentTime < end; context.currentTime += .1) gates.schedule()
      gates.close()
      const loud = (90 * 100) / 127 ** 2
      const late = due.filter(([, velocity]) => velocity === 90).map(([at]) => at)
      const edges = opened.filter(([, level]) => Math.abs(level - loud) < 1e-9).map(([at]) => at)
      assert.equal(edges.length, late.length, label + ' gate')
      for (const [i, at] of late.entries()) assert.ok(Math.abs(edges[i] - at) < 1e-4, label + ' gate at ' + at)
    }
  } finally {
    Object.assign(globalThis, saved)
  }
})

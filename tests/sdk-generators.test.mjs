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
// Its elements register globally, so load the transport once.
let playback
const loadPlayback = () => (playback ??= api(
  'examples/mixer',
  "export { MusicTransport } from '@waterfallmusic/sdk/transport'; export { MidiGates, gateEnvelope } from '@waterfallmusic/sdk/gates'; export { MidiQueue } from '@waterfallmusic/sdk/midi-output'",
  { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
))
const { deviceBank, defaultsFor } = await api('examples/mixer', "export * from '@waterfallmusic/sdk/devices/bank'")
const devices = Object.fromEntries(deviceBank)

test('each launcher has one model, title and public control key per parameter', () => {
  assert.ok(deviceBank.size >= 71, 'missing rack devices')
  assert.ok(Object.keys(generators).length >= 32, 'missing MIDI generators')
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
        const bars = Array.from({ length: s.bars }, (_, bar) => generate(state, length, undefined, bar))
        assert.equal(wire.length, bars.flat().length * 2)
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
test('Music rack programs round trip on their own strips and reject invalid edits atomically', () => {
  let count = 0
  for (const [id, spec] of deviceBank) {
    const sequence = new StepSequence()
    const empty = sequence.chain(1)
    assert.deepEqual(empty.order, [], id)
    sequence.editChain(4, { add: id })
    const defaults = defaultsFor(spec)
    assert.deepEqual(sequence.chain(4).patches[id], defaults, id)
    for (const { name, patch } of spec.presets) {
      sequence.editChain(4, { configure: id, patch: { ...defaults, ...patch } })
      const before = sequence.chain(4)
      assert.deepEqual(before.patches[id], { ...defaults, ...patch }, id + ' ' + name)
      const restored = new StepSequence()
      // JSON normalizes negative zero in generated dial values.
      const stored = JSON.parse(JSON.stringify(before))
      restored.setChain(4, stored)
      assert.deepEqual(restored.chain(4), stored, id + ' ' + name)
      count++
    }
    sequence.editChain(4, { bypass: id, off: true })
    const saved = sequence.chain(4)
    assert.deepEqual(saved.bypassed, [id])
    assert.throws(() => sequence.editChain(4, { configure: id, patch: { invalidControl: 7 } }))
    assert.deepEqual(sequence.chain(4), saved)
    assert.deepEqual(sequence.chain(1), empty)
  }
  assert.ok(count >= 379, 'missing rack programs')
})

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
  assert.ok(id)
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
  assert.ok(id)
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
test('generated and layered notes share the receiving channel rack and input meter', () => {
  const sequence = new StepSequence()
  const active = Object.keys(generators)[0]
  assert.ok(active)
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
  // A new one plays on for some bars, which lengthens the song and with it the
  // instrument. This is about an effect as long as the bar.
  sequence.editChain(1, {
    configure: 'frostmill',
    patch: { [effect.dials.find(d => d.label === 'Repeats').key]: 0 },
  })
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

test('a newly inserted Frost Mill carries each receiver bus through its entire two-bar loop', async t => {
  const { renderDevices, renderOn } = await api(
    'examples/mixer', "export { renderDevices, renderOn } from '@waterfallmusic/sdk/devices/audio'",
  )
  class Stereo {
    constructor({ length }) {
      this.data = [new Float32Array(length), new Float32Array(length)]
    }
    getChannelData(n) { return this.data[n] }
  }
  const old = globalThis.AudioBuffer
  globalThis.AudioBuffer = Stereo
  t.after(() => {
    if (old) globalThis.AudioBuffer = old
    else delete globalThis.AudioBuffer
  })
  const sequence = new StepSequence(), rate = 48000
  sequence.clock(120, 16)
  sequence.editChain(1, { add: 'frostmill' })
  const d = deviceBank.get('frostmill'), patch = sequence.chain(1).patches.frostmill
  assert.deepEqual(patch, defaultsFor(d))
  assert.equal(sequence.bars, 2)
  const length = rate * 4
  const project = { sequence, receiver: { tuning: 440 } }
  const inputs = ['Wf33', 'Grains'].map((source, bus) => {
    const buffer = new Stereo({ length })
    const x = buffer.getChannelData(bus)
    // Whole waves, so that the loop needs no fade of its own.
    const waves = bus ? 2445 : 917
    for (let i = 0; i < length; i++) x[i] = 0.3 * Math.sin((2 * Math.PI * waves * i) / length)
    return { source, buffer, channel: 1 }
  })
  const parts = renderDevices(project, project, [...inputs], true)
  assert.equal(parts.length, 2)
  for (const [bus, input] of inputs.entries()) {
    const { buffer, opening } = parts.find(part => part.source === input.source)
    assert.equal(opening, 4)
    assert.equal(buffer.getChannelData(bus).length, 2 * length)
    assert.ok(buffer.getChannelData(1 - bus).every(x => x === 0))
    const copy = () => ({ left: input.buffer.data[0].slice(), right: input.buffer.data[1].slice() })
    const first = copy(), next = { ...sequence.score(1), rate, root: 440, sources: [], loop: true, ...copy() }
    renderOn(d, patch, next, first, d.carries(patch))
    const actual = buffer.getChannelData(bus), side = bus ? 'right' : 'left'
    for (const [pass, expected] of [first, next].entries()) {
      const x = actual.subarray(pass * length, (pass + 1) * length)
      assert.ok(x.some(v => Math.abs(v) > 0.01))
      assert.deepEqual(x, expected[side])
    }
    assert.notDeepEqual(first[side].subarray(0, 2000), next[side].subarray(0, 2000))
  }
})

test('timed CC volume and pan preserve the trigger while expression scales its held gate', async () => {
  const { gateEnvelope } = await loadPlayback()
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 110, gate: 80 })
  const before = gateEnvelope(1, s.messages())
  assert.ok(before.some(e => e.level > 0))
  s.editChain(1, { add: 'tideglass' })
  s.editChain(1, { configure: 'tideglass', patch: { route1: 21, base: 0 } })
  // No device can send the strip's controllers. A receiver still reads them
  // from a wire, so readdress the same contour.
  const contour = cc => s.messages().map(e =>
    e.automation && e.bytes[1] === 20 ? { ...e, bytes: [e.bytes[0], cc, e.bytes[2]] } : e)
  for (const cc of [7, 10]) {
    assert.ok(contour(cc).some(e => e.automation && e.bytes[1] === cc && e.bytes[2] === 0))
    assert.deepEqual(gateEnvelope(1, contour(cc)), before)
  }
  const wire = contour(11)
  const release = before.at(-1).seconds
  const levels = wire.filter(e => e.automation && e.bytes[1] === 11 && e.seconds < release)
  const heard = gateEnvelope(1, wire)
  assert.equal(heard[0].level, 0)
  assert.ok(heard.some(e => e.level > 0))
  assert.equal(heard.length, levels.length + 1)
  levels.forEach(({ seconds, bytes }, i) => {
    assert.equal(heard[i].seconds, seconds)
    assert.ok(Math.abs(heard[i].level - before[0].level * bytes[2] / 127) < 1e-12)
  })
  assert.deepEqual(heard.at(-1), { seconds: release, level: 0 })
})

test('a queued recall schedules the built-in receiver at the same boundary and can be cancelled', async t => {
  const saved = globalThis.window
  globalThis.window = globalThis
  t.after(() => {
    if (saved === undefined) delete globalThis.window
    else globalThis.window = saved
  })
  const { MusicTransport } = await loadPlayback()
  const sequence = new StepSequence()
  const original = generatorDefaults(generators.onedrop)
  const choose = patch => sequence.setGenerator(1, { active: 'onedrop', patches: { onedrop: patch } })
  choose(original)
  const starts = [], mutes = []
  let stops = 0
  const context = {
    currentTime: sequence.seconds - .06,
    createGain: () => ({ context, gain: {}, connect: node => node, disconnect() {} }),
    createBufferSource: () => ({
      connect() {}, disconnect() {}, stop() { stops++ },
      start(at, phase) { starts.push([at, phase, this.buffer.pitch]) },
    }),
  }
  const project = Object.assign(new EventTarget(), {
    sequence, audio: { context, input: () => ({}) },
    clips: { events: new EventTarget() },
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
        createGain: () => ({ context, connect: node => node, disconnect() {}, gain: { cancelScheduledValues() {}, setValueAtTime() {} } }),
        createBufferSource: () => ({
          connect() {}, disconnect() {}, stop() {},
          start(at, offset) { started.push({ at, offset, buffer: this.buffer, from: this.loopStart, to: this.loopEnd }) },
        }),
      }
      const quiet = () => {}
      const project = Object.assign(new EventTarget(), {
        sequence, update: quiet, frame: () => ({}), submix: [], sendModes: {}, stripFeeds: {}, returnLanes: {}, placements: { placed: [] }, inserts: { clock: () => ({ begin: quiet, update: quiet, pulse: quiet, stop: quiet }) }, gateRouting: () => new Map(), destination: (_, source) => source,
        instruments: { source: node => node },
        audio: { context, resume: async () => {}, close: quiet, playbackWindow: quiet, input: () => ({}) },
        clips: { events: new EventTarget(), playbackContext: quiet, stop: quiet },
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

const race = await api('examples/mixer', "export * from '@waterfallmusic/sdk/generators/millrace-engine'")
const millrace = generatorDefaults(generators.millrace)
const take = (patch, length = 16) => generate({ active: 'millrace', patches: { millrace: patch } }, length)

test('Millrace retains exact held spans, including a manual rest, across edits, take swaps and reload', () => {
  let p = { ...millrace, ...race.step(millrace, 0, 0, false) }
  for (const i of [0, 1, 2]) p = { ...p, ...race.hold(p, i) }
  const before = take(p)
  assert.ok(before.every(h => h.at >= 1))
  p = { ...p, ...race.storeTake(p) }
  const variation = race.vary(p, 16)
  assert.deepEqual(Object.keys(variation), ['seed3'])
  assert.notDeepEqual(
    take({ ...p, ...variation }).map(h => h.at),
    before.map(h => h.at),
  )
  const ending = { ...p, ...race.newEnding(p, 3) }
  assert.notEqual(ending.main3, p.main3)
  assert.deepEqual(
    take(ending).filter(h => h.at < 12),
    before.filter(h => h.at < 12),
  )
  const changes = {
    ...variation,
    density: 100,
    offbeat: 100,
    level: 41,
    gate: 45,
    accent: 90,
    strum: 66,
    main3: 1,
  }
  p = { ...p, ...changes }
  assert.deepEqual(race.step(p, 1, 2, true), {})
  const edited = take(p)
  assert.deepEqual(
    edited.filter(h => h.at < 12),
    before.filter(h => h.at < 12),
  )
  assert.notDeepEqual(edited, before)
  const s = new StepSequence()
  s.setGenerator(3, {
    active: 'millrace',
    patches: { millrace: JSON.parse(JSON.stringify(p)) },
  })
  p = s.generator(3).patches.millrace
  p = { ...p, ...race.swap(p) }
  assert.deepEqual(take(p), before)
  p = { ...p, ...race.swap(p) }
  assert.deepEqual(take(p), edited)
  p = { ...p, ...race.loadProgram(millrace) }
  assert.deepEqual(take(p), take(millrace))
  assert.deepEqual(take({ ...p, ...race.swap(p) }), before, 'A program leaves the other take')
})

test('Millrace edits one alternate in isolation and respects odd loop boundaries', () => {
  for (const length of [1, 2, 3, 5, 7, 11, 17, 23, 24]) {
    const p = { ...millrace, density: 100, gate: 100, strum: 100 }
    const parts = race.spans(length)
    const original = take(p, length)
    for (const { i, start, end } of parts) {
      const alternate = {
        ...p,
        ['alt' + i]: 1,
        ['sub' + i]: (p['main' + i] + 1) % 7,
      }
      const modified = take(alternate, length)
      const outside = h => h.at < start || h.at >= end
      assert.notDeepEqual(modified, original)
      assert.deepEqual(modified.filter(outside), original.filter(outside))
      assert.deepEqual(take({ ...alternate, ['alt' + i]: 0 }, length), original)
      assert.ok(modified.every(h => outside(h) || h.at + h.length <= end + 1e-9))
    }
  }
})

test('Millrace roles preserve one route, emit no guide doubles and keep pitches and gates in bounds', () => {
  const s = new StepSequence()
  s.clock(137, 24)
  s.setTrack(9, { channel: 13 })
  const setup = s.messages().filter(e => e.voice === undefined)
  for (const role of [0, 1, 2, 3]) {
    for (const octave of [1, 5])
      for (const key of [0, 11])
        for (const voicing of [0, 1, 2]) {
          const p = {
            ...millrace,
            role,
            octave,
            key,
            voicing,
            density: 100,
            strum: 0,
            gate: 100,
            main3: 6,
          }
          const hits = take(p, 24)
          assert.equal(hits.length, role === 0 ? 72 : 24)
          assert.equal(new Set(hits.map(h => h.at)).size, 24)
          assert.equal(new Set(hits.map(h => [h.at, h.note].join('/'))).size, hits.length)
          s.setGenerator(9, { active: 'millrace', patches: { millrace: p } })
          const messages = s.messages()
          assert.deepEqual(
            messages.filter(e => e.voice === undefined),
            setup,
          )
          const wire = messages.filter(e => e.voice !== undefined)
          assert.equal(wire.length, hits.length * 2)
          assert.ok(wire.every(e => [0x8c, 0x9c].includes(e.bytes[0])))
          assert.deepEqual(
            wire.filter(e => e.bytes[0] === 0x9c).map(e => e.bytes.slice(1)),
            hits.map(h => [h.note, h.velocity]),
          )
        }
  }
  s.setTrack(9, { mute: true })
  assert.deepEqual(
    s.messages().filter(e => e.voice !== undefined),
    [],
  )
})

test('Millrace Offbeat follows the loop grid when chord starts fall between eighths', () => {
  for (const length of [10, 12, 14, 16, 18, 20, 22, 24]) {
    const starts = race.spans(length).map(span => span.start)
    for (let seed = 0; seed < 10; seed++) {
      const p = { ...millrace, role: 2, density: 45, seed0: seed, seed1: seed, seed2: seed, seed3: seed }
      const times = offbeat => take({ ...p, offbeat }, length).map(h => h.at)
      const on = times(0)
      const off = times(100)
      assert.equal(on.length, off.length)
      assert.ok(on.length > starts.length)
      assert.ok(starts.every(at => on.includes(at) && off.includes(at)))
      assert.ok(on.every(at => starts.includes(at) || at % 2 === 0), 'eighths at ' + length)
      assert.ok(off.every(at => starts.includes(at) || at % 2 === 1), 'offbeats at ' + length)
    }
  }
})

test('Millrace accents the same eighth-note grid and keeps the first attack of each chord strong', () => {
  const p = { ...millrace, role: 2, density: 100, accent: 100, level: 64 }
  const twelve = take(p, 12)
  const sixteen = take(p, 16)
  // The second chord starts at step index 3 or 4. The random draw for
  // each local note stays the same while the grid beneath it shifts.
  assert.equal(twelve[3].velocity, sixteen[4].velocity)
  assert.ok(twelve[4].velocity > sixteen[5].velocity)
  assert.ok(twelve[5].velocity < sixteen[6].velocity)
})

test('Millrace density adds attacks, offbeat redistributes them, gate and pitch controls stay independent', () => {
  const p = { ...millrace, role: 2 }
  const times = changes => take({ ...p, ...changes }, 24).map(h => h.at)
  let previous = []
  for (let density = 0; density <= 100; density++) {
    const next = times({ density })
    assert.ok(previous.every(t => next.includes(t)))
    previous = next
  }
  const even = times({ offbeat: 0 })
  const odd = times({ offbeat: 100 })
  assert.equal(even.length, odd.length)
  assert.ok(odd.filter(t => t % 2).length > even.filter(t => t % 2).length)
  assert.deepEqual(times({ gate: 10 }), times({ gate: 100 }))
  assert.deepEqual(times({ tones: 0 }), times({ tones: 100 }))
  assert.notDeepEqual(take({ ...p, tones: 0 }), take({ ...p, tones: 100 }))
})

test('Millrace exports the preview on a single channel with every strum, release and trailing rest', async () => {
  const { clipBytes } = await api('examples/mixer', "export * from '@waterfallmusic/sdk/generators/clip'")
  for (const channel of [1, 8, 16])
    for (const length of [1, 7, 16, 23, 24]) {
      const p = { ...millrace, gate: 100, strum: 100, density: 100, rest3: 63 }
      const hits = take(p, length)
      const file = clipBytes(hits, length, 120, channel)
      assert.equal(file[9], 0)
      assert.equal(file[11], 1)
      const expected = hits
        .flatMap(h => [
          [Math.round(h.at * 120), 0x90 + channel - 1, h.note, h.velocity],
          [Math.round((h.at + h.length) * 120), 0x80 + channel - 1, h.note, 0],
        ])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      // Fixed format-0 header, track header and the initial tempo event.
      let offset = 29,
        tick = 0
      const actual = []
      while (offset < file.length) {
        let delta = 0,
          byte
        do {
          byte = file[offset++]
          delta = 128 * delta + (byte & 127)
        } while (byte & 128)
        tick += delta
        if (file[offset] === 255) {
          assert.deepEqual([...file.slice(offset)], [255, 47, 0])
          break
        }
        actual.push([tick, ...file.slice(offset, offset + 3)])
        offset += 3
      }
      assert.equal(tick, length * 120)
      assert.deepEqual(actual, expected)
    }
})

test('sixteen bars of Millrace become the notes of another track and stay when the source changes', () => {
  const s = new StepSequence()
  s.clock(120, 24)
  s.setGenerator(1, { active: 'millrace', patches: { millrace: { ...millrace, role: 1, density: 0 } } })
  s.setStep(4, 1, { bar: 16, shift: 15, velocity: 96 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  s.setNotes(2, s.written(2))
  // Millrace plays the same bar sixteen times here, so it is written once.
  assert.equal(s.routing(2).take.length, 24)
  const keys = channel => s.messages().filter(e => e.bytes[0] === 143 + channel).map(e => e.bytes[1])
  const original = keys(1)
  assert.ok(original.length > 0)
  assert.deepEqual(keys(2), original)
  s.setGenerator(1, { active: null, patches: {} })
  s.setStep(1, 1, { note: 73, velocity: 82 })
  assert.deepEqual(keys(2), original)
  s.setNotes(2, undefined)
  assert.deepEqual(keys(2), Array(16).fill(73))
})

function useGenerator(s, track, id, patch) {
  s.setGenerator(track, { active: id, patches: { [id]: { ...generatorDefaults(generators[id]), ...patch } } })
}

test('Track keys use held notes through a bar line. Rotor and zero duration preserve one gate', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  s.setStep(1, 16, { velocity: 100, note: 36, bar: 2 })
  s.setNotePattern(1, 1, { durationMs: 500 })
  assert.equal(s.bars, 2)
  useGenerator(s, 1, 'spinrack', { stepSource: 1 })
  const line = () => s.score(1).notes.map(n => [n.at, n.length, n.note])
  assert.deepEqual(line(), [[15, 4, 36]])
  useGenerator(s, 1, 'notemotel', { stepSource: 1, duration0: 0, pitch0: 0, mute0: 0, transpose: 0 })
  assert.deepEqual(line(), [[15, 4, 36]])
  useGenerator(s, 1, 'ebb', { stepSource: 1 })
  const notes = line()
  assert.ok(notes.some(([at]) => at >= 16))
  assert.ok(notes.every(([at, gate, note]) => at >= 15 && at + gate <= 19 && note === 36))
})

test('Spin Rack rotates the piano roll and MIDI From, with layer, transpose and velocity applied once', () => {
  const s = new StepSequence()
  const notes = [1, 3].map(at => ({ at, length: 4, note: 36, velocity: 80 }))
  s.setNotes(1, { length: 16, notes })
  s.setTrack(1, { transpose: 2, velocityScale: 75 })
  const line = channel => s.score(channel).notes.map(n => [n.at, n.length, n.note, n.velocity])
  useGenerator(s, 1, 'spinrack', { stepSource: 0 })
  assert.deepEqual(line(1), [[1, 4, 38, 60], [3, 4, 38, 60]])
  useGenerator(s, 1, 'spinrack', { stepSource: 1 })
  assert.deepEqual(line(1), [[1, 4, 38, 60], [3, 4, 50, 60]])
  s.setGenerator(1, { ...s.generator(1), layer: true })
  assert.equal(s.tap(1, 'pre').length, 4)
  s.setNotes(2, { length: 16, notes })
  s.setRouting(3, { feed: { source: 2, stage: 'pre' } })
  useGenerator(s, 3, 'spinrack', { stepSource: 1 })
  assert.deepEqual(line(3), [[1, 4, 36, 80], [3, 4, 48, 80]])
  assert.deepEqual(line(2), [[1, 4, 36, 80], [3, 4, 36, 80]])
  useGenerator(s, 3, 'ebb', { stepSource: 1 })
  assert.ok(line(3).length)
  assert.ok(line(3).every(([at, gate, note]) => at >= 1 && at + gate <= 7 && note === 36))
  s.setNotes(2, { length: 16, notes: [] })
  assert.deepEqual(line(3), [])
})

test('Pitch Pool releases each hold independently, never storing a pad in a patch', () => {
  const s = new StepSequence()
  useGenerator(s, 1, 'pitchpool', { hush: 1 })
  const dry = s.score(1).notes
  assert.ok(dry.length)
  const saved = s.generator(1)
  assert.equal(saved.patches.pitchpool.hush, 0)
  for (const key of generators.pitchpool.holds) {
    const release = s.holdGenerator(1, 'pitchpool', { [key]: 1 })
    assert.equal(s.generator(1, true).patches.pitchpool[key], 1)
    assert.deepEqual(s.generator(1), saved)
    if (key === 'hush') assert.deepEqual(s.score(1).notes, [])
    release()
    assert.deepEqual(s.score(1).notes, dry)
  }
  const first = s.holdGenerator(1, 'pitchpool', { hush: 1 })
  const second = s.holdGenerator(1, 'pitchpool', { hush: 1 })
  first()
  first()
  assert.deepEqual(s.score(1).notes, [])
  s.setGenerator(1, { active: null, patches: {} })
  s.setGenerator(1, saved)
  assert.deepEqual(s.score(1).notes, dry)
  const held = s.holdGenerator(1, 'pitchpool', { hush: 1 })
  second()
  assert.deepEqual(s.score(1).notes, [])
  held()
  assert.deepEqual(s.score(1).notes, dry)
})

test('Foam-O-Vision wheel mode bends a single attack and centers after the release', () => {
  const s = new StepSequence()
  const patch = { Abend: 100, Adepth: 2, Aup: 100, Bmute: 1, Cmute: 1, Dmute: 1 }
  useGenerator(s, 1, 'foamreader', patch)
  const stepped = s.score(1).notes
  assert.equal(s.messages().some(m => m.bytes[0] === 224), false)
  useGenerator(s, 1, 'foamreader', { ...patch, bendMode: 1 })
  const bent = s.score(1).notes
  assert.ok(bent.length && bent.length < stepped.length)
  for (const note of bent) {
    assert.equal(note.curves.bend[0], 2)
    assert.equal(note.curves.bend.at(-1), 0)
  }
  const wheel = s.messages().filter(m => m.bytes[0] === 224)
  assert.ok(wheel.length > bent.length)
  assert.deepEqual(wheel.at(-1).bytes, [224, 0, 64])
})

test('An odd PX metre plays the last Jungle Gym page before returning to the first', () => {
  const s = new StepSequence()
  const patch = generatorDefaults(generators.junglegym)
  for (const key of Object.keys(patch)) if (key.startsWith('hit')) patch[key] = -1
  patch.hit0_63 = 104
  useGenerator(s, 1, 'junglegym', patch)
  for (const length of [5, 7, 9, 11, 18, 21]) {
    s.clock(120, length)
    assert.ok(s.bars <= 16 && s.bars * length >= 64)
    assert.deepEqual(s.score(1).notes.map(h => [h.at, h.velocity]), [[63, 104]])
  }
  s.clock(120, 7)
  s.setStep(2, 1, { velocity: 90, bar: 3 })
  assert.equal(s.bars, 12)
  assert.deepEqual(s.score(1).notes.map(h => h.at), [63])
})

test('Track keys keep chords held into an exported bar from PX, the roll or MIDI From', () => {
  for (const src of ['px', 'roll', 'feed']) for (const id of ['ebb', 'acidrain']) {
    const s = new StepSequence()
    s.clock(120, 16)
    const chord = [48, 52, 55]
    if (src === 'px') {
      for (const [i, note] of chord.entries()) s.setStep(1, i + 1, { note, velocity: 100, gate: 100, time: 28, bar: 2 })
    } else {
      s.setNotes(src === 'feed' ? 2 : 1, {
        length: 32, notes: chord.map(note => ({ at: 0, length: 30, note, velocity: 100 })),
      })
      if (src === 'feed') s.setRouting(1, { feed: { source: 2, stage: 'pre' } })
    }
    useGenerator(s, 1, id, { stepSource: 1 })
    const phrase = offset => s.score(1).notes.filter(h => h.at >= offset)
      .map(h => [+(h.at - offset).toFixed(6), +h.length.toFixed(6), h.note, h.velocity])
    const expected = phrase(16)
    assert.ok(expected.length)
    s.loopBars(2, 2)
    assert.deepEqual(phrase(0), expected, src + ' ' + id)
  }
})

test('Legato chord changes never make an extra downbeat from adjacent key edges', () => {
  const chords = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
  for (const id of ['ebb', 'acidrain', 'hexaflow', 'mistcell', 'patchcreek']) {
    const reference = []
    for (const tempo of [120, 61, 122, 175]) {
      const s = new StepSequence()
      s.clock(tempo, 16)
      s.setNotes(1, { length: 16, notes: chords.flatMap((c, i) =>
        c.map(note => ({ at: i * 4, length: 4, note, velocity: 100 }))) })
      useGenerator(s, 1, id, { stepSource: 1 })
      const notes = s.tap(1, 'channel')
      assert.ok(notes.every(n => n.end - n.start > 1e-6), id + ' at ' + tempo)
      if (tempo === 120) reference.push(...notes.map(n => n.note))
      else assert.deepEqual(notes.map(n => n.note), reference, id + ' at ' + tempo)
    }
  }
})

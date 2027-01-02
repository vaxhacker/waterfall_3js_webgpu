import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { ownElements } from './midi/shared-process.mjs'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { addDevice } from '@waterfallmusic/sdk/track-devices'
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { MusicDocuments } from '@waterfallmusic/sdk/documents'
      export { MusicTransport } from '@waterfallmusic/sdk/transport'
      export { listeners } from '@waterfallmusic/sdk/midi-routing'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
      export { createRack } from '@waterfallmusic/sdk/constellation/host'
      export { startRack, readScore } from '@waterfallmusic/sdk/constellation/scheduler'
      export { cellKey, emptyCell, packCell } from '@waterfallmusic/sdk/constellation/slatequarry'
      export { createTrailGlass, strikeKey } from '@waterfallmusic/sdk/constellation/trailglass'
      export { latestAttack } from '@waterfallmusic/sdk/constellation/bank'
      export { LoopClock } from '@waterfallmusic/sdk/loop-clock'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  footer: { js: '//# sourceURL=music-scheduler.js' },
})
const {
  MusicProject, MusicDocuments, MusicTransport, listeners, addDevice,
  generators, generatorDefaults, devices, fresh, createRack, startRack, readScore, latestAttack, createTrailGlass, strikeKey, cellKey, emptyCell, packCell, LoopClock,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

// Keep the real project, PX clock, wire, graph and rack host. Observe the
// final calls into a processor without requiring a browser or sound card.
function fixture(t, real = '') {
  const song = new MusicProject()
  t.after(() => song.close())
  const notes = [], pulses = [], pans = [], taps = [], closed = []
  const param = () => ({
    value: 1, events: [], ramps: [],
    exponentialRampToValueAtTime() {},
    setValueCurveAtTime() {},
    linearRampToValueAtTime(value, at) { this.ramps.push([at, value]) },
    setTargetAtTime(value) { this.value = value },
    setValueAtTime(value, at) { this.events.push([at, value]) },
    cancelScheduledValues(at) { this.events = this.events.filter(([time]) => time < at) },
  })
  const nodes = [], players = []
  const node = () => {
    const n = {
      get context() { return ctx },
      gain: param(), links: new Set(),
      connect(to) { this.links.add(to); return to },
      disconnect(to) {
        if (to) assert.ok(this.links.delete(to), 'only disconnect owned edges')
        else this.links.clear()
      },
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    currentTime: 0,
    createGain: node,
    createDelay: () => Object.assign(node(), { delayTime: param() }),
    createAnalyser: () => Object.assign(node(), { getFloatTimeDomainData() {} }),
    sampleRate: 48000,
    createWaveShaper: node,
    createBiquadFilter: () => Object.assign(node(), { Q: param(), frequency: param() }),
    createBuffer(channels, length, sampleRate = 48000) {
      const samples = Array.from({ length: channels }, () => new Float32Array(length))
      return {
        numberOfChannels: channels, length, sampleRate, duration: length / sampleRate,
        getChannelData: side => samples[side],
      }
    },
    createBufferSource() {
      const player = Object.assign(new EventTarget(), node(), {
        playbackRate: param(),
        start(time) { this.time = time },
        stop(when) {
          this.ends = when ?? ctx.currentTime
          if (when > ctx.currentTime) return
          this.stopped = ctx.currentTime
          if (!this.attack) return
          this.attack[this.time < ctx.currentTime - 1e-9 ? 'cut' : 'recalled'] = ctx.currentTime
        },
      })
      players.push(player)
      return player
    },
    createStereoPanner() {
      const pan = param()
      pans.push(pan)
      return Object.assign(node(), { pan })
    },
  }
  const strips = {}
  const mix = {
    input(bus) { strips[bus] ??= node(); return strips[bus] },
    tap(bus, stage) {
      const reader = { node: node(), bus, stage, closed: false, close() { this.closed = true } }
      taps.push(reader)
      return reader
    },
  }
  // Names the rack that is being driven, when a test compares two.
  // With `recalls`, the instruments can take back a queued note.
  const deck = { name: '', recalls: false }
  const sends = bus => nodes.filter(n => n.links.has(strips[bus]))
  for (const id of ['trailglass', 'stackshack', 'opalfall']) {
    if (id === real) continue
    t.mock.method(devices[id], 'create', (context, output) => {
      const own = []
      return {
        ...(id === 'opalfall' && { input: node() }),
        ...(id !== 'opalfall' && deck.recalls && {
          recall(now) {
            for (const { attack } of own) if (attack.time >= now - 1e-9) attack.recalled ??= now
          },
        }),
        update() {},
        trigger(patch, frame, note, velocity, duration) {
          devices[id].prepare?.(ctx, patch, frame, note)
          const attack = { ...frame, id, note, velocity, duration, transpose: patch.transpose, start: patch.start0, deck: deck.name }
          const source = context.createBufferSource()
          source.connect(output)
          source.attack = attack
          source.start(frame.time)
          own.push(source)
          notes.push(attack)
        },
        pulse(_patch, frame) { pulses.push({ ...frame, id }) },
        // Closing a voice takes back what it had queued and cuts what it was playing.
        close() {
          closed.push(id)
          for (const source of own) if (source.attack.recalled === undefined) source.stop()
        },
      }
    })
  }
  const play = (start, origin, stop, opening = false) => {
    const stages = Object.values(song.inserts.order).flat().map(spec => spec.create(node()))
    for (const stage of stages) stage.update(true)
    const rack = startRack(song, mix, ctx, start, origin, stop, stop, undefined, undefined, undefined, opening)
    const stopRack = rack.close
    rack.close = () => {
      for (const stage of stages.splice(0)) stage.close()
      stopRack()
    }
    t.after(() => rack.close())
    return Object.assign(rack, {
      at(now) { ctx.currentTime = now; rack.pump(now) },
    })
  }
  const heard = () => notes.filter(n => n.recalled === undefined)
  return { song, s: song.sequence, play, sends, strips, pans, taps, closed, pulses, notes, heard, mix, ctx, deck, players, node }
}
const slot = (id, extra = {}) => ({ ...fresh(id), on: true, ...extra })
const near = (n, target) => assert.ok(Math.abs(n - target) < 1e-8, n + ' differs from ' + target)

// Follow the processor's output through its private gain and pan to the actual strip.
function signal(fixture, node) {
  let level = 1, pan = 0
  while (node) {
    const bus = Object.keys(fixture.strips).find(key => fixture.strips[key] === node)
    if (bus) return { bus, level, pan }
    if (node.gain) level *= node.gain.value
    if (node.pan) pan = node.pan.value
    assert.ok(node.links.size <= 1, 'one audio destination per instrument')
    node = [...node.links][0]
  }
}

function observe(t, fixture, id, trigger = () => assert.fail(id + ' received MIDI')) {
  const calls = [], units = []
  t.mock.method(devices[id], 'create', (_, output) => {
    const unit = {
      output,
      ...(devices[id].capture && { input: fixture.node() }),
      update(patch) { this.patch = patch },
      pulse(patch, frame) { calls.push({ ...frame, patch }) },
      trigger,
      close() { this.closed = true },
    }
    units.push(unit)
    return unit
  })
  return { calls, units, path: () => signal(fixture, units.at(-1).output) }
}

function place(song, id, track) {
  if (!song.tracks.midi.includes(track)) song.sequence.setStep(track, 24, { velocity: 0 })
  addDevice(song, track, 'constellation:' + id)
}

test('every autonomous instrument follows its owner without hearing or consuming any notes', t => {
  const f = fixture(t)
  const { song, s, play, sends, heard } = f
  const instruments = Object.keys(devices).filter(id => devices[id].kind === 'instrument' && !devices[id].midi)
  const parts = instruments.map(id => observe(t, f, id))
  const rack = Object.fromEntries(instruments.map(id => [id, slot(id, { level: 80 })]))
  s.clock(120, 16)
  s.setRouting(4, { to: 6 })
  s.setChannel(4, { volume: 64, expression: 32, pan: 0 })
  s.setStep(4, 1, { note: 67, velocity: 100 })
  song.routeAudio(4, 'Bells')
  song.setConstellation(rack)
  for (const id of instruments) place(song, id, 4)
  assert.deepEqual(s.tap(6, 'channel').map(n => n.note), [67])
  assert.deepEqual(listeners(song, 4), [])
  const running = play(.055, .055, 1)
  assert.equal(parts.length, 12)
  assert.equal(sends('Synth').length, 0)
  assert.equal(sends('Bells').length, 1)
  for (const part of parts) {
    const { bus, pan, level } = part.path()
    assert.equal(bus, 'Bells')
    assert.equal(pan, -1)
    near(level, .8 * 64 * 32 / 127 ** 2)
  }
  s.setChannel(4, { mute: true })
  running.at(.12)
  for (const part of parts) near(part.path().level, 0)
  s.setChannel(4, { mute: false })
  s.setChannel(8, { solo: true })
  running.at(.25)
  for (const part of parts) near(part.path().level, 0)
  s.setChannel(8, { solo: false })
  s.hold(['volume', 'expression', 'pan'].map(field => ({ channel: 4, field, value: 127 })))
  song.routeAudio(4, 'Drone')
  running.at(.38)
  for (const part of parts) {
    assert.equal(part.units.length, 1, 'the clock and continuous processor are retained')
    assert.deepEqual(part.path(), { bus: 'Drone', level: .8, pan: 1 })
    assert.deepEqual(part.calls.map(c => c.step), [0, 1, 2, 3])
  }
  song.routeAudio(4, 'off')
  running.at(.4)
  assert.equal(sends('Drone').length, 0)
  song.routeAudio(4, 'Bells')
  song.setConstellation({ ...rack, trailglass: slot('trailglass', { channel: 4 }) })
  s.setStep(4, 5, { note: 72, velocity: 91 })
  running.at(.5)
  assert.equal(sends('Bells').length, 1)
  assert.deepEqual(heard().map(n => [n.note, n.velocity]), [[72, 91]])
  assert.ok(parts.every(part => part.calls.at(-1).step === 4))
})

test('steady rack pulses leave the existing output gain ramp alone', t => {
  const f = fixture(t)
  const part = observe(t, f, 'foreverfalls')
  const set = level => f.song.setConstellation({ foreverfalls: slot('foreverfalls', { level }) })
  set(55)
  const running = f.play(.055, .055, 4)
  running.at(.08)
  const [output] = part.units[0].output.links
  const target = t.mock.method(output.gain, 'setTargetAtTime')
  for (let i = 1; i <= 64; i++) running.at(.08 + i * .016)
  assert.equal(target.mock.callCount(), 0)
  set(23)
  running.at(1.2)
  // AudioParam.value is still moving toward the requested target.
  output.gain.value = .4
  running.at(1.216)
  set(55)
  running.at(1.24)
  assert.deepEqual(target.mock.calls.map(c => c.arguments), [[.23, 1.2, .012], [.55, 1.24, .012]])
  f.song.setConstellation({})
  running.at(1.3)
  assert.equal(target.mock.calls.at(-1).arguments[0], 0, 'retiring a voice still fades its output')
})

test('a MIDI receiver and an autonomous layer share mute and apply the fader only once', t => {
  const f = fixture(t)
  const { song, s, play, players } = f
  const part = observe(t, f, 'foreverfalls')
  s.setChannel(4, { volume: 32, expression: 64, pan: 127 })
  s.setStep(4, 1, { note: 64, velocity: 127 })
  song.routeAudio(4, 'Bells')
  song.setConstellation({
    trailglass: slot('trailglass', { channel: 4 }),
    foreverfalls: slot('foreverfalls'),
  })
  place(song, 'foreverfalls', 4)
  const running = play(.055, .055, 1)
  const [source] = players
  assert.equal(source.attack.velocity, Math.round(32 * 64 / 127))
  assert.deepEqual(signal(f, source), { bus: 'Bells', level: .55, pan: 1 })
  near(part.path().level, .55 * 32 * 64 / 127 ** 2)
  s.setChannel(4, { mute: true })
  running.at(.1)
  near(part.path().level, 0)
  near(signal(f, source)?.level ?? 0, 0)
})

test('a placed instrument keeps its patch when moved and restored', t => {
  const f = fixture(t)
  const { song, s, play } = f
  const part = observe(t, f, 'foreverfalls')
  const transport = new MusicTransport(song)
  t.after(() => transport.close())
  const docs = new MusicDocuments(song, transport)
  s.setChannel(2, { mute: true, volume: 0, pan: 0 })
  song.routeAudio(2, 'Drone')
  song.setConstellation({ foreverfalls: slot('foreverfalls') })
  song.routeAudio(4, 'Synth')
  s.setChannel(4, { volume: 127 })
  place(song, 'foreverfalls', 4)
  const before = docs.save()
  const running = play(.055, .055, 1)
  assert.deepEqual(part.path(), { bus: 'Synth', level: .55, pan: 0 })
  place(song, 'foreverfalls', 2)
  running.at(.1)
  near(part.path().level, 0)
  const placed = docs.save()
  docs.load(before)
  assert.equal(docs.save(), before)
  running.at(.15)
  assert.deepEqual(part.path(), { bus: 'Synth', level: .55, pan: 0 })
  assert.equal(part.units.length, 1)
  docs.load(placed)
  assert.equal(docs.save(), placed)
  docs.revert()
  assert.equal(docs.save(), before)
})

test('an instrument that also modulates reaches a device on another track, with or without a track of its own', t => {
  const f = fixture(t)
  const { song, s, play, heard } = f
  observe(t, f, 'slatequarry')
  t.mock.method(devices.slatequarry, 'modulate', () => 0)
  const hybrid = slot('slatequarry', { level: 100 })
  hybrid.destinations[0] = 'trailglass/transpose'
  const trailglass = slot('trailglass', { channel: 3 })
  s.clock(120, 16)
  s.setStep(3, 1, { note: 60, velocity: 100 })
  s.setStep(3, 2, { note: 64, velocity: 100 })
  song.setConstellation({ trailglass, slatequarry: hybrid })
  place(song, 'slatequarry', 4)
  const running = play(.055, .055, 1)
  running.at(.12)
  const { min } = devices.trailglass.dials.find(d => d.key === 'transpose')
  assert.deepEqual(heard().map(n => n.transpose), [min, min])
  place(song, 'slatequarry', 2)
  running.at(.14)
  assert.deepEqual(heard().map(n => n.transpose), [min, min])
})

test('only changing the sensing input resamples an already queued attack', t => {
  const { song, s, ctx, node, play, heard, notes } = fixture(t)
  let sample = 0
  ctx.createAnalyser = () => Object.assign(node(), {
    getFloatTimeDomainData(data) { data.fill(sample) },
  })
  t.mock.method(devices.headwater, 'modulate', (_p, _tick, _i, window) => window?.[0])
  const source = slot('headwater', { source: 'Bells', level: 100 })
  source.destinations[0] = 'trailglass/transpose'
  const trailglass = slot('trailglass', { channel: 3 })
  const { min, max } = devices.trailglass.dials.find(d => d.key === 'transpose')
  s.clock(120, 16)
  s.setStep(3, 2, { note: 60, velocity: 100 })
  song.setConstellation({ trailglass, headwater: source })
  place(song, 'headwater', 6)
  const running = play(.055, .055, 1)
  running.at(.12)
  assert.deepEqual(heard().map(n => n.transpose), [min])
  sample = 1
  place(song, 'headwater', 4)
  running.at(.14)
  assert.equal(notes.length, 1)
  assert.deepEqual(heard().map(n => n.transpose), [min])
  song.setConstellation({ trailglass, headwater: { ...source, source: 'Drone' } })
  running.at(.15)
  assert.deepEqual(heard().map(n => n.transpose), [max])
})

test('a modulator owner leaves targets, hybrids, MIDI triggers and sensing taps independent', t => {
  const f = fixture(t)
  const { song, s, play, notes, taps } = f
  const target = observe(t, f, 'foreverfalls')
  const quarry = observe(t, f, 'slatequarry')
  observe(t, f, 'facets')
  s.setChannel(16, { mute: true, volume: 0 })
  s.setStep(2, 1, { note: 57, velocity: 100 })
  s.setStep(3, 1, { note: 67, velocity: 100 })
  const writer = (id, destination, extra) => {
    const part = slot(id, { level: 100, ...extra })
    part.destinations[0] = destination
    return part
  }
  const cascade8 = writer('cascade8', 'trailglass/transpose', { channel: 2 })
  cascade8.patch.noteSource = 1
  const calls = []
  for (const id of ['headwater', 'slatequarry', 'facets', 'cascade8'])
    t.mock.method(devices[id], 'modulate', (_, tick, _index, samples, _target, attack) => {
      calls.push({ id, tick, samples, attack })
      return 0
    })
  const rack = {
    foreverfalls: slot('foreverfalls'),
    trailglass: slot('trailglass', { channel: 3 }),
    headwater: writer('headwater', 'foreverfalls/rate', { source: 'Bells' }),
    slatequarry: writer('slatequarry', 'foreverfalls/gain'),
    facets: writer('facets', 'foreverfalls/pitch', { channel: 7 }),
    cascade8,
  }
  song.setConstellation(rack)
  place(song, 'foreverfalls', 4)
  place(song, 'slatequarry', 6)
  place(song, 'headwater', 16)
  const running = play(.055, .055, 1)
  assert.equal(taps.length, 1)
  assert.equal(taps[0].bus, 'Bells')
  assert.equal(taps[0].node.links.size, 1)
  for (const key of ['rate', 'gain', 'pitch'])
    assert.equal(target.calls[0].patch[key], devices.foreverfalls.dials.find(d => d.key === key).min)
  assert.equal(notes[0].transpose, devices.trailglass.dials.find(d => d.key === 'transpose').min)
  assert.ok(calls.filter(c => c.id === 'cascade8').every(c => c.attack.note === 57))
  assert.ok(calls.filter(c => c.id === 'headwater').every(c => c.samples.length === 2048))
  assert.equal(quarry.units.length, 1)
  place(song, 'headwater', 8)
  running.at(.12)
  assert.equal(taps.length, 1)
  assert.equal(taps[0].node.links.size, 1)
  song.setConstellation({ ...rack, headwater: { ...rack.headwater, on: false } })
  running.at(.25)
  assert.equal(target.calls.at(-1).patch.rate, rack.foreverfalls.patch.rate)
  assert.ok(taps[0].closed)
})

for (const id of ['glaciermill', 'sluicebox', 'looptavern']) {
  test(`${id} checks its actual track output for dry, monitored and parallel feedback`, t => {
    const f = fixture(t)
    const { song, play, taps, closed } = f
    const part = observe(t, f, id)
    // The mill plays the notes of its track, so its slot names the channel.
    const capture = slot(id, devices[id].midi ? { channel: 2 } : {})
    capture.patch[id === 'looptavern' ? 'feed' : 'take'] = 1
    assert.ok(devices[id].capture(capture.patch))
    song.routeAudio(2, 'Falls')
    song.setConstellation({ [id]: capture })
    if (!capture.channel) place(song, id, 2)
    const rack = play(.055, .055, 1)
    assert.equal(taps.length, 0)
    assert.equal(part.units.length, 0)
    song.routeAudio(2, 'Bells')
    song.routeStrip('Synth', 'Falls')
    rack.at(.06)
    assert.equal(part.path().bus, 'Bells')
    assert.equal(taps[0].bus, 'Falls')
    song.routeStrip('Bells', 'Falls')
    rack.at(.08)
    // Its input is gone at once. The output fades for 16 ms.
    assert.ok(taps[0].closed)
    assert.ok(!part.units[0].closed)
    rack.at(.097)
    assert.ok(part.units[0].closed)
    song.routeStrip('Bells', 'main')
    song.listenTo('Falls', 'Bells', 'post')
    rack.at(.1)
    assert.equal(taps.length, 1)
    song.listenTo('Falls')
    song.setConstellation({ [id]: capture, opalfall: slot('opalfall', { strip: 'Bells' }) })
    rack.at(.12)
    assert.equal(part.path().bus, 'Bells')
    assert.equal(taps.filter(t => t.bus === 'Bells').length, 0)
    assert.equal(taps.at(-1).bus, 'Falls')
    assert.deepEqual(closed, [])
  })
}

test('rack follows heard post-FX notes across a swung odd PX bar and soloed send', t => {
  const { song, s, play, sends, notes, pulses, pans } = fixture(t)
  song.tune({ audioSwing: 35, audioMood: 0 })
  song.receiver.tuneA(432)
  s.clock(120, 3)
  s.setStep(1, 2, { note: 60, velocity: 100, bar: 2, shift: 1, delayMs: 13 })
  s.setStep(4, 1, { note: 35, velocity: 110 })
  s.setRouting(1, { to: 4 })
  s.editChain(4, { add: 'pitch' })
  s.editChain(4, { set: { semitones: 7 } })
  s.setChannel(1, { solo: true })
  s.setChannel(4, { pan: 0, volume: 127, expression: 64 })
  song.routeAudio(4, 'Bells')
  song.setConstellation({ trailglass: slot('trailglass', { channel: 4 }) })
  const wire = s.messages().filter(e => e.bytes[0] === 0x93)
  assert.deepEqual(wire.map(e => e.bytes[1]), [67])
  const rack = play(.055, .055, .805)
  for (let i = 0; i < 35; i++) rack.at(i * 1024 / 48000)
  assert.equal(notes.length, 1)
  assert.equal(notes[0].note, 67)
  assert.equal(notes[0].velocity, 50)
  near(notes[0].time, .055 + wire[0].seconds)
  near(notes[0].root, song.settings.audioRoot * 432 / 440)
  assert.equal(pans[0].value, -1)
  assert.equal(pulses.length, 0, 'no private pattern on a MIDI receiver')
  assert.equal(sends('Bells').length, 1)
  song.routeAudio(4, 'off')
  rack.at(.76)
  assert.equal(sends('Bells').length, 0)
  s.setChannel(4, { mute: true })
  rack.at(.78)
  assert.equal(notes.length, 1)
})

test('rack plays delayed attacks only on their first audible lap, clips a short final lap', t => {
  const { song, s, play, notes, closed } = fixture(t)
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  s.clock(120, 1)
  s.setStep(1, 1, { note: 55, velocity: 100, delayMs: 175 })
  const rack = play(0, 0, .29)
  for (let i = 0; i < 19; i++) rack.at(i * .016)
  assert.equal(notes.length, 1)
  near(notes[0].time, .175)
  rack.at(.29)
  rack.close()
  rack.at(.4)
  assert.deepEqual(closed, ['trailglass'])
})

test('a seek inside a sixteenth plays only the remaining attacks at the right offset', t => {
  const { song, s, play, notes } = fixture(t)
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  s.setTrack(2, { channel: 1 })
  s.setStep(1, 1, { note: 72, velocity: 100, delayMs: 84 })
  s.setStep(2, 1, { note: 60, velocity: 100, delayMs: 14 })
  const rack = play(.02, -.04, .08)
  rack.at(.02)
  rack.at(.04)
  assert.deepEqual(notes.map(n => n.note), [72])
  near(notes[0].time, .044)
})

test('a strip processor hears swung pulses with no parallel input or output', t => {
  const { song, play, strips, taps, sends, closed, pulses } = fixture(t)
  song.setConstellation({ trailglass: slot('trailglass'), opalfall: slot('opalfall', { strip: 'Falls' }) })
  const rack = play(.05, .05, 1.25)
  assert.deepEqual(taps, [])
  assert.deepEqual(pulses.map(p => p.id).sort(), ['opalfall', 'trailglass'])
  rack.muteAt(.5)
  assert.equal(sends('Synth').length, 1)
  assert.deepEqual(sends('Synth')[0].gain.events, [[0, 0], [.05, 1], [.5, 0]])
  assert.deepEqual(strips.Synth.gain.events, [])
  rack.muteAt()
  assert.deepEqual(sends('Synth')[0].gain.events.at(-1), [1.25, 0])
  song.routeStrip('Grains', 'Falls')
  rack.at(.06)
  assert.deepEqual(closed, [])
  assert.equal(sends('Grains').length, 0)
  rack.close()
  assert.deepEqual(closed.sort(), ['opalfall', 'trailglass'])
})

test('a copy of a strip effect hears the pulses of the song without the first one', t => {
  for (const [id, strip] of [['spillway', 'Drums'], ['sluice', 'TapeA'], ['chophouse', 'Master']])
    for (const offline of [false, true]) for (const first of ['on', 'off', 'gone']) {
      const text = [id, strip, offline ? 'export' : 'Play', 'first one ' + first].join(', ')
      const { song, s, play, ctx, node } = fixture(t)
      if (offline) ctx.startRendering = () => {}
      s.clock(120, 16)
      if (first !== 'gone') song.setConstellation({ [id]: slot(id, { strip, index: 0, on: first === 'on' }) })
      const uid = song.addCopy({ module: id, ...slot(id, { strip, index: 1 }) })
      const units = []
      t.mock.method(devices[id], 'create', () => {
        const heard = []
        units.push(heard)
        return {
          input: node(), update() {}, close() {},
          pulse(patch, { step }) { heard.push({ step, patch }) },
          cancelPulses() {},
        }
      })
      // Steps of 125 ms. They go out up to 80 ms ahead.
      const rack = play(0, 0, Infinity)
      const copy = units.at(-1), steps = heard => heard.map(({ step }) => step)
      rack.at(.1)
      assert.deepEqual(steps(copy), [0, 1], text)
      if (first !== 'gone') assert.deepEqual(steps(units[0]), first === 'on' ? [0, 1] : [], text)
      // An edit reaches the step that is already on its way, as it does on the first one.
      const dial = devices[id].dials.find(d => !d.choices && !d.hidden)
      const value = song.copies[uid].patch[dial.key] === dial.max ? dial.min : dial.max
      song.editCopy(uid, was => ({ ...was, patch: { ...was.patch, [dial.key]: value } }))
      rack.at(.11)
      assert.deepEqual(steps(copy), [0, 1, 1], text)
      assert.equal(copy.at(-1).patch[dial.key], value, text)
      // Switched off and on again while the song plays.
      song.editCopy(uid, was => ({ ...was, on: false }))
      for (const now of [.2, .3, .45]) rack.at(now)
      assert.equal(copy.length, 3, text)
      song.editCopy(uid, was => ({ ...was, on: true }))
      rack.at(.46)
      rack.at(.6)
      // Step 3 sounds already. In the song the mixer hands that one over.
      assert.deepEqual(steps(copy).slice(3).filter(step => step > 3), [4, 5], text)
      rack.close()
      // The next fixture replaces the same devices. Stacked mocks would outlive this test.
      t.mock.restoreAll()
    }
})

test('a queued generator recall reaches a second bar before the full PX cycle wraps', t => {
  const { song, s, play, notes } = fixture(t)
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  s.clock(120, 16)
  s.setStep(2, 1, { velocity: 80, bar: 4, shift: 2 })
  const onedrop = { ...generatorDefaults(generators.onedrop), cue: 2, armed: 15.9, boundary: 16 }
  s.setGenerator(1, { active: 'onedrop', patches: { onedrop } })
  const rack = play(0, 0, 2.1)
  rack.at(1.96)
  rack.at(1.99)
  const attacks = notes.filter(n => n.time === 0 || n.time === 2)
  assert.deepEqual(attacks.map(n => n.note), [50, 47])
  assert.equal(s.generator(1).patches.onedrop.cue, 2, 'the scheduler only reads the preview')
})

test('a soloed send stops at the last instrument and resumes on disconnect', t => {
  const { song, s } = fixture(t)
  s.setStep(3, 1, { note: 63, velocity: 92 })
  s.setStep(4, 1, { note: 49, velocity: 88 })
  s.setRouting(3, { to: 4 })
  s.setRouting(4, { to: 5 })
  s.setChannel(3, { solo: true })
  song.routeAudio(4, 'Drone')
  const heard = n => s.tap(n, 'channel').map(hit => hit.note)
  assert.deepEqual(heard(5), [63])
  let changes = 0
  song.addEventListener('change', () => changes++)
  const trailglass = slot('trailglass', { channel: 4, level: 17 })
  song.setConstellation({ trailglass })
  assert.equal(changes, 1)
  assert.deepEqual(heard(4), [63])
  assert.deepEqual(heard(5), [])
  assert.equal(s.routing(4).to, 5)
  assert.deepEqual(listeners(song, 4), [devices.trailglass.title])
  assert.deepEqual(song.audioInputs().get('Drone'), ['MIDI 04 · ' + devices.trailglass.title])
  song.receive('Wf33', 4)
  song.receiveConstellation('trailglass', 9)
  assert.deepEqual(heard(5), [], 'WF-33 is still attached')
  assert.deepEqual(listeners(song, 4), ['WF-33'])
  assert.deepEqual(listeners(song, 9), [devices.trailglass.title])
  assert.equal(song.constellation.trailglass.level, 17)
  assert.deepEqual(song.constellation.trailglass.patch, trailglass.patch)
  song.receive('Wf33', 0)
  assert.deepEqual(heard(5), [63])
  song.receiveConstellation('trailglass', 0)
  assert.equal(song.constellation.trailglass.on, false)
  assert.deepEqual(song.routedStrips(), [])
  assert.equal(song.audioTo(4), 'Drone')
  assert.equal(s.routing(3).to, 4)
  assert.equal(s.routing(4).to, 5)
})

test('MIDI modulators, internal patterns and returns leave saved MIDI sends connected', t => {
  const { song, s } = fixture(t)
  s.setStep(4, 1, { note: 62, velocity: 91 })
  s.setRouting(4, { to: 5 })
  song.setConstellation({
    cascade8: slot('cascade8', { channel: 4 }),
    trailglass: slot('trailglass', { channel: 0 }),
    opalfall: slot('opalfall'),
    tinharp: slot('tinharp', { on: false, channel: 4 }),
  })
  assert.deepEqual(listeners(song, 4), [])
  assert.deepEqual(s.tap(5, 'channel').map(hit => hit.note), [62])
  assert.deepEqual(song.audioInputs().get('Synth'), [devices.trailglass.title])
  assert.equal(song.audioInputs().get('Grains'), undefined)
  const before = song.constellation
  assert.throws(() => song.receiveConstellation('cascade8', 4), RangeError)
  assert.throws(() => song.receiveConstellation('trailglass', 17), RangeError)
  assert.equal(song.constellation, before)
  assert.throws(() => song.routeTrigger('trailglass', 4), RangeError)
  assert.throws(() => song.routeTrigger('cascade8', 17), RangeError)
  for (const channel of [4, 16, 1, 0]) {
    song.routeTrigger('cascade8', channel)
    const trigger = song.constellation.cascade8
    assert.equal(trigger.channel, channel)
    assert.equal(trigger.on, channel > 0 && before.cascade8.on, 'without a track it rests')
    assert.equal(trigger.patch.noteSource, Number(channel > 0))
    assert.deepEqual(listeners(song, 4), [])
    assert.equal(s.tap(5, 'channel').length, 1)
  }
  for (const { id, title } of song.constellationReceivers()) {
    song.receiveConstellation(id, 4)
    assert.deepEqual(listeners(song, 4), [title])
    assert.equal(s.tap(5, 'channel').length, 0)
    song.receiveConstellation(id, 0)
    assert.equal(s.tap(5, 'channel').length, 1)
  }
})

test('save, load and swap restore both a Constellation listener and its parked MIDI destination', t => {
  const { song, s } = fixture(t)
  const transport = new MusicTransport(song)
  t.after(() => transport.close())
  const docs = new MusicDocuments(song, transport)
  s.setStep(4, 1, { note: 60, velocity: 105 })
  s.setRouting(4, { to: 5 })
  song.routeAudio(4, 'Drone')
  const first = docs.save()
  song.receiveConstellation('trailglass', 4)
  const second = docs.save()
  assert.equal(JSON.parse(second).routing[3].to, 5)
  const check = active => {
    assert.equal(s.routing(4).to, 5)
    assert.equal(s.tap(5, 'channel').length, active ? 0 : 1)
    assert.deepEqual(listeners(song, 4), active ? [devices.trailglass.title] : [])
    assert.deepEqual(song.routedStrips(), active ? ['Drone'] : [])
    assert.equal(song.audioTo(4), 'Drone')
  }
  docs.load(first)
  check(false)
  docs.load(second)
  check(true)
  docs.revert()
  check(false)
  docs.revert()
  check(true)
  song.receiveConstellation('trailglass', 0)
  check(false)
})

/** Run the real transport on a fake clock, one millisecond at a time. */
function live(t) {
  const f = fixture(t)
  const { song, mix, ctx } = f
  const { window } = globalThis
  globalThis.window = globalThis
  t.after(() => { if (window) globalThis.window = window; else delete globalThis.window })
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  song.audio = { ...mix, context: ctx, close() {}, playbackWindow() {}, async resume() {} }
  song.update = () => {}
  const transport = new MusicTransport(song)
  t.after(() => transport.close())
  let ms = 0
  return {
    ...f, transport,
    until(time) {
      for (; ms < time; ms++) {
        ctx.currentTime = (ms + 1) / 1000
        t.mock.timers.tick(1)
      }
    },
    async start() {
      await transport.play()
      assert.equal(transport.playing, true, transport.error)
    },
  }
}
const cuts = notes => notes.filter(n => n.cut !== undefined).map(n => n.note)

test('live edits replace only pending rack attacks, even during a ringing note', async t => {
  for (const edit of ['patch', 'volume', 'layer', 'last millisecond', 'expression hold', 'sweep']) {
    await t.test(edit, async t => {
      const { song, s, heard, notes, until, start } = live(t)
      s.clock(120, 16)
      for (const channel of [1, 2]) {
        s.setStep(channel, 1, { note: 50 + channel, velocity: 100, gate: 100 })
        s.setStep(channel, 2, { note: 60 + channel, velocity: 100 })
      }
      s.setTrack(3, { channel: 1 })
      s.setStep(3, 2, { note: 70, velocity: 100, delayMs: 20 })
      const trailglass = slot('trailglass', { channel: 1 })
      const rack = { trailglass, stackshack: slot('stackshack', { channel: 2 }) }
      if (edit === 'layer') delete rack.stackshack
      song.setConstellation(rack)
      await start()
      until(edit === 'last millisecond' ? 179 : 120)
      assert.deepEqual(notes.filter(n => n.id === 'trailglass').map(n => n.note), [51, 61, 70])
      if (edit === 'volume') s.setChannel(1, { volume: 20 })
      else if (edit === 'expression hold') s.hold([{ channel: 1, field: 'expression', value: 25 }])
      else if (edit === 'sweep') {
        s.setChannel(1, { volume: 0 })
        until(125)
        s.setChannel(1, { volume: 55 })
        until(130)
        s.setChannel(1, { volume: 20 })
      } else if (edit === 'layer') song.setConstellation({ ...rack, stackshack: slot('stackshack', { channel: 1 }) })
      else {
        trailglass.patch.transpose = -12
        song.setConstellation(rack)
      }
      until(280)
      const part = id => heard().filter(n => n.id === id).map(n =>
        [Math.round(n.time * 1000), n.note, n.velocity, n.transpose])
      const transpose = edit === 'patch' || edit === 'last millisecond' ? -12 : 0
      const level = ['volume', 'expression hold', 'sweep'].includes(edit) ? 16 : 79
      assert.deepEqual(part('trailglass'), [[55, 51, 79, 0], [180, 61, level, transpose], [200, 70, level, transpose]])
      const other = edit === 'layer' ? [[180, 61], [200, 70]] : [[55, 52], [180, 62]]
      assert.deepEqual(part('stackshack').map(n => n.slice(0, 2)), other)
      assert.equal(notes.filter(n => n.id === 'stackshack').length, 2)
      assert.deepEqual(cuts(notes), [], 'leave previously struck voices ringing')
    })
  }
})

for (const edit of ['tempo', 'Loop'])
  test('a render that fails at a ' + edit + ' change pauses on the beat that was playing', async t => {
    const { s, transport, start, until } = live(t)
    s.clock(120, 16)
    s.setStep(1, 1, { note: 60, velocity: 100 })
    transport.loop = true
    await start()
    // Two rounds of 2 s and almost half of the third.
    until(5000)
    const beat = () => (transport.position * s.tempo) / 60
    const before = beat()
    assert.ok(Math.abs(before - 1.89) < .05, before + ' beats')
    t.mock.method(transport, 'renderFrom', () => { throw Error('voice render stopped') })
    if (edit === 'tempo') s.clock(125, 16)
    else transport.loop = false
    until(5100)
    assert.equal(transport.playing, false)
    assert.equal(transport.error, 'voice render stopped')
    assert.ok(Math.abs(beat() - before) < .05, beat() + ' is not ' + before)
    assert.ok(Math.abs(transport.stopPoint / 4 - before) < .05, 'Shift+Space starts there too')
  })

test('an insert that loses its processor pauses the song in place and says which one', async t => {
  const { song, s, transport, start, until } = live(t)
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100 })
  await start()
  until(500)
  assert.equal(transport.playing, true)
  const pause = t.mock.method(transport, 'pause')
  song.audio.missing = { device: 'Gate', id: 'Master' }
  until(700)
  assert.equal(pause.mock.callCount(), 1)
  assert.equal(transport.playing, false)
  assert.equal(transport.error, 'Gate is unavailable on Master.')
  assert.ok(Math.abs(transport.position - .45) < .03, transport.position + ' s')
  // The next output has its own processors.
  song.audio.missing = undefined
  await start()
  assert.equal(transport.error, '')
})

test('removing a receiver takes back future attacks and lets its ringing voice finish', async t => {
  const { song, s, start, until, heard, notes, closed, players } = live(t)
  s.setStep(1, 1, { note: 60, velocity: 100 })
  s.setStep(1, 2, { note: 61, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(120)
  assert.equal(players.length, 2)
  song.setConstellation({})
  until(250)
  assert.deepEqual(heard().map(n => n.note), [60])
  assert.deepEqual(cuts(notes), [])
  assert.deepEqual(closed, [])
  players[0].dispatchEvent(new Event('ended'))
  until(270)
  assert.deepEqual(closed, ['trailglass'])
})

test('a ringing receiver never follows a replacement MIDI track with the same number', t => {
  const f = fixture(t)
  const { song, s, play, players } = f
  s.setStep(1, 1, { velocity: 100 })
  song.routeAudio(1, 'Bells')
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  const rack = play(0, 0, 2)
  const path = () => signal(f, players[0])?.bus
  assert.equal(path(), 'Bells')
  rack.at(.1)
  song.removeMidiTrack(1)
  rack.at(.11)
  assert.equal(path(), undefined)
  assert.equal(song.addMidiTrack(), 1)
  song.routeAudio(1, 'Drone')
  rack.at(.12)
  assert.equal(path(), undefined)
})

test('a rack channel volume edit leaves a different channel’s rendered part running', async t => {
  const { song, s, start, until, players } = live(t)
  const rendered = () => players.filter(player => player.buffer)
  song.receive('Wf33', 2)
  song.receiver.render = () => {
    const samples = Float32Array.of(s.channel(2).volume / 127)
    return { numberOfChannels: 2, length: 1, sampleRate: 48000, getChannelData: () => samples }
  }
  s.setStep(1, 2, { note: 64, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(120)
  s.setChannel(1, { volume: 20 })
  until(200)
  assert.equal(rendered().length, 1)
  assert.equal(rendered()[0].stopped, undefined)
  s.setChannel(2, { volume: 50 })
  until(250)
  assert.equal(rendered().length, 2)
  assert.ok(rendered()[0].ends >= .2 && rendered()[0].ends < .25)
})

test('an edit crosses from the old sound of an instrument to the new one', async t => {
  const { song, s, start, until, players } = live(t)
  song.receive('Wf33', 2)
  song.receiver.render = () => {
    const samples = Float32Array.of(s.channel(2).volume / 127)
    return { numberOfChannels: 2, length: 1, sampleRate: 48000, getChannelData: () => samples }
  }
  s.setStep(1, 2, { note: 64, velocity: 100 })
  await start()
  until(120)
  const rendered = () => players.filter(player => player.buffer)
  const gate = player => [...player.links][0].gain
  const [old] = rendered().map(gate)
  s.setChannel(2, { volume: 50 })
  until(250)
  const [before, after] = rendered()
  const at = after.time
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b)
  // Cut at one sample, two waveforms make a click.
  assert.equal(old.ramps.length, 1)
  const [[silent, none]] = old.ramps
  assert.equal(none, 0)
  near(silent, at + .006)
  near(before.ends, silent)
  assert.deepEqual(gate(after).events, [[at, 0]])
  const [[open, full]] = gate(after).ramps
  assert.equal(full, 1)
  near(open, silent)
})

test('Note Water Motel Mini keeps its sounding buffer when an edit replaces the next two strikes', t => {
  const { song, s, players, play } = fixture(t)
  const keys = slot('notemotelbox', { channel: 1 })
  song.setConstellation({ notemotelbox: keys })
  s.setStep(1, 1, { note: 60, velocity: 100 })
  s.setStep(1, 2, { note: 61, velocity: 100 })
  s.setTrack(2, { channel: 1 })
  s.setStep(2, 2, { note: 61, velocity: 100 })
  const rack = play(.055, .055, 1)
  rack.at(.12)
  assert.equal(players.length, 3)
  keys.patch.transpose = -12
  song.setConstellation({ notemotelbox: keys })
  rack.pump(.12, true)
  rack.pump(.12, true)
  assert.deepEqual(players.map(p => p.stopped), [undefined, .12, .12, undefined, undefined])
  assert.deepEqual(players.filter(p => !p.stopped).map(p => p.time), [.055, .18, .18])
  near(players[3].playbackRate.value, players[1].playbackRate.value / 2)
})

test('a render that ends inside a step keeps the notes its modulators follow', t => {
  const { song, s, play, node, ctx } = fixture(t)
  // Offline effects take their first patch from the scheduler, without live monitoring.
  ctx.startRendering = () => {}
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100 })
  const drives = []
  t.mock.method(devices.bentreed, 'create', () => ({
    input: node(),
    update({ drive }) { drives.push(drive) },
    pulse() {},
    close() {},
  }))
  const modulator = slot('cascade8', { channel: 1, destinations: ['bentreed/drive', '', '', ''] })
  modulator.patch.noteSource = 1
  const reed = slot('bentreed', { strip: 'Drums' })
  song.setConstellation({ cascade8: modulator, bentreed: reed })
  // The end cuts the seventh sixteenth in half. The first note in there still
  // counts, or the drive would fall back to its dial for one block of the export.
  const rack = play(0, 0, .8125)
  for (let now = 1024 / 48000; now < .8125; now += 1024 / 48000) rack.at(now)
  assert.ok(drives.length > 30)
  assert.ok(drives.every(drive => drive !== reed.patch.drive), drives.join(' '))
})

test('bypassing Note Water Motel Mini keeps the first strike and cancels the next one', t => {
  const { song, s, play, players } = fixture(t)
  s.clock(240, 16)
  const keys = slot('notemotelbox')
  Object.assign(keys.patch, { division: 0, mute0: 0, mute1: 0, duration0: 2 })
  song.setConstellation({ notemotelbox: keys })
  const running = play(0, 0, 1)
  const first = players.filter(p => p.time < .125).sort((a, b) => a.time - b.time)
  const [held, next] = first
  near(held.time, 0)
  near(next.time, .0625)
  const release = held.ends
  assert.ok(release > .02)
  running.at(.01)
  song.setConstellation({ notemotelbox: { ...keys, on: false } })
  running.at(.02)
  assert.equal(held.stopped, undefined)
  assert.equal(held.ends, release)
  for (const hit of first.slice(1)) assert.equal(hit.stopped, .02, 'strike at ' + hit.time)
})

test('a queued pitch edit does not cut the preceding pulse', async t => {
  const { song, s, players, start, until } = live(t)
  s.clock(120, 16)
  const keys = slot('notemotelbox')
  Object.assign(keys.patch, { division: 0, mute0: 0, mute1: 0, duration0: 2 })
  song.setConstellation({ notemotelbox: keys })
  await start()
  until(120)
  const early = players.filter(p => p.time < .12)
  const queued = players.filter(p => p.time >= .12)
  assert.ok(early.length && queued.length)
  keys.patch.transpose = 12
  song.setConstellation({ notemotelbox: keys })
  until(220)
  assert.ok(early.every(p => p.stopped === undefined))
  assert.ok(queued.every(p => p.stopped === .12))
})

test('a fader only decodes the changed rack channel and a score edit retires the rows', async t => {
  const { song, s, until, start, heard } = live(t)
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(8, i, { note: 44, velocity: 107 })
  s.setStep(1, 5, { note: 62, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(70)
  const position = t.mock.method(s, 'generatorPosition')
  const count = () => position.mock.calls.filter(c => c.arguments[0] === 1.875).length
  s.setChannel(1, { volume: 0, pan: 20 })
  until(140)
  s.setChannel(1, { volume: 70, pan: 80 })
  until(205)
  assert.equal(count(), 0, 'the last note on channel 8 was already decoded')
  s.setStep(8, 16, { velocity: 97 })
  until(275)
  assert.ok(count() > 0, 'new notes need a fresh row')
  until(700)
  assert.deepEqual(heard().map(n => [n.note, n.velocity]), [[62, 55]])
})

test('mixer moves during playback leave held rack notes alone and reach the next attack', async t => {
  const { song, s, heard, notes, pans, closed, until, start, transport } = live(t)
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100, gate: 100 })
  s.setStep(1, 5, { note: 62, velocity: 100 })
  for (let n = 1; n <= 16; n++) s.setStep(8, n, { note: 40, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), opalfall: slot('opalfall') })
  await start()
  for (let i = 0; i < 6; i++) {
    until(70 + i * 40)
    // The strip that plays, another strip and the instrument mix.
    s.setChannel(1, { volume: 90 - i * 10, pan: 64 + i })
    s.setChannel(8, { volume: 90 - i, mute: i % 2 === 0 })
    song.tune({ audioMixSynthPan: i })
  }
  until(800)
  assert.deepEqual(closed, [], 'nothing was cut')
  assert.deepEqual(heard().map(n => n.note), [60, 62])
  assert.deepEqual(notes.map(n => n.velocity), [79, 31], 'the later attack has the new level')
  assert.ok(pans.length, 'pan reaches the voice that is already sounding')
  transport.stop()
  assert.deepEqual(closed, ['trailglass'], 'The mixer owns the strip effect')
})

test('an edit to an attack that is already queued takes back that attack and no other channel', async t => {
  for (const [change, expected] of [
    [{ delayMs: 40 }, [[72, 55], [60, 220]]],
    [{ note: 67 }, [[72, 55], [67, 180]]],
    [{ velocity: 0 }, [[72, 55]]],
    [{ velocity: 40 }, [[72, 55], [60, 180]]],
  ]) {
    await t.test(JSON.stringify(change), async t => {
      const { song, s, heard, notes, until, start } = live(t)
      s.clock(120, 16)
      s.setStep(1, 2, { note: 60, velocity: 100 })
      s.setStep(2, 1, { note: 72, velocity: 100 })
      song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), stackshack: slot('stackshack', { channel: 2 }) })
      await start()
      until(125)
      assert.ok(notes.some(n => n.note === 60), 'queued before the edit')
      s.setStep(1, 2, change)
      until(400)
      assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000)]).sort((a, b) => a[1] - b[1]), expected)
      if (change.velocity) assert.equal(heard().at(-1).velocity, Math.round(change.velocity * 100 / 127))
      assert.deepEqual(cuts(notes), [], 'the held note belongs to another channel')
    })
  }
})

test('a queued attack follows swing, automation, modulators and mute edits exactly once', async t => {
  const times = notes => notes.map(n => [n.note, n.transpose, Math.round(n.time * 1000)])
  await t.test('swing', async t => {
    const { song, s, heard, until, start } = live(t)
    song.tune({ audioSwing: 35 })
    s.clock(60, 16)
    s.setStep(1, 1, { note: 60, velocity: 100, delayMs: 315 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(300)
    song.tune({ audioSwing: 0 })
    until(700)
    assert.deepEqual(times(heard()), [[60, 0, 370]])
  })
  await t.test('device patch under automation', async t => {
    const { song, s, heard, until, start } = live(t)
    s.clock(120, 16)
    s.setStep(1, 2, { note: 60, velocity: 100 })
    s.setPattern(8, { ...s.pattern(8), on: true })
    const trailglass = slot('trailglass', { channel: 1 })
    song.setConstellation({ trailglass })
    await start()
    until(120)
    song.setConstellation({ trailglass: { ...trailglass, patch: { ...trailglass.patch, transpose: -12 } } })
    until(400)
    assert.deepEqual(times(heard()), [[60, -12, 180]])
  })
  await t.test('the note behind a modulator', async t => {
    const { song, s, heard, until, start } = live(t)
    s.clock(120, 16)
    s.setStep(2, 1, { note: 60, velocity: 100 })
    s.setStep(1, 3, { note: 60, velocity: 100 })
    const curve = slot('cascade8', { channel: 2, level: 100 })
    curve.destinations[0] = 'trailglass/transpose'
    curve.patch.noteSource = 1
    for (const key of Object.keys(curve.patch)) if (key.startsWith('point0_')) curve.patch[key] = 0
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), cascade8: curve })
    await start()
    until(245)
    s.setStep(2, 1, { velocity: 0 })
    until(500)
    assert.deepEqual(times(heard()), [[60, 0, 305]])
  })
  await t.test('mute and unmute', async t => {
    const { song, s, heard, until, start } = live(t)
    s.clock(120, 16)
    s.setStep(1, 2, { note: 60, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(120)
    s.setChannel(1, { mute: true })
    until(136)
    s.setChannel(1, { mute: false })
    until(400)
    assert.deepEqual(times(heard()), [[60, 0, 180]])
  })
})

test('a snapshot plays its downbeat once and the refresh behind it cuts nothing', async t => {
  for (const edited of [false, true]) {
    const { song, s, heard, notes, transport, until, start } = live(t)
    s.clock(120, 16)
    const patch = generatorDefaults(generators.onedrop)
    const choose = change => s.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...change } } })
    choose({})
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(2018)
    if (edited) s.setChannel(8, { volume: 90 })
    until(2025)
    choose({ cue: 2, armed: 15.76, boundary: 16 })
    until(2130)
    const downbeat = heard().filter(n => Math.abs(n.time - 2.055) < .001 && !(n.cut <= n.time + .001))
    assert.equal(downbeat.at(-1).note, 47, 'the snapshot starts on the bar')
    assert.equal(downbeat.at(-1).cut, undefined, 'the edit that follows leaves it sounding')
    assert.ok(notes.length)
    transport.stop()
    t.mock.timers.reset()
  }
})

test('a rack that starts inside a step still plays the whole next step', t => {
  const { song, s, play, heard } = fixture(t)
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  s.clock(240, 16)
  s.setStep(1, 1, { note: 50, velocity: 100, delayMs: 50 })
  s.setStep(1, 2, { note: 51, velocity: 100 })
  const rack = play(.04, 0, 1)
  rack.at(.04)
  rack.at(.2)
  assert.deepEqual(heard().map(n => n.note), [50, 51])
})

/** A rack that starts over after every edit hears each change, and is the
 * reference. The one that stays has to play the same attacks. */
test('a rack kept through random edits plays what a restarted rack would', t => {
  const { song, s, mix, ctx, deck, notes, heard } = fixture(t)
  let seed = 7
  const rand = n => {
    seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0
    return (seed >>> 1) % n
  }
  const curve = slot('cascade8', { channel: 2, level: 100 })
  curve.destinations[0] = 'trailglass/transpose'
  curve.patch.noteSource = 1
  const rack = (channel, transpose, on) => {
    const trailglass = slot('trailglass', { channel })
    return { trailglass: { ...trailglass, patch: { ...trailglass.patch, transpose } }, cascade8: { ...curve, on } }
  }
  const edits = [
    () => s.setStep(1 + rand(3), 1 + rand(16), { note: 48 + rand(12), velocity: rand(2) * 100, delayMs: rand(3) * 40 }),
    () => s.setStep(1 + rand(3), 1 + rand(16), { note: 48 + rand(12), velocity: 100 }),
    () => s.setChannel(1 + rand(3), { volume: 40 + rand(80), pan: rand(128) }),
    () => s.setChannel(1 + rand(3), { volume: 40 + rand(80), expression: 40 + rand(80) }),
    () => s.setChannel(1 + rand(3), { mute: !rand(3) }),
    () => s.setChannel(3, { solo: !rand(3) }),
    () => song.tune({ audioSwing: rand(3) * 20 }),
    () => song.setConstellation(rack(1 + rand(2), rand(2) * 12, !!rand(2))),
    () => s.setRouting(3, rand(2) ? { to: 1 } : {}),
    () => s.editChain(1, { add: 'pitch' }),
    () => s.editChain(1, { set: { semitones: rand(5) } }),
  ]
  const cut = { stay: 0, over: 0 }
  t.after(() => { delete devices.trailglass.sustains })
  for (let run = 0; run < 60; run++) {
    // In the last runs Trail Glass also has to agree on how long a note is held.
    const holds = run >= 40 && run < 50
    // Then it can take back what is queued. It has to hear each new level too.
    deck.recalls = run >= 50
    // Most edits then change the length of a note that is due, often queued.
    if (run === 40) edits.push(...Array(15).fill(() => {
      const due = Math.ceil((ctx.currentTime - .05) * s.tempo / 15) % 16
      s.setStep(1, 1 + due, { velocity: 100, gate: 25 + 25 * rand(4), time: 1 + rand(6) })
    }))
    devices.trailglass.sustains = holds
    notes.length = 0
    ctx.currentTime = 0
    s.replaceFrom(new MusicProject().sequence)
    s.clock([90, 120, 170, 240][rand(4)], 16)
    song.setConstellation(rack(1, 12, true))
    for (let i = 0; i < 12; i++) edits[1]()
    const pump = (name, act) => { deck.name = name; return act() }
    const open = () => startRack(song, mix, ctx, .05, .05, Infinity)
    const stay = pump('stay', open)
    let over = pump('over', open)
    for (let ms = 1, next = 30 + rand(90); ms < 1500; ms++) {
      ctx.currentTime = ms / 1000
      if (ms === next) {
        next += 20 + rand(120)
        try { edits[rand(edits.length)]() } catch (e) { if (!(e instanceof RangeError)) throw e }
        pump('stay', () => stay.pump(ctx.currentTime, true))
        over.close()
        over = pump('over', open)
      } else if (ms % 16 === 0) {
        pump('stay', () => stay.pump(ctx.currentTime))
        pump('over', () => over.pump(ctx.currentTime))
      }
    }
    const list = name => heard().filter(n => n.deck === name && n.time < 1.45)
      .map(n => [Math.round(n.time * 1e5), n.note, n.transpose, n.duration?.toFixed(6), deck.recalls && n.velocity].join()).sort()
    assert.deepEqual(list('stay'), list('over'), 'run ' + run)
    for (const n of notes) if (run < 40 && n.cut - n.time < .3) cut[n.deck]++
    stay.close()
    over.close()
  }
  assert.ok(cut.over > 100 && cut.stay * 2 < cut.over, 'fewer notes are cut: ' + JSON.stringify(cut))
})

test('two readers of a shared attack can edit their own curves', () => {
  const hit = { at: 0, note: 60, velocity: 99, gesture: { curves: { bend: [0, 1, 0] } } }
  const grid = { length: 16, channels: new Map([[1, [hit]]]) }
  latestAttack(grid, 1, 0).gesture.curves.bend[0] = 1.5
  assert.equal(latestAttack(grid, 1, 0).gesture.curves.bend[0], 0)
})

test('a note that is due in the next lap triggers nothing before it plays', () => {
  const { sequence } = new MusicProject()
  // Three sixteenths late from the last step: the first lap is empty, and the attack comes at 18.
  sequence.setStep(1, 16, { note: 63, velocity: 100, delayMs: 375 })
  const notes = readScore(sequence, 0, 0)
  const latest = tick => latestAttack(notes.lap(Math.floor(tick / 16)), 1, tick)?.at
  assert.deepEqual([15, 16, 17.9, 18, 33, 34].map(latest), [undefined, undefined, undefined, 18, 18, 34])
  assert.equal(notes.lap(1), notes.lap(1))
  assert.equal(notes.lap(2), notes.lap(3))
})

/** Trail Glass holds its notes for this test. Stack Shack still does not. */
const sustain = t => {
  devices.trailglass.sustains = true
  t.after(() => { delete devices.trailglass.sustains })
}
const long = { velocity: 100, gate: 100, time: 8 }

test('an edit sends a queued pulse of the pattern again only where the first can be taken back', t => {
  // The pattern of these runs on voices of its own that no source ends.
  for (const [id, times] of [['facets', 1], ['floodbell', 2]]) {
    const f = fixture(t)
    const { song, s, play, ctx } = f
    const { calls } = observe(t, f, id)
    s.clock(120, 16)
    song.setConstellation({ [id]: slot(id) })
    const rack = play(0, 0, Infinity)
    rack.at(.1)
    const { patch } = fresh(id)
    const dial = devices[id].dials.find(d => !d.choices && !d.hidden)
    song.setConstellation({ [id]: slot(id, { patch: { ...patch, [dial.key]: patch[dial.key] === dial.max ? dial.min : dial.max } }) })
    rack.pump(ctx.currentTime, true)
    assert.equal(calls.filter(c => c.step === 1).length, times, id)
    rack.close()
  }
})

test('a device that sustains hears how long each note is held, through swing and laps', t => {
  for (const swing of [0, 40]) {
    sustain(t)
    const { song, s, play, notes } = fixture(t)
    song.tune({ audioSwing: swing })
    s.clock(120, 16)
    s.setStep(1, 1, { ...long, note: 60 })
    s.setStep(1, 9, { ...long, note: 60 })
    s.setStep(1, 12, { note: 62, velocity: 90, gate: 35, delayMs: 20 })
    s.setStep(1, 16, { note: 64, velocity: 90, gate: 100, time: 4 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), stackshack: slot('stackshack', { channel: 1 }) })
    const rack = play(.05, .05, Infinity)
    for (let now = 0; now < 4.1; now += .016) rack.at(now)
    const wire = s.messages().filter(e => e.bytes[0] >> 4 === 9)
      .map(on => [on.seconds, s.messages().find(e => e.bytes[0] >> 4 === 8 && e.voice === on.voice).seconds - on.seconds, on.bytes[1]])
    assert.equal(wire.length, 4)
    const held = notes.filter(n => n.duration !== undefined)
    for (const lap of [0, 1]) for (const [i, [start, length, note]] of wire.entries()) {
      const hit = held[lap * 4 + i]
      assert.equal(hit.note, note)
      near(hit.time, .05 + lap * 2 + start)
      near(hit.duration, length)
    }
    // A full note ends on the attack that repeats it, across the seam as well.
    if (!swing) {
      near(held[0].time + held[0].duration, held[1].time)
      near(held[1].time + held[1].duration, held[4].time)
    }
    near(held[3].time + held[3].duration, held[4].time)
    const short = notes.filter(n => n.duration === undefined)
    assert.ok(short.length >= 8 && short.length <= held.length, 'the other device hears no length')
  }
})

test('a held note plays on through edits that leave the queue alone', async t => {
  sustain(t)
  const { song, s, notes, closed, until, start, transport } = live(t)
  s.clock(120, 16)
  s.setStep(1, 1, { ...long, note: 60 })
  s.setStep(1, 14, { note: 65, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(300)
  s.setStep(1, 14, { note: 67 })
  until(400)
  s.setChannel(1, { volume: 90, pan: 30 })
  until(500)
  s.setStep(2, 9, { note: 40, velocity: 100 })
  until(600)
  s.setStep(1, 1, { gate: 50 })
  until(1900)
  assert.deepEqual(notes.map(n => n.note), [60, 67], 'neither repeated nor missed')
  assert.deepEqual([closed, cuts(notes)], [[], []])
  near(notes[0].duration, 1)
  until(2200)
  near(notes[2].duration, .5)
  s.setChannel(1, { mute: true })
  until(2220)
  s.setChannel(1, { mute: false })
  until(3000)
  assert.deepEqual([closed, cuts(notes)], [[], []], 'mute silences the track and leaves the note alone')
  assert.equal(notes.length, 3, 'unmute waits for the next attack')
  until(4100)
  assert.equal(notes.at(-1).note, 60)
  transport.stop()
  assert.equal(closed.length, 2, 'Stop ends the note it was holding')
})

test('a new length for a queued note reaches only a device that sustains', async t => {
  for (const holds of [true, false]) {
    if (holds) sustain(t)
    else delete devices.trailglass.sustains
    const { song, s, heard, notes, closed, until, start, transport } = live(t)
    s.clock(120, 16)
    s.setStep(1, 2, { note: 60, velocity: 100, gate: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(125)
    assert.equal(notes.length, 1, 'queued before the edit')
    s.setStep(1, 2, { gate: 40 })
    until(400)
    assert.equal(heard().length, 1)
    assert.equal(notes.length, holds ? 2 : 1)
    assert.deepEqual(closed, [])
    if (holds) near(heard()[0].duration, .05)
    else assert.equal(heard()[0].duration, undefined)
    transport.stop()
    t.mock.timers.reset()
  }
})

test('a seek restores the rest of a held note and plays the next one for its whole length', t => {
  sustain(t)
  const { song, s, play, notes } = fixture(t)
  s.clock(120, 16)
  s.setStep(1, 1, { ...long, note: 60 })
  s.setStep(1, 5, { ...long, note: 62 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  const rack = play(.1, -.3, 10)
  for (let now = 0; now < .5; now += .016) rack.at(now)
  assert.deepEqual(notes.map(n => n.note), [60, 62])
  near(notes[0].time, .1)
  near(notes[0].duration, .6)
  near(notes[1].time, .2)
  near(notes[1].duration, 1)
})

test('a new level reaches a queued note and spares the one that sounds', async t => {
  for (const recalls of [true, false]) {
    sustain(t)
    const { song, s, heard, notes, closed, deck, until, start, transport } = live(t)
    deck.recalls = recalls
    s.clock(120, 16)
    s.setStep(1, 1, { ...long, note: 60 })
    s.setStep(1, 5, { note: 64, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(500)
    assert.deepEqual(notes.map(n => [n.note, n.velocity]), [[60, 79], [64, 79]], 'queued at the old level')
    s.setChannel(1, { volume: 40 })
    until(800)
    assert.deepEqual(heard().map(n => [n.note, n.velocity]), [[60, 79], [64, 31]])
    assert.deepEqual([closed, cuts(notes)], [[], []])
    if (recalls) {
      s.setStep(1, 13, { note: 67, velocity: 100 })
      until(1495)
      s.setStep(1, 13, { note: 69 })
      until(1700)
      assert.deepEqual(heard().map(n => n.note), [60, 64, 69], 'the same for any other edit')
      assert.deepEqual(closed, [])
    }
    transport.stop()
    t.mock.timers.reset()
  }
})

/** Stack Shack renders each note for this test, at \`cost\` milliseconds of a clock
 * that only this work moves. */
function renders(t, cost) {
  const done = new Map(), work = []
  let clock = 0
  t.mock.method(performance, 'now', () => clock)
  devices.stackshack.prepare = (ctx, patch, { step, seconds }, note, ask) => {
    const key = [note, seconds.toFixed(6), patch.start0].join()
    if (done.has(key)) return false
    if (ask) return true
    done.set(key, true)
    work.push({ step, note, now: ctx.currentTime, at: clock })
    clock += cost
    return true
  }
  t.after(() => { delete devices.stackshack.prepare })
  return { work, done, wait: ms => { clock += ms } }
}
const chord = (s, step, from, count) => {
  for (let i = 0; i < count; i++) {
    const channel = i + 1
    if (i) s.setRouting(channel, { to: 1 })
    s.setStep(channel, step, { note: from + i, velocity: 100 })
  }
}

for (const id of ['gritmill', 'tinharp', 'trailglass']) {
  test(`preparing for a render leaves the internal clock of ${id} alone`, t => {
    const f = fixture(t, id)
    const { calls } = observe(t, f, id)
    f.s.clock(120, 16)
    f.song.setConstellation({ [id]: slot(id, { channel: 0 }) })
    const rack = f.play(.055, .055, 2)
    rack.at(.096)
    rack.beforeRender()
    // Stopping a source cannot put the pattern back where it was.
    assert.deepEqual(calls.map(c => c.step), [0])
  })
}

test('a pending panel strike cannot see the speculative launches', t => {
  const { song, s, play, heard } = fixture(t)
  s.clock(120, 16)
  s.setStep(1, 4, { note: 60, velocity: 100 })
  const voice = slot('trailglass', { channel: 1 })
  song.setConstellation({ trailglass: voice })
  const rack = play(.055, .055, 2)
  rack.at(.096)
  song.setConstellation({ trailglass: { ...voice, patch: { ...voice.patch, strike: 128 + 60 } } })
  rack.beforeRender()
  assert.deepEqual(heard(), [])
})

test('a route cannot start a pattern while the first MIDI plan is pending', async t => {
  const { song, s, start, until, pulses, heard } = live(t)
  s.clock(120, 16)
  s.setChannel(1, { mute: true })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(545)
  s.setChannel(1, { mute: false })
  until(546)
  song.routeAudio(3, 'Bells')
  until(650)
  assert.deepEqual(pulses, [])
  assert.deepEqual(heard(), [])
})

function slowSynth(song, ctx) {
  song.receive('Wf33', 2)
  let cost = 0
  song.receiver.render = () => {
    ctx.currentTime += cost
    const samples = Float32Array.of(song.sequence.channel(2).volume / 127)
    return { numberOfChannels: 2, length: 1, sampleRate: 48000, getChannelData: () => samples }
  }
  return ms => { cost = ms / 1000 }
}

test('a slow render keeps the old strip velocity until the audio handover', async t => {
  const { song, s, ctx, start, until } = live(t)
  s.clock(120, 16)
  const block = slowSynth(song, ctx)
  const gate = ctx.createGain().gain
  song.receive('Drums', 1)
  t.mock.method(song.instruments, 'connect', () => gate)
  s.setStep(1, 9, { note: 67, velocity: 100 })
  s.setStep(1, 13, { note: 68, velocity: 100 })
  s.setStep(2, 1, { note: 72, velocity: 80 })
  await start()
  until(80)
  block(1150)
  s.setChannel(2, { volume: 50 })
  s.setChannel(1, { volume: 20 })
  until(96)
  near(ctx.currentTime, 1.246)
  const level = time => Math.round(gate.events.findLast(([at]) => at <= time + 1e-9)[1] * 127)
  assert.equal(level(1.055), 79)
  assert.equal(level(1.555), 16)
})

/** What a loop cut needs of an AudioBuffer, which Node does not have. */
function withSound(t) {
  const before = globalThis.AudioBuffer
  globalThis.AudioBuffer = class {
    constructor({ numberOfChannels, length, sampleRate }) {
      const sides = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
      Object.assign(this, { numberOfChannels, length, sampleRate, getChannelData: side => sides[side] })
    }
  }
  t.after(() => { if (before) globalThis.AudioBuffer = before; else delete globalThis.AudioBuffer })
}

for (const edit of ['tempo', 'loop', 'shorter roll inside a loop']) {
  test('the outgoing strip and rack keep their attack during a slow change of ' + edit, async t => {
    withSound(t)
    const { song, s, ctx, start, until, transport, heard } = live(t)
    s.clock(120, 16)
    const block = slowSynth(song, ctx)
    const gate = ctx.createGain().gain
    song.receive('Drums', 1)
    t.mock.method(song.instruments, 'connect', () => gate)
    const range = { start: 0, length: 8 }
    const notes = [{ at: 0, length: 1, note: 67, velocity: 100 }]
    if (edit === 'shorter roll inside a loop') {
      s.installRoll(1, { length: 32, notes })
      transport.setLoopRange(range)
    } else s.setStep(1, 9, { note: 67, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    s.setStep(2, 1, { note: 72, velocity: 80 })
    await start()
    until(80)
    block(1150)
    if (edit === 'tempo') s.clock(130, 16)
    else if (edit === 'loop') {
      s.setChannel(2, { volume: 50 })
      transport.setLoopRange(range)
    } else {
      s.setNotes(1, { length: 16, notes })
      until(96)
    }
    assert.ok(ctx.currentTime > 1.055)
    const level = gate.events.findLast(([at]) => at <= 1.055 + 1e-9)[1]
    assert.equal(Math.round(level * 127), 79)
    assert.deepEqual(heard().filter(n => Math.abs(n.time - 1.055) < 1e-9).map(n => n.note), [67])
  })
}

for (const edit of ['tempo', 'tempo inside a swung loop', 'loop', 'shorter roll inside a loop']) {
  test('the outgoing rack keeps its attacks during a slow change of ' + edit, async t => {
    withSound(t)
    const { song, s, ctx, start, until, transport, heard } = live(t)
    s.clock(120, 16)
    if (edit.includes('swung')) song.tune({ audioSwing: 30 })
    const block = slowSynth(song, ctx)
    const range = { start: 0, length: 8 }
    const notes = [{ at: 0, length: 1, note: 67, velocity: 100 }]
    if (edit === 'shorter roll inside a loop') s.installRoll(1, { length: 32, notes })
    else {
      s.setStep(1, 1, { note: 67, velocity: 100 })
      if (!edit.includes('swung')) s.setStep(1, 9, { note: 67, velocity: 100 })
    }
    s.setStep(2, 1, { note: 72, velocity: 80 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    if (edit.endsWith('loop')) transport.setLoopRange(edit === 'loop' ? undefined : range)
    await start()
    until(80)
    block(1150)
    if (edit.startsWith('tempo')) s.clock(90, 16)
    else if (edit === 'loop') {
      s.setChannel(2, { volume: 50 })
      transport.setLoopRange(range)
    } else {
      s.setNotes(1, { length: 16, notes })
      until(96)
    }
    assert.ok(ctx.currentTime > 1.055)
    const times = heard().map(n => Math.round(n.time * 1000)).filter(ms => ms < 1200)
    assert.deepEqual(times, [55, 1055])
  })
}

test('a late tempo change books rack notes on the outgoing beat', async t => {
  const { song, s, ctx, start, until, heard } = live(t)
  s.clock(120, 16)
  const block = slowSynth(song, ctx)
  s.setStep(1, 9, { note: 67, velocity: 100 })
  s.setStep(2, 1, { note: 72, velocity: 80 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(550)
  block(1150)
  s.clock(240, 16)
  assert.ok(ctx.currentTime > 1.69)
  const old = heard().filter(n => n.time < 1.69)
  assert.deepEqual(old.map(n => [n.note, Math.round(n.time * 1000)]), [[67, 1055]])
})

async function shrinkRollDuringRender(t) {
  const { song, s, ctx, start, until, heard } = live(t)
  s.clock(120, 8)
  const block = slowSynth(song, ctx)
  const gate = ctx.createGain().gain
  song.receive('Drums', 1)
  t.mock.method(song.instruments, 'connect', () => gate)
  // PX plays step eight every bar. The roll opens only the first of two bars.
  s.setStep(1, 8, { note: 65, velocity: 100, gate: 20 })
  const notes = [{ at: 0, length: 1, note: 67, velocity: 100 }]
  s.installRoll(1, { length: 16, notes })
  s.setStep(2, 1, { note: 72, velocity: 80 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  assert.equal(s.bars, 2)
  await start()
  until(2135)
  block(1100)
  s.setNotes(1, { length: 8, notes })
  assert.equal(s.bars, 1)
  until(2151)
  near(ctx.currentTime, 3.251)
  const level = time => gate.events.findLast(([at]) => at <= time + 1e-9)[1]
  return { heard, level }
}

test('shrinking a roll in Auto keeps the outgoing strip period during a slow edit', async t => {
  const { level } = await shrinkRollDuringRender(t)
  assert.ok(level(2.056) > 0)
  assert.equal(level(3.056), 0, 'the old roll has no attack on the second downbeat')
  assert.ok(level(4.056) > 0, 'the new roll has taken over')
})

test('the rack and strip both keep the PX hit under a shrinking roll in Auto', async t => {
  const { heard, level } = await shrinkRollDuringRender(t)
  // The old and new patterns both have this note, after the short queues expire.
  assert.ok(level(2.931) > 0)
  assert.deepEqual(heard().filter(n => Math.round(n.time * 1000) === 2930).map(n => n.note), [65])
})

test('a second render extends the booked page even when the handover crosses its downbeat', async t => {
  const { song, s, start, until, ctx, transport } = live(t)
  s.clock(120, 16)
  const block = slowSynth(song, ctx)
  const gate = ctx.createGain().gain
  song.receive('Drums', 1)
  t.mock.method(song.instruments, 'connect', () => gate)
  const patch = generatorDefaults(generators.onedrop)
  for (const key of ['', 'B']) {
    patch[key + 'hold'] = 1
    for (let i = 0; i < 16; i++) {
      patch[key + 'velocity' + i] = key ? 113 : 34
      patch[key + 'chance' + i] = 100
    }
  }
  const choose = change => s.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...change } } })
  choose({})
  s.setStep(2, 1, { note: 73, velocity: 100 })
  await start()
  until(2018)
  s.setChannel(2, { volume: 50 })
  until(2025)
  choose({ cue: 2, armed: 15.76, boundary: 16 })
  until(2036)
  near(transport.stopVoice.change, 2.058)
  block(1100)
  s.setChannel(2, { volume: 60 })
  until(2052)
  near(ctx.currentTime, 3.152)
  const level = time => Math.round(gate.events.findLast(([at]) => at <= time + 1e-9)[1] * 127)
  assert.equal(level(2.060), 89)
  assert.equal(level(3.056), 89, 'the extension after 2.858 must still use page B')
})

test('a pending WF-33 swing edit leaves the rack on the committed pulse times', async t => {
  const { song, s, ctx, start, until, heard, transport } = live(t)
  s.clock(120, 16)
  song.tune({ audioSwing: 0 })
  slowSynth(song, ctx)
  for (const n of [1, 2]) s.setStep(n, 2, { note: 60 + n, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  const worker = transport.edits
  Object.defineProperty(worker, 'available', { value: true })
  worker.worker = { postMessage() {}, terminate() {} }
  until(80)
  s.setChannel(2, { volume: 50 })
  until(100)
  assert.equal(worker.busy, true)
  song.tune({ audioSwing: 40 })
  until(270)
  assert.equal(worker.busy, true)
  assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000)]), [[61, 180]])
})

test('a placed One Drop Shop can turn its page while WF-33 is busy', async t => {
  const { song, s, ctx, start, until, heard, transport } = live(t)
  s.clock(120, 16)
  slowSynth(song, ctx)
  const patch = generatorDefaults(generators.onedrop)
  patch.velocity0 = 34
  for (let i = 0; i < 16; i++) patch['Bvelocity' + i] = 113
  const choose = change => s.setGenerator(1, {
    active: null, stages: [{ id: 'onedrop', after: 0 }], patches: { onedrop: { ...patch, ...change } },
  })
  choose({})
  s.setStep(2, 1, { note: 72, velocity: 80 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  const worker = transport.edits
  Object.defineProperty(worker, 'available', { value: true })
  worker.worker = { postMessage() {}, terminate() {} }
  until(1800)
  s.setChannel(2, { volume: 50 })
  until(1900)
  assert.equal(worker.busy, true)
  choose({ cue: 2, armed: 14.76, boundary: 16 })
  assert.equal(s.recallQueued, true)
  until(2070)
  assert.deepEqual(heard().filter(n => Math.abs(n.time - 2.055) < 1e-8).map(n => n.note), [47])
})

test('unmuting the only MIDI slot resumes the committed grid while WF-33 is busy', async t => {
  const { song, s, ctx, start, until, heard, transport } = live(t)
  s.clock(120, 16)
  slowSynth(song, ctx)
  s.setStep(2, 1, { note: 72, velocity: 80 })
  s.setStep(1, 3, { note: 61, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  // Hold the reply past the next attack, leaving the real request pending.
  const worker = transport.edits
  Object.defineProperty(worker, 'available', { value: true })
  worker.worker = { postMessage() {}, terminate() {} }
  until(80)
  s.setChannel(2, { volume: 50 })
  until(112)
  assert.equal(worker.busy, true)
  s.setChannel(1, { mute: true })
  until(128)
  s.setStep(1, 3, { note: 62, velocity: 100 })
  s.setChannel(1, { mute: false })
  until(340)
  assert.equal(worker.busy, true)
  assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000)]), [[61, 305]])
})

test('a cold Ripple Well key survives a later repeat during a blocking render', async t => {
  const { song, s, ctx, start, until, players } = live(t)
  s.clock(240, 16)
  const block = slowSynth(song, ctx)
  s.setStep(2, 1, { note: 72, velocity: 80 })
  for (const step of [11, 15]) s.setStep(1, step, { note: 62, velocity: 100 })
  song.setConstellation({ ripplewell: slot('ripplewell', { channel: 1 }) })
  await start()
  until(80)
  block(700)
  s.setChannel(2, { volume: 50 })
  until(96)
  near(ctx.currentTime, .796)
  while (ctx.currentTime < .98) {
    ctx.currentTime += .016
    t.mock.timers.tick(16)
  }
  // The 680 ms key is late. Its repeat must still start on time.
  const keys = players.filter(p => p.buffer?.numberOfChannels === 1 && p.stopped === undefined)
  assert.deepEqual(keys.map(p => Math.round(p.time * 1000)), [796, 930])
})

for (const [edit, pcm, booked] of [[2018, false, 2050], [2018, true, 2058], [2030, false, 2062]]) {
  test(`the rack and strip take the same page at the ${booked} ms handover`, async t => {
    const { song, s, start, until, ctx, heard, players, transport } = live(t)
    s.clock(120, 16)
    if (pcm) slowSynth(song, ctx)
    const patch = generatorDefaults(generators.onedrop)
    patch.velocity0 = 34
    for (let i = 0; i < 16; i++) patch['Bvelocity' + i] = 113
    const choose = change => s.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...change } } })
    choose({})
    s.setStep(2, 1, { note: 73, velocity: 100 })
    const gate = ctx.createGain().gain
    song.receive('Drums', 1)
    t.mock.method(song.instruments, 'connect', () => gate)
    song.setConstellation({
      trailglass: slot('trailglass', { channel: 1 }),
      stackshack: slot('stackshack', { channel: 2 }),
    })
    await start()
    until(edit)
    s.setStep(2, 1, { note: 75 })
    if (pcm) s.setChannel(2, { volume: 50 })
    until(edit + 7)
    choose({ cue: 2, armed: (edit + 7 - 55) / 125, boundary: 16 })
    until(2054)
    const change = transport.stopVoice.change
    const beat = 2.055
    const level = time => Math.round(gate.events.findLast(([at]) => at <= time + 1e-9)[1] * 127)
    near(change, booked / 1000)
    // With a rendered part the full fade has to wait until after the attack.
    if (pcm) near(players.find(player => player.buffer).ends, change + .006)
    const ready = change < beat
    until(2070)
    const down = heard().filter(n => Math.abs(n.time - beat) < 1e-8)
    assert.deepEqual(down.map(n => n.note).sort(), ready ? [47, 75] : [50, 73])
    assert.equal(level(beat), down.find(n => n.id === 'trailglass').velocity)
    assert.equal(level(Math.max(beat, change)), 89)
  })
}

test('an edit whose render ends at the bar line reaches the rack and the strip with the recalled page', async t => {
  const { song, s, start, until, ctx, heard, transport } = live(t)
  s.clock(120, 16)
  const block = slowSynth(song, ctx)
  const patch = generatorDefaults(generators.onedrop)
  patch.velocity0 = 34
  for (let i = 0; i < 16; i++) patch['Bvelocity' + i] = 113
  const choose = change => s.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...change } } })
  choose({})
  s.setStep(2, 1, { note: 73, velocity: 100 })
  const gate = ctx.createGain().gain
  song.receive('Drums', 1)
  t.mock.method(song.instruments, 'connect', () => gate)
  song.setConstellation({
    trailglass: slot('trailglass', { channel: 1 }),
    stackshack: slot('stackshack', { channel: 2 }),
  })
  await start()
  until(1000)
  choose({ cue: 2, armed: (1000 - 55) / 125, boundary: 16 })
  until(1955)
  const beat = 2.055
  near(transport.upcoming.at, beat)
  block(66)
  s.setStep(2, 1, { note: 75 })
  until(1971)
  // One render for the edit. The recalled page has the same part for the WF-33.
  near(ctx.currentTime, 2.037)
  while (ctx.currentTime < 2.2) {
    ctx.currentTime += .016
    t.mock.timers.tick(16)
  }
  const down = heard().filter(n => Math.abs(n.time - beat) < 1e-8)
  assert.deepEqual(down.map(n => n.note).sort(), [47, 75])
  const level = Math.round(gate.events.findLast(([at]) => at <= beat + 1e-9)[1] * 127)
  assert.equal(level, 89)
})

test('a continuous edit lets other rack instruments prepare their notes', async t => {
  const { work } = renders(t, 1)
  const { song, s, start, until, heard } = live(t)
  s.clock(120, 16)
  // Beyond the eight steps prepared before playback.
  s.setStep(1, 13, { note: 68, velocity: 100 })
  song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
  await start()
  for (let ms = 1; ms < 1750; ms += 16) {
    until(ms)
    const before = work.length
    s.setChannel(2, { volume: 50 + ms % 3 })
    assert.equal(work.length, before, 'the input handler never renders a note')
  }
  until(1750)
  assert.deepEqual(heard().map(n => n.note), [68])
  near(heard()[0].time, 1.555)
  assert.equal(work.length, 1)
  assert.ok(work[0].now < heard()[0].time)
})

for (const recalls of [false, true]) {
  test(`a fader move respects a rack handover booked after the attack, recalls ${recalls}`, async t => {
    const { song, s, deck, start, until, heard } = live(t)
    deck.recalls = recalls
    s.clock(120, 16)
    s.setStep(1, 2, { note: 61, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(145)
    s.setChannel(1, { volume: 20 })
    until(165)
    song.tune({ audioMixFallsDry: -4 })
    until(230)
    assert.deepEqual(heard().map(n => [n.note, n.velocity]), [[61, 79]])
    near(heard()[0].time, .180)
  })
}

test('an unrelated edit does not commit an unwithdrawable pattern early', async t => {
  const f = live(t)
  const { s, song, until, start } = f
  const { calls } = observe(t, f, 'facets')
  s.clock(120, 16)
  s.setChannel(8, { volume: 100 })
  const facets = slot('facets')
  song.setConstellation({ facets })
  await start()
  until(40)
  s.setChannel(8, { volume: 77 })
  until(75)
  assert.deepEqual(calls.map(c => c.step), [0])
  song.setConstellation({ facets: { ...facets, on: false } })
  until(200)
  assert.deepEqual(calls.map(c => c.step), [0])
})

for (const edit of ['tempo', 'range']) {
  test('a change of ' + edit + ' cannot double the outgoing WF-33 during a booked edit', async t => {
    withSound(t)
    const { song, s, start, until, players, transport } = live(t)
    s.clock(120, 16)
    s.setStep(2, 1, { note: 60, velocity: 100 })
    s.setStep(2, 2, { note: 64, velocity: 100 })
    song.receive('Wf33', 2)
    song.routeAudio(2, 'Bells')
    song.receiver.render = () => {
      const samples = new Float32Array(96000).fill(s.channel(2).volume / 127)
      return { numberOfChannels: 2, length: samples.length, sampleRate: 48000, getChannelData: () => samples }
    }
    await start()
    const old = players.find(p => p.buffer)
    const [gate] = old.links
    const [edge] = gate.links
    until(145)
    s.setChannel(2, { volume: 50 })
    until(162)
    near(transport.stopVoice.change, .185)
    near(old.ends, .191)
    if (edit === 'range') {
      transport.setLoopRange({ start: 0, length: 8 })
      assert.ok(transport.upcoming.at >= old.ends - 1e-9)
    } else {
      s.clock(130, 16)
      // The new clock reaches full level at 168 ms, before the old
      // edit would even begin fading. Its previous output must be gone.
      assert.ok(edge.gain.ramps.some(([at, value]) => value === 0 && at <= .168 + 1e-9))
    }
  })
}

test('a route change respects an attack before a booked loop move', async t => {
  const { song, s, start, until, heard, transport } = live(t)
  s.clock(120, 16)
  s.setStep(1, 2, { note: 61, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(170)
  s.setStep(1, 2, { note: 62 })
  transport.setLoopRange({ start: 0, length: 8 })
  near(transport.upcoming.at, .186)
  until(171)
  song.routeAudio(3, song.audioTo(3) === 'Bells' ? 'Falls' : 'Bells')
  until(230)
  assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000)]), [[61, 180]])
})

for (const next of ['route', 'recall', 'recall and route']) {
  for (const edit of ['remove', 'retune']) {
    test(`a ${next} during ${edit} keeps the outgoing attack until the players change`, async t => {
      const { song, s, start, until, heard, transport } = live(t)
      s.clock(120, 16)
      const patch = generatorDefaults(generators.onedrop)
      const choose = change => s.setGenerator(2, { active: 'onedrop', patches: { onedrop: { ...patch, ...change } } })
      choose({})
      s.setStep(1, 2, { note: 61, velocity: 100 })
      song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
      await start()
      until(145)
      s.setStep(1, 2, edit === 'remove' ? { velocity: 0 } : { note: 62 })
      until(146)
      if (next !== 'route') choose({ cue: 2, armed: .728, boundary: 16 })
      if (next !== 'recall') song.routeAudio(3, 'Bells')
      until(230)
      near(transport.stopVoice.change, .185)
      assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000)]), [[61, 180]])
    })
  }
}

for (const [ms, bpm] of [[72, 120], [116, 120], [210, 120], [550, 120], [1150, 120], [550, 240]]) {
  test(`a ${ms} ms edit at ${bpm} BPM preserves the other rack attacks across the handover`, async t => {
    const { song, s, ctx, start, until, heard } = live(t)
    s.clock(bpm, 16)
    const block = slowSynth(song, ctx)
    s.setStep(1, 2, { note: 64, velocity: 100 })
    s.setStep(1, 3, { note: 65, velocity: 100 })
    s.setStep(1, 9, { note: 67, velocity: 100 })
    s.setStep(1, 13, { note: 68, velocity: 100 })
    s.setTrack(3, { channel: 1 })
    s.setStep(3, 2, { note: 66, velocity: 100, delayMs: 70 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(80)
    block(ms)
    s.setChannel(2, { volume: 50 })
    s.setChannel(1, { volume: 20 })
    until(96)
    near(ctx.currentTime, .096 + ms / 1000)
    while (ctx.currentTime < .055 + 13 * 15 / bpm) {
      ctx.currentTime += .016
      t.mock.timers.tick(16)
    }
    // All notes preceding the handover, including delayed attacks, must
    // retain their original velocity. Later attacks hear the new level.
    const velocity = ms >= 210 ? 79 : 16
    const ninth = ms >= 1150 ? 79 : 16
    assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000), n.velocity]), bpm === 240
      ? [[64, 118, 79], [65, 180, 79], [66, 188, 79], [67, 555, 79], [68, 805, 16]]
      : [[64, 180, 79], [66, 250, velocity], [65, 305, velocity], [67, 1055, ninth], [68, 1555, 16]])
  })
}

test('notes that need rendering are ready ahead of their pulse, a little in each tick', t => {
  const { work } = renders(t, 10)
  const { song, s, play, notes } = fixture(t)
  song.tune({ audioSwing: 30 })
  s.clock(120, 16)
  chord(s, 6, 50, 7)
  chord(s, 16, 60, 7)
  s.setStep(8, 6, { note: 90, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 8 }), stackshack: slot('stackshack', { channel: 1 }) })
  const rack = play(0, 0, 2.4)
  for (let now = .016; now < 2.4; now += .016) rack.at(now)
  assert.equal(work.length, 14, 'each note once, none for the other device or past the end')
  assert.ok(work.every((n, i) => n.now !== work[i - 2]?.now), 'no third one after 12 ms')
  for (const { note, now } of work) {
    const hit = notes.find(n => n.note === note)
    assert.ok(now < hit.time - .08 && now > hit.time - 1.1, 'rendered at ' + now + ' for ' + hit.time)
  }
})

test('a chord that is not ready waits its turn and holds up nothing else', t => {
  const { work, done } = renders(t, 25)
  const { song, s, play, notes, mix, ctx } = fixture(t)
  s.clock(120, 16)
  chord(s, 9, 50, 7)
  for (let n = 1; n <= 16; n++) s.setStep(8, n, { note: 90, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 8 }), stackshack: slot('stackshack', { channel: 1 }) })
  const rack = play(0, 0, Infinity)
  let now = 0
  for (; now < .9; now += .016) rack.at(now)
  // All that was ready is lost shortly before the chord, as after a turn of a dial.
  done.clear()
  work.length = 0
  for (; now < 1.9; now += .016) rack.at(now)
  const played = notes.filter(n => n.note < 90)
  assert.deepEqual(played.map(n => n.note), [50, 51, 52, 53, 54, 55, 56], 'every note sounds')
  assert.equal(new Set(work.map(n => n.now)).size, 7, 'one in each tick')
  assert.equal(played[0].time, 1)
  assert.ok(played.every((n, i) => n.time >= 1 && n.time < 1.05 && (!i || n.time >= played[i - 1].time)), 'the rest follows quickly')
  assert.deepEqual(notes.filter(n => n.note === 90).map(n => Math.round(n.time * 1000)), Array.from({ length: 16 }, (_, i) => i * 125).filter(ms => ms < 1980))
  rack.close()

  // An export renders on the spot, also a chord right at its start.
  done.clear()
  notes.length = 0
  ctx.startRendering = () => {}
  ctx.currentTime = 0
  const bounce = startRack(song, mix, ctx, 0, -.98, 1)
  for (let now = 0; now < 1; now += 1024 / 48000) { ctx.currentTime = now; bounce.pump(now) }
  assert.deepEqual(notes.filter(n => n.note < 90).map(n => +n.time.toFixed(9)), Array(7).fill(.02))
  bounce.close()
})

test('a last-moment edit queues the exact chord instead of mixing in earlier patches', t => {
  const { work } = renders(t, 25)
  const { song, s, play, heard, closed, ctx, deck } = fixture(t)
  deck.recalls = true
  s.clock(120, 16)
  chord(s, 9, 50, 7)
  const turn = start0 => {
    const { patch } = fresh('stackshack')
    song.setConstellation({ stackshack: slot('stackshack', { channel: 1, patch: { ...patch, start0 } }) })
  }
  turn(0)
  const rack = play(0, 0, Infinity)
  let now = 0
  const until = (end, edited) => {
    for (; now < end; now += .016, edited = false) { ctx.currentTime = now; rack.pump(now, edited) }
  }
  // Keep turning while the chord is on its way, first before it was ever heard.
  for (const [at, ...starts] of [[.9, 5, 10], [2.9, 20, 30, 40]]) {
    until(at)
    for (const start of starts) { turn(start); until(now + .032, true) }
  }
  until(5.5)
  const laps = [1, 3, 5].map(time => heard().filter(n => Math.abs(n.time - time) < .5))
  for (const [i, lap] of laps.entries()) {
    const due = 1 + 2 * i
    assert.deepEqual(lap.map(n => n.note).sort(), [50, 51, 52, 53, 54, 55, 56], 'every note sounds once')
    assert.deepEqual([...new Set(lap.map(n => n.start))], [i === 0 ? 10 : 40], 'only the last edit before the strike')
    assert.ok(lap.every(n => n.time >= due - 1e-8 && n.time < due + .13), 'within eight scheduler ticks')
    if (i < 2) assert.ok(lap.some(n => n.time > due + 1e-8), 'cold notes wait for their own render')
    else for (const note of lap) near(note.time, due)
  }
  const late = work.filter(n => n.now > .8)
  assert.equal(new Set(late.map(n => n.now)).size, late.length, 'one render in a tick')
  assert.deepEqual(closed, [])
  rack.close()
})

test('a warm repeat supersedes its cold predecessor without dropping another key', t => {
  const { work } = renders(t, 25)
  const { ctx, node, heard } = fixture(t)
  const rack = createRack(ctx, { Synth: node() })
  t.after(() => rack.stop())
  const { patch } = fresh('stackshack')
  const pulse = (step, start0, keys) => {
    ctx.currentTime = step / 8
    const channels = new Map([[1, keys.map(note => ({ at: step, note, velocity: 100 }))]])
    const state = { stackshack: slot('stackshack', { channel: 1, patch: { ...patch, start0 } }) }
    rack.update(state, step, 110, 120, { channels, length: 16 })
    rack.pulse(step, ctx.currentTime, .125, 110)
  }
  pulse(0, 0, [60])
  rack.limit({ take: () => false })
  pulse(1, 20, [60, 61])
  assert.equal(heard().length, 1, 'the earlier patch cannot satisfy a cold attack')
  pulse(2, 0, [60])
  assert.equal(work.length, 1, 'a cache hit needs no extra budget')
  rack.limit({ take: () => true })
  rack.resume()
  assert.deepEqual(heard().map(n => [n.note, n.start, n.step]), [[60, 0, 0], [60, 0, 2], [61, 20, 1]])
})

test('a chord keeps all its notes on a slow machine, through edits while they wait', t => {
  const { done } = renders(t, 25)
  const { song, s, play, heard, deck, ctx } = fixture(t)
  deck.recalls = true
  s.clock(120, 16)
  chord(s, 9, 50, 7)
  const { patch } = fresh('stackshack')
  const turn = start0 => song.setConstellation({ stackshack: slot('stackshack', { channel: 1, patch: { ...patch, start0 } }) })
  turn(0)
  const rack = play(0, 0, Infinity)
  let now = 0
  for (; now < .9; now += .016) rack.at(now)
  // No strike is left, and there is time for one in each tick. Every tick is
  // followed by a turn of the dial, before the clock moves on.
  done.clear()
  for (now = .93; now < 1.95; now += .1) {
    rack.at(now)
    const ready = done.size
    turn(Math.round(now * 10))
    rack.pump(ctx.currentTime, true)
    assert.equal(done.size, ready, 'the turn itself renders nothing')
  }
  const late = heard()
  assert.deepEqual(late.map(n => n.note), [50, 51, 52, 53, 54, 55, 56], 'each of them sounds once')
  assert.ok(late.every((n, i) => n.time > .99 + .1 * i - .1), 'one at a time')
  assert.ok(late.at(-1).time > 1.4, 'however long that takes')
  // Its key comes again before a note had its turn. Only the new one plays.
  const before = heard().length
  for (; now < 2.9; now += .016) rack.at(now)
  s.setStep(1, 10, { note: 56, velocity: 100 })
  s.setStep(1, 11, { note: 56, velocity: 100 })
  done.clear()
  turn(77)
  rack.pump(ctx.currentTime, true)
  for (now = 2.95; now < 4.9; now += .15) rack.at(now)
  const again = heard().slice(before).filter(n => n.time < 4.9)
  assert.deepEqual(again.map(n => n.note).sort(), [50, 51, 52, 53, 54, 55, 56], 'the last key once, not three times at once')
  song.setConstellation({})
  rack.at(now)
  rack.close()
})

test('rack recovery expires each attack inside the step that crosses the cutoff', t => {
  for (const [now, expected] of [[1.03, [60, 67]], [1.55, [67]], [1.59375, []], [1.60, []]]) {
    renders(t, 25)
    const { song, s, mix, ctx, deck, heard } = fixture(t)
    deck.recalls = true
    s.clock(120, 16)
    song.tune({ audioSwing: 0 })
    s.setNotes(1, { length: 16, notes: [
      { at: 8, length: 0.125, note: 60, velocity: 100 },
      { at: 8.75, length: 0.125, note: 67, velocity: 100 },
    ] })
    song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
    const rack = startRack(song, mix, ctx, 0, 0, Infinity, Infinity, undefined, 0.08)
    try {
      const advance = time => { ctx.currentTime = time; rack.pump(time) }
      for (let i = 1; i <= 50; i++) advance(i * .016)
      assert.equal(heard().length, 0)
      for (let i = 0; i <= 16; i++) advance(now + i * .016)
      assert.deepEqual(heard().map(call => call.note), expected, 'resume at ' + now)
    } finally { rack.close() }
  }
})

test('a chord that comes while the page is stuck still plays, once', t => {
  for (const [end, edited, count] of [[1.3, false, 7], [1.3, true, 7], [1.01, true, 7], [1.7, false, 0], [62.3, false, 0]]) {
    const { done } = renders(t, 25)
    const { song, s, play, heard, deck, ctx } = fixture(t)
    deck.recalls = true
    s.clock(120, 16)
    chord(s, 9, 50, 7)
    s.setStep(8, 9, { note: 90, velocity: 100 })
    const { patch } = fresh('stackshack')
    const turn = start0 => song.setConstellation({
      trailglass: slot('trailglass', { channel: 8 }),
      stackshack: slot('stackshack', { channel: 1, patch: { ...patch, start0 } }),
    })
    turn(0)
    const rack = play(0, 0, Infinity)
    for (let now = 0; now < .9; now += .016) rack.at(now)
    // Nothing runs from here until after the chord. A turn of the dial can come first.
    ctx.currentTime = end
    if (edited) turn(20)
    rack.pump(end, edited)
    for (let now = end; now < end + .3; now += .016) rack.at(now)
    const late = heard().filter(n => n.time < end + .2)
    assert.deepEqual(late.filter(n => n.note < 90).map(n => n.note).sort(), [50, 51, 52, 53, 54, 55, 56].slice(0, count), end + ' ' + edited)
    assert.ok(late.every(n => n.note === 90 || n.time > end - 1e-6), 'none of them before its time')
    assert.ok(late.every(n => n.note === 90 || n.start === (edited ? 20 : 0)), 'recovery must use the chosen patch')
    assert.equal(late.filter(n => n.note === 90).length, 0, 'other devices keep to the beat')
    rack.close()
    done.clear()
  }
  // A start after the chord is no reason to play it.
  renders(t, 25)
  const { song, s, play, heard } = fixture(t)
  s.clock(120, 16)
  chord(s, 9, 50, 7)
  song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
  const rack = play(.1, -1, Infinity)
  for (let now = 0; now < .5; now += .016) rack.at(now)
  assert.deepEqual(heard(), [])
})

test('Play renders the first notes before its clock starts, silently, and Stop ends that', async t => {
  for (const cancel of [false, true]) {
    const { work, wait } = renders(t, 25)
    const { song, s, ctx, notes, transport } = live(t)
    const windows = []
    song.audio.playbackWindow = start => { windows.push([start, work.length]) }
    s.clock(120, 16)
    chord(s, 1, 50, 7)
    song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
    const playing = transport.play()
    const turn = async () => {
      for (let i = 0; i < 10; i++) await Promise.resolve()
      t.mock.timers.tick(0)
      for (let i = 0; i < 10; i++) await Promise.resolve()
    }
    await turn()
    assert.equal(transport.starting, true)
    ctx.currentTime += 61
    assert.deepEqual(windows.map(([start]) => start), [undefined], 'no timed opening while rendering')
    if (cancel) transport.stop()
    for (let i = 0; i < 8; i++) await turn()
    await playing
    if (cancel) {
      assert.ok(work.length < 7 && notes.length === 0 && !transport.playing && !transport.starting)
    } else {
      assert.equal(transport.playing, true, transport.error)
      assert.equal(work.length, 7)
      near(windows.at(-1)[0], ctx.currentTime + .055)
      assert.equal(windows.at(-1)[1], 7, 'the clock starts after the last one')
      assert.deepEqual(notes.map(n => n.time), Array(7).fill(windows.at(-1)[0]))
      ctx.currentTime += .1
      t.mock.timers.tick(100)
      // Nothing is left to render, so a seek starts at once.
      transport.seek(0)
      for (let i = 0; i < 10; i++) await Promise.resolve()
      assert.equal(transport.playing, true)
      assert.equal(work.length, 7)
    }
    transport.stop()
    wait(1)
    t.mock.timers.reset()
    t.mock.restoreAll()
  }
})

test('Play waits about a second at most', async t => {
  const { work } = renders(t, 150)
  const { song, s, transport } = live(t)
  s.clock(120, 16)
  chord(s, 1, 40, 14)
  song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
  const playing = transport.play()
  for (let i = 0; i < 40; i++) {
    for (let k = 0; k < 10; k++) await Promise.resolve()
    t.mock.timers.tick(0)
  }
  await playing
  assert.equal(transport.playing, true)
  assert.ok(work.length >= 7 && work.length <= 9, work.length + ' notes')
  transport.stop()
})

test('an end inside a step leaves notes in charge of the dials they modulate', t => {
  const { song, s, play, ctx, node } = fixture(t)
  let told = []
  const dials = { bentreed: ['drive'], highmist: ['mod', 'damp'], chophouse: ['smooth'] }
  for (const [id, keys] of Object.entries(dials))
    t.mock.method(devices[id], 'create', () => {
      const write = (at, patch) => told.push({ at, id, values: keys.map(key => patch[key]) })
      return {
        input: node(),
        update(patch) { write(ctx.currentTime, patch) },
        pulse(patch, { time }) { write(time, patch) },
        close() {},
      }
    })
  const { patch } = fresh('cascade8')
  const saved = Object.fromEntries(Object.keys(dials).map((id, index) => [id, slot(id, { strip: 'Drums', index })]))
  song.setConstellation({
    ...saved,
    cascade8: slot('cascade8', {
      channel: 5, level: 90, patch: { ...patch, noteSource: 1 },
      destinations: ['bentreed/drive', 'chophouse/smooth', 'highmist/mod', 'highmist/damp'],
    }),
  })
  s.setStep(5, 1, { note: 60, velocity: 100 })
  const run = (stop, mute) => {
    told = []
    ctx.currentTime = 0
    const rack = play(0, 0, stop)
    rack.muteAt(mute)
    for (let i = 1; i * 1024 / 48000 < 1.5; i++) rack.at(i * 1024 / 48000)
    rack.close()
    return told
  }
  // A whole pass of 7 steps at 102 BPM adds up to a hair less than its last step.
  for (const [tempo, length, end] of [[144, 16, 1.2], [144, 16, 1.4], [102, 7]]) {
    s.clock(tempo, length)
    const stop = end ?? s.seconds
    const before = list => list.filter(({ at }) => at < stop - 1e-6)
    const free = before(run(Infinity))
    for (const [id, keys] of Object.entries(dials))
      assert.ok(free.some(call => call.id === id && call.values.some((v, i) => v !== saved[id].patch[keys[i]])), id + ' is modulated')
    assert.deepEqual(before(run(stop)), free, `export, ${tempo} BPM, stops at ${stop}`)
    assert.deepEqual(before(run(Infinity, stop)), free, `program change, ${tempo} BPM, at ${stop}`)
  }
})

test('Silo and the reel forget a deleted future hit but keep the Ram that played', t => {
  function capture(lane, mode) {
    const { song, s, ctx, play, players } = fixture(t)
    s.clock(120, 16)
    const kit = slot('slatequarry', { level: 100 })
    Object.assign(kit.patch, { voiceKit: 0, reel: 1, room: 100, shape4: 20, tone4: 0, pitch4: 0, decay4: 11 })
    for (let i = 0; i < 5; i++) for (let step = 0; step < 16; step++) {
      const on = i === 0 && (step === 0 || (step === 1 && mode !== 'absent')) || i === lane && step === 2
      kit.patch[cellKey(i, step)] = packCell({ ...emptyCell, on: Number(on), power: step === 0 ? 40 : 90 })
    }
    song.setConstellation({ slatequarry: kit })
    place(song, 'slatequarry', 4)
    song.routeAudio(4, 'Bells')
    const rack = play(0, 0, .45)
    rack.at(.03)
    rack.at(.065)
    if (mode === 'delete') {
      const edit = structuredClone(song.constellation)
      edit.slatequarry.patch[cellKey(0, 1)] = packCell(emptyCell)
      song.setConstellation(edit)
      ctx.currentTime = .085
      rack.pump(.085, true)
      assert.ok(players[1].stopped < players[1].time)
    }
    for (let i = 10; i < 40; i += 2) rack.at(i / 100)
    assert.equal(players[0].stopped, undefined)
    const capture = players.at(-1)
    near(capture.time, .25)
    const samples = capture.buffer.getChannelData(0)
    assert.ok(samples.some(Boolean))
    return samples
  }
  for (const lane of [4, 3]) {
    const original = capture(lane, 'absent'), both = capture(lane, 'both')
    assert.ok(original.some((x, i) => x !== both[i]))
    const edited = capture(lane, 'delete')
    assert.equal(edited.length, original.length)
    assert.ok(edited.every((x, i) => x === original[i]), 'stale samples on lane ' + lane)
  }
})

test('the first score edit protects outgoing attacks before worker setup can block', async t => {
  const { song, s, ctx, deck, heard, start, until, transport } = live(t)
  deck.recalls = true
  slowSynth(song, ctx)
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(60)
  const regular = transport.buffering.scheduledUntil
  assert.deepEqual(heard().map(n => n.note), [51])
  s.setStep(1, 2, { note: 92 })
  s.setStep(1, 3, { note: 93 })
  // The edit timer has not fired. Only the old score can play during a stall.
  assert.deepEqual(heard().map(n => n.note), [51, 52, 53])
  assert.equal(transport.buffering.scheduledUntil, regular)
  ctx.currentTime = .19
  transport.rack.pump(.21, true, 'handover')
  ctx.currentTime = .25
  transport.rack.pump(.25)
  assert.deepEqual(heard().filter(n => n.time < .4).map(n => n.note), [51, 52, 93])
  near(heard()[1].time, .18)
  near(heard()[2].time, .305)
})

test('repeated early pulses keep each reservation through the regular pulse', t => {
  const { ctx, node, heard, deck } = fixture(t)
  deck.recalls = true
  const rack = createRack(ctx, { Synth: node() })
  t.after(() => rack.stop())
  const channels = new Map([[1, [{ at: 1, note: 60, velocity: 100 }]]])
  rack.update({ trailglass: slot('trailglass', { channel: 1 }) }, 0, 110, 120, { channels, length: 16 })
  for (const early of [true, true, false]) rack.pulse(1, .125, .125, 110, { count: 1 }, early)
  assert.deepEqual(heard().map(n => n.note), [60])
})

test('Facets keeps each MIDI attack once across a blocked render and an edited handover', t => {
  const { song, s, ctx, play, deck } = fixture(t)
  deck.recalls = true
  let notes = []
  t.mock.method(devices.facets, 'create', () => ({
    update() {},
    trigger(_patch, { time }, note) { notes.push({ time, note, when: ctx.currentTime }) },
    recall(at) { notes = notes.filter(n => n.time < at - 1e-9) },
    pulse() { assert.fail('no pattern on a MIDI channel') },
    close() {},
  }))
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  song.setConstellation({ facets: slot('facets', { channel: 1 }), trailglass: slot('trailglass', { channel: 1 }) })
  const rack = play(.055, .055, 2.055)
  rack.at(.06)
  const inserts = t.mock.method(song.inserts.clock(ctx), 'pulse')
  rack.beforeRender()
  assert.equal(inserts.mock.callCount(), 0, 'the stream must not advance the insert clock')
  s.setStep(1, 7, { note: 90 })
  ctx.currentTime = .68
  rack.pump(.696, true, 'handover')
  for (let ms = 700; ms <= 2020; ms += 16) rack.at(ms / 1000)
  assert.deepEqual(notes.map(n => n.note), Array.from({ length: 16 }, (_, i) => i === 6 ? 90 : 51 + i))
  notes.forEach(({ time, when }, i) => {
    near(time, .055 + i * .125)
    assert.ok(when <= time + 1e-9)
  })
})

test('waiting for workers rechecks each edit once while the committed rack keeps its attacks', t => {
  const f = fixture(t)
  const { song, s, ctx, play, heard, deck } = f
  deck.recalls = true
  const { calls } = observe(t, f, 'facets')
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  song.setConstellation({ facets: slot('facets'), trailglass: slot('trailglass', { channel: 1 }) })
  const rack = play(.055, .055, 2.055)
  rack.at(.06)
  rack.beforeRender()
  const refill = t.mock.method(song.inserts.clock(ctx), 'refill')
  const reserved = heard()[4]
  const wait = (now, edited = false) => {
    ctx.currentTime = now
    rack.pump(now, edited, { recallAt: Infinity })
    assert.equal(heard()[4], reserved)
  }
  s.setStep(1, 5, { note: 90 })
  for (const now of [.07, .08, .10, .12]) wait(now)
  assert.equal(refill.mock.callCount(), 1)
  s.setStep(1, 5, { note: 91 })
  for (const now of [.14, .16, .18]) wait(now)
  assert.equal(refill.mock.callCount(), 2)
  wait(.20, true)
  assert.equal(refill.mock.callCount(), 3)
  rack.pump(.22, true, 'handover')
  assert.equal(refill.mock.callCount(), 4)
  assert.ok(reserved.recalled !== undefined)
  for (let ms = 220; ms <= 650; ms += 16) rack.at(ms / 1000)
  assert.deepEqual(heard().slice(0, 5).map(n => n.note), [51, 52, 53, 54, 91])
  assert.deepEqual(calls.map(c => c.step), [0, 1, 2, 3, 4, 5])
})

test('a mixed rack keeps the original reserve through pending ticks, then withdraws it at the cut', t => {
  const f = fixture(t)
  const { song, s, ctx, play, heard, deck } = f
  deck.recalls = true
  const { calls } = observe(t, f, 'facets')
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  song.setConstellation({ facets: slot('facets'), trailglass: slot('trailglass', { channel: 1 }) })
  const rack = play(.055, .055, 2.055)
  rack.at(.06)
  rack.beforeRender()
  assert.equal(heard().length, 16)
  assert.deepEqual(calls.map(c => c.step), [0], 'stream still on its short clock')
  const reserved = heard()[4]
  s.setStep(1, 5, { note: 90 })
  for (const now of [.07, .08, .15, .17]) {
    ctx.currentTime = now
    rack.pump(now, true, { recallAt: Infinity })
    assert.equal(heard()[4], reserved, 'no recall and replay on a pending edit')
  }
  rack.pump(.19, true, 'handover')
  assert.ok(reserved.recalled !== undefined)
  for (let ms = 190; ms <= 650; ms += 16) rack.at(ms / 1000)
  assert.deepEqual(heard().slice(0, 5).map(n => n.note), [51, 52, 53, 54, 90])
  assert.deepEqual(calls.map(c => c.step), [0, 1, 2, 3, 4, 5])
})

test('a second stall can cross a regular pulse without losing or doubling a retractable key', t => {
  const f = fixture(t)
  const { song, s, play, heard, deck } = f
  deck.recalls = true
  const { calls } = observe(t, f, 'facets')
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  song.setConstellation({ facets: slot('facets'), trailglass: slot('trailglass', { channel: 1 }) })
  const rack = play(.055, .055, 2.055)
  rack.at(.03)
  rack.at(.16)
  assert.deepEqual(heard().map(n => n.note), [51, 52, 53])
  assert.deepEqual(calls.map(c => c.step), [0, 1])
  rack.at(.32)
  rack.at(.34)
  rack.at(.36)
  assert.deepEqual(heard().map(n => n.note), [51, 52, 53, 54, 55])
  assert.deepEqual(calls.map(c => c.step), [0, 1, 3])
})

test('a 512 frame output coalesces rapid note changes before the same 16 ms install lead', async t => {
  const { song, s, ctx, start, until, transport, heard } = live(t)
  ctx.baseLatency = 512 / 48000
  s.clock(120, 16)
  s.setStep(1, 2, { note: 61, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
  await start()
  until(80)
  s.setStep(1, 2, { note: 62 })
  until(82)
  s.setStep(1, 2, { note: 63 })
  until(84)
  near(transport.stopVoice.change, .100)
  until(200)
  assert.deepEqual(heard().map(n => n.note), [63])
  assert.equal(transport.buffering.backend, 'wasm')
  assert.ok(transport.buffering.scheduledUntil > ctx.currentTime)
  transport.stop()
  assert.equal(transport.buffering.scheduledUntil, 0)
})

test('recalling a future score attack leaves a pending Trail Glass panel strike intact', t => {
  const { ctx, players, node } = fixture(t, 'trailglass')
  // Other fixture instances replace the device factory with an observer.
  const glass = createTrailGlass(ctx, node())
  t.after(() => glass.close())
  const { patch } = slot('trailglass')
  glass.update(patch, 165, 120)
  glass.noteOn(patch, 60, 100, { step: 2, time: .25, seconds: .125, root: 165 }, .1)
  glass.update({ ...patch, ...strikeKey(patch, 61) }, 165, 120)
  assert.equal(players.length, 2)
  glass.recall(0)
  assert.equal(players[0].stopped, 0)
  assert.equal(players[1].time, .005)
  assert.equal(players[1].stopped, undefined)
})

for (const edit of ['recall', 'loop change', 'tempo change']) {
  test('a failed live ' + edit + ' render pauses once and cannot retry on every tick', async t => {
    const { s, transport, start, until } = live(t)
    s.clock(120, 16)
    const patch = generatorDefaults(generators.onedrop)
    const choose = change => s.setGenerator(1, {
      active: null, stages: [{ id: 'onedrop', after: 0 }], patches: { onedrop: { ...patch, ...change } },
    })
    choose({})
    await start()
    until(80)
    if (edit === 'recall') {
      // Let the immediate edit finish before the lookahead reaches the next bar.
      choose({ cue: 2, armed: .2, boundary: 16 })
      until(500)
      assert.equal(s.recallQueued, true)
    }
    let attempts = 0
    t.mock.method(transport, 'renderFrom', () => {
      attempts++
      throw Error('voice render stopped')
    })
    if (edit === 'loop change') {
      // An unrendered edit prevents reuse of the old full-song render.
      s.setStep(1, 2, { note: 62, velocity: 80 })
      transport.setLoopRange({ start: 0, length: 8 })
    } else if (edit === 'tempo change') s.clock(125, 16)
    until(2500)
    assert.equal(attempts, 1)
    assert.equal(transport.playing, false)
    assert.equal(transport.error, 'voice render stopped')
  })
}

test('adding a stream cannot inherit the render reserve', t => {
  const f = fixture(t)
  const { song, s, ctx, play, heard } = f
  const { calls } = observe(t, f, 'facets')
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  const trailglass = slot('trailglass', { channel: 1 })
  song.setConstellation({ trailglass })
  const rack = play(.055, .055, 2.055)
  rack.at(.060)
  rack.beforeRender()
  assert.equal(heard().length, 16, 'the outgoing score has full render coverage')
  song.setConstellation({ trailglass, facets: slot('facets', { channel: 0 }) })
  ctx.currentTime = .070
  rack.pump(.070, true, { recallAt: Infinity })
  const early = calls.map(c => c.step)
  // The first available pattern beat is at .180. Even the handover
  // plus the regular 80 ms is earlier. The .110 tick should book it once.
  rack.pump(.090, true, 'handover')
  rack.at(.110)
  assert.deepEqual({ early, sent: calls.map(c => c.step) }, { early: [], sent: [1] })
})

for (const extra of [false, true]) {
  test('Ding Dong Dam tap survives an adaptive MIDI reservation ' + extra, t => {
    const { song, s, ctx, play, node } = fixture(t)
    // Exercise the actual bell, including its 8-note voice pool.
    const oscillators = []
    ctx.createChannelMerger = node
    ctx.createOscillator = () => {
      const osc = Object.assign(node(), {
        frequency: node().gain, detune: node().gain,
        start(t) { this.startAt = t },
        stop(t = ctx.currentTime) { this.stopAt = t },
      })
      oscillators.push(osc)
      return osc
    }
    s.clock(120, 16)
    if (extra) s.setStep(1, 3, { note: 60, velocity: 100 })
    const bell = slot('floodbell', { channel: 1 })
    const change = tap => song.setConstellation({
      floodbell: { ...bell, patch: { ...bell.patch, harmonic: 5, tap } },
    })
    change(0)
    const rack = play(.055, .055, 2.055)
    rack.at(.030)
    rack.at(.160)
    // 130 ms unexpected gap. Regular frontier .240, reversible .338.
    // A single-pair patch has two oscillators on each side.
    const alive = ms => oscillators.filter(o =>
      Math.round(o.startAt * 1000) === ms && o.stopAt > o.startAt
    ).length
    assert.equal(alive(305), extra ? 4 : 0)
    ctx.currentTime = .161
    change(1)
    rack.pump(ctx.currentTime, true)
    assert.equal(alive(305), extra ? 4 : 0, 'exactly one queued MIDI bell, if present')
    assert.equal(alive(161), 4, 'the user strike cannot be stopped at its own onset')
    rack.close()
    assert.equal(alive(161), 0)
    assert.equal(alive(305), 0)
  })
}

for (const warn of [.304, .324]) {
  test('announced render after a prior gap at ' + warn, t => {
    const f = fixture(t)
    const { song, s, ctx, play, heard } = f
    const { calls } = observe(t, f, 'facets')
    s.clock(120, 16)
    for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), facets: slot('facets') })
    const rack = play(.055, .055, 2.055)
    rack.at(.060)
    ctx.currentTime = warn
    // The warning is delivered before the scheduler can pump again.
    // Both cases still have time to book .430, .555 and .680.
    rack.beforeRender()
    const covered = () => heard().filter(n => n.step >= 3 && n.step <= 5)
      .map(n => Math.round(n.time * 1000))
    const protectedBeforeStall = covered()
    assert.deepEqual(calls.map(c => c.step), [0], 'the regular stream must not speculate')
    rack.at(.699)
    assert.deepEqual(protectedBeforeStall, [430, 555, 680])
    assert.deepEqual(covered(), protectedBeforeStall, 'no catch-up duplicates')
  })
}

test('pause revokes the entire queue and a new Play owns the next note', async t => {
  const f = live(t)
  const { song, s, ctx, deck, notes, heard, transport, start, until } = f
  observe(t, f, 'facets')
  s.clock(120, 16)
  for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
  song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), facets: slot('facets') })
  deck.name = 'old'
  await start()
  until(60)
  const previous = transport.rack
  previous.beforeRender()
  const future = notes.filter(n => n.time > ctx.currentTime)
  assert.ok(future.length >= 15)
  assert.ok(transport.buffering.reservedUntil > transport.buffering.scheduledUntil)
  transport.pause()
  assert.ok(future.every(n => n.recalled !== undefined))
  const { scheduledUntil, reservedUntil, reversibleSeconds, lateRefills } = transport.buffering
  assert.deepEqual([scheduledUntil, reservedUntil, reversibleSeconds, lateRefills], [0, 0, 0, 0])
  const size = notes.length
  previous.pump(.7)
  previous.beforeRender()
  assert.equal(notes.length, size)
  deck.name = 'new'
  await start()
  until(260)
  assert.deepEqual(heard().filter(n => n.note === 52).map(n => n.deck), ['new'])
  transport.stop()
})

for (const editing of [false, true]) {
  test('consecutive stalls while a score reply is pending ' + editing, t => {
    const f = fixture(t)
    const { song, s, ctx, play, heard } = f
    const { calls } = observe(t, f, 'facets')
    s.clock(120, 16)
    for (let i = 1; i <= 16; i++) s.setStep(1, i, { note: 50 + i, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }), facets: slot('facets') })
    const rack = play(.055, .055, 2.055)
    rack.at(.030)
    if (editing) {
      s.setStep(1, 3, { note: 90 })
      s.setStep(1, 4, { note: 91 })
    }
    const refill = now => {
      ctx.currentTime = now
      rack.pump(now, false, editing ? { recallAt: Infinity } : undefined)
    }
    // The 130 ms gap should buy 178 ms of cover. Only the old note at
    // .305 can be committed early. Its edited replacement is still pending.
    refill(.160)
    const queued = heard().map(n => n.note)
    refill(.320)
    if (editing) rack.pump(.340, true, 'handover')
    rack.at(.360)
    assert.deepEqual(calls.map(c => c.step), [0, 1, 3], 'no speculation on the stream')
    assert.deepEqual(queued, [51, 52, 53])
    assert.deepEqual(heard().filter(n => n.step <= 3).map(n => n.note), [51, 52, 53, editing ? 91 : 54])
  })
}

for (const [agent, rate, measured, guard] of [
  ['Linux Firefox/153', 48000, 0, true],
  ['Linux Firefox/153', 44100, 0, true],
  ['Linux Firefox/153', 96000, 0, true],
  ['Linux Firefox/153', 48000, 512 / 48000, false],
  ['Linux Chrome/156', 48000, 0, false],
  ['Windows Firefox/153', 48000, 0, false],
]) {
  test(`score handover on ${agent}, ${rate} Hz with ${measured} s base latency`, async t => {
    const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: agent } })
    t.after(() => {
      if (saved) Object.defineProperty(globalThis, 'navigator', saved)
      else delete globalThis.navigator
    })
    const { song, s, ctx, start, until, transport, heard } = live(t)
    ctx.sampleRate = rate
    ctx.baseLatency = measured
    Object.defineProperty(ctx, 'outputLatency', { get() { throw Error('unsafe latency query') } })
    s.clock(120, 16)
    s.setStep(1, 2, { note: 61, velocity: 100 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(80)
    s.setStep(1, 2, { note: 62 })
    until(82)
    s.setStep(1, 2, { note: 63 })
    const prepared = measured ? 84 : 96
    until(prepared)
    near(transport.stopVoice.change, prepared / 1000 + .016 + (guard ? 256 / rate : 0))
    until(200)
    assert.deepEqual(heard().map(n => n.note), [63])
    transport.stop()
  })
}

for (const [onset, delay] of [[180, 20], [430, 20], [430, 6]]) {
  for (const warning of [false, true]) {
    test(`a stalled handover preserves the last outgoing attack at ${onset} plus ${delay} ms, warning ${warning}`, t => {
      const f = fixture(t)
      const { song, s, ctx, play, heard, deck } = f
      deck.recalls = true
      const hits = []
      observe(t, f, 'facets', (_patch, frame, note) => hits.push([note, Math.round(frame.time * 1000)]))
      s.clock(120, 16)
      const step = onset === 180 ? 2 : 4
      s.setStep(1, step, { note: 65, velocity: 100 })
      s.setTrack(3, { channel: 1 })
      s.setStep(3, step, { note: 66, velocity: 100, delayMs: delay })
      song.setConstellation({
        trailglass: slot('trailglass', { channel: 1 }), facets: slot('facets', { channel: 1 }),
      })
      const rack = play(.055, .055, 2.055)
      rack.at(.060)
      if (warning) rack.beforeRender()
      s.setStep(1, step, { note: 85 })
      s.setStep(3, step, { note: 86, delayMs: delay })
      // The page wakes 10 ms before an attack, with handover 6 ms after it.
      // Both voices must play the old first note and only the edited delayed
      // note. A warning can already have booked the reversible voice.
      ctx.currentTime = (onset - 10) / 1000
      rack.pump((onset + 6) / 1000, true, 'handover')
      rack.at((onset + 40) / 1000)
      const expected = [[65, onset], [86, onset + delay]]
      assert.deepEqual(hits, expected)
      assert.deepEqual(heard().map(n => [n.note, Math.round(n.time * 1000)]), expected)
    })
  }
}

test('a handover recovers the notes that were missed, never one the edit put in the past', t => {
  renders(t, 25)
  const { song, s, ctx, play, heard, deck } = fixture(t)
  deck.recalls = true
  s.clock(120, 16)
  s.setStep(1, 10, { note: 60, velocity: 100 })
  song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
  const rack = play(0, 0, Infinity)
  for (let now = 0; now < .8; now += .016) rack.at(now)
  // The page is stuck from here to 1.52 s. The old note at 1.125 s is late but due.
  // The new one at 1.09 s was not in the song when its time came.
  s.setTrack(3, { channel: 1 })
  s.setStep(3, 9, { note: 72, velocity: 100, delayMs: 90 })
  ctx.currentTime = 1.52
  rack.pump(1.536, true, 'handover')
  for (let now = 1.536; now < 1.9; now += .016) rack.at(now)
  assert.deepEqual(heard().map(n => n.note), [60])
})

test('a handover with another swing still recovers a delayed note that was missed', t => {
  renders(t, 25)
  const { song, s, ctx, play, heard, deck } = fixture(t)
  deck.recalls = true
  s.clock(120, 16)
  song.tune({ audioSwing: 0 })
  // Due at 1.05 s, or at 1.07 s if its place inside the step is read with the new swing.
  s.setStep(1, 9, { note: 60, velocity: 100, delayMs: 50 })
  song.setConstellation({ stackshack: slot('stackshack', { channel: 1 }) })
  const rack = play(0, 0, Infinity)
  for (let now = 0; now < .8; now += .016) rack.at(now)
  song.tune({ audioSwing: 40 })
  ctx.currentTime = 1.06
  rack.pump(1.076, true, 'handover')
  for (let now = 1.076; now < 1.4; now += .016) rack.at(now)
  assert.deepEqual(heard().map(n => n.note), [60])
})

test('an instrument added together with a note in the past starts with the next one', t => {
  renders(t, 25)
  const { song, s, ctx, play, heard, deck, node } = fixture(t)
  t.mock.method(devices.highmist, 'create', () => ({ input: node(), update() {}, pulse() {}, close() {} }))
  deck.recalls = true
  s.clock(120, 16)
  // An effect alone keeps the rack running without any plan of notes.
  song.setConstellation({ highmist: slot('highmist', { strip: 'Master' }) })
  const rack = play(0, 0, Infinity)
  for (let now = 0; now < .8; now += .016) rack.at(now)
  s.setStep(1, 9, { note: 72, velocity: 100 })
  s.setStep(1, 14, { note: 60, velocity: 100 })
  song.setConstellation({
    highmist: slot('highmist', { strip: 'Master' }), stackshack: slot('stackshack', { channel: 1 }),
  })
  ctx.currentTime = 1.2
  rack.pump(1.216, true, 'handover')
  for (let now = 1.216; now < 1.9; now += .016) rack.at(now)
  assert.deepEqual(heard().map(n => n.note), [60])
})

for (const rate of [44100, 48000, 96000]) {
  test('an opening pump 24 ms late restores only the remaining sustain at ' + rate, t => {
    sustain(t)
    const { ctx, song, s, play, notes } = fixture(t)
    ctx.sampleRate = rate
    ctx.currentTime = .124
    s.clock(120, 16)
    s.setStep(1, 1, { ...long, note: 60 })
    s.setStep(1, 5, { ...long, note: 62 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    const rack = play(.1, -.3, 10, true)
    for (let now = .124; now < .5; now += .016) rack.at(now)
    assert.deepEqual(notes.map(n => n.note), [60, 62])
    near(notes[0].time, .124)
    near(notes[0].duration, .576)
    near(notes[1].time, .2)
    near(notes[1].duration, 1)
  })
}

/** Glacier Mill without its grains. Like the real one it says which keys are down. */
function mill(t, ctx) {
  const keys = []
  t.mock.method(devices.glaciermill, 'create', () => {
    const own = []
    return {
      update() {}, pulse() {}, stream() {}, close() {},
      trigger(_patch, { time }, note, _velocity, duration) {
        const key = { time, note, duration }
        own.push(key)
        keys.push(key)
      },
      heldKeys: () => new Set(own
        .filter(key => key.time <= ctx.currentTime && key.time + key.duration > ctx.currentTime)
        .map(key => key.note)),
    }
  })
  return keys
}

// A tempo change closes the old rack at 1 s. The new one is ready 24 ms later, at 150 BPM,
// where a sixteenth lasts 0.1 s. `place` is the sixteenth at 1 s, `down` whether the
// old rack still held its first key, and `sounds` the notes with what is left of them.
for (const { name, steps, place, loop, down = false, sounds } of [
  {
    name: 'the next step', place: 3.92, down: true,
    // 62 comes 8 ms after the change. 64 comes with it and is over before the rack is ready.
    steps: [[1, 1, { ...long, note: 60 }], [1, 5, { ...long, note: 62 }], [3, 5, { velocity: 100, gate: 10, note: 64 }]],
    sounds: [[60, .384], [62, .784]],
  },
  {
    name: 'the next step, after power let go of the first key', place: 3.92,
    steps: [[1, 1, { ...long, note: 60 }], [1, 5, { ...long, note: 62 }]],
    sounds: [[62, .784]],
  },
  {
    // The key from before the range comes again with each jump, here 10 ms after the change.
    name: 'the jump of a loop range', place: 7.9, loop: [4, false],
    steps: [[1, 3, { ...long, note: 65, time: 4 }]],
    sounds: [[65, .186]],
  },
  {
    name: 'no step, inside a loop range where power let go of the key', place: 5, loop: [4, false],
    steps: [[1, 3, { ...long, note: 65, time: 4 }]],
    sounds: [],
  },
  {
    // Step 7 comes again on the way back, for the length of that one step.
    name: 'the turn of Ping-Pong', place: 7.9, loop: [4, true],
    steps: [[1, 7, { ...long, note: 67 }]],
    sounds: [[67, .086]],
  },
]) {
  test('a late rack at a tempo change plays the Glacier Mill keys of ' + name, t => {
    const { ctx, song, s, play, mix } = fixture(t)
    const keys = mill(t, ctx)
    s.clock(120, 16)
    s.setTrack(3, { channel: 1 })
    for (const step of steps) s.setStep(...step)
    song.setConstellation({ glaciermill: slot('glaciermill', { channel: 1 }) })
    const old = play(0, 0, 10)
    // Power lets go of a key without a word to the score.
    if (!down) for (const key of keys) key.duration = 0
    s.clock(150, 16)
    old.close()
    const before = keys.length
    ctx.currentTime = 1.024
    const clock = loop && new LoopClock({ start: loop[0], length: 4 }, 16, place, loop[1])
    const rack = startRack(song, mix, ctx, 1, 1 - place / 10, 10, 10, clock, undefined, undefined, true)
    t.after(() => rack.close())
    // Later notes can be booked by now as well.
    const now = keys.slice(before).filter(key => key.time < 1.024 + 1e-9)
    assert.deepEqual(now.map(key => key.note), sounds.map(([note]) => note))
    for (const [i, [, left]] of sounds.entries()) {
      near(now[i].time, 1.024)
      near(now[i].duration, left)
    }
  })
}

for (const slip of [0, .024]) {
  test('a replacement tempo clock keeps the remaining sustain after ' + slip + ' s of setup', async t => {
    sustain(t)
    const { song, s, deck, ctx, heard, until, start, transport } = live(t)
    s.clock(120, 16)
    s.setStep(1, 1, { ...long, note: 60 })
    s.setStep(1, 5, { ...long, note: 62 })
    song.setConstellation({ trailglass: slot('trailglass', { channel: 1 }) })
    await start()
    until(455)
    deck.name = 'new'
    let once = true
    song.update = () => {
      if (once) { once = false; ctx.currentTime += slip }
    }
    s.clock(150, 16)
    near(ctx.currentTime, .455 + slip)
    for (let now = ctx.currentTime; now < .65; now += .016) {
      ctx.currentTime = now
      transport.rack.pump(now)
    }
    const after = heard().filter(n => n.deck === 'new')
    assert.deepEqual(after.map(n => n.note), [60, 62])
    near(after[0].time, .455 + slip)
    near(after[0].duration, .48 - slip)
    near(after[1].time, .535)
    near(after[1].duration, .8)
  })
}

test('a score recall keeps the voice limit of a pending Trail Glass panel strike', t => {
  const { ctx, players, node } = fixture(t, 'trailglass')
  const glass = createTrailGlass(ctx, node())
  t.after(() => glass.close())
  const patch = { ...slot('trailglass').patch, limit1: 1, solo: 1, duration1: 6 }
  glass.update(patch, 165, 120)
  glass.noteOn(patch, patch.key1, 100, { step: 0, time: 0, seconds: .125, root: 165 })
  ctx.currentTime = .1
  glass.update({ ...patch, ...strikeKey(patch, patch.key1) }, 165, 120)
  assert.equal(players.length, 2)
  const cut = players[0].ends
  assert.ok(Math.abs(cut - .119) < 1e-8)
  glass.recall(.1)
  assert.equal(players[0].ends, cut)
  assert.equal(players[1].stopped, undefined)
})

test('a Trail Glass panel strike fits between the sounding note and a booked attack', t => {
  const { ctx, players, node } = fixture(t, 'trailglass')
  const glass = createTrailGlass(ctx, node())
  t.after(() => glass.close())
  const patch = { ...slot('trailglass').patch, limit1: 1, solo: 1, duration1: 6 }
  glass.update(patch, 165, 120)
  for (const time of [0, .3]) glass.noteOn(patch, patch.key1, 100, { step: 0, time, seconds: .125, root: 165 })
  ctx.currentTime = .1
  glass.update({ ...patch, ...strikeKey(patch, patch.key1) }, 165, 120)
  const [old, booked, panel] = players
  near(old.ends, .119)
  near(panel.ends, .314)
  near(booked.ends, 1.05)
  glass.recall(.1)
  near(old.ends, .119)
  near(panel.ends, .855)
  near(booked.stopped, .1)
})

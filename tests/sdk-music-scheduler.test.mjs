import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { MusicDocuments } from '@waterfallmusic/sdk/documents'
      export { MusicTransport } from '@waterfallmusic/sdk/transport'
      export { listeners } from '@waterfallmusic/sdk/midi-routing'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
      export { startRack, readScore } from '@waterfallmusic/sdk/constellation/scheduler'
      export { latestAttack } from '@waterfallmusic/sdk/constellation/bank'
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
  bundle: true, write: false, platform: 'node', format: 'esm',
  footer: { js: '//# sourceURL=music-scheduler.js' },
})
const {
  MusicProject, MusicDocuments, MusicTransport, listeners,
  generators, generatorDefaults, devices, fresh, startRack, readScore, latestAttack,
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
    value: 1, events: [],
    exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {},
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
    createAnalyser: () => Object.assign(node(), { getFloatTimeDomainData() {} }),
    sampleRate: 48000,
    createWaveShaper: node,
    createBiquadFilter: () => Object.assign(node(), { Q: param(), frequency: param() }),
    createBuffer(channels, length) {
      const samples = Array.from({ length: channels }, () => new Float32Array(length))
      return { getChannelData: side => samples[side] }
    },
    createBufferSource() {
      const player = Object.assign(new EventTarget(), node(), {
        start(time) { this.time = time },
        stop(when) {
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
  const deck = { name: '' }
  const sends = bus => nodes.filter(n => n.links.has(strips[bus]))
  for (const id of ['darwin', 'stackshack', 'opalfall']) {
    if (id === real) continue
    t.mock.method(devices[id], 'create', (context, output) => {
      const own = []
      return {
        ...(id === 'opalfall' && { input: node() }),
        update() {},
        trigger(patch, frame, note, velocity) {
          const attack = { ...frame, id, note, velocity, transpose: patch.transpose, deck: deck.name }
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
  const play = (start, origin, stop) => {
    const rack = startRack(song, mix, ctx, start, origin, stop)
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

function observe(t, fixture, id) {
  const calls = [], units = []
  t.mock.method(devices[id], 'create', (_, output) => {
    const unit = {
      output,
      ...(devices[id].capture && { input: fixture.node() }),
      update(patch) { this.patch = patch },
      pulse(patch, frame) { calls.push({ ...frame, patch }) },
      trigger() { assert.fail(`${id} received MIDI`) },
      close() { this.closed = true },
    }
    units.push(unit)
    return unit
  })
  return { calls, units, path: () => signal(fixture, units.at(-1).output) }
}

test('every autonomous instrument follows its owner without hearing or consuming any notes', t => {
  const f = fixture(t)
  const { song, s, play, sends, heard } = f
  const instruments = Object.keys(devices).filter(id => devices[id].kind === 'instrument' && !devices[id].midi)
  const parts = instruments.map(id => observe(t, f, id))
  const rack = Object.fromEntries(instruments.map(id => [id, slot(id, { owner: 4, level: 80 })]))
  s.clock(120, 16)
  s.setRouting(4, { to: 6 })
  s.setChannel(4, { volume: 64, expression: 32, pan: 0 })
  s.setStep(4, 1, { note: 67, velocity: 100 })
  song.routeAudio(4, 'Bells')
  song.setConstellation(rack)
  assert.deepEqual(s.tap(6, 'channel').map(n => n.note), [67])
  assert.deepEqual(listeners(song, 4), [])
  const running = play(.055, .055, 1)
  assert.equal(parts.length, 24)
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
  song.setConstellation({ ...rack, darwin: slot('darwin', { channel: 4 }) })
  s.setStep(4, 5, { note: 72, velocity: 91 })
  running.at(.5)
  assert.equal(sends('Bells').length, 1)
  assert.deepEqual(heard().map(n => [n.note, n.velocity]), [[72, 91]])
  assert.ok(parts.every(part => part.calls.at(-1).step === 4))
})

test('a MIDI receiver and an autonomous layer share mute and apply the fader only once', t => {
  const f = fixture(t)
  const { song, s, play, players } = f
  const part = observe(t, f, 'foreverfalls')
  s.setChannel(4, { volume: 32, expression: 64, pan: 127 })
  s.setStep(4, 1, { note: 64, velocity: 127 })
  song.routeAudio(4, 'Bells')
  song.setConstellation({
    darwin: slot('darwin', { channel: 4 }),
    foreverfalls: slot('foreverfalls', { owner: 4 }),
  })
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

test('unowned slots keep Synth and their exact song data through placement and removal', t => {
  const f = fixture(t)
  const { song, s, play } = f
  const part = observe(t, f, 'foreverfalls')
  const transport = new MusicTransport(song)
  t.after(() => transport.close())
  const docs = new MusicDocuments(song, transport)
  s.setChannel(2, { mute: true, volume: 0, pan: 0 })
  song.routeAudio(2, 'Drone')
  const initial = { foreverfalls: slot('foreverfalls'), headwater: slot('headwater', { source: 'Bells' }) }
  song.setConstellation(initial)
  const before = docs.save()
  assert.equal(before.includes('"owner"'), false)
  const running = play(.055, .055, 1)
  assert.deepEqual(part.path(), { bus: 'Synth', level: .55, pan: 0 })
  song.setConstellation({
    foreverfalls: { ...initial.foreverfalls, owner: 2 },
    headwater: { ...initial.headwater, owner: 2 },
  })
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

test('unplaced hybrid instruments retain the original song rack modulation boundary', t => {
  const f = fixture(t)
  const { song, s, play, heard } = f
  observe(t, f, 'slatequarry')
  t.mock.method(devices.slatequarry, 'modulate', () => 0)
  const hybrid = slot('slatequarry', { level: 100 })
  hybrid.destinations[0] = 'darwin/transpose'
  const darwin = slot('darwin', { channel: 3 })
  s.clock(120, 16)
  s.setStep(3, 1, { note: 60, velocity: 100 })
  s.setStep(3, 2, { note: 64, velocity: 100 })
  song.setConstellation({ darwin, slatequarry: hybrid })
  const running = play(.055, .055, 1)
  running.at(.12)
  assert.deepEqual(heard().map(n => n.transpose), [12, 12])
  song.setConstellation({ darwin, slatequarry: { ...hybrid, owner: 2 } })
  running.at(.14)
  const min = devices.darwin.dials.find(d => d.key === 'transpose').min
  assert.deepEqual(heard().map(n => n.transpose), [12, min])
})

test('only changing the sensing input resamples an already queued attack', t => {
  const { song, s, ctx, node, play, heard, notes } = fixture(t)
  let sample = 0
  ctx.createAnalyser = () => Object.assign(node(), {
    getFloatTimeDomainData(data) { data.fill(sample) },
  })
  t.mock.method(devices.headwater, 'modulate', (_p, _tick, _i, window) => window?.[0])
  const source = slot('headwater', { owner: 6, source: 'Bells', level: 100 })
  source.destinations[0] = 'darwin/transpose'
  const darwin = slot('darwin', { channel: 3 })
  const { min, max } = devices.darwin.dials.find(d => d.key === 'transpose')
  s.clock(120, 16)
  s.setStep(3, 2, { note: 60, velocity: 100 })
  song.setConstellation({ darwin, headwater: source })
  const running = play(.055, .055, 1)
  running.at(.12)
  assert.deepEqual(heard().map(n => n.transpose), [min])
  sample = 1
  song.setConstellation({ darwin, headwater: { ...source, owner: 4 } })
  running.at(.14)
  assert.equal(notes.length, 1)
  assert.deepEqual(heard().map(n => n.transpose), [min])
  song.setConstellation({ darwin, headwater: { ...source, source: 'Drone' } })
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
  const writer = (id, destination, owner, extra) => {
    const part = slot(id, { owner, level: 100, ...extra })
    part.destinations[0] = destination
    return part
  }
  const cascade8 = writer('cascade8', 'darwin/transpose', 16, { channel: 2 })
  cascade8.patch.noteSource = 1
  const calls = []
  for (const id of ['headwater', 'slatequarry', 'facets', 'cascade8'])
    t.mock.method(devices[id], 'modulate', (_, tick, _index, samples, _target, attack) => {
      calls.push({ id, tick, samples, attack })
      return 0
    })
  const rack = {
    foreverfalls: slot('foreverfalls', { owner: 4 }),
    darwin: slot('darwin', { channel: 3 }),
    headwater: writer('headwater', 'foreverfalls/rate', 16, { source: 'Bells' }),
    slatequarry: writer('slatequarry', 'foreverfalls/gain', 6),
    facets: writer('facets', 'foreverfalls/pitch', 7),
    cascade8,
  }
  song.setConstellation(rack)
  const running = play(.055, .055, 1)
  assert.equal(taps.length, 1)
  assert.equal(taps[0].bus, 'Bells')
  assert.equal(taps[0].node.links.size, 1)
  for (const key of ['rate', 'gain', 'pitch'])
    assert.equal(target.calls[0].patch[key], devices.foreverfalls.dials.find(d => d.key === key).min)
  assert.equal(notes[0].transpose, devices.darwin.dials.find(d => d.key === 'transpose').min)
  assert.ok(calls.filter(c => c.id === 'cascade8').every(c => c.attack.note === 57))
  assert.ok(calls.filter(c => c.id === 'headwater').every(c => c.samples.length === 2048))
  assert.equal(quarry.units.length, 1)
  song.setConstellation({ ...rack, headwater: { ...rack.headwater, owner: 8 } })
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
    const capture = slot(id, { owner: 2 })
    capture.patch[id === 'looptavern' ? 'feed' : 'take'] = 1
    assert.ok(devices[id].capture(capture.patch))
    song.routeAudio(2, 'Falls')
    song.setConstellation({ [id]: capture })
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
    assert.ok(taps[0].closed)
    assert.ok(part.units[0].closed)
    song.routeStrip('Bells', 'main')
    song.listenTo('Falls', 'Bells', 'post', 'in')
    rack.at(.1)
    assert.equal(taps.length, 1)
    song.listenTo('Falls', 'Bells', 'post', 'off')
    song.routeStrip('Grains', 'Falls')
    const wet = slot('opalfall', { source: 'Bells' })
    song.setConstellation({ [id]: capture, opalfall: wet })
    rack.at(.12)
    assert.equal(part.path().bus, 'Bells')
    assert.equal(taps.filter(t => t.bus === 'Bells').length, 0)
    song.setConstellation({ [id]: capture, opalfall: { ...wet, source: 'Synth' } })
    rack.at(.14)
    assert.equal(taps.at(-1).bus, 'Synth')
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
  song.setConstellation({ darwin: slot('darwin', { channel: 4 }) })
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
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
  s.clock(120, 1)
  s.setStep(1, 1, { note: 55, velocity: 100, delayMs: 175 })
  const rack = play(0, 0, .29)
  for (let i = 0; i < 19; i++) rack.at(i * .016)
  assert.equal(notes.length, 1)
  near(notes[0].time, .175)
  rack.at(.29)
  rack.close()
  rack.at(.4)
  assert.deepEqual(closed, ['darwin'])
})

test('a seek inside a sixteenth plays only the remaining attacks at the right offset', t => {
  const { song, s, play, notes } = fixture(t)
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
  s.setTrack(2, { channel: 1 })
  s.setStep(1, 1, { note: 72, velocity: 100, delayMs: 84 })
  s.setStep(2, 1, { note: 60, velocity: 100, delayMs: 14 })
  const rack = play(.02, -.04, .08)
  rack.at(.02)
  rack.at(.04)
  assert.deepEqual(notes.map(n => n.note), [72])
  near(notes[0].time, .044)
})

test('parallel returns use private gates, release their taps and avoid mixer feedback', t => {
  const { song, play, strips, taps, sends, closed, pulses } = fixture(t)
  song.setConstellation({ darwin: slot('darwin'), opalfall: slot('opalfall', { source: 'Falls' }) })
  const rack = play(.05, .05, 1.25)
  assert.deepEqual(taps.map(r => [r.bus, r.stage]), [['Falls', 'mixer']])
  assert.deepEqual(pulses.map(p => p.id).sort(), ['darwin', 'opalfall'])
  rack.muteAt(.5)
  for (const bus of ['Synth', 'Grains']) {
    assert.equal(sends(bus).length, 1)
    assert.deepEqual(sends(bus)[0].gain.events, [[0, 0], [.05, 1], [.5, 0]])
    assert.deepEqual(strips[bus].gain.events, [])
  }
  rack.muteAt()
  assert.deepEqual(sends('Grains')[0].gain.events.at(-1), [1.25, 0])
  song.routeStrip('Grains', 'Falls')
  rack.at(.06)
  assert.deepEqual(closed, ['opalfall'])
  assert.ok(taps[0].closed)
  song.setConstellation({})
  rack.at(.08)
  assert.deepEqual(closed, ['opalfall', 'darwin'])
  assert.equal(sends('Grains').length, 0)
  assert.equal(sends('Synth').length, 0)
})

test('a queued generator recall reaches a second bar before the full PX cycle wraps', t => {
  const { song, s, play, notes } = fixture(t)
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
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
  const darwin = slot('darwin', { channel: 4, level: 17 })
  song.setConstellation({ darwin })
  assert.equal(changes, 1)
  assert.deepEqual(heard(4), [63])
  assert.deepEqual(heard(5), [])
  assert.equal(s.routing(4).to, 5)
  assert.deepEqual(listeners(song, 4), [devices.darwin.title])
  assert.deepEqual(song.audioInputs().get('Drone'), ['MIDI 04 · ' + devices.darwin.title])
  song.receive('Wf33', 4)
  song.receiveConstellation('darwin', 9)
  assert.deepEqual(heard(5), [], 'WF-33 is still attached')
  assert.deepEqual(listeners(song, 4), ['WF-33'])
  assert.deepEqual(listeners(song, 9), [devices.darwin.title])
  assert.equal(song.constellation.darwin.level, 17)
  assert.deepEqual(song.constellation.darwin.patch, darwin.patch)
  song.receive('Wf33', 0)
  assert.deepEqual(heard(5), [63])
  song.receiveConstellation('darwin', 0)
  assert.equal(song.constellation.darwin.on, false)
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
    darwin: slot('darwin', { channel: 0 }),
    opalfall: slot('opalfall'),
    tinharp: slot('tinharp', { on: false, channel: 4 }),
  })
  assert.deepEqual(listeners(song, 4), [])
  assert.deepEqual(s.tap(5, 'channel').map(hit => hit.note), [62])
  assert.deepEqual(song.audioInputs().get('Synth'), [devices.darwin.title])
  assert.deepEqual(song.audioInputs().get('Grains'), [devices.opalfall.title])
  const before = song.constellation
  assert.throws(() => song.receiveConstellation('cascade8', 4), RangeError)
  assert.throws(() => song.receiveConstellation('darwin', 17), RangeError)
  assert.equal(song.constellation, before)
  assert.throws(() => song.routeTrigger('darwin', 4), RangeError)
  assert.throws(() => song.routeTrigger('cascade8', 17), RangeError)
  for (const channel of [4, 16, 1, 0]) {
    song.routeTrigger('cascade8', channel)
    const trigger = song.constellation.cascade8
    assert.equal(trigger.channel, channel)
    assert.equal(trigger.on, before.cascade8.on)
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
  song.receiveConstellation('darwin', 4)
  const second = docs.save()
  assert.equal(JSON.parse(second).routing[3].to, 5)
  const check = active => {
    assert.equal(s.routing(4).to, 5)
    assert.equal(s.tap(5, 'channel').length, active ? 0 : 1)
    assert.deepEqual(listeners(song, 4), active ? [devices.darwin.title] : [])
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
  song.receiveConstellation('darwin', 0)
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
      const darwin = slot('darwin', { channel: 1 })
      const rack = { darwin, stackshack: slot('stackshack', { channel: 2 }) }
      if (edit === 'layer') delete rack.stackshack
      song.setConstellation(rack)
      await start()
      until(edit === 'last millisecond' ? 179 : 120)
      assert.deepEqual(notes.filter(n => n.id === 'darwin').map(n => n.note), [51, 61, 70])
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
        darwin.patch.transpose = -12
        song.setConstellation(rack)
      }
      until(280)
      const part = id => heard().filter(n => n.id === id).map(n =>
        [Math.round(n.time * 1000), n.note, n.velocity, n.transpose])
      const transpose = edit === 'patch' || edit === 'last millisecond' ? -12 : 12
      const level = ['volume', 'expression hold', 'sweep'].includes(edit) ? 16 : 79
      assert.deepEqual(part('darwin'), [[55, 51, 79, 12], [180, 61, level, transpose], [200, 70, level, transpose]])
      const other = edit === 'layer' ? [[180, 61], [200, 70]] : [[55, 52], [180, 62]]
      assert.deepEqual(part('stackshack').map(n => n.slice(0, 2)), other)
      assert.equal(notes.filter(n => n.id === 'stackshack').length, 2)
      assert.deepEqual(cuts(notes), [], 'leave previously struck voices ringing')
    })
  }
})

test('removing a receiver takes back future attacks and lets its ringing voice finish', async t => {
  const { song, s, start, until, heard, notes, closed, players } = live(t)
  s.setStep(1, 1, { note: 60, velocity: 100 })
  s.setStep(1, 2, { note: 61, velocity: 100 })
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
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
  assert.deepEqual(closed, ['darwin'])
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
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
  await start()
  until(120)
  s.setChannel(1, { volume: 20 })
  until(200)
  assert.equal(rendered().length, 1)
  assert.equal(rendered()[0].stopped, undefined)
  s.setChannel(2, { volume: 50 })
  until(250)
  assert.equal(rendered().length, 2)
  assert.ok(rendered()[0].stopped >= .2)
})

test('Darwin keeps its sounding buffer when an edit replaces the next two strikes', t => {
  const { song, s, players, play } = fixture(t, 'darwin')
  const darwin = slot('darwin', { channel: 1 })
  song.setConstellation({ darwin })
  s.setStep(1, 1, { note: 60, velocity: 100 })
  s.setStep(1, 2, { note: 61, velocity: 100 })
  s.setTrack(2, { channel: 1 })
  s.setStep(2, 2, { note: 61, velocity: 100 })
  const rack = play(.055, .055, 1)
  rack.at(.12)
  assert.equal(players.length, 3)
  darwin.patch.transpose = -12
  song.setConstellation({ darwin })
  rack.pump(.12, true)
  rack.pump(.12, true)
  assert.deepEqual(players.map(p => p.stopped), [undefined, .12, .12, undefined, undefined])
  assert.deepEqual(players.filter(p => !p.stopped).map(p => p.time), [.055, .18, .18])
  assert.notDeepEqual(players[1].buffer.getChannelData(0).slice(0, 16), players[3].buffer.getChannelData(0).slice(0, 16))
})

test('a queued drum pattern takes a density edit without cutting the preceding pulse', async t => {
  const { song, players, start, until } = live(t)
  const drum = slot('rainradarbox')
  Object.assign(drum.patch, { density: 100, warp: 0, flow: 0, foam: 0 })
  song.setConstellation({ rainradarbox: drum })
  await start()
  until(120)
  const early = players.filter(p => p.time < .12)
  const queued = players.filter(p => p.time >= .12)
  assert.ok(early.length && queued.length)
  drum.patch.density = 0
  song.setConstellation({ rainradarbox: drum })
  until(220)
  assert.ok(early.every(p => p.stopped === undefined))
  assert.ok(queued.every(p => p.stopped === .12))
})

test('mixer moves during playback leave held rack notes alone and reach the next attack', async t => {
  const { song, s, heard, notes, pans, closed, until, start, transport } = live(t)
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100, gate: 100 })
  s.setStep(1, 5, { note: 62, velocity: 100 })
  for (let n = 1; n <= 16; n++) s.setStep(8, n, { note: 40, velocity: 100 })
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }), opalfall: slot('opalfall') })
  await start()
  for (let i = 0; i < 6; i++) {
    until(70 + i * 40)
    // The strip that plays, another strip, and the effect return's own mixer.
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
  assert.deepEqual(closed.sort(), ['darwin', 'opalfall'], 'Stop still ends the rack')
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
      song.setConstellation({ darwin: slot('darwin', { channel: 1 }), stackshack: slot('stackshack', { channel: 2 }) })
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
    song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
    await start()
    until(300)
    song.tune({ audioSwing: 0 })
    until(700)
    assert.deepEqual(times(heard()), [[60, 12, 370]])
  })
  await t.test('device patch under automation', async t => {
    const { song, s, heard, until, start } = live(t)
    s.clock(120, 16)
    s.setStep(1, 2, { note: 60, velocity: 100 })
    s.setPattern(8, { ...s.pattern(8), on: true })
    const darwin = slot('darwin', { channel: 1 })
    song.setConstellation({ darwin })
    await start()
    until(120)
    song.setConstellation({ darwin: { ...darwin, patch: { ...darwin.patch, transpose: -12 } } })
    until(400)
    assert.deepEqual(times(heard()), [[60, -12, 180]])
  })
  await t.test('the note behind a modulator', async t => {
    const { song, s, heard, until, start } = live(t)
    s.clock(120, 16)
    s.setStep(2, 1, { note: 60, velocity: 100 })
    s.setStep(1, 3, { note: 60, velocity: 100 })
    const curve = slot('cascade8', { channel: 2, level: 100 })
    curve.destinations[0] = 'darwin/transpose'
    curve.patch.noteSource = 1
    for (const key of Object.keys(curve.patch)) if (key.startsWith('point0_')) curve.patch[key] = 0
    song.setConstellation({ darwin: slot('darwin', { channel: 1 }), cascade8: curve })
    await start()
    until(245)
    s.setStep(2, 1, { velocity: 0 })
    until(500)
    assert.deepEqual(times(heard()), [[60, 12, 305]])
  })
  await t.test('mute and unmute', async t => {
    const { song, s, heard, until, start } = live(t)
    s.clock(120, 16)
    s.setStep(1, 2, { note: 60, velocity: 100 })
    song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
    await start()
    until(120)
    s.setChannel(1, { mute: true })
    until(136)
    s.setChannel(1, { mute: false })
    until(400)
    assert.deepEqual(times(heard()), [[60, 12, 180]])
  })
})

test('a snapshot plays its downbeat once and the refresh behind it cuts nothing', async t => {
  for (const edited of [false, true]) {
    const { song, s, heard, notes, transport, until, start } = live(t)
    s.clock(120, 16)
    const patch = generatorDefaults(generators.onedrop)
    const choose = change => s.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...change } } })
    choose({})
    song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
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
  song.setConstellation({ darwin: slot('darwin', { channel: 1 }) })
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
  curve.destinations[0] = 'darwin/transpose'
  curve.patch.noteSource = 1
  const rack = (channel, transpose, on) => {
    const darwin = slot('darwin', { channel })
    return { darwin: { ...darwin, patch: { ...darwin.patch, transpose } }, cascade8: { ...curve, on } }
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
  for (let run = 0; run < 40; run++) {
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
      .map(n => [Math.round(n.time * 1e5), n.note, n.transpose].join()).sort()
    assert.deepEqual(list('stay'), list('over'), 'run ' + run)
    for (const n of notes) if (n.cut - n.time < .3) cut[n.deck]++
    stay.close()
    over.close()
  }
  assert.ok(cut.over > 100 && cut.stay * 2 < cut.over, 'fewer notes are cut: ' + JSON.stringify(cut))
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

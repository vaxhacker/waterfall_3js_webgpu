import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { musicSound } from './the-squirts/gear.mjs'
import { prepare } from './the-squirts/rack.mjs'

const { outputFiles: [bundle] } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { roomNetwork } from './src/sim/room-network'
      export { movingRoom } from './src/sim/room-worklet'
      export { reverbInsert } from './src/sim/reverb-insert'
      export { returnStage } from './src/sim/return-stage'
      export { openRenderStops } from './src/sim/audio-nodes'
      export { checkAudioRender } from './src/sim/audio-render'
      export { rooms, reverbPresets, reverbDefaults } from './src/sim/reverb-design'`,
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const {
  roomNetwork, movingRoom, rooms, reverbPresets, reverbInsert, reverbDefaults, returnStage, openRenderStops, checkAudioRender,
} = await import(`data:text/javascript;base64,${Buffer.from(bundle.contents).toString('base64')}`)
// The minified factory must survive a trip to the audio thread on its own.
const make = Function('return (' + roomNetwork.toString() + ')')()
const programs = rooms.filter(room => room.program)
function render({ program, name, seconds }, rate, music, amplitude = .5) {
  const unit = make(rate, { ...reverbPresets[name], program, seconds, denseRoomDiffusion: music })
  const input = new Float32Array(.45 * rate)
  const left = new Float32Array(input.length), right = new Float32Array(input.length)
  input[0] = amplitude
  for (let i = 0; i < input.length; i += 128) unit.process(i / rate, input.subarray(i, i + 128), undefined,
    left.subarray(i, i + 128), right.subarray(i, i + 128))
  return [left, right]
}

test('Tiled landing brings the chamber forward while keeping a longer tail', () => {
  const rate = 48000
  const early = name => {
    const patch = reverbPresets[name]
    const { program } = rooms[patch.audioRoom]
    assert.equal(program, 'chamber')
    const signal = render({ program, name, seconds: patch.audioTail }, rate, true)
    let total = 0, first = 0
    for (const side of signal) for (let i = 0; i < side.length; i++) {
      const energy = side[i] ** 2
      total += energy
      if (i < .08 * rate) first += energy
    }
    return first / total
  }
  const tiled = reverbPresets['Tiled landing']
  assert.ok(tiled.audioTail > reverbPresets['Glass chamber'].audioTail)
  assert.ok(early('Tiled landing') > early('Glass chamber') + .08)
})

test('the room bench follows the host at either rack seed', async () => {
  const rate = 48000, size = 8192
  const impulse = new Float32Array(size)
  impulse[0] = .5
  function renderWet(process) {
    const wet = new Float32Array(size * 2)
    for (let i = 0; i < size; i += 128) process(impulse.subarray(i, i + 128), undefined,
      wet.subarray(i, i + 128), wet.subarray(i + size, i + size + 128), i)
    return wet
  }
  for (const music of [false, true]) {
    const rack = await prepare({ hosted: music ? musicSound : {} })
    assert.equal(rack.banks.room.length, programs.length)
    for (let id = 1; id <= programs.length; id++) {
      const first = rack.stage('room', id, rate, 1973, true)
      const unit = make(rate, { ...first.settings.changes, denseRoomDiffusion: music })
      const expected = renderWet((l, r, a, b, i) => unit.process(i / rate, l, r, a, b))
      assert.ok(expected.some(Boolean))
      assert.deepEqual(renderWet(first.process), expected)
      assert.deepEqual(renderWet(rack.stage('room', id, rate, 0, true).process), expected)
    }
  }
})

const energy = x => x.reduce((sum, v) => sum + v * v, 0)
const total = ([left, right]) => energy(left) + energy(right)
const start = x => x.findIndex(v => v !== 0)

// Fraction of the 10–30 ms window above its local RMS, relative to Gaussian noise.
function density(x, rate) {
  const first = start(x)
  const window = x.subarray(first + .01 * rate, first + .03 * rate)
  const rms = Math.sqrt(energy(window) / window.length)
  return window.reduce((n, v) => n + Number(Math.abs(v) > rms), 0) / (.3173 * window.length)
}

test('Music fills gaps in the first room reflections while preserving arrival and wet energy', () => {
  for (const rate of [44100, 48000, 96000]) for (const room of programs) {
    const sim = render(room, rate), music = render(room, rate, true)
    const label = room.name + ' at ' + rate
    assert.ok(Math.abs(10 * Math.log10(total(music) / total(sim))) < .15, label)
    for (const ear of [0, 1]) {
      assert.equal(start(music[ear]), start(sim[ear]), label)
      const before = density(sim[ear], rate), after = density(music[ear], rate)
      assert.ok(after > before + .10, label + ' ' + before + ' → ' + after)
    }
  }
})

test('quiet sends survive the vintage input grid in Music and silence stays silent', () => {
  for (const room of programs.filter(r => r.program === 'chamber' || r.program === 'dusk')) {
    assert.equal(total(render(room, 48000, true, 0)), 0)
    assert.equal(total(render(room, 48000, false, .0001)), 0)
    const reference = total(render(room, 48000, true)) / .5 ** 2
    for (const peak of [.001, .0001, .00001]) {
      const gain = total(render(room, 48000, true, peak)) / peak ** 2
      assert.ok(Math.abs(10 * Math.log10(gain / reference)) < .25, room.name)
    }
  }
})

test('a retired room error leaves its replacement live and an active error restores the impulse', async t => {
  const node = () => ({ connect: next => next, disconnect() {} })
  const marker = { ...node(), offset: {}, start() {}, stop(at) { this.at = at } }
  const ctx = {
    currentTime: 0, sampleRate: 48000, audioWorklet: { async addModule() {} },
    createConstantSource: () => marker,
  }
  const set = (param, value) => { param.value = value }
  const nodes = { ctx, gain: value => ({ ...node(), gain: { value } }), set, initialize: set }
  const units = [], stop = new AbortController()
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    stop.abort()
    if (previous === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = previous
  })
  globalThis.AudioWorkletNode = class extends EventTarget {
    closed = false
    port = { postMessage() {}, close: () => { this.closed = true } }
    constructor() {
      super()
      this.addEventListener('processorerror', event => this.onprocessorerror?.(event))
      units.push(this)
    }
    connect(level) { return level }
    disconnect() {}
  }
  const impulse = nodes.gain(1)
  const update = movingRoom(nodes, node(), node(), impulse, stop.signal)
  await update(reverbPresets['Wandering hall'], 'wander', 4.8, 1)
  ctx.currentTime = .1
  update({}, undefined, 0, 0)
  // Finish the scheduled fade before opening another voice on the same insert.
  ctx.currentTime = marker.at
  marker.onended()
  await update(reverbPresets['Silk plate'], 'silk', 2.3, 1)
  assert.equal(units.length, 2)
  const [retired, current] = units
  assert.equal(retired.closed, true)
  retired.dispatchEvent(new Event('processorerror'))
  assert.equal(current.closed, false)
  assert.equal(impulse.gain.value, 0)
  current.dispatchEvent(new Event('processorerror'))
  assert.equal(current.closed, true)
  assert.equal(impulse.gain.value, 1)
})

function insertGraph(t, onProcessorFailure, fixedReturn) {
  const ctx = { currentTime: 0, sampleRate: 48000 }
  // A suspended OfflineAudioContext can advance faster than the wall clock.
  const previous = globalThis.window
  globalThis.window = { setTimeout() {} }
  t.after(() => {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
  })
  const param = () => ({ value: 0, setTargetAtTime(value) { this.value = value } })
  const node = () => ({
    context: ctx, gain: param(), offset: param(), frequency: param(), Q: param(), delayTime: param(),
    connect(next) { return next }, disconnect() {}, addEventListener() {}, start() {}, stop() {},
  })
  for (const kind of ['ConstantSource', 'Delay', 'Gain', 'BiquadFilter', 'Oscillator', 'ChannelSplitter', 'ChannelMerger'])
    ctx[`create${kind}`] = node
  const installed = []
  ctx.createConvolver = () => Object.defineProperty(node(), 'buffer', { set(ir) { if (ir) installed.push(ir.id) } })
  const mock = (id, length = 1000) => ({
    id, length, sampleRate: 48000, numberOfChannels: 2, duration: length / 48000,
    getChannelData: () => new Float32Array(length),
  })
  ctx.createBuffer = (_channels, length) => mock(length, length)
  const library = { gorge: mock('gorge'), rooms: new Map(), read: async id => mock(id), onProcessorFailure }
  const unit = fixedReturn ? returnStage(fixedReturn, node(), node(), library) : reverbInsert(node(), library)
  t.after(() => unit.close())
  return { unit, ctx, installed, node }
}

test('room measurements report failed processors without requiring impulse rooms to use a worklet', async t => {
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  for (const kind of ['impulse', 'moving', 'tank']) {
    for (const fault of ['unsupported', 'load', 'startup', 'running']) {
      await t.test(`${kind} / ${fault}`, async sub => {
        let failed = false, processor
        const { unit, ctx, node } = insertGraph(sub, () => { failed = true })
        if (fault !== 'unsupported') ctx.audioWorklet = {
          async addModule() { if (fault === 'load') throw Error('Cannot load') },
        }
        globalThis.AudioWorkletNode = function Worklet() {
          if (fault === 'startup') throw Error('Cannot start')
          processor = { ...node(), port: { postMessage() {}, close() {} } }
          return processor
        }
        unit.update({ ...reverbDefaults, audioTempo: 96, audioReverbMix: 100, audioReverbBypass: 0,
          audioRoom: kind === 'moving' ? reverbPresets['Wandering hall'].audioRoom : 0,
          audioTankModel: kind === 'tank' ? 3 : 0 }, true)
        await unit.ready
        if (fault === 'running' && kind !== 'impulse') {
          assert.equal(failed, false)
          processor.onprocessorerror()
        }
        assert.equal(failed, kind !== 'impulse')
        // Live playback asks the insert itself, and only while the tank can be heard.
        assert.equal(unit.lost, kind === 'tank')
        unit.update({ ...reverbDefaults, audioTempo: 96, audioReverbMix: 100, audioReverbBypass: 1, audioTankModel: 3 }, true)
        assert.equal(unit.lost, false)
      })
    }
  }
})

test('an export ends when the tank or the spectral freeze cannot load', async t => {
  for (const patch of [
    { audioTankModel: 3, audioTankBlend: 100 }, { audioIRMode: 1, audioIRTarget: 1, audioIRFreeze: 1 },
  ]) await t.test(Object.keys(patch)[0], async sub => {
    const { unit, ctx } = insertGraph(sub)
    ctx.startRendering = () => {}
    ctx.audioWorklet = { async addModule() { throw Error('Cannot load') } }
    unit.update({ ...reverbDefaults, audioTempo: 96, audioReverbMix: 100, audioReverbBypass: 0, ...patch }, true)
    await unit.ready
    assert.throws(() => checkAudioRender(ctx), /Reverb/)
  })
})

test('Music export has the new impulse ready at the next audio suspension', async t => {
  const { unit, ctx, installed } = insertGraph(t)
  ctx.startRendering = () => {}
  for (const [i, expected] of ['audio/forest.wav', 'audio/hall.wav'].entries()) {
    ctx.currentTime = i * 1024 / ctx.sampleRate
    unit.update({ ...reverbDefaults, audioTempo: 96, audioReverbMix: 100, audioReverbBypass: 0,
      audioClockRooms: true, audioRoom: i + 1 }, true)
    await unit.ready
    assert.equal(installed.at(-1), expected)
  }
})

const musicRoom = {
  ...reverbDefaults, audioTempo: 96, audioReverbMix: 100, audioReverbBypass: 0,
  audioClockRooms: true, audioRoom: 1,
}

test('both Music pre-delay lines fit a full beat at 30 BPM with stereo offset and wander', async t => {
  for (const offset of [-120, 120]) await t.test(String(offset), async sub => {
    const { unit, ctx, node } = insertGraph(sub)
    const lines = []
    ctx.createDelay = limit => {
      const delay = node()
      if (limit >= 1) lines.push({ limit, time: delay.delayTime })
      return delay
    }
    unit.update({ ...musicRoom, audioTempo: 30, audioDelayBeats: 8, audioPredelay: 1000,
      audioStereoOffset: offset, audioWander: 12 }, true)
    await unit.ready
    assert.deepEqual(lines.map(line => Math.round(line.time.value * 1000)),
      offset < 0 ? [3132, 3012] : [3012, 3132])
    for (const { limit, time } of lines) assert.ok(time.value + .012 <= limit)
  })
})

test('a Size pulse reaches the exact 320 ms suspension at each Music export phase', async t => {
  for (const start of [6144, 7168, 8192]) await t.test(String(start), async sub => {
    const { ctx, unit, installed } = insertGraph(sub)
    ctx.startRendering = () => {}
    async function set(offset, audioSize) {
      ctx.currentTime = (start + offset) / ctx.sampleRate
      unit.update({ ...musicRoom, audioSize }, true)
      await unit.ready
    }
    await set(0, 100)
    await set(1024, 120)
    await set(15359, 120)
    assert.equal(installed.at(-1), 'audio/forest.wav')
    await set(15360, 120)
    assert.equal(installed.at(-1), 1200)
    await set(16384, 100)
    assert.equal(installed.at(-1), 1200)
    await set(30720, 100)
    assert.equal(installed.at(-1), 'audio/forest.wav')
  })
})

function roomFades(ctx) {
  const markers = []
  const create = ctx.createConstantSource
  ctx.createConstantSource = () => {
    const marker = create()
    marker.stop = at => { if (at) markers.push({ marker, at }) }
    return marker
  }
  return async time => {
    ctx.currentTime = time
    for (const { marker, at } of markers) if (at <= time) marker.onended?.()
    await new Promise(done => setImmediate(done))
  }
}

test('a live burst bounds fading rooms and installs the last request when space opens', async t => {
  const { ctx, unit, installed } = insertGraph(t)
  const advance = roomFades(ctx)
  for (let i = 0; i < 14; i++) {
    ctx.currentTime = i * .015
    unit.update({ ...musicRoom, audioRoom: 1 + i % 2 }, true)
    await unit.ready
  }
  assert.ok(!installed.includes('gorge'))
  assert.equal(installed.length, 5)
  assert.equal(installed.at(-1), 'audio/forest.wav')
  await advance(.25)
  assert.equal(installed.length, 6)
  assert.equal(installed.at(-1), 'audio/hall.wav')
})

test('a live room slot freed during bypass stays available for the next audible choice', async t => {
  for (const fixed of [undefined, 'TapeB']) await t.test(fixed ?? 'insert', async sub => {
    const { ctx, unit, installed } = insertGraph(sub, undefined, fixed)
    const advance = roomFades(ctx)
    async function set(time, audioRoom, bypass = 0) {
      ctx.currentTime = time
      unit.update({ ...musicRoom, audioRoom, audioReverbBypass: bypass,
        audioReturnEchoBypass: 0, audioReturnReverbBypass: bypass }, true)
      await unit.ready
    }
    for (let i = 0; i < 6; i++) await set(i * .04, 1 + i % 2)
    assert.equal(installed.length, 5)
    await set(.21, 1, 1)
    // Only the first of four fades has ended. The queued hall would
    // use its slot and delay the church until the next fade at .31 s.
    await advance(.28)
    assert.equal(installed.length, 5)
    await set(.29, 4)
    assert.equal(installed.at(-1), 'audio/church.wav')
  })
})

test('the last room plays until a moving network takes over, and a failed network leaves silence', async t => {
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  for (const offline of [false, true]) for (const fault of [false, true])
    await t.test(`${offline ? 'export' : 'playback'} / ${fault ? 'failed' : 'loaded'}`, async sub => {
      const { ctx, unit, node } = insertGraph(sub)
      if (offline) ctx.startRendering = () => {}
      const advance = roomFades(ctx), loaded = new Set()
      ctx.createConvolver = () => {
        let room
        return Object.defineProperty(node(), 'buffer', { set(ir) {
          loaded.delete(room)
          room = ir?.id
          if (room) loaded.add(room)
        } })
      }
      let settle, networks = 0
      ctx.audioWorklet = { addModule: () => new Promise((done, fail) => { settle = fault ? fail : done }) }
      globalThis.AudioWorkletNode = function Worklet() {
        networks++
        return { ...node(), port: { postMessage() {}, close() {} } }
      }
      const forest = ['audio/forest.wav']
      await advance(.01)
      unit.update(musicRoom, true)
      await unit.ready
      assert.deepEqual([...loaded], forest)
      await advance(.5)
      unit.update({ ...musicRoom, ...reverbPresets['Wandering hall'] }, true)
      await advance(2)
      assert.equal(networks, 0)
      assert.deepEqual([...loaded], forest, 'the network is not there yet')
      settle(Error('Cannot load'))
      await unit.ready
      assert.equal(networks, fault ? 0 : 1)
      assert.deepEqual([...loaded], forest, 'the room has just begun to fade')
      // A room fades for 0.23 s. The rest is the lead of a glide.
      await advance(2.3)
      assert.deepEqual([...loaded], [])
    })
})

test('a decode completed during bypass can serve the same room on resume', async t => {
  const { ctx, unit, installed } = insertGraph(t)
  ctx.currentTime = .01
  unit.update(musicRoom, true)
  const loading = unit.ready
  ctx.currentTime = .02
  unit.update({ ...musicRoom, audioReverbBypass: 1 }, true)
  await loading
  assert.deepEqual(installed, [])
  ctx.currentTime = .03
  unit.update(musicRoom, true)
  await unit.ready
  assert.deepEqual(installed, ['audio/forest.wav'])
})

test('live Music changes room immediately and coalesces Size on the new timer', async t => {
  const { ctx, unit, installed } = insertGraph(t)
  const timers = new Map()
  let serial = 0
  window.setTimeout = (fn, ms) => {
    assert.equal(ms, 320)
    timers.set(++serial, fn)
    return serial
  }
  t.mock.method(globalThis, 'clearTimeout', id => timers.delete(id))
  async function set(frame, audioRoom, audioSize = 100, audioReverbBypass = 0) {
    ctx.currentTime = frame / ctx.sampleRate
    unit.update({ ...musicRoom, audioRoom, audioSize, audioReverbBypass }, true)
    await unit.ready
  }
  await set(0, 1)
  await set(2048, 1, 100, 1)
  await set(4096, 2)
  assert.equal(installed.at(-1), 'audio/hall.wav')
  await set(9216, 1)
  assert.deepEqual(installed.slice(-3), ['audio/forest.wav', 'audio/hall.wav', 'audio/forest.wav'])
  await set(10240, 1, 110)
  await set(11264, 1, 120)
  assert.deepEqual([...timers.keys()], [3])
  assert.equal(installed.at(-1), 'audio/forest.wav')
  ctx.currentTime = (9216 + 15360) / ctx.sampleRate
  timers.get(3)()
  await set(9216 + 15360, 1, 120)
  assert.equal(installed.at(-1), 1200)
  assert.ok(!installed.includes(1100))
})

test('full Area needs geometry to replace a moving room', async t => {
  const { ctx, unit, node } = insertGraph(t)
  ctx.audioWorklet = { async addModule() {} }
  const opened = []
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  globalThis.AudioWorkletNode = function Worklet(_context, name, { processorOptions }) {
    opened.push([name, processorOptions.program])
    return { ...node(), port: { postMessage() {}, close() {} } }
  }
  const settings = { ...musicRoom, ...reverbPresets['Wandering hall'], audioArea: 100 }
  unit.update(settings, true, { forReverb: () => ({ taps: [], cutoff: 3000, decay: 1, scatter: .4 }) })
  await unit.ready
  assert.deepEqual(opened, [])
  unit.update(settings, true)
  await unit.ready
  assert.deepEqual(opened, [['cascade-room-network', 'wander']])
  assert.equal(settings.audioArea, 100)
})

function tankGraph(t, fixedReturn) {
  const { unit, ctx, node } = insertGraph(t, undefined, fixedReturn)
  const opened = [], closed = []
  ctx.audioWorklet = { async addModule() {} }
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  globalThis.AudioWorkletNode = function Worklet(context, _name, { processorOptions }) {
    const model = processorOptions.audioTankModel
    opened.push([Math.round(context.currentTime * context.sampleRate), model])
    return { ...node(), port: { postMessage() {}, close() { closed.push(model) } } }
  }
  return { unit, ctx, node, opened, closed }
}

test('bypass drops a pending Music model switch without delaying the next audible edit', async t => {
  const { unit, ctx, node, opened } = tankGraph(t)
  const markers = new Set()
  ctx.createConstantSource = () => {
    const marker = { ...node(), stop(at) { this.at = at ?? ctx.currentTime } }
    markers.add(marker)
    return marker
  }
  function advance(time) {
    ctx.currentTime = time
    for (const marker of [...markers]) if (marker.at <= time) {
      markers.delete(marker)
      marker.onended?.()
    }
  }
  async function set(time, model, bypass = 0) {
    advance(time)
    unit.update({ ...reverbDefaults, audioTempo: 96, audioReverbBypass: bypass, audioReverbMix: 100,
      audioTankModel: model, audioTankBlend: 100, releaseTankDrive: true, audioClockRooms: true }, true)
    await unit.ready
  }
  await set(.01, 1)
  await set(.10, 2)
  await set(.11, 3)
  await set(.12, 3, 1)
  advance(.31)
  assert.deepEqual(opened, [[480, 1], [4800, 2]])
  await set(.32, 4)
  assert.deepEqual(opened, [[480, 1], [4800, 2], [15360, 4]])
})

test('Music Return B waits for fresh settings across a brief bypass or mute', async t => {
  for (const music of [true, false]) for (const control of ['bypass', 'mute']) {
    await t.test(`${music ? 'Music' : 'Sim'} ${control}`, async sub => {
      const { unit, ctx, opened, closed } = tankGraph(sub, 'TapeB')
      ctx.startRendering = () => {}
      const stops = openRenderStops(ctx)
      async function set(frame, model, silent = false) {
        ctx.currentTime = frame / ctx.sampleRate
        const wet = unit.update({ ...reverbDefaults, audioTempo: 120, audioReturnEchoBypass: 0,
          audioReturnReverbBypass: +(silent && control === 'bypass'), audioTankModel: model,
          ...(music && { audioClockRooms: true, releaseTankDrive: true }),
        }, !(silent && control === 'mute'))
        assert.equal(wet, !silent)
        stops.run()
        await unit.ready
      }
      await set(0, 1)
      await set(6144, 2)
      await set(12288, 3)
      await set(13312, 3, true)
      // Hall finishes fading between two song edits. Opening Spring here
      // would keep Gate waiting until its whole 128 ms step had passed.
      const stop = stops.before(16384)
      assert.equal(stop, 15744)
      ctx.currentTime = stop / ctx.sampleRate
      stops.run()
      assert.deepEqual(closed, [1])
      await set(16384, 4)
      await set(22528, 1)
      assert.deepEqual(opened, [[0, 1], [6144, 2], music ? [16384, 4] : [15744, 3]])
      unit.close()
      assert.equal(stops.before(30000), 30000)
    })
  }
})

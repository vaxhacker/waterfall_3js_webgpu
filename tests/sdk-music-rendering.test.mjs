import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { bundle, desk, Sound } from './transport/sound-desk.mjs'
import { spectral, spectralContext } from './music-devices/spectral-context.mjs'
import { source } from './the-squirts/probes.mjs'

const music = await bundle(`
  export * as spawning from '@waterfallmusic/sdk/constellation/spawning'
  export * as cinderpool from '@waterfallmusic/sdk/constellation/cinderpool'
  export * as sluicebox from '@waterfallmusic/sdk/constellation/sluicebox'
  export * as manymouths from '@waterfallmusic/sdk/constellation/manymouths'
  export * as tracefossil from '@waterfallmusic/sdk/constellation/tracefossil'
  export * as sluice from '@waterfallmusic/sdk/constellation/sluice'
  export * as longrapids from '@waterfallmusic/sdk/constellation/longrapids'
  export * as bloomtap from '@waterfallmusic/sdk/constellation/bloomtap'
  export * as notemotel from '@waterfallmusic/sdk/constellation/notemotel'
  export { devices, ids, sources, fresh, destinations, routed, readRack } from '@waterfallmusic/sdk/constellation/bank'
  export { longestGap, StripProcessors } from '@waterfallmusic/sdk/constellation/inserts'
  export { frequency, position } from '@waterfallmusic/sdk/constellation/millwheel'
  export { createRack } from '@waterfallmusic/sdk/constellation/host'
  export { onAudioKernelFailure } from '@waterfallsim/sdk/audio/kernel'
  export { strikeStore } from '@waterfallmusic/sdk/constellation/voices'
  export { preparedSample } from '@waterfallmusic/sdk/constellation/legowelt'
  export { readHopper } from '@waterfallmusic/sdk/constellation/glaciermill'
  export { copyReels, rememberReels, tapePanel } from '@waterfallmusic/sdk/constellation/threeweirs'
  export { startRack, prepareRack } from '@waterfallmusic/sdk/constellation/scheduler'
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { addDevice, addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
  export { LoopClock } from '@waterfallmusic/sdk/loop-clock'
  export { followTail, MusicTransport, renderSong } from '@waterfallmusic/sdk/transport'
  export { panGains } from '@waterfallmusic/sdk/devices/stereo-pan'
`)
const { devices, ids, sources, fresh, destinations, routed, createRack, StripProcessors, strikeStore, preparedSample } = music

const rate = 48000
const { l, r } = source({ rate, seed: 1983, probe: 'blips', field: 'stereo', seconds: 1.3, active: 0.99 })
const finite = n => assert.ok(Number.isFinite(n), 'Invalid audio parameter ' + n)
// A straight-through replacement of one of these effects must fail even
// when the input still reaches the correct bus.
const buffered = new Set([
  'bentreed', 'cavern', 'fogparlor', 'foreverfalls', 'fourotters', 'frosthold', 'highmist', 'icesieve',
  'looptavern', 'mangrove', 'opalfall', 'prismist', 'rifflelive', 'sluice', 'sluicebox', 'spillway',
  'sprayglass', 'threeweirs', 'wildrice',
])

class Param {
  events = []
  constructor(value = 0) { this.value = value; this.top = 0 }
  set value(n) { finite(n); if (!this.events.length) this.first = n; this.last = n; this.top = Math.max(this.top, n) }
  get value() { return this.last }
  setValueAtTime(n, time, ramp = false) {
    finite(time)
    this.events.push({ n, time, ramp })
    this.value = n
    return this
  }
  setTargetAtTime(n, time, decay) { finite(decay); return this.setValueAtTime(n, time) }
  linearRampToValueAtTime(n, time) { return this.setValueAtTime(n, time, true) }
  exponentialRampToValueAtTime(n, time) { return this.setValueAtTime(n, time) }
  cancelScheduledValues(time) {
    finite(time)
    this.events = this.events.filter(e => e.time < time)
    return this
  }
  /** The automation at a moment, with a glide read as its target. */
  at(time) {
    const sorted = this.events.map((e, i) => [e, i]).sort(([a, i], [b, j]) => a.time - b.time || i - j).map(([e]) => e)
    const i = sorted.findLastIndex(e => e.time <= time)
    const from = sorted[i] ?? { n: this.first, time: 0 }, to = sorted[i + 1]
    return to?.ramp ? from.n + (to.n - from.n) * (time - from.time) / (to.time - from.time) : from.n
  }
  setValueCurveAtTime(curve, time, duration) {
    assert.ok(curve.length && curve.every(Number.isFinite))
    finite(duration)
    return this.setValueAtTime(curve.at(-1), time)
  }
}

function buffer(channels, length, sampleRate) {
  const planes = Array.from({ length: channels }, () => new Float32Array(length))
  return {
    planes, sides: planes, length, sampleRate, duration: length / sampleRate, numberOfChannels: channels,
    getChannelData: i => planes[i],
  }
}

// Track signal paths separately from control connections. Native Web Audio
// nodes record scheduling here. The browser lab renders their actual output.
// `ends` tells a rack when a source is over, so that it can let one ring out.
function graph(ends = false) {
  const nodes = []
  function node(kind, fields = {}) {
    const n = {
      kind, context: ctx, outputs: new Set(),
      connect(to) {
        assert.ok(to)
        if (!(to instanceof Param)) this.outputs.add(to)
        return to
      },
      disconnect(to) { if (to) this.outputs.delete(to); else this.outputs.clear() },
      start(...args) { args.forEach(finite); this.started = true; [this.startTime = 0, this.skip = 0] = args },
      // The last call counts, and none reaches back before the clock.
      stop(time = 0) {
        finite(time)
        assert.ok(this.started)
        if (!this.ended) this.stopTime = Math.max(time, ctx.currentTime)
      },
      /** When it falls silent, by its own stop or at the end of its buffer. */
      get endTime() {
        const own = this.buffer && !this.loop ? this.startTime + (this.buffer.duration - this.skip) / this.playbackRate.value : Infinity
        return Math.min(this.stopTime ?? Infinity, own)
      },
      setPeriodicWave(wave) { this.wave = wave },
      // The rack waits for the end of its sources this way, always once.
      ...ends && { addEventListener(type, done) { if (type === 'ended') this.waiting = [...this.waiting ?? [], done] } },
      ...fields,
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    // This graph drives the three JS-only instruments synchronously unless a
    // test installs its audio thread. A real browser never sets this option.
    get bufferedInstruments() { return !this.audioWorklet && !this.startRendering },
    sampleRate: rate, currentTime: 0,
    createBuffer: buffer,
    createPeriodicWave: (real, imag) => ({ real, imag }),
    createAnalyser: () => node('Analyser', {
      getFloatTimeDomainData(data) { data.set(l.subarray(0, data.length)) },
    }),
    createScriptProcessor: (size, inputs, outputs) => node('ScriptProcessor', { size, inputs, channels: outputs }),
  }
  const types = {
    Gain: { gain: 1 }, BufferSource: { playbackRate: 1, detune: 0 },
    BiquadFilter: { frequency: 350, Q: 1, gain: 0, detune: 0 },
    Oscillator: { frequency: 440, detune: 0 }, ConstantSource: { offset: 1 },
    StereoPanner: { pan: 0 }, Panner: { positionX: 0, positionZ: 0 },
    Delay: { delayTime: 0 }, WaveShaper: {}, Convolver: {}, ChannelMerger: {}, ChannelSplitter: {},
  }
  for (const [type, params] of Object.entries(types)) {
    ctx['create' + type] = () => node(type, Object.fromEntries(
      Object.entries(params).map(([key, initial]) => [key, new Param(initial)]),
    ))
  }
  /** Move the clock and end what is over. */
  function advance(time) {
    ctx.currentTime = time
    const over = nodes.filter(n => n.started && !n.ended && n.endTime <= time)
    for (const n of over) n.ended = true
    for (const n of over) {
      n.onended?.()
      for (const done of n.waiting ?? []) done()
    }
  }
  return { ctx, nodes, advance }
}

function reaches(start, target) {
  const seen = new Set([start])
  for (const from of seen) for (const to of from.outputs) seen.add(to)
  return seen.has(target)
}

// Follow the real bypass wiring. A unity impulse at frame 80 must cancel
// a negative one shifted by the kernel delay and any ScriptProcessor block.
function checkBypass(stage, exit, id, buffer = 0) {
  const frames = buffer + ({ icesieve: 1024, prismist: 1024, bentreed: 16 }[id] ?? 0)
  const out = new Float64Array(4096)
  out[80 + frames] = -1
  function follow(node, time, value) {
    if (node === exit) {
      out[time] += value
      return
    }
    if (node.kind === 'Gain') value *= node.gain.value
    else if (node.kind === 'Delay') time += Math.round(node.delayTime.value * rate)
    else assert.fail('Live branch on bypass: ' + id + ' ' + node.kind)
    if (value) for (const to of node.outputs) follow(to, time, value)
  }
  stage.silence()
  follow(stage.input, 80, 1)
  assert.equal(Math.max(...out.map(Math.abs)), 0, id + ' dry residual')
}

function peak({ planes }) {
  let max = 0
  for (const plane of planes) for (let i = 0; i < plane.length; i++) max = Math.max(max, Math.abs(plane[i]))
  assert.ok(max <= 16, 'Invalid sample peak ' + max)
  return max
}

// Run the real offline callbacks, including startup silence before an effect
// gets a signal. Leave enough time for the longest default capture window.
function processBlocks(script, effect) {
  const { size, inputs, channels } = script
  const inputBuffer = buffer(inputs, size, rate)
  const outputBuffer = buffer(channels, size, rate)
  let level = 0
  for (let offset = 0; offset + size <= l.length; offset += size) {
    const start = offset - 4096
    if (effect && start >= 0) {
      inputBuffer.planes.forEach((data, i) => { data.set([l, r][i].subarray(start, start + size)) })
    }
    for (const data of outputBuffer.planes) data.fill(0)
    script.context.currentTime = offset / rate
    script.onaudioprocess({ inputBuffer, outputBuffer, playbackTime: (offset + size) / rate })
    const value = peak(outputBuffer)
    if (effect && start < 0) assert.ok(value <= 1e-7, 'Effect generated a signal on silence')
    else level = Math.max(level, value)
  }
  assert.ok(level > 1e-7, 'Silent default processor')
}

function checkSockets(id, slot) {
  const windows = new Map([[id, l.subarray(0, 2048)]])
  const routes = [...destinations].filter(([, d]) => d.id !== id).slice(0, slot.destinations.length)
  assert.ok(routes.length && routes.length === slot.destinations.length)
  const state = { [id]: { ...slot, destinations: routes.map(([key]) => key) } }
  for (const [, d] of routes) state[d.id] ??= { ...fresh(d.id), on: true }
  const original = structuredClone(state)
  for (let tick = 0; tick < 16; tick += 0.5) {
    const changed = routed(state, tick, windows)
    routes.forEach(([key, { id: target, dial }], i) => {
      const { min, max } = dial
      const initial = state[target].patch[dial.key]
      const current = (initial - min) / (max - min)
      const raw = devices[id].modulate(slot.patch, tick, i, windows.get(id), current)
      assert.ok(Number.isFinite(raw), key)
      if (raw !== current) assert.ok(changed[target], 'Missing modulation for ' + key)
      const value = changed[target]?.[dial.key] ?? initial
      assert.ok(Number.isFinite(value) && value >= min && value <= max, key)
    })
  }
  assert.deepEqual(state, original)
  state[id].on = false
  assert.deepEqual(routed(state, 0, windows), {})
}

test('Music Constellation includes the full device bank', () => assert.equal(ids.length, 62))

for (const id of ids) {
  test('Music Constellation processes and releases ' + id, async t => {
    const { ctx, nodes } = graph()
    if (spectral.has(id)) t.after(spectralContext(ctx))
    const buses = Object.fromEntries(sources.map(name => [name, ctx.createGain()]))
    const exit = ctx.createGain()
    const strips = new Set([...Object.values(buses), exit])
    const spec = devices[id]
    const effect = spec.kind === 'effect'
    const slot = { ...fresh(id), ...(!effect && { source: 'Falls' }), on: true }
    const inserts = new StripProcessors(() => ({ [id]: slot }))
    const clock = inserts.clock(ctx)
    clock.begin(0)
    const rack = createRack(ctx, buses, undefined, undefined, undefined, clock)
    let stage
    if (spec.modulate) checkSockets(id, slot)

    try {
      rack.update({ [id]: fresh(id) }, 0, 110, 150)
      assert.equal(nodes.length, strips.size, 'Disabled device allocated nodes')
      if (effect) {
        stage = inserts.order.Master[0].create(exit)
        buses.Falls.connect(stage.input)
        stage.update(true)
        await stage.ready
      }
      rack.update({ [id]: slot }, 0, 110, 150)
      await rack.loading()
      for (let step = 0; step < 13; step++) rack.pulse(step, step / 10, 0.1, 110)
      const sends = nodes.filter(n => [...n.outputs].some(to => strips.has(to)))
      if (spec.kind === 'modulator') assert.equal(sends.length, 0)
      else if (effect) {
        assert.equal(sends.length, 2)
        assert.ok(sends.every(n => n.outputs.has(exit)))
        assert.equal(sends.reduce((sum, n) => sum + n.gain.value, 0), 1, 'unity dry + wet')
        assert.ok(stage.processing)
      } else {
        assert.equal(sends.length, 1)
        assert.ok(sends[0].outputs.has(buses.Synth))
        assert.equal(sends[0].gain.value, slot.level / 100)
      }
      const scripts = nodes.filter(n => n.kind === 'ScriptProcessor')
      if (buffered.has(id)) assert.ok(scripts.length, 'Missing offline processor')
      for (const script of scripts) {
        assert.ok(reaches(script, effect ? exit : buses.Synth))
        if (effect) assert.ok(reaches(buses.Falls, script))
        processBlocks(script, effect)
      }
      const started = nodes.filter(n => n.started)
      if (effect) {
        assert.ok(reaches(buses.Falls, exit))
        assert.ok(!reaches(buses.Falls, buses.Synth))
        assert.ok(!started.some(n => reaches(n, exit)), 'Unprompted wet source')
        for (const { curve } of nodes) {
          if (!curve) continue
          const zero = (curve.length - 1) / 2
          assert.ok(Math.abs(curve[Math.floor(zero)] + curve[Math.ceil(zero)]) <= 2e-7, 'Shaper added DC')
        }
        // Worklets process the current quantum without a script buffer delay.
        checkBypass(stage, exit, id, spectral.has(id) ? 0 : scripts[0]?.size)
        assert.ok(!stage.processing)
        assert.deepEqual(sends.map(n => n.gain.value).sort(), [0, 1])
      } else if (spec.kind === 'instrument') {
        const playing = started.filter(n => reaches(n, buses.Synth))
        assert.ok(playing.length || scripts.length, 'No scheduled voice reaches Synth')
        const buffers = new Set(playing.filter(n => n.kind === 'BufferSource').map(n => n.buffer))
        if (buffers.size) assert.ok(Math.max(...Array.from(buffers, peak)) > 1e-7, 'Silent voice buffers')
      } else {
        assert.equal(typeof spec.modulate, 'function')
        assert.equal(buses.Falls.outputs.size, Number(!!spec.sense))
        assert.equal(started.length, 0)
      }
    } finally {
      if (stage) {
        buses.Falls.disconnect(stage.input)
        stage.close()
        assert.equal(clock.listeners.size, 0)
      }
      rack.stop()
    }
    for (const n of nodes) {
      if (strips.has(n)) assert.equal(n.outputs.size, 0, 'Strip tap left behind')
      for (const to of n.outputs) assert.ok(!strips.has(to), 'Output left connected')
      if (n.kind === 'ScriptProcessor') assert.equal(n.onaudioprocess, null)
      if (n.started && (n.loop || n.kind === 'Oscillator' || n.kind === 'ConstantSource')) {
        assert.ok(n.endTime <= n.context.currentTime, 'Continuous voice still running')
      }
    }
    const count = nodes.length
    rack.pulse(0, 2, 0.1, 110)
    rack.stop()
    assert.equal(nodes.length, count)
  })
}

// Instruments that follow the notes of a channel and rest their own pattern.
// Each reads the pitch of a voice from what its sources were told to play.
const beat = (data, hz) => {
  let a = 0, b = 0
  data.forEach((x, i) => {
    const w = x * (1 - Math.cos((2 * Math.PI * i) / data.length))
    a += w * Math.cos((2 * Math.PI * hz * i) / rate)
    b += w * Math.sin((2 * Math.PI * hz * i) / rate)
  })
  return Math.hypot(a, b)
}
const rendered = ([{ buffer }], hz) => {
  const [data] = buffer.planes
  for (const near of [-1, 1]) assert.ok(beat(data, hz) > 1.5 * beat(data, hz * 2 ** (near / 12)), 'Off pitch at ' + hz)
}
const followers = {
  // One carrier a channel, an octave above the note at the default Transpose.
  // Spread raises the left one.
  floodbell: (voices, hz) => assert.deepEqual(voices.map(n => +(n.frequency.value / hz).toFixed(6)), [4.5, 2]),
  ripplewell: rendered,
  watershed: rendered,
  // Its strikes are recorded at 220 Hz.
  confluence: ([n], hz) => assert.ok(Math.abs(n.playbackRate.value * 220 / hz - 1) < 1e-9),
  // A sung vowel loops over a whole number of cycles, after it slid in.
  mouthriver: ([{ buffer, loop, loopStart, loopEnd }], hz) => {
    const cycles = (loopEnd - loopStart) * hz
    assert.ok(loop && Math.abs(cycles - Math.round(cycles)) < .02, cycles + ' cycles')
    const held = buffer.planes[0].subarray(Math.round(loopStart * rate), Math.round(loopEnd * rate))
    const bin = k => beat(held, (k * rate) / held.length)
    for (const near of [-2, 2]) assert.ok(bin(Math.round(cycles)) > 3 * bin(Math.round(cycles) + near))
  },
  notemotelbox: ([n], hz) => {
    const { root } = preparedSample(fresh('notemotelbox').patch.sourceCard)
    assert.ok(Math.abs(n.playbackRate.value * 440 * 2 ** ((root - 69) / 12) / hz - 1) < 1e-9)
  },
}

function follow(id, slot, hits, { root = 110, steps = 16 } = {}) {
  const { ctx, nodes, advance } = graph()
  const buses = Object.fromEntries(sources.map(name => [name, ctx.createGain()]))
  const rack = createRack(ctx, buses)
  const grid = hits && { length: steps, channels: new Map([[3, hits], [4, [{ at: 1, note: 90, velocity: 90 }]]]) }
  rack.update({ [id]: { ...fresh(id), on: true, ...slot } }, 0, root, 150, grid)
  for (let step = 0; step < steps; step++) rack.pulse(step, step / 10, 0.1, root)
  // An organ keeps its own pipes running in silence from the start.
  const started = nodes.filter(n => n.started && !(n.kind === 'Oscillator' && !n.startTime) && reaches(n, buses.Synth))
  return { rack, nodes, buses, started, advance, at: time => started.filter(n => Math.abs(n.startTime - time) < 1e-9) }
}
/** Peak gain on the way from a source to the shared part of the graph. */
function loudness(n) {
  let level = 1
  for (; n.kind !== 'WaveShaper' && n.outputs.size === 1; [n] = n.outputs) if (n.gain?.top) level *= n.gain.top
  return level
}

// Settings that leave a note as it was played.
const plain = {
  mouthriver: Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['cell' + i, 40])),
  notemotelbox: Object.fromEntries(['pitch', 'duration', 'velocity', 'mute'].flatMap(lane =>
    Array.from({ length: 16 }, (_, i) => [lane + i, 0]))),
}

for (const [id, pitch] of Object.entries(followers)) {
  const patch = { ...fresh(id).patch, ...plain[id] }

  test('Music Constellation ' + id + ' plays the notes of its channel', () => {
    const hits = [{ at: 2.5, note: 45, velocity: 127 }, { at: 9, note: 64, velocity: 32 }]
    const { started, at, rack, nodes, buses, advance } = follow(id, { channel: 3, patch }, hits)
    const first = at(0.25), second = at(0.9)
    assert.ok(first.length && first.length === second.length)
    assert.equal(started.length, first.length * 2, 'only this channel sounds, without the pattern')
    pitch(first, 110)
    pitch(second, 110 * 2 ** (19 / 12))
    assert.ok(Math.abs(loudness(first[0]) / loudness(second[0]) - 127 / 32) < 1e-6, 'velocity')
    for (const n of started) assert.ok(n.endTime > n.startTime && n.endTime < 30, 'a note ends by itself')
    advance(30)
    assert.deepEqual(started.filter(n => reaches(n, buses.Synth)), [], 'a finished note lets go of the graph')
    rack.stop()
    assert.ok(!nodes.some(n => n.outputs.has(buses.Synth)))
  })

  test('Music Constellation ' + id + ' keeps its own pattern until a channel is chosen', () => {
    const score = slot => follow(id, slot, [{ at: 0, note: 45, velocity: 127 }]).nodes
      .map(n => [n.kind, n.startTime, n.stopTime, n.frequency?.value, n.gain?.value, n.playbackRate?.value, n.buffer?.length])
    const alone = score({})
    assert.ok(alone.some(([, start]) => start !== undefined))
    assert.deepEqual(score({ channel: 0 }), alone)
    assert.notDeepEqual(score({ channel: 3 }), alone)
  })

  test('Music Constellation ' + id + ' keeps stacked notes below full scale and ignores bad ones', () => {
    const { ctx, nodes } = graph()
    const unit = devices[id].create(ctx, ctx.createGain())
    const frame = { step: 0, time: 0, seconds: 0.1, root: 110 }
    const before = nodes.length
    for (const [note, velocity] of [[60, 0], [60, 128], [60, NaN], [-1, 90], [128, 90], [60.5, 90]])
      unit.trigger(patch, frame, note, velocity, 1)
    assert.equal(nodes.length, before)
    for (let note = 0; note < 128; note += 9) unit.trigger(patch, frame, note, 127, 1)
    const voices = nodes.slice(before).filter(n => n.started)
    assert.ok(voices.length >= 15)
    const [out] = nodes
    const past = new Set(voices)
    for (const n of past) {
      if (n.kind === 'WaveShaper' && n.curve.every(x => Math.abs(x) < 1)) continue
      for (const to of n.outputs) past.add(to)
    }
    assert.ok(voices.some(n => reaches(n, out)))
    assert.ok(!past.has(out), 'a path without a limit')
    unit.close()
    for (const v of voices) assert.equal(v.endTime, 0)
  })
}

// Devices that hold a note until its note-off, with the longest tail after it.
const holders = {
  mouthriver: .068,
  notemotelbox: .008,
}
/** Gain from a source to the shared part of the graph at a moment. */
function sounding(n, time) {
  if (time < n.startTime || time >= (n.stopTime ?? Infinity)) return 0
  let level = 1
  for (; n.kind !== 'WaveShaper' && n.kind !== 'BiquadFilter' && n.outputs.size === 1; [n] = n.outputs)
    if (n.gain) level *= n.gain.at(time)
  return level
}
for (const [id, tail] of Object.entries(holders)) {
  test('Music Constellation ' + id + ' holds a note until its note-off', () => {
    const patch = { ...fresh(id).patch, ...plain[id] }
    for (const duration of [.06, .4, 1.1]) {
      const { at, rack } = follow(id, { channel: 3, patch }, [{ at: 2, note: 57, velocity: 100, duration }])
      const [voice] = at(.2)
      const off = .2 + duration
      assert.ok(sounding(voice, off - .01) > .001, 'silent before the note-off')
      assert.ok(sounding(voice, off + tail / 2) < sounding(voice, off - .01), 'no release')
      assert.equal(sounding(voice, off + tail + .001), 0, 'sounds after ' + duration + ' s')
      rack.stop()
    }
    const full = [2, 4, 6].map(at => ({ at, note: 57, velocity: 100, duration: .2 }))
    const { at, started, rack } = follow(id, { channel: 3, patch }, full)
    const each = at(.2).length
    assert.equal(started.length, 3 * each)
    for (const time of [.2, .4, .6]) assert.ok(sounding(at(time)[0], time + .15) > .001, 'a repeated full note')
    rack.stop()
  })
}

/** The one voice of Faucet Facets: its loudness and the pitch of its first oscillator. */
function facetsVoice(hits, patch = {}) {
  const played = follow('facets', { channel: 3, patch: { ...fresh('facets').patch, ...patch } }, hits)
  const { gain } = played.nodes.find(n => n.kind === 'Gain' && n.gain.events.some(e => e.ramp))
  const { frequency } = played.nodes.find(n => n.kind === 'Oscillator')
  return { ...played, level: t => gain.at(t), note: t => 45 + 12 * Math.log2(frequency.at(t) / 110) }
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b)

test('Faucet Facets supplies both noise colors before the source takes its snapshot', () => {
  const { ctx } = graph()
  const make = ctx.createBufferSource
  const snapshots = []
  ctx.createBufferSource = () => {
    const source = make()
    let assigned
    return Object.defineProperty(source, 'buffer', {
      get: () => assigned,
      set(buffer) {
        assigned = buffer
        snapshots.push(buffer.getChannelData(0).slice())
      },
    })
  }
  const unit = devices.facets.create(ctx, ctx.createGain())
  unit.close()
  assert.equal(snapshots.length, 2)
  for (const data of snapshots) {
    assert.ok(data.every(Number.isFinite))
    assert.ok(data.some(sample => Math.abs(sample) > .01))
  }
  assert.notDeepEqual(snapshots[0], snapshots[1])
})

test('Music Constellation facets plays, holds and releases the notes of its channel', () => {
  for (const held of [0, 1]) for (const duration of [.06, .4, 1.1]) {
    const { level, note } = facetsVoice([{ at: 2.5, note: 57, velocity: 127, duration }], { held, S0: 50 })
    assert.equal(level(.249), 0, 'the pattern rests')
    close(note(.26), 57)
    close(level(.25 + duration), .5)
    assert.ok(level(.25 + duration * 1.2) < .5)
    assert.equal(level(.25 + duration * 1.7), 0, 'it closes by itself, in Hold as well')
  }
  const loud = facetsVoice([{ at: 2, note: 57, velocity: 127, duration: .5 }])
  const soft = facetsVoice([{ at: 2, note: 57, velocity: 32, duration: .5 }])
  close(soft.level(.5) / loud.level(.5), 32 / 127)
  const pattern = slot => follow('facets', slot, [{ at: 0, note: 45, velocity: 127, duration: 1 }]).nodes
    .map(n => [n.kind, n.gain?.events, n.frequency?.events, n.offset?.events])
  assert.deepEqual(pattern({ channel: 0 }), pattern({}))
})

test('Music Constellation facets gives its one voice to the last note and returns to the one below', () => {
  const { level, note, rack, nodes } = facetsVoice([
    { at: 0, note: 45, velocity: 100, duration: 1.2 },
    { at: 0, note: 48, velocity: 100, duration: .1 },
    { at: 4, note: 52, velocity: 100, duration: .2 },
    { at: 7, note: 55, velocity: 100, duration: .1 },
    { at: 14, note: 60, velocity: 100, duration: .1 },
  ])
  for (const [time, key] of [[.05, 48], [.2, 45], [.45, 52], [.65, 45], [.75, 55], [.85, 45], [1.45, 60]]) {
    close(Math.round(note(time)), key)
    assert.ok(level(time) > .05, 'silent at ' + time)
  }
  assert.ok(level(1.395) < .3, 'the last ramp falls before the attack')
  rack.stop()
  assert.ok(nodes.filter(n => n.started).every(n => n.endTime <= n.context.currentTime))
})

test('Music Constellation facets ignores bad notes', () => {
  const { ctx, nodes } = graph()
  const unit = devices.facets.create(ctx, ctx.createGain())
  const count = () => nodes.reduce((n, { gain }) => n + (gain?.events.length ?? 0), 0)
  const before = count()
  for (const [note, velocity] of [[60, 0], [60, 128], [60, NaN], [-1, 90], [128, 90], [60.5, 90]])
    unit.trigger(fresh('facets').patch, { step: 0, time: 0, seconds: .1, root: 110 }, note, velocity, 1)
  assert.equal(count(), before)
  unit.close()
})

test('Music Constellation mouthriver sings the word of the step on the pitch of the key', () => {
  // Steps of two sixteenths: "ahh", hold, "sss", rest and then "eee".
  const words = { ...fresh('mouthriver').patch, cell0: 40, cell1: 35, cell2: 53, cell3: 34, cell4: 36 }
  // Consonants at their shortest, without a slide between the vowels.
  const patch = { ...words, length: 0, slide: 0 }
  const hits = [0, 2, 4, 6, 8].map(at => ({ at, note: 57, velocity: 100, duration: .19 }))
  const { started } = follow('mouthriver', { channel: 3, patch }, hits)
  assert.deepEqual(started.map(n => n.loop), [true, true, false, true, false, true, true])
  const [first, held, hiss, after, again, , next] = started
  assert.equal(held.buffer, first.buffer, 'a hold repeats the last sound')
  assert.equal(after.buffer, first.buffer, 'a consonant leads to the last vowel')
  assert.ok(after.startTime > hiss.startTime && after.startTime < hiss.startTime + hiss.buffer.duration)
  assert.equal(after.stopTime, hiss.stopTime, 'both end with the key')
  assert.equal(again.buffer, hiss.buffer)
  assert.notEqual(next.buffer, first.buffer)
  assert.equal(next.buffer.duration.toFixed(3), first.buffer.duration.toFixed(3), 'on the same pitch')

  // A consonant sounds at its full length. The vowel has the tune, so it comes by the middle of the key.
  const sung = duration => follow('mouthriver', { channel: 3, patch: words }, [{ at: 4, note: 57, velocity: 100, duration }]).started
  for (const short of [.05, .1, .25]) {
    const [word, vowel] = sung(short)
    assert.deepEqual([word.loop, vowel?.loop], [false, true], short + ' s')
    assert.ok(vowel.startTime - word.startTime <= short / 2 + 1e-9, short + ' s')
  }
  const [word, vowel, ...rest] = sung(.9)
  assert.deepEqual([word.loop, vowel.loop, rest.length], [false, true, 0])
  assert.ok(vowel.startTime > word.startTime && vowel.startTime < word.startTime + word.buffer.duration)
})

/** Gurgle Choir in a rack. It sings one key of `duration` seconds on channel 1,
 * or its own pattern without a duration. `set` edits its settings or, with null,
 * switches it off. */
function choir(patch, duration) {
  const { ctx, nodes, advance } = graph(true)
  const out = ctx.createGain()
  const rack = createRack(ctx, { Synth: out })
  const slot = { ...fresh('mouthriver'), on: true, channel: duration ? 1 : 0 }
  const notes = { length: 16, channels: new Map([[1, [{ at: 0, note: 57, velocity: 127, duration }]]]) }
  return {
    rack, out, advance,
    set: edit =>
      rack.update(edit && { mouthriver: { ...slot, patch: { ...slot.patch, ...patch, ...edit } } }, 0, 110, 120, notes),
    left: () => nodes.filter(n => n.started && !n.ended && reaches(n, out)),
  }
}

test('Gurgle Choir lets go of a parked consonant when it is switched off', () => {
  const { rack, out, advance, set, left } = choir({ cell0: 55, length: 100, bend: 0 }, .03)
  for (let i = 0; i < 3; i++) {
    advance(i)
    set({})
    rack.pulse(0, i, .125, 110)
    advance(i + .01)
    assert.ok(left().some(n => !n.loop && n.endTime === Infinity), 'a consonant is parked')
    set(null)
    advance(i + .02)
    assert.ok(left().every(n => n.loop), 'it fades at once')
    advance(i + .5)
    set(null)
    assert.deepEqual(left(), [])
    assert.ok(!rack.feeds(out), 'nothing keeps the device')
  }
})

test('Gurgle Choir sings a vowel to its end after a turn of Bend and power off', () => {
  const { rack, out, advance, set, left } = choir({ cell0: 36, bend: 1 }, 1)
  set({})
  rack.pulse(0, 0, .125, 110)
  advance(.04)
  set({ bend: -1 })
  advance(.041)
  set(null)
  const vowel = left().find(n => n.startTime === .04)
  assert.ok(vowel.endTime > 1)
  for (const time of [.065, .25, .8, 1.06]) {
    advance(time)
    set(null)
    assert.ok(reaches(vowel, out), 'cut off by ' + time + ' s')
  }
  advance(1.1)
  set(null)
  assert.ok(!rack.feeds(out))
})

test('Gurgle Choir keeps a vowel of its pattern through many edits of the next strike', () => {
  const row = Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['cell' + i, i % 4 ? 35 : 40]))
  const { rack, advance, set, left } = choir({ ...row, span: 0, release: 900 })
  set({})
  rack.pulse(0, 0, .125, 110)
  advance(.44)
  rack.pulse(4, .5, .125, 110)
  const [vowel] = left()
  const { endTime } = vowel
  const turn = (now, settings) => {
    advance(now)
    set(settings)
    rack.refill(now, [{ step: 4, time: .5, seconds: .125, root: 110 }])
    assert.equal(left().filter(n => n.startTime === .5).length, 1, 'one strike is queued')
  }
  for (let i = 1; i <= 12; i++) turn(.44 + i * .004, { attack: 8 + i })
  assert.equal(vowel.endTime, endTime)
  // Backwards it reads another buffer.
  turn(.49, { bend: -1 })
  rack.stop()
})

test('notes that ring stay on their strip when the note input of an instrument changes', () => {
  for (const id of ids.filter(id => devices[id].midi && devices[id].create && devices[id].kind !== 'effect')) {
    const { ctx, nodes, advance } = graph(true)
    const [first, second] = [1, 2].map(() => ({ node: ctx.createGain(), gain: 1, pan: 0 }))
    const rack = createRack(ctx, Object.fromEntries(sources.map(name => [name, ctx.createGain()])), undefined,
      channel => channel === 1 ? first : second)
    const key = at => [{ at, note: 48, velocity: 100, duration: 1.5 }]
    const notes = { length: 16, channels: new Map([[1, key(0)], [2, key(2)]]) }
    const update = channel => rack.update({ [id]: { ...fresh(id), on: true, channel } }, 0, 110, 120, notes)
    const on = strip => nodes.filter(n => n.started && !n.ended && n.startTime <= ctx.currentTime && reaches(n, strip.node))
    update(1)
    rack.pulse(0, 0, .125, 110)
    advance(.05)
    const ringing = on(first).filter(n => n.endTime > .06)
    assert.ok(ringing.length, id + ' sounds')
    update(2)
    assert.deepEqual(ringing.filter(n => !on(first).includes(n)), [], id + ' keeps its old notes')
    assert.ok(!ringing.some(n => on(second).includes(n)), id + ' took them along')
    // Tin Harp plays its own steps on the key, and some of them rest.
    let heard = 0
    for (let step = 2; step < 6; step++) {
      rack.pulse(step, step / 8, .125, 110)
      advance(step / 8 + .05)
      heard += on(second).length
    }
    assert.ok(heard, id + ' plays the new input')
    // Each old note ends, and then nothing of the first input is left.
    for (let time = 1; time < 60 && rack.feeds(first.node); time += .5) {
      advance(time)
      update(2)
    }
    assert.ok(!rack.feeds(first.node), id + ' never ends')
    rack.stop()
  }
})

test('Music Constellation notemotelbox runs the notes of its channel through its cycles', () => {
  const patch = {
    ...fresh('notemotelbox').patch, ...plain.notemotelbox, division: 0, transpose: 2,
    pitchLength: 2, pitch1: 12, velocityLength: 2, velocity1: -50, durationLength: 4, duration3: 3, muteLength: 5, mute4: 1,
  }
  const hits = [0, 1, 2, 3, 4, 5].map(at => ({ at, note: 45, velocity: 100, duration: .05 }))
  const { started } = follow('notemotelbox', { channel: 3, patch }, hits)
  const [low] = started
  assert.deepEqual(started.map(n => [
    Math.round(n.startTime * 10), Math.round(12 * Math.log2(n.playbackRate.value / low.playbackRate.value)),
    Math.round(100 * loudness(n) / loudness(low)), +(n.stopTime - n.startTime).toFixed(3),
  ]), [[0, 0, 100, .05], [1, 12, 50, .05], [2, 0, 100, .05], [3, 12, 50, .3], [5, 12, 50, .05]])
})

/** A device on its own, with notes pressed straight into it. */
function solo(id, patch, offline) {
  const g = graph()
  if (offline) g.ctx.startRendering = () => {}
  const out = g.ctx.createGain()
  const unit = devices[id].create(g.ctx, out)
  const first = g.nodes.length
  const settings = { ...fresh(id).patch, ...plain[id], ...patch }
  return {
    ...g, unit, out,
    press: (time, note, velocity = 100, duration = .5, root = 110) =>
      unit.trigger(settings, { step: 0, time, seconds: .125, root }, note, velocity, duration),
    // The sources of notes. The pattern's own run from the start.
    get voices() { return g.nodes.slice(first).filter(n => n.started) },
  }
}
const players = Object.keys(followers)
// How many notes each device lets sound at once.
const polyphony = { floodbell: 8, mouthriver: 16 }

for (const id of players) {
  const limit = polyphony[id] ?? 64

  test('Music Constellation ' + id + ' plays the same notes live and in an export', () => {
    const run = (offline, tick) => {
      const { advance, press, voices, unit, ...own } = solo(id, {}, offline)
      let next = 0
      for (let now = 0; now < 3; now += tick) {
        advance(now)
        for (; next / 8 < now + .08; next++)
          // Lengths that keep the number of voices around the limit.
          for (let i = 0; i < limit / 4; i++) press(next / 8, 30 + (i * 7 + next * 5) % 60, 100, .03 + .08 * ((i * 5 + next * 3) % 11))
      }
      const played = own.nodes.filter(n => n.started && n.startTime < 2.5)
        .map(n => [n.startTime, n.endTime, n.playbackRate?.value ?? n.frequency.value].map(x => +x.toFixed(6)))
      unit.close()
      return played
    }
    assert.deepEqual(run(false, .016), run(true, 1024 / rate))
    const count = offline => {
      const { press, voices, ...own } = solo(id, {}, offline)
      const each = (press(.055, 40), own.nodes.filter(n => n.started && n.startTime).length)
      for (let i = 0; i <= limit; i++) press(.055, 30 + i)
      return own.nodes.filter(n => n.started && n.startTime && n.endTime > n.startTime).length / each
    }
    assert.deepEqual([count(false), count(true)], [limit, limit], 'the oldest gives way, without a click')
  })

  test('Music Constellation ' + id + ' stops every note, also one that gave way', () => {
    const own = solo(id)
    for (let i = 0; i < limit + 2; i++) own.press(.055, 30 + i % 64)
    own.advance(.01)
    own.unit.close()
    assert.ok(own.voices.length > limit)
    assert.deepEqual(own.voices.filter(n => n.endTime > .01).length, 0)
  })

  test('Music Constellation ' + id + ' takes back a queued note and spares the others', () => {
    const path = n => {
      const gains = []
      for (; n.kind !== 'WaveShaper' && n.kind !== 'BiquadFilter' && n.outputs.size === 1; [n] = n.outputs) if (n.gain) gains.push(n.gain)
      return gains
    }
    const listen = queue => {
      const own = solo(id, { decay: id === 'floodbell' ? 5000 : undefined })
      if (id === 'floodbell') own.unit.close()
      const it = id === 'floodbell' ? solo(id, { decay: 5000 }) : solo(id)
      for (let i = 0; i < limit; i++) it.press(0, 40 + i % 24, 100, 2)
      const kept = it.voices
      const paths = kept.map(path)
      it.advance(.02)
      if (queue) {
        it.press(.05, 70)
        it.press(.06, 71)
        it.advance(.03)
        it.unit.recall(.03)
        assert.deepEqual(it.voices.slice(kept.length).filter(n => n.endTime > .03), [], 'the queued notes are gone')
        it.press(.05, 72, 30)
        it.unit.recall(.03)
      }
      return kept.map((n, i) => [n.endTime, ...[.04, .052, .07, .1].map(t => paths[i].reduce((x, g) => x * g.at(t), 1))].map(x => +x.toFixed(9)))
    }
    assert.deepEqual(listen(true), listen(false))
  })
}

// Glacier Mill 77 plays a key as a stream of short grains, which it hands to the
// graph little by little. So it needs a clock, and tests of its own.
/** Play hits of [time, note, velocity, duration] for some seconds. `every` is
 * how often the host calls. `act` runs once at its time. The page can `stall` from
 * one time to another. */
function grind(hits, { seconds = 3, every = .016, patch = {}, act, offline, stall } = {}) {
  const own = solo('glaciermill', patch, offline)
  const settings = { ...fresh('glaciermill').patch, ...patch }
  let sent = 0, acted = false
  // A grain leaves the graph at its end, so follow it to the output while it is there.
  const paths = new Map(), readers = new Map()
  const trace = () => {
    for (let n of own.voices) {
      if (n.kind !== 'BufferSource' || n.loop || paths.has(n)) continue
      const gains = [], grain = n
      for (; n && n.kind !== 'WaveShaper'; [n] = n.outputs) if (n.kind === 'Gain') gains.push(n)
      // A key that was taken back at once never reached the output.
      if (!n) continue
      paths.set(grain, gains)
      const reader = connected(grain)
      if (!readers.has(reader)) readers.set(reader, [])
      readers.get(reader).push(grain)
      own.shaper = n
    }
  }
  for (let now = 0; now < seconds; now += every) {
    if (stall && now > stall[0] && now < stall[1]) continue
    own.advance(now)
    own.unit.update(settings, 110, 120)
    for (; hits[sent]?.[0] < now + .08; sent++) own.press(...hits[sent])
    trace()
    if (act && !acted && now >= act[0]) { acted = true; act[1](own, now) }
  }
  own.grains = [...paths.keys()]
  own.readers = [...readers.values()]
  /** The gains between a grain and the shared output. Each key has its own pair. */
  own.path = n => paths.get(n)
  own.levelAt = (n, time) => paths.get(n).reduce((x, { gain }) => x * gain.at(time), 1)
  return own
}
const even = { jitter: 0, lfo: 0, stereo: 0, spray: 0, flux: 0, mute: 0, spike: 0, fm: 0, motion: 0 }

test('Glacier Mill plays the pitch, the length and the velocity of a key', () => {
  for (const [note, hz] of [[45, 110], [57, 220], [64, 220 * 2 ** (7 / 12)]]) {
    const { grains, path, nodes, readers } = grind([[.1, note, 100, .5]], { patch: even })
    assert.ok(grains.length > 4)
    // The spectrum needs the whole window of each reader. Only the
    // very last one can end before it has enough cycles to resolve a semitone.
    for (const blocks of readers) {
      const data = Float32Array.from(blocks.flatMap(n => [...n.buffer.planes[0]]))
      if (data.length * hz / rate < 18) {
        assert.ok(Math.abs(blocks.at(-1).endTime - 1.2) < 1 / rate)
      } else rendered([{ buffer: { planes: [data] } }], hz)
    }
    const [amp, trim] = path(grains[0])
    assert.ok(grains.every(n => path(n)[0] === amp), 'one key, one envelope')
    // 10 ms up, held for .5 s, then 600 ms down.
    assert.deepEqual([.1, .11, .3, .6, .9, 1.2].map(t => +(amp.gain.at(t) * 508 / 100).toFixed(4)), [0, 1, 1, 1, .5, 0])
    assert.equal(trim.gain.value, 1)
    // The first grain is half over at the key, so the note starts at once.
    assert.equal(grains[0].startTime, .1)
    assert.equal(grains[1].startTime, .1)
    assert.notEqual(grains[0].buffer.planes[0][0], 0)
    assert.equal(Math.abs(grains[1].buffer.planes[0][0]), 0)
    assert.ok(grains.every(n => n.startTime < 1.2), 'no grain after the release')
    assert.ok(!nodes.some(n => n.started && n.kind === 'BufferSource' && n.startTime > .11 && n.startTime < .12))
  }
  const top = velocity => {
    const { grains, path } = grind([[.1, 60, velocity, .3]])
    return path(grains[0])[0].gain.top
  }
  assert.ok(Math.abs(top(127) / top(32) - 127 / 32) < 1e-9)
})

test('Glacier Mill holds a key for bars and ends it on time', () => {
  const { readers } = grind([[.1, 57, 100, 9]], { seconds: 12, patch: even })
  const starts = readers.map(([n]) => n.startTime).slice(1)
  const hop = starts[1] - starts[0]
  assert.ok(starts.every((t, i) => !i || Math.abs(t - starts[i - 1] - hop) < 1e-9), 'an even stream')
  assert.ok(starts.at(-1) < 9.7 && starts.at(-1) > 9.7 - 1.1 * hop)
})

test('Glacier Mill lets eight keys sound and gives way without a click', () => {
  const hits = Array.from({ length: 10 }, (_, i) => [.1 + i * .05, 50 + i, 100, 2])
  const { grains, path } = grind(hits, { seconds: 4 })
  const trims = [...new Set(grains.map(n => path(n)[1]))]
  assert.equal(trims.length, 10)
  // The two oldest keys fade over 5 ms when the ninth and the tenth come.
  assert.deepEqual(trims.map(({ gain }) => [.2, .499, .51, .56, 1].map(t => +gain.at(t).toFixed(3))),
    [[1, 1, 0, 0, 0], [1, 1, 1, 0, 0], ...Array(8).fill([1, 1, 1, 1, 1])])
  // The grains that were waiting already are silent. No new ones follow.
  assert.ok(grains.filter(n => path(n)[1] === trims[0]).every(n => n.startTime < .56), 'no grain for a silent key')
})

test('Glacier Mill takes back a queued key and what it pushed out', () => {
  const chord = Array.from({ length: 8 }, (_, i) => [.02, 48 + i, 100, 1])
  const plain = grind(chord, { patch: even })
  const back = grind(chord, { patch: even, act: [.5, (own, now) => {
    own.press(now + .06, 90)
    own.unit.recall(now + .01)
  }] })
  const shape = ({ grains, levelAt }) => grains.filter(n => n.endTime > .56 || n.startTime < .5)
    .map(n => [n.startTime, ...[.3, .565, .7, 1].map(t => levelAt(n, t))])
  assert.deepEqual(shape(back), shape(plain))
  const { unit, voices, advance } = grind(chord, { seconds: .3 })
  advance(.3)
  unit.close()
  assert.deepEqual(voices.filter(n => n.endTime > .3), [], 'Stop ends every grain')
})

test('Glacier Mill plays the same in an export as live', () => {
  const hits = Array.from({ length: 24 }, (_, i) => [i / 8, 40 + (i * 7) % 40, 60 + i, .05 + (i % 5) * .2])
  // A grain of a key that has given way is silent. How many of those there are
  // depends on how far ahead the host had asked.
  const heard = own => own.grains.filter(n => n.startTime < 2.9 && own.path(n)[1].gain.at(n.startTime + .001))
    .map(n => [n.startTime, n.skip, n.buffer.length, peak(n.buffer)].map(x => +(x ?? 0).toFixed(6)).join())
  const live = heard(grind(hits, { seconds: 3.2 }))
  const file = heard(grind(hits, { seconds: 3.2, every: 1024 / rate, offline: true }))
  assert.ok(live.length > 100)
  assert.deepEqual(file.sort(), live.sort())
})

test('Glacier Mill plays every grain of a dense chord live, and none late', () => {
  // More than 128 at once, which is where its pattern stops when the page is busy.
  const patch = { ...even, rate: 64, size: 1, stereo: 80 }
  const hits = Array.from({ length: 64 }, (_, i) => [.1 + Math.floor(i / 8) * .25, 60 + (i % 8) * 3, 100, .24])
  const audible = own => own.grains.filter(n => own.path(n)[1].gain.at(n.startTime + .001)).map(n => n.startTime.toFixed(6)).sort()
  const live = grind(hits, { patch }), file = grind(hits, { patch, every: 1024 / rate, offline: true })
  assert.deepEqual(audible(live), audible(file))
  // From the first moment of an export too.
  const [, ...opening] = grind([[0, 69, 100, 1]], { patch, every: 1024 / rate, offline: true }).grains.map(n => n.startTime)
  const hops = opening.slice(1, 9).map((t, i) => t - opening[i])
  assert.equal(opening[0], 0)
  assert.ok(hops.every(hop => hop > 0 && Math.abs(hop - hops[7]) < 1e-9), 'a grain waited for the host: ' + hops)
  // A page that stood still does not send all it missed at once.
  const { grains } = grind([[.05, 57, 100, 3]], { patch, stall: [1, 1.6] })
  // Only the readers actually overlapping the return of the clock can
  // resume together. The following attacks still have their normal spacing.
  const resumed = grains.filter(n => n.startTime > 1.55 && n.startTime < 1.7)
  const late = resumed.map(n => n.startTime).filter(t => t > resumed[0].startTime + 1 / rate)
  assert.ok(resumed.length - late.length <= 3)
  assert.ok(late.length > 4 && late.length < 12, late.length + ' grains')
  assert.equal(new Set(late.map(t => t.toFixed(4))).size, late.length)
})

test('Glacier Mill keeps its stream, its take and its last note through edits', () => {
  /** The device in a rack, with an analyser that hears a new pitch for every take. */
  const run = (moves, seconds, notes = []) => {
    const { ctx, nodes, advance } = graph(true)
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, ctx.createGain()]))
    const rack = createRack(ctx, buses)
    let slot = { ...fresh('glaciermill'), on: true }, sent = 0, step = 0
    const grid = { length: 16, channels: new Map([[3, notes]]) }
    for (let now = 0; now < seconds; now += .016) {
      advance(now)
      for (; moves[sent]?.[0] <= now; sent++) {
        const { patch, ...rest } = moves[sent][1]
        slot = { ...slot, ...rest, patch: { ...slot.patch, ...patch } }
      }
      rack.update({ glaciermill: slot }, now * 8, 110, 120, grid)
      const pulse = n => ({ step: n, time: n / 8, seconds: .125, root: 110, barSteps: 16, notes: grid })
      const ahead = Array.from({ length: Math.max(0, step - Math.ceil(now * 8)) }, (_, i) => pulse(Math.ceil(now * 8) + i))
      if (!rack.settled(now, ahead)) rack.refill(now, ahead)
      for (; step / 8 < now + .08; step++) rack.pulse(step, step / 8, .125, 110, { barSteps: 16, notes: grid })
    }
    return nodes.filter(n => n.kind === 'BufferSource' && n.started && !n.loop)
  }
  const starts = grains => grains.filter(n => n.startTime < 3.5).map(n => +n.startTime.toFixed(6))
  // A turned dial leaves the clock of the pattern alone.
  const turning = Array.from({ length: 40 }, (_, i) => [1 + i * .05, { patch: { spray: i % 2 } }])
  assert.deepEqual(starts(run(turning, 4)), starts(run([], 4)))

  // Off during a held key: the grains that began may finish.
  const key = [{ at: 0, note: 57, velocity: 100, duration: 1.9 }]
  const played = run([[0, { channel: 3 }], [1, { on: false }]], 1.6, key).filter(n => n.startTime < 1)
  assert.ok(played.length > 8)
  for (const n of played) assert.ok(n.endTime >= n.startTime + n.buffer.duration - (n.skip ?? 0) - 1e-6, 'a grain was cut at ' + n.endTime)
})

test('Glacier Mill keeps a chord of loud keys below full scale', () => {
  for (const id of ['Default', ...devices.glaciermill.presets.map(p => p.name)]) {
    const patch = devices.glaciermill.presets.find(p => p.name === id)?.patch
    const level = notes => {
      const { grains, levelAt, shaper } = grind(Array.from({ length: notes }, (_, i) => [.02, 45 + 5 * i, 127, .5]), { seconds: 1.2, patch })
      const sum = new Float32Array(1.2 * rate)
      for (const n of grains) {
        const [data] = n.buffer.planes
        const from = Math.round(n.startTime * rate), skip = Math.round(n.skip * rate)
        for (let i = from, level = 0; i < sum.length && i - from + skip < data.length; i++) {
          if ((i - from) % 32 === 0) level = levelAt(n, i / rate)
          sum[i] += level * data[i - from + skip]
        }
      }
      const { curve } = shaper, middle = (curve.length - 1) / 2
      return sum.reduce((max, x) => Math.max(max, Math.abs(curve[Math.round(middle + middle * Math.max(-1, Math.min(1, x)))])), 0)
    }
    const one = level(1), chord = level(8)
    assert.ok(one > .05 && one < .6, id + ' one key ' + one)
    assert.ok(chord > one && chord < .95, id + ' chord ' + chord)
  }
})

test('Music Constellation facets finishes the note under one that is taken back', () => {
  const voice = play => {
    const { ctx, nodes, advance } = graph()
    const unit = devices.facets.create(ctx, ctx.createGain())
    const patch = { ...fresh('facets').patch, S0: 60 }
    const press = (time, note, duration) => unit.trigger(patch, { step: 0, time, seconds: .125, root: 110 }, note, 100, duration)
    play(press, advance, unit)
    const { gain } = nodes.find(n => n.kind === 'Gain' && n.gain.events.some(e => e.ramp))
    const { frequency } = nodes.find(n => n.kind === 'Oscillator')
    return Array.from({ length: 60 }, (_, i) => [gain.at(.2 + i / 50), Math.log2(frequency.at(.2 + i / 50))])
  }
  for (const [duration, at] of [[.5, .3], [.5, .55]]) {
    const alone = voice(press => press(0, 57, duration))
    const back = voice((press, advance, unit) => {
      press(0, 57, duration)
      advance(at - .06)
      press(at, 69, .5)
      advance(at - .03)
      unit.recall(at - .03)
    })
    alone.forEach(([level, pitch], i) => {
      assert.ok(Math.abs(back[i][0] - level) < .02, 'level ' + back[i][0] + ' for ' + level + ' at ' + i)
      assert.equal(back[i][1], pitch)
    })
  }
})

test('Facets recalls future attacks without changing an earlier release, tuning or held key', () => {
  function automation(duration, extra, chord) {
    const { ctx, nodes, advance } = graph()
    const unit = devices.facets.create(ctx, ctx.createGain())
    const patch = { ...fresh('facets').patch, gate: 50, R0: 50, S0: 70 }
    const play = (time, note, length, p = patch, root = 110) =>
      unit.trigger(p, { step: 2, time, seconds: .125, root }, note, 110, length)
    play(.125, 48, duration)
    if (chord) {
      play(.29, 57, .31)
      play(.29, 62, .12)
    }
    if (extra) {
      play(.5, 73, .12, { ...patch, transpose: 8, S0: 8 }, 135)
      play(.75, 77, .12)
      advance(.245)
      unit.recall(.5)
      unit.recall(.5)
    }
    const lanes = nodes.flatMap(n => [n.gain, n.frequency, n.offset, n.detune, n.pan].filter(x => x?.events.length))
    return { until: unit.lastSound(), lanes: lanes.map(x => x.events) }
  }
  // Exactly at the cut, inside its 3 ms lead, still held, and underneath a chord.
  for (const [duration, chord] of [[.25, false], [.249, false], [.72, false], [.72, true]]) {
    const expected = automation(duration, false, chord)
    const actual = automation(duration, true, chord)
    assert.equal(actual.until, expected.until)
    assert.equal(actual.lanes.length, expected.lanes.length)
    expected.lanes.forEach((events, i) => {
      assert.equal(actual.lanes[i].length, events.length)
      events.forEach((event, j) => { assert.deepEqual(actual.lanes[i][j], event) })
    })
  }
})

test('Facets can retract an attack during its fade without a jump or a stuck tail', () => {
  for (const replace of [false, true]) {
    const { ctx, nodes, advance } = graph()
    const unit = devices.facets.create(ctx, ctx.createGain())
    const patch = { ...fresh('facets').patch, gate: 50, R0: 50, A0: 10, D0: 20, S0: 90 }
    const press = (time, note, duration) =>
      unit.trigger(patch, { step: 2, time, seconds: .125, root: 110 }, note, 127, duration)
    press(.125, 48, .4)
    press(.5, 73, .12)
    const { gain } = nodes.find(n => n.kind === 'Gain' && n.gain.events.some(e => e.ramp))
    const now = .4985
    const level = gain.at(now)
    assert.ok(level > .1 && level < .8)
    advance(now)
    unit.recall(.5)
    if (replace) press(.5, 74, .12)
    assert.ok(Math.abs(gain.at(now) - level) < 1e-6)
    assert.ok(gain.at(.53) > .5)
    assert.ok(Math.abs(gain.at(1)) < 1e-6)
  }
})

test('Facets keeps the earlier attack when a delayed key was queued first', () => {
  function voice(order) {
    const { ctx, nodes } = graph()
    const unit = devices.facets.create(ctx, ctx.createGain())
    for (const [time, note] of order)
      unit.trigger(fresh('facets').patch, { step: 2, time, seconds: .125, root: 110 }, note, 110, .2)
    unit.recall(.45)
    const { frequency } = nodes.find(n => n.kind === 'Oscillator')
    return [frequency.at(.41), frequency.at(.51), unit.lastSound()]
  }
  const first = [.125, 48], middle = [.4, 54], last = [.5, 69]
  assert.deepEqual(voice([first, last, middle]), voice([first, middle]))
})

test('Music Constellation gives every key its own pitch', () => {
  const pitch = { confluence: n => n.playbackRate, notemotelbox: n => n.playbackRate, floodbell: n => n.frequency }
  for (const [id, read] of Object.entries(pitch)) for (const root of [55, 110]) {
    const hz = Array.from({ length: 128 }, (_, note) => {
      const own = solo(id)
      own.press(0, note, 100, .5, root)
      return read(own.voices[0]).value
    })
    // The oscillators stop short of half the sample rate.
    const top = id === 'confluence' || id === 'notemotelbox' ? 128 : 100
    for (let note = 0; note < top; note++) assert.ok(Math.abs(12 * Math.log2(hz[note] / hz[45]) - note + 45) < 1e-6, id + ' note ' + note)
  }
})

test('Music Constellation lets go of its pattern when a slot starts to follow a channel', () => {
  const silence = { length: 16, channels: new Map() }
  const notes = { length: 16, channels: new Map([[3, [{ at: 15, note: 57, velocity: 100, duration: 3 }]]]) }
  for (const id of [...players, 'facets', 'glaciermill']) {
    const { ctx, nodes, advance } = graph()
    const buses = Object.fromEntries(sources.map(name => [name, ctx.createGain()]))
    const rack = createRack(ctx, buses)
    const patch = { ...fresh(id).patch, ...plain[id], ...(id === 'facets' && { held: 1 }) }
    const run = (from, to, channel, grid) => {
      for (let step = from; step < to; step++) {
        advance(step / 10)
        update({ [id]: { ...fresh(id), on: true, patch, channel } }, step, grid)
        rack.pulse(step, step / 10 + .05, .1, 110)
      }
    }
    // A device fades out, and the next tick closes it.
    const update = (state, step, grid) => {
      rack.update(state, step, 110, 150, grid)
      advance(ctx.currentTime + .02)
      rack.update(state, step, 110, 150, grid)
    }
    const left = () => nodes.filter(n => n.started && !n.ended && reaches(n, buses.Synth))
    // Sources report no end in this graph, so the host closes a device at once. Only
    // Gurgle Choir tells it that a syllable goes on, which then ends by itself.
    const stays = (list, now) => list.filter(n => (n.endTime > now || reaches(n, buses.Synth)) &&
      !(id === 'mouthriver' && n.startTime <= now && n.endTime < 5))
    run(0, 8, 0, silence)
    const pattern = left()
    run(8, 9, 3, silence)
    assert.deepEqual(stays(pattern, .8 + .02), [], id + ' still runs its pattern')
    // Its oscillators run until it is closed, after the key. The test below hears that.
    if (id === 'facets') {
      rack.stop()
      continue
    }
    run(9, 16, 3, notes)
    const held = left()
    assert.ok(held.length, id + ' plays the channel')
    run(16, 17, 0, notes)
    assert.deepEqual(stays(held, 1.6 + .02), [], id + ' still holds a key')
    // Without its device, what a pattern or a key left behind has to end by itself.
    run(17, 20, 0, silence)
    update({}, 20)
    assert.ok(left().every(n => n.endTime < 9), id + ' drones on without its device')
    run(20, 32, 3, notes)
    update({}, 32)
    assert.ok(left().every(n => n.endTime < 13), id + ' holds a key without its device')
    rack.stop()
  }
})

test('Faucet Facets plays its key to the end of the release after it is switched off', () => {
  const { ctx, nodes, advance } = graph(true)
  const out = ctx.createGain()
  const rack = createRack(ctx, { Synth: out })
  const slot = { ...fresh('facets'), on: true, channel: 1 }
  const notes = { length: 16, channels: new Map([[1, [{ at: 0, note: 57, velocity: 100, duration: .5 }]]]) }
  rack.update({ facets: slot }, 0, 110, 120, notes)
  rack.pulse(0, 0, .125, 110)
  // The last ramp of its level is the end of the release.
  const levels = nodes.filter(n => n.kind === 'Gain').map(n => n.gain.events).find(e => e.length > 50)
  const { time: end } = levels.at(-1)
  assert.ok(end >= .5 && end < 2, end + ' s')
  const sounds = () => nodes.some(n => n.kind === 'Oscillator' && !n.ended && reaches(n, out))
  for (const time of [.1, .4, end - .01]) {
    advance(time)
    rack.update({}, 0, 110, 120, notes)
    assert.ok(sounds() && rack.feeds(out), 'cut off by ' + time)
  }
  advance(end + .01)
  rack.update({}, 0, 110, 120, notes)
  assert.ok(!sounds() && !rack.feeds(out))
})

// These play a drone or a pattern of their own, which the rack does not know of. It took
// them for silent and cut them off between two samples.
test('an instrument that plays by itself fades when it is switched off', () => {
  for (const id of ['foreverfalls', 'glaciermill', 'glasslake', 'facets', 'windover',
    'cinderpool', 'sluicebox', 'looptavern', 'fogparlor']) {
    const { ctx, nodes, advance } = graph(true)
    const out = ctx.createGain()
    const rack = createRack(ctx, Object.fromEntries(sources.map(name => [name, name === 'Synth' ? out : ctx.createGain()])))
    const slot = { ...fresh(id), on: true }
    const step = n => {
      advance(n / 8)
      rack.update({ [id]: slot }, n, 110, 120)
      rack.pulse(n, n / 8 + .05, .125, 110)
    }
    for (let n = 0; n < 8; n++) step(n)
    const [{ gain }, ...others] = nodes.filter(n => n.outputs.has(out))
    assert.deepEqual([gain.at(.875), others.length], [slot.level / 100, 0], id)
    advance(.9)
    rack.update({}, 7.2, 110, 120)
    // The test graph reads a glide as its target. It lasts 16 ms.
    assert.equal(gain.events.at(-1).n, 0, id + ' goes to zero')
    for (const time of [.904, .912]) {
      advance(time)
      rack.update({}, 7.3, 110, 120)
      assert.ok(rack.feeds(out), id + ' is cut off after ' + (time - .9) + ' s')
    }
    advance(.917)
    rack.update({}, 7.35, 110, 120)
    assert.ok(!rack.feeds(out), id + ' stays connected')
    assert.ok(!nodes.some(n => n.started && !n.ended && reaches(n, out)), id + ' goes on')
    rack.stop()
  }
})

test('Music Constellation renders a strike once, before its note or with it', () => {
  for (const id of ['watershed', 'ripplewell']) {
    const own = solo(id)
    let made = 0
    const { createBuffer } = own.ctx
    own.ctx.createBuffer = (...args) => (made++, createBuffer(...args))
    const patch = { ...fresh(id).patch, attack: 3 }
    const frame = { step: 0, time: 0, seconds: .1234, root: 110 }
    const { prepare } = devices[id]
    assert.equal(prepare(own.ctx, patch, frame, 61, true), true)
    assert.equal(made, 0, 'asking does no work')
    assert.equal(prepare(own.ctx, patch, frame, 61), true)
    assert.equal(prepare(own.ctx, patch, { ...frame, time: 9, seconds: .1234 + 1e-12 }, 61, true), false)
    own.unit.trigger(patch, frame, 61, 100)
    assert.equal(made, 1, id + ' finds its strike')
    own.unit.close()
    const { ctx } = graph()
    assert.equal(prepare(ctx, patch, frame, 61, true), false, 'the next context still has it')
    assert.equal(prepare(ctx, { ...patch, attack: 4 }, frame, 61, true), id === 'ripplewell')
  }
})

test('Music Constellation keeps the strikes used last within its limit, and never fewer than can sound', () => {
  const store = strikeStore(100 * 400)
  const made = []
  const get = (key, length = 100) => store.get(key, () => (made.push(key), buffer(1, length, rate)))
  const keys = Array.from({ length: 100 }, (_, i) => i)
  for (const key of [...keys, 0]) get(key)
  assert.deepEqual(made, keys)
  get(100)
  assert.deepEqual([0, 1, 2, 100].map(store.has), [true, false, true, true], '1 was used longest ago')
  // A turn of a dial needs the long strikes of a chord twice, old and new.
  for (let i = 0; i < 64; i++) get('long' + i, 5000)
  assert.ok(Array.from({ length: 64 }, (_, i) => 'long' + i).every(store.has))
  assert.ok(!keys.some(store.has))
})

/** Add up what the buffers of a device play, through its gains and its limiter. */
function mixdown(nodes, seconds) {
  const sum = new Float32Array(seconds * rate)
  let curve
  for (const source of nodes.filter(n => n.started && n.buffer)) {
    const gains = []
    let n = source
    for (; n.kind !== 'WaveShaper'; [n] = n.outputs) if (n.gain) gains.push(n.gain)
    curve = n.curve
    const [data] = source.buffer.planes
    const from = Math.ceil(source.startTime * rate), to = Math.min(sum.length, source.endTime * rate)
    let level = 0
    for (let i = from; i < to; i++) {
      if ((i - from) % 32 === 0) level = gains.reduce((x, gain) => x * gain.at(i / rate), 1)
      sum[i] += level * (data[Math.round((source.skip + (i / rate - source.startTime) * source.playbackRate.value) * source.buffer.sampleRate)] ?? 0)
    }
  }
  const middle = (curve.length - 1) / 2
  return { sum, out: sum.map(x => curve[Math.round(middle + middle * Math.max(-1, Math.min(1, x)))]) }
}

test('Music Constellation chords stay loud and below full scale', () => {
  for (const id of ['watershed', 'ripplewell', 'confluence', 'notemotelbox']) {
    const play = (notes, velocity) => {
      const own = solo(id)
      for (let i = 0; i < 8; i++) for (let k = 0; k < notes; k++) own.press(i / 4, 36 + (5 * k + i) % 48, velocity)
      return mixdown(own.voices, 2.5)
    }
    const top = data => data.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
    const one = play(1, 127), chord = play(8, 127), wall = play(40, 127)
    assert.ok(top(one.out) > .02 && top(one.out) < .5, id + ' one note ' + top(one.out))
    assert.ok(top(chord.out) > 1.2 * top(one.out) && top(chord.out) < .95, id + ' chord ' + top(chord.out))
    assert.ok(top(wall.out) >= top(chord.out) && top(wall.out) < .95, id + ' wall ' + top(wall.out))
  }
})

const cutGrains = nodes => nodes.filter(n => n.kind === 'BufferSource' && n.started && !n.loop)
const connected = node => [...node.outputs][0]
const millSlot = (patch = {}) => ({
  ...fresh('glaciermill'), on: true, channel: 1,
  patch: { ...fresh('glaciermill').patch, ...even, track: 0, rate: 32, size: 1, ...patch },
})

test('Glacier Mill has both readers of every key ready together for a short chord of long grains', () => {
  const own = solo('glaciermill', { ...even, track: 0, rate: 4, size: 4, stereo: 75, fm: 3 })
  const { ctx, press, unit } = own
  // Charge 2 µs per stereo frame, like a busy page. This makes the
  // scheduling test independent of how fast this machine runs today.
  let frames = 0
  ctx.createBuffer = (channels, length, rate) => {
    if (channels === 2) {
      frames += length
      ctx.currentTime = frames / 500000
    }
    return buffer(channels, length, rate)
  }
  for (let i = 0; i < 8; i++) press(.055, 57 + i, 127, .08)
  const first = cutGrains(own.nodes).filter(n => n.startTime === .055)
  assert.equal(first.length, 16)
  assert.ok(ctx.currentTime < .055, frames + ' frames at the attack')
  assert.ok(first.every(n => peak(n.buffer) > 0))
  ctx.createBuffer = buffer
  // Each of the sixteen readers continues to the end of the release, without
  // gaps, and without booking unused seconds of audio beyond the key.
  const through = new Map()
  const trace = () => {
    for (const n of cutGrains(own.nodes)) {
      if (!connected(n) || n.counted) continue
      n.counted = true
      const from = through.get(connected(n)) ?? .055
      assert.ok(Math.abs(from - n.startTime) < 1 / rate, 'gap in a long grain')
      through.set(connected(n), n.endTime)
    }
  }
  trace()
  for (let i = 1; i < 48; i++) {
    own.advance(i * .016)
    unit.update(millSlot({ rate: 4, size: 4, stereo: 75 }).patch, 110, 120)
    trace()
  }
  assert.equal(through.size, 16)
  for (const end of through.values()) assert.ok(Math.abs(end - .735) < 1 / rate, end)
  unit.close()
})

test('Glacier Mill keeps both long readers ahead of a 4096-frame live output', () => {
  const own = solo('glaciermill', { ...even, track: 0, rate: 4, size: 4 })
  const batch = 4096 / rate
  own.ctx.baseLatency = batch
  own.press(.055, 57, 127, .5)
  for (let i = 1; i <= 4; i++) {
    const to = i * batch
    const ready = cutGrains(own.nodes).filter(n => n.startTime < to && n.endTime >= to)
    assert.equal(ready.length, 2, 'both readers must be booked through ' + to)
    own.advance(to)
    own.unit.update(millSlot({ rate: 4, size: 4 }).patch, 110, 120)
  }
  own.unit.close()
})

test('Glacier Mill joins a late key at the sounding sample and keeps its note-off', () => {
  const listen = now => {
    const own = solo('glaciermill', { ...even, rate: 4, size: 4, track: 0 })
    own.advance(now)
    own.press(.05, 57, 127, .08)
    own.advance(.07)
    own.unit.update(millSlot({ rate: 4, size: 4 }).patch, 110, 120)
    const grains = cutGrains(own.nodes)
    const when = .074
    const values = grains.filter(n => n.startTime <= when && n.endTime > when)
      .map(n => n.buffer.planes[0][Math.round((when - n.startTime + n.skip) * rate)])
    const end = own.voices.find(n => n.loop).endTime
    own.unit.close()
    return { values, end }
  }
  const timely = listen(0)
  assert.equal(timely.values.length, 2)
  assert.deepEqual(listen(.07), timely)
})

function millSong(t, slot = millSlot()) {
  const song = new music.MusicProject()
  t.after(() => song.close())
  song.routeAudio(1, 'Bells')
  song.sequence.clock(120, 16)
  song.sequence.setChannel(1, { volume: 127 })
  song.sequence.setStep(1, 1, { note: 57, velocity: 127, gate: 100, time: 15 })
  song.setConstellation({ glaciermill: slot })
  return song
}
function millGraph(offline = false, destination = {}) {
  const g = graph(true)
  const ports = new Map()
  g.ctx.destination = destination
  if (offline) g.ctx.startRendering = async () => {}
  g.ctx.input = id => {
    if (!ports.has(id)) ports.set(id, g.ctx.createGain())
    return ports.get(id)
  }
  return g
}

test('Glacier Mill reads Eddy Spaghetti at each grain on the swung song clock, live and offline', t => {
  const song = millSong(t, millSlot({ rate: 56 }))
  const play = offline => {
    const { ctx, nodes, advance } = millGraph(offline)
    const start = offline ? 0 : .055, tick = offline ? 1024 / rate : .016
    const rack = music.startRack(song, ctx, ctx, start, start, start + 2)
    for (let i = 1; i * tick < start + 1.55; i++) {
      advance(i * tick)
      rack.pump(ctx.currentTime)
    }
    const result = cutGrains(nodes).filter(n => n.startTime - start < 1.45).map(n => [
      +(n.startTime - start).toFixed(8), n.buffer.length,
      createHash('sha256').update(n.buffer.planes[0]).update(n.buffer.planes[1]).digest('hex'),
    ])
    rack.close()
    // A continuation block may be queued before or after the next
    // reader. Compare the signals in the order that they sound.
    return result.sort(([a], [b]) => a - b)
  }
  const steady = play(false)
  assert.deepEqual(steady, play(true))
  song.setConstellation({
    ...song.constellation,
    eddyfield: { ...fresh('eddyfield'), on: true, level: 100, destinations: ['glaciermill/rate', '', '', ''] },
  })
  for (const audioSwing of [0, 25]) {
    song.tune({ audioSwing })
    const live = play(false)
    assert.notDeepEqual(live, steady)
    assert.deepEqual(live, play(true))
  }
})

for (const change of ['power', 'channel']) {
  test('Glacier Mill releases on the original strip after changing ' + change, t => {
    const song = millSong(t)
    song.routeAudio(2, 'Field')
    const channel = change === 'power' ? 1 : 2
    song.sequence.setStep(channel, 13, { note: 62, velocity: 127, time: 1 })
    for (const patch of [{}, { rate: 4, size: 4, stereo: 75 }]) {
      const { ctx, nodes, advance } = millGraph()
      const slot = millSlot(patch)
      const set = edit => song.setConstellation({ glaciermill: { ...slot, ...edit } })
      set({})
      const rack = music.startRack(song, ctx, ctx, .055, .055, 2)
      const key = nodes.find(n => n.loop)
      const amp = connected(key).gain
      for (let i = 1; i <= 90; i++) {
        advance(i * .016)
        if (i === 32) set(change === 'power' ? { on: false } : { channel: 2 })
        if (i === 45 && change === 'power') set({ on: true })
        rack.pump(ctx.currentTime)
        if (i === 32 || i === 63) {
          const audible = cutGrains(nodes).filter(n => n.startTime <= ctx.currentTime && n.endTime > ctx.currentTime)
          assert.ok(audible.some(n => reaches(n, ctx.input('Bells'))), 'the tail stays on channel 1')
          assert.ok(audible.every(n => !reaches(n, ctx.input('Field'))))
        }
      }
      assert.equal(nodes.filter(n => n.loop && n.started).length, 1, 'no second attack')
      assert.ok(Math.abs(amp.at(.812) / amp.at(.512) - .5) < 1e-6, 'halfway down the 600 ms release')
      assert.ok(Math.abs(key.endTime - 1.112) < 1e-6)
      assert.ok(cutGrains(nodes).every(n => n.endTime <= 1.112 + 1e-9))
      for (let i = 91; i <= 100; i++) {
        advance(i * .016)
        rack.pump(ctx.currentTime)
      }
      const keys = nodes.filter(n => n.loop && n.started)
      assert.equal(keys.length, 2, 'the next attack plays')
      assert.ok(Math.abs(keys[1].startTime - 1.555) < 1e-6)
      assert.ok(reaches(keys[1], ctx.input(channel === 1 ? 'Bells' : 'Field')))
      rack.close()
    }
  })
}

async function changeMillTempo(t, lift = false) {
  const { song, s, ctx, transport, run, midi } = desk(t, music)
  Object.assign(ctx, {
    createAnalyser: () => ctx.node(), createChannelSplitter: () => ctx.node(), createWaveShaper: () => ctx.node(),
    createBiquadFilter: () => ctx.node({ Q: {}, gain: {}, frequency: { setValueCurveAtTime() {} } }),
    createBuffer: (numberOfChannels, length, sampleRate) => new Sound({ numberOfChannels, length, sampleRate }),
  })
  s.clock(120, 16)
  song.tune({ audioSwing: 25 })
  s.setStep(1, 2, { note: 57, velocity: 127, gate: 100, time: 6 })
  song.setConstellation({ glaciermill: millSlot() })
  await transport.play()
  assert.equal(transport.error, '')
  if (lift) {
    run(.275)
    song.setConstellation({ glaciermill: { ...millSlot(), on: false } })
    run(.315)
    song.setConstellation({ glaciermill: millSlot() })
  }
  run(.35)
  s.clock(90)
  for (let i = 0; i < 6; i++) await null
  run(1.55)
  return { ctx, midi }
}

test('Glacier Mill keeps a swung key to the MIDI note-off at the new tempo', async t => {
  const { ctx, midi } = await changeMillTempo(t)
  const grains = ctx.players.filter(n => !n.loop && n.buffer?.numberOfChannels === 2)
  assert.ok(grains.some(n => n.begin > .8), 'the key is still playing')
  const off = midi().findLast(({ bytes }) => bytes[0] === 0x80 && bytes[1] === 57)
  assert.ok(off && off.at > .8)
  const held = ctx.players.filter(n => n.loop && n.buffer?.length === 128)
  assert.ok(Math.abs(held.at(-1).end - off.at - .6) < 1e-6)
})

test('an instrument has its full level at the first attack, live and in an export', t => {
  const song = millSong(t)
  const slot = { ...fresh('stackshack'), on: true, level: 60 }
  /** The gain of the instrument `time` seconds in. It glides with a time constant of 12 ms. */
  const levelAt = ({ first, events }, time) => {
    let level = first, last = 0, target = first
    const glide = at => target + (level - target) * Math.exp(-(at - last) / .012)
    for (const e of events.filter(e => e.time <= time)) [level, last, target] = [glide(e.time), e.time, e.n]
    return glide(time)
  }
  const play = (offline, start, power = 0) => {
    const { ctx, nodes, advance } = millGraph(offline)
    song.setConstellation({ stackshack: { ...slot, on: !power } })
    const rack = music.startRack(song, ctx, ctx, start, start, start + 4)
    if (power) {
      advance(power)
      song.setConstellation({ stackshack: slot })
      rack.pump(power)
    }
    const gate = nodes.find(n => n.outputs.has(ctx.input('Synth')))
    const { gain } = nodes.find(n => n.kind === 'Gain' && n.outputs.has(gate))
    rack.close()
    return time => +levelAt(gain, time).toFixed(3)
  }
  const exported = play(true, 0), live = play(false, .055)
  assert.equal(exported(0), .6)
  assert.equal(live(.055), .6)
  // One that comes in later still fades in.
  const added = play(false, .055, 1)
  assert.deepEqual([added(1), added(1.2)], [0, .6])
})

test('Glacier Mill does not pick a released key back up on the next tempo change', async t => {
  const { ctx } = await changeMillTempo(t, true)
  const held = ctx.players.filter(n => n.loop && n.buffer?.length === 128)
  assert.equal(held.length, 1)
})

// Grab the last two seconds through the same analyser taps as Grab Falls.
// A constant signal, unlike the snow, gives a known value at the window peak.
function grabFalls(song, hz = 0) {
  const { ctx, nodes, advance } = millGraph()
  const rack = music.startRack(song, ctx, ctx, 0, 0, 8)
  for (const tap of nodes.filter(n => n.kind === 'Analyser')) {
    tap.getFloatTimeDomainData = data => {
      for (let i = 0; i < data.length; i++)
        data[i] = .85 * Math.cos(2 * Math.PI * hz * (ctx.currentTime + (i - data.length) / rate))
    }
  }
  for (let i = 1; i <= 128; i++) {
    advance(i / 64)
    rack.pump(ctx.currentTime)
  }
  const reading = music.readHopper(song.constellation.glaciermill.patch)
  assert.equal(reading?.seconds, 2)
  rack.close()
  return { reading, destination: ctx.destination }
}
const grabbing = { take: 1, seconds: 2, position: 250, velocity: 127 }
function onTake(nodes) {
  const first = cutGrains(nodes).filter(n => n.startTime < .06)
  assert.ok(first.length >= 2)
  return first.some(n => n.buffer.planes.every(side => side[Math.round(n.skip * rate)] > .44))
}
function playMill(song, dest) {
  const { ctx, nodes } = millGraph(false, dest)
  const rack = music.startRack(song, ctx, ctx, .055, .055, 2)
  const result = onTake(nodes)
  rack.close()
  return result
}

test('Glacier Mill saves the first attack for the kept take, including a cold Play', async t => {
  const { indexedDB } = globalThis
  t.after(() => { if (indexedDB) globalThis.indexedDB = indexedDB; else delete globalThis.indexedDB })
  const kept = new Map()
  globalThis.indexedDB = {
    open() {
      const store = {
        get(key) {
          const request = { result: kept.get(key) }
          queueMicrotask(() => { request.onsuccess(); tx.oncomplete() })
          return request
        },
        add(ice, key) { kept.set(key, ice) },
      }
      const tx = { objectStore: () => store }
      const request = { result: { transaction: () => tx, close() {} } }
      queueMicrotask(() => request.onsuccess())
      return request
    },
  }
  const { reading } = grabFalls(millSong(t, millSlot(grabbing)))
  const key = await reading.keep()
  for (const offline of [true, false]) {
    const saved = millSong(t, millSlot({ ...grabbing, kept: key }))
    const { ctx, nodes } = millGraph(offline)
    if (!offline) await music.prepareRack(saved, ctx, 0, () => true)
    const rack = music.startRack(saved, ctx, ctx, 0, 0, 2)
    await rack.ready
    assert.ok(onTake(nodes), offline ? 'Export' : 'Play')
    rack.close()
  }
  const missing = millSong(t, millSlot({ ...grabbing, kept: key + 1 }))
  const { ctx } = millGraph()
  await music.prepareRack(missing, ctx, 0, () => true)
  assert.equal(playMill(missing), false, 'a missing recording plays snow')
})

test('Glacier Mill keeps a grab across power and a new output, only for that song and request', t => {
  const slot = millSlot(grabbing)
  const song = millSong(t, slot)
  const { destination } = grabFalls(song)
  const other = millSong(t, slot)
  // The waveform and Keep button must also belong to this project, even
  // when a modulator gives the sound engine a copy of the panel's patch.
  song.setConstellation({
    glaciermill: slot,
    eddyfield: { ...fresh('eddyfield'), on: true, destinations: ['glaciermill/spray', '', '', ''] },
  })
  const { ctx } = millGraph()
  const rack = music.startRack(song, ctx, ctx, 0, 0, 2)
  t.after(() => rack.close())
  assert.equal(music.readHopper(song.constellation.glaciermill.patch)?.seconds, 2)
  assert.equal(music.readHopper(other.constellation.glaciermill.patch), undefined, 'Keep cannot borrow a grab')
  rack.close()
  assert.equal(playMill(other, destination), false, 'another song on the same output')
  song.setConstellation({ glaciermill: { ...slot, on: false } })
  song.setConstellation({ glaciermill: slot })
  assert.ok(playMill(song), 'power on with a new output')
  const output = millGraph(false, destination)
  const playing = music.startRack(song, output.ctx, output.ctx, 0, 0, 2)
  song.setConstellation({ glaciermill: millSlot({ ...grabbing, seconds: 16 }) })
  playing.pump(0, true)
  assert.equal(music.readHopper(song.constellation.glaciermill.patch), undefined, 'new length while playing')
  playing.close()
  assert.equal(playMill(song, destination), false, 'new length with the same counter')
})

test('Glacier Mill exports the grab that was in memory at the moment of export', async t => {
  const { OfflineAudioContext, AudioBuffer } = globalThis
  t.after(() => {
    if (OfflineAudioContext) globalThis.OfflineAudioContext = OfflineAudioContext
    else delete globalThis.OfflineAudioContext
    if (AudioBuffer) globalThis.AudioBuffer = AudioBuffer
    else delete globalThis.AudioBuffer
  })
  const song = millSong(t, millSlot(grabbing))
  grabFalls(song)
  const { ctx, nodes } = millGraph(true)
  globalThis.AudioBuffer = Sound
  globalThis.OfflineAudioContext = class {
    constructor(_, length) {
      Object.assign(this, ctx, { length, async startRendering() { return new Sound({ length }) }, close() {}, submix() {}, updateScene() {}, schedule() {}, suspend() {} })
    }
  }
  const rendering = music.renderSong(song, .02)
  song.setConstellation({ glaciermill: millSlot() })
  await rendering
  assert.ok(onTake(nodes))
})

test('Glacier Mill crosses the end of a grabbed tone as smoothly as its middle', t => {
  const song = millSong(t, millSlot({ ...grabbing, rate: 8 }))
  const { destination } = grabFalls(song, 110.25)
  function step(position) {
    song.setConstellation({ glaciermill: millSlot({ ...grabbing, position, rate: 8 }) })
    const { ctx, nodes, advance } = millGraph(false, destination)
    const rack = music.startRack(song, ctx, ctx, 0, 0, 1)
    // Follow the second reader through every block of the same grain.
    const filter = connected(cutGrains(nodes).filter(n => n.startTime === 0)[1])
    const data = []
    let cursor = 0
    for (let i = 1; i <= 17; i++) {
      for (; cursor < nodes.length; cursor++) {
        const n = nodes[cursor]
        if (n.buffer && connected(n) === filter) data.push(...n.buffer.planes[0])
      }
      advance(i * .016)
      rack.pump(ctx.currentTime)
    }
    rack.close()
    assert.equal(data.length, 12000)
    return data.reduce((max, x, i) => i ? Math.max(max, Math.abs(x - data[i - 1])) : max, 0)
  }
  const clean = step(438), seam = step(938)
  assert.ok(clean > .006 && clean < .007)
  assert.ok(seam < 1.5 * clean, seam + ' across the seam, ' + clean + ' within the take')
})

test('Glacier Mill guards the sum after hard pan without turning down the quieter chord', () => {
  const { ctx, nodes, advance } = graph(true)
  const target = ctx.createGain()
  const host = createRack(ctx, {}, undefined, () => ({ node: target, pan: 1, gain: 1 }))
  const notes = [57, 59, 60, 62, 64, 65, 67, 69].map(note => ({ note, velocity: 127, duration: 1, at: 0 }))
  const slot = millSlot({
    rate: 16, velocity: 127, position: 430,
    modeA: 0, modeB: 0, cutoffA: 12000, cutoffB: 12000, envA: 0, envB: 0, qA: 30, qB: 30,
  })
  const update = level => host.update({ glaciermill: { ...slot, level } }, 0, 110, 120, {
    length: 16, channels: new Map([[1, notes]]),
  })
  update(100)
  host.pulse(0, 0, .125, 110)
  // At 48 kHz, a 12 kHz low pass with Q = 0 dB has exact coefficients.
  const low = x => {
    const y = new Float32Array(x.length)
    for (let i = 0; i < x.length; i++)
      y[i] = (x[i] + 2 * (x[i - 1] ?? 0) + (x[i - 2] ?? 0) - (y[i - 2] ?? 0)) / 3
    return y
  }
  const readers = new Map()
  for (let i = 0; i < 4; i++) {
    advance(i * .016)
    update(100)
    for (const n of cutGrains(nodes)) {
      const filter = connected(n)
      if (!filter || n.startTime >= .0625) continue
      if (!readers.has(filter)) readers.set(filter, [new Float32Array(3000), new Float32Array(3000)])
      readers.get(filter).forEach((out, ear) => {
        const at = Math.round(n.startTime * rate), skip = Math.round(n.skip * rate)
        out.set(n.buffer.planes[ear].subarray(skip, skip + out.length - at), at)
      })
    }
  }
  // The largest peak of this chord is at frame 2972, just before the next hop.
  const frame = 2972, time = frame / rate
  let guard
  const sum = [0, 0]
  for (const [a, sides] of readers) {
    const b = connected(a), amp = connected(b), trim = connected(amp)
    guard = connected(trim)
    for (const filter of [a, b]) {
      assert.equal(filter.frequency.value, 12000)
      assert.equal(filter.Q.value, 0)
    }
    sides.forEach((x, ear) => { sum[ear] += low(low(x))[frame] * amp.gain.at(time) * trim.gain.at(time) })
  }
  function output(level) {
    update(level)
    return Math.abs(through(guard, target, sum, time)[1])
  }
  const quiet = output(45), loud = output(100)
  host.stop()
  assert.ok(quiet > .75 && quiet < .79, quiet)
  assert.ok(loud > .93 && loud <= 1, loud)
})

test('the reel panel of Three Weirs Circus stays open while a cable turns Output', () => {
  const { ctx } = graph(true)
  const buses = Object.fromEntries(sources.map(name => [name, ctx.createGain()]))
  const weirs = { ...fresh('threeweirs'), on: true }
  weirs.patch = { ...weirs.patch, slot: 0 }
  const vane = destinations => ({ ...fresh('eddyfield'), on: true, destinations })
  let slots = { threeweirs: weirs, eddyfield: vane([]) }
  const inserts = new StripProcessors(() => slots)
  const stage = inserts.order.Master[0].create(buses.Synth)
  const rack = createRack(ctx, buses, undefined, undefined, undefined, inserts.clock(ctx))
  const turn = destinations => {
    slots = { threeweirs: weirs, eddyfield: vane(destinations) }
    rack.update(slots, 1.5, 110, 120)
    stage.update(true)
    return routed(slots, 1.5, new Map()).threeweirs
  }
  for (const cable of [[], ['threeweirs/output'], []]) {
    const moved = turn(cable)
    assert.equal(!!moved && moved !== weirs.patch && moved.output !== weirs.patch.output, cable.length > 0)
    const panel = music.tapePanel(weirs.patch)
    assert.ok(panel, (cable[0] ?? 'no cable') + ' closes the panel')
    assert.equal(panel.readings.length, 0)
    assert.ok(!moved || !music.tapePanel(moved), 'the copy with the moved Output is nobody else')
    assert.equal(music.tapePanel({ ...weirs.patch }), undefined, 'the same settings in another song')
  }
  stage.close()
  assert.equal(music.tapePanel(weirs.patch), undefined)
  rack.stop()
})

/** A strip effect with its clock, without a rack. The envelope follows the rhythm. */
function stripEffect(id, slot) {
  const { ctx, nodes, advance } = graph(true)
  const state = { slot: { ...fresh(id), on: true, ...slot } }
  const inserts = new StripProcessors(() => ({ [id]: state.slot }))
  const exit = ctx.createGain()
  const stage = inserts.order.Master[0].create(exit)
  const clock = inserts.clock(ctx)
  const edit = next => {
    state.slot = { ...state.slot, ...next }
    clock.update({}, 110, 120)
    stage.update(true)
  }
  edit({})
  // The wet path is the envelope of the rhythm, then the blend.
  const wet = nodes.findLast(n => n.kind === 'Gain' && n.outputs.has(exit))
  const { gain: envelope } = nodes.find(n => n.outputs.has(wet))
  const beat = (step, time, seconds = .125) => ({ frame: { step, time, seconds, root: 110, barSteps: 16 }, patches: {} })
  const pulse = (...at) => clock.pulse(beat(...at).frame, {}, ctx.currentTime)
  return { ctx, nodes, advance, stage, clock, edit, beat, pulse, envelope }
}

test('the first strip effect of a playing song comes in on the step that sounds', () => {
  const patch = { ...fresh('millwheel').patch, division: 18, length: 16, glide: 0 }
  for (let i = 0; i < 16; i++) patch['cut' + i] = 100 + 50 * i
  // The song can hear of the new effect before or after the mixer makes its strip.
  for (const mixer of ['first', 'last']) {
    const song = new music.MusicProject()
    song.sequence.clock(120, 16)
    const floodbell = { ...fresh('floodbell'), on: true }
    song.setConstellation({ floodbell })
    const { ctx, nodes, advance } = millGraph()
    const rack = music.startRack(song, ctx, ctx, 0, 0, 2)
    // 40% into a sixteenth of 125 ms, with the next one on its way.
    advance(.05)
    rack.pump(.05)
    song.setConstellation({ floodbell, millwheel: { ...fresh('millwheel'), on: true, patch } })
    if (mixer === 'last') rack.pump(.05, true)
    const before = nodes.length
    const stage = song.inserts.order.Master[0].create(ctx.createGain())
    stage.update(true)
    if (mixer === 'first') rack.pump(.05, true)
    const { frequency } = nodes.slice(before).find(n => n.type === 'lowpass')
    for (let time = .054; time < .3; time += .008) {
      advance(time)
      rack.pump(time)
      const { index } = music.position(patch, time / .125)
      assert.equal(frequency.at(time), music.frequency(patch['cut' + index]), 'mixer ' + mixer + ' ' + time.toFixed(3))
    }
    rack.close()
    stage.close()
    song.close()
  }
})

test('a frozen Shoal Patrol sounds when it is switched on while the song plays', () => {
  for (const freeze of [0, 1]) for (const later of [0, .003]) {
    const { ctx, nodes, advance } = graph()
    let slot = { ...fresh('shoal', 'Falls'), on: false }
    slot = { ...slot, patch: { ...slot.patch, freeze } }
    const inserts = new StripProcessors(() => ({ shoal: slot }))
    const stage = inserts.order.Falls[0].create(ctx.createGain())
    const clock = inserts.clock(ctx)
    stage.update(true)
    clock.update({}, 110, 120)
    clock.pulse({ step: 0, time: 0, seconds: .125, root: 110 }, {}, 0)
    advance(.03)
    // The song goes on with the edit. The mixer follows, often at the same reading of
    // the clock, as that moves only once for each buffer of the speaker.
    slot = { ...slot, on: true }
    clock.update({}, 110, 120)
    advance(.03 + later)
    stage.update(true)
    clock.pulse({ step: 1, time: .125, seconds: .125, root: 110 }, {}, .03 + later)
    // Each of the 32 bands has a gain for the sides and one for the middle.
    const bands = nodes.filter(n => n.kind === 'BiquadFilter').flatMap(n => [...n.outputs])
    assert.equal(bands.length, 64)
    const level = bands.reduce((sum, n) => sum + n.gain.at(.2), 0)
    assert.ok(level > 1, `${freeze ? 'frozen' : 'moving'}, ${later} s later: ${level}`)
    stage.close()
  }
})

test('Chop House opens and closes at the halves of each step, also with swing and from within a step', () => {
  // In thirty-seconds, the first half of every sixteenth is open.
  const patch = { ...fresh('chophouse').patch, smooth: 0, rate: 6, length: 2, g0: 100, g1: 0 }
  // The song starts so many seconds before the clock, with so much swing in percent.
  for (const [origin, swing] of [[0, 0], [-.09375, 0], [-.02, 0], [0, 40], [-.2, 40]]) {
    const song = new music.MusicProject()
    song.sequence.clock(120, 16)
    song.tune({ audioSwing: swing })
    song.setConstellation({ chophouse: { ...fresh('chophouse'), on: true, level: 100, patch } })
    const { ctx, nodes, advance } = millGraph(true)
    const stage = song.inserts.order.Master[0].create(ctx.createGain())
    stage.update(true)
    const rack = music.startRack(song, ctx, ctx, 0, origin, 1)
    const { gain } = nodes.find(n => n.kind === 'Gain' && [...n.outputs].some(to => to.kind === 'StereoPanner'))
    const starts = Array.from({ length: 8 }, (_, step) => origin + (step + step % 2 * swing / 100) * .125)
    for (let i = 0; i < 24; i++) {
      advance(i * .016)
      rack.pump(ctx.currentTime)
      const time = ctx.currentTime + .0011
      const step = starts.findLastIndex(start => start <= time)
      const open = (time - starts[step]) / (starts[step + 1] - starts[step]) < .5
      assert.equal(gain.at(time), Number(open), [origin, swing, time.toFixed(4)].join(' '))
    }
    rack.close()
    stage.close()
    song.close()
  }
})

test('Opal Fall moves its alternate taps by the swing of the song', async t => {
  // As on the performance clock, a pulse carries swing explicitly. A tempo
  // edit or a short loop can withdraw the next pulse after the first plays.
  const taps = async (swing, next = swing, cut = false) => {
    const patch = { ...fresh('opalfall').patch, notes: 1, algorithm: 0, feedback: 0, division: 2 }
    const slot = { ...fresh('opalfall'), on: true, level: 100, patch }
    const { ctx } = graph(true)
    const run = runWorklets(t, ctx)
    const inserts = new StripProcessors(() => ({ opalfall: slot }))
    const stage = inserts.order.Master[0].create(ctx.createGain())
    const clock = inserts.clock(ctx)
    clock.update({}, 110, 120)
    stage.update(true)
    await stage.ready
    const second = (1 + swing) * .125
    clock.pulse({ step: 0, time: 0, seconds: second, swing, root: 110 }, {}, 0)
    clock.pulse({ step: 1, time: second, seconds: (1 - next) * .125, swing: next, root: 110 }, {}, 0)
    if (cut) clock.refill(.05, [])
    const input = new Float32Array(128 * 200)
    input[4800] = 1
    const heard = run(0, input)
    stage.close()
    return [...heard.keys()].filter(i => Math.abs(heard[i]) > .02)
  }
  const straight = await taps(0)
  assert.ok(straight.length)
  // A quarter of a sixteenth of 125 ms.
  const swung = await taps(.25)
  assert.deepEqual(swung, straight.map(i => i + .25 * .125 * rate))
  assert.deepEqual(await taps(0, .25, true), straight, 'The withdrawn swing never reaches the delay')
  assert.deepEqual(await taps(.25, 0, true), swung, 'The swing of the sounding step stays in force')
})

test('an edit of the rhythm reaches the steps of a strip effect that are still to come', () => {
  // Continuous plays every step in full. Downpour plays the second one at 3 of 9.
  for (const id of ['millwheel', 'bentreed']) {
    const { advance, clock, edit, beat, pulse, envelope, stage } = stripEffect(id, { rhythm: 0 })
    pulse(0, .1)
    pulse(1, .15)
    advance(.12)
    assert.equal(envelope.at(.15), 1, id)
    edit({ rhythm: 1 })
    clock.refill(.12, [beat(1, .15)])
    assert.equal(envelope.at(.13), 1, id + ' leaves the step that sounds')
    assert.equal(envelope.at(.15), 3 / 9, id)
    assert.equal(envelope.events.filter(e => e.time === .15).length, 1)
    stage.close()
  }
})

test('Millwheel is on the step of the song when it comes in between two pulses', t => {
  const song = new music.MusicProject()
  t.after(() => song.close())
  song.sequence.clock(120, 16)
  // Sixteen steps to a quarter note, each with a cutoff of its own.
  const patch = { ...fresh('millwheel').patch, division: 18, length: 16, glide: 0 }
  for (let i = 0; i < 16; i++) patch['cut' + i] = 100 + 50 * i
  const set = on => song.setConstellation({ millwheel: { ...fresh('millwheel'), on, patch } })
  // Play begins 40% into a sixteenth of 125 ms, as a new tempo does. Or it is
  // switched on there.
  for (const [origin, on] of [[-.05, 0], [0, .05]]) {
    const { ctx, nodes, advance } = millGraph()
    set(!on)
    const stage = song.inserts.order.Master[0].create(ctx.createGain())
    stage.update(true)
    const rack = music.startRack(song, ctx, ctx, 0, origin, 2)
    if (on) {
      advance(on)
      set(true)
      rack.pump(on)
      stage.update(true)
    }
    const { frequency } = nodes.find(n => n.type === 'lowpass')
    for (let time = on + .004; time < .3; time += .008) {
      advance(time)
      rack.pump(time)
      const { index } = music.position(patch, (time - origin) / .125)
      assert.equal(frequency.at(time), music.frequency(patch['cut' + index]), (on ? 'on ' : 'play ') + time.toFixed(3))
    }
    rack.close()
    stage.close()
  }
})

test('Millwheel begins a new tempo without steps of the old one', () => {
  const patch = { ...fresh('millwheel').patch, division: 18, length: 16, glide: 0 }
  const { nodes, advance, clock, beat, pulse, stage } = stripEffect('millwheel', { patch })
  const steps = () => [...new Set(nodes.find(n => n.type === 'lowpass').frequency.events.map(e => +e.time.toFixed(5)))]
  // Four steps to each sixteenth.
  pulse(0, .1)
  pulse(1, .225)
  assert.ok(steps().includes(.225))
  // The tempo halves at .12. A new rack takes over on the same strips.
  advance(.12)
  clock.stop()
  assert.deepEqual(steps().filter(time => time > .12), [], 'nothing of the old tempo is left')
  clock.update({}, 110, 60)
  pulse(1, .12, .25)
  const played = [.12, .1825, .245, .3075]
  assert.deepEqual(steps().filter(time => time >= .12), played)
  // An edit elsewhere in the song asks for the coming pulses again.
  advance(.15)
  clock.refill(.15, [])
  assert.deepEqual(steps().filter(time => time >= .12), played, 'the pulse that sounds keeps its steps')
  clock.refill(.15, [beat(2, .37, .25)])
  assert.deepEqual(steps().filter(time => time >= .12), [...played, .37, .4325, .495, .5575])
  stage.close()
})

// Several graphs can run in one test. Capture the worker's globals once, before
// the first graph, so later cleanup cannot restore a mock from an earlier graph.
const workletTests = new WeakSet()
function workletPage(t) {
  if (workletTests.has(t)) return
  workletTests.add(t)
  const before = ['AudioWorkletNode', 'origin'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  t.after(() => {
    for (const [key, was] of before) {
      if (was) Object.defineProperty(globalThis, key, was)
      else delete globalThis[key]
    }
  })
  globalThis.origin = 'null'
}

/** Runs the worklet of the next strip effect in `ctx` here, in the blocks and with
 * the copied messages of a browser. The result plays samples through both sides from
 * a frame on and gives the left one. `before` comes ahead of each block. The messages
 * to the processor are kept in `sent`, and with the frame where they got there in
 * `arrived`. With `late` each message takes a turn of the event loop, as between two
 * threads. */
function runWorklets(t, ctx, late = false) {
  const post = late ? setImmediate : run => run()
  workletPage(t)
  const processors = new Map(), sent = [], arrived = []
  let unit, port
  const environment = {
    sampleRate: rate, currentTime: 0, currentFrame: 0,
    AudioWorkletProcessor: class { port = port },
    registerProcessor(name, processor) { processors.set(name, processor) },
  }
  ctx.audioWorklet = {
    async addModule(url) { runInNewContext(decodeURIComponent(url.slice(url.indexOf(',') + 1)), environment) },
  }
  globalThis.AudioWorkletNode = class {
    constructor(context, name, options) {
      const inside = { postMessage(data) { post(() => outside.onmessage?.({ data: structuredClone(data) })) } }
      const outside = { close() {}, postMessage(data) {
        sent.push(data)
        post(() => {
          arrived.push({ data, frame: environment.currentFrame })
          inside.onmessage?.({ data: structuredClone(data) })
        })
      } }
      port = inside
      unit = new (processors.get(name))(structuredClone(options))
      Object.assign(this, context.createGain(), { port: outside })
    }
  }
  const run = (from, samples, before) => {
    const heard = new Float32Array(samples.length)
    for (let i = 0; i < samples.length; i += 128) {
      environment.currentFrame = from + i
      ctx.currentTime = environment.currentTime = (from + i) / rate
      before?.(ctx.currentTime)
      const input = samples.slice(i, i + 128), output = [heard.subarray(i, i + 128), new Float32Array(128)]
      unit.process([[input, input]], [output], {})
    }
    return heard
  }
  return Object.assign(run, { sent, arrived })
}

/** The effects that get their steps ahead of time, each with settings where the
 * fifth step of a song sounds unlike the fourth. */
const stepped = {
  cavern: { knocks: 1, feedback: 0, strength: 100 },
  opalfall: { walk: 1, bias: 0, repeat0: 1 },
  prismist: { travel: 25 },
  frosthold: {}, mangrove: {}, sluice: {}, spillway: {}, sprayglass: {},
  threeweirs: { length1: 1 },
}

test('a loop export keeps the last echo of a slow strip effect', async t => {
  const open = { SendCount: 1, EchoCount: 1, Send0: 100, Echo0: 100, SendIn0: 0, SendOut0: 0, EchoIn0: 0, EchoOut0: 0 }
  const spillway = { ...open, division: 12, spanMode: 1, windowMs: 2000, feedback: 0, repeat: 0, duck: 0 }
  // Only the last tap sounds.
  const last = Object.fromEntries(Array.from({ length: 8 }, (_, i) => ['chance' + i, i === 7 ? 100 : 0]))
  const next = Object.fromEntries(Array.from({ length: 16 }, (_, i) => ['slice' + i, (i + 1) % 16]))
  // The song is one bar. A hit of 10 ms plays at `hit` and comes back at `due`, in seconds.
  for (const [id, patch, tempo, bar, hit, due] of [
    ['spillway', spillway, 30, 24, 11.55, 23.55],
    ['spillway', { ...spillway, direction: 1 }, 30, 24, 10.1, 23.89],
    ['opalfall', { ...last, notes: 8, division: 6, feedback: 0, walk: 0 }, 30, 16, 7.9, 23.9],
    ['rifflelive', { beats: 8, smooth: 0 }, 30, 16, 7.9, 22.1],
    ['sluice', { ...next, bars: 0, chance: 0 }, 30, 16, 7.9, 15.4],
  ]) {
    const text = id + ' at ' + tempo + ' BPM'
    const song = new music.MusicProject()
    song.sequence.clock(tempo, bar)
    const bus = song.addAudioTrack()
    music.addStripDevice(song, bus, 'constellation:' + id)
    music.stripDevices(song, bus).find(d => d.entry.key === 'constellation:' + id).settings.write(patch)
    const p = { ...fresh(id).patch, ...patch }
    for (const key of Object.keys(patch)) assert.equal(song.constellation[id].patch[key], p[key], text + ' ' + key)
    const { ctx } = graph(true)
    ctx.startRendering = () => {}
    const run = runWorklets(t, ctx)
    const unit = devices[id].create(ctx, ctx.createGain())
    await unit.ready
    unit.foldTail?.()
    unit.update(p, 110, tempo)
    const seconds = 15 / tempo, input = new Float32Array(Math.ceil((due + .2) * rate / 1024) * 1024)
    for (let i = 0; i < 480; i++) input[Math.round(hit * rate) + i] = .8 * Math.sin(2 * Math.PI * 800 * i / rate)
    let step = 0
    const sound = run(0, input, now => {
      for (; step * seconds < now + .08; step++)
        unit.pulse(p, { step, time: step * seconds, seconds, barSteps: bar, root: 110 })
    })
    unit.close()
    const end = sound.findLastIndex(x => Math.abs(x) > 1e-3) / rate
    assert.ok(Math.abs(end - due) < .03, text + ' comes back at ' + end)
    // The export follows the level from the end of the bar on.
    const cut = bar * seconds, before = Math.round(cut * rate) % 1024
    const tail = music.followTail(0, before, music.longestGap(song.settings, song.inserts.order))
    let kept
    for (let i = Math.round(cut * rate) - before; i < input.length && !kept; i += 1024)
      kept = tail.read(sound.subarray(i, i + 1024).reduce((peak, x) => Math.max(peak, Math.abs(x)), 0), i + 1024 === input.length)
    assert.ok(cut + kept.seconds >= end, text + ' is cut at ' + (cut + kept.seconds) + ', with an echo at ' + end)
    song.close()
  }
})

test('a strip effect gives back the steps that an edit removes', async t => {
  for (const [id, patch] of Object.entries(stepped)) {
    /** The song has its fourth step at 0.02 s and, unless left out, the fifth at 0.09 s. An edit
     * at 0.05 s can take that one back. */
    const play = async (second, edited) => {
      const slot = { ...fresh(id), on: true, level: 100, patch: { ...fresh(id).patch, ...patch } }
      const { ctx } = graph(true)
      const run = runWorklets(t, ctx)
      const inserts = new StripProcessors(() => ({ [id]: slot }))
      const stage = inserts.order.Master[0].create(ctx.createGain())
      const clock = inserts.clock(ctx)
      clock.begin(0)
      clock.update({}, 110, 120)
      stage.update(true)
      await stage.ready
      const pulse = (step, time) => clock.pulse({ step, time, seconds: .07, root: 110, barSteps: 16 }, {}, ctx.currentTime)
      pulse(3, .02)
      if (second) pulse(4, .09)
      const input = l.slice(0, 128 * 120)
      const cut = Math.ceil(.05 * rate / 128) * 128
      const first = run(0, input.slice(0, cut))
      ctx.currentTime = cut / rate
      if (edited) clock.refill(ctx.currentTime, [])
      const rest = run(cut, input.slice(cut))
      stage.close()
      return Float32Array.of(...first, ...rest)
    }
    const without = await play(false, false)
    assert.notDeepEqual(await play(true, false), without, id + ' has nothing to give back')
    assert.deepEqual(await play(true, true), without, id)
  }
  // These four write their steps into the automation of their nodes.
  for (const id of ['chophouse', 'ferry', 'millwheel', 'shoal']) {
    const play = (second, edited) => {
      const { nodes, advance, clock, pulse, stage } = stripEffect(id, {})
      pulse(3, .02, .07)
      if (second) pulse(4, .09, .07)
      advance(.05)
      if (edited) clock.refill(.05, [])
      const params = nodes.flatMap(n => Object.values(n).filter(value => value instanceof Param))
      const values = Array.from({ length: 24 }, (_, i) => params.map(param => param.at(.05 + i * .005)))
      stage.close()
      return values
    }
    const without = play(false, false)
    assert.notDeepEqual(play(true, false), without, id + ' has nothing to give back')
    assert.deepEqual(play(true, true), without, id)
  }
  // The clock ends within a sweep of the ferry. Both sides stay where they are, up
  // to the bend of the curve between two points of its ramps.
  const { nodes, advance, clock, pulse, stage } = stripEffect('ferry', {})
  pulse(3, .02, .07)
  advance(.05)
  const [left, right] = nodes.filter(n => n.gain?.events.some(e => e.ramp)).map(n => n.gain)
  const place = [left.at(.05), right.at(.05)]
  assert.notDeepEqual([left.at(.08), right.at(.08)], place)
  clock.stop()
  for (const time of [.05, .08, 1])
    for (const [i, side] of [left, right].entries())
      assert.ok(Math.abs(side.at(time) - place[i]) < .001, time + ' s')
  stage.close()
})

test('every strip effect that is told of a step ahead of time can give it back', async t => {
  let told = 0
  for (const id of ids.filter(id => devices[id].kind === 'effect')) {
    const { ctx, nodes } = graph(true)
    const { sent } = runWorklets(t, ctx)
    const unit = devices[id].create(ctx, ctx.createGain())
    const patch = { ...fresh(id).patch, ...stepped[id] }
    unit.update(patch, 110, 120)
    await unit.ready
    const count = () => sent.length + nodes.reduce((sum, n) => sum + Object.values(n).reduce(
      (events, value) => events + (value instanceof Param ? value.events.length : 0), 0), 0)
    const before = count()
    unit.pulse(patch, { step: 4, time: 1, seconds: .125, root: 110, barSteps: 16 })
    if (count() > before) {
      told++
      assert.ok(unit.cancelPulses, id)
    }
    unit.close()
  }
  assert.equal(told, 14)
})

test('Cavern does not play a knock that a loop or a new tempo took out of the song', async t => {
  // At 120 BPM and from the fourth step, the fifth one with its knock is due at
  // 0.125 s. At 0.064 s the loop goes to steps two to four, which have none, or
  // the tempo halves and puts it at 0.186 s.
  for (const [change, due] of [['loop', Infinity], ['tempo', .186]]) {
    const song = new music.MusicProject()
    song.sequence.clock(120, 16)
    const cavern = { ...fresh('cavern'), on: true, level: 100 }
    song.setConstellation({ cavern: { ...cavern, patch: { ...cavern.patch, ...stepped.cavern } } })
    const { ctx } = millGraph()
    const run = runWorklets(t, ctx)
    const stage = song.inserts.order.Master[0].create(ctx.createGain())
    stage.update(true)
    const loop = new music.LoopClock(undefined, 16, 3)
    let rack = music.startRack(song, ctx, ctx, 0, -.375, 2, 2, loop)
    await stage.ready
    const heard = run(0, new Float32Array(128 * 150), now => {
      if (now === .064) {
        if (change === 'loop') loop.change({ start: 1, length: 3 }, (now + .375) / .125)
        else {
          song.sequence.clock(60)
          rack.close()
          rack = music.startRack(song, ctx, ctx, now, now - 2 * (now + .375), 2)
        }
      }
      rack.pump(now)
    })
    // The knock comes through the board 43 ms after its step.
    const first = heard.findIndex(x => Math.abs(x) > 1e-5) / rate
    if (due < Infinity) assert.ok(first > due && first < due + .05, change + ' ' + first)
    else assert.ok(first < 0, change + ' ' + first)
    rack.close()
    stage.close()
    song.close()
  }
})

test('a strip effect goes on through a step that is told to it again on the way', async t => {
  // A swung pair and the next step. The clock starts anew within each half of the
  // pair and gives the same steps, as after an edit that leaves the song alone. One
  // hundredth of full level, or of a filter's frequency, is the most that may differ:
  // Sluice fades into the same audio and Shoal reads its curve at other places.
  const steps = [[4, 0, .09], [5, .09, .05], [6, .14, .09]]
  const breaks = [11, 42].map(blocks => blocks * 128 / rate)
  function restart(clock, now) {
    clock.stop()
    clock.update({}, 110, 214)
    for (const [step, began, seconds] of steps) {
      const late = Math.max(0, now - began)
      if (late < seconds) clock.pulse({ step, time: began + late, seconds, late, root: 110, barSteps: 16 }, {}, now)
    }
  }
  for (const [id, patch] of Object.entries(stepped)) {
    const play = async again => {
      const slot = { ...fresh(id), on: true, level: 100, patch: { ...fresh(id).patch, ...patch } }
      const { ctx } = graph(true)
      const run = runWorklets(t, ctx)
      const inserts = new StripProcessors(() => ({ [id]: slot }))
      const stage = inserts.order.Master[0].create(ctx.createGain())
      const clock = inserts.clock(ctx)
      clock.begin(0)
      restart(clock, 0)
      stage.update(true)
      await stage.ready
      const heard = run(0, l.slice(0, 128 * 80), now => { if (again && breaks.includes(now)) restart(clock, now) })
      stage.close()
      return heard
    }
    const whole = await play(false), broken = await play(true)
    const error = whole.reduce((max, x, i) => Math.max(max, Math.abs(x - broken[i])), 0)
    assert.ok(error < .01, id + ' ' + error)
  }
  for (const id of ['chophouse', 'ferry', 'millwheel', 'shoal']) {
    const play = again => {
      const { ctx, nodes, advance, clock, stage } = stripEffect(id, {})
      restart(clock, 0)
      for (const now of again ? breaks : []) {
        advance(now)
        restart(clock, now)
      }
      const params = nodes.flatMap(n => Object.values(n).filter(value => value instanceof Param))
      const values = Array.from({ length: 200 }, (_, i) => params.map(param => param.at(i * .001)))
      stage.close()
      return values
    }
    const whole = play(false), broken = play(true)
    const error = Math.max(...whole.flatMap((row, i) => row.map((x, k) => Math.abs(x - broken[i][k]) / Math.max(1, Math.abs(x)))))
    assert.ok(error < .01, id + ' ' + error)
  }
})

test('Wild Rice freezes the first 18 ms of the song that reach it while it is on', async t => {
  const seconds = .5
  /** Hear the start of the song from its first frame on. All places are in frames: the
   * lead of the audio clock, a rest before the first note, and the edits of the device. */
  const play = async ({ engine = 0, on = true, freeze = 1, lead = 0, sieve = false, rest = 0, edits = {} }) => {
    const song = new music.MusicProject()
    // Switched off, Ice Sieve still holds the song back by 1024 frames.
    const icesieve = { ...fresh('icesieve'), on: false, index: 0 }
    const state = { on, freeze }
    const set = edit => {
      Object.assign(state, edit)
      const patch = { ...fresh('wildrice').patch, engine, freeze: state.freeze }
      const wildrice = { ...fresh('wildrice'), level: 100, on: state.on, index: Number(sieve), patch }
      song.setConstellation(sieve ? { icesieve, wildrice } : { wildrice })
    }
    set({})
    const { ctx } = millGraph(!lead)
    const run = runWorklets(t, ctx)
    const stage = song.inserts.order.Master.at(-1).create(ctx.createGain())
    stage.update(true)
    const rack = music.startRack(song, ctx, ctx, lead / rate, lead / rate, 4)
    await stage.ready
    const first = lead + (sieve ? 1024 : 0)
    const input = new Float32Array(Math.ceil((first + seconds * rate) / 128) * 128)
    for (let i = first + rest; i < input.length; i++) input[i] = .6 * Math.sin((i - first - rest) * 2 * Math.PI * 110 / rate)
    // Its input is closed while the device is off.
    const places = Object.keys(edits).map(Number)
    places.forEach((from, i) => { if (!edits[from].on) input.fill(0, from, places[i + 1]) })
    if (!on) input.fill(0, 0, places[0])
    const heard = run(0, input, now => {
      const edit = edits[Math.round(now * rate)]
      if (!edit) return
      set(edit)
      rack.pump(now, true)
      stage.update(true)
    })
    stage.close()
    rack.close()
    song.close()
    return heard.slice(first, first + seconds * rate)
  }
  const loud = heard => heard.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
  for (const engine of [0, 1]) {
    // An export starts with the song. Playing has a lead of 55 ms.
    const exported = await play({ engine })
    // Delay loops its two seconds, so that these 18 ms are quiet grains in it.
    assert.ok(loud(exported) > .03, 'engine ' + engine)
    assert.deepEqual(await play({ engine, lead: 2640 }), exported, 'lead, engine ' + engine)
    assert.deepEqual(await play({ engine, sieve: true }), exported, 'Ice Sieve, engine ' + engine)
    assert.deepEqual(await play({ engine, lead: 2640, sieve: true }), exported, 'both, engine ' + engine)
    // A song that begins with a rest of 100 ms has nothing else to freeze.
    assert.equal(loud(await play({ engine, lead: 2640, rest: 4800 })), 0, 'rest, engine ' + engine)
    assert.ok(loud(await play({ engine, lead: 2640, rest: 432 })) > .02, 'short rest, engine ' + engine)
    // Live grains are the same in the file as well.
    assert.deepEqual(await play({ engine, freeze: 0, lead: 2640 }), await play({ engine, freeze: 0 }), 'live, engine ' + engine)
    const edited = async (...args) => (await play(...args)).slice(64 * 128)
    // Switched on within a note, for the first time or after a while without Freeze.
    assert.ok(loud(await edited({ engine, on: false, edits: { [64 * 128]: { on: true } } })) > .03, 'on, engine ' + engine)
    const later = { [32 * 128]: { on: false }, [64 * 128]: { on: true, freeze: 1 } }
    assert.ok(loud(await edited({ engine, freeze: 0, edits: later })) > .03, 'again, engine ' + engine)
    // What it froze stays when it goes off and on.
    const away = { [32 * 128]: { on: false }, [64 * 128]: { on: true } }
    assert.deepEqual(await edited({ engine, edits: away }), exported.slice(64 * 128), 'kept, engine ' + engine)
  }
})

test('Play and an export tell the effects when the song starts and how long the mixer holds it', async t => {
  const { song, transport, run } = desk(t, music)
  const clocks = new Set()
  const { clock } = StripProcessors.prototype
  t.mock.method(StripProcessors.prototype, 'clock', function (ctx) {
    const found = clock.call(this, ctx)
    clocks.add(found)
    return found
  })
  // Ice Sieve takes 1024 frames, and without worklets one block of its script more.
  const icesieve = { ...fresh('icesieve', song.addAudioTrack()), on: true, index: 0 }
  song.setConstellation({ icesieve, wildrice: { ...fresh('wildrice', 'Master'), on: true, index: 0 } })
  const held = 1024 + devices.icesieve.bufferFrames
  const check = start => {
    assert.equal(clocks.size, 1)
    const [{ start: from, wait }] = clocks
    assert.equal(from, start)
    assert.equal(Math.round(wait('Master', 0) * rate), held)
    assert.equal(wait(icesieve.strip, 0), 0)
    clocks.clear()
  }
  await transport.play()
  assert.equal(transport.error, '')
  check(transport.start)
  // A new tempo goes on with the song that has been heard already.
  const { start } = transport
  run(.3)
  song.sequence.clock(90)
  for (let i = 0; i < 6; i++) await null
  assert.ok(transport.start > start)
  check(start)
  transport.stop()
  const g = millGraph(true)
  globalThis.OfflineAudioContext = class {
    constructor(_, length) {
      Object.assign(this, g.ctx, {
        length, close() {}, submix() {}, updateScene() {}, schedule() {},
        async suspend(at) { this.currentTime = at },
        async resume() {},
        async startRendering() { return new Sound({ length }) },
      })
    }
  }
  clocks.clear()
  await music.renderSong(song, .02)
  check(0)
})

/** Three Weirs Circus on a strip of a song, in an audio graph of its own, as a worklet
 * or as a script processor. Only the first reel sounds, at the speed it was recorded.
 * It is the first one of the song, or with `uid` a further copy on this strip. `hz` is the
 * sample rate that the musician chose in Audio Settings. */
function weirsStage(song, record1, { worklet, offline, uid, strip = 'Master', hz = rate }) {
  const { ctx, nodes } = graph(true)
  ctx.sampleRate = hz
  if (offline) ctx.startRendering = () => {}
  let process
  if (worklet) {
    const host = { close() {} }
    const port = { postMessage(data) { host.onmessage?.({ data: structuredClone(data) }) } }
    const environment = {
      sampleRate: hz, currentFrame: 0,
      AudioWorkletProcessor: class { port = port },
      registerProcessor(_name, Reels) { environment.Reels = Reels },
    }
    ctx.audioWorklet = {
      async addModule(url) { runInNewContext(decodeURIComponent(url.slice(url.indexOf(',') + 1)), environment) },
    }
    globalThis.AudioWorkletNode = class {
      constructor(context) {
        const unit = new environment.Reels()
        host.postMessage = data => port.onmessage({ data: structuredClone(data) })
        Object.assign(this, context.createGain(), { port: host })
        process = (input, output) => {
          unit.process([[input, input]], [output])
          environment.currentFrame += input.length
        }
      }
    }
  }
  const still = { length1: 64, clock: 2, record2: 0, record3: 0, delay1: 0, start1: 0, level1: 127, pan1: 64, wet: 0, dry: 100, output: 1 }
  let slot = fresh('threeweirs')
  slot = { ...slot, on: true, patch: { ...slot.patch, ...still, record1 } }
  slot = { ...slot, strip }
  const inserts = new StripProcessors(
    () => uid ? {} : { threeweirs: slot }, undefined, () => song, () => uid ? { [uid]: { module: 'threeweirs', ...slot } } : {})
  const stage = inserts.order[strip][0].create(ctx.createGain())
  const clock = inserts.clock(ctx)
  // The reels record what a song plays.
  clock.begin(0)
  const tune = patch => {
    slot = { ...slot, patch: { ...slot.patch, ...patch } }
    clock.update({}, 110, 120)
    stage.update(true)
  }
  tune({})
  if (!worklet) {
    const script = nodes.find(n => n.kind === 'ScriptProcessor')
    process = (input, output) => script.onaudioprocess({
      inputBuffer: { length: input.length, getChannelData: () => input },
      outputBuffer: { getChannelData: side => output[side] },
    })
  }
  return {
    stage, tune,
    /** What the panel shows of the first reel. */
    get status() { return music.tapePanel(slot.patch).readings[0] },
    /** Play a constant level for a tenth of a second and hear the level at the end. */
    play(level) {
      let output
      for (let i = 0; i < hz / 10; i += 128) {
        output = [new Float32Array(128), new Float32Array(128)]
        process(new Float32Array(128).fill(level), output)
      }
      return +Math.atanh(output[0].at(-1)).toFixed(3)
    },
  }
}

for (const worklet of [false, true]) {
  test('Three Weirs Circus keeps the reels of a song for the next Play and an export, ' + (worklet ? 'worklet' : 'script'), async t => {
    workletPage(t)
    const open = async (song, record, offline = false) => {
      const own = weirsStage(song, record, { worklet, offline })
      await own.stage.ready
      return own
    }
    const song = {}
    /** The level of the first reel in an export of the song as it is now. */
    const exported = async record => {
      const copy = {}
      music.copyReels(song, copy)
      // Every pass of an export begins with the same reels.
      const levels = []
      for (let pass = 0; pass < 2; pass++) {
        const own = await open(copy, record, true)
        levels.push(own.play(0))
        own.play(.7)
        own.tune({ record1: 0 })
        own.stage.close()
      }
      assert.equal(levels[0], levels[1])
      return levels[0]
    }
    const first = await open(song, 1)
    first.play(.25)
    first.tune({ record1: 0 })
    assert.equal(first.play(0), .25, 'the reel loops its take')
    assert.equal(await exported(0), .25, 'while the song still plays')
    first.stage.close()
    assert.equal(await exported(0), .25, 'after Stop')

    const second = await open(song, 0)
    assert.equal(second.play(0), .25, 'the next Play')
    // Record again. The take before it plays on, but an armed reel starts over in an export.
    second.tune({ record1: 1 })
    second.play(.5)
    assert.equal(await exported(1), 0)
    second.tune({ record1: 0 })
    assert.equal(await exported(0), .5, 'the new take')
    second.stage.close()
    const other = await open({}, 0)
    assert.equal(other.play(0), 0, 'another song has no such reel')
    other.stage.close()
  })
}

for (const worklet of [false, true]) {
  test('a Three Weirs recording is the same one after Play at another sample rate, ' + (worklet ? 'worklet' : 'script'), async t => {
    workletPage(t)
    const song = {}
    const kept = () => music.rememberReels(song).reels[0].take
    const open = async (record, hz) => {
      const own = weirsStage(song, record, { worklet, hz })
      await own.stage.ready
      return own
    }
    const first = await open(1, rate)
    first.play(.25)
    first.tune({ record1: 0 })
    first.stage.close()
    const take = kept()
    assert.equal(take.rate, rate)

    // The reel plays a copy at the rate of the speaker, and gives it back at Stop.
    const slow = await open(0, 32000)
    assert.ok(Math.abs(slow.play(0) - .25) < .01, 'it plays there')
    slow.stage.close()
    assert.equal(kept(), take, 'the recording and not its copy')

    // A new recording is made at the rate of that speaker and takes its place.
    const again = await open(0, 32000)
    again.tune({ record1: 1 })
    again.play(.5)
    again.tune({ record1: 0 })
    again.stage.close()
    assert.equal(kept().rate, 32000)
    for (const side of [kept().left, kept().right]) {
      assert.equal(side.length, 3200, 'one tenth of a second at 32 kHz')
      assert.ok(side.every(value => value === .5), 'every frame is from the new recording')
    }
  })
}

for (const worklet of [false, true]) {
  test('a muted strip leaves the takes of its armed reels alone, ' + (worklet ? 'worklet' : 'script'), async t => {
    workletPage(t)
    const song = {}
    const kept = () => music.rememberReels(song).reels[0].take
    // Four steps of an eighth of a second each, so a pass takes half a second.
    const open = async () => {
      const own = weirsStage(song, 1, { worklet })
      own.tune({ length1: 4, offset1: 0 })
      await own.stage.ready
      return own
    }
    const first = await open()
    for (let i = 0; i < 6; i++) first.play(.25)
    assert.equal(first.status.recording, true)
    // Muted in the second pass. Its sound still comes in for a moment, and then two
    // passes end in silence.
    first.stage.update(false)
    first.play(.25)
    for (let i = 0; i < 9; i++) assert.equal(first.play(0), .25, 'muted, tenth of a second ' + i)
    assert.equal(first.status.recording, undefined, 'the reel waits')
    // On again within the fourth pass, which keeps its beginning. The rest of it is new.
    first.stage.update(true)
    for (let i = 0; i < 4; i++) first.play(.5)
    assert.equal(first.play(.5), .5)
    first.stage.update(false)
    first.stage.close()
    const take = kept()
    assert.equal(take.left[0], .25)
    assert.equal(take.left.at(-1), .5)
    assert.ok(take.left.every(value => value > .249), 'no hole where it was muted')
    assert.ok(take.left.every(value => value <= .5), 'the old tape and the new sound do not add up')

    // A song in which the strip stays muted has nothing to record.
    const next = await open()
    next.stage.update(false)
    for (let i = 0; i < 11; i++) next.play(0)
    next.stage.close()
    assert.equal(kept(), take)

    // A reel without a take has nothing to fade from. It gets the whole attack.
    const empty = {}, late = weirsStage(empty, 1, { worklet })
    await late.stage.ready
    late.stage.update(false)
    late.play(0)
    late.stage.update(true)
    late.play(.5)
    late.tune({ record1: 0 })
    late.stage.close()
    const { left } = music.rememberReels(empty).reels[0].take
    assert.ok(left.includes(.5) && left.every(value => value === 0 || value === .5), 'no fade at the attack')
  })
}

test('two Three Weirs Circuses play and export a take each, on one strip and on two', async t => {
  for (const second of ['Master', 'Wf33']) {
    const song = {}, places = [{}, { uid: 'copy:1', strip: second }]
    const open = (i, song, record, offline = false) => weirsStage(song, record, { offline, ...places[i] })
    // Both record at once, and stop in turn.
    const pair = [0, 1].map(i => open(i, song, 1))
    for (const [i, one] of pair.entries()) one.play([.25, .5][i])
    for (const one of pair) one.tune({ record1: 0 })
    for (const one of pair) one.stage.close()
    const copy = {}
    music.copyReels(song, copy)
    for (const [title, at, offline] of [['the next Play', song, false], ['an export', copy, true]]) {
      const heard = [0, 1].map(i => {
        const one = open(i, at, 0, offline), level = one.play(0)
        one.stage.close()
        return level
      })
      assert.deepEqual(heard, [.25, .5], title + ' with the second one on ' + second)
    }
  }
})

/** What a left and a right sample become on their way through gains, panners and
 * wave shapers, from a node up to the target. */
function through(from, target, [l, r], time = 0) {
  const shape = (curve, x) => {
    const at = (1 + Math.max(-1, Math.min(1, x))) * (curve.length - 1) / 2
    const i = Math.floor(at)
    return curve[i] + (at - i) * (curve[Math.ceil(at)] - curve[i])
  }
  for (let n = from; n !== target; n = connected(n)) {
    if (n.curve) [l, r] = [shape(n.curve, l), shape(n.curve, r)]
    else if (n.pan) {
      const { left, right } = music.panGains(n.pan.value);
      [l, r] = [l * left[0] + r * right[0], l * left[1] + r * right[1]]
    } else {
      l *= n.gain.at(time)
      r *= n.gain.at(time)
    }
  }
  return [l, r]
}

test('an instrument that is panned hard to one side stays below full scale', async t => {
  const near = (a, b, text) => assert.ok(Math.abs(a - b) < 1e-6, text + ': ' + a + ', not ' + b)
  for (const id of ids.filter(id => devices[id].create && devices[id].kind !== 'effect')) {
    const { create } = devices[id]
    // On the notes of channel 1, or with its own pattern on a track of its own.
    for (const channel of devices[id].midi ? [1, 0] : [0]) {
      const { ctx } = graph(true)
      if (spectral.has(id)) t.after(spectralContext(ctx))
      const target = ctx.createGain()
      let output
      const made = t.mock.method(devices[id], 'create', (context, node) => {
        output = node
        return create(context, node)
      })
      const place = { node: target, gain: 1, pan: 0 }
      const rack = createRack(ctx, Object.fromEntries(sources.map(name => [name, ctx.createGain()])), undefined,
        () => place, () => 1)
      const notes = { length: 16, channels: new Map([[1, []]]) }
      const pan = to => {
        place.pan = to
        rack.update({ [id]: { ...fresh(id), on: true, channel, level: 100 } }, 0, 110, 120, notes)
      }
      const text = id + (channel ? ' on a channel' : '')
      pan(0)
      await rack.loading()
      assert.deepEqual(through(output, target, [.94, -.5]), [.94, -.5], text)
      for (const side of [1, -1]) {
        pan(side)
        const at = (1 + side) / 2
        // Every device has its own ceiling at .94 on each side, and hard pan adds the two.
        for (const peak of [.94, -.94]) {
          const heard = through(output, target, [peak, peak])
          assert.ok(Math.abs(heard[at]) > .94 && Math.abs(heard[at]) <= 1, text + ' reaches ' + heard[at])
          assert.equal(Math.abs(heard[1 - at]), 0)
        }
        near(through(output, target, [.5, .4])[at], .9, text + ' unchanged below the guard')
      }
      rack.stop()
      made.mock.restore()
    }
  }
})

// Exercise the actual processor strings, including the messages queued
// before installation. Feed one stereo render quantum (128 frames) at a time.
test('all buffered inserts boot as worklets on an offline clock and pass sound', async t => {
  workletPage(t)
  const effects = ids.filter(id => devices[id].kind === 'effect' && buffered.has(id))
  assert.equal(effects.length, 15)
  for (const id of effects) {
    const { ctx } = graph()
    const processors = new Map()
    const host = { close() {} }
    const port = { postMessage(data) { host.onmessage?.({ data: structuredClone(data) }) } }
    let unit
    const environment = {
      sampleRate: rate, currentTime: 0, currentFrame: 0,
      AudioWorkletProcessor: class { port = port },
      registerProcessor(name, processor) { processors.set(name, processor) },
    }
    ctx.startRendering = () => {}
    ctx.audioWorklet = {
      async addModule(url) {
        const source = decodeURIComponent(url.slice(url.indexOf(',') + 1))
        runInNewContext(source, environment, { filename: id + '-worklet.js' })
      },
    }
    globalThis.AudioWorkletNode = class {
      constructor(context, name, options) {
        const Constructor = processors.get(name)
        assert.ok(Constructor, id)
        unit = new Constructor(options)
        host.postMessage = data => port.onmessage({ data: structuredClone(data) })
        Object.assign(this, context.createGain(), { port: host })
      }
    }
    const rack = { [id]: { ...fresh(id), on: true } }
    const inserts = new StripProcessors(() => rack)
    const exit = ctx.createGain()
    const stage = inserts.order.Master[0].create(exit)
    const clock = inserts.clock(ctx)
    clock.begin(0)
    stage.update(true)
    clock.update({}, 110, 150)
    for (let step = 0; step < 13; step++)
      clock.pulse({ step, time: step / 10, seconds: .1, root: 110 }, {}, 0)
    await stage.ready
    assert.ok(unit && stage.processing, id)
    const output = buffer(2, 128, rate)
    let peakOut = 0
    for (let at = 0; at + 128 <= l.length; at += 128) {
      ctx.currentTime = environment.currentTime = at / rate
      environment.currentFrame = at
      for (const data of output.planes) data.fill(0)
      const input = [l, r].map(data => data.subarray(at, at + 128))
      unit.process([input], [output.planes], {})
      peakOut = Math.max(peakOut, peak(output))
    }
    assert.ok(peakOut > 1e-7, id + ' is silent')
    checkBypass(stage, exit, id)
    stage.close()
    assert.equal(clock.listeners.size, 0)
  }
})

// A script processor sounds up to two of its buffers late. An export that used one for
// these four played their loops behind the drums.
test('an instrument with its own processor sounds on the same frame in an export as in playback', async t => {
  for (const [id, moving, target] of [
    ['looptavern'], ['sluicebox'], ['foreverfalls'], ['fogparlor'], ['looptavern', 'CC 16'],
    ['looptavern', 'an LFO', 'speed'], ['foreverfalls', 'an LFO', 'pitch'], ['fogparlor', 'an LFO', 'filter'],
  ]) {
    const play = async offline => {
      const { ctx, nodes } = graph(true)
      ctx.input = () => ctx.createGain()
      if (offline) ctx.startRendering = ctx.suspend = () => {}
      const run = runWorklets(t, ctx, true)
      const song = new music.MusicProject()
      if (moving === 'CC 16') {
        // Tide Glass turns the speed of the tape by CC 16, some hundred times a second.
        const { sequence } = song
        sequence.setStep(1, 1, { note: 60, velocity: 100 })
        sequence.editChain(1, { add: 'tideglass' })
        sequence.editChain(1, { configure: 'tideglass', patch: { route1: 17, base: 64, attack: 0, decay: 8, sustain: 0 } })
        music.addDevice(song, 1, 'constellation:' + id)
      } else song.setConstellation({
        [id]: { ...fresh(id), on: true },
        ...(target && { eddyfield: { ...fresh('eddyfield'), on: true, level: 100, destinations: [id + '/' + target, '', '', ''] } }),
      })
      const rack = music.startRack(song, ctx, ctx, 0, 0, 1)
      // Freeze the test clock only for installation. A fixed number of event
      // turns cannot bound the first Wasm compile. During playback messages
      // still get just one turn per block, without an offline acknowledgement.
      const turn = () => new Promise(setImmediate)
      await rack.ready
      if (!offline) await turn()
      assert.ok(!nodes.some(n => n.kind === 'ScriptProcessor'), id)
      // Almost three steps of 125 ms, with a stop every 1024 frames. What the page sends
      // at a stop of the export arrives at the next one, unless the page waits for it.
      const stop = 1024, heard = new Float32Array(16 * stop)
      for (let frame = 0; frame < heard.length; frame += stop) {
        ctx.currentTime = frame / rate
        if (frame) rack.pump(ctx.currentTime)
        if (offline) await rack.ready
        else await turn()
        heard.set(run(frame, new Float32Array(stop)), frame)
        await turn()
      }
      rack.close()
      song.close()
      // What the processor does at a frame of its own. All of it comes ahead of that frame.
      const timed = run.arrived.filter(({ data }) => data?.controls && 'frame' in data)
      for (const { data, frame } of timed) assert.ok(data.frame >= frame, `${data.frame} arrived at ${frame}`)
      return { heard, frames: timed.map(({ data }) => data.frame) }
    }
    const live = await play(false), file = await play(true)
    assert.ok(live.heard.some(x => Math.abs(x) > .001), id + ' is silent')
    const off = live.heard.reduce((most, x, i) => Math.max(most, Math.abs(x - file.heard[i])), 0)
    assert.equal(off, 0, `${id} with ${moving} is off by ${off}`)
    // Nothing is lost at a stop, and nothing comes twice.
    assert.deepEqual(file.frames, live.frames)
    assert.equal(new Set(file.frames).size, file.frames.length)
    if (moving === 'CC 16') assert.ok(file.frames.filter(frame => frame > 1024).length > 10)
  }
})

test('an export never waits for ever for an instrument', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const turns = async () => { for (let i = 0; i < 10; i++) await new Promise(setImmediate) }
  for (const id of ['looptavern', 'sluicebox', 'foreverfalls', 'fogparlor'])
    for (const how of ['no module', 'no module, the rack closes', 'the context closes', 'no answer', 'the rack closes', 'the processor fails']) {
      const { ctx } = graph(true)
      ctx.input = () => ctx.createGain()
      ctx.startRendering = ctx.suspend = () => {}
      runWorklets(t, ctx, true)
      const nodes = []
      globalThis.AudioWorkletNode = class extends globalThis.AudioWorkletNode {
        constructor(...args) {
          super(...args)
          nodes.push(this)
          const { postMessage } = this.port
          this.port.postMessage = data => { if (data !== 'received') postMessage(data) }
        }
      }
      if (how.startsWith('no module')) ctx.audioWorklet.addModule = () => new Promise(() => {})
      const song = new music.MusicProject()
      song.setConstellation({ [id]: { ...fresh(id), on: true } })
      const rack = music.startRack(song, ctx, ctx, 0, 0, 1)
      if (how === 'the context closes') ctx.state = 'closed'
      let end
      rack.ready.then(() => { end = 'ready' }, error => { end = error.message })
      await turns()
      const text = id + ', ' + how
      if (how === 'the context closes') {
        assert.equal(nodes.length, 0, text)
        assert.equal(end, 'ready', text)
      } else {
        assert.equal(nodes.length, how.startsWith('no module') ? 0 : 1, text)
        assert.equal(end, undefined, text)
        if (how === 'no answer' || how === 'no module') {
          t.mock.timers.tick(29_999)
          await turns()
          assert.equal(end, undefined, text)
          t.mock.timers.tick(1)
        } else if (how.endsWith('the rack closes')) rack.close()
        else nodes[0].onprocessorerror()
        await turns()
        const { title } = devices[id]
        assert.equal(end, { 'no module': title + ' does not load', 'no answer': title + ' does not answer', 'the processor fails': title + ' stopped during export' }[how] ?? 'ready', text)
      }
      rack.close()
      song.close()
    }
})

test('live instruments report a refused worklet without switching audio engines', async t => {
  const failures = []
  t.after(music.onAudioKernelFailure(error => failures.push(error)))
  for (const id of ['looptavern', 'sluicebox', 'foreverfalls', 'fogparlor']) {
    const { ctx, nodes } = graph(true)
    runWorklets(t, ctx)
    ctx.input = () => ctx.createGain()
    ctx.audioWorklet.addModule = async () => { throw Error('refused ' + id) }
    const song = new music.MusicProject()
    song.setConstellation({ [id]: { ...fresh(id), on: true } })
    const rack = music.startRack(song, ctx, ctx, 0, 0, 1)
    try {
      await assert.rejects(rack.ready, new RegExp('refused ' + id))
      assert.equal(failures.length, 1, id)
      assert.equal(failures.pop().cause.message, 'refused ' + id)
      assert.ok(!nodes.some(node => node.kind === 'ScriptProcessor'), id)
    } finally {
      rack.close()
      song.close()
    }
  }
})

test('an export fails when the processor of an instrument can not load', async t => {
  const { ctx } = graph(true)
  runWorklets(t, ctx)
  ctx.input = () => ctx.createGain()
  ctx.startRendering = () => {}
  ctx.audioWorklet.addModule = async () => { throw Error('refused') }
  const song = new music.MusicProject()
  song.setConstellation({ looptavern: { ...fresh('looptavern'), on: true } })
  const rack = music.startRack(song, ctx, ctx, 0, 0, 1)
  await assert.rejects(rack.ready, /refused/)
  rack.close()
  song.close()
})

// Exercise the live host as well as the component functions. Both the note
// queue and the continuously read controls can change during lookahead.
const rackKey = (note = 45, at = 0, velocity = 100) => ({ note, at, velocity, duration: .09 })
const keyGrid = hits => ({ length: 16, channels: new Map([[3, hits]]) })
const keySlot = (id, edits) => ({ ...fresh(id), channel: 3, on: true, patch: { ...fresh(id).patch, ...edits } })
function keyedRack(state, hits, gain = 1, offline = false) {
  const { ctx, nodes, advance } = graph(true)
  if (offline) ctx.startRendering = () => {}
  const buses = Object.fromEntries(sources.map(name => [name, ctx.createGain()]))
  const rack = createRack(ctx, buses, undefined, () => ({ node: buses.Synth, gain, pan: 0 }))
  rack.update(state, 0, 110, 150, keyGrid(hits))
  return {
    rack, nodes, ctx, advance, buses,
    step(n, rest) { rack.pulse(n, .03 + n * .1, .1, 110, rest) },
    started() { return nodes.filter(n => n.started && reaches(n, buses.Synth)) },
  }
}

test('Tin Harp samples the latest key at each pluck and applies strip gain to autonomous strokes', () => {
  const state = { tinharp: keySlot('tinharp') }
  function harp(hits, gain) {
    const g = keyedRack(state, hits, gain)
    g.step(0)
    const out = g.nodes.find(x => x.outputs.has(g.buses.Synth))
    return { samples: g.started()[0].buffer.planes[0], level: out.gain.value }
  }
  const root = harp([rackKey()])
  assert.deepEqual(harp([rackKey(), rackKey(57, .875)]).samples, root.samples)
  assert.notDeepEqual(harp([rackKey(57)]).samples, root.samples)
  assert.equal(harp([], 0).level, 0)
  assert.equal(harp([], .5).level, root.level / 2)
  const g = keyedRack(state, [rackKey(), rackKey(57, 1)])
  g.step(0)
  g.step(1)
  g.advance(.08)
  const notes = keyGrid([rackKey()])
  g.rack.update(state, .5, 110, 150, notes)
  g.rack.refill(.08, [{ step: 1, time: .13, seconds: .1, root: 110, notes }])
  const control = keyedRack(state, [rackKey()])
  control.step(0)
  control.step(1)
  for (let i = 2; i < 8; i++) { control.step(i); g.step(i) }
  assert.deepEqual(g.started().map(n => n.buffer.planes[0]), control.started().map(n => n.buffer.planes[0]))
})

test('Cascade Eight reads each fractional MIDI attack and velocity independently', () => {
  const mod = keySlot('cascade8', { noteSource: 1, point0_0: 100, velocityDepth: 100 })
  mod.destinations[0] = 'notemotelbox/transpose'
  const state = music.readRack({ cascade8: mod, notemotelbox: keySlot('notemotelbox') })
  function rates(hits) {
    const g = keyedRack(state, hits)
    g.step(0)
    return g.started().map(n => n.playbackRate.value)
  }
  const expected = [32, 115].map(v => rates([rackKey(45, 0, v)])[0])
  assert.ok(expected[1] > expected[0])
  assert.deepEqual(rates([rackKey(45, .25, 32), rackKey(45, .75, 115)]), expected)
})

test('Trail Glass keeps a repeatedly played path while scattered starts fill the cache', () => {
  const { ctx, nodes } = graph()
  const { patch } = keySlot('trailglass', {
    key1: 60, key2: 60, duration1: 1, duration2: 1, direction1: 0, mode2: 0, scatter2: 100,
  })
  const unit = devices.trailglass.create(ctx, ctx.createGain())
  unit.update(patch, 110, 300)
  for (let i = 0; i < 33; i++)
    unit.noteOn(patch, 60, 100, { step: i, time: i * .1, seconds: .05, root: 110 })
  const sources = nodes.filter(n => n.kind === 'BufferSource')
  assert.equal(sources.length, 66)
  assert.equal(sources[0].buffer === sources[64].buffer, true)
  assert.equal(new Set(sources.map(n => n.buffer)).size, 34)
  unit.close()
})

test('Trail Glass reuses each scattered pass when a queued pair is recalled', () => {
  const { ctx, nodes } = graph()
  const { patch } = keySlot('trailglass', {
    solo: 1, direction1: 0, jitter1: 0, scatter1: 100, mode1: 1, duration1: 24,
  })
  const unit = devices.trailglass.create(ctx, ctx.createGain())
  let made = 0
  ctx.createBuffer = (...args) => { made++; return buffer(...args) }
  unit.update(patch, 110, 300)
  const play = time => {
    unit.noteOn(patch, patch.key1, 100, { step: 0, time, seconds: .05, root: 110 })
    return nodes.findLast(n => n.kind === 'BufferSource')
  }
  const a = play(1), b = play(1.05)
  assert.notEqual(a.buffer, b.buffer)
  unit.recall(.5)
  const c = play(1), d = play(1.05)
  assert.notEqual(a, c)
  assert.notEqual(b, d)
  assert.equal(a.buffer, c.buffer)
  assert.equal(b.buffer, d.buffer)
  assert.equal(made, 2)
  unit.recall(.5)
  patch.direction1 = 1
  assert.notEqual(play(1).buffer, a.buffer)
  assert.equal(made, 3)
  unit.close()
})

test('Trail Glass restores a sounding note after its queued replacement is deleted', () => {
  const slot = keySlot('trailglass', { limit1: 1, solo: 1, direction1: 2, duration1: 6 })
  const key = slot.patch.key1
  const before = [rackKey(key)]
  const state = music.readRack({ trailglass: slot })
  const g = keyedRack(state, [...before, rackKey(key, 1)])
  g.step(0)
  const original = g.started()[0], end = original.endTime
  g.step(1)
  assert.ok(original.endTime < end)
  g.advance(.08)
  const notes = keyGrid(before)
  g.rack.update(state, .5, 110, 150, notes)
  g.rack.refill(.08, [{ step: 1, time: .13, seconds: .1, root: 110, notes }])
  assert.equal(original.endTime, end)
  assert.equal(g.started().length, 1)
})

for (const [id, limit] of [['stackshack', 64], ['gritmill', 72]]) {
  test(id + ' has equal overlap limits in playback and export and frees slots by scheduled time', () => {
    for (const offline of [false, true]) {
      const hits = Array.from({ length: limit + 1 }, (_, i) => rackKey(36 + i))
      const g = keyedRack({ [id]: keySlot(id) }, hits, 1, offline)
      g.step(0)
      assert.equal(g.started().length, limit)
      g.step(160)
      assert.equal(g.started().length, 2 * limit)
    }
  })
}

test('Sounding Line holds a signed strip sample for keyed voices across lookahead snapshots', () => {
  const sensor = { ...fresh('sounding'), on: true }
  Object.assign(sensor.patch, { source: 0, interval: 100, low0: 0, high0: 1 })
  sensor.destinations[0] = 'notemotelbox/transpose'
  const rec = keySlot('notemotelbox', { pitchLength: 1, muteLength: 1, pitch0: 0 })
  const hits = [0, 1, 4].map(i => rackKey(45, i))
  const state = music.readRack({ sounding: sensor, notemotelbox: rec })
  const g = keyedRack({}, hits)
  let sample = -.5
  const makeTap = g.ctx.createAnalyser
  g.ctx.createAnalyser = () => Object.assign(makeTap(), { getFloatTimeDomainData: data => data.fill(sample) })
  const rates = []
  for (const i of [0, 1, 4]) {
    g.rack.update(state, i, 110, 150, keyGrid(hits))
    g.step(i)
    rates.push(g.started().at(-1).playbackRate.value)
    sample = .5
  }
  assert.equal(rates[0], rates[1])
  assert.equal(rates[2], 4 * rates[0])
  // A seek opens a fresh window even when it returns to the first hold.
  g.advance(.9)
  g.rack.update(state, 0, 110, 150, keyGrid(hits))
  g.rack.pulse(0, 1, .1, 110)
  assert.equal(g.started().at(-1).playbackRate.value, rates[2])
  sample = -.5
  g.rack.update(state, .5, 110, 150, keyGrid(hits))
  g.rack.pulse(1, 1.1, .1, 110)
  const changed = keyGrid([rackKey(45), rackKey(45, 1, 66)])
  g.rack.refill(1.05, [{ step: 1, time: 1.1, seconds: .1, root: 110, notes: changed }])
  assert.equal(g.started().at(-1).playbackRate.value, rates[2])
  const switched = { ...sensor, source: 'Drone' }
  g.rack.update({ ...state, sounding: switched }, 1.5, 110, 150, keyGrid([rackKey(45, 2)]))
  g.rack.pulse(2, 1.2, .1, 110)
  assert.equal(g.started().at(-1).playbackRate.value, rates[0])
})

for (const [id, knob] of [['cinderpool', 'voices'], ['sluicebox', 'drive']]) {
  test(id + ' binds live history to its own patch with or without modulation', () => {
    for (const mapped of [true, false]) {
      const mod = { ...fresh('gyre'), on: true }
      if (mapped) mod.destinations[0] = id + '/' + knob
      const state = music.readRack({ gyre: mod, [id]: { ...fresh(id), on: true } })
      const g = keyedRack(state, [])
      g.step(0)
      g.advance(.1)
      g.rack.update(state, 1, 110, 150, keyGrid([]))
      g.step(1)
      g.advance(.19)
      const own = state[id].patch, other = structuredClone(own)
      if (id === 'cinderpool') {
        assert.ok(music.cinderpool.readPool(own)?.voices)
        assert.equal(music.cinderpool.readPool(other), undefined)
      } else {
        assert.equal(music.sluicebox.freeze(own, 1.6, 150).stored, 2)
        assert.equal(music.sluicebox.freeze(other, 1.6, 150).stored, 8)
      }
      g.rack.stop()
    }
  })
}

test('Cinder Pool places its voices for headphones at every sample rate that Music offers', () => {
  for (const sampleRate of [32000, 44100, 48000, 88200, 96000]) for (const binaural of [0, 1]) {
    const pool = { ...fresh('cinderpool'), on: true }
    Object.assign(pool.patch, { binaural, run: 1 })
    const g = keyedRack(music.readRack({ cinderpool: pool }), [])
    g.ctx.sampleRate = sampleRate
    g.step(0)
    const panners = g.nodes.filter(n => n.kind === 'Panner')
    assert.equal(panners.length > 0, !!binaural, sampleRate + ' Hz')
    assert.ok(panners.every(n => n.panningModel === 'HRTF'))
    g.rack.stop()
  }
})

test('Bar clocks follow the meter and Note Motel separates loop restarts from bar restarts', () => {
  for (const barSteps of [12, 15, 16]) {
    const frame = { step: 0, time: 0, seconds: .125, root: 110, barSteps }
    assert.equal(music.sluice.column(fresh('sluice').patch, frame, 120).window, barSteps / 8)
    const mouths = { ...fresh('manymouths').patch, division: 7 }
    assert.equal(music.manymouths.clockAt(mouths, barSteps, barSteps).step, 1)
    const fossil = { ...fresh('tracefossil').patch, period: 6, origin: 0 }
    assert.equal(music.tracefossil.position(fossil, barSteps, barSteps), 0)
    const slot = keySlot('notemotelbox', { division: 0, reset: 1, pitchLength: 7, pitch0: 0, muteLength: 1 })
    const hit = { ...rackKey(45, barSteps - 1), length: 3 }
    Object.assign(slot.patch, { ['pitch' + (barSteps % 7)]: 12, duration0: 0, durationLength: 1 })
    assert.equal(music.notemotel.generate(slot.patch, barSteps, [hit], barSteps, 2 * barSteps)[0].length, 3)
    for (const reset of [0, 1]) {
      slot.patch.reset = reset
      const notes = { ...keyGrid([rackKey(), rackKey(45, barSteps)]), length: barSteps * 2, barSteps }
      const g = keyedRack({ notemotelbox: slot }, [])
      for (const step of [0, barSteps]) g.step(step, { barSteps, notes })
      const [a, b] = g.started().map(n => n.playbackRate.value)
      assert.equal(b / a, reset ? 1 : 2)
    }
  }
})

test('Bloomtap unison keeps short delays and shifted Rapids reels smooth their shared edge', () => {
  const patch = { ...fresh('bloomtap').patch, bias: 0, bend: 0, span: 0, link: 1, wobble: 0, tap0: 1, tap1: 1, tap2: 1 }
  for (let i = 0; i < 8; i++) patch['shift' + i] = 2
  const { ctx, nodes } = graph()
  const processor = devices.bloomtap.create(ctx, ctx.createGain())
  processor.update(patch, 110, 300)
  const delays = nodes.filter(n => n.kind === 'Delay').map(n => n.delayTime.value)
  for (const i of [0, 1, 2]) {
    const seconds = music.bloomtap.tapTime(patch, i, false) * .05
    assert.ok(Math.abs(delays[4 * i] + delays[4 * i + 2] - seconds) < 1e-9)
  }
  processor.close()
  const p = { ...fresh('longrapids').patch, chain: 1, Acount: 1, Alevel0: 100, Bcount: 1, Blevel0: 0, Blow: 0, Bhigh: 100, Bsmooth: 100 }
  const t = music.longrapids.period(p, 'A')
  for (const shift of [0, 33, -25]) {
    p.Bshift = shift
    assert.ok(Math.abs(music.longrapids.play(p, t - 1e-6).value - music.longrapids.play(p, t).value) < 1e-5)
  }
})

test('Ripple Well renders bend, pressure and slide into the prepared strike independently', () => {
  const slot = keySlot('ripplewell')
  function sound(gesture) {
    const g = keyedRack({ ripplewell: slot }, [{ ...rackKey(), gesture }])
    g.step(0)
    const { buffer } = g.started()[0]
    assert.ok(peak(buffer) > 0)
    return buffer
  }
  const plain = sound()
  for (const [axis, curve] of [['bend', [0, 12]], ['pressure', [0, 127]], ['timbre', [64, 0]]]) {
    const gesture = { curves: { [axis]: curve }, seconds: .16 }
    const changed = sound(gesture)
    assert.notDeepEqual(changed.planes[0], plain.planes[0], axis)
    assert.equal(sound(gesture), changed)
  }
  assert.equal(sound(), plain)
})

test('Loop Tavern reads CC16 at the requested frame and can withdraw an unheard speed edit', () => {
  function render(controls, remove) {
    const { ctx, nodes } = graph(true)
    const buses = Object.fromEntries(sources.map(name => [name, ctx.createGain()]))
    const rack = createRack(ctx, buses, undefined, undefined, () => 3)
    const state = { looptavern: { ...fresh('looptavern'), on: true } }
    const notes = { ...keyGrid([]), controls: new Map([[3, controls]]) }
    rack.update(state, 0, 110, 150, notes)
    rack.pulse(0, 0, .1, 110)
    rack.pulse(1, .1, .1, 110)
    if (remove) {
      rack.update(state, .5, 110, 150, keyGrid([]))
      rack.refill(.05, [{ step: 1, time: .1, seconds: .1, root: 110, notes: keyGrid([]) }])
    }
    const script = nodes.find(n => n.kind === 'ScriptProcessor')
    const outputBuffer = buffer(2, rate / 4, rate)
    script.onaudioprocess({ inputBuffer: buffer(2, rate / 4, rate), outputBuffer })
    rack.stop()
    return outputBuffer.planes[0]
  }
  const normal = render([])
  const cc = [{ cc: 16, at: 1.25, value: 1 }]
  const slower = render(cc)
  assert.deepEqual(slower.slice(0, 6000), normal.slice(0, 6000))
  assert.notDeepEqual(slower.slice(6000), normal.slice(6000))
  assert.deepEqual(render(cc, true), normal)
})

test('Loop Tavern keeps the audible CC speed while Drive moves before and after a queued edit', () => {
  function render(move, cancel) {
    const { ctx, nodes } = graph(true)
    const unit = devices.looptavern.create(ctx, ctx.createGain())
    const p = { ...fresh('looptavern').patch, blend: 0, wow: 0, feedback: 0 }
    unit.update(p, 110, 120)
    const pulse = (time, cc) => unit.pulse(p, { step: 0, time, root: 110, seconds: .125, gesture: { cc } })
    pulse(0, { 16: 127 })
    pulse(4096 / rate, { 16: 20 })
    if (cancel) unit.cancelPulses(4096 / rate)
    const script = nodes.find(n => n.kind === 'ScriptProcessor')
    const samples = new Float32Array(8192)
    for (let at = 0; at < samples.length; at += 512) {
      ctx.currentTime = at / rate
      if (move) unit.update({ ...p, drive: 35 + at / 512 }, 110, 120)
      const outputBuffer = buffer(2, 512, rate)
      script.onaudioprocess({ inputBuffer: buffer(2, 512, rate), outputBuffer })
      samples.set(outputBuffer.planes[0], at)
    }
    unit.close()
    return samples
  }
  const a = render(false, false), b = render(false, true)
  assert.ok(a.some((x, i) => x !== b[i]))
  for (const [cancel, reference] of [[false, a], [true, b]]) {
    const actual = render(true, cancel)
    assert.equal(actual.findIndex((x, i) => x !== reference[i]), -1)
  }
})

test('turning up a delayed effect keeps the dry path until the effect catches up', t => {
  const id = 'icesieve'
  t.mock.method(devices[id], 'create', ctx => ({
    input: ctx.createGain(), update() {}, pulse() {}, close() {},
  }))
  for (const sampleRate of [32000, 44100, 48000, 88200, 96000]) {
    const { ctx, nodes, advance } = graph()
    ctx.audioWorklet = {}
    ctx.sampleRate = sampleRate
    const slot = { ...fresh(id), on: false, level: 37, strip: 'Master' }
    slot.patch.size = 4
    const exit = ctx.createGain()
    const stage = new StripProcessors(() => ({ [id]: slot })).order.Master[0].create(exit)
    const [dry, wet] = nodes.filter(n => n.outputs.has(exit)).map(n => n.gain)
    stage.update(true)
    advance(1)
    slot.on = true
    stage.update(true)
    const opens = 1 + 4096 / sampleRate
    for (const [at, level] of [[1.01, 75], [1.02, 100], [opens + .01, 50]]) {
      advance(at)
      slot.level = level
      stage.update(true)
      const expected = Math.max(at, opens)
      assert.equal(dry.events.at(-1).time, expected)
      assert.equal(wet.events.at(-1).time, expected)
      assert.equal(dry.at(expected) + wet.at(expected), 1)
    }
    advance(2)
    stage.update(false)
    advance(3)
    stage.update(true)
    advance(3.01)
    stage.route(false)
    assert.equal(dry.at(3.01), 0)
    advance(3.02)
    stage.route(true)
    assert.equal(dry.at(3.02), 1)
    assert.equal(dry.at(3 + 4096 / sampleRate), .5)
    // The route and level can change before the device clock advances.
    slot.level = 100
    stage.update(true)
    assert.equal(dry.at(3.02), 1)
    assert.equal(wet.at(3.02), 0)
    assert.equal(dry.at(3 + 4096 / sampleRate), 0)
    assert.equal(wet.at(3 + 4096 / sampleRate), 1)
    advance(3.03)
    stage.update(false)
    assert.equal(dry.events.at(-1).time, 3.03)
    assert.equal(wet.events.at(-1).time, 3.03)
    assert.equal(dry.at(4), 1)
    assert.equal(wet.at(4), 0)
    stage.close()
  }
})

test('Glacier Mill keeps a held key up to its scheduled steal on a tempo restart', () => {
  const own = solo('glaciermill', even)
  for (let n = 48; n < 56; n++) own.press(.02, n, 100, 1)
  own.advance(.1)
  const before = new Set([48,49,50,51,52,53,54,55])
  assert.deepEqual(own.unit.heldKeys(), before)
  own.press(.16, 90, 100, 1)
  assert.deepEqual(own.unit.heldKeys(), before)
  own.unit.recall(.11)
  assert.deepEqual(own.unit.heldKeys(), before)
  own.press(.16, 90, 100, 1)
  own.advance(.16)
  assert.deepEqual(own.unit.heldKeys(), new Set([49,50,51,52,53,54,55,90]))
  own.unit.close()
})

for (const [id, settings] of Object.entries({
  mangrove: { memory: 100 },
  cavern: stepped.cavern,
  spillway: {
    SendCount: 1, EchoCount: 1, Send0: 100, Echo0: 100, SendIn0: 0, SendOut0: 0,
    EchoIn0: 0, EchoOut0: 0, delayMode: 1, delayMs: 5, direction: 0, feedback: 0, repeat: 0, duck: 0,
  },
  sprayglass: { delay: 10, size: 18, reverse: 0, pitch: 0, delayDepth: 0, sizeDepth: 0, pitchDepth: 0, recycle: 0, send: 0 },
})) {
  test(id + ' hears its first pulse and edits before the next render block', async t => {
    for (const loaded of [false, true]) {
      const { ctx } = graph(true)
      ctx.startRendering = ctx.suspend = () => {}
      const run = runWorklets(t, ctx, true)
      const slot = { ...fresh(id), on: true, level: 100 }
      Object.assign(slot.patch, settings)
      const inserts = new StripProcessors(() => ({ [id]: slot }))
      const stage = inserts.order.Master[0].create(ctx.createGain())
      const clock = inserts.clock(ctx)
      clock.update({}, 110, 120)
      stage.update(true)
      if (loaded) await stage.ready
      const pulse = (step, time) => clock.pulse({ step, time, seconds: .125, root: 110, barSteps: 16 }, {}, ctx.currentTime)
      pulse(0, 0)
      await stage.ready
      assert.ok(run.arrived.some(({ data }) => data?.time === 0), 'the first pulse has arrived')
      const input = Float32Array.from({ length: 8192 }, (_, i) => .2 * Math.sin(2 * Math.PI * 440 * i / rate))
      assert.ok(run(0, input).some(x => Math.abs(x) > .001))
      pulse(4, .5)
      clock.refill(ctx.currentTime, [])
      await stage.ready
      assert.ok(run.arrived.some(({ data }) => data?.cancel === .5), 'the edit has arrived')
      stage.close()
    }
  })
}

test('Bent Reed receives its first curve and live edits before the next render block', async t => {
  const { ctx } = graph(true)
  ctx.startRendering = ctx.suspend = () => {}
  const run = runWorklets(t, ctx, true)
  const slot = { ...fresh('bentreed'), on: true, level: 100 }
  const unit = devices.bentreed.create(ctx, ctx.createGain())
  unit.update(slot.patch)
  await unit.ready
  const curves = () => run.arrived.filter(({ data }) => ArrayBuffer.isView(data))
  assert.equal(curves().length, 1)
  slot.patch.y2 = -.3
  unit.update(slot.patch)
  await unit.ready
  assert.equal(curves().length, 2)
  unit.close()
})

test('Otter Space receives a tone edit after loading before the next export block', async t => {
  const { ctx } = graph(true)
  ctx.startRendering = ctx.suspend = () => {}
  const run = runWorklets(t, ctx, true)
  const unit = devices.fourotters.create(ctx, ctx.createGain())
  try {
    await unit.ready
    unit.update({ ...fresh('fourotters').patch, tone: 1, grain: 16, dropout: 0, repeat: 0 })
    await unit.ready
    assert.ok(run(0, new Float32Array(2048)).some(x => Math.abs(x) > .001))
    unit.passOnly()
    await unit.ready
    assert.equal(run.arrived.filter(({ data }) => data?.tone && !data.hz).length, 1)
  } finally {
    unit.close()
  }
})

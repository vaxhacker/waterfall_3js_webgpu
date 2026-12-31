import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { source } from './the-squirts/probes.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: [
      "export { devices, ids, sources, fresh, destinations, routed } from '@waterfallmusic/sdk/constellation/bank'",
      "export { createRack } from '@waterfallmusic/sdk/constellation/host'",
      "export { strikeStore } from '@waterfallmusic/sdk/constellation/voices'",
      "export { legoweltHit, preparedSample } from '@waterfallmusic/sdk/constellation/legowelt'",
    ].join('\n'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  footer: { js: '//# sourceURL=music-constellation-regression.js' },
})
const { devices, ids, sources, fresh, destinations, routed, createRack, strikeStore, legoweltHit, preparedSample } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

const rate = 48000
const { l, r } = source({ rate, seed: 1983, probe: 'blips', field: 'stereo', seconds: 1.3, active: 0.99 })
const finite = n => assert.ok(Number.isFinite(n), 'Invalid audio parameter ' + n)
// A straight-through replacement of one of these effects must fail even
// when the input still reaches the correct bus.
const buffered = new Set([
  'cavern', 'fogparlor', 'foreverfalls', 'fourotters', 'frosthold', 'highmist', 'icesieve',
  'looptavern', 'mangrove', 'opalfall', 'prismist', 'sluice', 'sluicebox', 'spillway',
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
    planes, length, sampleRate, duration: length / sampleRate, numberOfChannels: channels,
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

test('Music Constellation includes the full device bank', () => assert.ok(ids.length >= 66))

for (const id of ids) {
  test('Music Constellation processes and releases ' + id, () => {
    const { ctx, nodes } = graph()
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, ctx.createGain()]))
    const strips = new Set(Object.values(buses))
    const rack = createRack(ctx, buses)
    const spec = devices[id]
    const slot = { ...fresh(id), source: 'Falls', on: true }
    const effect = spec.kind === 'effect'
    if (spec.modulate) checkSockets(id, slot)

    try {
      rack.update({ [id]: fresh(id) }, 0, 110, 150)
      assert.equal(nodes.length, strips.size, 'Disabled device allocated nodes')
      rack.update({ [id]: slot }, 0, 110, 150)
      for (let step = 0; step < 13; step++) rack.pulse(step, step / 10, 0.1, 110)
      const sends = nodes.filter(n => [...n.outputs].some(to => strips.has(to)))
      if (spec.kind === 'modulator') assert.equal(sends.length, 0)
      else {
        assert.equal(sends.length, 1)
        assert.ok(sends[0].outputs.has(effect ? buses.Grains : buses.Synth))
        assert.equal(sends[0].gain.value, slot.level / 100)
      }
      const scripts = nodes.filter(n => n.kind === 'ScriptProcessor')
      if (buffered.has(id)) assert.ok(scripts.length, 'Missing offline processor')
      for (const script of scripts) {
        assert.ok(reaches(script, effect ? buses.Grains : buses.Synth))
        if (effect) assert.ok(reaches(buses.Falls, script))
        processBlocks(script, effect)
      }
      const started = nodes.filter(n => n.started)
      if (effect) {
        assert.ok(reaches(buses.Falls, buses.Grains))
        assert.ok(!reaches(buses.Falls, buses.Synth))
        assert.ok(!started.some(n => reaches(n, buses.Grains)), 'Unprompted wet source')
        for (const { curve } of nodes) {
          if (!curve) continue
          const zero = (curve.length - 1) / 2
          assert.ok(Math.abs(curve[Math.floor(zero)] + curve[Math.ceil(zero)]) <= 2e-7, 'Shaper added DC')
        }
        rack.update({ [id]: { ...slot, source: 'Drums' } }, 13, 110, 150)
        assert.equal(buses.Falls.outputs.size, 0)
        assert.ok(reaches(buses.Drums, buses.Grains))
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
// Every pad of the first recorded kit.
const padLengths = Array.from({ length: 16 }, (_, pad) => legoweltHit(pad)).map(({ signal, rate }) => signal.length / rate)
const pad = ([{ buffer }], hz) => {
  const other = follow('rainradarbox', { channel: 3 }, [{ at: 0, note: 36, velocity: 127 }]).started[0].buffer
  assert.ok(padLengths.some(s => Math.abs(s - buffer.duration) < 1 / rate), 'the whole pad')
  assert.ok(peak(buffer) > .1 && peak(buffer) <= 1)
  assert.notDeepEqual(buffer.planes[0], other.planes[0], 'not the kick at ' + hz)
}
const followers = {
  // One carrier a channel, an octave above the note at the default Transpose.
  // Spread raises the left one.
  floodbell: (voices, hz) => assert.deepEqual(voices.map(n => +(n.frequency.value / hz).toFixed(6)), [4.5, 2]),
  ripplewell: rendered,
  watershed: rendered,
  // Its strikes are recorded at 220 Hz.
  confluence: ([n], hz) => assert.ok(Math.abs(n.playbackRate.value * 220 / hz - 1) < 1e-9),
  // Jitter bends each pull by a few cents.
  foldwater: ([n], hz) => assert.ok(Math.abs(1200 * Math.log2(n.frequency.value / hz)) < 25),
  // Eight pipes at whole multiples of the note.
  eightings: (voices, hz) => assert.deepEqual(voices.map(n => +(n.frequency.value / hz).toFixed(6)), [1, 2, 3, 4, 5, 6, 7, 8]),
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
  // A key picks a pad, which plays for as long as the drum rings.
  rainradarbox: pad,
  junglegymbox: pad,
}

function follow(id, slot, hits, { root = 110, steps = 16 } = {}) {
  const { ctx, nodes, advance } = graph()
  const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, ctx.createGain()]))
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
  eightings: .185,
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

test('Music Constellation eightings lets go of its oldest note when a ninth arrives', () => {
  const { ctx, nodes } = graph()
  const unit = devices.eightings.create(ctx, ctx.createGain())
  const before = nodes.length
  const press = (time, note) => unit.trigger(fresh('eightings').patch, { step: 0, time, seconds: .1, root: 110 }, note, 100, 4)
  for (let i = 0; i < 8; i++) press(0, 40 + i)
  press(1, 60)
  press(1, 62)
  const voices = nodes.slice(before).filter(n => n.kind === 'Oscillator').filter((_, i) => i % 8 === 0)
  assert.deepEqual(voices.map(n => sounding(n, 1.1) > 0), [false, false, ...Array(8).fill(true)])
  assert.equal(voices[0].frequency.value, 110 * 2 ** (-5 / 12))
  unit.update(fresh('eightings').patch, 220, 150)
  assert.ok(Math.abs(voices[9].frequency.value - 220 * 2 ** (17 / 12)) < 1e-9, 'a held note follows the root')
  unit.close()
})

/** The one voice of Faucet Facets: its loudness and the pitch of its first oscillator. */
function facetsVoice(hits, patch = {}) {
  const played = follow('facets', { channel: 3, patch: { ...fresh('facets').patch, ...patch } }, hits)
  const { gain } = played.nodes.find(n => n.kind === 'Gain' && n.gain.events.some(e => e.ramp))
  const { frequency } = played.nodes.find(n => n.kind === 'Oscillator')
  return { ...played, level: t => gain.at(t), note: t => 45 + 12 * Math.log2(frequency.at(t) / 110) }
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b)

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
  // The short consonants of 1.28.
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

test('Music Constellation drum boxes play the General MIDI pad of a key', () => {
  for (const id of ['rainradarbox', 'junglegymbox']) {
    const drums = (...notes) => follow(id, { channel: 3 }, notes.map((note, at) => ({ at, note, velocity: 100, duration: .01 })))
      .started.map(n => n.buffer.planes[0])
    const [kick, snare, hat, again] = drums(36, 38, 42, 36)
    assert.deepEqual(again, kick)
    const power = (data, from, to) => data.subarray(from * rate, to * rate).reduce((sum, x) => sum + x * x, 0)
    assert.ok(power(kick, .02, .2) > 0, 'a short key does not choke the drum')
    const bright = data => data.reduce((sum, x, i) => sum + (i ? (x - data[i - 1]) ** 2 : 0), 0) / power(data, 0, 1)
    assert.ok(bright(kick) < bright(snare) && bright(kick) < bright(hat), 'kick is the darkest')
  }
})

test('Music Constellation drum boxes play a recorded pad to its end', () => {
  const own = solo('rainradarbox', { voiceKit: 1 })
  for (let note = 35; note <= 81; note++) own.press(note, note)
  const lengths = own.voices.map(n => n.endTime - n.startTime)
  assert.ok(lengths.every(s => padLengths.some(t => Math.abs(t - s) < 1e-3)), 'cut at ' + lengths)
  assert.ok(Math.max(...lengths) > 1.9)
  assert.ok(own.voices.every(n => n.buffer.duration >= n.endTime - n.startTime - 1e-3))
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
const polyphony = { floodbell: 8, eightings: 8, foldwater: 16, mouthriver: 16 }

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
  const paths = new Map()
  const trace = () => {
    for (let n of own.voices) {
      if (n.kind !== 'BufferSource' || n.loop || paths.has(n)) continue
      const gains = [], grain = n
      for (; n && n.kind !== 'WaveShaper'; [n] = n.outputs) if (n.kind === 'Gain') gains.push(n)
      // A key that was taken back at once never reached the output.
      if (!n) continue
      paths.set(grain, gains)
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
  /** The gains between a grain and the shared output. Each key has its own pair. */
  own.path = n => paths.get(n)
  own.levelAt = (n, time) => paths.get(n).reduce((x, { gain }) => x * gain.at(time), 1)
  return own
}
const even = { jitter: 0, lfo: 0, stereo: 0, spray: 0, flux: 0, mute: 0, spike: 0, fm: 0, motion: 0 }

test('Glacier Mill plays the pitch, the length and the velocity of a key', () => {
  for (const [note, hz] of [[45, 110], [57, 220], [64, 220 * 2 ** (7 / 12)]]) {
    const { grains, path, nodes } = grind([[.1, note, 100, .5]], { patch: even })
    assert.ok(grains.length > 4)
    for (const n of grains) rendered([n], hz)
    const [amp, trim] = path(grains[0])
    assert.ok(grains.every(n => path(n)[0] === amp), 'one key, one envelope')
    // 10 ms up, held for .5 s, then 600 ms down.
    assert.deepEqual([.1, .11, .3, .6, .9, 1.2].map(t => +(amp.gain.at(t) * 508 / 100).toFixed(4)), [0, 1, 1, 1, .5, 0])
    assert.equal(trim.gain.value, 1)
    // The first grain is half over at the key, so the note starts at once.
    assert.equal(grains[0].startTime, .1)
    assert.equal(grains[1].startTime, .1)
    assert.ok(grains[0].skip > .05 && !grains[1].skip)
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
  const { grains } = grind([[.1, 57, 100, 9]], { seconds: 12, patch: even })
  const starts = grains.map(n => n.startTime).slice(1)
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
  const late = grains.map(n => n.startTime).filter(t => t > 1.55 && t < 1.7)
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

test('Music Constellation gives every key its own pitch', () => {
  const pitch = { confluence: n => n.playbackRate, notemotelbox: n => n.playbackRate, foldwater: n => n.frequency, eightings: n => n.frequency, floodbell: n => n.frequency }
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
  const notes = { length: 16, channels: new Map([[3, [{ at: 15, note: 57, velocity: 100, duration: 9 }]]]) }
  for (const id of [...players, 'facets', 'glaciermill']) {
    const { ctx, nodes, advance } = graph()
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, ctx.createGain()]))
    const rack = createRack(ctx, buses)
    const patch = { ...fresh(id).patch, ...plain[id], ...(id === 'foldwater' && { drone: 1 }), ...(id === 'facets' && { held: 1 }) }
    const run = (from, to, channel, grid) => {
      for (let step = from; step < to; step++) {
        advance(step / 10)
        rack.update({ [id]: { ...fresh(id), on: true, patch, channel } }, step, 110, 150, grid)
        rack.pulse(step, step / 10 + .05, .1, 110)
      }
    }
    const left = () => nodes.filter(n => n.started && !n.ended && reaches(n, buses.Synth))
    run(0, 8, 0, silence)
    const pattern = left()
    run(8, 9, 3, silence)
    assert.deepEqual(pattern.filter(n => n.endTime > .8 || reaches(n, buses.Synth)), [], id + ' still runs its pattern')
    run(9, 16, 3, notes)
    const held = left()
    assert.ok(held.length, id + ' plays the channel')
    run(16, 17, 0, notes)
    assert.deepEqual(held.filter(n => n.endTime > 1.6), [], id + ' still holds a key')
    // Without its device, what a pattern or a key left behind has to end by itself.
    run(17, 20, 0, silence)
    rack.update({}, 20, 110, 150)
    assert.ok(left().every(n => n.endTime < 9), id + ' drones on without its device')
    run(20, 32, 3, notes)
    rack.update({}, 32, 110, 150)
    assert.ok(left().every(n => n.endTime < 13), id + ' holds a key without its device')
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
  for (const id of ['watershed', 'ripplewell', 'confluence', 'rainradarbox', 'junglegymbox', 'notemotelbox']) {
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

// What each pattern told its nodes at 28b87a5e85, before any device in this list
// could follow a channel. Every program for two bars, as weighted sums.
const before = {
  // Measured before it could play notes, at 7f38b38b05.
  glaciermill: [403, 3068.86205, 3247.31753, 1596, 66785.2391, 2915.0125],
  floodbell: [256, 1701.625, 4363.608, 855147.912, 0, 4752.63421],
  ripplewell: [36, 255, 317.895, 127, 28543.0065, 2332.01],
  watershed: [57, 444.25, 561.841104, 213, 45300.2236, 2332.01],
  confluence: [72, 532, 609.97576, 134.5, 5531130.95, 2751.94255],
  foldwater: [226, 1744, 2469.3995, 226147.613, 0, 82650.7514],
  eightings: [32, 0, 11484, 58261.5, 0, 2784.17541],
  mouthriver: [58, 447, 506.146667, 210.25, 157139.446, 3750.44675],
  notemotelbox: [58, 472.875, 509.53125, 108.621145, 2345084.84, 2721.97046],
  rainradarbox: [184, 1349.59591, 1387.14424, 710, 375465.026, 4183.45683],
  junglegymbox: [174, 1400.625, 1448.73625, 687, 420387.113, 4265.77471],
  facets: [35, 0, 13860, 5047.08919, 2266467.91, 19344.462],
}
/** What a 1.28 song holds where the programs of today differ. */
const settings = {
  // For every program in turn.
  floodbell: [{ harmonic: 2, spread: 18 }, { harmonic: 2 }, { harmonic: 3 }, { harmonic: 0 }, { harmonic: 4 }],
  eightings: { touch: 0, poly: 0, curve: 0 },
  mouthriver: { length: 0, slide: 0 },
}
function pattern(id) {
  const total = Array(6).fill(0)
  for (const [i, program] of [{}, ...devices[id].presets.map(p => p.patch)].entries()) {
    const patch = { ...program, ...(settings[id]?.[i] ?? settings[id]) }
    const { ctx, nodes, advance } = graph()
    const buses = Object.fromEntries([...sources, 'Grains'].map(name => [name, ctx.createGain()]))
    const rack = createRack(ctx, buses)
    for (let step = 0; step < 32; step++) {
      advance(Math.max(0, step / 8 - .05))
      rack.update({ [id]: { ...fresh(id), on: true, patch: { ...fresh(id).patch, ...patch } } }, step, 110, 120)
      rack.pulse(step, step / 8, 1 / 8, 110)
    }
    const add = (i, x) => { total[i] += x }
    nodes.filter(n => n.started).forEach((n, i) => {
      const weight = 1 + i % 7
      add(0, 1)
      add(1, weight * n.startTime)
      add(2, weight * Math.min(n.endTime, 99))
      add(3, weight * (n.playbackRate ?? n.frequency ?? n.offset).value)
      if (n.buffer) for (const plane of n.buffer.planes) for (let k = 0; k < plane.length; k++) total[4] += weight * (1 + k % 5) * plane[k] ** 2
    })
    for (const [i, n] of nodes.entries())
      for (const [k, e] of (n.gain?.events ?? []).entries()) add(5, (1 + (i + k) % 7) * e.n * (1 + e.time))
    rack.stop()
  }
  return total.map(x => +x.toPrecision(9))
}
test('Music Constellation patterns still play what they did before they could follow a channel', () => {
  for (const id of [...players, 'facets', 'glaciermill']) {
    pattern(id).forEach((x, i) => {
      assert.ok(Math.abs(x - before[id][i]) <= 1e-6 * Math.abs(before[id][i]), id + ' sum ' + i + ': ' + x + ' for ' + before[id][i])
    })
  }
})

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { MusicDocuments, MusicProject, MusicTransport, fresh, sdkAlias } from './midi/workstation.mjs'

const versions = {
  loadeddice: [{ drawing: 0 }, { drawing: 1 }],
  threeweirs: [{ freeRate: 0, freeTempo: 120 }, { freeRate: 1, freeTempo: 120 }],
  glasslake: [{ normalize: 0 }, { normalize: 1 }],
  windover: [{ quantize: 0 }, { quantize: 1 }],
  eightings: [{ touch: 0, poly: 0 }, { touch: 1, poly: 1 }],
  mouthriver: [{ length: 0, slide: 0 }, { length: 100, slide: 100 }],
  millwheel: [{ stereo: 0, stages: 1, bandRange: 0 }, { stereo: 1, stages: 2, bandRange: 1 }],
  bentreed: [{ stereo: 0, output: 0.48 }, { stereo: 1, output: 1 }],
}
const ids = Object.keys(versions)
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: ids.map(id => "export * as " + id + " from '@waterfallmusic/sdk/constellation/" + id + "'").join('\n'),
  },
  alias: sdkAlias, bundle: true, write: false, platform: 'node', format: 'esm',
})
const modules = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rate = 48000
const old = id => ({ ...fresh(id).patch, ...versions[id][0] })
// Reference values and Float32 samples from 9988cde201, before these dials existed.
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 24)
const digest = values => hash(JSON.stringify(values))
const sample = fn => Array.from({ length: 64 }, (_, i) => fn(i))
const near = (n, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(n - expected) <= tolerance, n + ' vs ' + expected)

test('old rack objects and song files restore the old sound, new slots and factory patches opt in', t => {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const docs = new MusicDocuments(project, transport)
  t.after(() => { transport.close(); project.close() })
  const rack = {}
  for (const id of ids) {
    const [before, start] = versions[id]
    const slot = fresh(id)
    for (const key of Object.keys(before)) {
      assert.equal(slot.patch[key], start[key], id + '/' + key)
      for (const { name, patch } of modules[id].device.presets)
        assert.equal(patch[key], start[key], id + '/' + name + '/' + key)
      delete slot.patch[key]
    }
    rack[id] = slot
  }
  rack.bentreed.patch.drive = 15
  rack.millwheel.patch.division = 12
  rack.threeweirs.patch.clock = 2
  const file = JSON.stringify({ ...JSON.parse(docs.save()), constellation: rack })
  project.setConstellation(rack)
  const upgraded = project.constellation
  project.setConstellation({})
  assert.doesNotThrow(() => docs.inspect(file))
  docs.load(file)
  for (const id of ids) {
    const expected = { ...rack[id].patch, ...versions[id][0] }
    assert.deepEqual(upgraded[id].patch, expected)
    assert.deepEqual(project.constellation[id].patch, expected)
  }
  const saved = docs.save()
  project.setConstellation(Object.fromEntries(ids.map(id => [id, fresh(id)])))
  const modern = docs.save()
  docs.load(saved)
  assert.equal(docs.save(), saved)
  docs.load(modern)
  assert.equal(docs.save(), modern)
  docs.revert()
  assert.equal(docs.save(), saved)
})

// Inspect the actual processor's routing and automation without a browser.
function param(value = 1) {
  return {
    value, events: [],
    setValueAtTime(v, at) { this.events.push({ v, at }); return this },
    setTargetAtTime(v, at, tau) { this.events.push({ v, at, tau }); return this },
    linearRampToValueAtTime(v, at) { this.events.push({ v, at, ramp: true }); return this },
    exponentialRampToValueAtTime(v, at) { this.events.push({ v, at, log: true }); return this },
    cancelScheduledValues(at) { this.events = this.events.filter(e => e.at < at); return this },
  }
}
function graph(id, patch) {
  const nodes = []
  function node(kind, props) {
    const n = {
      kind, inputs: [], outputs: [], ...props,
      connect(to) { to.inputs.push(this); this.outputs.push(to); return to },
      disconnect() {},
      start(at = 0, offset = 0) { this.startAt = at; this.offset = offset },
      stop(at) { this.stopAt = at },
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    currentTime: 0, sampleRate: rate,
    createGain: () => node('gain', { gain: param() }),
    createOscillator: () => node('oscillator', { frequency: param(), setPeriodicWave(wave) { this.wave = wave } }),
    createStereoPanner: () => node('pan', { pan: param() }),
    createPeriodicWave: (real, imag) => ({ real, imag }),
    createBufferSource: () => node('sample', { playbackRate: param() }),
    createBuffer(_, length, hz) {
      const data = new Float32Array(length)
      return { duration: length / hz, getChannelData: () => data }
    },
    createWaveShaper: () => node('shape'),
    createBiquadFilter: () => node('filter', { frequency: param(), Q: param() }),
  }
  const out = node('output')
  const unit = modules[id].device.create(ctx, out)
  unit.update(patch, 220, 120)
  return { ctx, nodes, out, unit }
}

// Compare adjacent samples against a sine at the same amplitude and frequency.
// Allow for the attack and a little numerical noise, and check for silent/NaN output.
function clean(signal, hz, sampleRate = rate, margin = 1.2, looping = false) {
  let peak = 0, jump = 0, last = looping ? signal.at(-1) : 0
  for (const x of signal) {
    peak = Math.max(peak, Math.abs(x))
    jump = Math.max(jump, Math.abs(x - last))
    last = x
  }
  assert.ok(peak > 1e-6 && peak <= 1, 'peak ' + peak)
  const bound = margin * peak * 2 * Math.sin(Math.PI * hz / sampleRate)
  assert.ok(jump <= bound, 'step ' + jump + ' > ' + bound)
  return peak
}

function assertStereo(legacy, unit, ctx, patch) {
  // Push a left-only signal through the two input paths. Speaker downmix
  // averages L and R, and the host duplicates the mono sum to both outputs.
  function leftOnly(processor) {
    const paths = processor.input.outputs
    const fold = paths.find(n => n.channelCountMode === 'explicit' && n.channelCount === 1)
    const direct = paths.find(n => n !== fold)
    assert.equal(fold.outputs[0], direct.outputs[0])
    return [direct.gain.value + fold.gain.value / 2, fold.gain.value / 2]
  }
  assert.deepEqual(leftOnly(legacy.unit), [0.5, 0.5])
  assert.deepEqual(leftOnly(unit), [1, 0])
  ctx.currentTime = 0.25
  unit.update({ ...patch, stereo: 0 }, 220, 120)
  const [a, b] = unit.input.outputs.map(n => n.gain.events.at(-1))
  assert.ok(a.tau >= 0.003 && a.tau === b.tau && a.v + b.v === 1)
}

test('Bent Reed preserves separate channels through a flat curve and restores the mono return exactly', () => {
  const m = modules.bentreed
  const p = old('bentreed')
  const legacy = graph('bentreed', p)
  const level = legacy.out.inputs[0].gain.value
  assert.equal(digest([m.table(p), sample(i => m.transfer(p, (i - 32) / 32) * level)]), '0128ec0e8b1399f35b28b75b')
  near(20 * Math.log10(level), -6.38, 0.01)
  const flat = { ...fresh('bentreed').patch, ...m.nullCurve() }
  const { unit, out, ctx } = graph('bentreed', flat)
  const trim = out.inputs[0].gain.value
  near(20 * Math.log10(trim), 0.03, 0.04)
  const wave = Float32Array.from({ length: rate }, (_, i) => 0.5 * Math.sin(2 * Math.PI * 440 * i / rate))
  const signal = wave.map(x => m.transfer(flat, x) * trim)
  assert.ok(signal.every((s, i) => Math.abs(s - wave[i]) < 1e-12))
  near(clean(signal, 440), 0.5)
  assertStereo(legacy, unit, ctx, flat)
  unit.close()
  legacy.unit.close()
})

// Static Web Audio low-pass response with the actual frequency and Q events.
function lowpass(filter, src) {
  const w = 2 * Math.PI * filter.frequency.events[0].v / rate
  const a = Math.sin(w) / (2 * 10 ** (filter.Q.events[0].v / 20))
  const c = Math.cos(w), b = (1 - c) / 2
  let y1 = 0, y2 = 0
  return src.map((x, i) => {
    const input = x + 2 * (src[i - 1] ?? 0) + (src[i - 2] ?? 0)
    const y = (b * input + 2 * c * y1 - (1 - a) * y2) / (1 + a)
    y2 = y1
    y1 = y
    return y
  })
}

test('Millwheel keeps both channels, cascades low passes and reaches Q 100 on the band pass', () => {
  const m = modules.millwheel
  const p = old('millwheel')
  assert.equal(digest(sample(i => [m.target(p, i % 16, rate), m.steps({ ...p, division: i % 20 }, i)])),
    'b0c154ff44abbc9a059fc63d')
  const base = { ...fresh('millwheel').patch, cut0: 500, res0: 0 }
  const first = graph('millwheel', { ...base, ...versions.millwheel[0] })
  const next = graph('millwheel', base)
  assertStereo(first, next.unit, next.ctx, base)
  for (const [fixture, stages] of [[first, 1], [next, 2]]) {
    const [a, b] = fixture.nodes.filter(n => n.type === 'lowpass')
    assert.equal(b.inputs[0], a)
    assert.equal(a.outputs.find(n => n.kind === 'gain').gain.value, 2 - stages)
    assert.equal(b.outputs[0].gain.value, stages - 1)
    assert.equal(a.frequency.events[0].v, 800)
    assert.deepEqual(a.frequency.events, b.frequency.events)
    near(10 ** (a.Q.events[0].v * stages / 20), 0.6)
    const amplitude = hz => {
      let signal = Float64Array.from({ length: rate / 5 }, (_, i) =>
        0.4 * Math.sin(2 * Math.PI * hz * i / rate) * Math.min(1, i / 1200))
      for (const filter of [a, b].slice(0, stages)) signal = lowpass(filter, signal)
      return clean(signal, hz)
    }
    const drop = 20 * Math.log10(amplitude(1600) / amplitude(3200))
    if (stages === 1) near(drop, 11.4, 0.1)
    else assert.ok(drop > 21.5 && drop < 26, 'cascade drop ' + drop)
    fixture.unit.close()
  }
  for (const [settings, res0, q] of [[p, 100, 8], [base, 96, 96], [base, 100, 100]]) {
    const { nodes, unit } = graph('millwheel', { ...settings, mode: 1, res0 })
    const band = nodes.find(n => n.type === 'bandpass')
    near(band.Q.events[0].v, q)
    near(1000 / band.Q.events[0].v, q === 8 ? 125 : 10, 0.5)
    unit.close()
  }
})

test('Millwheel divides a bar into 1–16 equal steps with no skipped or duplicate boundaries', () => {
  const m = modules.millwheel
  assert.equal(m.barDivision, 20)
  for (let length = 1; length <= 16; length++) {
    const p = { ...fresh('millwheel').patch, length, reset: 0, division: m.barDivision }
    const boundaries = []
    for (let tick = 0; tick < 48; tick++) {
      for (const { index, offset } of m.steps(p, tick)) {
        const time = tick + offset
        const pos = m.position(p, time)
        assert.equal(pos.index, index)
        if (pos.fraction < 1e-8) boundaries.push(time)
      }
    }
    assert.equal(boundaries.length, 3 * length)
    boundaries.forEach((time, i) => near(time, i * 16 / length))
  }
})

test('Gurgle Choir length follows individual slices, and a short step leaves the full consonant', () => {
  const m = modules.mouthriver
  const p = { ...fresh('mouthriver').patch, cell0: 57, cell1: m.rest, span: 0 }
  const notes = Array.from({ length: 32 }, (_, i) => i + 36)
  assert.equal(digest(notes.map(n => hash(m.articulate(n, 220, old('mouthriver')).data))), '935bd8196ffc79ccfcb1c1ed')
  for (const [n, ms] of [[46, 671], [48, 715], [50, 292], [53, 394], [57, 829], [60, 256], [64, 646], [65, 701]]) {
    const { data, rate } = m.articulate(n, 220, p)
    near(data.length * 1000 / rate, ms, 0.51)
    near(data[0], 0)
    near(data.at(-1), 0, 0.001)
  }
  const { unit, nodes } = graph('mouthriver', p)
  for (const [i, length] of [100, 50, 0].entries()) {
    unit.pulse({ ...p, length }, { step: 0, time: i, seconds: 0.125, root: 220 })
    const sample = nodes.findLast(n => n.kind === 'sample')
    near(sample.buffer.duration, (174 + 655 * length / 100) / 1000)
    near(sample.stopAt - i, (length ? sample.buffer.duration : 0.125) + 0.068)
  }
  unit.close()
})

test('Gurgle Choir sweeps into a stationary vowel loop in both directions', () => {
  const m = modules.mouthriver
  const p = fresh('mouthriver').patch
  for (const bend of [1, -1]) {
    const { unit, nodes } = graph('mouthriver', p)
    for (let n = 36; n <= 45; n++) {
      unit.pulse({ ...p, bend, cell0: n }, { step: 0, time: n - 36, root: 220, seconds: 0.125 })
      const player = nodes.findLast(n => n.kind === 'sample')
      assert.ok(player.loop)
      near(player.loopStart, 0.15)
      near(player.loopEnd - player.loopStart, 0.2)
      const data = player.buffer.getChannelData(0)
      const start = Math.round(player.loopStart * 24000)
      const end = Math.round(player.loopEnd * 24000)
      // Compare either side of the wrap with the next uninterrupted cycle.
      for (let i = 0; i < 100; i++) near(data[start + i], data[end + i], 1e-5)
      assert.ok(data.slice(0, 1200).some((v, i) => Math.abs(v - data[end - start + i]) > 0.05))
      clean(data.slice(start, end), m.shape(n)[3], 24000, 1.2, true)
    }
    unit.close()
  }
  near(m.advance(0, 1, 0.42, 0.5, true, 0.15), 0.22)
  near(m.advance(0.5, -1, 0.42, 0.5, true, 0.15), 0.28)
  // Reversing during the lead-in must seek to the same phase inside the
  // steady loop. Starting past loopEnd would snap to the loop boundary.
  const { ctx, unit, nodes } = graph('mouthriver', p)
  unit.pulse(p, { step: 0, time: 0, root: 220, seconds: 0.125 })
  ctx.currentTime = 0.04
  unit.update({ ...p, bend: -1 }, 220, 120)
  const reverse = nodes.findLast(n => n.kind === 'sample')
  near(reverse.offset, 0.26 - 1 / 24000)
  near(m.advance(0.46, 0, 0.1, 0.5, true, 0.15), 0.46)
  unit.close()
})

test('Eight Springs strikes at velocity, squares the sustain and releases from either ramp', () => {
  const m = modules.eightings
  assert.equal(digest(sample(i => m.envelope({ ...old('eightings'), velocity: i * 2 + 1 }, i * 0.125, 0.125))),
    '5d351875024b056072f60f88')
  for (const velocity of [20, 64, 127]) {
    const p = { ...fresh('eightings').patch, velocity, sustain: 100, gate: 100 }
    const full = m.envelope(p, 0, 0.125)
    near(full[1].value, velocity / 127)
    near(full[2].value, (100 * velocity / 127 ** 2) ** 2)
    for (const gate of [0.004, 0.01, 0.2]) {
      const partial = m.envelope(p, 0, gate / m.period(p))
      near(partial.at(-2).value, m.amplitude(full, gate))
      assert.equal(partial.at(-1).value, 0)
    }
  }
})

test('Eight Springs keeps sixteen independent tails and fades the oldest when a seventeenth arrives', () => {
  const p = { ...fresh('eightings').patch, pulse: 0, release: 3000, sustain: 100 }
  for (const poly of [0, 1]) {
    const { out, unit, nodes } = graph('eightings', { ...p, poly })
    const hit = i => unit.pulse({ ...p, poly, velocity: 127 - i },
      { step: i, time: i * 0.025, seconds: 0.125, root: 220 + i })
    for (let i = 0; i < 16; i++) hit(i)
    assert.equal(out.inputs.length, poly ? 16 : 1)
    if (poly) {
      out.inputs.forEach(({ gain }, i) => {
        near(gain.events[1].v, (127 - i) / 127)
        assert.ok(gain.events.at(-1).at > 3)
      })
      const tones = nodes.filter(n => n.kind === 'oscillator')
      assert.equal(tones.length, 16 * 8)
      near(tones[8].frequency.value, 221)
      const second = structuredClone(out.inputs[1].gain.events)
      hit(16)
      assert.equal(out.inputs.length, 16)
      assert.deepEqual(out.inputs[1].gain.events, second)
      const points = out.inputs[0].gain.events.map(({ v, at }) => ({ value: v, time: at }))
      const zero = points.findIndex(pt => pt.time === 0.4)
      assert.ok(zero > 0)
      near(points[zero - 1].time, 0.397)
      assert.equal(points[zero].value, 0)
      const tone = Float32Array.from({ length: rate }, (_, i) =>
        modules.eightings.amplitude(points, i / rate) * Math.sin(2 * Math.PI * 220 * i / rate))
      clean(tone, 220, rate, 1.4)
    }
    unit.close()
  }
})

test('Breezy Boardwalk snaps all 121 pitches before glide and preserves both hand axes', () => {
  const m = modules.windover
  const continuous = old('windover')
  assert.equal(digest(sample(i => m.target(continuous, i / 2, 220, rate))), '1a8bc38aa70e577d09315b82')
  const p = { ...fresh('windover').patch, loop: 0, cc1: 90, cc6: 32, scale: 0 }
  const set = new Set()
  for (let y = 0; y <= 127; y++) {
    const point = { ...p, cc6: y }
    const interval = m.interval(point, y)
    assert.equal(interval, Math.trunc(120 * y / 127) - 48)
    set.add(m.target(point, 0, 110, rate).frequency)
  }
  assert.equal(set.size, 121)
  const { ctx, unit, nodes } = graph('windover', p)
  unit.pulse(p, { time: 0, seconds: 0.125, root: 220, step: 0 })
  const pitch = nodes.find(n => n.kind === 'oscillator').frequency
  const before = pitch.value
  ctx.currentTime = 0.1
  const move = { ...p, cc6: 64.5 }
  unit.update(move, 220, 120)
  const { tau, v } = pitch.events.at(-1)
  near(tau, 0.034)
  near(v, 440)
  near(m.target(move, 0, 220, rate).gain, m.target(p, 0, 220, rate).gain)
  near(m.target({ ...move, cc1: 0 }, 0, 220, rate).gain, 0)
  let phase = 0
  const sweep = Float32Array.from({ length: rate / 2 }, (_, i) => {
    const t = Math.max(0, i / rate - 0.1)
    phase += 2 * Math.PI * (v + (before - v) * Math.exp(-t / tau)) / rate
    return Math.sin(phase)
  })
  clean(sweep, v)
  unit.close()
})

test('Lake-O-Phone scales by the square root of active sines and fades to the new level', () => {
  const m = modules.glasslake
  assert.equal(digest(m.cloud(old('glasslake'), 220, rate)), 'c57e2ceeb119f6a8b61d5818')
  const p = { ...fresh('glasslake').patch, count: 32, volume: 1, amp1: 1 }
  for (const count of [1, 2, 12, 13, 32]) {
    const [tone] = m.cloud({ ...p, count }, 220, rate)
    near(tone.gain, 0.8 / Math.sqrt(count))
    near(m.cloud({ ...p, count, normalize: 0 })[0].gain, 0.8 / count)
  }
  const { unit, nodes, ctx } = graph('glasslake', p)
  unit.pulse(p, { time: 0, root: 220, step: 0, seconds: 0.125 })
  ctx.currentTime = 0.1
  unit.update({ ...p, count: 1 }, 220, 120)
  const gains = nodes.filter(n => n.kind === 'gain')
  assert.equal(gains.length, 32)
  for (const { gain } of gains) {
    assert.ok(gain.events.at(-1).ramp)
    near(gain.events.at(-1).at, 0.114)
  }
  unit.close()
  for (const patch of [fresh('glasslake').patch, ...m.device.presets.map(p => p.patch)]) {
    const tones = m.cloud(patch, 220, rate)
    const mix = new Float32Array(2 * rate)
    for (const { frequency, gain } of tones) {
      const w = 2 * Math.PI * frequency / rate
      for (let i = 0; i < mix.length; i++) mix[i] += gain * Math.sin(i * w) * Math.min(1, i / (0.014 * rate))
    }
    clean(mix, Math.max(...tones.map(t => t.frequency)))
  }
})

function reels(patch, src, seconds) {
  const engine = modules.threeweirs.threeWeirs(rate)
  const left = new Float32Array(src.length), right = left.slice()
  engine.send({ type: 'patch', patch, seconds })
  for (let step = 0; step * seconds < src.length / rate; step++)
    engine.send({ type: 'pulse', frame: { time: step * seconds, seconds, step, root: 220 } })
  engine.render(0, src, src, left, right)
  return { left, right, engine }
}

test('Three Weirs Take plays the last recording, with the original song-rate grid for old free tapes', () => {
  const p = { ...old('threeweirs'), clock: 2 }
  const src = Float32Array.from({ length: 2 * rate }, (_, i) => 0.2 * Math.sin(i * 0.03))
  const { left, right } = reels(p, src, 0.1)
  assert.equal(digest([hash(left), hash(right)]), 'd4abc15ba47ebc6ee07d4537')
  assert.equal(modules.threeweirs.globalControls.find(d => d.key === 'dry').label, 'Take')
  const one = { ...p, dry: 100, wet: 0, speed1: 150, delay1: 0, offset1: 0, pan1: 64,
    level1: 127, level2: 0, level3: 0 }
  const ramp = src.map((_, i) => 0.05 + i / rate / 100)
  const take = reels(one, ramp, 0.125).left
  assert.equal(take[rate / 4], 0)
  near(Math.atanh(take[3 * rate / 4]) / 0.4, ramp[rate / 4], 1e-8)
})

test('Three Weirs free BPM overrides host pulses only in Free tape, including both endpoints', () => {
  const p = { ...fresh('threeweirs').patch, clock: 2, length1: 1, offset1: 0, delay1: 0, level2: 0, level3: 0 }
  for (const [clock, bpm, frames] of [[0, 5, 6000], [1, 500, 3000], [2, 5, 144000], [2, 500, 1440], [2, 60, 12000]]) {
    const src = Float32Array.from({ length: frames * 2 + 1 }, (_, i) => 0.2 * Math.sin(2 * Math.PI * 200 * i / rate))
    const { left, engine } = reels({ ...p, clock, freeTempo: bpm }, src, 0.125)
    assert.equal(engine.save()[0].left.length, frames)
    assert.ok(left.slice(0, frames).every(x => x === 0))
    clean(left, 200)
  }
  // Changing from 60 to 120 BPM halfway through a sixteenth leaves 62.5 ms.
  const engine = modules.threeweirs.threeWeirs(rate)
  const block = (bpm, length) => {
    engine.send({ type: 'patch', patch: { ...p, freeTempo: bpm }, seconds: 0.1 })
    engine.render(0, undefined, undefined, new Float32Array(length), new Float32Array(length))
  }
  block(60, 6000)
  block(120, 3001)
  assert.equal(engine.save()[0].left.length, 9000)

  // A recalled take follows the new tape grid even while recording is locked.
  // Old free tapes loop to the end of the take without a restart.
  for (const freeRate of [0, 1]) {
    const player = modules.threeweirs.threeWeirs(rate)
    const take = new Float32Array(rate)
    const patch = { ...p, freeRate, freeTempo: 60, speed1: 100, reverse1: 0, start1: 0 }
    player.send({ type: 'patch', patch, seconds: 0.125 })
    player.send({ type: 'restore', takes: [{ left: take, right: take, rate }] })
    player.render(0, undefined, undefined, new Float32Array(12001), new Float32Array(12001))
    near(player.read()[0].head, (freeRate ? 1 : 12001) / rate, 1e-9)
  }
})

test('Lucky Spill integrates line segments, including flat tops, zero gaps and falling edges', () => {
  const m = modules.loadeddice
  const before = old('loadeddice')
  assert.equal(digest(sample(i => m.spillAt(before, i * 2.35))), '74f49d84f1e68035941c6dcc')
  const weights = list => Object.fromEntries(m.points.map((key, i) => [key, list[i]]))
  const base = fresh('loadeddice').patch
  const hump = weights([0, 25, 50, 75, 100, 75, 50, 25, 0])
  for (const [curve, expected] of [
    [m.uniform, [1, 3, 5, 7, 9, 11, 13, 15]],
    [m.flat, Array(8).fill(8)],
    [weights(Array(9).fill(0)), Array(8).fill(8)],
    [hump, [2, 6, 10, 14, 14, 10, 6, 2]],
    [weights([0, 0, 0, 100, 0, 0, 0, 0, 0]), [0, 0, 32, 32, 0, 0, 0, 0]],
  ]) {
    const p = { ...base, ...curve }
    const { counts, odds } = m.histogram(p, 999)
    assert.equal(counts.reduce((a, b) => a + b), 64)
    const bins = Array(8).fill(0)
    for (let i = 0; i < 6400; i++) {
      const value = m.distribute(p, (i + 0.5) / 6400)
      bins[Math.floor(value * 8)]++
    }
    for (let i = 0; i < 8; i++) {
      near(odds[2 * i] + odds[2 * i + 1], expected[i] / 64)
      assert.equal(bins[i], expected[i] * 100)
    }
    for (const x of [0, 1]) assert.ok(Number.isFinite(m.distribute(p, x)))
  }
  for (const u of [0, 0.01, 0.2, 0.75, 1]) {
    near(m.distribute({ ...base, ...m.uniform }, u), Math.sqrt(u))
    near(m.distribute({ ...before, ...m.flat }, u), 0.5)
  }
  // Roll times and slews still come from the existing seed and beat clock.
  const p = { ...base, ...hump, interval: 0.2, extra: 0.4, rise: 0.4, fall: 0.4, grain: 0 }
  let last = m.modulate(p, 0)
  for (let i = 1; i <= 2048; i++) {
    const next = m.spillAt(p, i / 64)
    assert.ok(next.interval >= 0.2 && next.interval <= 0.6)
    assert.ok(Math.abs(next.output - last) <= 1 / (64 * 4 * 0.4) + 1e-6)
    last = next.output
  }
  assert.equal(m.modulate(p, 32), last)
})

test('the Lit panels expose each new setting in the applicable mode', async t => {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve('examples/mixer'),
      contents: "export { devicePanel, fresh, readRack } from '@waterfallmusic/sdk/elements'; export { render } from 'lit'",
    },
    alias: sdkAlias, bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'api',
  })
  const dom = new JSDOM('<main></main>', { runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const api = new Script(outputFiles[0].text + '\napi').runInContext(dom.getInternalVMContext())
  const root = dom.window.document.querySelector('main').attachShadow({ mode: 'open' })
  const key = name => root.querySelector('[data-key="' + name + '"]')
  const slider = name => root.querySelector('input[type=range][aria-label="' + name + '"]')
  for (const id of ids) {
    let rack = { [id]: api.fresh(id) }
    const patch = rack[id].patch
    const draw = () => api.render(api.devicePanel(rack, id, next => { rack = next }), root)
    draw()
    if (id === 'millwheel') {
      assert.ok(key('stages'))
      assert.ok(!key('bandRange') && !key('reset'))
      patch.mode = 1
      patch.division = 12
      draw()
      assert.ok(!key('stages') && key('bandRange') && key('reset'))
    } else if (id === 'threeweirs') {
      assert.ok(slider('Take%'))
      assert.ok(!key('freeRate') && !slider('Free tempo BPM'))
      patch.clock = 2
      draw()
      const bpm = slider('Free tempo BPM')
      assert.ok(key('freeRate') && bpm)
      assert.equal(bpm.min, '5')
      assert.equal(bpm.max, '500')
      bpm.value = '311'
      bpm.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
      assert.equal(api.readRack(rack)[id].patch.freeTempo, 311)
      rack[id].patch.freeRate = 0
      draw()
      assert.ok(!slider('Free tempo BPM'))
    } else {
      for (const name of Object.keys(versions[id][0])) assert.ok(key(name), id + ' / ' + name)
    }
  }
})

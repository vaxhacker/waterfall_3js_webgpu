import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { browserTest, ownElements } from './midi/shared-process.mjs'
import {
  MusicDocuments,
  MusicProject,
  MusicTransport,
  addDevice,
  devicesOn,
  fresh,
  sdkAlias,
  constellation,
} from './midi/workstation.mjs'

// Settings that a new device does not start with, and what it starts with.
const versions = {
  loadeddice: [{ drawing: 0 }, { drawing: 1 }],
  threeweirs: [
    { freeRate: 0, advanceMs: 125, output: 0.4 },
    { freeRate: 1, advanceMs: 125, output: 0.4 },
  ],
  windover: [{ quantize: 0 }, { quantize: 1 }],
  eightings: [
    { touch: 0, poly: 0, curve: 0 },
    { touch: 1, poly: 1, curve: 0.1 },
  ],
  mouthriver: [
    { length: 0, slide: 0 },
    { length: 100, slide: 100 },
  ],
  millwheel: [
    { stereo: 0, stages: 1, bandRange: 0 },
    { stereo: 1, stages: 2, bandRange: 1 },
  ],
  bentreed: [
    { stereo: 0, output: 0.48 },
    { stereo: 1, output: 1 },
  ],
}
const ids = Object.keys(versions)
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: ids
      .map(id => 'export * as ' + id + " from '@waterfallmusic/sdk/constellation/" + id + "'")
      .concat(
        "export { startRack } from '@waterfallmusic/sdk/constellation/scheduler'",
        "export { createRack } from '@waterfallmusic/sdk/constellation/host'",
        "export { StripProcessors } from '@waterfallmusic/sdk/constellation/inserts'",
        "export { programSource } from '@waterfallmusic/sdk/programs'",
      )
      .join('\n'),
  },
  alias: sdkAlias,
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  banner: ownElements,
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
})
const modules = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const rate = 48000
const old = id => ({ ...fresh(id).patch, ...versions[id][0] })
// The digests below are of reference values and Float32 samples with the first choice in `versions`.
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 24)
const digest = values => hash(JSON.stringify(values))
const sample = fn => Array.from({ length: 64 }, (_, i) => fn(i))
const near = (n, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(n - expected) <= tolerance, n + ' vs ' + expected)

test('new slots and factory patches start alike, and a song keeps the other choice of each setting', t => {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const docs = new MusicDocuments(project, transport)
  t.after(() => {
    transport.close()
    project.close()
  })
  const rack = {}
  for (const id of ids) {
    const [other, start] = versions[id]
    const slot = fresh(id)
    for (const key of Object.keys(other)) {
      assert.equal(slot.patch[key], start[key], id + '/' + key)
      for (const { name, patch } of modules[id].device.presets)
        assert.equal(patch[key], start[key], id + '/' + name + '/' + key)
    }
    rack[id] = { ...slot, patch: { ...slot.patch, ...other } }
  }
  // The effects share the Master, each in its own place.
  const effects = ids.filter(id => constellation[id].kind === 'effect')
  const placed = slots => {
    effects.forEach((id, index) => { slots[id].index = index })
    return slots
  }
  placed(rack)
  rack.bentreed.patch.drive = 15
  rack.millwheel.patch.division = 12
  rack.threeweirs.patch.clock = 2
  project.setConstellation(rack)
  const saved = docs.save()
  project.setConstellation(placed(Object.fromEntries(ids.map(id => [id, fresh(id)]))))
  const started = docs.save()
  assert.doesNotThrow(() => docs.inspect(saved))
  docs.load(saved)
  for (const id of ids) assert.deepEqual(project.constellation[id].patch, rack[id].patch, id)
  assert.equal(docs.save(), saved)
  docs.load(started)
  assert.equal(docs.save(), started)
  docs.revert()
  assert.equal(docs.save(), saved)
})

// Inspect the actual processor's routing and automation without a browser.
function param(value = 1) {
  return {
    value,
    events: [],
    setValueAtTime(v, at) {
      this.events.push({ v, at })
      return this
    },
    setTargetAtTime(v, at, tau) {
      this.events.push({ v, at, tau })
      return this
    },
    linearRampToValueAtTime(v, at) {
      this.events.push({ v, at, ramp: true })
      return this
    },
    exponentialRampToValueAtTime(v, at) {
      this.events.push({ v, at, log: true })
      return this
    },
    cancelScheduledValues(at) {
      this.events = this.events.filter(e => e.at < at)
      return this
    },
  }
}
function graph(id, patch) {
  const nodes = []
  function node(kind, props) {
    const n = {
      kind,
      context: ctx,
      inputs: [],
      outputs: [],
      ...props,
      connect(to) {
        to.inputs.push(this)
        this.outputs.push(to)
        return to
      },
      disconnect(to) {
        for (const target of this.outputs)
          if (!to || target === to) target.inputs = target.inputs.filter(n => n !== this)
        this.outputs = this.outputs.filter(target => to && target !== to)
      },
      start(at = ctx.currentTime, offset = 0) {
        this.queued = ctx.currentTime
        this.startAt = at
        this.offset = offset
      },
      stop(at = ctx.currentTime) {
        this.stopAt = at
      },
    }
    nodes.push(n)
    return n
  }
  const ctx = {
    currentTime: 0,
    sampleRate: rate,
    createGain: () => node('gain', { gain: param() }),
    createOscillator: () =>
      node('oscillator', {
        frequency: param(),
        setPeriodicWave(wave) {
          this.wave = wave
        },
      }),
    createStereoPanner: () => node('pan', { pan: param() }),
    createPeriodicWave: (real, imag) => ({ real, imag }),
    createBufferSource: () => node('sample', { playbackRate: param() }),
    createBuffer(_, length, hz) {
      const data = new Float32Array(length)
      return { duration: length / hz, getChannelData: () => data }
    },
    createWaveShaper: () => node('shape'),
    createScriptProcessor: () => node('script'),
    createBiquadFilter: () => node('filter', { frequency: param(), Q: param() }),
  }
  const out = node('output')
  if (!id) return { ctx, nodes, out }
  const unit = modules[id].device.create(ctx, out)
  unit.update(patch, 220, 120)
  return { ctx, nodes, out, unit }
}

// Compare adjacent samples against a sine at the same amplitude and frequency.
// Allow for the attack and a little numerical noise, and check for silent/NaN output.
function clean(signal, hz, sampleRate = rate, margin = 1.2, looping = false) {
  let peak = 0,
    jump = 0,
    last = looping ? signal.at(-1) : 0
  for (const x of signal) {
    peak = Math.max(peak, Math.abs(x))
    jump = Math.max(jump, Math.abs(x - last))
    last = x
  }
  assert.ok(peak > 1e-6 && peak <= 1, 'peak ' + peak)
  const bound = margin * peak * 2 * Math.sin((Math.PI * hz) / sampleRate)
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

test('Bent Reed preserves separate channels through a flat curve and returns mono at its own level', () => {
  const m = modules.bentreed
  const p = old('bentreed')
  const mono = graph('bentreed', p)
  // The last node rounds peaks. The output level is before it.
  const level = mono.out.inputs[0].inputs[0].gain.value
  assert.equal(
    digest([m.table(p), sample(i => m.transfer(p, (i - 32) / 32) * level)]),
    '0128ec0e8b1399f35b28b75b',
  )
  near(20 * Math.log10(level), -6.38, 0.01)
  const flat = { ...p, ...m.nullCurve() }
  assert.equal(flat.output, 1)
  flat.stereo = 1
  const { unit, out, ctx } = graph('bentreed', flat)
  const trim = out.inputs[0].inputs[0].gain.value
  near(20 * Math.log10(trim), 0.03, 0.04)
  const wave = Float32Array.from({ length: rate }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate))
  const signal = wave.map(x => m.transfer(flat, x) * trim)
  assert.ok(signal.every((s, i) => Math.abs(s - wave[i]) < 1e-12))
  near(clean(signal, 440), 0.5)
  assertStereo(mono, unit, ctx, flat)
  unit.close()
  mono.unit.close()
})

// Static Web Audio low-pass response with the actual frequency and Q events.
function lowpass(filter, src) {
  const w = (2 * Math.PI * filter.frequency.events[0].v) / rate
  const a = Math.sin(w) / (2 * 10 ** (filter.Q.events[0].v / 20))
  const c = Math.cos(w),
    b = (1 - c) / 2
  let y1 = 0,
    y2 = 0
  return src.map((x, i) => {
    const input = x + 2 * (src[i - 1] ?? 0) + (src[i - 2] ?? 0)
    const y = (b * input + 2 * c * y1 - (1 - a) * y2) / (1 + a)
    y2 = y1
    y1 = y
    return y
  })
}

// Powers and logarithms round the last bits of a double differently from one release of Node to the next. These
// reference numbers have six decimals, so 0.000001 Hz or dB is as close as they can be compared.
const written = 1e-6
// The cutoff in Hz, Q, resonance in dB and gain of each of the 16 steps.
const wheel = [
  [5125.409674, 0.956401, -0.387196, 1],
  [376.036869, 2.134869, 6.587425, 0.684407],
  [854.501141, 1.374459, 2.762633, 0.852971],
  [234.243576, 4.2964, 12.662094, 0.482445],
  [1828.83391, 1.875531, 5.462486, 0.730193],
  [510.429173, 3.231182, 10.187229, 0.556313],
  [2900.900849, 1.564511, 3.887572, 0.799486],
  [7255.177863, 1.033685, 0.287768, 0.983571],
  [907.263098, 5.150512, 14.237008, 0.440631],
  [220.621122, 2.559275, 8.162339, 0.625089],
  [1641.864021, 1.605565, 4.112559, 0.789198],
  [394.49991, 3.774485, 11.537155, 0.51472],
  [3708.662772, 1.117214, 0.962731, 0.946088],
  [303.079295, 1.875531, 5.462486, 0.730193],
  [849.396734, 4.186541, 12.437106, 0.488734],
  [2149.957553, 2.695353, 8.612314, 0.609105],
]
test('Millwheel keeps both channels, cascades low passes and reaches Q 100 on the band pass', () => {
  const m = modules.millwheel
  const p = old('millwheel')
  for (const [i, row] of wheel.entries()) {
    const { hz, q, db, compensation } = m.target(p, i, rate)
    for (const [k, value] of [hz, q, db, compensation].entries()) near(value, row[k], written)
  }
  // Whole steps and their fractions need no powers, so they are the same bits everywhere.
  assert.equal(digest(sample(i => m.steps({ ...p, division: i % 20 }, i))), '794fdb42aad43abc745d1a36')
  const base = { ...fresh('millwheel').patch, cut0: 500, res0: 0 }
  const first = graph('millwheel', { ...base, ...versions.millwheel[0] })
  const next = graph('millwheel', base)
  assertStereo(first, next.unit, next.ctx, base)
  for (const [fixture, stages] of [
    [first, 1],
    [next, 2],
  ]) {
    const [a, b] = fixture.nodes.filter(n => n.type === 'lowpass')
    assert.equal(b.inputs[0], a)
    assert.equal(a.outputs.find(n => n.kind === 'gain').gain.value, 2 - stages)
    assert.equal(b.outputs[0].gain.value, stages - 1)
    assert.equal(a.frequency.events[0].v, 800)
    assert.deepEqual(a.frequency.events, b.frequency.events)
    near(10 ** ((a.Q.events[0].v * stages) / 20), 0.6)
    const amplitude = hz => {
      let signal = Float64Array.from(
        { length: rate / 5 },
        (_, i) => 0.4 * Math.sin((2 * Math.PI * hz * i) / rate) * Math.min(1, i / 1200),
      )
      for (const filter of [a, b].slice(0, stages)) signal = lowpass(filter, signal)
      return clean(signal, hz)
    }
    const drop = 20 * Math.log10(amplitude(1600) / amplitude(3200))
    if (stages === 1) near(drop, 11.4, 0.1)
    else assert.ok(drop > 21.5 && drop < 26, 'cascade drop ' + drop)
    fixture.unit.close()
  }
  for (const [settings, res0, q] of [
    [p, 100, 8],
    [base, 96, 96],
    [base, 100, 100],
  ]) {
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
    for (const [i, time] of boundaries.entries()) near(time, (i * 16) / length)
  }
})

test('Gurgle Choir length follows individual slices, and a short step leaves the full consonant', () => {
  const m = modules.mouthriver
  const p = { ...fresh('mouthriver').patch, cell0: 57, cell1: m.rest, span: 0 }
  const notes = Array.from({ length: 32 }, (_, i) => i + 36)
  assert.equal(
    digest(notes.map(n => hash(m.articulate(n, 220, old('mouthriver')).data))),
    '935bd8196ffc79ccfcb1c1ed',
  )
  for (const [n, ms] of [
    [46, 671],
    [48, 715],
    [50, 292],
    [53, 394],
    [57, 829],
    [60, 256],
    [64, 646],
    [65, 701],
  ]) {
    const { data, rate } = m.articulate(n, 220, p)
    near((data.length * 1000) / rate, ms, 0.51)
    near(data[0], 0)
    near(data.at(-1), 0, 0.001)
  }
  const { unit, nodes } = graph('mouthriver', p)
  for (const [i, length] of [100, 50, 0].entries()) {
    unit.pulse({ ...p, length }, { step: 0, time: i, seconds: 0.125, root: 220 })
    const sample = nodes.findLast(n => n.kind === 'sample')
    near(sample.buffer.duration, (174 + (655 * length) / 100) / 1000)
    near(sample.stopAt - i, (length ? sample.buffer.duration : 0.125) + 0.068)
  }
  unit.close()
})

test('Gurgle Choir sings the pitch even on a two millisecond key', () => {
  const p = { ...fresh('mouthriver').patch, cell0: 55 }
  for (const gate of [0.002, 0.03, 0.04, 0.0401]) {
    const { unit, nodes } = graph('mouthriver', p)
    unit.trigger(p, { step: 0, time: 1, seconds: 0.05, root: 110 }, 65, 127, gate)
    const [word, vowel] = nodes.filter(n => n.kind === 'sample')
    assert.equal(word.loop, false)
    assert.equal(vowel?.loop, true, gate + ' s')
    near(vowel.startAt, 1 + gate / 2)
    near(vowel.stopAt, 1 + gate + p.release / 1000)
    const amp = vowel.outputs[0].outputs[0].gain.events
    assert.ok(amp[1].v > 0 && amp[1].at <= 1 + gate + 1e-9)
    assert.equal(amp.at(-1).v, 0)
    unit.close()
  }
})

test('Gurgle Choir reverses only the parked consonants that still sound', () => {
  const p = { ...fresh('mouthriver').patch, cell0: 55, bend: 0 }
  const { ctx, unit, nodes } = graph('mouthriver', p)
  for (let i = 0; i < 100; i++) {
    ctx.currentTime = i / 10
    unit.trigger(p, { step: 0, time: ctx.currentTime, seconds: 0.125, root: 110 }, 60, 110, 0.05)
  }
  ctx.currentTime = 11
  const parked = nodes.filter(n => n.kind === 'sample' && !n.loop && n.stopAt === undefined)
  assert.ok(parked.length > 0 && parked.length <= 16)
  const before = nodes.length
  unit.update({ ...p, bend: -1 }, 110, 120)
  const reversed = nodes.slice(before).filter(n => n.kind === 'sample')
  assert.equal(reversed.length, parked.length)
  unit.close()
})

test('Gurgle Choir can withdraw a future steal even after turning Bend', () => {
  const p = { ...fresh('mouthriver').patch, cell0: 55, bend: 0 }
  const { ctx, unit, nodes } = graph('mouthriver', p)
  const hit = time => unit.trigger(p, { step: 0, time, seconds: 0.125, root: 110 }, 60, 110, 1)
  for (let i = 0; i < 8; i++) hit(0)
  hit(0.15)
  ctx.currentTime = 0.08
  const before = nodes.length
  unit.update({ ...p, bend: -1 }, 110, 120)
  const first = nodes.slice(before).find(n => n.kind === 'sample')
  near(first.stopAt, 0.155)
  unit.recall(0.09)
  assert.ok(first.stopAt > 1)
  unit.close()
})

test('Gurgle Choir lets Bend reach a pattern voice up to its scheduled cut', () => {
  const p = { ...fresh('mouthriver').patch, cell0: 55, bend: 0, span: 0 }
  const { ctx, unit, nodes } = graph('mouthriver', p)
  const pulse = time => unit.pulse(p, { step: 0, time, seconds: 0.1, root: 220 })
  for (let i = 0; i < 100; i++) {
    ctx.currentTime = i / 10
    pulse(ctx.currentTime)
  }
  pulse(10)
  ctx.currentTime = 9.95
  unit.update({ ...p, bend: 1 }, 220, 120)
  const next = nodes.filter(n => n.playbackRate?.events.length)
  // Eight sounding now and the scheduled replacement.
  assert.equal(next.length, 9)
  near(next[0].stopAt, 10.005)
  ctx.currentTime = 10.01
  const after = nodes.length
  unit.update({ ...p, bend: -1 }, 220, 120)
  assert.equal(nodes.slice(after).filter(n => n.kind === 'sample').length, 8)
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
  assert.equal(
    digest(sample(i => m.envelope({ ...old('eightings'), velocity: i * 2 + 1 }, i * 0.125, 0.125))),
    '5d351875024b056072f60f88',
  )
  for (const velocity of [20, 64, 127]) {
    const p = { ...fresh('eightings').patch, velocity, sustain: 100, gate: 100, curve: 0 }
    const full = m.envelope(p, 0, 0.125)
    near(full[1].value, velocity / 127)
    near(full[2].value, ((100 * velocity) / 127 ** 2) ** 2)
    for (const gate of [0.004, 0.01, 0.2]) {
      const partial = m.envelope(p, 0, gate / m.period(p))
      near(partial.at(-2).value, m.amplitude(full, gate))
      assert.equal(partial.at(-1).value, 0)
    }
  }
})

test('Eight Springs keeps sixteen independent tails and fades the oldest when a seventeenth arrives', () => {
  const p = { ...fresh('eightings').patch, pulse: 0, release: 3000, sustain: 100, curve: 0 }
  for (const poly of [0, 1]) {
    const { out, unit, nodes } = graph('eightings', { ...p, poly })
    const hit = i =>
      unit.pulse(
        { ...p, poly, velocity: 127 - i },
        { step: i, time: i * 0.025, seconds: 0.125, root: 220 + i },
      )
    for (let i = 0; i < 16; i++) hit(i)
    const contours = poly ? out.inputs[0].inputs[0].inputs : out.inputs.filter(n => n.kind === 'gain')
    assert.equal(contours.length, poly ? 16 : 1)
    if (poly) {
      contours.forEach(({ gain }, i) => {
        near(gain.events[1].v, (127 - i) / 127)
        assert.ok(gain.events.at(-1).at > 3)
      })
      const tones = nodes.filter(n => n.kind === 'oscillator')
      assert.equal(tones.length, 16 * 8)
      near(tones[8].frequency.value, 221)
      const second = structuredClone(contours[1].gain.events)
      hit(16)
      assert.equal(tones[0].stopAt, 0.4)
      const sounding = nodes.filter(n => n.kind === 'oscillator' && n.startAt <= 0.4 && n.stopAt > 0.4)
      assert.equal(sounding.length, 128)
      assert.deepEqual(contours[1].gain.events, second)
      const points = contours[0].gain.events.map(({ v, at }) => ({ value: v, time: at }))
      const zero = points.findIndex(pt => pt.time === 0.4)
      assert.ok(zero > 0)
      near(points[zero - 1].time, 0.397)
      assert.equal(points[zero].value, 0)
      const tone = Float32Array.from(
        { length: rate },
        (_, i) => modules.eightings.amplitude(points, i / rate) * Math.sin((2 * Math.PI * 220 * i) / rate),
      )
      clean(tone, 220, rate, 1.4)
    }
    unit.close()
  }
})

test('Eight Springs uses Shared or 16 voices for the keys of a channel', () => {
  for (const poly of [0, 1]) {
    const p = { ...fresh('eightings').patch, poly }
    const { ctx, unit, nodes } = graph('eightings', p)
    const play = (i, time) => unit.trigger(p, { step: 0, time, seconds: 0.125, root: 110 }, 45 + i, 100, 1)
    const sounding = at =>
      nodes.filter(n => n.kind === 'oscillator' && n.startAt <= at && (n.stopAt ?? Infinity) > at)
    for (let i = 0; i < 16; i++) play(i, 0.01 * (i + 1))
    ctx.currentTime = 0.2
    const chord = sounding(0.2)
    assert.equal(chord.length, (poly ? 16 : 1) * 8, poly ? '16 voices' : 'Shared')
    near(chord[0].frequency.value, 110 * 2 ** ((poly ? 0 : 15) / 12))
    play(16, 0.25)
    near(chord[0].stopAt, 0.253)
    assert.equal(sounding(0.26).length, chord.length)
    unit.recall(0.21)
    assert.equal(sounding(0.26).length, chord.length)
    assert.equal(sounding(0.26)[0], chord[0])
    assert.equal(sounding(1.4).length, 0)
    unit.close()
  }
})

test('Eight Springs keeps the last held key when switching to Shared', () => {
  const p = fresh('eightings').patch
  const { ctx, unit, nodes } = graph('eightings', p)
  for (const note of [45, 52, 57])
    unit.trigger(p, { step: 0, time: 0, seconds: 0.125, root: 110 }, note, 100, 1)
  ctx.currentTime = 0.15
  unit.update({ ...p, poly: 0 }, 110, 120)
  const bank = nodes.filter(n => n.kind === 'oscillator')
  near(bank[0].stopAt, 0.153)
  const left = bank.filter(n => n.stopAt > 0.16)
  assert.equal(left.length, 8)
  near(left[0].frequency.value, 220)
  unit.close()
})

// The pitch in Hz on 64 half steps of the flight at 220 Hz.
const flight = [
  538.461093, 554.869765, 571.778463, 589.202424, 607.157351, 625.659422, 644.725312, 664.372203,
  684.617798, 676.261988, 668.008161, 659.855073, 651.801493, 643.846209, 635.988019, 628.225738,
  620.558197, 598.112517, 576.4787, 555.627381, 535.530258, 516.16005, 497.490466, 479.496163,
  462.152717, 452.790003, 443.616968, 434.629768, 425.824639, 417.197893, 408.745915, 400.465165,
  392.352174, 389.684534, 387.035031, 384.403543, 381.789947, 379.19412, 376.615943, 374.055295,
  371.512058, 378.160738, 384.928406, 391.817189, 398.829256, 405.966812, 413.232104, 420.627418,
  428.155081, 429.32508, 430.498276, 431.674679, 432.854296, 434.037136, 435.223209, 436.412523,
  437.605087, 449.098245, 460.893256, 472.998049, 485.420759, 498.169737, 511.25355, 524.680994,
]
test('Breezy Boardwalk snaps all 121 pitches before glide and preserves both hand axes', () => {
  const m = modules.windover
  const continuous = old('windover')
  const path = sample(i => m.target(continuous, i / 2, 220, rate))
  for (const [i, { frequency }] of path.entries()) near(frequency, flight[i], written)
  assert.equal(digest(path.map(({ gain }) => gain)), 'd14e9a49a1b49606a71889b0')
  const p = { ...fresh('windover').patch, loop: 0, cc1: 90, cc6: 32, scale: 0 }
  const set = new Set()
  for (let y = 0; y <= 127; y++) {
    const point = { ...p, cc6: y }
    const interval = m.interval(point, y)
    assert.equal(interval, Math.trunc((120 * y) / 127) - 48)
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
    phase += (2 * Math.PI * (v + (before - v) * Math.exp(-t / tau))) / rate
    return Math.sin(phase)
  })
  clean(sweep, v)
  unit.close()
})

function reels(patch, src, seconds) {
  const engine = modules.threeweirs.threeWeirs(rate)
  const left = new Float32Array(src.length),
    right = left.slice()
  engine.send({ type: 'patch', patch, seconds })
  for (let step = 0; step * seconds < src.length / rate; step++)
    engine.send({ type: 'pulse', frame: { time: step * seconds, seconds, step, root: 220 } })
  engine.render(0, src, src, left, right)
  return { left, right, engine }
}

test('Three Weirs Take plays the last recording, with Free tape on the sixteenths of the song', () => {
  const p = { ...old('threeweirs'), clock: 2 }
  const src = Float32Array.from({ length: 2 * rate }, (_, i) => 0.2 * Math.sin(i * 0.03))
  const { left, right } = reels(p, src, 0.1)
  assert.equal(digest([hash(left), hash(right)]), 'd4abc15ba47ebc6ee07d4537')
  assert.equal(modules.threeweirs.globalControls.find(d => d.key === 'dry').label, 'Take')
  const one = {
    ...p,
    dry: 100,
    wet: 0,
    speed1: 150,
    delay1: 0,
    offset1: 0,
    pan1: 64,
    level1: 127,
    level2: 0,
    level3: 0,
  }
  const ramp = src.map((_, i) => 0.05 + i / rate / 100)
  const take = reels(one, ramp, 0.125).left
  assert.equal(take[rate / 4], 0)
  near(Math.atanh(take[(3 * rate) / 4]) / 0.4, ramp[rate / 4], 1e-8)
})

test('Three Weirs advance time overrides host pulses only in Free tape, including both endpoints', () => {
  const p = {
    ...fresh('threeweirs').patch,
    clock: 2,
    length1: 1,
    offset1: 0,
    delay1: 0,
    level2: 0,
    level3: 0,
  }
  for (const [clock, advanceMs, frames] of [
    [0, 3000, 6000],
    [1, 30, 3000],
    [2, 3000, 144000],
    [2, 30, 1440],
    [2, 250, 12000],
  ]) {
    const src = Float32Array.from(
      { length: frames * 2 + 1 },
      (_, i) => 0.2 * Math.sin((2 * Math.PI * 200 * i) / rate),
    )
    const { left, engine } = reels({ ...p, clock, advanceMs }, src, 0.125)
    assert.equal(engine.save()[0].left.length, frames)
    assert.ok(left.slice(0, frames).every(x => x === 0))
    clean(left, 200)
  }
  // Changing from 250 to 125 ms halfway through a sixteenth leaves 62.5 ms.
  const engine = modules.threeweirs.threeWeirs(rate)
  const block = (advanceMs, length) => {
    engine.send({ type: 'patch', patch: { ...p, advanceMs }, seconds: 0.1 })
    engine.render(0, undefined, undefined, new Float32Array(length), new Float32Array(length))
  }
  block(250, 6000)
  block(125, 3001)
  assert.equal(engine.save()[0].left.length, 9000)

  // A recalled take follows the new tape grid even while recording is locked.
  // With the tape rate on Song it loops to the end of the take without a restart.
  for (const freeRate of [0, 1]) {
    const player = modules.threeweirs.threeWeirs(rate)
    const take = new Float32Array(rate)
    const patch = { ...p, freeRate, advanceMs: 250, speed1: 100, reverse1: 0, start1: 0 }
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
    assert.equal(
      counts.reduce((a, b) => a + b),
      64,
    )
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

const reviewed = [...ids, 'fourotters', 'foreverfalls', 'floodbell', 'eddyfield', 'wildrice']

/** Turn dials of a slot away from where a new device starts. */
function edited(id, slot) {
  Object.assign(slot.patch, versions[id]?.[0], {
    fourotters: { bend: 0 },
    foreverfalls: { voices: 0, gain: 0.8 },
    floodbell: { harmonic: 2 },
    eddyfield: { engine: 0 },
    wildrice: { engine: 0 },
    millwheel: { division: 12 },
  }[id])
  return slot
}

/** The settings of a slot, moved off their defaults where `versions` names another choice. */
const chosen = (id, slot) => ({
  ...slot.patch,
  ...versions[id]?.[0],
  ...{ foreverfalls: { gain: 0.8, voices: 0 }, millwheel: { division: 12 }, floodbell: { harmonic: 2 } }[id],
})

browserTest(() => {})('shared programs recall Constellation values and notice an edit', t => {
  const song = new MusicProject()
  t.after(() => song.close())
  song.addMidiTrack()
  for (const id of reviewed) {
    const data = chosen(id, fresh(id))
    const key = 'constellation:' + id
    addDevice(song, 1, key)
    const row = devicesOn(song, 1).find(d => d.entry.key === key)
    const source = modules.programSource(row)
    localStorage.setItem('waterfallmusic.presets.v1.' + key, JSON.stringify([{ name: 'Mine', data }]))
    assert.ok(
      source.list().some(item => item.id === 'user:Mine'),
      id,
    )
    source.load('user:Mine')
    assert.deepEqual(row.settings.read(), data, id)
    assert.deepEqual(source.current(), { id: 'user:Mine', edited: false })
    const dial = constellation[id].dials.find(d => d.max > d.min)
    row.settings.write({ [dial.key]: data[dial.key] === dial.min ? dial.max : dial.min })
    const now = source.current()
    assert.ok(now.id !== 'user:Mine' || now.edited, id + '/' + dial.key)
  }
})

async function panels(t) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve('packages/waterfall-core/music'),
      contents:
        "export { devicePanel, fresh, readRack } from '@waterfallmusic/sdk/elements'; export { render } from 'lit'",
    },
    alias: sdkAlias,
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    globalName: 'api',
  })
  const dom = new JSDOM('<main></main>', { runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const api = new Script(outputFiles[0].text + '\napi').runInContext(dom.getInternalVMContext())
  const root = dom.window.document.querySelector('main').attachShadow({ mode: 'open' })
  const key = name => root.querySelector('[data-key="' + name + '"]')
  const slider = name => root.querySelector('input[type=range][aria-label="' + name + '"]')
  const press = name =>
    [...root.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(name)).click()
  return { api, root, key, slider, dom, press }
}

test('Sounding Line holds the signed Strip sample or the RMS Level', () => {
  const d = constellation.sounding
  const p = { ...fresh('sounding').patch, low0: 0, high0: 1, trim: 0, interval: 25 }
  const samples = new Float32Array(2048).fill(0.5)
  const read = (source, tick) => d.modulate({ ...p, source }, tick, 0, samples)
  samples[2047] = -0.5
  near(read(0, 0), 0.25)
  samples[2047] = 0.5
  near(read(0, 0.5), 0.25)
  near(read(0, 1), 0.75)
  samples.fill(-0.5)
  near(read(2, 1), 0.75)
  near(read(0, 1), 0.25)
  samples.fill(0, 512)
  near(read(2, 2), 0.625)
  samples.fill(1)
  near(read(2, 2.5), 0.625)
  near(read(2, 3), 1)
})

test('Sounding Line switches between Strip, Noise and Level on the panel', async t => {
  const { api, root, slider, press } = await panels(t)
  let rack = { sounding: api.fresh('sounding') }
  const draw = () =>
    api.render(
      api.devicePanel(rack, 'sounding', next => {
        rack = next
      }),
      root,
    )
  draw()
  for (const [name, source] of [
    ['Level', 2],
    ['Strip', 0],
    ['Noise', 1],
  ]) {
    press(name)
    draw()
    assert.equal(rack.sounding.patch.source, source)
    assert.ok(slider(source === 1 ? 'Noise seed' : 'Strip gain'))
    assert.equal(
      root.querySelector('[aria-label="Output 1 scaled sample"]').textContent.trim() === '—',
      source !== 1,
    )
  }
})

test('the Lit panels expose each new setting in the applicable mode', async t => {
  const { api, root, key, slider, dom, press } = await panels(t)
  for (const id of ids) {
    let rack = { [id]: api.fresh(id) }
    const patch = rack[id].patch
    const draw = () =>
      api.render(
        api.devicePanel(rack, id, next => {
          rack = next
        }),
        root,
      )
    draw()
    if (id === 'millwheel') {
      assert.ok(key('stages'))
      assert.equal(key('division').querySelector('option:last-child').textContent, '16 ÷ steps')
      assert.ok(!key('bandRange') && !key('reset'))
      patch.mode = 1
      patch.division = 12
      draw()
      assert.ok(!key('stages') && key('bandRange') && key('reset'))
    } else if (id === 'threeweirs') {
      assert.ok(slider('Take%') && key('output'))
      assert.doesNotMatch(root.textContent, /BPM|storage off|Auto-load|unavailable/i)
      assert.ok(!key('freeRate') && !slider('Advance ms'))
      patch.clock = 2
      draw()
      const advanceMs = slider('Advance ms')
      assert.ok(key('freeRate') && advanceMs)
      assert.equal(advanceMs.min, '30')
      assert.equal(advanceMs.max, '3000')
      advanceMs.value = '311'
      advanceMs.dispatchEvent(new dom.window.Event('input', { bubbles: true }))
      assert.equal(api.readRack(rack)[id].patch.advanceMs, 311)
      rack[id].patch.freeRate = 0
      draw()
      assert.ok(!slider('Advance ms'))
    } else if (id === 'mouthriver') {
      assert.ok(slider('Consonant extension') && key('slide'))
    } else {
      for (const name of Object.keys(versions[id][0])) assert.ok(key(name), id + ' / ' + name)
    }
  }
})

test('Three Weirs reverse heads stay on the reel at all three rounding boundaries, live and offline', () => {
  const { threeWeirs, reelSource } = modules.threeweirs
  // A digest of both channels up to the frame where the head meets the boundary.
  for (const [sampleRate, start1, speed1, first, prefix] of [
    [44100, 998, 87, 44200, '54d4d6998e5a531caac481ea'],
    [48000, 999, 188, 48025, '4ea6c47a338214b8fa02815c'],
    [96000, 999, 95, 96100, '2a9244b990365490f4351234'],
  ]) {
    for (const freeRate of [0, 1]) {
      const patch = {
        ...fresh('threeweirs').patch,
        clock: 2,
        limit: 1000,
        freeRate,
        start1,
        speed1,
        length1: 8,
        offset1: 0,
        delay1: 0,
        reverse1: 1,
        record1: 1,
        record2: 0,
        record3: 0,
      }
      const message = { type: 'patch', patch, seconds: 0.125 }
      const src = Float32Array.from(
        { length: first + 4096 },
        (_, i) => 0.5 * Math.sin((2 * Math.PI * 330 * i) / sampleRate),
      )
      const engine = threeWeirs(sampleRate)
      engine.send(message)
      const expected = [new Float32Array(src.length), new Float32Array(src.length)]
      engine.render(0, src, src, ...expected)
      assert.equal(hash(Buffer.concat(expected.map(side => Buffer.from(side.buffer, 0, 4 * first)))), prefix)
      for (const side of expected) {
        assert.equal(
          side.findIndex(x => !Number.isFinite(x)),
          -1,
        )
        assert.ok(side.subarray(first + 1).some(x => Math.abs(x) > 0.001))
      }
      let Reels
      const scope = {
        sampleRate,
        currentFrame: 0,
        AudioWorkletProcessor: class {
          port = { postMessage() {} }
        },
        registerProcessor: (_, processor) => {
          Reels = processor
        },
      }
      new Script(reelSource()).runInNewContext(scope)
      const live = new Reels()
      live.port.onmessage({ data: message })
      const actual = expected.map(x => new Float32Array(x.length))
      for (let i = 0; i < src.length; i += 128) {
        scope.currentFrame = i
        const block = src.subarray(i, i + 128)
        live.process([[block, block]], [actual.map(x => x.subarray(i, i + 128))])
      }
      assert.deepEqual(actual, expected)
    }
  }
})

test('Three Weirs output scales both channels before protection and leaves the rack return alone', () => {
  const patch = { ...fresh('threeweirs').patch, length1: 1, offset1: 0 }
  assert.equal(Object.hasOwn(patch, 'freeTempo'), false)
  const x = Float32Array.from({ length: rate }, () => 0.2)
  const base = reels(patch, x, 0.125)
  const half = reels({ ...patch, output: 0.2 }, x, 0.125)
  for (const ch of ['left', 'right'])
    near(Math.atanh(half[ch].at(-1)) / Math.atanh(base[ch].at(-1)), 0.5, 1e-6)
})

function shapeAt(table, x) {
  const pos = ((1 + Math.min(1, Math.max(-1, x))) * (table.length - 1)) / 2
  const i = Math.floor(pos)
  return table[i] + (pos - i) * ((table[i + 1] ?? table[i]) - table[i])
}

test('Bent Reed limits the high-pass overshoot on each new stereo output', () => {
  const { device } = modules.bentreed
  for (const { patch } of device.presets.slice(0, 3)) {
    const { unit, out } = graph('bentreed', patch)
    const [guard] = out.inputs
    assert.equal(guard.kind, 'shape')
    const [trim] = guard.inputs
    const [filter] = trim.inputs
    assert.equal(filter.type, 'highpass')
    // The device bends the wave in blocks of 512 frames where there is no worklet.
    const [bend] = filter.inputs
    const [drive] = bend.inputs
    const block = 512
    const w = (2 * Math.PI * filter.frequency.value) / rate
    const alpha = Math.sin(w) / (2 * 10 ** (filter.Q.value / 20))
    const c = Math.cos(w)
    let raw = 0,
      peak = 0
    for (const hz of [220, 330]) {
      let a = 0,
        b = 0,
        y1 = 0,
        y2 = 0
      const sides = [new Float32Array(block), new Float32Array(block)]
      const bent = [new Float32Array(block), new Float32Array(block)]
      const wave = i => 0.7 * Math.sin((2 * Math.PI * i * hz) / rate) * Math.min(1, i / 480, (2 * rate - i) / 480)
      for (let i = 0; i < rate * 2; i++) {
        if (!(i % block)) {
          for (const side of sides) side.forEach((_, n) => { side[n] = wave(i + n) * drive.gain.value })
          bend.onaudioprocess({
            inputBuffer: { getChannelData: n => sides[n] },
            outputBuffer: { getChannelData: n => bent[n] },
          })
        }
        const s = bent[0][i % block]
        const y = (((1 + c) / 2) * (s - 2 * a + b) + 2 * c * y1 - (1 - alpha) * y2) / (1 + alpha)
        b = a
        a = s
        y2 = y1
        y1 = y
        const value = y * trim.gain.value
        raw = Math.max(raw, Math.abs(value))
        const result = shapeAt(guard.curve, value)
        if (Math.abs(value) < 0.94) near(result, value, 1e-7)
        peak = Math.max(peak, Math.abs(result))
      }
    }
    assert.ok(raw > 1 && peak < 1 && peak > 0.95, [raw, peak].join(' / '))
    unit.close()
  }
})

test('Gurgle Choir recomputes an extended consonant on slowing, parking, resuming and reversing', () => {
  const p = { ...fresh('mouthriver').patch, cell0: 57, cell1: modules.mouthriver.rest, span: 0, release: 0 }
  const { ctx, unit, nodes } = graph('mouthriver', p)
  unit.pulse(p, { step: 0, time: 0, seconds: 0.125, root: 220 })
  const player = () => nodes.findLast(n => n.kind === 'sample')
  const amp = player().outputs[0].outputs[0].gain
  const move = (time, bend) => {
    ctx.currentTime = time
    unit.update({ ...p, bend }, 220, 120)
  }
  near(player().stopAt, 0.831)
  move(0.1, 0.5)
  near(player().stopAt, 1.56)
  near(amp.events.at(-2).at, 1.558)
  near(amp.events.at(-1).at, 1.56)
  move(0.2, 0)
  assert.equal(player().stopAt, undefined)
  move(2, 1)
  near(player().stopAt, 2.681)
  move(2.1, -0.5)
  near(player().stopAt, 2.1 + (0.25 + 1 / 24000) * 2 + 0.002)
  near(amp.events.at(-1).at, player().stopAt)
  unit.close()
})

test('Millwheel restarts with each bar of the song, whatever its length', () => {
  const { steps, position } = modules.millwheel
  // Seven steps of a sixteenth each do not fit a whole number of times into these bars.
  const p = { ...fresh('millwheel').patch, length: 7, division: 12, reset: 1 }
  near(position(p, 1, 16).fraction, 0)
  assert.equal(position(p, 1, 16).index, 1)
  for (const barSteps of [4, 12, 16, 24])
    for (let i = 0; i < barSteps * 3; i++) {
      const at = barSteps + ' steps, ' + i
      assert.equal(position(p, i, barSteps).index, (i % barSteps) % 7, at)
      assert.deepEqual(steps(p, i, barSteps), [{ index: (i % barSteps) % 7, offset: 0 }], at)
    }
})

test('Millwheel uses the exact swung frame, the song bar, and the sounding step during Q edits', () => {
  const { steps, position, target } = modules.millwheel
  const p = { ...fresh('millwheel').patch, length: 10, glide: 0, reset: 1, division: 20 }
  const { ctx, nodes, unit } = graph('millwheel', p)
  for (let i = 0; i < 4; i++)
    unit.pulse(p, {
      step: i,
      time: (i + (i % 2) * 0.25) * 0.125,
      seconds: 0.125 * (i % 2 ? 0.75 : 1.25),
      root: 220,
      barSteps: 16,
    })
  const [low, second, band] = nodes.filter(n => n.kind === 'filter')
  near(low.frequency.events.find(e => e.v === target(p, 1, rate).hz).at, 0.2125)
  ctx.currentTime = 0.23
  const single = { ...p, stages: 1, mode: 1, bandRange: 0 }
  unit.update(single, 220, 120)
  for (const filter of [low, second])
    near(filter.Q.events.findLast(e => e.at === 0.23).v, target(single, 1, rate).db)
  near(band.Q.events.findLast(e => e.at === 0.23).v, target(single, 1, rate).q)
  unit.close()
  for (const barSteps of [3, 7, 12, 24]) {
    const changes = []
    for (let i = 0; i < barSteps * 2; i++)
      for (const { index, offset } of steps(p, i, barSteps)) {
        if (position(p, i + offset, barSteps).fraction < 1e-8) changes.push([index, i + offset])
      }
    assert.equal(changes.length, 20)
    changes.forEach(([index, t], i) => {
      assert.equal(index, i % 10)
      near(t, (i * barSteps) / 10)
    })
  }
})

test('Eight Springs bends each envelope segment, including early release, with a true linear zero', () => {
  const m = modules.eightings
  const patch = {
    ...fresh('eightings').patch,
    pulse: 0,
    gate: 100,
    velocity: 127,
    sustain: 0,
    attack: 100,
    decay: 100,
    release: 100,
  }
  for (const curve of [-0.9, 0, 0.1, 0.9]) {
    const full = m.envelope({ ...patch, curve }, 0, 0.3)
    const short = m.envelope({ ...patch, curve }, 0, 0.05)
    const mid = 0.5 - curve / 4
    near(m.amplitude(full, 0.05), mid)
    near(m.amplitude(full, 0.15), 1 - mid)
    near(m.amplitude(short, 0.05), mid)
    near(m.amplitude(short, 0.1), mid * (1 - mid))
    near(short.at(-1).value, 0)
    assert.ok(short.every((point, i) => !i || point.time > short[i - 1].time))
  }
})

function springsPatch() {
  const p = {
    ...fresh('eightings').patch,
    pulse: 0,
    velocity: 127,
    sustain: 127,
    gate: 100,
    attack: 2,
    decay: 2,
    release: 10005,
  }
  for (let n = 1; n <= 8; n++) {
    p['level' + n] = 127
    p['pan' + n] = 0
    if (n > 1) p['ratio' + n] = 1
  }
  return p
}

test('refill withdraws a queued Springs strike or Millwheel ramp and replays an edit just once', () => {
  for (const id of ['eightings', 'millwheel']) {
    const { ctx, out, nodes } = graph()
    const slot = { ...fresh(id), on: true }
    // Millwheel is an effect, so a strip holds it and the host only sends it the clock.
    const effect = id === 'millwheel'
    let rack = { [id]: slot }
    const strips = new modules.StripProcessors(() => rack)
    const stage = effect && strips.order.Master[0].create(out)
    const host = modules.createRack(ctx, { Synth: out, Wf33: ctx.createGain() }, undefined, undefined, undefined, strips.clock(ctx))
    const pulse = { step: 0, time: 0.05, seconds: 0.125, root: 220 }
    const update = patch => {
      rack = { [id]: { ...slot, patch } }
      host.update(rack, 0, pulse.root, 120)
    }
    update(slot.patch)
    if (effect) stage.update(true)
    host.pulse(0, pulse.time, pulse.seconds, pulse.root)
    ctx.currentTime = 0.02
    const edited = { ...slot.patch, ...(id === 'eightings' ? { velocity: 1 } : { cut0: 500, glide: 0 }) }
    update(edited)
    assert.equal(host.settled(0.02, [pulse]), effect, id)
    host.refill(0.02, [pulse])
    assert.ok(host.settled(0.02, [pulse]))
    host.refill(0.02, [pulse])
    if (id === 'eightings') {
      const tones = nodes.filter(n => n.kind === 'oscillator' && n.stopAt > 0.05)
      assert.equal(tones.length, 8)
      const contour = tones[0].outputs[0].outputs[0].outputs[0]
      near(Math.max(...contour.gain.events.map(e => e.v)), 1 / 127)
      pulse.root = 330
      assert.equal(host.settled(0.02, [pulse]), false)
      host.refill(0.02, [pulse])
      near(nodes.findLast(n => n.kind === 'oscillator' && n.frequency.value === 330).startAt, 0.05)
    } else {
      const events = nodes.find(n => n.type === 'lowpass').frequency.events
      near(events.at(-1).v, 800)
      near(events.at(-1).at, 0.05)
      assert.equal(events.filter(e => e.v === 800).length, 1)
    }
    host.stop()
  }
})

test('the scheduler preserves the current subdivision when editing the next short-bar pulse', t => {
  const song = new MusicProject()
  t.after(() => song.close())
  song.sequence.clock(300, 12)
  song.tune({ audioRoot: 220, audioSwing: 0 })
  const mill = fresh('millwheel')
  const springs = fresh('eightings')
  Object.assign(mill.patch, { length: 16, division: 20, glide: 0 })
  Object.assign(springs.patch, { pulse: 0, release: 1000 })
  const write = (cut2, velocity) =>
    song.setConstellation({
      millwheel: { ...mill, on: true, patch: { ...mill.patch, cut2 } },
      eightings: { ...springs, on: true, patch: { ...springs.patch, velocity } },
    })
  write(750, 110)
  const { ctx, nodes, out } = graph()
  // The mixer mounts the effect on its strip before the clock starts.
  const stage = song.inserts.order.Master[0].create(out)
  stage.update(true)
  const live = modules.startRack(song, { input: () => out }, ctx, 0, 0, 1)
  t.after(() => {
    live.close()
    stage.close()
  })
  const filter = nodes.find(n => n.type === 'lowpass')
  const updates = () => filter.frequency.events
  // 12 sixteenths × 50 ms divided into 16 steps. Both are primed by
  // the first two pulses, with a boundary inside each of them.
  const first = modules.millwheel.frequency(mill.patch.cut1)
  const prior = modules.millwheel.frequency(750)
  near(updates().find(e => e.v === first).at, 0.0375)
  near(updates().find(e => e.v === prior).at, 0.075)
  ctx.currentTime = 0.02
  write(500, 1)
  live.pump(ctx.currentTime)
  near(updates().find(e => e.v === first).at, 0.0375)
  assert.ok(!updates().some(e => e.v === prior))
  near(updates().find(e => e.v === 800).at, 0.075)
  const tones = nodes.filter(n => n.kind === 'oscillator' && n.outputs.length)
  assert.equal(tones.length, 16)
  for (const [i, osc] of tones.entries()) {
    const contour = osc.outputs[0].outputs[0].outputs[0]
    near(osc.startAt, i < 8 ? 0 : 0.05)
    near(Math.max(...contour.gain.events.map(e => e.v)), (i < 8 ? 110 : 1) / 127)
  }
})

// Read the actual Web Audio connections, including the two stereo gains,
// per-strike contours, voice sum, protection, and host level and gate.
// The production scheduler queues the strikes. There are no hand-set roots.
function springsMix(out, frames) {
  const signal = () => new Float64Array(frames)
  function automation(param) {
    const data = signal()
    let value = param.value,
      i = 0,
      target,
      coefficient
    for (const event of [...param.events, { at: frames / rate }]) {
      const end = Math.min(frames, Math.round(event.at * rate))
      const first = i
      for (; i < end; i++) {
        data[i] = event.ramp ? value + ((event.v - value) * (i - first)) / (end - first) : value
        if (coefficient) value += (target - value) * coefficient
      }
      if (event.tau) {
        target = event.v
        coefficient = 1 - Math.exp(-1 / (rate * event.tau))
      } else {
        value = event.v
        coefficient = 0
      }
    }
    return data
  }
  const path = []
  let guard = out.inputs[0]
  while (guard.kind !== 'shape') {
    assert.equal(guard.inputs.length, 1)
    path.push(automation(guard.gain))
    guard = guard.inputs[0]
  }
  const [sum] = guard.inputs
  const mix = [signal(), signal()]
  for (const contour of sum.inputs) {
    const gain = automation(contour.gain)
    assert.equal(contour.inputs.length, 8)
    for (const pan of contour.inputs) {
      const [level] = pan.inputs
      const [osc] = level.inputs
      const angle = (Math.PI * (1 + pan.pan.value)) / 4
      const step = (2 * Math.PI * osc.frequency.value) / rate
      const start = Math.round(osc.startAt * rate)
      const end = Math.min(frames, Math.round(osc.stopAt * rate))
      const left = Math.cos(angle) * level.gain.value,
        right = Math.sin(angle) * level.gain.value
      for (let i = start; i < end; i++) {
        const value = Math.sin((i - start) * step) * gain[i]
        mix[0][i] += value * left
        mix[1][i] += value * right
      }
    }
  }
  let raw = 0,
    peak = 0
  for (const side of mix)
    for (let i = 0; i < frames; i++) {
      raw = Math.max(raw, Math.abs(side[i]))
      const y = shapeAt(guard.curve, side[i] * sum.gain.value)
      peak = Math.max(peak, Math.abs(y))
      if (Math.abs(side[i]) <= 0.88) near(y, side[i], 1e-7)
      side[i] = path.reduce((x, level) => x * level[i], y)
    }
  return { mix, raw, peak }
}

test('Eight Springs plays the same complete bar through two host lookaheads and stops every bank', t => {
  function pump(interval, lookahead) {
    const song = new MusicProject()
    t.after(() => song.close())
    song.sequence.clock(300, 16)
    song.tune({ audioRoot: 220, audioSwing: 0 })
    const patch = springsPatch()
    song.setConstellation({ eightings: { ...fresh('eightings'), on: true, level: 100, patch } })
    const { ctx, nodes, out } = graph()
    const start = 0.055,
      end = start + 0.8
    const rack = modules.startRack(
      song,
      { input: () => out },
      ctx,
      start,
      start,
      end,
      undefined,
      undefined,
      lookahead,
    )
    for (let k = 1; k * interval < end; k++) {
      ctx.currentTime = k * interval
      rack.pump(ctx.currentTime)
    }
    const tones = nodes.filter(n => n.kind === 'oscillator')
    assert.equal(tones.length, 16 * 8)
    tones.forEach((osc, i) => {
      near(osc.startAt, start + Math.floor(i / 8) * 0.05)
      near(osc.frequency.value, 220)
      assert.ok(osc.stopAt > 10)
    })
    const { mix, raw, peak } = springsMix(out, Math.round(rate * end))
    assert.ok(raw > 12 && peak > 0.98 && peak < 1, [raw, peak].join(' / '))
    assert.ok(mix[0].some(x => x > 0.98) && mix[1].every(x => !x))
    rack.close()
    assert.equal(tones.filter(osc => osc.stopAt > ctx.currentTime).length, 0)
    return { mix, queued: tones.map(osc => osc.queued) }
  }
  const live = pump(0.016, 0.08),
    offline = pump(1024 / rate, 0.04)
  assert.notDeepEqual(live.queued, offline.queued)
  assert.deepEqual(live.mix, offline.mix)
})

test('Eight Springs releases silent banks without close or another attack', () => {
  const patch = springsPatch()
  const { ctx, unit, nodes } = graph('eightings', patch)
  for (let step = 0; step < 16; step++) unit.pulse(patch, { step, time: step / 20, seconds: 0.05, root: 220 })
  const tones = nodes.filter(n => n.kind === 'oscillator')
  assert.equal(tones.length, 128)
  assert.ok(tones.every(n => n.stopAt > 10 && n.stopAt < 11))
  ctx.currentTime = 32
  unit.update(patch, 220, 120)
  assert.equal(tones.filter(n => n.outputs.length).length, 0)
  unit.update({ ...patch, poly: 0 }, 220, 120)
  assert.equal(nodes.filter(n => n.kind === 'oscillator' && n.outputs.length).length, 8)
  unit.close()
  assert.equal(nodes.filter(n => n.kind === 'oscillator' && n.outputs.length).length, 0)
})

test('raw slots mount with their own settings and untouched data', async t => {
  const { api, root, key } = await panels(t)
  for (const id of reviewed) {
    const slot = api.fresh(id)
    let rack = { [id]: { ...slot, patch: chosen(id, slot) } }
    rack[id].level = 0
    rack[id].on = true
    const saved = JSON.stringify(rack)
    api.render(
      api.devicePanel(
        rack,
        id,
        next => {
          rack = next
        },
        { alert: 'Muted' },
      ),
      root,
    )
    assert.equal(JSON.stringify(rack), saved)
    assert.ok(root.querySelector('.warning'), id)
    if (id === 'foreverfalls') assert.equal(key('voices').querySelector('select').value, '0')
  }
})

test('Linear brings a turned down Bent Reed back to unity and leaves it mono', async t => {
  const { api, root, key, press } = await panels(t)
  let rack = api.readRack({ bentreed: edited('bentreed', api.fresh('bentreed')) })
  api.render(
    api.devicePanel(rack, 'bentreed', next => {
      rack = next
    }),
    root,
  )
  assert.equal(key('output').querySelector('input').value, '0.48')
  press('Linear')
  assert.equal(rack.bentreed.patch.drive, 0)
  assert.equal(rack.bentreed.patch.output, 1)
  assert.equal(rack.bentreed.patch.stereo, 0)
})

test('focused Millwheel readout follows recall', async t => {
  const { api, root, key, press } = await panels(t)
  let rack = { millwheel: api.fresh('millwheel') }
  const draw = () =>
    api.render(
      api.devicePanel(
        rack,
        'millwheel',
        next => {
          rack = next
          draw()
        },
        { barSteps: 12 },
      ),
      root,
    )
  draw()
  assert.equal(key('division').querySelector('option:last-child').textContent, 'Bar ÷ steps')
  const cell = root.querySelector('[aria-label="Cutoff step 1"]')
  cell.focus()
  const caption = () => root.querySelector('.scope output:not([hidden])').textContent
  assert.match(caption(), /5125 Hz/)
  press('Brass whistle')
  assert.equal(root.activeElement, cell)
  assert.match(caption(), /630 Hz/)
  assert.ok(caption().includes(cell.getAttribute('aria-valuetext')))
})

test('Falls holds its displayed phase until motion resumes', async t => {
  const { api, root, press } = await panels(t)
  let rack = { foreverfalls: { ...api.fresh('foreverfalls'), on: true } }
  const draw = tick =>
    api.render(
      api.devicePanel(
        rack,
        'foreverfalls',
        next => {
          rack = next
          draw(tick)
        },
        { running: true, tick, tempo: 120, barSteps: 12 },
      ),
      root,
    )
  const first = () => root.querySelector('.scope svg[role="img"] g[transform]').getAttribute('transform')
  draw(0)
  const start = first()
  draw(7)
  const moving = first()
  assert.notEqual(moving, start)
  press('Hold')
  assert.equal(first(), moving)
  draw(10)
  assert.equal(first(), moving)
  press('Rise')
  draw(11)
  assert.notEqual(first(), moving)
})

test('inactive controls and mapping choices follow the mode and preserve saved cables', async t => {
  const { api, root, key } = await panels(t)
  const rack = Object.fromEntries(reviewed.map(id => [id, { ...api.fresh(id), on: true }]))
  const draw = id =>
    api.render(
      api.devicePanel(rack, id, () => assert.fail('display changed a setting'), {
        root: 330,
        sampleRate: 48000,
      }),
      root,
    )
  const set = (id, patch) => {
    Object.assign(rack[id].patch, patch)
    draw(id)
  }
  set('fourotters', { tone: 1 })
  assert.ok(key('frequency') && !root.querySelector('[aria-label="Input strip"]'))
  set('fourotters', { tone: 0 })
  assert.ok(!key('frequency'))
  set('windover', { loop: 0 })
  assert.ok(!key('length'))
  set('windover', { loop: 1 })
  assert.ok(key('length'))
  set('foreverfalls', { toneInterval: 0, pitch: 127 })
  assert.ok(!key('rate') && !key('interval') && key('toneInterval'))
  assert.equal(key('pitch').querySelector('input').max, '118')
  assert.equal(key('pitch').querySelector('input').value, '118')
  assert.equal(rack.foreverfalls.patch.pitch, 127)
  assert.equal(root.querySelectorAll('.scope button:disabled').length, 3)
  set('floodbell', { harmonic: 6 })
  assert.ok(!key('wheel') && !key('depth'))
  set('eightings', { solo: 1, selected: 4 })
  assert.ok(!key('wheel') && !key('depth'))
  set('eddyfield', { hold: 1 })
  assert.ok(key('force') && !key('coupling') && root.querySelector('[aria-label="Division"]:disabled'))
  set('wildrice', { mess: 0, size: 500, fade: 500, spacing: 5, delayWindow: 0, jitter: 0 })
  assert.match(root.textContent, /Grain 40 ms · Fade 20 ms/)
  assert.match(root.textContent, /Freeze · 2000 ms/)
  assert.ok(!key('pitch') && !key('amount') && !key('waveRate'))
  // A grain ends before its voice comes round again, and is as long as both fades.
  assert.ok(!key('size'), 'one length is left')
  set('wildrice', { spacing: 447, fade: 185, size: 0 })
  assert.deepEqual(['min', 'max', 'value'].map(k => key('size').querySelector('input')[k]), ['370', '500', '370'])
  assert.equal(rack.wildrice.patch.size, 0)
  set('wildrice', { spacing: 50, fade: 100, size: 500 })
  assert.deepEqual(['min', 'max', 'value'].map(k => key('size').querySelector('input')[k]), ['200', '400', '400'])
  set('wildrice', { fade: 500, spacing: 447 })
  assert.ok(!key('size'), 'the two fades are longer than any setting')
  set('wildrice', { spacing: 5 })
  assert.equal(key('delayPitch').querySelector('input').max, '1')
  set('wildrice', { mess: 1, amount: 0 })
  assert.equal(key('amount').querySelector('output').textContent, '0.01×')
  set('wildrice', { engine: 0, offset: 0 })
  assert.ok(key('pitch') && !key('spacing') && !key('amount'))
  assert.deepEqual(['min', 'max'].map(k => key('size').querySelector('input')[k]), ['0', '500'])
  const row = note => Object.fromEntries(modules.mouthriver.cells.map(cell => [cell, note]))
  set('mouthriver', row(57))
  assert.ok(key('length') && !key('slide'))
  set('mouthriver', row(36))
  assert.ok(key('slide') && !key('length'))
  const cables = ['floodbell/wheel', 'foreverfalls/interval', 'wildrice/spacing', 'fourotters/frequency']
  rack.loadeddice.destinations = [...cables]
  const saved = JSON.stringify(rack)
  for (const disabled of [true, false]) {
    draw('loadeddice')
    const menus = [...root.querySelectorAll('.sockets select')]
    assert.equal(menus.length, 4)
    menus.forEach((menu, i) => {
      assert.equal(menu.value, cables[i])
      assert.equal(menu.selectedOptions[0].disabled, disabled)
      assert.equal(menu.closest('label').textContent.includes('Mapped'), !disabled)
      assert.equal(menu.querySelector('option[value="foreverfalls/rate"]').disabled, disabled)
    })
    assert.deepEqual([...api.readRack(rack).loadeddice.destinations], cables)
    if (disabled) {
      assert.equal(JSON.stringify(rack), saved)
      rack.floodbell.patch.harmonic = 0
      rack.foreverfalls.patch.voices = 0
      rack.wildrice.patch.engine = 1
      rack.fourotters.patch.tone = 1
    }
  }
})

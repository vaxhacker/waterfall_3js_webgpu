import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export { prepareFourier } from './src/audio/fourier'
      export * from './src/audio/delay-line'
      export * from './src/audio/mistbank-room'
      export * from './src/audio/mistbank-eq'
      export * from './src/sim/mistbank-design'
      export * from './src/sim/mistbank-processor'`,
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'esm', minify: true, platform: 'node', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const fourierModule = await m.prepareFourier()
const wet = { ...m.mistbank.defaults, audioTempo: 120, audioMistPre: 0, audioMistMix: 100, audioMistDuck: 0 }
const clear = {
  audioMistEarlyMotion: 0, audioMistEarlyCut: 0, audioMistEarlyLight: 100, audioMistEarlyDiffusion: 0,
  audioMistLateMotion: 0, audioMistLateCut: 0, audioMistLateLight: 100,
}
const late = { ...clear, audioMistEarlyLevel: -60 }
const energy = x => x.reduce((sum, v) => sum + v * v, 0)
const peak = x => x.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
const density = x => x.filter(v => Math.abs(v) > 1e-5).length
const brightness = x => x.reduce((sum, v, i) => sum + (v - (x[i - 1] ?? 0)) ** 2, 0) / energy(x)
function render(unit, count, left, right) {
  const l = new Float32Array(count), r = new Float32Array(count)
  unit.process(0, left, right, l, r)
  assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
  assert.equal(unit.meter[5], 0)
  return { l, r }
}
function impulse(patch, count = 9600, rate = 48000, mono = true) {
  const unit = m.makeMistbank(rate, { ...wet, ...patch })
  const x = new Float32Array(count)
  x[0] = .6
  return render(unit, count, x, mono ? undefined : new Float32Array(count))
}

function workletAt(rate) {
  let Processor
  const name = 'mistbank-probe'
  Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', 'currentTime', m.mistbankSource(name, true))(
    class { port = { postMessage(data) { this.reading = data } } },
    (id, ctor) => { assert.equal(id, name); Processor = ctor }, rate, 0)
  return Processor
}

test('the first wall follows milliseconds, tempo divisions and dotted bars', () => {
  for (const rate of [44100, 48000, 96000, 8000]) {
    const first = patch => impulse(patch, Math.ceil((m.mistbankTimes({ ...wet, ...patch }).pre + .02) * rate), rate)
      .l.findIndex(v => Math.abs(v) > 1e-7)
    const onset = first({})
    assert.equal(onset, Math.round(.0087 * rate * m.mistbankTimes(wet).earlyScale))
    assert.equal(first({ audioMistPre: 137 }), onset + Math.round(.137 * rate))
    assert.equal(first({ audioMistClock: 4, audioMistFeel: 2 }), onset + Math.round(.375 * rate))
    assert.equal(first({ audioMistClock: 5, audioMistFeel: 1 }), onset + Math.round(rate / 12))
    if (rate === 8000) assert.equal(first({ audioMistClock: 1, audioMistFeel: 2, audioTempo: 40 }), onset + 9 * rate)
  }
})

test('custom room delays still receive every wall and feedback tap', () => {
  const rate = 44100, lines = []
  function line(frames, fade) {
    const ring = m.delayLine(frames, fade)
    const counts = { frames, reads: 0, writes: 0 }
    lines.push(counts)
    return {
      ...ring,
      read(age) { counts.reads++; return ring.read(age) },
      push(x) { counts.writes++; ring.push(x) },
    }
  }
  const room = m.mistbankRoom(rate, 1.75, line, true)
  for (const size of [1, 1.5]) {
    room.tuneEarly(size, 12, .7, .4, .2, .75)
    room.tuneLate(size, 25, .6, .7, .2, 3)
    room.early(.5, -.1)
    room.late(.2, .1)
  }
  // The second frame reads both sets of taps as the size change begins.
  assert.deepEqual(lines.slice(8), [
    ...Array.from({ length: 2 }, () => ({ frames: .086 * rate, reads: 24, writes: 2 })),
    ...Array.from({ length: 8 }, () => ({ frames: .112 * rate, reads: 3, writes: 2 })),
  ])
})

test('shared wall and feedback heads match independent delays across wraps and overlapping size edits', () => {
  for (const [rate, latency] of [[8000, 1.75], [44100, 64]]) for (const music of [false, true]) {
    const reference = m.mistbankRoom(rate, latency, m.delayLine, music)
    const shared = m.mistbankRoom(rate, latency, m.delayLine, music, true)
    const interval = Math.round(.013 * rate)
    for (let i = 0; i < .27 * rate; i++) {
      if (!(i % interval)) {
        const large = (i / interval) % 2 === 0
        for (const room of [reference, shared]) {
          room.tuneEarly(large ? 1.94 : .34, 74, .78, .64, .22, .44)
          room.tuneLate(large ? .26 : 2.06, 42, .68, .83, .38, 5)
        }
      }
      const left = .25 * Math.cos(i * .17), right = .4 * Math.sin(i * .13)
      const a = reference.early(left, right), b = shared.early(left, right)
      assert.equal(a.l, b.l)
      assert.equal(a.r, b.r)
      const c = reference.late(a.l, a.r), d = shared.late(b.l, b.r)
      assert.equal(c.l, d.l)
      assert.equal(c.r, d.r)
    }
  }
})

test('early and late diffusion increase echo density without a corresponding jump in energy', () => {
  for (const [patch, field] of [[{ ...clear, audioMistLateLevel: -60 }, 'audioMistEarlyDiffusion'],
    [late, 'audioMistLateDiffusion']]) {
    const dry = impulse({ ...patch, [field]: 0 }).l
    const diffuse = impulse({ ...patch, [field]: 100 }).l
    assert.ok(density(diffuse) > 2 * density(dry), field)
    assert.ok(Math.abs(energy(diffuse) / energy(dry) - 1) < .1)
  }
  const a = impulse({ audioMistLateLevel: -60 }).l
  const b = impulse({ audioMistLateLevel: -60, audioMistEarlyMotion: 0 }).l
  assert.notDeepEqual(a, b)
  assert.notDeepEqual(impulse(late).l, impulse({ ...late, audioMistLateMotion: 70 }).l)
})

test('reverse-integrated stereo decay follows the nominal decay with tone losses open', () => {
  function decayAt(rate, feedback) {
    const s = { ...wet, ...late, audioMistFeedback: feedback }
    const { l, r } = impulse(s, 4 * rate, rate)
    const remaining = new Float64Array(l.length)
    let sum = 0
    for (let i = remaining.length - 1; i >= 0; i--) remaining[i] = sum += l[i] ** 2 + r[i] ** 2
    const time = db => remaining.findIndex(v => v < sum * 10 ** (-db / 10)) / rate
    const decay = 2 * (time(35) - time(5))
    assert.ok(Math.abs(decay / m.mistbankTimes(s).late - 1) < .05, rate + ' Hz decay ' + decay)
    return decay
  }
  const short = decayAt(48000, 30)
  for (const rate of [44100, 48000, 96000]) assert.ok(decayAt(rate, 60) > short * 3)
  const bright = impulse(late).l
  assert.ok(brightness(impulse({ ...late, audioMistLateLight: 0 }).l) < .3 * brightness(bright))
  assert.ok(energy(impulse({ ...late, audioMistLateCut: 18000 }).l) < .3 * energy(bright))
})

test('Music preserves treble in moving tails and leaves fixed reflections unchanged', () => {
  const rate = 48000
  const room = { ...late, audioMistEarlyDiffusion: 64, audioMistCross: 0 }
  assert.deepEqual(impulse({ ...room, cubicRoomModulation: true }), impulse(room))
  const moving = { ...room, audioMistLateMotion: 38 }
  const baseline = impulse(moving, .8 * rate, rate, false)
  const music = impulse({ ...moving, cubicRoomModulation: true }, .8 * rate, rate, false)
  for (const ear of ['l', 'r']) {
    const a = baseline[ear], b = music[ear]
    assert.equal(a.findIndex(Boolean), b.findIndex(Boolean))
    // First-difference power relative to total power isolates the change in
    // spectral balance from the extra level of a less lossy feedback loop.
    assert.ok(brightness(b.subarray(.4 * rate)) > 1.5 * brightness(a.subarray(.4 * rate)))
    assert.ok(energy(b) < 1.7 * energy(a))
  }
})

test('the early low cut is down 3 dB at its displayed corner and zero is a genuine bypass', () => {
  const rate = 48000, omega = 2 * Math.PI * 500 / rate
  function amplitude(cut) {
    const { l } = impulse({ ...clear, audioMistEarlyCut: cut, audioMistLateLevel: -60 })
    let x = 0, y = 0
    for (let i = 0; i < l.length; i++) {
      x += l[i] * Math.cos(i * omega)
      y += l[i] * Math.sin(i * omega)
    }
    return Math.hypot(x, y)
  }
  assert.ok(Math.abs(amplitude(500) / amplitude(0) - Math.SQRT1_2) < .001)
})

test('MISTBANK bell bandwidth spans the displayed octaves at half the boost or cut in dB', () => {
  for (const [rate, hz, octaves] of [
    [32000, 8000, 2], [44100, 8000, 2], [48000, 8000, 2], [96000, 8000, 2],
    [48000, 1000, .5], [48000, 12000, 2], [48000, 16000, 2], [44100, 22000, 4],
  ]) for (const gain of [-12, 12]) {
    const eq = m.mistbankEQ(rate)
    eq.tune(1, gain, hz, octaves)
    // Allow longer for the pole nearest Nyquist on a wide, deep cut.
    const center = Math.min(hz, .47 * rate)
    const samples = Float64Array.from({ length: hz > center ? 32768 : 4096 }, (_, i) => eq.tick(i ? 0 : 1, 0).l)
    function db(f) {
      const omega = 2 * Math.PI * f / rate
      let x = 0, y = 0
      for (let i = 0; i < samples.length; i++) {
        x += samples[i] * Math.cos(i * omega)
        y += samples[i] * Math.sin(i * omega)
      }
      return 20 * Math.log10(Math.hypot(x, y))
    }
    function edge(upper) {
      let lo = upper ? center : 0, hi = upper ? rate / 2 : center
      for (let i = 0; i < 25; i++) {
        const mid = (lo + hi) * .5
        if ((db(mid) / gain > .5) === upper) lo = mid
        else hi = mid
      }
      return (lo + hi) * .5
    }
    assert.ok(Math.abs(db(center) - gain) < .001)
    const low = edge(false), high = edge(true)
    assert.ok(Math.abs(Math.log2(high / low) - octaves) < .001, `${rate} Hz, ${gain} dB at ${center} Hz, edges ${low}–${high}`)
  }
})

test('tempo changes in Free mode leave every sample of the early and late EQ glides unchanged', () => {
  const Processor = workletAt(48000)
  const frame = { ...wet, audioMistClock: 0, cubicRoomModulation: true }
  // Loop whole cycles near the early bell and late shelf.
  const x = Float32Array.from({ length: 128 }, (_, i) => .06 * Math.cos(2 * Math.PI * 5 * i / 128))
  const y = Float32Array.from(x, (_, i) => .07 * Math.sin(2 * Math.PI * 12 * i / 128))
  function listen(edit, automate) {
    const unit = new Processor({ processorOptions: { ...frame, fourierModule } })
    const input = [[x, y]], warmup = [[x.slice(), y.slice()]]
    for (let i = 0; i < 32; i++) unit.process(input, warmup)
    const l = new Float32Array(2048), r = l.slice()
    for (let i = 0; i < l.length; i += 128) {
      if (!i || automate) unit.port.onmessage({ data: { ...frame, ...edit, audioTempo: 120 + i / 128 } })
      unit.process(input, [[l.subarray(i, i + 128), r.subarray(i, i + 128)]])
    }
    return { l, r }
  }
  const flat = listen({}, false)
  for (const edit of [{ audioMistEarlyGain: 12 }, { audioMistLateGain: -12 }]) {
    const reference = listen(edit, false)
    assert.notDeepEqual(reference, flat)
    assert.deepEqual(listen(edit, true), reference)
  }
})

test('early EQ feeds the tank upstream of balance and fader, late EQ cannot alter stored feedback', () => {
  const s = { ...wet, ...late }
  const flat = impulse(s).l
  assert.ok(energy(flat) > .01)
  assert.deepEqual(impulse({ ...s, audioMistEarlyBalance: 100, audioMistEarlyLevel: 12 }).l, flat)
  assert.notDeepEqual(impulse({ ...s, audioMistEarlyGain: 6 }).l, flat)
  for (const shape of [0, 1, 2]) {
    const patch = { ...s, audioMistLateGain: 10, audioMistLateShape: shape }
    assert.notDeepEqual(impulse({ ...patch, audioMistLateWidth: .5 }).l, impulse({ ...patch, audioMistLateWidth: 4 }).l)
    const a = m.makeMistbank(48000, s), b = m.makeMistbank(48000, patch)
    const x = new Float32Array(9600)
    x[0] = .4
    assert.notDeepEqual(render(a, x.length, x).l, render(b, x.length, x).l)
    b.update(s)
    // Allow the coefficient glide to finish, then compare the continuing tail.
    render(a, 1024)
    render(b, 1024)
    const next = render(a, 2048)
    assert.ok(energy(next.l) > 1e-5)
    assert.deepEqual(render(b, 2048), next)
  }
})

test('crosstalk crosses the room, stereo tails decorrelate and M/S balance isolates each component', () => {
  const early = { audioMistCross: 0, audioMistLateLevel: -60 }
  assert.equal(energy(impulse(early, 5200, 48000, false).r), 0)
  const hit = impulse({ ...early, audioMistCross: 100 }, 5200, 48000, false)
  assert.ok(energy(hit.r) > .001 && hit.r.findIndex(Boolean) > hit.l.findIndex(Boolean))
  const { l, r } = impulse({ audioMistEarlyLevel: -60 })
  const correlation = l.reduce((sum, x, i) => sum + x * r[i], 0) / Math.sqrt(energy(l) * energy(r))
  assert.ok(Math.abs(correlation) < .4)
  for (const sign of [-1, 1]) {
    const side = impulse({ audioMistMode: 1, audioMistEarlyBalance: sign * 100, audioMistLateBalance: sign * 100 })
    assert.ok(energy(side.l) > .001)
    assert.ok(side.l.every((v, i) => v + sign * side.r[i] === 0))
  }
})

test('ducking follows anti-phase input, recovers in silence and leaves the dry wire alone', () => {
  const x = Float32Array.from({ length: 9600 }, (_, i) => .42 * Math.cos(.058 * i)), y = x.map(v => -v)
  for (const patch of [{ audioMistBypass: 1 }, { audioMistMix: 0 }]) {
    const dsp = m.makeMistbank(48000, { ...wet, audioMistOutput: 12, ...patch })
    assert.deepEqual(render(dsp, x.length, x, y), { l: x, r: y })
  }
  const dsp = m.makeMistbank(48000, { ...wet, audioMistDuck: 100, audioMistSpeed: 0 })
  const loud = render(m.makeMistbank(48000, wet), x.length, x, y)
  const soft = render(dsp, x.length, x, y)
  assert.ok(energy(soft.l) < .15 * energy(loud.l))
  assert.ok(dsp.meter[4] > .7)
  assert.ok(energy(render(dsp, 18000).l) > .001)
  assert.ok(dsp.meter[4] < .01)
})

test('output trim follows the mix law and peak meters hold brief reflections between polls', () => {
  function first(curve, output) {
    return impulse({ audioMistMix: 50, audioMistCurve: curve, audioMistOutput: output }, 1).l[0]
  }
  assert.ok(Math.abs(first(0, 0) - .3) < 1e-6)
  assert.ok(Math.abs(first(100, 0) - .6 * Math.SQRT1_2) < 1e-6)
  assert.equal(first(100, -60), 0)
  const dsp = m.makeMistbank(48000, { ...wet, ...clear, audioMistLateLevel: -60 })
  const x = new Float32Array(4800)
  x[0] = .5
  render(dsp, x.length, x)
  const held = dsp.meter.slice()
  render(dsp, 6720)
  for (const i of [0, 1, 2]) {
    assert.ok(held[i] > .01)
    assert.ok(Math.abs(dsp.meter[i] / held[i] - Math.exp(-1)) < 1e-6)
  }
})

test('hot edits across extreme room, filter and valve settings remain finite and bounded', () => {
  const x = Float32Array.from({ length: 128 }, (_, i) => 2.5 * Math.sin(.14 * i))
  for (const rate of [8000, 48000, 96000]) for (const music of [false, true]) {
    const unit = m.makeMistbank(rate, { ...wet, audioMistValve: 1, audioMistGrid: 28 }, music)
    let max = 0
    for (let i = 0; i < 85; i++) {
      const high = i % 7 < 3
      unit.update({ ...wet, audioMistGrid: 28, audioMistValve: 1, audioMistSag: high ? 100 : 0,
        audioMistFocus: high ? 100 : 0, audioMistMatch: high ? 100 : 0,
        audioMistBuildup: high ? 700 : i % 5, audioMistEarlySize: high ? 100 : 0, audioMistLateSize: high ? 0 : 100,
        audioMistEarlyMotion: 100, audioMistLateMotion: 100, audioMistFeedback: 100,
        audioMistEarlyGain: high ? 24 : -24, audioMistLateGain: 24, audioMistEarlyShape: i % 3,
        audioMistEarlyHz: high ? 22000 : 20, audioMistLateHz: high ? 20 : 22000,
        audioMistLateShape: i % 3, audioMistLateCut: high ? 0 : 22000, audioMistOutput: 12 })
      const { l, r } = render(unit, x.length, x)
      assert.ok(unit.meter.every(Number.isFinite))
      max = Math.max(max, peak(l), peak(r))
    }
    assert.ok(max > .01 && max <= 1.25)
    assert.ok(unit.valves[1] > 0 && unit.valves[2] > 0)
  }
})

test('minified worklet matches both oversampled triodes at irregular block sizes and isolates instances', () => {
  const rate = 44100
  const Processor = workletAt(rate)
  const x = Float32Array.from({ length: 4096 }, (_, i) => .42 * Math.cos(i * .076))
  const seen = []
  for (const [model, music] of [[0, false], [1, false], [2, false], [0, true]]) {
    const frame = { ...wet, audioMistValve: model, audioMistGrid: 21, cubicRoomModulation: music,
      audioMistBuildup: music ? 52 : 0, audioMistFocus: 100, audioMistMatch: 100 }
    const kernel = m.makeMistbank(rate, frame, music)
    const target = render(kernel, x.length, x)
    const worklet = new Processor({ processorOptions: { ...frame, fourierModule } })
    const idle = new Processor({ processorOptions: { ...frame, fourierModule } })
    const l = new Float32Array(x.length), r = l.slice()
    for (let i = 0; i < x.length; i += 113) {
      worklet.process([[x.subarray(i, i + 113)]], [[l.subarray(i, i + 113), r.subarray(i, i + 113)]])
    }
    assert.deepEqual({ l, r }, target)
    worklet.port.onmessage({ data: 'read' })
    const row = worklet.port.reading
    assert.equal((row.values instanceof Float32Array ? row.values : row).length, m.mistbankReadings)
    if (model) assert.equal(row.valves[0], model)
    for (const old of seen) assert.notDeepEqual(l, old)
    seen.push(l)
    // Resize both banks while the stored tail plays past both ring wraps.
    const edit = { ...frame, audioMistEarlySize: 100, audioMistLateSize: 0, audioMistBuildup: 29, audioMistFocus: 0 }
    kernel.update(edit)
    worklet.port.onmessage({ data: edit })
    const tail = { l: new Float32Array(x.length), r: new Float32Array(x.length) }
    worklet.process([[]], [[tail.l, tail.r]])
    assert.deepEqual(tail, render(kernel, x.length))
    const quiet = new Float32Array(2048)
    idle.process([[]], [[quiet, quiet.slice()]])
    assert.equal(energy(quiet), 0)
  }
})

test('Music pre-delay follows the transport down to 30 BPM', () => {
  for (let audioTempo = 30; audioTempo <= 300; audioTempo++) {
    const pre = (audioMistClock, audioMistFeel) => m.mistbankTimes({
      ...wet, audioTempo, audioMistClock, audioMistFeel, audioMistPre: 137,
    }).pre
    assert.equal(pre(0, 2), .137)
    assert.equal(pre(3, 0), 60 / audioTempo)
    assert.ok(Math.abs(pre(2, 1) - 80 / audioTempo) < 1e-12)
    assert.ok(Math.abs(pre(1, 2) - 360 / audioTempo) < 1e-12)
  }
})

test('a tempo drop keeps a hit in flight for a full dotted bar at 30 BPM', () => {
  for (const rate of [8000, 44100]) {
    const Processor = workletAt(rate)
    const frame = { ...wet, cubicRoomModulation: true, audioMistClock: 1, audioMistFeel: 2, audioTempo: 40 }
    const unit = new Processor({ processorOptions: { ...frame, fourierModule } })
    const x = new Float32Array(128)
    const input = [[x]], output = [[x.slice(), x.slice()]]
    const expected = 12 * rate + Math.round(.0087 * rate * m.mistbankTimes(frame).earlyScale)
    const audible = v => Math.abs(v) > 1e-7
    x[0] = .6
    for (let i = 0; i <= expected; i += x.length) {
      if (i === x.length) unit.port.onmessage({ data: { ...frame, audioTempo: 30 } })
      unit.process(input, output)
      x[0] = 0
      const first = expected - i < x.length ? expected - i : -1
      for (const ear of output[0]) assert.equal(ear.findIndex(audible), first)
    }
  }
})

test('buildup circulates only the wet stereo pair with the same energy and later half-energy time', () => {
  function half({ l, r }) {
    let remaining = .5 * (energy(l) + energy(r))
    return l.findIndex((v, i) => {
      remaining -= v * v + r[i] * r[i]
      return remaining <= 0
    })
  }
  for (const [name, ms] of [['Piano alcove', 110], ['Snare gallery', 260]]) {
    const patch = m.mistbankPresets[name]
    assert.equal(patch.audioMistBuildup, ms)
    for (const rate of [44100, 48000, 96000]) {
      // Ducking follows the input and would turn down a part of the spread sound.
      const state = { ...patch, audioMistMix: 100, audioMistDuck: 0, cubicRoomModulation: true }
      const base = impulse({ ...state, audioMistBuildup: 0 }, rate * 2, rate, false)
      const actual = impulse(state, rate * 2, rate, false)
      for (const ear of ['l', 'r']) {
        const a = base[ear], b = actual[ear]
        assert.ok(energy(a) > 0)
        assert.equal(a.findIndex(Boolean), b.findIndex(Boolean))
        assert.ok(Math.abs(energy(b) / energy(a) - 1) < .001)
        // Independent offline recurrence for each of the four all-pass stages.
        let ref = Float64Array.from(a)
        for (const [fraction, gain] of [[.169, .54], [.213, -.61], [.291, .57], [.327, -.64]]) {
          const lag = Math.round(ms * fraction * rate / 1000) | 1
          const y = new Float64Array(ref.length)
          for (let i = 0; i < ref.length; i++)
            y[i] = -gain * ref[i] + (i >= lag ? ref[i - lag] + gain * y[i - lag] : 0)
          ref = y
        }
        assert.ok(b.every((v, i) => Math.abs(v - ref[i]) < 1e-6))
      }
      const shift = (half(actual) - half(base)) * 1000 / rate
      assert.ok(Math.abs(shift - ms) < ms * .25, name + ' shift ' + shift)
    }
  }
})

test('buildup fades out to exact bypass and never revives stale reflections', () => {
  const rate = 48000, zero = { ...wet, ...clear, audioMistCross: 0, audioMistLateLevel: -60 }
  const unit = m.makeMistbank(rate, { ...zero, audioMistBuildup: 700 })
  const x = new Float32Array(4096)
  x[0] = .5
  const hit = render(unit, x.length, x, new Float32Array(x.length))
  assert.ok(energy(hit.l) > 0 && energy(hit.r) === 0)
  unit.update(zero)
  render(unit, 4096)
  assert.deepEqual(render(unit, x.length, x), render(m.makeMistbank(rate, zero), x.length, x))
  unit.update({ ...zero, audioMistBuildup: 700 })
  const quiet = render(unit, rate)
  assert.equal(energy(quiet.l) + energy(quiet.r), 0)
  const { audioMistBuildup: absent, ...legacy } = zero
  assert.equal(absent, 0)
  assert.deepEqual(render(m.makeMistbank(rate, legacy), x.length, x), render(m.makeMistbank(rate, zero), x.length, x))
  assert.deepEqual(impulse({ ...zero, audioMistMix: 30 }, 128),
    impulse({ ...zero, audioMistMix: 30, audioMistBuildup: 700 }, 128))
})

test('Early focus preserves the wall strike independently of the late swell', () => {
  for (const name of ['Copper staircase', 'Floodlit nave']) {
    const s = { ...m.mistbankPresets[name], audioMistMix: 100, audioMistDuck: 0, cubicRoomModulation: true }
    assert.equal(m.mistbankTimes(s).earlyBuildup, 0)
    assert.ok(s.audioMistBuildup > 0)
    const listen = patch => impulse({ ...s, ...patch }, 48000, 48000, false)
    const walls = listen({ audioMistLateLevel: -60 })
    assert.deepEqual(walls, listen({ audioMistLateLevel: -60, audioMistBuildup: 0 }))
    const tail = listen({ audioMistEarlyLevel: -60 })
    assert.deepEqual(tail, listen({ audioMistEarlyLevel: -60, audioMistFocus: 0 }))
    const clear = listen({}), blurred = listen({ audioMistFocus: 0 }), middle = listen({ audioMistFocus: 50 })
    for (const side of ['l', 'r']) {
      const a = clear[side], b = blurred[side]
      assert.ok(energy(a) > 0 && energy(tail[side]) > 0)
      assert.equal(a.findIndex(Boolean), b.findIndex(Boolean))
      assert.ok(energy(a.slice(0, 3840)) > 2 * energy(b.slice(0, 3840)))
      assert.ok(a.every((v, i) => Math.abs(v - walls[side][i] - tail[side][i]) < 1e-6))
      assert.ok(a.every((v, i) => Math.abs((v + b[i]) * .5 - middle[side][i]) < 1e-6))
    }
  }
})

test('48 kHz match reduces high-rate wet level drift for the same band-limited click', () => {
  const { audioMistFocus, audioMistMatch, ...legacy } = wet
  assert.equal(audioMistFocus, 0)
  assert.equal(audioMistMatch, 0)
  for (const rate of [44100, 48000, 96000]) {
    const state = { ...legacy, audioMistBuildup: 39 }
    assert.deepEqual(impulse(state, rate / 4, rate), impulse({ ...state, audioMistFocus, audioMistMatch }, rate / 4, rate))
    if (rate <= 48000) assert.deepEqual(impulse(state, rate / 4, rate), impulse({ ...state, audioMistMatch: 100 }, rate / 4, rate))
  }

  // Keep the passband fixed. A single full-band sample feeds an extra
  // octave of noise to the tank each time the clock doubles.
  function gain(rate, match) {
    const unit = m.makeMistbank(rate, { ...wet, cubicRoomModulation: true, audioMistMatch: match })
    const input = new Float32Array(rate * 2)
    for (let i = 0; i < .02 * rate; i++) {
      const t = (i - .01 * rate) / rate, x = 2 * Math.PI * 16000 * t
      const window = .42 + .5 * Math.cos(100 * Math.PI * t) + .08 * Math.cos(200 * Math.PI * t)
      input[i] = .25 * window * (x ? Math.sin(x) / x : 1)
    }
    const { l, r } = render(unit, input.length, input, new Float32Array(input.length))
    return 10 * Math.log10((energy(l) + energy(r)) / energy(input))
  }
  const reference = gain(48000, 0)
  for (const rate of [96000, 192000]) {
    const error = percentage => Math.abs(gain(rate, percentage) - reference)
    const off = error(0), halfway = error(50), full = error(100)
    assert.ok(full < .85 && full < halfway && halfway < off, [rate, off, halfway, full].join(' / '))
  }
})

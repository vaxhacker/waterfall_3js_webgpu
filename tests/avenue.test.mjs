/** The Avenue controls, state and measured audio response. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { source } from './the-squirts/probes.mjs'
import { measure, validate } from './the-squirts/response.mjs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      ['avenue', 'avenue-insert', 'avenue-tuning', 'dsp-tuning', 'settings', 'config', 'modulation', 'camera', 'dynamics', 'share', 'strip-reset']
        .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`)
        .join('\n') + "\nexport { avenueKernel } from './packages/waterfall-core/src/sim/avenue-kernel'\nexport { mixTiming } from './packages/waterfall-core/src/sim/audio-timing'\nexport { createInsert } from './packages/waterfall-core/src/sim/insert'",
  },
  bundle: true,
  minify: true,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  write: false,
})
const m = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const patch = (overrides = {}) => ({ ...m.avenueDefaults(), power: 1, ...overrides })
const frame = (rate = 48000, probe = 'blips', field = 'stereo') =>
  source({ rate, probe, field, seed: 1973, seconds: 0.16, active: 0.1 })
function render(p, input = frame(), rate = 48000, audition) {
  const unit = m.avenueKernel(rate, patch(p), audition)
  const { l, r, stop } = input
  const left = new Float32Array(l.length),
    right = new Float32Array(l.length)
  for (let a = 0; a < l.length; a += 128) {
    const part = x => x.subarray(a, a + 128)
    unit.process(a / rate, part(l), part(r), part(left), part(right))
  }
  return { l: left, r: right, stop, meter: unit.meter }
}
test('Avenue keeps the unprocessed stereo channels and input trim independent', () => {
  const input = frame()
  const stereo = render({}, input)
  assert.deepEqual(stereo.l, input.l)
  assert.deepEqual(stereo.r, input.r)
  const inverted = render({ InputOn: 1, Lpole: 1, swap: 1 }, input)
  assert.deepEqual(inverted.l, input.r)
  for (let i = 0; i < input.l.length; i++) assert.ok(inverted.r[i] + input.l[i] === 0)
  const hot = render({ InputOn: 1, Ltrim: 6 }, input)
  assert.ok(hot.meter[0] > stereo.meter[0] * 1.9)
  assert.deepEqual(hot.r, input.r)
})
test('Avenue relative gain links, absolute switch links, clamping and invalid frames', () => {
  let p = m.avenueEdit(patch({ Rtrim: -4 }), 'Ltrim', 3.72, true)
  assert.equal(p.Ltrim, 3.7)
  assert.equal(p.Rtrim, -0.3)
  p = m.avenueEdit(p, 'Ltrim', 55)
  assert.equal(p.Ltrim, 24)
  assert.equal(p.Rtrim, -0.3)
  assert.equal(m.avenueEdit(p, 'Rtape', 4, true).Ltape, 4)
  for (const bad of [NaN, -25, 0.06, Infinity])
    assert.throws(() => m.readAvenue({ Master: { name: 'Wrong', patch: patch({ Ltrim: bad }) } }))
  assert.throws(() => m.readAvenue({ Ghost: { name: 'Wrong', patch: p } }))
  assert.throws(() => m.avenueEdit(p, 'constructor', 1))
})
test('Reset strip removes its Avenue alone', () => {
  const unit = name => ({ name, patch: patch({ Ltrim: 6 }) })
  const avenue = { Falls: unit('Falls'), TapeA: unit('Echo'), Master: unit('Master') }
  const before = { ...m.defaults, avenue }
  const reset = m.resetChannels(before, 'Falls')
  const after = { ...before, ...reset }
  assert.deepEqual(Object.keys(after.avenue), ['TapeA', 'Master'])
  assert.deepEqual(m.resetChannels(before).avenue, { Master: avenue.Master })
  assert.equal(m.resetChannels({ ...before, avenue: { Falls: avenue.Falls } }, 'Falls').avenue, null)
})
test('Avenue scene and share round trip, no changes to unassigned strips', async () => {
  const cam = new m.CameraRig(),
    sim = new m.Simulation(),
    s = m.preset(0)
  assert.ok(!m.sceneJSON(s, cam, sim, 0).includes('"avenue"'))
  const avenue = {
    Master: { name: 'Print', patch: { ...m.avenueProgram('Cobalt lacquer'), rounded: 1 } },
    Bells: { name: 'Dry', patch: patch() },
  }
  const saved = m.sceneJSON({ ...s, avenue }, cam, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const text of [saved, await m.readShare(new URL(url).hash)])
    assert.deepEqual(m.restoreScene(text, cam, sim).settings.avenue, avenue)
})
test('Avenue six orders, three stereo modes, both engines and all factory settings stay finite on TheSquirts', () => {
  const variants = new Set()
  for (const name of m.avenuePrograms)
    for (const quality of [0, 1]) {
      for (const [order] of m.orders.entries())
        for (let mode = 0; mode < 3; mode++) {
          const p = {
            ...m.avenueProgram(name),
            quality,
            order,
            InputMode: mode,
            ToneMode: mode,
            LimiterMode: mode,
            FilterMode: mode,
          }
          const input = frame(),
            output = render(p, input),
            row = measure(input, output, 48000)
          validate(row, 'blips')
          assert.ok(row[0] > 0)
          if (name === 'Cobalt lacquer' && mode === 0 && !quality) variants.add(row[1])
        }
    }
  assert.ok(variants.size >= 3)
})
test('TheSquirts checks silence, side, sweep, impulse and transient headroom at three rates', () => {
  for (const rate of [44100, 48000, 96000])
    for (const quality of [0, 1])
      for (const probe of ['impulse', 'sweep', 'silence', 'zipper']) {
        const input = frame(rate, probe, 'side')
        const out = render({ ...m.avenueProgram('Night pressing'), quality }, input, rate)
        validate(measure(input, out, rate), probe)
        const mono = render({ quality, mono: 1 }, input, rate)
        assert.equal(measure(input, mono, rate)[0], 0)
      }
})
test('Aligned wet/dry detector, measured impulse latency, solo, detector listen and gain reduction', () => {
  const input = frame(48000, 'impulse', 'mono')
  const dry = render({ LimiterOn: 1, Lmix: 0, Rmix: 0, Lmake: 12 }, input)
  assert.deepEqual(dry.l, input.l)
  assert.ok(dry.meter[5] > 0)
  const full = render({ quality: 1, LimiterOn: 1, Lmix: 0 }, input)
  assert.equal(
    full.l.findIndex(v => v !== 0),
    0,
  )
  const key = render({ LimiterOn: 1, Lsc: 1, LhpOn: 1, Lhp: 700, Llisten: 1 }, input)
  assert.notDeepEqual(key.l, input.l)
  const solo = render({ ToneOn: 1, Lsolo1: 1 }, input)
  assert.notDeepEqual(solo.l, input.l)
  assert.deepEqual(solo.r, input.r)
})
test('Tone shelves boost the intended end and each bell gain acts independently', () => {
  const gain = (band, shape, hz) => {
    const i = frame()
    i.l.forEach((_, k) => {
      i.l[k] = 0.12 * Math.sin((k * hz * 2 * Math.PI) / 48000)
    })
    const o = render({ ToneOn: 1, ['Lgain' + band]: 6, ['Lshape' + band]: shape }, i)
    assert.deepEqual(o.r, i.r)
    const rms = x => Math.sqrt(x.subarray(4000).reduce((a, v) => a + v * v, 0))
    return rms(o.l) / rms(i.l)
  }
  assert.ok(gain(3, 4, 18000) > 1.8)
  assert.ok(gain(3, 4, 100) < 1.01)
  assert.ok(gain(0, 0, 20) > 1.8)
  assert.ok(gain(0, 0, 10000) < 1.01)
  for (const [index, hz] of m.centers.entries()) assert.ok(gain(index, 2, hz[2]) > 1.85)
})

/** A steady tone on both sides, with edits on the way. */
function play(p, { hz = 200, rate = 48000, count = 16384, level = 0.5, right = 1, edit, at = 8192 } = {}) {
  const l = Float32Array.from({ length: count }, (_, i) => level * Math.sin((2 * Math.PI * hz * i) / rate)),
    r = l.map(v => v * right),
    out = { l: new Float32Array(count), r: new Float32Array(count) },
    unit = m.avenueKernel(rate, patch(p))
  for (let a = 0; a < count; a += 128) {
    if (edit && a === at) unit.update(patch({ ...p, ...edit }))
    const part = x => x.subarray(a, a + 128)
    unit.process(a / rate, part(l), part(r), part(out.l), part(out.r))
  }
  return { ...out, input: l, meter: unit.meter }
}
/** Level and phase of one tone in the settled second half. */
function tone(x, hz, rate = 48000) {
  let re = 0,
    im = 0,
    sum = 0
  const from = x.length / 2
  for (let i = from; i < x.length; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i - from)) / from),
      t = (2 * Math.PI * hz * i) / rate
    re += w * x[i] * Math.cos(t)
    im -= w * x[i] * Math.sin(t)
    sum += w
  }
  return { db: 20 * Math.log10((2 * Math.hypot(re, im)) / sum), angle: (Math.atan2(im, re) * 180) / Math.PI }
}
const near = (a, b, limit, name) => assert.ok(Math.abs(a - b) < limit, `${name}: ${a} and ${b}`)

// Measure the gain of a quiet impulse without rounding the frequency to an FFT bin.
const db = level => 20 * Math.log10(level)
function response(p, count = 512) {
  const click = new Float32Array(count)
  click[0] = 0.01
  const { l } = render(p, { l: click, r: click })
  return hz => {
    let re = 0, im = 0
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * hz * i) / 48000
      re += l[i] * Math.cos(angle)
      im -= l[i] * Math.sin(angle)
    }
    return db(Math.hypot(re, im) / click[0])
  }
}
test('Tape EQ follows the NAB and IEC time constants in both directions', () => {
  for (const [Ltape, bass, treble] of [
    [0, -3, -2.7], [1, -3, 2.7], [2, 0, 0], [3, 2.9, -2.7], [4, 2.9, 2.7],
  ]) {
    const gain = response({ InputOn: 1, Ltape }, 16384)
    near(gain(10000), treble, 0.1, m.tapes[Ltape] + ' 10 kHz')
    near(gain(50), bass, 0.1, m.tapes[Ltape] + ' 50 Hz')
  }
})

test('Live treble filters follow their analog prototypes up to 20 kHz', () => {
  // Analog peaking EQ and high shelf from the Audio EQ Cookbook, r = f / f0.
  const bell = (r, gain) => {
    const a = 10 ** (gain / 40)
    return db(Math.hypot(1 - r * r, r * a / 0.95) / Math.hypot(1 - r * r, r / (a * 0.95)))
  }
  const shelf = r => {
    const a = 10 ** (-10 / 40), k = Math.sqrt(a) * r / 0.71
    return db(a * Math.hypot(1 - a * r * r, k) / Math.hypot(a - r * r, k))
  }
  const band = (Lhz3, Lgain3, Lshape3 = 2) => ({ ToneOn: 1, Lhz3, Lgain3, Lshape3 })
  for (const [p, target, limit] of [
    [band(4, 10), f => bell(f / 16000, 10), 0.6],
    [band(4, -10), f => bell(f / 16000, -10), 0.6],
    [band(3, 10), f => bell(f / 11000, 10), 0.6],
    [{ FilterOn: 1, Lpresence: 7, Llift: 10 }, f => bell(f / 10000, 10), 0.6],
    [band(4, -10, 4), f => shelf(f / 16000), 1.5],
    [{ FilterOn: 1, LlowPass: 3 }, f => -10 * Math.log10(1 + (f / 12000) ** 4), 1],
  ]) {
    const gain = response(p)
    let worst = 0
    for (let i = 0; i < 60; i++) {
      const hz = 1000 * 20 ** (i / 59)
      worst = Math.max(worst, Math.abs(gain(hz) - target(hz)))
    }
    assert.ok(worst < limit, `${JSON.stringify(p)} missed by ${worst} dB`)
  }
})
test('Full keeps the treble of Live with every module off', () => {
  for (const rate of [44100, 48000])
    for (const hz of [100, 8000, 15000, 20000]) {
      const full = play({ quality: 1 }, { hz, rate })
      near(tone(full.l, hz, rate).db, tone(full.input, hz, rate).db, 0.02, `${hz} Hz at ${rate}`)
    }
})
test('A stereo limiter catches sound on one side and out of phase as well as in the centre', () => {
  for (const quality of [0, 1])
    for (const style of [0, 1, 2]) {
      const gain = right => play({ quality, LimiterOn: 1, style }, { hz: 400, level: 0.9, right }).meter[5]
      assert.ok(gain(1) > 2.5)
      for (const right of [0, -1]) near(gain(right), gain(1), 0.01, `style ${style}, right side ${right}`)
    }
})
const limiting = { LimiterOn: 1, Lratio: 100, Rratio: 100, Lmix: 100, Rmix: 100 }
const third = (x, hz) => tone(x, 3 * hz).db - tone(x, hz).db
test('Modern holds the key across the troughs of a 40 Hz note', () => {
  const { l } = play({ ...limiting, style: 1, Lrecovery: 3 }, { hz: 40, level: 1, count: 96000 })
  const h3 = third(l, 40)
  assert.ok(h3 < -120, `40 Hz third harmonic ${h3} dB`)
})
test('Settled 1 kHz gain reduction follows each limiter law at full scale', () => {
  for (const [style, reduction] of [7.5, 9.5, 6.86].entries()) {
    const { meter } = play({ ...limiting, style }, { hz: 1000, level: 1, count: 48000 })
    near(meter[5], reduction, 0.01, 'style ' + style)
  }
})
test('One ST ratio sets both lifts even with the link off and unequal patch values', () => {
  const p = { ...limiting, LimiterLink: 0, Lratio: 50, Rratio: 100 }
  const { l, r } = play(p, { hz: 1000, level: 10 ** (-30 / 20) })
  near(tone(r, 1000).db - tone(l, 1000).db, 0, 0.001, 'right minus left')
  assert.deepEqual(l, r)
})
test('Either ST knob edits both ratios and recoveries, leaving other links independent', () => {
  const duo = patch({ LimiterMode: 1, LimiterLink: 0, Rratio: 100, Rrecovery: 6 })
  let stereo = m.avenueEdit(duo, 'LimiterMode', 0)
  assert.equal(stereo.Rratio, stereo.Lratio)
  assert.equal(stereo.Rrecovery, stereo.Lrecovery)
  for (const side of ['L', 'R']) {
    for (const [dial, value] of [['ratio', side === 'L' ? 76 : 45], ['recovery', side === 'L' ? 2 : 5]]) {
      assert.equal(m.avenueControl(stereo, side + dial), 'L' + dial)
      assert.equal(m.avenueControl(duo, side + dial), side + dial)
      stereo = m.avenueEdit(stereo, side + dial, value)
      assert.equal(stereo.Lratio, stereo.Rratio)
      assert.equal(stereo.Lrecovery, stereo.Rrecovery)
      assert.equal(stereo['L' + dial], value)
      for (const LimiterMode of [1, 2]) {
        const separate = m.avenueEdit({ ...duo, LimiterMode }, side + dial, value)
        assert.notEqual(separate['L' + dial], separate['R' + dial])
      }
    }
  }
  assert.equal(m.avenueEdit(stereo, 'Rmix', 15).Lmix, 50)
  assert.equal(m.avenueEdit(duo, 'Lratio', 40, true).Rratio, 90)
})
test('Listening option measures the TG1 timing proposal through the existing colour', () => {
  // One cycle per ms. Twelve samples per cycle keep the ten-second release cheap.
  const rate = 12000, cycle = 12, on = 50, off = 650
  const sine = Array.from({ length: cycle }, (_, i) => Math.sin(2 * Math.PI * i / cycle))
  // The fundamental sees both the 12 ms hold and the bend of the transfer curve.
  for (const [style, attack, releases] of [
    [0, 40, [250, 490, 1157, 2396, 4779, 9545]],
    [2, 6, [57, 101, 234, 456, 899, 1785]],
  ]) {
    for (const [index, release] of releases.entries()) {
      const ms = off + Math.ceil(1.05 * release) + 5
      const level = t => t >= on && t < off ? 0.8 : 0.0316
      const x = Float32Array.from({ length: ms * cycle }, (_, i) => sine[i % cycle] * level(i / cycle))
      const p = { ...limiting, style, Lrecovery: index + 1 }
      const { l } = render(p, { l: x, r: x }, rate, { times: true })
      function gain(t) {
        let sum = 0
        for (let i = 0; i < cycle; i++) sum += l[t * cycle + i] * sine[i]
        return db(2 * sum / (cycle * level(t)))
      }
      const quiet = gain(on - 5), held = gain(off - 5)
      let up = on, down = off
      while (up < off && gain(up) > quiet + 0.632 * (held - quiet)) up++
      while (down < ms && gain(down) < held + 0.632 * (quiet - held)) down++
      near(up - on, attack, 2, '63% attack in ms')
      near(down - off, release, Math.max(2, release * 0.005), '63% release in ms')
    }
  }
})
test('The diode listening option sets the third harmonic for Original and Limit only', () => {
  const x = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(2 * Math.PI * i / 48))
  const run = (style, trial) => render({ ...limiting, style }, { l: x, r: x }, 48000, trial).l
  near(third(run(0), 1000), -36.68, 0.1, 'default Original')
  for (const [colour, original, limit] of [[0.92, -51.7, -52.2], [1.8, -40.7, -41.5], [3, -33.7, -34.9]]) {
    near(third(run(0, { colour }), 1000), original, 0.15, 'Original ' + colour)
    near(third(run(2, { colour }), 1000), limit, 0.15, 'Limit ' + colour)
  }
  assert.deepEqual(run(1, { colour: 3, times: true }), run(1))
})
test('The diode cell passes quiet input and stays continuous at very small reduction', () => {
  const x = new Float32Array(4096).fill(0.8)
  x.fill(0.1, 0, 512)
  const p = { ...limiting, style: 0, Lratio: 1 }
  const { l } = render(p, { l: x, r: x }, 48000, { colour: 3 })
  near(l[511], 0.1 * 10 ** (0.03 / 20), 1e-7, 'zero reduction with lift')
  assert.ok(l.subarray(512).every(v => v > 0.75 && v < 0.81))
})
test('Automatic trim trial adds half the theoretical reduction at full scale', () => {
  const x = new Float32Array(128).fill(0.0001)
  for (const [style, expected] of [3.75, 4.75, 3.43].entries()) {
    for (const ratio of [50, 100]) {
      const p = { ...limiting, style, Lratio: ratio }
      const lift = trial => db(render(p, { l: x, r: x }, 48000, trial).l[0] / x[0])
      near(lift(), [3, 3, 1][style] * ratio / 100, 0.001, 'default trim')
      near(lift({ automaticTrim: true }), expected * ratio / 100, 0.005, 'trial trim')
    }
  }
})
test('The side-chain filters cut the same in Live and in Full', () => {
  for (const [filter, hzs] of [
    [{ LhpOn: 1, Lhp: 25 }, [18, 25, 60]],
    [{ LhpOn: 1, Lhp: 145 }, [60, 100, 145, 400]],
    [{ LlpOn: 1, Llp: 3000 }, [1000, 2700, 3000, 3600]],
    [{ LbellOn: 1, Lbell: 100, Lboost: 12 }, [50, 100, 250]],
  ])
    for (const hz of hzs) {
      const [live, full] = [0, 1].map(quality =>
        tone(play({ quality, LimiterOn: 1, Lsc: 1, Llisten: 1, ...filter }, { hz, count: 32768 }).l, hz).db)
      near(full, live, 0.6, `${JSON.stringify(filter)} at ${hz} Hz`)
    }
})
test('The phase switch turns one side by 90 degrees from the bass to the treble', () => {
  for (const [rate, quality] of [[44100, 0], [48000, 0], [48000, 1], [96000, 0]])
    for (const phase of [0, 2])
      for (const hz of [30, 200, 1000, 5000, 10000, 20000]) {
        const { l, r } = play({ quality, InputOn: 1, phase }, { hz, rate, count: 65536 })
        const turn = Math.abs(tone(l, hz, rate).angle - tone(r, hz, rate).angle)
        near(Math.min(turn, 360 - turn), 90, 4.5, `${hz} Hz at ${rate}`)
      }
})
const all = { InputOn: 1, ToneOn: 1, LimiterOn: 1, FilterOn: 1 }
const bend = x => {
  let most = 0
  for (let i = 8000; i < 12000; i++) most = Math.max(most, Math.abs(x[i + 1] - 2 * x[i] + x[i - 1]))
  return most
}
test('Routing switches and key edits stay continuous through a 200 Hz tone', () => {
  const uneven = { Lgain1: 6, Rgain1: -6 }
  const key = { Llisten: 1, LhpOn: 1, Lhp: 145, Lsc: 1 }
  const clicks = []
  for (const quality of [0, 1])
    for (const [start, edit] of [
      [{ ...uneven, style: 0, Lratio: 100, Rratio: 100 }, { order: 5 }],
      [uneven, { ToneMode: 2 }],
      [{ balance: 3 }, { InputMode: 2 }],
      [{}, { LimiterMode: 1 }],
      [{}, { swap: 1 }],
      [{}, { mono: 1 }],
      [{}, { quality: 1 - quality }],
      [{ LimiterOn: 0 }, { LimiterOn: 1 }],
      [key, { Lhp: 150 }],
      [key, { Lsc: 0 }],
      [{ ...key, Lsc: 0 }, { Lsc: 1 }],
    ]) {
      const { l, r } = play({ ...all, quality, ...start }, { edit, right: 0.5 })
      const step = Math.max(bend(l), bend(r))
      if (!(step < 0.002)) clicks.push({ quality, edit, step })
    }
  assert.deepEqual(clicks, [])
})
test('An engine fade applies the latest queued routing even inside a long buffer', () => {
  const unit = m.avenueKernel(48000, patch({ InputOn: 1 }))
  const input = new Float32Array(4096).fill(0.25), other = new Float32Array(4096).fill(-0.125)
  const l = new Float32Array(4096), r = new Float32Array(4096)
  unit.update(patch({ InputOn: 1, quality: 1 }))
  unit.process(0, input, other, l.subarray(0, 128), r.subarray(0, 128))
  unit.update(patch({ InputOn: 1, quality: 1, swap: 1 }))
  unit.process(0, input, other, l, r)
  near(l.at(-1), -0.125, 1e-6, 'transpose after fade')
  near(r.at(-1), 0.25, 1e-6, 'transpose after fade')
})
test('The serialized Avenue worklet runs the default kernel without listening options', () => {
  let Processor
  runInNewContext(m.avenueSource(), {
    sampleRate: 48000, currentTime: 0,
    AudioWorkletProcessor: class { port = {} },
    registerProcessor(name, ctor) {
      assert.equal(name, 'waterfall-avenue')
      Processor = ctor
    },
  })
  const p = patch({ ...limiting, style: 0, InputOn: 1, Ltape: 0, ToneOn: 1, Lgain3: 5 })
  const processor = new Processor({ processorOptions: p })
  const kernel = m.avenueKernel(48000, p)
  const input = new Float32Array(128).fill(0.8)
  const pair = () => [new Float32Array(128), new Float32Array(128)]
  const actual = pair(), expected = pair()
  for (let block = 0; block < 20; block++) {
    if (block === 5) {
      const edit = { ...p, quality: 1, rounded: 1, bend: 78, acid: 63, turbo: 1, style: 2, Rsc: 1, RlpOn: 1, Rlp: 5000 }
      processor.port.onmessage({ data: edit })
      kernel.update(edit)
    }
    processor.process([[input, input]], [actual])
    kernel.process(0, input, input, ...expected)
    assert.deepEqual(actual, expected)
  }
})
test('On Master the volume slider leaves the compression alone', () => {
  let Processor
  runInNewContext(m.avenueSource(), {
    sampleRate: 48000, currentTime: 0,
    AudioWorkletProcessor: class { port = {} },
    registerProcessor(_, ctor) { Processor = ctor },
  })
  // What the console takes off a steady tone, with the volume in front of it.
  const reduction = (volume, told = volume) => {
    const run = extra => {
      const unit = new Processor({ processorOptions: { ...patch(limiting), ...extra, loudness: told } })
      const l = new Float32Array(128), r = new Float32Array(128)
      let sum = 0
      for (let block = 0; block < 400; block++) {
        const x = Float32Array.from({ length: 128 }, (_, i) => volume * 0.5 * Math.sin((2 * Math.PI * 400 * (block * 128 + i)) / 48000))
        unit.process([[x, x]], [[l, r]])
        if (block >= 300) for (const v of l) sum += v * v
      }
      return sum
    }
    return 10 * Math.log10(run({ LimiterOn: 0 }) / run({}))
  }
  const reference = reduction(1)
  assert.ok(Math.abs(reference) > 1, 'The limiter works at all: ' + reference)
  for (const volume of [0.05, 0.4, 3.2]) near(reduction(volume), reference, 0.01, 'volume ' + volume)
  assert.ok(Math.abs(reduction(0.05, 1) - reference) > 1, 'Without the volume it would follow the slider')
})
test('Moving a dial or pressing a button during a tone does not click', () => {
  for (const quality of [0, 1])
    for (const edit of [
      { Lfader: -3 }, { Ltrim: 6 }, { Lpole: 1 }, { balance: 3 }, { Ltape: 0 }, { phase: 0 }, { style: 0 }, { spread: 5 },
      { Lgain3: 6 }, { Lhz2: 4 }, { Lshape3: 0 }, { LlowPass: 3 }, { LhighPass: 4 }, { Llift: 6 }, { Lmake: 6 }, { Lmix: 100 },
      { Lratio: 100 }, { Lsolo1: 1 }, { monitor: 5 }, { ToneOn: 0 }, { LimiterOn: 0 }, { Llisten: 1 },
    ])
      // An unsmoothed step leaves between 0.02 and 0.9.
      assert.ok(bend(play({ quality, ...all }, { edit }).l) < 0.004, `${JSON.stringify(edit)} in engine ${quality}`)
})
test('Disabled Live modules neither filter nor detect the bypassed signal', () => {
  const click = new Float32Array(128)
  click[127] = 1
  const l = new Float32Array(128), r = new Float32Array(128)
  for (const stage of m.stages) {
    const p = patch({ ...limiting, LimiterOn: 0, Ltape: 4, Lgain0: 10, LhighPass: 1 })
    const unit = m.avenueKernel(48000, p)
    unit.process(0, click, click, l, r)
    assert.deepEqual(l, click)
    unit.update({ ...p, [stage + 'On']: 1 })
    unit.process(0, undefined, undefined, l, r)
    assert.equal(l.some(v => v !== 0), false, stage + ' leaked audio')
    assert.equal(unit.meter[5], 0, stage + ' detected an earlier peak')
  }
})
test('Input and output reach 99% in 300 ms and read 0 VU at −18 dBFS', () => {
  const rate = 48000, level = 10 ** (-18 / 20)
  const unit = m.avenueKernel(rate, patch())
  const x = Float32Array.from({ length: 96 }, (_, i) => level * Math.sin(2 * Math.PI * i / 48))
  const right = x.map(v => -0.5 * v), out = new Float32Array(96), other = new Float32Array(96)
  const trace = []
  for (let i = 0; i < 1000; i++) {
    unit.process(0, x, right, out, other)
    trace.push(unit.meter.slice())
  }
  for (const offset of [0, 10]) {
    const end = unit.meter, vu = Math.sqrt(end[offset + 2])
    const rise = trace.findIndex(v => Math.sqrt(v[offset + 2]) >= 0.99 * vu)
    near((rise + 1) * 2, 300, 4, 'VU rise in ms')
    near(db(vu) + 18, 0, 0.03, 'left VU')
    near(db(Math.sqrt(end[offset + 3])) + 18, -6.02, 0.03, 'right VU')
    const v = trace[35]
    near(v[offset + 4] / Math.sqrt(v[offset + 2] * v[offset + 3]), -1, 1e-5, 'phase during rise')
  }
})
test('The peak meters fall 20 dB in 1.5 seconds after a tone stops', () => {
  const unit = m.avenueKernel(48000, patch())
  const x = Float32Array.from({ length: 4800 }, (_, i) => 10 ** (-18 / 20) * Math.sin(2 * Math.PI * i / 48))
  unit.process(0, x, x, x.slice(), x.slice())
  const start = unit.meter.slice()
  unit.process(0.1, undefined, undefined, new Float32Array(72000), new Float32Array(72000))
  for (const k of [0, 1, 10, 11]) near(db(unit.meter[k] / start[k]), -20, 0.02, 'peak fall')
})
test('Full adds only the resampling delay and leaves other strips and returns on time', () => {
  const plan = (p, rate = 48000, worklets = true, id = 'Synth') =>
    m.mixTiming({ avenue: { [id]: { name: id, patch: patch(p) } } }, undefined, rate, worklets)
  for (const rate of [44100, 48000, 96000]) {
    const click = new Float32Array(1024)
    click[0] = 0.01
    for (const LlpOn of [0, 1]) {
      const full = render({ quality: 1, LimiterOn: 1, Lmix: 100, Lsc: 1, LlpOn, Llp: 5000 },
        { l: click, r: click }, rate)
      const peak = full.l.reduce((best, v, i) => (Math.abs(v) > Math.abs(full.l[best]) ? i : best), 0)
      assert.equal(peak, rate < 80000 ? 3 : 0, `Full at ${rate} Hz, key LP ${LlpOn}`)
    }
    const { sources, returns } = plan({ quality: 1, LimiterOn: 1 }, rate)
    assert.equal(sources, 0)
    assert.equal(returns, 0)
  }
  assert.equal(plan({ quality: 1, LimiterOn: 1 }, 48000, true, 'TapeA').returns, 0)
  for (const p of [{ LimiterOn: 1 }, { quality: 1 }, { quality: 1, LimiterOn: 1, power: 0 }]) assert.equal(plan(p).sources, 0)
  assert.equal(plan({ quality: 1, LimiterOn: 1 }, 48000, false).sources, 0)
  // Removing Avenue's wait must leave the other effect's own lookahead intact.
  const glue = { audioFxFallsGlueMix: 100, audioFxFallsGlueLookahead: 1 }
  const avenue = { Falls: { name: 'Falls', patch: patch({ quality: 1, LimiterOn: 1 }) } }
  assert.equal(m.mixTiming(glue).sources, 0.001)
  assert.deepEqual(m.mixTiming({ ...glue, avenue }), m.mixTiming(glue))
})
/** An audio graph that only remembers its cords and the latest values. */
function graph(rate) {
  const param = value => {
    const set = v => (dial.value = v),
      dial = { value, setValueAtTime: set, setTargetAtTime: set, linearRampToValueAtTime: set, cancelScheduledValues() {} }
    return dial
  }
  const ctx = { currentTime: 0, sampleRate: rate, state: 'running', audioWorklet: { addModule: async () => {} } }
  const node = extra => ({
    context: ctx,
    to: new Set(),
    connect(next) {
      this.to.add(next)
      return next
    },
    disconnect(next) {
      if (next) this.to.delete(next)
      else this.to.clear()
    },
    ...extra,
  })
  ctx.createGain = () => node({ gain: param(1) })
  ctx.createDelay = () => node({ delayTime: param(0) })
  ctx.createBiquadFilter = () => node({ frequency: param(0), gain: param(0), Q: param(0), detune: param(0) })
  return { ctx, node }
}
test('A strip gets its Avenue nodes at first use without delaying its neighbours', () => {
  for (const rate of [48000, 96000]) {
    const { node } = graph(rate)
    const strips = ['Synth', 'Field'].map(id => {
      const source = node(),
        sink = node()
      return { source, sink, insert: m.createInsert(id, source, sink) }
    })
    const update = frame => {
      const { sources } = m.mixTiming(frame, undefined, rate)
      for (const { insert } of strips) insert.update(frame, sources)
    }
    /** The delay in samples of every open way from a strip's source to its end. */
    const ways = ({ source, sink }) => {
      const found = []
      const follow = (at, delay) => {
        if (at === sink) found.push(Math.round(delay * rate))
        else if (at.gain?.value !== 0 || at.Q) for (const next of at.to) follow(next, delay + (at.delayTime?.value ?? 0))
      }
      follow(source, 0)
      return found
    }
    const [synth, field] = strips
    const rack = p => ({ avenue: { Synth: { name: 'Synth', patch: patch(p) } } })
    update({})
    assert.equal(synth.insert.avenue, undefined)
    assert.deepEqual(strips.map(ways), [[0], [0]])
    const direct = [...synth.source.to][0]
    update(rack({}))
    assert.ok(synth.insert.avenue && !field.insert.avenue)
    assert.ok(!direct.to.has(synth.sink), 'the playing path moved behind Avenue')
    assert.deepEqual(strips.map(ways), [[0], [0]])
    update(rack({ quality: 1, LimiterOn: 1 }))
    assert.deepEqual(strips.map(ways), [[0], [0]])
    assert.equal(synth.insert.seconds, 0)
    for (const { insert } of strips) insert.close()
  }
})

test('Resetting a ringing bass boost to zero fades cleanly back to dry in both engines', () => {
  const rate = 48000
  for (const quality of [0, 1]) {
    for (const gain of [3, 10]) {
      const p = patch({ quality, ToneOn: 1, Lshape0: 3, Rshape0: 3, Lgain0: gain, Rgain0: gain })
      const unit = m.avenueKernel(rate, p)
      const wave = fn => Float32Array.from({ length: rate / 2 }, (_, i) => 0.125 * fn(2 * Math.PI * 64 * i / rate))
      const x = wave(Math.sin), y = wave(Math.cos)
      const a = new Float32Array(x.length), b = new Float32Array(x.length)
      unit.process(0, x, y, a, b)
      assert.ok(Math.abs(Math.hypot(a.at(-1), b.at(-1)) * 8 - 10 ** (gain / 20)) < 0.001)
      unit.update({ ...p, Lgain0: 0, Rgain0: 0 })
      unit.process(0.5, x, y, a, b)
      for (let i = 0; i < x.length; i++) {
        const level = 8 * Math.hypot(a[i], b[i])
        assert.ok(level > 0.999 && level < (i < 600 ? 10 ** (gain / 20) : 1) + 0.001)
      }
    }
  }
})

test('Returning to a solo, the whole tone chain or a phase path cannot replay an old note', () => {
  const rate = 48000
  const bass = { ToneOn: 1, Lhz0: 0, Lshape0: 3, Lgain0: 10 }
  const note = Float32Array.from({ length: rate / 2 }, (_, i) => 0.2 * Math.sin(2 * Math.PI * 32 * i / rate))
  for (const quality of [0, 1]) {
    for (const [initial, change, returning] of [
      [{ ...bass, Lsolo0: 1 }, { Lsolo0: 0 }],
      [bass, { Lsolo1: 1 }],
      [bass, { Lsolo1: 1 }, { rounded: 1 }],
      [{ ...bass, rounded: 1 }, { Lsolo1: 1 }, { rounded: 0 }],
      [{ InputOn: 1, phase: 2 }, { phase: 1 }],
      [{ InputOn: 1, phase: 2 }, { phase: 0 }],
    ]) {
      const p = patch({ quality, ...initial }), unit = m.avenueKernel(rate, p)
      const l = new Float32Array(rate), r = new Float32Array(rate)
      const feed = (t, length, x) => unit.process(t, x, x, l.subarray(0, length), r.subarray(0, length))
      feed(0, note.length, note)
      unit.update({ ...p, ...change })
      feed(0.5, rate / 10, note)
      feed(0.6, rate)
      unit.update({ ...p, ...returning })
      feed(1.6, rate / 5)
      for (const side of [l, r]) {
        const peak = Math.max(...side.subarray(0, rate / 5).map(Math.abs))
        assert.ok(peak < 1e-6, JSON.stringify({ quality, initial, change, returning, peak }))
      }
    }
  }
})

test('A ringing EQ band fades to flat and solo across odd blocks and starts fresh on return', () => {
  // Use Full at its native rate so each output sample corresponds to one dial step.
  for (const [quality, rate] of [[0, 48000], [1, 96000]]) {
    const glide = Math.round(m.avenueTuning.defaults.timing.glideMs * rate / 1000)
    const move = 1024, fade = move + glide + 321, back = fade + glide + 211, count = back + glide + 243
    const gap = 193
    const start = patch({ quality, ToneOn: 1, Lhz0: 0, Rhz0: 0, Lshape0: 3, Rshape0: 3, Lgain0: 3, Rgain0: 3 })
    const boost = { ...start, Lgain0: 10, Rgain0: 10 }
    const edit = { ...boost, Lgain0: 0, Rsolo0: 1 }
    const { input, l: ringing } = play(start, { rate, hz: 32, level: 0.1, count, at: move, edit: boost })
    // The old bell is the reference up to the return. Leave a gap to expose any replay.
    input.fill(0, back, back + gap)
    const fresh = (at, p) => {
      const x = input.subarray(at)
      return render(p, { l: x, r: x }, rate)
    }
    const solo = fresh(fade, edit).r, resumed = fresh(back, boost).l
    const unit = m.avenueKernel(rate, start)
    const l = new Float32Array(count), r = new Float32Array(count)
    for (const [from, end, p] of [[0, move], [move, fade, boost], [fade, back, edit], [back, count, boost]]) {
      if (p) unit.update(p)
      for (let i = from; i < end; i += 79) {
        const part = x => x.subarray(i, Math.min(i + 79, end))
        unit.process(i / rate, part(input), part(input), part(l), part(r))
      }
    }
    assert.deepEqual(l.subarray(0, fade), ringing.subarray(0, fade))
    assert.deepEqual(r.subarray(0, fade), ringing.subarray(0, fade))
    assert.ok(ringing.subarray(fade, back).some((x, i) => Math.abs(x - input[fade + i]) > 0.01))
    assert.ok(solo.subarray(back - fade, back - fade + gap).some(x => Math.abs(x) > 0.01))
    assert.ok(l.subarray(back, back + gap).every(x => x === 0))
    for (let i = fade; i < count; i++) {
      const t = i < back ? Math.min(1, (i - fade + 1) / glide) : Math.max(0, 1 - (i - back + 1) / glide)
      const bell = i < back ? ringing[i] : resumed[i - back]
      near(l[i], (1 - t) * bell + t * input[i], 1e-7, `flat at ${rate} Hz, sample ${i}`)
      near(r[i], (1 - t) * bell + t * solo[i - fade], 1e-7, `solo at ${rate} Hz, sample ${i}`)
    }
  }
})

test('Pass-filter bypass and sidechain bell reset stay near the endpoint levels', () => {
  const rate = 48000
  const key = {
    LimiterOn: 1, Lsc: 1, Rsc: 1, Llisten: 1, Rlisten: 1,
    LbellOn: 1, RbellOn: 1, Lbell: 100, Rbell: 100,
  }
  for (const quality of [0, 1]) {
    for (const [hz, initial, change, gain] of [
      [1000, { FilterOn: 1 }, { LhighPass: 1, RhighPass: 1 }, 0],
      [1000, { FilterOn: 1, LhighPass: 1, RhighPass: 1 }, { LhighPass: 0, RhighPass: 0 }, 0],
      [1000, { FilterOn: 1 }, { LlowPass: 5, RlowPass: 5 }, 0],
      [100, { ...key, Lboost: 10, Rboost: 10 }, { Lboost: 0, Rboost: 0 }, 10],
      [100, { ...key, Lboost: -10, Rboost: -10 }, { Lboost: 0, Rboost: 0 }, -10],
    ]) {
      const p = patch({ quality, ...initial }), unit = m.avenueKernel(rate, p)
      // Quadrature input gives a level at every sample, including the fade.
      const wave = fn => Float32Array.from({ length: rate / 5 }, (_, i) => 0.01 * fn(2 * Math.PI * hz * i / rate))
      const x = wave(Math.sin), y = wave(Math.cos), l = new Float32Array(x.length), r = new Float32Array(x.length)
      const level = i => db(100 * Math.hypot(l.at(i), r.at(i)))
      unit.process(0, x, y, l, r)
      near(level(-1), gain, 0.01, 'initial gain')
      unit.update({ ...p, ...change })
      unit.process(0.2, x, y, l, r)
      near(level(-1), 0, 0.01, 'settled gain')
      let excursion = 0
      for (let i = 0; i < l.length; i++) {
        const v = level(i)
        excursion = Math.max(excursion, Math.min(gain, 0) - v, v - Math.max(gain, 0))
      }
      assert.ok(excursion < 0.15, JSON.stringify({ quality, initial, change, excursion }))
    }
  }
})

test('Live 16 kHz shelves preserve the lower octave, midpoint and reciprocal cut', () => {
  for (const rate of [44100, 48000]) {
    for (const shape of [0, 4]) for (const gain of [0.05, 3, 10]) {
      const l = new Float32Array(2048)
      l[0] = 0.125
      const y = render({
        ToneOn: 1, Lshape3: shape, Rshape3: shape, Lhz3: 4, Rhz3: 4, Lgain3: gain, Rgain3: -gain,
      }, { l, r: l }, rate)
      function level(x, hz) {
        let re = 0, im = 0
        for (let i = 0; i < x.length; i++) {
          const w = 2 * Math.PI * i * hz / rate
          re += x[i] * Math.cos(w)
          im -= x[i] * Math.sin(w)
        }
        return 20 * Math.log10(8 * Math.hypot(re, im))
      }
      assert.ok(Math.abs(level(y.l, 16000) - gain / 2) < 0.001)
      if (shape === 4 && gain === 10) assert.ok(level(y.l, 8000) > 0.5 && level(y.l, 8000) < 0.8)
      for (let f = 0; f <= 20000; f += 500) {
        const boost = level(y.l, f)
        assert.ok(boost > -0.001 && boost < gain + 0.001)
        assert.ok(Math.abs(boost + level(y.r, f)) < 0.001)
      }
    }
  }
})

test('Rounded Tone is off in a program and changes nothing until Tone is on', () => {
  const original = m.avenueProgram('Cobalt lacquer')
  assert.equal(original.rounded, 0)
  const restore = patch => m.readAvenue({ Master: { name: 'Print', patch } }).Master.patch
  assert.deepEqual(restore({ ...original, rounded: 1 }), { ...original, rounded: 1 })
  const { rounded, ...short } = original
  for (const broken of [short, { ...original, fake: 1 }, { ...original, rounded: 0.5 }])
    assert.throws(() => restore(broken))
  assert.deepEqual(render({ rounded: 1 }), render({}))
})

test('Rounded Tone uses gradual shelves, a wider bell at higher gain and a gentle top roll-off', () => {
  const p = { ToneOn: 1, rounded: 1 }
  const zero = response(p, 32768)
  near(zero(1000), 0, 0.005, 'midband')
  near(zero(16000), -0.27, 0.04, 'top')
  const low = response({ ...p, Lgain1: 2, Lhz1: 4, Lshape1: 0 }, 32768)
  near(low(724), 0.55, 0.09, 'light shelf')
  const top = response({ ...p, Lgain3: 10, Lhz3: 4 }, 32768)
  assert.ok(top(16000) > 2.2 && top(16000) < 3)
  for (const shape of [1, 2, 3]) {
    const bell = Lgain1 => response({ ...p, Lgain1, Lhz1: 1, Lshape1: shape }, 32768)
    const quiet = bell(2), loud = bell(8), dip = bell(-8)
    near(loud(256), 8, 0.01, 'peak')
    assert.ok((quiet(362) - zero(362)) / 2 < (loud(362) - zero(362)) / 8)
    for (const hz of [64, 256, 512, 8000]) near(loud(hz) + dip(hz), 2 * zero(hz), 0.001, 'reciprocal')
  }
})

test('Rounded Tone can switch voicing under signal in Live and Full at production rates', () => {
  for (const rate of [44100, 48000, 96000, 192000])
    for (const quality of [0, 1])
      for (const rounded of [0, 1]) {
        const p = { ToneOn: 1, Lhz0: 0, Lgain0: 8, Lhz3: 4, Lgain3: 8, quality, rounded }
        const { l, r } = play(p, { rate, hz: 64, count: 32768, edit: { rounded: 1 - rounded } })
        assert.ok(l.every(v => Number.isFinite(v) && Math.abs(v) < 2))
        assert.ok(r.every(v => Number.isFinite(v) && Math.abs(v) < 1))
        let jump = 0
        for (let i = 8192; i < 16384; i++) jump = Math.max(jump, Math.abs(l[i] - l[i - 1]))
        assert.ok(jump < 0.04, JSON.stringify({ rate, quality, rounded, jump }))
      }
})

test('DSP tuning snapshots keep full precision and reject incomplete or foreign profiles', () => {
  const t = m.avenueTuning
  const changes = { rounded: { pivotDb: 2.0987654321 }, limit: { slope: 0.73 } }
  const values = t.create(changes)
  changes.rounded.pivotDb = 8
  assert.equal(values.rounded.pivotDb, 2.0987654321)
  assert.equal(t.defaults.rounded.pivotDb, 3.1)
  assert.equal(values.limit.kneeDb, 1)
  assert.deepEqual(t.read(t.write(values)), values)
  assert.equal(t.read(t.write()), t.defaults)
  assert.throws(() => { values.original.kneeDb = 0 }, TypeError)
  assert.throws(() => { t.groups.original.parameters.kneeDb.initial = 0 }, TypeError)
  assert.deepEqual(t.banks.rounded.defaults, t.defaults.rounded)
  assert.equal(t.banks.original.controls.thresholdDb[4], 'dBFS')
  const shared = m.defineTuning('other', 1, { voice: t.groups.rounded })
  assert.deepEqual(shared.create({ voice: values.rounded }).voice, values.rounded)
  assert.throws(() => t.read(shared.write()), /Expected/)
  for (const edit of [
    { id: 'other' }, { version: 2 }, { values: {} }, { values: { ...values, original: {} } },
    { random: 1 }, { values: { ...values, typo: {} } },
  ]) assert.throws(() => t.read(JSON.stringify({ ...JSON.parse(t.write()), ...edit })))
  for (const change of [
    null, [], { limit: [] }, { original: null }, { constructor: {} }, JSON.parse('{"__proto__":{}}'),
    { classic: { medium: 1 } }, { timing: { holdMs: Infinity } }, { rounded: { exponent: NaN } },
    { original: { kneeDb: '10' } }, { meters: { vuMs: -1 } }, { limitTimes: { release6Ms: 0 } },
  ]) {
    assert.throws(() => t.create(change))
    assert.throws(() => m.avenueSource(change))
  }
})

test('Avenue and the serialized worklet share each calibration across a routing edit', () => {
  const t = m.avenueTuning
  const profile = t.read(t.write({
    rounded: { focus: 0.83, highHz: 48000 }, filter: { presenceQ: 2 },
    limit: { liftDb: 4, drive: 0, kneeDb: 15, thresholdDb: -32, ceilingDb: 8 },
    limitTimes: { attack4Us: 220, release4Ms: 366 }, timing: { holdMs: 85, fadeMs: 7 },
    detector: { cascade: 1, limit: 0.3, softTop: 3 },
  }))
  const p = patch({ ...limiting, ToneOn: 1, rounded: 1, Lgain3: 4, style: 2, Lrecovery: 4, FilterOn: 1, Llift: 3,
    Lsc: 1, LlpOn: 1, Llp: 3700, LbellOn: 1, Lboost: 6, LhpOn: 1, Lhp: 160 })
  for (const rate of [44100, 48000, 96000, 192000]) {
    let Processor
    runInNewContext(m.avenueSource(profile), {
      sampleRate: rate, currentTime: 0, AudioWorkletProcessor: class { port = {} },
      registerProcessor(_, ctor) { Processor = ctor },
    })
    const node = new Processor({ processorOptions: p })
    const unit = m.avenueKernel(rate, p, { tuning: profile })
    const pair = () => [new Float32Array(128), new Float32Array(128)]
    const actual = pair(), expected = pair()
    for (let block = 0; block < 180; block++) {
      if (block === 22) {
        const edit = { ...p, order: 4, quality: 1 }
        node.port.onmessage({ data: edit })
        unit.update(edit)
      }
      const input = Float32Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.08) * (block <= 50 ? 0.82 : 0.02))
      node.process([[input, input]], [actual])
      unit.process(0, input, input, ...expected)
      assert.deepEqual(actual, expected)
      assert(actual.every(channel => channel.every(Number.isFinite)))
    }
  }
})

test('Avenue tunings are local to one processor, one stage and the selected recovery', () => {
  const input = frame()
  const options = { tuning: { rounded: { highHz: 20000 }, modernTimes: { attack3Us: 100 } } }
  const play = (p, opts) => render(p, input, 48000, opts).l
  for (const [p, active] of [
    [{ ToneOn: 1, Lgain0: 6 }, false],
    [{ ToneOn: 1, rounded: 1, Lgain0: 6 }, true],
    [{ ...limiting, style: 1, Lrecovery: 3 }, true],
    [{ ...limiting, style: 1, Lrecovery: 4 }, false],
    [{ ...limiting, style: 2, Lrecovery: 3 }, false],
  ]) {
    const stock = play(p)
    if (active) assert.notDeepEqual(play(p, options), stock)
    else assert.deepEqual(play(p, options), stock)
    assert.deepEqual(play(p, { tuning: m.avenueTuning.defaults }), stock)
    assert.deepEqual(play(p), stock)
  }
})

test('Every tuning dial affects the selected audio or meter path and accepts both endpoints', () => {
  const t = m.avenueTuning
  // Exercise release tails, phase, unequal sides, a dial ramp and a mono fade.
  const l = Float32Array.from({ length: 4096 }, (_, i) => (i < 768 ? 0.9 : 0.005) * Math.sin(0.19 * i))
  const r = l.map((x, i) => x * 0.37 * Math.cos(i * 0.04))
  function trace(p, tuning) {
    const unit = m.avenueKernel(48000, p, { tuning })
    const a = new Float32Array(l.length), b = new Float32Array(l.length)
    for (let i = 0; i < l.length; i += 128) {
      if (i === 256) unit.update({ ...p, Lgain0: 1, mono: 1 })
      const part = x => x.subarray(i, i + 128)
      unit.process(i / 48000, part(l), part(r), part(a), part(b))
    }
    assert([a, b, unit.meter].every(v => v.every(Number.isFinite)))
    assert(a.some(v => v !== 0) && b.some(v => v !== 0))
    return { a, b, meter: unit.meter }
  }
  for (const [group, { parameters }] of Object.entries(t.groups)) {
    const style = group.startsWith('limit') ? 2 : group.startsWith('modern') ? 1 : 0
    for (const [field, spec] of Object.entries(parameters)) {
      const label = group + '.' + field
      const voice = ['original', 'modern', 'limit'].indexOf(field)
      const p = patch({
        ...limiting, style: group === 'detector' && voice >= 0 ? voice : style, Lratio: 65, Lrecovery: Number(field.match(/\d/)?.[0] ?? 1),
        InputOn: 1, Ltape: 0, Rtape: 3, phase: 0, FilterOn: 1, LhighPass: 1, LlowPass: 2,
        Lsc: 1, LbellOn: 1, Lboost: 4, Llift: 3, ToneOn: 1, Lshape2: field === 'sharpQ' ? 3 : 1,
        Lgain0: 3, Lgain1: 2, Lgain2: -3, Lgain3: 3, rounded: +(group === 'rounded'),
      })
      const endpoints = [spec.min, spec.max].map(value => {
        const tuning = t.read(t.write({ [group]: { [field]: value } }))
        assert.equal(tuning[group][field], value)
        return trace(p, tuning)
      })
      const [low, high] = endpoints
      if (group === 'meters') {
        assert.deepEqual(low.a, high.a, label)
        assert.deepEqual(low.b, high.b, label)
        assert.notDeepEqual(low.meter, high.meter, label)
      } else {
        // A high cap and a disabled cap may both leave this probe untouched.
        const other = field === 'ceilingDb' ? trace(p, { [group]: { ceilingDb: 1 } }) : high
        assert(low.a.some((v, i) => v !== other.a[i] || low.b[i] !== other.b[i]), label)
      }
      for (const v of [spec.min - 1, spec.max + 1]) assert.throws(() => t.create({ [group]: { [field]: v } }))
    }
  }
})

test('Next is an independent, complete calibration and Stock remains the default', () => {
  const { avenueTuning: t, avenueNext: next } = m
  const saved = t.write(next)
  assert.equal(JSON.parse(saved).version, 1)
  assert.deepEqual(t.read(saved), next)
  assert.equal(Object.values(next).flatMap(Object.values).length, 103)
  assert.ok(Object.values(t.defaults.detector).every(v => v === 0))
  assert.throws(() => { next.detector.softTop = 0 }, TypeError)
  const patch = { ...limiting, Lsc: 1, LhpOn: 1, Lhp: 125 }
  const x = frame()
  for (const style of [0, 1, 2]) {
    const p = { ...patch, style }
    const stock = render(p, x, 48000)
    const tuned = render(p, x, 48000, { tuning: next })
    assert.ok(tuned.l.every(Number.isFinite) && tuned.r.every(Number.isFinite))
    assert.notDeepEqual(tuned.l, stock.l)
    assert.deepEqual(render(p, x, 48000, { tuning: t.read(saved) }), tuned)
    assert.deepEqual(render(p, x, 48000, { tuning: t.defaults }), stock)
  }
})

test('Cascaded sidechain corners, reciprocal bell gain and independent monitoring', () => {
  for (const rate of [44100, 48000, 96000]) {
    const input = Float32Array.from({ length: 24000 }, (_, i) => 0.1 * Math.sin(2 * Math.PI * 1000 * i / rate))
    const measure = p => {
      const { l, r } = render({ ...limiting, Llisten: 1, Rlisten: 1, ...p },
        { l: input, r: input }, rate, { tuning: { detector: { cascade: 1 } } })
      assert.deepEqual(r, input)
      return tone(l, 1000, rate).db + 20
    }
    const u = rate * Math.tan(Math.PI * 1000 / rate) / (Math.PI * 1000)
    near(measure({ LlpOn: 1, Llp: 1000 }), -20 * Math.log10(1 + u ** 4), 0.002, 'low pass')
    near(measure({ LhpOn: 1, Lhp: 1000 }), -20 * Math.log10(1 + u ** -8), 0.002, 'high pass')
    for (const gain of [-12, 12])
      near(measure({ LbellOn: 1, Lbell: 1000, Lboost: gain }), gain, 0.002, 'bell')
  }
})

test('Ripple follows the detector, resets cleanly and leaves a bypassed limiter dry', () => {
  const tuning = { detector: { original: 0.32, softTop: 3 }, original: { liftDb: 8, drive: 0 } }
  const l = Float32Array.from({ length: 48000 }, (_, i) => 0.8 * Math.sin(2 * Math.PI * 50 * i / 48000))
  const input = { l, r: l }
  const wet = p => render({ ...limiting, style: 0, Lrecovery: 1, ...p }, input, 48000, { tuning }).l
  assert.deepEqual(wet({ LimiterOn: 0 }), l)
  const processed = wet({})
  assert(processed.every(v => Math.abs(v) <= 10 ** (-3 / 20) + 1e-6))
  assert.deepEqual(processed, wet({}))
})

test('Crest response releases dense peaks while retaining steady tones and stock defaults', () => {
  const test = (l, crest) => render({ ...limiting, style: 1, Lrecovery: 2 },
    { l, r: l }, 48000, { tuning: { detector: { crest } } }).l
  const steady = Float32Array.from({ length: 48000 }, (_, i) => 0.6 * Math.sin(2 * Math.PI * 1000 * i / 48000))
  near(tone(test(steady, 1), 1000).db, tone(test(steady, 0), 1000).db, 0.002, 'steady gain')
  const pulses = steady.map((v, i) => v * (i % 500 < 20 ? 1 : 0.1))
  const base = test(pulses, 0)
  const blended = test(pulses, 0.75)
  assert.ok(blended.every(Number.isFinite))
  assert.ok(tone(blended, 1000).db > tone(base, 1000).db + 0.5)
})

test('Editing the routing of a sleeping Avenue module leaves the live strip alone', () => {
  for (const quality of [0, 1]) {
    const p = { quality, InputOn: 1, Ltrim: -24, Rtrim: -24, ToneOn: 1, Lgain1: 6 }
    const reference = play(p)
    for (const edit of [{ FilterMode: 2 }, { LimiterMode: 1 }, { order: 4 }]) {
      const out = play(p, { edit })
      assert.deepEqual(out.l, reference.l)
      assert.deepEqual(out.r, reference.r)
    }
    const bypass = { ...p, InputOn: 0 }
    const idle = play(bypass)
    for (const edit of [{ swap: 1 }, { InputMode: 2 }]) {
      const out = play(bypass, { edit })
      assert.deepEqual(out.l, idle.l)
      assert.deepEqual(out.r, idle.r)
    }
  }
})

test('Changing a Rounded shelf to a bell or moving a key filter keeps the wet output bounded', () => {
  const key = { LimiterOn: 1, Llisten: 1, Lsc: 1 }
  for (const rate of [44100, 48000, 96000]) for (const quality of [0, 1]) {
    for (const [hz, start, edit, max] of [
      [32, { ToneOn: 1, rounded: 1, Lhz0: 0, Lshape0: 0, Lgain0: 10 }, { Lshape0: 3 }, 3.5],
      [32, { ToneOn: 1, rounded: 1, Lhz0: 0, Lshape0: 0, Lgain0: -10 }, { Lshape0: 3 }, 1.25],
      [600, { ...key, LhpOn: 1, Lhp: 1000 }, { Lhp: 25 }, 1.5],
      [3000, { ...key, LbellOn: 1, Lbell: 12000, Lboost: 20 }, { Lbell: 100 }, 2],
      [3000, { ...key, LlpOn: 1, Llp: 1000 }, { Llp: 22000 }, 1.5],
    ]) {
      const at = Math.ceil(rate / 512) * 128
      const { l } = play({ ...start, quality }, { hz, rate, level: 0.1, count: at * 2, at, edit })
      let peak = 0
      for (let i = at; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]))
      assert.ok(peak <= 0.1 * max, JSON.stringify({ hz, rate, quality, edit, peak }))
    }
  }
})

test('Avenue keeps the last of several abrupt edits and the sidechain does not duck a steady tone on its way down', () => {
  const rate = 48000
  for (const quality of [0, 1]) {
    const level = 0.1
    const key = { LimiterOn: 1, LhpOn: 1, Lsc: 1, Lhp: 1000, Lratio: 100, Lmix: 100, Lrecovery: 1 }
    const { l } = play({ ...key, quality }, { hz: 600, rate, level, count: 24000, at: 8192, edit: { Lhp: 25 } })
    for (let i = 8200; i < 16000; i += 80) {
      let power = 0
      for (let j = i; j < i + 80; j++) power += l[j] ** 2
      assert.ok(power > 0.2, JSON.stringify({ quality, i, power }))
    }
    const start = patch({ quality, ToneOn: 1, rounded: 1, Lhz0: 0, Lshape0: 0, Lgain0: 10 })
    const unit = m.avenueKernel(rate, start), target = m.avenueKernel(rate, { ...start, Lshape0: 3 })
    const x = new Float32Array(128), y = x.slice(), z = x.slice(), right = x.slice()
    for (let block = 0; block < 400; block++) {
      for (let i = 0; i < x.length; i++) x[i] = level * Math.sin(2 * Math.PI * 32 * (128 * block + i) / rate)
      if (block >= 100 && block <= 140 && block % 5 === 0)
        unit.update({ ...start, Lshape0: block % 10 ? 0 : 3 })
      unit.process(128 * block / rate, x, x, y, right)
      target.process(128 * block / rate, x, x, z, right)
      assert.ok(y.every(v => Math.abs(v) < .4))
      if (block === 399) assert.ok(y.every((v, i) => Math.abs(v - z[i]) < 1e-4))
    }
  }
})

test('Bend at zero is a wire, then rounds peaks and finally folds their polarity', () => {
  const input = frame()
  const clean = render({ InputOn: 1, ToneOn: 1, FilterOn: 1, bend: 0 }, input)
  for (const side of ['l', 'r']) assert.ok(clean[side].every((v, i) => v === input[side][i]))
  const constant = { l: new Float32Array(1024).fill(.5), r: new Float32Array(1024).fill(-.5) }
  let last = Infinity
  for (let bend = 0; bend <= 100; bend++) {
    const { l, r } = render({ bend }, constant)
    const y = l.at(-1)
    assert.equal(y, -r.at(-1))
    assert.ok(Number.isFinite(y) && Math.abs(y) <= .6)
    assert.notEqual(y, last, 'stuck dial at ' + bend)
    if (bend === 52) assert.ok(y > 0 && y < .2)
    if (bend === 100) assert.ok(y < -.25)
    last = y
  }
})

test('Bend glides under audio, keeps the silent side silent and returns to the clean engine', () => {
  for (const rate of [44100, 48000, 96000, 192000]) for (const quality of [0, 1]) {
    const options = { rate, right: 0, hz: 64, count: 16384 }
    const clean = play({ quality }, options)
    const bent = play({ quality }, { ...options, edit: { bend: 100 } })
    const back = play({ quality, bend: 100 }, { ...options, edit: { bend: 0 } })
    for (const out of [bent, back]) {
      assert.ok(out.r.every(v => v === 0))
      assert.ok(out.l.every(v => Number.isFinite(v) && Math.abs(v) < .6))
      assert.ok(Math.abs(out.l[8192] - out.l[8191]) < .025, 'hard switch on Bend')
    }
    assert.notDeepEqual(bent.l.subarray(-512), clean.l.subarray(-512))
    assert.deepEqual(back.l.subarray(-512), clean.l.subarray(-512))
  }
})

test('Acid sweeps every step and Turbo breaks the clock even with the main modules off', () => {
  const l = Float32Array.from({ length: 1500 }, (_, i) => .24 * Math.sin(.17 * i))
  const r = new Float32Array(l.length)
  for (const turbo of [0, 1]) {
    const seen = new Set()
    for (let acid = 0; acid <= 100; acid++) {
      const out = render({ acid, turbo }, { l, r })
      assert.ok(out.r.every(x => x === 0))
      assert.ok(out.l.every(x => Number.isFinite(x) && Math.abs(x) < 1))
      seen.add(out.l[1250])
      if (!acid && turbo) {
        const hot = x => .55 * Math.tanh(5 * x)
        // At 48 kHz the held lane repeats frame 0 up to the clock edge at 5.
        for (let i = 0; i <= 5; i++)
          assert.ok(Math.abs(out.l[i] - (.36 * hot(l[i]) + .64 * hot(l[i < 5 ? 0 : 5]))) < 1e-6)
      }
    }
    assert.equal(seen.size, 101)
  }
})

test('The mod board keeps its stereo clock across odd buffer lengths and goes quiet on disarm', () => {
  for (const rate of [44100, 48000, 96000, 192000]) for (const quality of [0, 1]) {
    const p = patch({ bend: 86, acid: 100, turbo: 1, quality })
    const l = Float32Array.from({ length: 5003 }, (_, i) => Math.sin(i * 15000 / rate) * .5)
    const r = l.map(x => -x)
    const full = render(p, { l, r }, rate)
    const unit = m.avenueKernel(rate, p)
    const a = l.slice(), b = r.slice()
    for (let i = 0; i < l.length; i += 79) {
      const part = x => x.subarray(i, i + 79)
      unit.process(i / rate, part(l), part(r), part(a), part(b))
    }
    assert.deepEqual(a, full.l)
    assert.deepEqual(b, full.r)
    assert.ok(a.every((x, i) => Number.isFinite(x) && x === -b[i]))
    unit.update(patch({ quality }))
    l.fill(0)
    unit.process(0, l, l, a, b)
    unit.update(p)
    unit.process(0, l, l, a, b)
    assert.ok(a.every(x => x === 0) && b.every(x => x === 0))
  }
})

test('The hot board keeps a pitched input audible and falls silent between notes', () => {
  for (const rate of [44100, 48000, 96000, 192000]) {
    // No hiss in this probe, matey. Count complete cycles on a steady
    // note so clock grit cannot pass as the fundamental just by being loud.
    const phase = i => 2 * Math.PI * 220 * i / rate
    const input = Float32Array.from({ length: rate / 2 }, (_, i) => {
      if (i >= .3 * rate) return 0
      const t = phase(i)
      return .25 * (Math.sin(t) + .38 * Math.sin(2 * t) + .17 * Math.sin(3 * t))
    })
    for (const name of ['Oil slick', 'Dead air', 'Stolen twice']) {
      const out = render(m.avenueProgram(name), { l: input, r: input }, rate)
      for (const channel of [out.l, out.r]) {
        let power = 0, real = 0, imaginary = 0
        const count = rate / 10
        for (let i = count; i < 2 * count; i++) {
          power += channel[i] ** 2
          real += channel[i] * Math.cos(phase(i))
          imaginary += channel[i] * Math.sin(phase(i))
        }
        const share = 2 * (real ** 2 + imaginary ** 2) / (count * power)
        assert.ok(power / count > .001 && share > .6, name + ' at ' + rate + ' Hz, fundamental share ' + share)
        assert.ok(channel.subarray(-rate / 20).every(v => Math.abs(v) < 1e-6), name + ' leaked into silence')
      }
    }
  }
})

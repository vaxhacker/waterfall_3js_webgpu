/** The Avenue controls, state and measured audio response. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { source } from './the-squirts/probes.mjs'
import { measure, validate } from './the-squirts/response.mjs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents:
      ['avenue', 'avenue-insert', 'settings', 'config', 'modulation', 'camera', 'dynamics', 'share']
        .map(name => `export * from './src/sim/${name}'`)
        .join('\n') + "\nexport { avenueKernel } from './src/sim/avenue-kernel'\nexport { mixTiming } from './src/sim/audio-timing'\nexport { createInsert } from './src/sim/insert'",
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
function render(p, input = frame(), rate = 48000) {
  const unit = m.avenueKernel(rate, patch(p))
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
test('Avenue scene and share round trip, no changes to unassigned strips', async () => {
  const cam = new m.CameraRig(),
    sim = new m.Simulation(),
    s = m.preset(0)
  assert.ok(!m.sceneJSON(s, cam, sim, 0).includes('"avenue"'))
  const avenue = {
    Master: { name: 'Print', patch: m.avenueProgram('Cobalt lacquer') },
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
    256,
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
test('Moving a dial or pressing a button during a tone does not click', () => {
  const all = { InputOn: 1, ToneOn: 1, LimiterOn: 1, FilterOn: 1 }
  const bend = x => {
    let most = 0
    for (let i = 8000; i < 11000; i++) most = Math.max(most, Math.abs(x[i + 1] - 2 * x[i] + x[i - 1]))
    return most
  }
  for (const quality of [0, 1])
    for (const edit of [
      { Lfader: -3 }, { Ltrim: 6 }, { Lpole: 1 }, { balance: 3 }, { Ltape: 0 }, { phase: 0 }, { style: 0 }, { spread: 5 },
      { Lgain3: 6 }, { Lhz2: 4 }, { Lshape3: 0 }, { LlowPass: 3 }, { LhighPass: 4 }, { Llift: 6 }, { Lmake: 6 }, { Lmix: 100 },
      { Lratio: 100 }, { Lsolo1: 1 }, { monitor: 5 }, { ToneOn: 0 }, { LimiterOn: 0 }, { Llisten: 1 },
    ])
      // An unsmoothed step leaves between 0.02 and 0.9.
      assert.ok(bend(play({ quality, ...all }, { edit }).l) < 0.004, `${JSON.stringify(edit)} in engine ${quality}`)
})
test('The other strips wait for the lookahead of the limiter in Full', () => {
  const plan = (p, rate = 48000, worklets = true, id = 'Synth') =>
    m.mixTiming({ avenue: { [id]: { name: id, patch: patch(p) } } }, undefined, rate, worklets)
  for (const rate of [44100, 48000, 96000]) {
    const input = frame(rate, 'impulse', 'mono')
    const full = render({ quality: 1, LimiterOn: 1, Lmix: 0 }, input, rate)
    const peak = x => x.reduce((best, v, i) => (Math.abs(v) > Math.abs(x[best]) ? i : best), 0)
    const { sources, returns } = plan({ quality: 1, LimiterOn: 1 }, rate)
    assert.equal(Math.round(sources * rate), peak(full.l) - peak(input.l))
    assert.equal(returns, 0)
  }
  assert.ok(plan({ quality: 1, LimiterOn: 1 }, 48000, true, 'TapeA').returns > 0.005)
  for (const p of [{ LimiterOn: 1 }, { quality: 1 }, { quality: 1, LimiterOn: 1, power: 0 }]) assert.equal(plan(p).sources, 0)
  assert.equal(plan({ quality: 1, LimiterOn: 1 }, 48000, false).sources, 0)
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
test('A strip gets its Avenue nodes at first use, and only the others are held back', () => {
  for (const [rate, samples] of [[48000, 259], [96000, 512]]) {
    const { ctx, node } = graph(rate)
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
    // Avenue itself holds its strip back by as much as the others wait here.
    update(rack({ quality: 1, LimiterOn: 1 }))
    assert.deepEqual(strips.map(ways), [[0], [samples]])
    assert.equal(Math.round(synth.insert.seconds * rate), samples)
    for (const { insert } of strips) insert.close()
  }
})

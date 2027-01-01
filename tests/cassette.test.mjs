import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { audioStimuli } from './audio-stimuli.mjs'
import { m, flat, run, db } from './tape-bench.mjs'

const model = m.cassetteModel()
const still = { Machine: 7, ShellBed: 0, ShellModNoise: 0, ShellMemory: 0, ShellWow: 0,
  ShellMotor: 0, ShellFlutter: 0, ShellWander: 0, ShellScrape: 0 }
const near = (x, y, tolerance) => assert.ok(Math.abs(x - y) < tolerance, x + ' vs ' + y)

test('cassette menus, defaults, and all programs reach the existing stereo tape deck', () => {
  const programs = m.tapePresets.filter(p => p.patch.Machine >= 7)
  assert.equal(programs.length, 19)
  assert.equal(new Set(programs.map(p => p.patch.Machine)).size, 6)
  assert.equal(new Set(programs.map(p => p.patch.ShellStock ?? 0)).size, 7)
  assert.equal(Object.keys(flat).filter(k => k.startsWith('Shell')).length, 49)
  for (const { patch, name } of programs) {
    for (const [key, value] of Object.entries(patch)) {
      const [, low, high] = m.headDials.controls[key]
      assert.ok(low <= value && value <= high, name + ' ' + key)
    }
    const out = run(patch, 400, -18, 48000, 2217, .08)
    assert.ok(out.l.every(Number.isFinite) && out.l.some(x => Math.abs(x) > .001), name)
    if (patch.Machine === 12) assert.deepEqual(out.l, out.r)
  }
})

// CXA1330S encoder test limits, p. 6. Compare the side circuit alone so
// head loss cannot disguise an incorrectly weighted detector.
test('both sliding-band encoders meet the ten published sine gain ranges', () => {
  const points = [
    [1, 500, -25, 1.4, 4.4], [1, 5000, -25, 3.9, 6.9], [1, 10000, -40, 9.7, 11.4],
    [1, 10000, 0, -1.1, 1.9], [2, 500, -60, 14.2, 18.2], [2, 500, -25, 7.2, 11.2],
    [2, 2000, -60, 18.7, 22.7], [2, 2000, -25, 5.4, 9.4], [2, 5000, -25, 3.5, 7.5],
    [2, 10000, 0, -5.5, -1.5], [3, 1000, -40, 19, 21], [3, 1000, 0, -1, 1],
  ]
  for (const rate of [44100, 48000, 96000]) for (const [mode, hz, level, min, max] of points) {
    const encode = model.compander(rate, false), decode = model.compander(rate, true)
    let input = 0, output = 0, residual = 0
    const peak = 10 ** (level / 20)
    for (let i = 0; i < .6 * rate; i++) {
      const x = peak * Math.sin(2 * Math.PI * hz * (i + .32) / rate)
      const y = encode(x, +(mode === 1), +(mode === 2), +(mode === 3))
      const z = decode(y, +(mode === 1), +(mode === 2), +(mode === 3))
      if (i >= .4 * rate) {
        input += x * x
        output += y * y
        residual += (z - x) ** 2
      }
    }
    const gain = 10 * Math.log10(output / input)
    assert.ok(gain > min && gain < max, [rate, mode, hz, level, gain].join(' '))
    assert.ok(residual / input < 1e-14)
  }
})

test('spacing loss, track skew, replay EQ, matched and unpaired noise reduction', () => {
  const gain = p => run({ ...still, ...p }, 10000, -58).gain
  const base = gain({})
  near(gain({ ShellLift: 1 }) - base, -11.46, .15)
  near(gain({ Azimuth: 9 }) - base, -1.6, .15)
  near(gain({ ShellEq: 2 }) - base, -4.58, .1)
  const wrong = hz => run({ ...still, ShellStock: 3, ShellEq: 1 }, hz, -58).gain -
    run({ ...still, ShellStock: 3 }, hz, -58).gain
  near(wrong(10000), 4.58, .1)
  near(wrong(10000) - wrong(320), 4.38, .1)
  for (const ShellEncode of [1, 2, 3]) near(gain({ ShellEncode }), base, .4)
  assert.ok(gain({ ShellEncode: 2, ShellDecode: 1 }) - base > 10)
  const input = { ...still, Azimuth: 9 }
  const a = run(input, 10000, -58), b = run({ ...input, Azimuth: -9 }, 10000, -58)
  assert.deepEqual(a.l, b.r)
  assert.deepEqual(a.r, b.l)
  assert.ok(run({ ...input, ShellMonitor: 1 }, 10000, -58).gain < -25)
})

test('stock-dependent 400 Hz third harmonics and 14 kHz foldback at 48 kHz', () => {
  const distortion = ShellStock => 100 * 10 ** (run({ ...still, ShellStock }, 400).dbc(1200) / 20)
  near(distortion(0), .81, .08)
  near(distortion(2), 1.59, .08)
  near(distortion(4), .36, .08)
  for (const ShellRate of [0, 1]) {
    const tone = run({ ...still, ShellRate }, 14000)
    for (const hz of [6000, 22000, 2000]) assert.ok(tone.dbc(hz) < -75)
    if (ShellRate) assert.ok(tone.dbc(2000) < -100)
  }
})

test('minified worklet, offline kernel and arbitrary block sizes agree across moving tape', () => {
  const make = runInNewContext(m.tapeDeckSource())
  const [a, b] = audioStimuli(48000, 8192)
  const settings = { ...flat, Machine: 8, ShellBed: 2, ShellEncode: 2, ShellRate: 1, ShellStock: 4, ShellDrop: 90 }
  function render(factory, block, stripSeed) {
    const l = new Float32Array(a.length), r = new Float32Array(a.length)
    const deck = factory(48000, { stripSeed })
    for (let i = 0; i < a.length; i += block) {
      const end = i + block
      deck.process(settings, a.subarray(i, end), b.subarray(i, end), l.subarray(i, end), r.subarray(i, end))
    }
    assert.ok(deck.meter.winding > .28 && Number.isFinite(deck.meter.cents))
    return l
  }
  assert.deepEqual(render(make, 128, 111), render(m.createTapeDeck, 317, 111))
  assert.notDeepEqual(render(make, 128, 111), render(make, 128, 112))
  const sweep = m.tapeProbe(settings, make)
  assert.ok(sweep.loop.some(v => v !== 0))
  assert.ok(sweep.nominal.every(Number.isFinite))
})

test('Source aligns with either magnetic rate and zero insert mix returns no correction', () => {
  const [a,b] = audioStimuli(48000, 12288)
  const l = new Float32Array(a.length), r = new Float32Array(a.length)
  for (const ShellRate of [0,1]) for (const Mix of [0,43,100]) {
    const deck = m.createTapeDeck(48000, { mode: 'insert' })
    deck.process({ ...flat, Machine: 8, ShellMonitor: 2, Mix, ShellRate }, a, b, l, r)
    for (let i = 10000; i < a.length; i++) near(l[i], Mix ? a[i - model.latency] - a[i] : 0, .00001)
  }
})

test('the print ghost follows the next wrap without feeding back', () => {
  const [input] = audioStimuli(48000, 163840)
  input.fill(0)
  input[0] = .25
  const x = { ...flat, ...still, ShellPack: 0, ShellPrint: -24 }
  const a = new Float32Array(input.length)
  m.createTapeDeck(48000).process(x, input, input, a, a.slice())
  // The radius grows slightly during the turn. Solve t = circumference(t)/v.
  let turn = Math.round(48000 * model.wrapTime(x))
  for (let i = 0; i < 3; i++) turn = Math.round(48000 * model.wrapTime({ ...x, ShellPack: turn / (48000 * 18) }))
  const peak = i => Math.max(...a.subarray(i * turn + 500, i * turn + 540).map(Math.abs))
  assert.ok(db(peak(1) / peak(0)) > -60)
  assert.ok(peak(2) < 1e-8)
})

test('live stock changes, rate changes and switching to reels leave no stale tape in the path', () => {
  const deck = m.createTapeDeck(48000)
  const [a, b] = audioStimuli(48000, 8192)
  const x = new Float32Array(128), y = new Float32Array(128)
  for (let n = 0; n < 64; n++) {
    const frame = { ...flat, Machine: 7 + Math.floor(n / 12), ShellRate: +(n >= 45), ShellStock: n % 7,
      ShellSpeed: n % 3, Azimuth: n % 2 ? -30 : 30, ShellGap: n % 4, ShellEncode: n % 4,
      ShellDecode: n % 5, ShellWrinkle: 94, ShellWow: 450, ShellMotor: 490, Record: 19 }
    const start = n * 128
    deck.process(frame, a.subarray(start, start+128), b.subarray(start, start+128), x, y)
    assert.ok(x.every(Number.isFinite) && y.every(Number.isFinite))
  }
  const silence = new Float32Array(128)
  for (const Machine of [0, 8, 6, 7]) {
    for (let i = 0; i < 25; i++) deck.process({ ...flat, ...still, Machine }, silence, silence, x, y)
    assert.ok(x.every(v => v === 0) && y.every(v => v === 0))
  }
})

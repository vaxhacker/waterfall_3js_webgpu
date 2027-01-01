import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: "export * from './packages/waterfall-core/src/sim/riptide-design'\nexport * from './packages/waterfall-core/src/sim/riptide-processor'",
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const initial = { ...m.riptide.defaults, audioTempo: 120 }
const plain = {
  ...initial, audioRipAMode: 0, audioRipBMode: 0, audioRipCMode: 0, audioRipFlatten: 0,
  audioRipCircuit: 0, audioRipThreshold: 0, audioRipPreamp: 0, audioRipShape: 0,
  audioRipMix: 100, audioRipTrim: 0, audioRipLimiter: 0,
}
const peak = x => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0)
const tone = (cycles = 1 / 64, level = .25, length = 4096) =>
  Float32Array.from({ length }, (_, i) => level * Math.sin(2 * Math.PI * cycles * i))
function part(x, cycles = 1 / 64, count = 2048) {
  let a = 0, b = 0
  for (let i = x.length - count; i < x.length; i++) {
    a += x[i] * Math.cos(2 * Math.PI * cycles * i)
    b += x[i] * Math.sin(2 * Math.PI * cycles * i)
  }
  return 2 * Math.hypot(a, b) / count
}
function render(unit, left, right, stride = 128) {
  const l = new Float32Array(left.length), r = new Float32Array(left.length)
  for (let i = 0; i < left.length; i += stride) {
    const end = i + stride
    unit.process(0, left.subarray(i, end), right?.subarray(i, end), l.subarray(i, end), r.subarray(i, end))
  }
  return [l, r]
}
const run = (s, x = tone(), rate = 48000) => render(m.makeRiptide(rate, s), x)[0]

test('RIPTIDE programs fill every control except bypass and stay in range', () => {
  for (const [name, patch] of Object.entries(m.riptidePresets)) {
    assert.deepEqual(Object.keys(patch), m.riptideFields.filter(key => key !== 'audioRipBypass'), name)
    for (const [key, value] of Object.entries(patch)) {
      const [, min, max] = m.riptide.controls[key]
      assert.ok(value >= min && value <= max, name + ' ' + key)
    }
  }
  for (const [key, options] of Object.entries(m.riptideOptions)) {
    assert.equal(options.length, 1 + m.riptide.controls[key][2], key)
  }
})

test('RIPTIDE keeps more of the level step in Narrow spark than in Parallel bite', () => {
  // A 24 dB step into both filter bands, followed by a single full-scale hit.
  const probe = (mid, edge) => {
    const input = tone(mid / 48000, .4, 4608)
    const top = tone(edge / 48000, .31, input.length)
    for (let i = 0; i < 4096; i++) input[i] = (input[i] + top[i]) * (i < 2048 ? 1 / 16 : 1)
    input.fill(0, 4096)
    input[4224] = 1
    return input
  }
  const left = probe(468.75, 3375), right = probe(375, 6000)
  for (const [name, min, max] of [['Narrow spark', 8, 32], ['Parallel bite', 1, 5]]) {
    const frame = { ...initial, ...m.riptidePresets[name] }
    for (const y of render(m.makeRiptide(48000, frame), left, right)) {
      assert.ok(peak(y) < .89, name)
      const quiet = peak(y.subarray(1024, 2048)), loud = peak(y.subarray(3072, 4096))
      assert.ok(quiet > .001 && loud > .1, name)
      assert.ok(loud / quiet > min && loud / quiet < max, name + ' ' + loud / quiet)
    }
  }
})

test('all nine routes have one shared bend and preserve the wiring for every combination of Off', () => {
  // On its center frequency, each band-pass passes the fundamental at
  // unity with zero phase shift. Use distinct branch levels and predict
  // the fundamental of the sum after one nonlinear operation.
  const plans = ['ABC//', 'A/BC/', 'AB/C/', '/ABC/', 'BC//A', '/BC/A', 'B/C/A', 'B//AC', '/C/AB']
  const input = tone()
  for (const [audioRipRoute, plan] of plans.entries()) {
    const [before, after, side] = plan.split('/')
    for (let mask = 0; mask < 8; mask++) {
      const frame = { ...plain, audioRipRoute, audioRipPreamp: 20 }
      const levels = {}
      for (const [i, key] of [...'ABC'].entries()) {
        const on = mask & (1 << i), dB = -6 * (i + 1)
        frame[`audioRip${key}Mode`] = on ? 2 : 0
        frame[`audioRip${key}Hz`] = 750
        frame[`audioRip${key}Level`] = dB
        levels[key] = on ? 10 ** (dB / 20) : 0
      }
      const sum = ids => [...ids].reduce((v, id) => v + levels[id], 0)
      const pre = sum(before) || 1, post = sum(after) || 1
      const expected = part(input.map(x => Math.tanh(10 * pre * x) * post + sum(side) * x))
      const actual = part(run(frame, input))
      assert.ok(Math.abs(expected - actual) < .001, `${plan} ${mask} expected ${expected} got ${actual}`)
    }
  }
  const muted = { ...plain, audioRipBMode: 2, audioRipBLevel: -60 }
  assert.equal(peak(run(muted)), 0)
  assert.ok(peak(run({ ...muted, audioRipBMode: 0 })) > .2)
})

test('band and notch widths grow together, and their sum restores the full band', () => {
  const frame = { ...plain, audioRipRoute: 0, audioRipAHz: 1500, audioRipAMode: 2 }
  const band = (mode, width) => part(run({ ...frame, audioRipAMode: mode, audioRipAWidth: width }))
  assert.ok(band(2, 100) > 5 * band(2, 0))
  assert.ok(band(4, 100) < .6 * band(4, 0))
  const together = run({ ...frame, audioRipBHz: 1500, audioRipBMode: 4, audioRipBWidth: frame.audioRipAWidth })
  assert.ok(Math.abs(part(together) - part(run(plain))) < 1e-6)
  assert.ok(band(1, 0) > 3 * band(3, 0))
  assert.ok(band(1, 100) > band(1, 0))
})

test('each curve changes with Shape, biased clipping adds even harmonics and Germanium colors the default', () => {
  const signatures = new Set()
  for (let curve = 0; curve < 6; curve++) {
    const bend = (x, shape) => m.riptideBend(curve, x, shape)
    assert.equal(bend(0, .5), 0)
    assert.notEqual(bend(.4, 0), bend(.4, 1))
    if (curve !== 4) assert.equal(bend(-.4, .5), -bend(.4, .5))
    signatures.add(bend(.4, .5))
  }
  assert.equal(signatures.size, 6)
  assert.ok(m.riptideBend(2, .99, 1) < 1)
  assert.equal(m.riptideBend(2, 1, 1), 1)
  const frame = { ...plain, audioRipPreamp: 18, audioRipShape: 60 }
  const even = s => part(run(s), 2 / 64)
  assert.ok(even(frame) < .001)
  assert.ok(even({ ...frame, audioRipCurve: 4 }) > .05)
  assert.equal(m.riptideOptions.audioRipCircuit[initial.audioRipCircuit], 'Germanium')
  const germanium = run(initial), clean = run({ ...initial, audioRipCircuit: 0 })
  assert.ok(part(germanium, 3 / 64) > .003)
  assert.ok(peak(germanium.map((v, i) => v - clean[i])) > .025)
})

test('4× and 2× processing suppress the folded third harmonic without losing the fundamental', () => {
  const input = tone(7 / 32)
  const direct = input.map(x => Math.tanh(10 * x))
  const fold = 1 - 3 * 7 / 32
  assert.ok(part(direct, fold) > .1)
  // Require 60 dB rejection at the folded third for this drive and tone.
  for (const rate of [44100, 48000, 96000]) {
    const filtered = run({ ...plain, audioRipPreamp: 20 }, input, rate)
    assert.ok(part(filtered, fold) < .001 * part(direct, fold))
    assert.ok(Math.abs(part(filtered, 7 / 32) - part(direct, 7 / 32)) < .005)
  }
})

test('linked Flatten and post-trim limiter keep the stereo ratio and release after a hot step', () => {
  // Keep A on a parallel wire, silence the driven path with B.
  const frame = { ...plain, audioRipAMode: 1, audioRipAHz: 6500, audioRipBMode: 2, audioRipBLevel: -60,
    audioRipFlatten: 80, audioRipTrim: 12, audioRipLimiter: 1, audioRipCeiling: -12 }
  const x = tone(1 / 64, .9)
  const dryHeavy = run({ ...frame, audioRipMix: 1 }, x)
  assert.ok(Math.abs(peak(dryHeavy) - 10 ** (-12 / 20)) < 1e-6)
  const device = m.makeRiptide(48000, frame)
  const [l, r] = render(device, x, x.map(v => -.25 * v))
  assert.ok(Math.abs(peak(l) - 10 ** (-12 / 20)) < 1e-6)
  assert.ok(peak(l.map((v, i) => v + 4 * r[i])) < 1e-6)
  assert.ok(device.meter[4] > 8 && device.meter[5] > 6)
  render(device, new Float32Array(48000))
  assert.ok(device.meter[4] < .2 && device.meter[5] < .2)
  device.update({ ...frame, audioRipMakeup: 1 })
  const small = tone(1 / 64, .005, 48000)
  render(device, small)
  assert.ok(device.meter[6] > 3 && device.meter[6] <= 9)
})

test('dry endpoints are exact and active paths stay independent of the render quantum and other ear', () => {
  const input = tone(3 / 128, .9, 2431), silence = new Float32Array(input.length)
  for (const bypass of [{ audioRipMix: 0 }, { audioRipBypass: 1 }]) {
    const frame = { ...initial, audioRipTrim: -60, audioRipCeiling: -24, ...bypass }
    assert.deepEqual(run(frame, input), input)
  }
  const d = m.makeRiptide(48000, initial)
  const [output, quiet] = render(d, input, silence, 53)
  assert.equal(peak(quiet), 0)
  assert.ok(d.meter[0] > 0 && d.meter[1] > 0 && d.meter[2] > .01 && d.meter[3] === 0)
  assert.deepEqual(output, run(initial, input))
  assert.equal(peak(run(initial, silence)), 0)
})

test('extreme tuning, invalid input samples and rapid topology changes recover at multiple rates', () => {
  for (const rate of [8000, 44100, 96000, 192000]) {
    const unit = m.makeRiptide(rate, initial)
    const x = tone(.15, 4, 127)
    x.set([Infinity, NaN, -Infinity])
    for (let i = 0; i < 42; i++) {
      unit.update({ ...initial, audioRipRoute: i % 9, audioRipCurve: i % 6, audioRipCircuit: i % 5,
        audioRipAMode: i % 5, audioRipAWidth: 100, audioRipBWidth: 0, audioRipCHz: i % 2 ? 20 : 20000,
        audioRipALevel: 12, audioRipBLevel: 12, audioRipCLevel: 12, audioRipPreamp: 48,
        audioRipThreshold: -48, audioRipTrim: 12, audioRipCeiling: -9 })
      const [l, r] = render(unit, x)
      assert.ok(peak(l) <= .355 && peak(r) <= .355 && unit.meter.every(Number.isFinite))
    }
    unit.update(initial)
    const [tail] = render(unit, new Float32Array(Math.round(rate * .4)))
    assert.ok(peak(tail.subarray(-128)) < 1e-4)
    assert.ok(peak(render(unit, x)[0]) > .001)
  }
})

test('the optional circuits change the waveform only inside the driven branch', () => {
  const x = tone(1 / 64, .65, 1024)
  const difference = (a, b) => peak(a.map((v, i) => v - b[i]))
  const tape = { ...plain, audioRipCircuit: 1, audioRipStock: 1, audioRipFlux: 60 }
  const ferric = run(tape, x)
  for (const option of [{ audioRipStock: 2 }, { audioRipBias: -75 }, { audioRipFlux: 0 }]) {
    assert.ok(difference(ferric, run({ ...tape, ...option }, x)) > 1e-4)
    assert.deepEqual(run({ ...plain, ...option }, x), run(plain, x))
  }
  const valve = { ...plain, audioRipValve: 1, audioRipGrid: 24 }
  assert.ok(difference(run(valve, x), run({ ...valve, audioRipValve: 2 }, x)) > .01)
  const side = { audioRipAMode: 1, audioRipBMode: 2, audioRipBLevel: -60 }
  assert.deepEqual(run({ ...tape, ...side }, x), run({ ...valve, ...side }, x))
})

test('minified worklet compensates Master and reports real valve and tape states on demand', () => {
  let Processor
  runInNewContext(m.riptideSource('riptide-test'), {
    sampleRate: 48000, currentTime: 0, Math, Number, Float32Array, Float64Array,
    AudioWorkletProcessor: class { port = { postMessage: value => { this.report = structuredClone(value) } } },
    registerProcessor(name, type) {
      assert.equal(name, 'riptide-test')
      Processor = type
    },
  })
  const settings = { ...plain, audioRipCircuit: 1, audioRipStock: 1, audioRipFlux: 60, audioRipValve: 1, audioRipGrid: 24 }
  const node = new Processor({ processorOptions: { ...settings, loudness: .25 } })
  const input = tone(1 / 64, .6, 1024)
  const [ref] = render(m.makeRiptide(48000, settings), input)
  const silence = new Float32Array(1024), l = silence.slice(), r = silence.slice()
  assert.equal(node.process([[input.map(x => x / 4), silence]], [[l, r]]), true)
  assert.deepEqual(l, ref.map(x => x / 4))
  assert.ok(peak(l) > .001)
  assert.equal(peak(r), 0)
  node.port.onmessage({ data: 'read' })
  const { valves, values } = node.report
  assert.equal(values.length, m.riptideReadings)
  assert.ok(Math.abs(values[7]) > 1e-6 && values[8] === 0)
  assert.ok(valves[0] === 1 && valves[1] > .01 && valves[2] > 100 && valves[2] <= 275)
  node.port.onmessage({ data: 'close' })
  assert.equal(node.process([[]], [[l, r]]), false)
})

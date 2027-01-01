import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './src/audio/dynamic-eq'
    export { masterCoefficients, sectionCoefficients } from './src/audio/mastering'
    export { bandTable } from './src/sim/moving-path'
    export { autoThreshold, eqDelay, eqPlan, filterChoices, movingFields, movingSections, outputEQDefaults } from './src/sim/equalizer'
  ` },
  bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
})
const {
  autoThreshold, dynamicKernel, dynamicProcessor, dynamicSource, bandTable, eqDelay, eqPlan, filterChoices,
  masterCoefficients, movingFields, movingSections, outputEQDefaults, prepareEQ, sectionCoefficients, sectionTerms,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000
const db = ratio => 20 * Math.log10(ratio)
const close = (actual, expected, tolerance, label = '') =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label} ${actual} should be within ${tolerance} of ${expected}`)
const shapeOf = label => filterChoices.findIndex(([name]) => name === label)

/** One moving band on slot C, described by its dials. */
const scene = patch => ({ ...outputEQDefaults, audioEqEngine: 5, audioEqCHz: 1000, audioEqCQ: 1, audioEqCRange: -12, ...patch })
function setup(patch) {
  const plan = eqPlan('audio', scene(patch))
  const lane = bands => bands.map(band => ({
    ...band,
    table: bandTable(band, plan, rate),
    trigger: sectionTerms(masterCoefficients({ type: 'bandpass', hz: band.hz, q: band.q, gain: 0 }, rate)),
  }))
  return { mode: plan.mode, lanes: [lane(plan.lanes[0].moving), lane(plan.lanes[1].moving)] }
}
const sine = (seconds, hz, amplitude) =>
  Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => amplitude(i / rate) * Math.sin(2 * Math.PI * hz * i / rate))
function render(kernel, input, block = 128) {
  const output = [new Float32Array(input[0].length), new Float32Array(input[0].length)]
  for (let i = 0; i < input[0].length; i += block)
    kernel.process(input.map(x => x.subarray(i, i + block)), output.map(x => x.subarray(i, i + block)))
  return output
}
/** Amplitude of one frequency over a stretch of time, in dB. */
function level(x, hz, from, seconds) {
  const start = Math.round(from * rate), n = Math.round(seconds * hz) / hz * rate
  let re = 0, im = 0
  for (let i = 0; i < n; i++) {
    re += x[start + i] * Math.cos(2 * Math.PI * hz * i / rate)
    im += x[start + i] * Math.sin(2 * Math.PI * hz * i / rate)
  }
  return db(2 * Math.hypot(re, im) / n)
}
const biquad = ([b0, b1, b2, , a1, a2], hz) => {
  const w = 2 * Math.PI * hz / rate
  return 10 * Math.log10(((b0 + b1 * Math.cos(w) + b2 * Math.cos(2 * w)) ** 2 + (b1 * Math.sin(w) + b2 * Math.sin(2 * w)) ** 2) /
    ((1 + a1 * Math.cos(w) + a2 * Math.cos(2 * w)) ** 2 + (a1 * Math.sin(w) + a2 * Math.sin(2 * w)) ** 2))
}

test('a section keeps its response when it is rewritten for a moving gain', () => {
  for (const type of ['peaking', 'lowshelf', 'highshelf']) for (const hz of [30, 1000, 15000]) for (const gain of [-24, 6, 24]) {
    const section = masterCoefficients({ type, hz, q: 1, gain }, rate)
    const [g, k, direct, mid, low] = sectionTerms(section)
    // Run it as the audio thread does and compare impulse responses.
    let a = 0, b = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0
    for (let i = 0; i < 400; i++) {
      const x = i ? 0 : 1
      const m = (a + g * (x - b)) / (1 + g * (g + k)), l = b + g * m
      a = 2 * m - a
      b = 2 * l - b
      const y = section[0] * x + section[1] * x1 + section[2] * x2 - section[4] * y1 - section[5] * y2
      x2 = x1; x1 = x; y2 = y1; y1 = y
      close(direct * x + mid * m + low * l, y, 1e-9, type)
    }
  }
})

test('at rest a moving band adds nothing, for every shape, slope and engine', () => {
  // The still EQ has already played it. What is left over must cancel, or
  // Range would change the sound of a band that never opens.
  const shapes = filterChoices.flatMap(([label, type], i) => type === 'peaking' || type.endsWith('shelf') ? [[label, i]] : [])
  let state = 5
  const x = Float32Array.from({ length: 4096 }, () => {
    state = Math.imul(state, 48271) % 2147483647
    return state / 2 ** 31 * .1
  })
  for (const [label, shape] of shapes) for (const [engine, gain, hz, scale] of [[0, 9, 300, 100], [5, -13.1, 5000, 100], [5, 0, 1000, 100], [1, 24, 19000, 100], [6, -24, 40, -50]]) {
    const patch = { audioEqEngine: engine, audioEqCType: shape, audioEqCHz: hz, audioEqCGain: gain, audioEqCThreshold: 0, audioEqScale: scale }
    const plan = eqPlan('audio', scene(patch))
    assert.deepEqual(plan.lanes[0].filters, eqPlan('audio', scene({ ...patch, audioEqCRange: 0 })).lanes[0].filters)
    const [left, right] = render(dynamicKernel(rate, setup(patch)), [x, x])
    let worst = 0
    for (let i = 0; i < x.length; i++) worst = Math.max(worst, Math.abs(left[i] - x[i]))
    assert.ok(worst < 1e-7, [label, engine, gain, hz, worst].join(' '))
    assert.deepEqual(left, right)
  }
})

test('with its movement added a band is the still band at the new gain', () => {
  for (const [label, engine, gain, range, hz] of [['Bell', 5, 6, -12, 1000], ['Bell · 96 dB/oct', 5, 12, -9, 9000], ['High shelf · 24 dB/oct', 1, -3, 12, 6000], ['Low shelf', 0, -6, 6, 300]]) {
    const patch = { audioEqEngine: engine, audioEqCType: shapeOf(label), audioEqCHz: hz, audioEqCGain: gain, audioEqCRange: range, audioEqCThreshold: -60 }
    const kernel = dynamicKernel(rate, setup(patch)), [band] = eqPlan('audio', scene(patch)).lanes[0].moving
    const at = (db, probe) => db ? movingSections(band, db).reduce((sum, p) => sum + biquad(sectionCoefficients(p, rate, engine), probe), 0) : 0
    // A tone where the band listens opens it. A faint one beside it is measured.
    const listen = label.startsWith('High') ? 2 * hz : label.startsWith('Low') ? hz / 2 : hz
    for (const probe of [hz * .7, hz * 1.3]) {
      const loud = sine(1, listen, () => .3), x = sine(1, probe, () => .001).map((v, i) => v + loud[i]), [y] = render(kernel, [x, x])
      const moved = kernel.read()[0][0]
      assert.ok(Math.abs(moved) > .8 * Math.abs(range), label + ' ' + moved)
      close(level(y, probe, .8, .1) + 60, at(gain + moved, probe) - at(gain, probe), .15, label + ' ' + probe)
    }
  }
})

test('a loud band moves by its range, through a knee, and a quiet one stays', () => {
  const run = (amplitude, patch) => {
    const kernel = dynamicKernel(rate, setup({ audioEqCThreshold: -30, ...patch }))
    const x = sine(1.2, 1000, () => 10 ** (amplitude / 20)), [y] = render(kernel, [x, x])
    return [level(y, 1000, 1, .1) - amplitude, kernel.read()[0]]
  }
  // 6 dB over the threshold a 3:1 band wants 4 dB. Easing toward 12 dB leaves 3.4.
  const eased = over => -12 * (1 - Math.exp(-2 * over / 36))
  for (const over of [6, 12, 24]) close(run(-30 + over, {})[0], eased(over), .25, 'over ' + over)
  close(run(-30, {})[0], eased(.75), .1, 'at the threshold')
  close(run(-40, {})[0], 0, .02, 'below')
  // It can move up as well, from any resting gain.
  close(run(-6, { audioEqCRange: 12, audioEqCGain: 3 })[0], -eased(24), .25, 'up')
  const [, [moved, heard, threshold]] = run(-6, {})
  close(moved, eased(24), .2)
  close(heard, -6, .1)
  assert.equal(threshold, -30)
})

test('a firm band bends through the knee and stops at its range on both sides', () => {
  const measure = (range, gain = 0) => {
    const settings = setup({ audioEqCThreshold: -30, audioEqCRange: range, audioEqCGain: gain, audioEqCFirm: 1 })
    assert.equal(settings.lanes[0][0].firm, true)
    return over => {
      const kernel = dynamicKernel(rate, settings)
      const x = sine(.5, 1000, () => 10 ** ((over - 30) / 20))
      const [y] = render(kernel, [x, x])
      return level(y, 1000, .35, .1) + 30 - over
    }
  }
  for (const range of [-12, 12, -24]) {
    const gain = measure(range), width = 3.94 + .04666 * range ** 2
    const sign = Math.sign(range)
    close(gain(-width / 2), 0, .02, 'lower edge')
    close(gain(0), sign * width / 8, .02, 'at threshold')
    close(gain(width / 2), sign * width / 2, .02, 'upper edge')
    close(gain(Math.abs(range) - 1), range - sign, .02, 'one dB to go')
    close(gain(28), range, .02, 'at the stop')
  }
  close(measure(30, 24)(24), 6, .02, 'only 6 dB left to boost')
})

test('Firm leaves Auto alone and keeps the envelope when a manual range changes direction', () => {
  const x = sine(.5, 1000, t => t < .12 ? .01 : .4)
  const auto = setup({ audioEqCThreshold: autoThreshold })
  const before = render(dynamicKernel(rate, auto), [x, x])
  assert.deepEqual(setup({ audioEqCFirm: 1, audioEqCThreshold: autoThreshold }), auto)
  // Even a host that sends the flag unconditionally must leave Auto alone.
  auto.lanes[0][0].firm = true
  assert.deepEqual(render(dynamicKernel(rate, auto), [x, x]), before)
  const manual = setup({ audioEqCThreshold: -30 })
  const kernel = dynamicKernel(rate, manual)
  render(kernel, [x, x])
  const moved = kernel.read()[0][0]
  assert.ok(moved < -6)
  const change = range => {
    const next = setup({ audioEqCThreshold: -30, audioEqCRange: range, audioEqCFirm: 1 })
    kernel.update(next)
    close(kernel.read()[0][0], moved, 1e-9)
  }
  change(-24)
  change(6)
  const held = sine(2, 1000, () => .4)
  const [y] = render(kernel, [held, held], 63)
  assert.ok(y.every(Number.isFinite))
  close(level(y, 1000, 1.9, .09) - db(.4), 6, .02)
})

test('gain and range together stay within 30 dB', () => {
  for (const [gain, range, end] of [[24, 30, 6], [-24, -30, -6], [24, -30, -30]]) {
    const kernel = dynamicKernel(rate, setup({ audioEqCGain: gain, audioEqCRange: range, audioEqCThreshold: -90 }))
    const x = sine(1, 1000, () => .2), [y] = render(kernel, [x, x])
    // 76 dB over the threshold the ease is complete to within a hair.
    const moved = level(y, 1000, .8, .1) - db(.2)
    close(moved, end, 6, [gain, range].join(' '))
    assert.ok(Math.abs(gain + moved) <= 30.05)
  }
})

test('attack and release follow their dials and the band', () => {
  const plan = patch => eqPlan('audio', scene(patch)).lanes[0].moving[0]
  close(plan({ audioEqCHz: 100 }).attack, .015, 1e-9)
  close(plan({ audioEqCHz: 100 }).release, .1, 1e-9)
  close(plan({ audioEqCHz: 100, audioEqCAttack: 75, audioEqCRelease: 25 }).attack, .03, 1e-9)
  close(plan({ audioEqCHz: 100, audioEqCAttack: 75, audioEqCRelease: 25 }).release, .05, 1e-9)
  // A burst of loud sound, then quiet at the same frequency.
  const timed = (attack, release) => {
    const kernel = dynamicKernel(rate, setup({ audioEqCHz: 2000, audioEqCThreshold: -40, audioEqCAttack: attack, audioEqCRelease: release }))
    const moves = [], block = 48, x = sine(2, 2000, t => t < 1 ? .5 : .002), out = [new Float32Array(block), new Float32Array(block)]
    for (let i = 0; i < x.length; i += block) {
      kernel.process([x.subarray(i, i + block)], out)
      moves.push(kernel.read()[0][0])
    }
    const full = moves[999]
    const reached = moves.findIndex(v => v < full * .632), back = moves.findIndex((v, i) => i > 1000 && v > full * .368) - 1000
    return [reached, back, full]
  }
  const [fast, soon, full] = timed(0, 0), [slow, late] = timed(100, 100)
  assert.ok(full < -8, 'moves ' + full)
  assert.ok(slow > 2.5 * fast, [fast, slow].join(' '))
  assert.ok(late > 4 * soon, [soon, late].join(' '))
})

test('a jump in level bends the gain and never clicks', () => {
  // Everything a moving gain adds lies near the tone. Listen far away from it.
  const x = sine(1.5, 200, t => t > .5 && t < 1 ? .7 : .05)
  const residue = patch => {
    const [y] = render(dynamicKernel(rate, setup({ audioEqCHz: 200, ...patch })), [x, x])
    let peak = 0
    for (let i = 4; i < y.length; i++) {
      const edge = Math.abs(i / rate - .5) < .01 || Math.abs(i / rate - 1) < .01
      if (!edge) peak = Math.max(peak, Math.abs(y[i] - 4 * y[i - 1] + 6 * y[i - 2] - 4 * y[i - 3] + y[i - 4]))
    }
    return peak
  }
  const still = residue({ audioEqCThreshold: 0, audioEqCRange: -.1 }), moving = residue({ audioEqCThreshold: -40, audioEqCRange: -24 })
  assert.ok(moving < still + 1e-5, [still, moving].join(' '))
})

test('a dragged dial glides, and the envelope carries on', () => {
  const first = setup({ audioEqCThreshold: -30 }), kernel = dynamicKernel(rate, first)
  const x = sine(1, 1000, () => .3), y = new Float32Array(x.length)
  let before
  for (let i = 0, step = 0; i < x.length; i += 128, step++) {
    if (step === 200) before = kernel.read()[0][0]
    // A new frequency brings a new table, a new gain only a new target.
    if (step >= 200 && step < 230) kernel.update(setup({ audioEqCThreshold: -30, audioEqCHz: 1000 + (step - 199) * 10, audioEqCGain: (step - 199) / 10 }))
    if (step === 200) close(kernel.read()[0][0], before, 1e-9, 'an edit must not restart the envelope')
    kernel.process([x.subarray(i, i + 128)], [y.subarray(i, i + 128)])
  }
  let peak = 0
  for (let i = 1000; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i] - 2 * Math.cos(2 * Math.PI * 1000 / rate) * y[i - 1] + y[i - 2]))
  assert.ok(peak < 2e-3, 'step ' + peak)
  assert.throws(() => kernel.update(setup({ audioEqMode: 1 })), RangeError)
  // Without a Range it lets go of the sound in 50 ms.
  kernel.update(setup({ audioEqCRange: 0 }))
  const [rest] = render(kernel, [x, x])
  for (let i = rate / 20; i < x.length; i++) assert.equal(rest[i], x[i])
  assert.deepEqual(kernel.read(), [undefined])
  assert.throws(() => kernel.update({ mode: 0, lanes: [[{ ...first.lanes[0][0], table: undefined }], []] }), RangeError)
})

test('Stereo links both ears, Mid/Side and Left/Right keep their lanes apart', () => {
  const loud = sine(.8, 1000, () => .5), quiet = sine(.8, 1000, () => .005)
  const [left, right] = render(dynamicKernel(rate, setup({ audioEqCThreshold: -40 })), [loud, quiet])
  const drop = level(left, 1000, .6, .1) - db(.5)
  assert.ok(drop < -8)
  close(level(right, 1000, .6, .1) - db(.005), drop, 1e-3)

  const apart = { audioEqMode: 2, audioEqCThreshold: -40, audioEqSideCHz: 1000, audioEqSideCRange: -12, audioEqSideCThreshold: -40 }
  const lanes = render(dynamicKernel(rate, setup(apart)), [loud, quiet])
  close(level(lanes[0], 1000, .6, .1) - db(.5), drop, .01)
  close(level(lanes[1], 1000, .6, .1) - db(.005), 0, .02)

  // The output holds Mid and Side. The graph behind it decodes them.
  const [mid, side] = render(dynamicKernel(rate, setup({ ...apart, audioEqMode: 1, audioEqCRange: 0 })), [loud, quiet])
  for (let i = 0; i < 500; i++) close(mid[i], (loud[i] + quiet[i]) / 2, 1e-7)
  assert.ok(level(side, 1000, .6, .1) - db(.2475) < -8)
})

test('the threshold can follow the level, and silence costs nothing', () => {
  const kernel = dynamicKernel(rate, setup({ audioEqCThreshold: autoThreshold }))
  // A steady tone becomes the norm. A burst of 15 dB more stands out.
  const x = sine(4, 1000, t => t > 3 && t < 3.2 ? .25 : .25 / 10 ** .75), [y] = render(kernel, [x, x])
  assert.ok(Math.abs(level(y, 1000, 2.8, .1) - db(.25) + 15) < .5, 'steady ' + (level(y, 1000, 2.8, .1) - db(.25) + 15))
  assert.ok(level(y, 1000, 3.1, .05) - db(.25) < -4, 'burst ' + (level(y, 1000, 3.1, .05) - db(.25)))
  const silence = new Float32Array(rate * 4)
  const [tail] = render(kernel, [silence, silence])
  assert.ok(tail.subarray(rate * 3).every(v => v === 0))
  const [moved, heard] = kernel.read()[0]
  assert.equal(Math.abs(moved), 0)
  assert.ok(heard <= -300)
  // Broken input cannot get stuck in the filter.
  const broken = Float32Array.from({ length: 256 }, (_, i) => i % 3 ? .1 : i % 2 ? NaN : Infinity)
  for (const v of render(kernel, [broken, broken])[0]) assert.ok(Number.isFinite(v))
})

test('Range at zero leaves the plan of an EQ as it was', () => {
  const plain = patch => eqPlan('audio', { ...outputEQDefaults, audioEqCGain: 5, audioEqFGain: -3, ...patch })
  for (const engine of [0, 1, 3, 5, 9]) {
    const off = plain({ audioEqEngine: engine }), dormant = plain({ audioEqEngine: engine,
      audioEqCThreshold: -40, audioEqCAttack: 2, audioEqCRelease: 90, audioEqCSpectral: 1 })
    assert.deepEqual(dormant, off)
    assert.equal(off.lanes[0].moving.length + off.lanes[0].spectral.length, 0)
  }
  assert.deepEqual([...movingFields], ['Range', 'Threshold', 'Attack', 'Release', 'Spectral', 'Firm'])
  // A moving band keeps its still filter. A cut or notch has no gain to move.
  const moving = plain({ audioEqCRange: 6 })
  assert.deepEqual(moving.lanes[0].filters, plain({}).lanes[0].filters)
  assert.equal(plain({ audioEqCType: shapeOf('Notch'), audioEqCRange: 6 }).lanes[0].moving.length, 0)
  assert.equal(eqDelay(moving, rate), 0)
  assert.ok(eqDelay(plain({ audioEqCRange: 6, audioEqCSpectral: 1 }), rate) > 0)
})

test('the worklet runs from its own source and reports only while watched', async () => {
  let Processor
  const sent = [], scope = {
    sampleRate: rate, currentTime: 0, Math, Float64Array, Float32Array, Number, RangeError, Infinity, NaN,
    AudioWorkletProcessor: class { port = { postMessage: v => sent.push(v) } },
    registerProcessor(name, value) { assert.equal(name, dynamicProcessor); Processor = value },
  }
  runInNewContext(dynamicSource(), scope)
  const patch = { audioEqCThreshold: -30 }, eqModule = await prepareEQ()
  const missing = () => new Processor({ processorOptions: { setup: setup(patch) } })
  assert.throws(missing, /Dynamic EQ WebAssembly module missing/)
  const node = new Processor({ processorOptions: { setup: setup(patch), eqModule } })
  assert.throws(missing, /Dynamic EQ WebAssembly module missing/, 'a warmed scope still requires the module')
  // A valid Wasm header alone is not an EQ, even after a real one started.
  const empty = await WebAssembly.compile(Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0))
  const another = module => new Processor({ processorOptions: { setup: setup(patch), eqModule: module } })
  assert.throws(() => another(empty), /Dynamic EQ WebAssembly module incompatible/)
  assert.doesNotThrow(() => another(structuredClone(eqModule)))
  const kernel = dynamicKernel(rate, setup(patch)), x = sine(.1, 1000, () => .4)
  const [expected] = render(kernel, [x, x]), y = [new Float32Array(x.length), new Float32Array(x.length)]
  for (let i = 0; i < x.length; i += 128) {
    if (i === 1280) node.port.onmessage({ data: true })
    assert.equal(node.process([[x.subarray(i, i + 128), x.subarray(i, i + 128)]], [y.map(c => c.subarray(i, i + 128))]), true)
    if (i < 1280) assert.equal(sent.length, 0)
  }
  assert.deepEqual(y[0], expected)
  assert.equal(sent.length, 1)
  node.port.onmessage({ data: 'close' })
  assert.equal(node.process([[]], [y]), false)
})

test('settings that arrive before the first sound leave no trace of the old ones', () => {
  // Moving far away and back in one step also covers the blend between two curves.
  const early = dynamicKernel(rate, setup({ audioEqCThreshold: 0, audioEqCGain: 18, audioEqCHz: 300 }))
  const wanted = setup({ audioEqCThreshold: 0, audioEqCGain: -6, audioEqCHz: 4000 })
  early.update(wanted)
  const x = Float32Array.from({ length: 2048 }, (_, i) => i % 500 ? 0 : .1)
  assert.deepEqual(render(early, [x, x]), render(dynamicKernel(rate, wanted), [x, x]))
})

test('dragging the frequency of a sharp band never reads louder than the sound', () => {
  // An old filter's energy in a new one read as +25 dBFS and slammed the band shut.
  for (const [from, to] of [[{ audioEqCHz: 1000, audioEqCQ: 20 }, { audioEqCHz: 9000, audioEqCQ: .3 }],
    [{ audioEqCHz: 60, audioEqCQ: 20 }, { audioEqCHz: 6000, audioEqCQ: 1 }], [{ audioEqCHz: 9000, audioEqCQ: .3 }, { audioEqCHz: 60, audioEqCQ: 20 }]]) {
    const kernel = dynamicKernel(rate, setup({ ...from, audioEqCThreshold: -30 }))
    const x = sine(1, from.audioEqCHz, () => .5)
    render(kernel, [x.subarray(0, rate / 2), x.subarray(0, rate / 2)])
    kernel.update(setup({ ...to, audioEqCThreshold: -30 }))
    let loudest = -300
    for (let i = rate / 2; i < rate; i += 128) {
      render(kernel, [x.subarray(i, i + 128), x.subarray(i, i + 128)])
      loudest = Math.max(loudest, kernel.read()[0][1])
    }
    assert.ok(loudest < db(.5) + 3, JSON.stringify([from, to]) + ' reads ' + loudest.toFixed(1) + ' dBFS')
  }
})

test('a band does not learn from its own ringing', () => {
  // 20 Hz at Q 20 rings for seconds after the sound has stopped, at Q 1 for a tenth of one.
  for (const [hz, q] of [[20, 20], [20, 1], [1000, 1], [5000, 4]]) {
    const kernel = dynamicKernel(rate, setup({ audioEqCHz: hz, audioEqCQ: q, audioEqCThreshold: autoThreshold }))
    const tone = sine(3, hz, () => .1)
    render(kernel, [tone, tone])
    const learned = kernel.read()[0][2]
    // Something too soft to hear, far away, keeps the band awake.
    const rest = sine(1.5, 300, () => 1e-6)
    render(kernel, [rest, rest])
    assert.ok(Math.abs(kernel.read()[0][2] - learned) < .5, [hz, q].join(' Q') + ': ' + learned + ' became ' + kernel.read()[0][2])
  }
})

/** A row of numbers that looks random and is the same on every run. */
function dice(seed) {
  const next = () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    return seed / 2 ** 32
  }
  return { next, pick: list => list[Math.floor(next() * list.length)] }
}
const gains = filterChoices.flatMap(([, type], i) => type === 'peaking' || type.endsWith('shelf') ? [i] : [])
/** One moving band at any mix rate, without the plan around it. */
function band(fs, { shape, hz, q, gain, range, scale = 1, threshold, engine = 5, doubled = false, adaptive = true }) {
  const type = filterChoices[shape][1], listens = type === 'peaking' ? 'bandpass' : type === 'lowshelf' ? 'lowpass' : 'highpass'
  const far = Math.max(-30, Math.min(30, gain + range)) * scale, rest = gain * scale, shapeOnly = { shape, type, hz, q, adaptive, mastering: true }
  const table = bandTable(shapeOnly, { engine, oversample: doubled }, fs, Math.min(rest, far), Math.max(rest, far))
  const trigger = sectionTerms(masterCoefficients({ type: listens, hz: Math.min(hz, .49 * fs), q: type === 'peaking' ? q : Math.SQRT1_2, gain: 0 }, fs))
  return { mode: 0, lanes: [[{ table, trigger, hz, gain, range, scale, threshold, attack: .002, release: .05 }], []] }
}

test('without movement not one sample changes, however the dials turn', () => {
  const { next, pick } = dice(3), size = 128
  // The first two once grew without end, one between two rows of its table and one in a blend.
  const turns = [
    [32000, { shape: shapeOf('Bell · 24 dB/oct'), hz: 15900, q: 10, gain: 18.8 }],
    [48000, { shape: 0, hz: 1000, q: .05, gain: -24 }, { shape: 0, hz: 20000, q: .05, gain: -24 }],
    [48000, { shape: 1, hz: 20, q: 1, gain: -24 }, { shape: 1, hz: 20, q: 1, gain: 24 }, { shape: 1, hz: 20, q: 1, gain: 24, scale: 0 }, { shape: 1, hz: 20, q: 1, gain: 24, scale: -1 }],
    ...Array.from({ length: 30 }, () => {
      const shape = pick(gains), engine = pick([0, 1, 5]), doubled = engine === 1 && next() < .5
      return [pick([32000, 44100, 48000, 96000]), ...Array.from({ length: 8 }, () =>
        ({ shape, engine, doubled, hz: 20 * 1000 ** next(), q: .05 * 400 ** next(), gain: 48 * next() - 24, scale: pick([1, 1, -1, .3]) }))]
    }),
  ]
  for (const [fs, ...list] of turns) {
    const quiet = settings => band(fs, { ...settings, range: -.1, threshold: 40 }), kernel = dynamicKernel(fs, quiet(list[0]))
    const x = new Float32Array(size), y = new Float32Array(size)
    for (let block = 0; block < 12 * list.length; block++) {
      if (block && block % 12 === 0) kernel.update(quiet(list[block / 12]))
      for (let i = 0; i < size; i++) x[i] = next() - .5
      kernel.process([x], [y])
      assert.deepEqual(y, x, JSON.stringify([fs, list]))
    }
  }
})

test('a jump to a far frequency or width is never louder than both places', () => {
  // Between two far filters the places and the top gain do not belong together.
  // A cut once came out 18 dB louder than its input when it went up to 20 kHz.
  const steep = shapeOf('Bell · 96 dB/oct'), wide = shapeOf('Bell · 48 dB/oct')
  const peak = list => list.reduce((loudest, v) => Math.max(loudest, Math.abs(v)), 0)
  const cases = [
    [48000, { shape: steep, hz: 5000, q: 1, range: -30, engine: 9 }, { hz: 20000 }],
    [44100, { shape: 0, hz: 10000, q: 1, range: -24, engine: 5 }, { hz: 20000 }],
    [44100, { shape: steep, hz: 2822, q: 3, range: -30, engine: 5 }, { hz: 20000 }],
    [48000, { shape: steep, hz: 12000, q: 20, range: 30, engine: 5 }, { q: .05 }],
    [96000, { shape: wide, hz: 30, q: 20, range: 24, engine: 1 }, { q: .2 }],
  ]
  const { next, pick } = dice(23)
  for (let i = 0; i < 60; i++) cases.push([pick([44100, 48000, 96000]), { shape: pick(gains), hz: 40 * 500 ** next(), q: .1 * 200 ** next(), range: pick([-30, -24, -12, 12, 24]),
    engine: pick([1, 5]), doubled: next() < .4 }, pick([{ hz: 20000 }, { hz: 40 * 500 ** next() }, { q: .05 * 400 ** next() }, { shape: pick(gains) }])])
  for (const [fs, from, to] of cases) {
    const first = { gain: 0, threshold: -90, adaptive: false, doubled: false, ...from }, kernel = dynamicKernel(fs, band(fs, first))
    const length = Math.ceil((.15 + 6 / from.hz) * fs), tones = [from.hz, 45, 1000, 6000]
    const x = Float32Array.from({ length: 2 * length }, (_, n) => tones.reduce((sum, hz) => sum + .05 * Math.sin(2 * Math.PI * hz * n / fs), 0))
    const [before] = render(kernel, [x.subarray(0, length), x.subarray(0, length)])
    kernel.update(band(fs, { ...first, ...to }))
    const [after] = render(kernel, [x.subarray(length), x.subarray(length)])
    const most = Math.max(peak(x), peak(before.subarray(length >> 1)), peak(after.subarray(length >> 1)))
    const over = db(peak(after) / most)
    assert.ok(over < 3, [fs, JSON.stringify(first), JSON.stringify(to), over].join(' '))
  }
})

test('a band moves on in any other shape', () => {
  // A low shelf listens through a low pass, which has no middle term. The edit
  // once divided by it, and the band heard nothing until the next silence.
  const x = Float32Array.from({ length: 2 * rate }, (_, n) => [110, 1000, 7000].reduce((sum, hz) => sum + .1 * Math.sin(2 * Math.PI * hz * n / rate), 0))
  const some = ['Bell', 'Low shelf', 'High shelf', 'Bell · 48 dB/oct', 'Low shelf · 48 dB/oct', 'High shelf · 6 dB/oct'].map(shapeOf)
  for (const a of some) for (const b of some) {
    const form = shape => band(rate, { shape, hz: 1000, q: 1, gain: 0, range: -18, threshold: -50, engine: 1 })
    const kernel = dynamicKernel(rate, form(a)), fresh = dynamicKernel(rate, form(b))
    render(kernel, [x, x])
    kernel.update(form(b))
    render(kernel, [x, x])
    render(fresh, [x, x])
    close(kernel.read()[0][0], fresh.read()[0][0], .05, filterChoices[a][0] + ' to ' + filterChoices[b][0])
  }
})

test('a band that jumps far takes no more movement along than it can have there', () => {
  // The 18 dB of a bell at 8 kHz once arrived in the bass.
  const x = Float32Array.from({ length: rate }, (_, n) => .1 * Math.sin(2 * Math.PI * 100 * n / rate) + .1 * Math.sin(2 * Math.PI * 8000 * n / rate))
  for (const shape of [0, shapeOf('Bell · 96 dB/oct')]) {
    const kernel = dynamicKernel(rate, band(rate, { shape: 0, hz: 8000, q: 1, gain: 0, range: 18, threshold: -60, engine: 1 }))
    const [before] = render(kernel, [x, x])
    kernel.update(band(rate, { shape, hz: 100, q: 1, gain: 0, range: -6, threshold: -60, engine: 1 }))
    const [after] = render(kernel, [x, x]), bass = [0, .02, .04, .06, .08, .1].map(at => level(after, 100, at, .02) - db(.1))
    assert.ok(Math.max(...bass) < level(before, 100, .8, .1) - db(.1) + 1, bass.join(' '))
    assert.ok(kernel.read()[0][0] < -5)
  }
})

test('a new kernel carries on where another one is', () => {
  const loud = sine(1, 1000, t => t < .8 ? .02 : .3), next = sine(.5, 1000, () => .3), patch = { audioEqCThreshold: autoThreshold, audioEqCRange: -18 }
  const one = dynamicKernel(rate, setup(patch))
  render(one, [loud, loud])
  for (const change of [{}, { audioEqEngine: 1 }, { audioEqMode: 1 }, { audioEqCHz: 1050 }]) {
    const two = dynamicKernel(rate, setup({ ...patch, ...change }), one.state()), fresh = dynamicKernel(rate, setup({ ...patch, ...change }))
    const same = dynamicKernel(rate, setup(patch), one.state())
    for (const kernel of [two, fresh, same]) render(kernel, [next, next])
    assert.ok(same.read()[0][0] < -7)
    close(two.read()[0][0], same.read()[0][0], .6, JSON.stringify(change))
    assert.ok(fresh.read()[0][0] > -2, 'on its own it learns the loud level')
  }
})

test('no storm of edits makes a band louder than its gain', () => {
  // Loud noise, a band that moves by up to 30 dB, and a new setting every few milliseconds.
  const { next, pick } = dice(11), size = 64
  for (let run = 0; run < 40; run++) {
    const fs = pick([22050, 44100, 48000, 96000]), shape = pick(gains), engine = pick([0, 1, 5]), doubled = engine === 1 && next() < .6
    const turn = () => band(fs, { shape, engine, doubled, hz: 20 * 1000 ** next(), q: .05 * 400 ** next(), gain: 48 * next() - 24,
      range: 60 * next() - 30, scale: pick([1, 1, -1, .4]), threshold: pick([-90, -40, undefined]) })
    const kernel = dynamicKernel(fs, turn()), x = new Float32Array(size), y = new Float32Array(size)
    let peak = 0
    for (let block = 0; block < 100; block++) {
      if (block % 4 === 3) kernel.update(turn())
      for (let i = 0; i < size; i++) x[i] = next() - .5
      kernel.process([x], [y])
      for (const v of y) peak = Math.max(peak, Math.abs(v))
    }
    assert.ok(db(peak / .5) < 32, [run, fs, filterChoices[shape][0], engine, doubled, db(peak / .5)].join(' '))
  }
})

test('a narrow band that is opened wide does not let go of what it stored', () => {
  // Its store once came out 12 to 16 dB over the sound. The last jump is as far as Q goes.
  for (const label of ['Bell', 'Bell · 24 dB/oct', 'Bell · 96 dB/oct']) for (const [range, q, most] of [[-30, 1, 1], [30, 1, 2], [-30, .05, 6]]) {
    const form = { shape: shapeOf(label), hz: 1000, gain: 0, range, threshold: -90, engine: 1, adaptive: false }
    const kernel = dynamicKernel(rate, band(rate, { ...form, q: 20 })), x = sine(.4, 1000, () => .02)
    const [before] = render(kernel, [x, x])
    kernel.update(band(rate, { ...form, q }))
    const [after] = render(kernel, [x, x]), peak = list => list.reduce((loudest, v) => Math.max(loudest, Math.abs(v)), .02)
    const over = db(peak(after.slice(0, 9600)) / Math.max(peak(before.slice(-2400)), peak(after.slice(-2400))))
    assert.ok(over < most, [label, range, q, over].join(' '))
  }
})

test('every table follows its engine, at its gains and between them', () => {
  // Squared level of a biquad, and of five terms, at one frequency.
  const real = ([b0, b1, b2, a0, a1, a2], f, fs) => {
    const s = Math.sin(Math.PI * f / fs) ** 2, power = (x, y, z) => (x + y + z) ** 2 - 4 * s * (x * y + 4 * x * z + y * z) + 16 * s * s * x * z
    return db(power(b0, b1, b2) / power(a0, a1, a2)) / 2
  }
  const played = ([p, k, z, d, top], f, fs) => {
    const x = Math.tan(Math.PI * f / fs) ** 2
    return db(top * top * ((z * z - x) ** 2 + z * z * d * d * x) / ((p * p - x) ** 2 + p * p * k * k * x)) / 2
  }
  const { next, pick } = dice(5), sharp = shapeOf('Bell · 96 dB/oct')
  const cases = [
    // These once added 26 dB everywhere, cut 20 dB too much, turned a cut into a boost, and missed by 6 dB between two gains.
    [44100, { shape: sharp, hz: 20000, q: 2, engine: 1, doubled: true }],
    [44100, { shape: sharp, hz: 4000, q: .05, engine: 1 }],
    [16000, { shape: 0, hz: 20000, q: 3, engine: 1, doubled: true }],
    [48000, { shape: shapeOf('Low shelf'), hz: 10420, q: .45, engine: 5 }],
    // A sharp pole once hid between the places that a fit looked at, up to 67 dB high.
    [48000, { shape: sharp, hz: 20000, q: 12, engine: 5, doubled: true }],
    [44100, { shape: sharp, hz: 19709, q: 20, engine: 1, doubled: true }],
    [44100, { shape: sharp, hz: 17881, q: 3, engine: 5, doubled: true, adaptive: true }],
    // Between two fits a decibel apart, one section stood 5 dB too low.
    [44100, { shape: sharp, hz: 20000, q: 10, engine: 5 }],
    [32000, { shape: shapeOf('Bell · 48 dB/oct'), hz: 16019, q: 10, engine: 1, doubled: true, adaptive: true }],
    ...Array.from({ length: 80 }, () => {
      const fs = pick([32000, 44100, 48000, 96000])
      return [fs, { shape: pick(gains), hz: Math.min(20000, pick([20 * 1000 ** next(), 20000, .49 * fs, 14000 + 6000 * next()])), q: pick([.05, .5, 3, 20, .05 * 400 ** next()]),
        engine: pick([1, 5]), doubled: next() < .5, adaptive: next() < .3 }]
    }),
  ]
  for (const [fs, { engine, doubled = false, adaptive = false, ...form }] of cases) {
    const shape = { ...form, type: filterChoices[form.shape][1], adaptive, mastering: true }
    const { rows, sections } = bandTable(shape, { engine, oversample: doubled }, fs), row = i => rows.subarray(i * 5 * sections, (i + 1) * 5 * sections)
    for (let i = 0; i < 240; i += 7) {
      if (i === 120) continue
      // Halfway to the next row, but not across 0 dB.
      const middle = row(i).map((v, k) => (v + row(i + 1)[k]) / 2)
      // The filter's own poles and zeros are where it would be wrong.
      const places = [20, 60, 200, 600, 2000, 5000, 7000, 10000, 13000, 15000, form.hz, .98 * form.hz]
      for (let k = 0; k < 5 * sections; k += 5) places.push(fs / Math.PI * Math.atan(row(i)[k]), fs / Math.PI * Math.atan(row(i)[k + 2]))
      for (const f of places) if (f >= 20 && f <= Math.min(20000, .49 * fs)) {
        const total = list => Array.from({ length: sections }, (_, k) => played(list.subarray(5 * k, 5 * k + 5), f, fs)).reduce((x, y) => x + y)
        const wanted = gain => gain ? movingSections(shape, gain).reduce((sum, p) => sum + real(sectionCoefficients(p, fs, engine, doubled), f, doubled ? 2 * fs : fs), 0) : 0
        const gain = i / 4 - 30, text = [fs, JSON.stringify(form), engine, doubled, gain, f].join(' ')
        // At 32 kHz the top is within hearing, and one section cannot follow all of it.
        const most = fs > 40000 ? 1 : 2
        close(total(row(i)), wanted(gain), most, text)
        close(total(middle), (wanted(gain) + wanted(gain + .25)) / 2, most, 'between, ' + text)
      }
    }
  }
})

test('a table keeps to its engine right under the top of a low rate', () => {
  // A wireless headset in a call runs at 16 kHz, and a 20 kHz dial then stands at 7840 Hz.
  const fs = 16000, hz = 7840, steep = shapeOf('Bell · 24 dB/oct')
  const real = ([b0, b1, b2, a0, a1, a2], f, over) => {
    const s = Math.sin(Math.PI * f / fs / over) ** 2, power = (x, y, z) => (x + y + z) ** 2 - 4 * s * (x * y + 4 * x * z + y * z) + 16 * s * s * x * z
    return db(power(b0, b1, b2) / power(a0, a1, a2)) / 2
  }
  for (const [form, doubled, most] of [
    // The first two once stood 25 and 7.5 dB too high at some gains, the third 10 dB at 7980 Hz, and the shelf 1.8 dB at 100 and 3500 Hz.
    [{ shape: steep, q: 10, adaptive: true }, false, .3], [{ shape: steep, q: 20 }, false, .3],
    [{ shape: shapeOf('Bell · 96 dB/oct'), q: 19, adaptive: true }, true, 2], [{ shape: shapeOf('Low shelf'), q: 1.1 }, true, .6],
  ]) {
    const shape = { hz, adaptive: false, ...form, type: filterChoices[form.shape][1], mastering: true }, { rows, sections } = bandTable(shape, { engine: 5, oversample: doubled }, fs)
    for (let i = 0; i <= 240; i++) if (i !== 120) for (const f of [30, 100, 1000, 3500, 7000, 7600, 7760, hz, 7930, 7980]) {
      const gain = i / 4 - 30, x = Math.tan(Math.PI * f / fs) ** 2
      let played = 0
      for (let k = 5 * sections * i; k < 5 * sections * (i + 1); k += 5) {
        const [p, w, z, d, top] = rows.subarray(k, k + 5)
        played += db(top * top * ((z * z - x) ** 2 + z * z * d * d * x) / ((p * p - x) ** 2 + p * p * w * w * x)) / 2
      }
      const wanted = movingSections(shape, gain).reduce((sum, p) => sum + real(sectionCoefficients(p, fs, 5, doubled), f, doubled ? 2 : 1), 0)
      close(played, wanted, most, [JSON.stringify(form), doubled, gain, f].join(' '))
    }
  }
})

test('a gain has the same filter whatever the Range is', () => {
  // A Range that went from 18 to 18.1 dB once swapped every filter for another of the same level, and that click was 16 dB loud.
  const form = { shape: shapeOf('Bell · 96 dB/oct'), type: 'peaking', hz: 1000, q: 1, adaptive: false, mastering: true }
  for (const [engine, oversample] of [[1, true], [5, false]]) {
    const all = bandTable(form, { engine, oversample }, rate), stride = 5 * all.sections
    for (const [low, high] of [[0, 18], [0, 21], [6, 21], [-12, 3]]) {
      const some = bandTable(form, { engine, oversample }, rate, low, high)
      for (let i = 4 * (low + 30); i <= 4 * (high + 30); i++) for (let k = i * stride; k < (i + 1) * stride; k++) assert.ok(Math.abs(some.rows[k] / all.rows[k] - 1) < 1e-3, [engine, low, high, i].join(' '))
    }
  }
  // One bad gain past -27 dB once turned the whole band into another kind of filter.
  const top = { shape: shapeOf('Bell · 24 dB/oct'), type: 'peaking', hz: 7840, q: 10, adaptive: true, mastering: true }
  const [some, all] = [-27, -30].map(low => bandTable(top, { engine: 5, oversample: false }, 16000, low, 0))
  for (let i = 12; i <= 120; i++) for (let k = i * 10; k < i * 10 + 10; k++) assert.ok(Math.abs(some.rows[k] / all.rows[k] - 1) < 1e-3, 'at 16 kHz, row ' + i)
})

test('a small turn of a dial does not click while a band is far out', () => {
  const { next, pick } = dice(17), peak = list => list.reduce((loudest, v) => Math.max(loudest, Math.abs(v)), .01)
  for (let run = 0; run < 40; run++) {
    const fs = pick([44100, 48000]), engine = pick([1, 5]), form = { shape: pick(gains), hz: 40 * 500 ** next(), q: .1 * 200 ** next(), gain: pick([0, 8, -8]), range: pick([-24, -12, 12, 18]),
      threshold: -90, engine, doubled: next() < .5, adaptive: next() < .5 }
    const kernel = dynamicKernel(fs, band(fs, form)), tone = pick([form.hz, 1000]), size = 5120
    const sound = i => { const x = Float32Array.from({ length: size }, (_, n) => .01 * Math.sin(2 * Math.PI * tone * (n + i * size) / fs)); return render(kernel, [x, x])[0] }
    let before
    for (let i = 0; i < 5; i++) before = peak(sound(i).slice(-2560))
    const key = pick(['hz', 'q', 'gain', 'range']), turned = { ...form, [key]: key === 'hz' || key === 'q' ? form[key] * 1.02 : form[key] + .2 }
    kernel.update(band(fs, turned))
    const y = sound(5), over = db(peak(y) / Math.max(before, peak(y.slice(-2560))))
    assert.ok(over < 3, [JSON.stringify(form), key, tone, over].join(' '))
  }
})

test('a table over the gains a band can reach plays as one over them all', () => {
  const full = setup({ audioEqCGain: 5, audioEqCRange: -11, audioEqCThreshold: -40 }), [band] = full.lanes[0]
  const [plan] = eqPlan('audio', scene({ audioEqCGain: 5, audioEqCRange: -11 })).lanes[0].moving
  const table = bandTable(plan, { engine: 5, oversample: false }, rate, -6, 6)
  const filled = table.rows.reduce((n, v) => n + (v ? 1 : 0), 0) / 5
  assert.ok(filled < 60, filled + ' designs')
  const x = sine(1, 1000, t => t < .5 ? .5 : .01)
  const [a] = render(dynamicKernel(rate, full), [x, x])
  const [b] = render(dynamicKernel(rate, { mode: 0, lanes: [[{ ...band, table }], []] }), [x, x])
  for (let i = 0; i < a.length; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-4, i + ': ' + a[i] + ' and ' + b[i])
})

test('a band that jumps to the bass does not bring the level of the treble', () => {
  // The bass is 7 dB below its threshold. It once rose by 12.9 dB, because its
  // slow detector still held the level of the loud treble.
  const x = Float32Array.from({ length: rate }, (_, n) => .5 * Math.sin(2 * Math.PI * 4000 * n / rate) + .005 * Math.sin(2 * Math.PI * 60 * n / rate))
  const form = { shape: 0, gain: 0, q: 4, range: 24, engine: 1, adaptive: false }
  const treble = band(rate, { ...form, hz: 4000, threshold: 0 }), bass = band(rate, { ...form, hz: 60, threshold: -38 })
  for (const handed of [false, true]) {
    const old = dynamicKernel(rate, treble)
    render(old, [x, x])
    if (!handed) old.update(bass)
    const kernel = handed ? dynamicKernel(rate, bass, old.state()) : old
    for (let at = 0; at < rate / 4; at += 1200) {
      render(kernel, [x.subarray(at, at + 1200), x.subarray(at, at + 1200)])
      close(kernel.read()[0][0], 0, .1, 'moved')
    }
  }
})

test('a small turn of Range keeps the filters of a narrow bass band', () => {
  // The range became smaller than the movement by a hair. New filters took over,
  // and the note was up to 6.9 dB too loud until they had built up.
  const x = sine(1, 40, () => .2), form = { shape: 0, hz: 40, gain: 0, q: 20, threshold: -90, engine: 1, adaptive: false }
  const kernel = dynamicKernel(rate, band(rate, { ...form, range: -10 }))
  render(kernel, [x, x])
  const [before] = render(kernel, [x, x]), out = level(before, 40, .5, .4)
  kernel.update(band(rate, { ...form, range: -9.9 }))
  const [after] = render(kernel, [x, x])
  for (const at of [0, .05, .1, .2, .4]) close(level(after, 40, at, .05), out, .3, at + ' s')
})

test('another kernel takes over the filters of a narrow bass band', () => {
  // Empty ones let the note through for a tenth of a second.
  const x = sine(1, 50, () => .1), form = { shape: 0, hz: 50, gain: 0, q: 20, range: -24, threshold: -90, engine: 1, adaptive: false }
  const old = dynamicKernel(rate, band(rate, form))
  render(old, [x, x])
  const [before] = render(old, [x, x]), out = level(before, 50, .5, .4)
  for (const gain of [0, .5]) {
    const [after] = render(dynamicKernel(rate, band(rate, { ...form, gain }), old.state()), [x, x])
    assert.ok(level(after, 50, 0, .04) < out + 1.5, [gain, level(after, 50, 0, .04), out].join(' '))
  }
})

test('a Range that a route swings counts its movement once', () => {
  // The part of a movement that a smaller Range had cut off came back on top of
  // a fresh attack, and the band was 5.5 dB louder than its range allows.
  const swing = audioEqCRange => setup({ audioEqCRange, audioEqCThreshold: -90, audioEqCAttack: 0 })
  const x = sine(.16, 1000, () => .1), kernel = dynamicKernel(rate, swing(18))
  const peak = sound => Math.max(...sound.map(Math.abs))
  const settled = peak(render(kernel, [x, x])[0].slice(-2400))
  let last = 18
  for (const range of [.1, 18, 6, 18, .1, .1, 18, -6, 18, 0, 18, 0, 0, 18]) {
    const next = swing(range)
    // An EQ sends a table once, and Range alone needs no other. At 0 the band is
    // gone, and what comes back is a new one.
    if (range && last) next.lanes[0][0].table = undefined
    last = range
    kernel.update(next)
    const loudest = peak(render(kernel, [x.subarray(0, 768), x.subarray(0, 768)])[0])
    assert.ok(loudest < settled * 1.03, range + ': ' + loudest + ' over ' + settled)
  }
})

test('an edit elsewhere leaves the movement of a band alone', () => {
  // Every message once put the movement back into the release, which then held on
  // for as long as another dial turned. A cut that became a boost lost its attack.
  for (const [hz, first, then, quiet] of [[50, 30, 30, .004], [1000, -30, 30, 1]]) {
    const play = edits => {
      const swing = audioEqCRange => setup({ audioEqCHz: hz, audioEqCRange, audioEqCThreshold: -48, audioEqCAttack: 100, audioEqCRelease: 0 })
      const kernel = dynamicKernel(rate, swing(first)), sound = sine(.5, hz, () => .5), after = sine(.48, hz, () => .5 * quiet)
      render(kernel, [sound, sound])
      const next = swing(then)
      next.lanes[0][0].table = undefined
      kernel.update(next)
      return Array.from({ length: 30 }, (_, i) => {
        if (edits && i) kernel.update(next)
        const part = after.subarray(i * 768, (i + 1) * 768)
        render(kernel, [part, part])
        return kernel.read()[0][0]
      })
    }
    const alone = play(false), turned = play(true)
    alone.forEach((moved, i) => { close(turned[i], moved, 1e-6, hz + ' Hz, ' + i) })
  }
})

test('a band that comes back has not heard what came while it was gone', () => {
  // It once turned around on its way out and went on from the level of before,
  // 19 dB louder than the sound: a hit in between counted for the quiet note.
  const swing = audioEqCRange => setup({ audioEqCHz: 3000, audioEqCRange, audioEqCThreshold: -24, audioEqCAttack: 0, audioEqCRelease: 100, audioEqDRange: -3, audioEqDThreshold: 0 })
  const kernel = dynamicKernel(rate, swing(30)), quiet = sine(.32, 3000, () => .02), hit = sine(.016, 3000, () => .8)
  render(kernel, [quiet, quiet])
  // The EQ leaves its place empty.
  const gone = swing(0)
  gone.lanes[0].unshift(undefined)
  kernel.update(gone)
  render(kernel, [hit, hit])
  kernel.update(swing(30))
  const [out] = render(kernel, [quiet, quiet])
  const loudest = 20 * Math.log10(out.reduce((most, v) => Math.max(most, Math.abs(v)), 0) / .02)
  assert.ok(loudest < 1, loudest + ' dB')
})

test('a Range that closes and opens again within a moment never jumps', () => {
  // A cut on its way back once fell from 5 dB to nothing within 2 ms.
  for (const range of [-30, 30]) for (const threshold of [0, -90]) {
    const swing = (audioEqCRange, audioEqCThreshold) => setup({ audioEqCHz: 3000, audioEqCRange, audioEqCThreshold, audioEqCAttack: 0, audioEqCRelease: 100, audioEqDRange: -.1, audioEqDThreshold: 0 })
    const kernel = dynamicKernel(rate, swing(range, -90)), x = sine(.32, 3000, () => .1), piece = x.subarray(0, 96)
    render(kernel, [x, x])
    let last = kernel.read()[0][0]
    assert.ok(Math.abs(last) > 20)
    for (const now of [range, Math.sign(range) * .1, range, Math.sign(range) * .1, range]) {
      const next = swing(now, threshold)
      for (const band of next.lanes[0]) band.table = undefined
      kernel.update(next)
      for (let i = 0; i < 8; i++) {
        render(kernel, [piece, piece])
        const [moved] = kernel.read()[0]
        // In 2 ms a glide of 18 ms goes a ninth of its way.
        assert.ok(Math.abs(moved - last) < Math.abs(range) / 9, [threshold, now, i, last, moved].join(' '))
        last = moved
      }
    }
  }
})

test('a band that opens waits for its neighbour to make room', () => {
  // The dial moves at once, and with no attack both boosts were up together, 14 dB too loud.
  const x = sine(.32, 1050, () => .05), hit = { audioEqCThreshold: -90, audioEqDThreshold: -90, audioEqCAttack: 0, audioEqDAttack: 0, audioEqCHz: 1000, audioEqDHz: 1100, audioEqCQ: 1, audioEqDQ: 1 }
  const one = setup({ ...hit, audioEqCRange: 24, audioEqDRange: 0 }), other = setup({ ...hit, audioEqCRange: 0, audioEqDRange: 24 })
  one.lanes[0] = [...one.lanes[0], undefined]
  other.lanes[0] = [undefined, ...other.lanes[0]]
  const kernel = dynamicKernel(rate, one), loudest = list => list.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
  const before = loudest(render(kernel, [x, x])[0].subarray(-4800))
  kernel.update(other)
  const [out] = render(kernel, [x, x]), after = loudest(out.subarray(-4800))
  assert.ok(20 * Math.log10(loudest(out) / Math.max(before, after)) < 1, [before, after, loudest(out)].join(' '))
})

test('two cuts that take turns hold the sound down', () => {
  // The new one waited for its glide and only then for its attack. That let 8.6 dB through.
  const x = sine(.8, 80, () => .5), hit = { audioEqCHz: 80, audioEqDHz: 85, audioEqCQ: 1, audioEqDQ: 1, audioEqCThreshold: -90, audioEqDThreshold: -90 }
  const one = setup({ ...hit, audioEqCRange: -24, audioEqDRange: 0 }), other = setup({ ...hit, audioEqCRange: 0, audioEqDRange: -24 })
  one.lanes[0] = [...one.lanes[0], undefined]
  other.lanes[0] = [undefined, ...other.lanes[0]]
  const kernel = dynamicKernel(rate, one), loudest = list => list.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
  const before = loudest(render(kernel, [x, x])[0].subarray(-9600))
  kernel.update(other)
  const [out] = render(kernel, [x, x]), over = db(loudest(out) / Math.max(before, loudest(out.subarray(-9600))))
  assert.ok(over < 4, over + ' dB')
})

test('a small turn of Range leaves a band as quick as it was', () => {
  // The whole movement once began anew, and a hit came through 10 dB louder.
  const quiet = sine(.16, 3000, () => .001), hit = sine(.004, 3000, () => .5)
  const moved = next => {
    const swing = audioEqCRange => setup({ audioEqCHz: 3000, audioEqCRange, audioEqCThreshold: -48, audioEqCAttack: 0 })
    const kernel = dynamicKernel(rate, swing(-12))
    render(kernel, [quiet, quiet])
    kernel.update(swing(next))
    render(kernel, [hit, hit])
    return kernel.read()[0][0]
  }
  for (const next of [-11.9, -12.1, -14]) assert.ok(moved(next) < moved(-12) + .1, next + ': ' + moved(next))
})

test('a Range that opens a little lets go as slowly as it did', () => {
  // With a slow attack and release the movement of a hit goes on after the hit.
  // A tenth of a dB more Range, together with a higher Threshold, cut it short by 8 dB.
  const hit = sine(.004, 1000, () => .2), quiet = sine(.012, 1000, () => .2)
  const moved = range => {
    const swing = (audioEqCRange, audioEqCThreshold) => setup({ audioEqCHz: 1000, audioEqCRange, audioEqCThreshold, audioEqCAttack: 100, audioEqCRelease: 100 })
    const kernel = dynamicKernel(rate, swing(-23.9, -60))
    render(kernel, [hit, hit])
    kernel.update(swing(range, 0))
    render(kernel, [quiet, quiet])
    return kernel.read()[0][0]
  }
  assert.ok(moved(-23.9) < -8, moved(-23.9) + ' dB')
  close(moved(-24), moved(-23.9), .05, 'a tenth further')
})

test('a kernel without whole bands remembers that it slept', () => {
  // Beside spectral bands alone there is no band that could say so.
  const none = dynamicKernel(rate, { mode: 0, lanes: [[], []] }), wide = setup({ audioEqCHz: 3000, audioEqCRange: 24, audioEqCThreshold: -90, audioEqCAttack: 0 })
  const piece = sine(.004, 3000, () => .1), silence = new Float32Array(rate)
  const next = sound => {
    render(none, [sound, sound])
    const kernel = dynamicKernel(rate, wide, none.state())
    render(kernel, [piece, piece])
    return kernel.read()[0][0]
  }
  assert.ok(next(piece) < 8, 'beside sound it opens from nothing')
  assert.ok(next(silence) > 15, 'after a silence it is open')
})

test('a Range that opens in silence is open for the next sound, also in the next kernel', () => {
  const hit = { audioEqCHz: 3000, audioEqCThreshold: -90, audioEqCAttack: 0 }, x = sine(.16, 3000, () => .03), silence = new Float32Array(rate)
  const alone = dynamicKernel(rate, setup({ ...hit, audioEqCRange: .1 })), wide = setup({ ...hit, audioEqCRange: 24 }), piece = sine(.004, 3000, () => .1)
  render(alone, [x, x])
  render(alone, [silence, silence])
  const handed = dynamicKernel(rate, wide, alone.state())
  alone.update(wide)
  for (const kernel of [alone, handed]) render(kernel, [piece, piece])
  assert.ok(handed.read()[0][0] > 15, handed.read()[0][0] + ' dB')
  close(handed.read()[0][0], alone.read()[0][0], .01, 'like an edit in one kernel')
})

test('a Range that opens goes on opening in the next kernel', () => {
  // An edit elsewhere in the same moment brought the whole boost at once, 13 dB too early.
  const hit = { audioEqCHz: 3000, audioEqCThreshold: -90, audioEqCAttack: 0 }
  const x = sine(.32, 3000, () => .08), piece = x.subarray(0, 384), read = kernel => kernel.read()[0][0]
  const alone = dynamicKernel(rate, setup({ ...hit, audioEqCRange: .1 }))
  render(alone, [x, x])
  const handed = dynamicKernel(rate, setup({ ...hit, audioEqCRange: 24 }), alone.state())
  alone.update(setup({ ...hit, audioEqCRange: 24 }))
  for (const kernel of [alone, handed]) render(kernel, [piece, piece])
  close(read(handed), read(alone), .05, 'opened together')
  // And once more while it opens.
  const third = dynamicKernel(rate, setup({ ...hit, audioEqCRange: 24 }), handed.state())
  for (const kernel of [alone, third]) render(kernel, [piece, piece])
  close(read(third), read(alone), .05, 'opened further')
  assert.ok(read(alone) < 16, read(alone) + ' dB after 16 ms')
})

test('a band that stops keeps its place among the others until it has faded', () => {
  // Behind them its filters got another sound than the one they knew, and clicked.
  const shelf = filterChoices.findIndex(([, type]) => type === 'highshelf')
  const settings = { audioEqCHz: 3000, audioEqCType: shelf, audioEqCGain: 1, audioEqCThreshold: -90, audioEqCAttack: 0, audioEqDHz: 1000, audioEqDRange: -24, audioEqDThreshold: -90, audioEqDAttack: 0 }
  const on = setup({ ...settings, audioEqCRange: 24 }), off = setup({ ...settings, audioEqCRange: 0 })
  off.lanes[0] = [undefined, ...off.lanes[0]]
  const x = sine(.32, 1000, () => .5), [stays, stops] = [on, off].map(next => {
    const kernel = dynamicKernel(rate, on)
    render(kernel, [x, x])
    kernel.update(next)
    return render(kernel, [x, x])[0]
  })
  // The first sample of a click of 1.7 before, next to a sound of .05.
  assert.ok(Math.abs(stops[0] - stays[0]) < .003, stays[0] + ' to ' + stops[0])
})

test('detector history, readings and both ears agree across block sizes during an edit', () => {
  const held = setup({ audioEqCThreshold: -42 })
  const changed = setup({ audioEqCHz: 1020, audioEqCRange: 8 })
  const left = sine(.08, 980, t => t < .04 ? .13 : .028)
  const right = sine(.08, 1180, () => .08)
  const run = block => {
    const kernel = dynamicKernel(rate, held)
    const before = render(kernel, [left, right], block)
    kernel.update(changed)
    const onset = render(kernel, [right.subarray(0, 173), left.subarray(0, 173)], block)
    const during = structuredClone({ read: kernel.read(), state: kernel.state() })
    const after = render(kernel, [right.subarray(173), left.subarray(173)], block)
    return { before, onset, during, after, read: kernel.read(), state: kernel.state() }
  }
  const reference = run(128)
  for (const block of [1, 31, 129, 1024]) assert.deepEqual(run(block), reference)
})

test('a shrinking or reversed Range keeps gliding across a processor handoff', () => {
  // When the detector was clipped to the new Range, its remaining glide went
  // overboard with the old kernel. One block later a cut lost about 18 dB.
  const loud = sine(.32, 1000, () => .025), quiet = loud.map(x => x / 8)
  for (const firm of [0, 1]) for (const [from, to] of [[-24, -3], [24, 3], [-24, 3], [24, -3]]) {
    const swing = audioEqCRange => setup({ audioEqCRange, audioEqCFirm: firm, audioEqCThreshold: -80 })
    const live = dynamicKernel(rate, swing(from))
    render(live, [loud, quiet])
    const edit = swing(to)
    edit.lanes[0][0].table = undefined
    live.update(edit)
    render(live, [loud.subarray(0, 128), quiet.subarray(0, 128)])
    const prior = live.state(), next = dynamicKernel(rate, swing(to), prior)
    const moved = live.read()[0][0]
    assert.ok(Math.abs(moved) > 10)
    close(next.read()[0][0], moved, 1e-9, [firm, from, to].join(' '))
    // A band at another frequency must not inherit the extra movement.
    const far = setup({ audioEqCHz: 60, audioEqCRange: to, audioEqCFirm: firm, audioEqCThreshold: -80 })
    assert.ok(Math.abs(dynamicKernel(rate, far, prior).read()[0][0]) <= Math.abs(to))
    const input = [loud.subarray(128, 4096), quiet.subarray(128, 4096)]
    assert.deepEqual(render(next, input, 31), render(live, input))
  }
})

test('extending a moving band’s table keeps its Range glide through a rapid graph rebuild', () => {
  for (const fs of [44100, 48000, 96000]) {
    const x = Float32Array.from({ length: Math.round(.32 * fs) }, (_, i) => .025 * Math.sin(2 * Math.PI * 1000 * i / fs))
    const settings = { shape: shapeOf('Bell'), hz: 1000, q: 1, gain: 0, threshold: -80 }
    const start = band(fs, { ...settings, range: -24 }), edit = band(fs, { ...settings, range: 3 })
    // On the first reversal the cache adds the boost side of the same curve.
    edit.lanes[0][0].table = bandTable({ ...settings, type: 'peaking', mastering: true, adaptive: true }, { engine: 5 }, fs, -24, 3)
    for (const delay of [128, Math.round(.016 * fs)]) {
      const live = dynamicKernel(fs, start)
      render(live, [x, x])
      live.update(edit)
      const initial = x.subarray(0, delay), next = x.subarray(delay, delay + 1024)
      render(live, [initial, initial])
      // Changing a still band hands the moving band to a fresh processor.
      const rebuilt = dynamicKernel(fs, edit, live.state())
      assert.equal(rebuilt.read()[0][0], live.read()[0][0], [fs, delay].join(' '))
      assert.deepEqual(render(rebuilt, [next, next]), render(live, [next, next]))
    }
  }
})

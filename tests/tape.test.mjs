import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'recipe', 'tape-address', 'tape-design', 'tape-kernel', 'tape', 'mixer', 'settings', 'modulation', 'config', 'share', 'camera', 'dynamics',
    ].map((name) => `export * from './src/sim/${name}'`).join('\n') + "\nexport { triode } from './src/audio/triode'\nexport { oxide } from './src/audio/oxide'",
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = {
  ...m.headDials.defaults,
  Mix: 100, TubePre: 0, TubePost: 0, Saturation: 0, Bump: 0, Wow: 0, Flutter: 0,
}
const db = (n) => 20 * Math.log10(n)
const rms = (a) => Math.sqrt(a.reduce((power, x) => power + x * x, 0) / a.length)
const near = (a, b, delta) => assert.ok(Math.abs(a - b) < delta, `${a} vs ${b} ± ${delta}`)

function print(settings, hz = 1000, rate = 48000, seconds = 0.5, volume = 0.25) {
  const { process, meter } = m.tapeKernel(rate, false, 1973)
  const frame = { ...base, ...settings }
  const n = Math.round(rate * seconds)
  const input = Float32Array.from({ length: n }, (_, j) => volume * Math.sin(2 * Math.PI * hz * j / rate))
  const left = new Float32Array(n), right = new Float32Array(n)
  const pitch = []
  for (let j = 0; j < n; j += 128) {
    const x = input.subarray(j, j + 128)
    process(frame, x, x, left.subarray(j, j + 128), right.subarray(j, j + 128))
    pitch.push(meter.cents)
  }
  const l = left.subarray(n / 2), r = right.subarray(n / 2)
  const harmonic = (k) => {
    let real = 0, imaginary = 0
    for (let i = 0; i < l.length; i++) {
      const phase = 2 * Math.PI * i * k * hz / rate
      real += Math.cos(phase) * l[i]
      imaginary += Math.sin(phase) * l[i]
    }
    return db(2 * Math.hypot(real, imaginary) / l.length / volume)
  }
  return { l, r, harmonic, meter, pitch, gain: db(Math.SQRT2 * rms(l) / volume) }
}

test('a cassette between two reels clears valve and oxide history even at the same quality', () => {
  for (const settings of [{ TubePre: 15, RecordValve: 1 }, { Stock: 1, Saturation: 60 }]) {
    const resume = level => {
      const deck = m.createTapeDeck(48000)
      const reel = { ...m.neutralTape, ...settings }
      const x = new Float32Array(2048).fill(level), a = x.slice(), b = x.slice()
      deck.process(reel, x, x, a, b)
      x.fill(0)
      deck.process({ ...reel, Machine: 7 }, x, x, a, b)
      x.fill(.1)
      deck.process(reel, x, x, a, b)
      return a
    }
    assert.deepEqual(resume(.4), resume(0))
  }
})

test('direct tape input drops only the damaged samples before the heads and meters', () => {
  for (const Machine of [0, 6, 7]) for (const mode of ['wet', 'insert']) {
    const run = bad => {
      const deck = m.createTapeDeck(48000, { mode })
      const frame = { ...m.neutralTape, Machine }
      const l = new Float32Array(257).fill(.12), r = new Float32Array(257).fill(-.08)
      const a = l.slice(), b = r.slice()
      l[13] = bad ? NaN : 0
      r[91] = bad ? Infinity : 0
      deck.process(frame, l, r, a, b)
      l.fill(.12)
      r.fill(-.08)
      for (let i = 0; i < 8; i++) deck.process(frame, l, r, a, b)
      const { inputL, inputR, outputL, outputR, peakL, peakR } = deck.meter
      return [a, b, inputL, inputR, outputL, outputR, peakL, peakR]
    }
    assert.deepEqual(run(true), run(false))
  }
})

test('tape speed moves the head resonance and high cut while leaving midband pitch intact', () => {
  const air = m.tapeSpeeds.map((Speed) => print({ Speed }, 10000).gain)
  assert.ok(air[0] < -12 && air[4] > -0.6 && air.every((x, i) => !i || x > air[i - 1]), JSON.stringify(air))
  for (const rate of [32000, 44100, 48000, 96000]) {
    for (const Speed of [1.875, 15, 30]) {
      const { gain, pitch } = print({ Speed }, 1000, rate)
      near(gain, 0, 0.15)
      assert.ok(pitch.every((p) => p === 0))
    }
  }
  const bump = (speed, hz) => print({ Speed: speed, Bump: 6 }, hz).gain - print({ Speed: speed }, hz).gain
  assert.ok(bump(3.75, 44) > 5.8 && bump(30, 44) < 2.2 && bump(30, 116) > 5.8)
})

test('magnetic saturation favors odd harmonics, valves add even harmonics and placement changes the result', () => {
  const clean = print({})
  const hot = print({ Saturation: 75 })
  assert.ok(clean.harmonic(3) < -100)
  assert.ok(hot.harmonic(3) > -30 && hot.harmonic(2) < -100 && hot.gain < -4)
  for (const stage of ['TubePre', 'TubePost']) {
    const valve = print({ [stage]: 12 })
    assert.ok(valve.harmonic(2) > -30 && valve.harmonic(2) > valve.harmonic(3))
    near(valve.l.reduce((sum, x) => sum + x, 0) / valve.l.length, 0, 0.00001)
  }
  const a = print({ Saturation: 75, TubePre: 18 })
  const b = print({ Saturation: 75, TubePost: 18 })
  assert.ok(Math.abs(a.harmonic(2) - b.harmonic(2)) > 1)
  assert.ok(print({ Bias: -75 }, 9400).gain > print({ Bias: 75 }, 9400).gain + 2)
  near(print({ Trim: -7 }).gain - clean.gain, -7, 0.001)
})

test('pitch, oxide loss and noise are reproducible, stereo-linked motion preserves mono and hiss respects silence', () => {
  for (const name of ['Wow', 'Warble', 'Flutter']) {
    const { l, r, pitch } = print({ [name]: 85 }, 1000, 48000, 2)
    assert.deepEqual(l, r)
    assert.ok(Math.min(...pitch) < -5 && Math.max(...pitch) > 5)
    assert.ok(Math.max(...pitch.map(Math.abs)) < 160)
  }
  const wear = print({ Wear: 100 }, 500, 48000, 3)
  const windows = Array.from({ length: 75 }, (_, i) => rms(wear.l.subarray(i * 960, (i + 1) * 960)))
  assert.ok(Math.min(...windows) < 0.12 && Math.max(...windows) > 0.17)
  const patch = { Hiss: 100, Wow: 46, Warble: 28, Wear: 82 }
  const first = print(patch), second = print(patch)
  assert.deepEqual(first.l, second.l)
  const side = rms(first.l.map((x, i) => x - first.r[i]))
  assert.ok(side > 0.005 && side < 0.04)
  assert.equal(rms(print(patch, 500, 48000, 0.5, 0).l), 0)
})

test('worn oxide does not turn residual flux into clicks between notes', () => {
  for (const rate of [32000, 48000, 96000]) {
    const { process } = m.tapeKernel(rate, false, 123456)
    const s = { ...base, Bias: -100, Saturation: 100, Wear: 100, Trim: 6, Hiss: 100 }
    const x = new Float32Array(128), l = new Float32Array(128), r = new Float32Array(128)
    let peak = 0
    for (let n = 0; n < 2 * rate; n += x.length) {
      if (n < 0.16 * rate) {
        for (let i = 0; i < x.length; i++) x[i] = 0.5 * Math.sin((n + i) * 2 * Math.PI * 360 / rate)
      } else x.fill(0)
      process(s, x, x, l, r)
      if (n > 1.2 * rate) for (const value of l) peak = Math.max(peak, Math.abs(value))
    }
    assert.ok(peak < 1e-6, `Residual ${db(peak)} dBFS at ${rate} Hz`)
  }
})

test('a standalone tape stage reports failure without disconnecting caller-owned wires', async () => {
  let attempts = 0
  const source = {
    context: { audioWorklet: { async addModule() { attempts++; throw Error('No worklet') } } },
    connect: () => assert.fail('Unexpected worklet connection'),
    disconnect: () => assert.fail('Unexpected disconnection'),
  }
  const head = m.tapeStage(source, {}, 'Tape')
  head.update(m.defaults, 0)
  assert.equal(attempts, 0)
  head.update(m.defaults, 100)
  await head.ready
  assert.equal(head.meter.state, 'unavailable')
  head.update(m.defaults, 50)
  assert.equal(attempts, 1)
  head.close()
  assert.equal(head.meter, undefined)
})

test('all tape dials and sends support both modulation systems, legacy scenes, presets and exact saved links', async () => {
  const keys = [...m.tapeKeys, ...m.mixerKeys.filter((k) => /Tape[AB]$/.test(k))]
  assert.equal(m.tapeKeys.length, 173 + 3 * 49)
  assert.equal(new Set(keys).size, 173 + 3 * 49 + 2 * m.mixerBuses.length)
  for (const { id } of m.mixerBuses) {
    assert.ok(keys.includes(`audioMix${id}TapeA`))
    assert.ok(keys.includes(`audioMix${id}TapeB`))
  }
  const legacy = { ...m.defaults }
  let s = { ...m.defaults, audioTapeBypass: 0, audioTapeTubePre: 6.125, audioTapeMachine: 9, audioTapeShellStock: 5, audioTapeBShellLift: .47, audioTapeBSpeed: 3.775, audioMixDrumsTapeA: -12.28 }
  for (const key of keys) {
    assert.ok(m.assignable(key))
    delete legacy[key]
    s = { ...s, ...m.editMapping(s, { key, bit: 8, amount: 0.06 }) }
    s = { ...s, ...m.editMapping(s, { key, bit: 16, lane: 2, amount: -0.52 }) }
  }
  const old = m.validateSettings(legacy)
  for (const key of keys) assert.equal(old[key], m.defaults[key])
  assert.equal(old.audioTapeBypass, 1)
  for (const id of m.tapeIds) {
    const original = m.resetTape(id)
    for (const key of Object.keys(original)) assert.equal(m.tapeLane(key), id)
    for (const { patch } of m.tapePresets) {
      const update = m.tapePatch(id, patch)
      assert.ok(Object.keys(update).every((key) => key in original))
      m.validateSettings({ ...s, ...update })
    }
  }
  const link = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const scene = await m.readShare(new URL(link).hash)
  const result = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
  for (const key of keys) {
    assert.equal(result[key], s[key])
    assert.equal(result.chainLanes[key], 2)
    assert.equal(result.routes[key], 24)
  }
  const frame = m.modulate(result, 0, { value: 0, lane: (i) => i === 2 ? 0.5 : 0 })
  assert.ok(frame.audioTapeTubePre < result.audioTapeTubePre)
  assert.ok(frame.audioMixDrumsTapeA < result.audioMixDrumsTapeA)
})

test('the tape keeps every sample of the kernel that saved scenes were mixed with', () => {
  const settings = { Speed: 7.5, Bias: 20, Saturation: 60, TubePre: 9, TubePost: 5, Bump: 4, Trim: -2,
    Hiss: 35, Wow: 40, Flutter: 55, Warble: 30, Wear: 60, Mix: 70 }
  for (const [rate, insert, print] of [
    [44000, false, 'f67eadeb7e83d87f'], [44000, true, '48c7775c5f17efd2'],
    [48000, false, '48189c76d8112f24'], [48000, true, 'c26add4d3399a8ea'],
  ]) {
    const { process } = m.tapeKernel(rate, insert, 1973)
    let x = 77
    const input = Float32Array.from({ length: rate / 2 }, (_, i) => {
      x = Math.imul(x, 48271) % 2147483647
      return i % 9000 < 6000 ? 0.4 * x / 2147483647 : 0
    })
    const left = new Float32Array(input.length), right = new Float32Array(input.length)
    for (let i = 0; i < input.length; i += 125) {
      const part = a => a.subarray(i, i + 125)
      process(settings, part(input), part(input), part(left), part(right))
    }
    const hash = createHash('sha256')
    for (const ear of [left, right]) for (const y of ear) hash.update(`${Math.round(y * 2 ** 20)},`)
    assert.equal(hash.digest('hex').slice(0, 16), print)
  }
})


test('valve DC load lines, drive memory and the positive grid solve hold across rate and bias changes', () => {
  for (const [model, current, plate, load, supply] of [
    [1, .0008529273, 180.49566, 100000, 18000], [2, .004756699, 160.93436, 22000, 3300],
  ]) {
    for (const rate of [64000, 88200, 96000, 192000, 384000]) {
      const tube = m.triode(rate), { meter } = tube
      tube.set(model, 30, 1, .6)
      near(meter.plate, plate, .001)
      near(meter.current, current, 1e-8)
      near(meter.current, (275 - meter.plate) / (load + supply * .6), 1e-10)
      assert.equal(tube.tick(0), 0)
      for (let i = 0; i < rate * .06; i++) tube.tick(.65 * Math.sin(2 * Math.PI * i * 500 / rate))
      assert.ok(meter.grid > .0001)
      const small = tube.tick(.002)
      for (let i = 0; i < rate * .25; i++) tube.tick(0)
      assert.ok(Math.abs(tube.tick(.002) - small) > .0005)
      for (let i = 0; i < 4096; i++) {
        if (!(i % 128)) tube.set(model, i & 128 ? 36 : 0, i & 256 ? .5 : 2, i & 512 ? 1 : 0)
        assert.ok(Number.isFinite(tube.tick(4 * Math.cos(i * 2.7))))
      }
      assert.equal(meter.faults, 0)
      assert.ok(meter.residual < 2e-11)
    }
  }
})

test('the two tape stocks store polarity and trace different minor loops under steady bias', () => {
  function loop(stock, sign) {
    const magnet = m.oxide(96000)
    magnet.set(stock, 0, .8)
    for (let j = 0; j < 512; j++) magnet.tick(sign * .3 * Math.sin(Math.PI * j / 512), 0)
    magnet.tick(0, 0)
    const stored = magnet.magnetization
    assert.ok(stored * sign > .001)
    magnet.tick(0, 0)
    assert.equal(magnet.magnetization, stored)
    for (let i = 0; i < 1000; i++) assert.ok(Number.isFinite(magnet.tick((i & 1 ? 8 : -8), 0)))
    return stored
  }
  assert.notEqual(loop(1, 1), loop(2, 1))
  near(loop(1, 1), -loop(1, -1), 1e-8)
})

test('Tape resolves both physical stages independently without leaking a silent ear or breaking old bypasses', () => {
  const rate = 48000
  const frames = { ...base, Saturation: 53, Stock: 1, TubePre: 15, TubePost: 12 }
  const pre = print({ ...frames, RecordValve: 1 }).l
  const post = print({ ...frames, PlayValve: 1 }).l
  const both = print({ ...frames, RecordValve: 1, PlayValve: 2 }).l
  assert.ok(rms(pre.map((v, i) => v - post[i])) > .01)
  assert.ok(rms(pre.map((v, i) => v - both[i])) > .001)
  assert.deepEqual(print({ RecordValve: 1, PlayValve: 2, Stock: 1 }).l, print({}).l)
  const desk = m.tapeKernel(rate, false, 234)
  const x = Float32Array.from({ length: 128 }, (_, i) => .55 * Math.sin(i * .1))
  const l = new Float32Array(128), r = new Float32Array(128), zero = new Float32Array(128)
  let tail = 0
  for (let n = 0; n < 640; n++) {
    desk.process({ ...frames, RecordValve: 1, PlayValve: 2, Wear: 100 }, n < 20 ? x : zero, zero, l, r)
    assert.ok(r.every(v => v === 0))
    if (n > 500) tail = Math.max(tail, ...l.map(Math.abs))
  }
  assert.ok(tail < 1e-6, 'Silence after worn magnetic tape ' + tail)
})

// Reference voltages come from tests/fixtures/valves.cir in ngspice 42.
// The CI run needs only the minified processor and these measurements.
function fundamental(signal, first, end, radians) {
  let c = 0, s = 0
  for (let i = first; i < end; i++) {
    c += signal[i] * Math.cos(radians * i)
    s += signal[i] * Math.sin(radians * i)
  }
  return 2 * Math.hypot(c, s) / (end - first)
}

test('both valves follow the small-signal SPICE response through the Miller roll-off', () => {
  const rate = 96000, period = rate / 10
  const frequencies = [20, 1000, 9700, 15000, 20000]
  const radians = frequencies.map(hz => 2 * Math.PI * hz / rate)
  const input = Float64Array.from({ length: period }, (_, i) =>
    .0005 / 1.2 * radians.reduce((sum, a) => sum + Math.cos(a * i), 0))
  for (const [model, reference] of [
    [1, [-3.752703, 0, -.032994, -.082065, -.146821]],
    [2, [-3.622728, 0, .000496, -.001935, -.005197]],
  ]) {
    const tube = m.triode(rate)
    tube.set(model, 0, 1, .6)
    const output = new Float64Array(period)
    for (let p = 0; p < 6; p++) for (let i = 0; i < period; i++) output[i] = tube.tick(input[i])
    const levels = radians.map(a => db(fundamental(output, 0, period, a)))
    for (const [i, expected] of reference.entries()) {
      near(levels[i] - levels[1], expected, [.005, .001, .008, .025, .065][i])
    }
    assert.equal(tube.meter.faults, 0)
  }
})

test('a 75 mV pilot recovers from a 7.5 V burst like the independent SPICE circuit', () => {
  const rate = 96000, radians = 2 * Math.PI / 96
  const windows = [[1, 5], [5, 9], [10, 40], [40, 60], [70, 90], [140, 160]]
  for (const [model, means, peaks] of [
    [1, [180.52828, 198.92167, 217.89031, 259.38023, 205.82641, 182.46194],
      [4.184252, 86.125033, 67.94191, .339764, 3.425525, 4.155939]],
    [2, [160.94403, 163.39399, 167.53699, 168.79407, 162.6205, 161.05387],
      [.910304, 83.479814, 82.093008, .707465, .881962, .909184]],
  ]) {
    const tube = m.triode(rate)
    tube.set(model, 18, 1, .6)
    const plate = Float64Array.from({ length: rate * .16 }, (_, i) => {
      const ms = i / 96, envelope = Math.min(1, Math.max(0, Math.min(ms - 5, 40.05 - ms) * 20))
      tube.tick((.075 + 7.425 * envelope) * Math.sin(i * radians) / (1.2 * 10 ** .9))
      return tube.meter.plate
    })
    for (const [i, [start, stop]] of windows.entries()) {
      const a = start * 96, b = stop * 96
      near(plate.subarray(a, b).reduce((sum, x) => sum + x, 0) / (b - a), means[i], .005)
      near(fundamental(plate, a, b, radians), peaks[i], .003)
    }
    assert.equal(tube.meter.faults, 0)
  }
})

test('hard polarity changes and control edits leave no alternating tail at low rates', () => {
  for (const rate of [16000, 32000, 44100, 96000]) for (const model of [1, 2]) {
    const tube = m.triode(rate)
    for (let b = 0; b < 64; b++) {
      tube.set(model, 36, b & 2 ? .5 : 2, b & 1 ? 1 : 0)
      for (let j = 0; j < 128; j++) {
        const alternating = j & 1 ? -8 : 8
        const isolated = j === 0 ? (b & 1 ? -8 : 8) : 0
        assert.ok(Number.isFinite(tube.tick(b < 32 ? alternating : isolated)))
      }
    }
    tube.set(model, 0, 1, .6)
    for (let i = 0; i < rate; i++) tube.tick(0)
    for (let i = 0; i < 256; i++) assert.ok(Math.abs(tube.tick(0)) < 1e-6)
    assert.equal(tube.meter.faults, 0)
  }
})

test('cassette fields append after every legacy control, including the Noise Machine strip', () => {
  const addresses = Object.keys(m.defaults)
  const offset = addresses.findIndex(key => key.includes('TapeShell'))
  // The 1.32 room controls immediately follow the 49 cassette keys per strip.
  const tracks = [...m.mixerBuses.map(bus => bus.id), ...m.tapeReturns, 'Master']
  const end = offset + 49 * tracks.length
  const bank = addresses.slice(offset, end)
  assert.equal(bank.length, 49 * tracks.length)
  assert.deepEqual(addresses.slice(end), tracks.flatMap(id => [`audioFx${id}MistFocus`, `audioFx${id}MistMatch`]))
  assert.ok(bank.every(key => /Tape[AB]?Shell/.test(key)))
  assert.ok(bank.includes('audioFxNoiseMachineTapeShellStock'))
  assert.throws(() => m.readAppPatch({ audioTapeShellMonitor: 1.4 }, new Set(['audioTapeShellMonitor'])), /hardware/)
})

test('each tape panel, linked edit and rack switch addresses the same local head', () => {
  const owners = ['Master', ...m.mixerBuses.map(bus => bus.id), ...m.tapeReturns]
  const seen = new Set()
  for (const id of owners) {
    const power = m.tapePower(id)
    const wet = m.tapeReturns.includes(id)
    const prefix = wet ? `audio${id}` : id === 'Master' ? 'audioTape' : `audioFx${id}Tape`
    assert.equal(power, prefix + (wet ? 'HeadBypass' : 'Bypass'))
    const patch = m.deckProgram(id, { Record: 7 })
    const expected = new Set([power])
    assert.equal(patch[power], 0)
    if (!wet) {
      expected.add(prefix + 'Mix')
      assert.equal(patch[prefix + 'Mix'], 100)
    }
    for (const field of m.headKeys) {
      const key = m.deckKey(id, field)
      assert.equal(key, prefix + field)
      assert.ok(Object.hasOwn(m.defaults, key) && !seen.has(key), key)
      seen.add(key)
      if (field !== 'Group') expected.add(key)
    }
    assert.equal(patch[m.deckKey(id, 'Record')], 7)
    assert.deepEqual(new Set(Object.keys(patch)), expected)
  }
})

test('linked deck edits travel both ways, preserve local routing and defer to explicit scene assignments', () => {
  const a = m.deckKey('Falls', 'Record'), group = m.deckKey('Falls', 'Group')
  const initial = { ...m.defaults, audioTapeGroup: 3, audioTapeAGroup: 3, [group]: 3 }
  const changed = m.applyPatch(initial, { audioTapeRecord: 6, audioTapeTrim: -5, audioTapeMix: 40 })
  assert.equal(changed[a], 6)
  assert.equal(changed.audioTapeARecord, 6)
  assert.equal(changed.audioTapeATrim, 0)
  assert.equal(changed.audioTapeBRecord, 0)
  assert.equal(initial[a], 0)
  assert.equal(m.applyPatch(changed, { [a]: -4 }).audioTapeRecord, -4)
  const restored = m.applyPatch(changed, { audioTapeRecord: 2, audioTapeARecord: 3, [group]: 0 })
  assert.equal(restored.audioTapeARecord, 3)
  assert.equal(restored[a], 6)
  assert.equal(m.applyPatch(changed, m.tapePatch('Tape', { Quality: 1 })).audioTapeAQuality, 1)
})

test('differential crosstalk keeps the wet mono sum and cannot turn a clipped peak into an overload', () => {
  const n = 8192
  // Alternate opposite and equal polarities faster than the side filter settles.
  const l = Float32Array.from({ length: n }, (_, i) => i & 16 ? 3 : -3)
  const r = Float32Array.from(l, (_, i) => i & 8 ? 3 : -3)
  for (const rate of [44100, 48000, 96000]) {
    const render = (right, Leak, options = {}) => {
      const deck = m.createTapeDeck(rate, { extraOversampling: true, ...options })
      const a = l.slice(), b = l.slice()
      deck.process({ ...m.neutralTape, Clip: 1, Leak }, l, right, a, b)
      assert.equal(deck.faults, 0)
      return [a, b]
    }
    const enabled = { differentialCrosstalk: true }
    assert.deepEqual(render(r, 100), render(r, 100, { differentialCrosstalk: false }))
    assert.deepEqual(render(r, 0), render(r, 0, enabled))
    assert.deepEqual(render(l, 0), render(l, 100, enabled))
    const [a, b] = render(r, 0), [c, d] = render(r, 100, enabled)
    assert.ok(c.some((sample, i) => Math.abs(sample - a[i]) > .05))
    let max = 0, error = 0
    for (let i = 0; i < n; i++) {
      max = Math.max(max, Math.abs(c[i]), Math.abs(d[i]))
      error = Math.max(error, Math.abs(a[i] + b[i] - c[i] - d[i]))
    }
    assert.ok(max > .99 && max <= 1, String(max))
    assert.ok(error < 2e-7, String(error))
  }
})

test('differential crosstalk couples treble only on the wet path and glides back to isolation', () => {
  const rate = 48000
  function bleed(hz, patch = {}, options = {}) {
    const deck = m.createTapeDeck(rate, { differentialCrosstalk: true, ...options })
    const x = Float32Array.from({ length: 9600 }, (_, i) => .5 * Math.sin(2 * Math.PI * i * hz / rate))
    const zero = new Float32Array(x.length)
    const left = zero.slice(), right = zero.slice()
    const frame = { ...m.neutralTape, Leak: 100, ...patch }
    deck.process(frame, x, zero, left, right)
    const tail = new Float32Array(512)
    deck.process({ ...frame, Leak: 0 }, x.subarray(0, 512), zero.subarray(0, 512), tail.slice(), tail)
    assert.ok(tail.subarray(145).every(v => v === 0))
    return rms(right.subarray(rate / 10))
  }
  const treble = bleed(10000)
  assert.ok(treble > .02 && bleed(50) < treble * .02)
  near(bleed(10000, { Mix: 50 }, { mode: 'insert' }), treble / 2, 1e-7)
  for (const patch of [{ Machine: 6 }, { MediumOff: 1 }, { Mix: 0 }]) assert.equal(bleed(10000, patch), 0)
})

test('DAT changes clocks without leaking analog effects or disturbing the dry alignment', () => {
  const rate = 48000
  const plain = m.createTapeDeck(rate, { mode: 'insert' })
  const service = m.createTapeDeck(rate, { mode: 'insert' })
  const fixed = m.createTapeDeck(rate, { mode: 'insert' })
  const a = new Float32Array(128), b = a.slice(), c = a.slice(), right = a.slice()
  const input = a.slice(), zero = a.slice()
  let changed = false
  for (let n = 0; n < 30; n++) {
    for (let i = 0; i < input.length; i++) input[i] = .25 * Math.sin((128 * n + i) * .15)
    const frame = { ...base, Mix: 53, Machine: 6, Digital: Math.floor(n / 6) % 3 }
    plain.process(frame, input, zero, a, right)
    fixed.process({ ...frame, Digital: 0 }, input, zero, c, right)
    service.process({ ...frame, Quality: n % 3, Profile: (n + 1) % 3, Record: 18, Makeup: 1,
      Hiss: 75, Noise: 2, Leak: 100, Wow: 70, Flange: 1, Encode: 3, Decode: 6 }, input, zero, b, right)
    assert.deepEqual(a, b)
    assert.deepEqual(right, zero)
    assert.equal(service.meter.cents, 0)
    assert.ok(a.every(Number.isFinite))
    if (n > 6 && a.some((value, i) => Math.abs(value - c[i]) > .02)) changed = true
  }
  assert.ok(changed, 'changing DAT clocks must actually retime the signal')
})

test('the six recorder voicings survive physical head selection and the service codec', () => {
  const input = Float32Array.from({ length: 2048 }, (_, i) => .27 * Math.sin(.31 * i))
  for (const Profile of [0, 1]) {
    const prints = new Set()
    for (let Machine = 0; Machine <= 6; Machine++) {
      const deck = m.createTapeDeck(48000, { fixedQuality: 1 })
      const a = input.slice(), b = input.slice()
      deck.process({ ...base, Machine, Profile, Quality: 1, Saturation: 42, Encode: 3, Decode: 6 }, input, input, a, b)
      assert.deepEqual(a, b)
      assert.ok(a.every(Number.isFinite) && rms(a) > .001)
      prints.add(rms(a).toFixed(7))
    }
    assert.equal(prints.size, 7)
  }
})

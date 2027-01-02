// The sound of PUMPHOUSE, measured at its output, and the points that shape it on the panel.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { db, defaults, modules, rate, rms, tone } from './music-dsp.mjs'

// The face brings styles and drawings along. Here they are only text.
const asText = {
  name: 'styles-as-text',
  setup({ onLoad }) {
    onLoad({ filter: /\.(?:css|svg)$/ }, async ({ path }) => ({ contents: await readFile(path, 'utf8'), loader: 'text' }))
  },
}
const { pump, kernel, face } = await modules({
  pump: 'constellation/pumphouse', kernel: 'constellation/pumphouse-kernel', face: 'constellation/faces/pumphouse',
}, [asText])
const { device, scales } = pump
/** The filters of the amplifier are late by this many frames, whatever the settings. */
const late = kernel.tapsPerSide
const [Grab, Pump] = [0, 1]

/** Play a strip through the compressor in blocks of 128 frames, and a sidechain beside it. The
 * knee and the color are off unless a test asks for them, as both bend what is measured. */
function play(patch, strip, key, setup) {
  const engine = kernel.pumpKernel(rate, scales, kernel.keyFilters, kernel.halfTaps(late), kernel.aheadFrames)
  engine.configure({ ...defaults(device), ahead: 0, color: 0, knee: 0, ...patch })
  engine.listenTo(!!key)
  setup?.(engine)
  const out = new Float32Array(strip.length), right = new Float32Array(strip.length)
  const slices = []
  for (let i = 0; i < strip.length; i += 128) {
    const [a, b] = [strip, key].map(x => x?.subarray(i, i + 128))
    engine.render(a, a, b, b, out.subarray(i, i + 128), right.subarray(i, i + 128))
    if (i % 12800 === 0) slices.push(...engine.report().slices)
  }
  assert.deepEqual(out, right, 'both ears are turned down alike')
  return { engine, out, slices, dip: frame => -db(out[frame]) }
}
/** Full level from one frame until another. Through it the gain itself can be read. */
const gate = (frames, from = 0, to = frames) => Float32Array.from({ length: frames }, (_, i) => +(i >= from && i < to))
const near = (actual, wanted, within, text) =>
  assert.ok(Math.abs(actual - wanted) <= within, `${text}: ${actual.toFixed(3)} instead of ${wanted}`)

test('the attack takes the time on its dial and never goes deeper than Depth', () => {
  const from = 4800
  for (const circuit of [Grab, Pump]) for (const attack of [0, 37, 80]) {
    const text = ['Grab', 'Pump'][circuit] + ' at ' + scales.attack(attack).toFixed(2) + ' ms'
    const { out, dip } = play({ circuit, attack, threshold: -40, ratio: 20, depth: 20 }, gate(24000), gate(24000, from))
    assert.equal(out[from + late - 1], 1, text + ' waits for the hit')
    // 95 % of 20 dB, counted from the first frame of the hit
    const frames = Math.max(1, Math.round(scales.attack(attack) * rate / 1000))
    near(dip(from + late + frames - 1), 19, .7, text)
    near(dip(23999), 20, .01, text + ' at the end')
    assert.ok(-db(Math.min(...out.subarray(late))) < 20.01, text)
  }
})

test('lookahead is down before a hit comes through, and the mixer knows the delay', () => {
  const from = 4800
  for (const [ahead, frames] of kernel.aheadFrames.entries()) {
    const patch = { circuit: Grab, ahead, threshold: -40, ratio: 20, depth: 20 }
    const { out, dip } = play(patch, gate(9600, from))
    const first = out.findIndex(x => x !== 0)
    assert.equal(first - from, frames + late)
    assert.equal(device.latency({ ...defaults(device), ahead }), frames + late)
    // An attack of 0.3 ms has one frame without lookahead, and more than three times 0.3 ms with it.
    if (ahead) near(dip(first), 20, .01, frames + ' frames')
    else assert.ok(dip(first) < 5, 'the click of the hit gets through')
  }
})

test('Hold keeps a dip down, then the release follows its bend to zero', () => {
  const end = 9600, hold = 4800, release = 4800
  // The detector needs 2.4 ms to fall from 0 dB to where the dip wants to end.
  const settled = 115
  for (const [bend, half] of [[-100, 2.5], [0, 10], [100, 15.87]]) {
    const { dip } = play(
      { circuit: Grab, attack: 0, threshold: -40, ratio: 20, depth: 20, hold: 100, release: 50, bend },
      gate(28800), gate(28800, 0, end))
    const begin = end + late + settled + hold
    near(dip(begin - 200), 20, .01, 'held, bend ' + bend)
    near(dip(begin + release / 2), half, .5, 'halfway, bend ' + bend)
    near(dip(begin + release + 300), 0, .001, 'released, bend ' + bend)
  }
})

test('another strip works the compressor, and a silent one leaves the sound untouched', () => {
  const loud = tone(200, 9600, .9)
  const patch = { threshold: -40, ratio: 20, depth: 20 }
  const same = ({ out }) => assert.deepEqual(out.subarray(late), loud.subarray(0, loud.length - late))
  same(play(patch, loud, new Float32Array(9600)))
  // A strip that nothing plays into has no channels at all.
  same(play(patch, loud, undefined, engine => engine.listenTo(true)))
  assert.ok(rms(play(patch, loud).out, 4800) < .2 * rms(loud, 4800), 'Self hears its own strip')
  assert.ok(rms(play(patch, loud, gate(9600)).out, 4800) < .2 * rms(loud, 4800), 'the other strip')
})

test('the sidechain passes its gain and three filters as the panel draws them', () => {
  const patch = { keyGain: -6, keyLow: 30, bell: 55, bellGain: 12, bellWidth: 2, keyHigh: 80 }
  const filters = kernel.keyFilters(rate, { ...defaults(device), ...patch }, scales)
  for (const hz of [60, 160, 440, 900, 2500, 6000, 14000]) {
    const key = tone(hz, rate, .1)
    const { out } = play(patch, new Float32Array(rate), key, engine => engine.audition(true))
    near(db(rms(out, rate / 2)) - db(rms(key, rate / 2)), -6 + kernel.filterLevel(filters, hz, rate), .05, hz + ' Hz')
  }
  // A high cut keeps the hats from ducking anything.
  const hats = tone(8000, 24000, 1), strip = gate(24000)
  const duck = { threshold: -40, ratio: 20, depth: 20 }
  assert.ok(play(duck, strip, hats).dip(23999) > 19)
  near(play({ ...duck, keyHigh: 32 }, strip, hats).dip(23999), 0, 1e-6, 'behind the high cut')
})

test('Auto reaches Depth at any level and is back before the next hit', t => {
  const beat = rate / 2, hits = 16
  for (const circuit of [Grab, Pump]) for (const level of [.5, .05]) {
    const text = ['Grab', 'Pump'][circuit] + ' at ' + db(level).toFixed(0) + ' dBFS'
    // A kick: 60 Hz that dies away in 60 ms
    const key = Float32Array.from({ length: hits * beat }, (_, i) =>
      level * Math.sin(2 * Math.PI * 60 * (i % beat) / rate) * Math.exp(-(i % beat) / (.06 * rate)))
    const { engine, out } = play({ circuit, auto: 1, depth: 18, hold: 10, bend: 0 }, gate(key.length), key)
    for (let hit = hits - 4; hit < hits; hit++) {
      const beatOf = out.subarray(hit * beat + late, (hit + 1) * beat)
      near(-db(Math.min(...beatOf)), 18, .5, text + ' deepest')
      assert.ok(-db(beatOf[beat - 960 - late]) < .5, text + ' is not back 20 ms before the next hit')
    }
    const { release, threshold } = engine.report()
    t.diagnostic(`${text}: threshold ${threshold.toFixed(1)} dB, release ${release.toFixed(0)} ms`)
    near(release, .8 * 500 - 10 - scales.attack(37), 15, text + ' release')
  }
})

// The two curves of the amplifier at the plain rate, as Glue bends them. At full Color the
// drive is 1.7 for Grab and 0.95 for Pump.
const curves = [
  x => { const z = 1.7 * x, y = x / Math.sqrt(1 + z * z); return y * (1 + .19 * 1.7 * y) },
  x => { const z = .95 * x; return x / Math.sqrt(1 + z * z) * (1 - .28 * Math.abs(z) / (1 + Math.abs(z))) },
]

test('Color bends the wave in step with the rest, and folds back far less than at the plain rate', t => {
  const quiet = { threshold: 0, ratio: 1, depth: 0, color: 100 }
  const strength = (x, hz) => {
    let a = 0, b = 0
    // One tenth of a second, in which every multiple of 10 Hz fits
    for (let i = rate - 4800; i < rate; i++) {
      a += x[i] * Math.cos(2 * Math.PI * hz * i / rate)
      b += x[i] * Math.sin(2 * Math.PI * hz * i / rate)
    }
    return db(Math.hypot(a, b) / 2400)
  }
  for (const circuit of [Grab, Pump]) {
    const name = ['Grab', 'Pump'][circuit]
    // 3 kHz: its strong overtones stay below 24 kHz, so the plain curve is right there.
    const low = tone(3000, rate, .5), { out } = play({ ...quiet, circuit }, low)
    const wanted = low.map(curves[circuit])
    const mean = wanted.reduce((sum, x) => sum + x, 0) / rate
    const wrong = out.subarray(rate / 2).map((x, i) => x - (wanted[rate / 2 + i - late] - mean))
    assert.ok(db(rms(wrong)) < db(rms(low)) - 40, `${name} is off by ${(db(rms(wrong)) - db(rms(low))).toFixed(1)} dB`)

    // 11 kHz: what folds back lands between its overtones.
    const high = tone(11000, rate, .5)
    const folded = x => Math.max(...[4000, 7000, 15000, 18000, 19000].map(hz => strength(x, hz)))
    const [plain, ours] = [folded(high.map(curves[circuit])), folded(play({ ...quiet, circuit }, high).out)]
    t.diagnostic(`${name} at 11 kHz: folded ${ours.toFixed(1)} dB, at the plain rate ${plain.toFixed(1)} dB`)
    assert.ok(ours < plain - 15, name)
  }
})

test('the meter gets every peak, and silence or a broken sample leaves nothing behind', () => {
  const strip = gate(12928, 6400)
  const { engine, slices } = play({ threshold: -40, ratio: 20, depth: 20 }, strip)
  assert.equal(slices.length, 50 * kernel.sliceSize)
  const highest = field => Math.max(...slices.filter((_, i) => i % kernel.sliceSize === field))
  near(highest(0), 1, 1e-6, 'sidechain')
  near(highest(1), 1, 1e-6, 'input')
  near(highest(3), 20, .01, 'dip')
  const block = (input, outputs = [new Float32Array(128), new Float32Array(128)]) => {
    engine.render(input, input, undefined, undefined, ...outputs)
    return outputs[0]
  }
  const broken = new Float32Array(128).fill(.5)
  broken[40] = NaN
  for (const input of [broken, ...Array(4).fill(new Float32Array(128).fill(.001))]) assert.ok(block(input).every(Number.isFinite))
  // The strip has stopped. The release is over after a second.
  for (let i = 0; i < 400; i++) block(undefined)
  engine.report()
  assert.ok(block(undefined).every(x => x === 0))
  assert.ok(block(undefined).every(x => x === 0))
  assert.ok(engine.report().slices.every(x => x === 0))
})

test('the audio thread hears both inputs and answers the picture', () => {
  const processors = new Map(), sent = []
  const environment = {
    sampleRate: rate,
    AudioWorkletProcessor: class { port = { postMessage: data => sent.push(data) } },
    registerProcessor: (name, processor) => processors.set(name, processor),
  }
  runInNewContext(pump.pumpSource(), environment, { filename: 'pumphouse-worklet.js' })
  const unit = new (processors.get('wf-pumphouse'))()
  const tell = data => unit.port.onmessage({ data })
  const loud = new Float32Array(128).fill(.5), silent = new Float32Array(128)
  const run = key => {
    const out = [new Float32Array(128), new Float32Array(128)]
    for (let i = 0; i < 40; i++) assert.equal(unit.process([[loud, loud], key], [out]), true)
    return out[1][127]
  }
  tell({ patch: { ...defaults(device), color: 0, threshold: -40, ratio: 20, depth: 20 } })
  assert.ok(run([]) < .06, 'Self')
  tell({ outside: true })
  for (let i = 0; i < 20; i++) run([silent, silent])
  near(run([silent, silent]), .5, 1e-6, 'a silent sidechain')
  assert.ok(run([loud, loud]) < .06, 'a loud sidechain')
  tell({ read: true })
  assert.equal(sent.length, 1)
  assert.ok(sent[0].slices.length > 0 && Number.isFinite(sent[0].release))
  tell(null)
  assert.equal(unit.process([[loud, loud], []], [[silent, silent]]), false)
})

test('taking hold of a point on the panel moves nothing until it is dragged', () => {
  const start = defaults(device)
  const patches = [start, ...device.presets.map(({ patch }) => ({ ...start, ...patch })),
    { ...start, attack: 0, hold: 0, release: 0, bend: -100, depth: 48, keyLow: 0, bell: 0, bellGain: -18, keyHigh: 0 },
    { ...start, attack: 100, hold: 200, release: 100, bend: 100, depth: 1, keyLow: 100, bell: 100, bellGain: 18, keyHigh: 100 }]
  for (const patch of patches) for (const [name, grip] of Object.entries({ ...face.dipGrips(patch), ...face.earGrips(patch, rate) })) {
    const moved = grip.move(grip, patch)
    assert.ok(Object.keys(moved).length, name)
    for (const [key, value] of Object.entries(moved)) near(value, patch[key], 1e-9, name + ' ' + key)
    for (const at of [{ x: -500, y: -500 }, { x: 900, y: 900 }]) for (const [key, value] of Object.entries(grip.move(at, patch))) {
      const { min, max } = device.dials.find(dial => dial.key === key)
      assert.ok(value >= min && value <= max, `${name} takes ${key} to ${value}`)
    }
  }
})

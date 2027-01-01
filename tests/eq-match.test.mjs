import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/audio/eq-match'
      export { masterResponse, matchedCoefficients } from './packages/waterfall-core/src/audio/mastering'
      export { stereoSpectrum } from './packages/waterfall-core/src/sim/audio-nodes'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { averageSpectrum, fitBands, matchCurve, matchError, masterResponse, matchedCoefficients, stereoSpectrum } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const rate = 48000, size = 8192, columns = 512
const hzAt = i => 20 * 1000 ** ((i + .5) / columns)
const levels = fn => Float32Array.from({ length: columns }, (_, i) => fn(hzAt(i)))
const pink = levels(hz => -30 - 10 * Math.log10(hz / 100))
const silence = levels(() => -Infinity)
const largest = list => list.reduce((peak, v) => Math.max(peak, Math.abs(v)), 0)
const response = (bands, at = rate) => masterResponse(bands, at, 5, false, 1, 0)

function random(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32
  }
}
// White noise with a gentle fall towards the top.
function noise(seconds, seed) {
  const next = random(seed), x = new Float32Array(seconds * rate)
  let slow = 0
  for (let i = 0; i < x.length; i++) {
    const white = next() * 2 - 1
    slow = .97 * slow + white * .1
    x[i] = (slow + white * .1) * .5
  }
  return x
}
function filter(x, bands, gain = 1) {
  const y = Float64Array.from(x, v => v * gain)
  for (const band of bands) {
    const [b0, b1, b2, , a1, a2] = matchedCoefficients(band, rate)
    let u = 0, v = 0
    for (let i = 0; i < y.length; i++) {
      const input = y[i], out = input * b0 + u
      u = input * b1 - out * a1 + v
      v = input * b2 - out * a2
      y[i] = out
    }
  }
  return Float32Array.from(y)
}
// Read the samples as the EQ window does, through the same analyser math.
function listen(x, average = averageSpectrum(columns)) {
  const read = stereoSpectrum(rate, size), bins = new Float32Array(columns)
  for (let i = 0; i + size <= x.length; i += size) {
    const frame = x.subarray(i, i + size)
    read(frame, frame, bins)
    average.add(bins, size / rate)
  }
  return average.read()
}
function checkBands(bands, most = 8) {
  assert.ok(bands.length <= most)
  assert.ok(bands.filter(({ type }) => type === 'lowshelf').length <= 1)
  assert.ok(bands.filter(({ type }) => type === 'highshelf').length <= 1)
  for (const { type, hz, gain, q } of bands) {
    assert.ok(['lowshelf', 'peaking', 'highshelf'].includes(type), type)
    assert.ok(hz >= 20 && hz <= 20000 && Number.isInteger(hz), 'hz ' + hz)
    assert.ok(Math.abs(gain) <= 24, 'gain ' + gain)
    assert.ok(type === 'peaking' ? q >= .05 && q <= 20 : q >= .35 && q <= 1.41, `${type} q ${q}`)
  }
}

const samples = noise(40, 7), others = noise(40, 99)
const take = listen(samples), other = listen(others)

test('noise through a known EQ is matched back within 1 dB from 60 Hz to 14 kHz', () => {
  const known = [
    { type: 'lowshelf', hz: 130, gain: 4, q: .7 }, { type: 'peaking', hz: 420, gain: -5, q: 1.2 },
    { type: 'peaking', hz: 2800, gain: 4, q: 1 }, { type: 'highshelf', hz: 9000, gain: -3, q: .7 },
  ]
  const want = response(known)
  // A separate take, 20 dB quieter. Only the balance may carry over.
  const reference = listen(filter(others, known, .1))
  const curve = matchCurve(take.levels, reference.levels)
  const bands = fitBands(curve, { rate })
  checkBands(bands)
  assert.ok(bands.length <= 6, `${bands.length} bands`)
  const got = response(bands), offset = curve.level + 20
  assert.ok(Math.abs(offset) < 1.5, `level ${curve.level}`)
  let worst = 0
  for (let i = 0; i <= 200; i++) {
    const hz = 60 * (14000 / 60) ** (i / 200)
    worst = Math.max(worst, Math.abs(got(hz) - want(hz) + offset))
  }
  assert.ok(worst < 1, `worst error ${worst} dB`)
})

test('equal spectra, two takes of one sound and loudness alone need no bands', () => {
  const same = matchCurve(take.levels, take.levels)
  assert.equal(largest(same.db), 0)
  assert.equal(same.level, 0)
  assert.deepEqual(fitBands(same), [])
  const takes = matchCurve(take.levels, other.levels)
  assert.ok(largest(takes.db) < .75, `${largest(takes.db)} dB between two takes`)
  assert.deepEqual(fitBands(takes), [])
  for (const gain of [.05, .3, 2]) {
    const curve = matchCurve(take.levels, listen(filter(samples, [], gain)).levels)
    assert.ok(Math.abs(curve.level - 20 * Math.log10(gain)) < .05)
    assert.ok(largest(curve.db) < .05, `gain ${gain} left ${largest(curve.db)} dB`)
    assert.deepEqual(fitBands(curve), [])
  }
})

test('silence and missing parts give nothing, never a boost', () => {
  const nothing = [silence, levels(() => NaN), [], new Array(columns).fill(null), levels(() => -400),
    levels(hz => Math.abs(Math.log2(hz / 1000)) < .02 ? -10 : -Infinity)]
  for (const empty of nothing) for (const [a, b] of [[empty, pink], [pink, empty], [empty, empty]]) {
    const curve = matchCurve(a, b)
    assert.equal(largest(curve.db), 0)
    assert.equal(largest(curve.weight), 0)
    assert.deepEqual(fitBands(curve), [])
  }
  // One side stops at 200 Hz or 9 kHz. The shared part is equal.
  for (const has of [hz => hz > 200, hz => hz < 9000]) {
    const part = levels(hz => has(hz) ? -30 - 10 * Math.log10(hz / 100) : -Infinity)
    for (const curve of [matchCurve(part, pink), matchCurve(pink, part)]) {
      assert.ok(largest(curve.db) < .5, `${largest(curve.db)} dB at the edge`)
      assert.deepEqual(fitBands(curve), [])
      curve.hz.forEach((hz, i) => { if (!has(hz)) assert.equal(curve.weight[i], 0) })
    }
  }
  assert.deepEqual(fitBands({ hz: [], db: [] }), [])
  assert.deepEqual(fitBands({ hz: [100, 1000], db: [NaN, Infinity] }), [])
})

test('the average ignores pauses, weighs by time and survives being saved', () => {
  const average = averageSpectrum(columns), loud = pink.map(db => 1 + db / 96), quiet = loud.map(v => v - 20 / 96)
  const none = new Float32Array(columns)
  assert.deepEqual([...average.read().levels], [...silence])
  assert.equal(average.add(none, 1 / 30), false)
  assert.equal(average.add(loud, 0), false)
  assert.equal(average.add(loud, NaN), false)
  assert.equal(average.read().seconds, 0)
  assert.throws(() => average.add(new Float32Array(3), .1), RangeError)
  assert.throws(() => averageSpectrum(4), RangeError)
  for (let i = 0; i < 40; i++) assert.equal(average.add(loud, .1), true)
  const before = average.read()
  assert.ok(Math.abs(before.seconds - 4) < 1e-9)
  for (const [i, db] of before.levels.entries()) assert.ok(Math.abs(db - pink[i]) < .001)
  for (let i = 0; i < 100; i++) average.add(none, .1)
  assert.deepEqual(average.read(), before)
  // Three times as long at 20 dB less leaves 1.03 quarters of the power.
  for (let i = 0; i < 120; i++) average.add(quiet, .1)
  assert.ok(Math.abs(average.read().levels[100] - pink[100] - 10 * Math.log10(1.03 / 4)) < .001)
  // A hidden tab may report one very long frame.
  average.clear()
  average.add(loud, 60)
  assert.equal(average.read().seconds, .25)
  average.clear()
  assert.equal(average.read().seconds, 0)

  const gap = levels(hz => hz < 9000 ? -30 : -Infinity)
  const saved = JSON.parse(JSON.stringify(Array.from(gap)))
  assert.deepEqual(matchCurve(pink, saved), matchCurve(pink, gap))
})

test('settled rises with steady sound and waits while the sound still changes', () => {
  function run(seconds, level) {
    const average = averageSpectrum(columns)
    for (let i = 0; i < seconds * 30; i++) {
      const db = level(i / 30)
      average.add(pink.map((v, j) => 1 + (v + (j < columns / 2 ? db : -db)) / 96), 1 / 30)
    }
    return average.read().settled
  }
  assert.equal(run(1, () => 0), 0)
  const early = run(3.1, () => 0)
  assert.ok(early > .3 && early < 1, `early ${early}`)
  assert.equal(run(6, () => 0), 1)
  const wander = t => 8 * Math.sin(t * .7)
  const some = run(8, wander), more = run(40, wander)
  assert.ok(some < .5, `changing sound after 8 s: ${some}`)
  assert.ok(more > some && more <= 1, `${some} then ${more}`)
  assert.ok(take.settled > .95, `noise ${take.settled}`)
})

test('strength scales the curve and the limit holds', () => {
  const steep = levels(hz => -30 - 10 * Math.log10(hz / 100) + 5 * Math.log2(hz / 1000))
  const whole = matchCurve(pink, steep), half = matchCurve(pink, steep, { strength: 50 })
  assert.ok(Math.abs(largest(whole.db) - 12) < 1e-9)
  for (const [i, db] of half.db.entries()) assert.ok(Math.abs(db - whole.db[i] / 2) < 1e-9)
  assert.equal(largest(matchCurve(pink, steep, { strength: 0 }).db), 0)
  assert.ok(largest(matchCurve(pink, steep, { limit: 3 }).db) <= 3)
  assert.ok(largest(matchCurve(pink, steep, { limit: 99, strength: 400 }).db) <= 24)
  // A narrow resonance keeps about a third of an octave of its width.
  const ring = matchCurve(pink, levels(hz => -30 - 10 * Math.log10(hz / 100) + (Math.abs(Math.log2(hz / 1000)) < .03 ? 12 : 0)))
  assert.ok(largest(ring.db) > 3 && largest(ring.db) < 8, `${largest(ring.db)} dB`)
})

test('a hair more level never flips the balance between two regions', () => {
  // Bass and treble with nothing between them, and a reference with 12 dB less treble. As the reference
  // gets quieter its treble fades out of the count, so the weight moves from one region to the other.
  const source = levels(hz => hz < 40 || hz > 250 && hz < 820 || hz > 16000 ? -Infinity : -40 - 10 * Math.log10(hz / 100))
  const curve = all => matchCurve(source, source.map((db, i) => db + all - (hzAt(i) > 500 ? 12 : 0)))
  const at = hz => Math.round(Math.log2(hz / 20) * 12)
  let last, low = Infinity, high = -Infinity
  for (let all = 0; all > -40; all -= .1) {
    const { db } = curve(all)
    assert.ok(db[at(80)] >= -.01 && db[at(4000)] <= .01, 'bass never down, treble never up')
    if (last) for (const hz of [80, 4000])
      assert.ok(Math.abs(db[at(hz)] - last[at(hz)]) < .5, `${hz} Hz at ${all.toFixed(1)} dB: ${last[at(hz)].toFixed(2)} to ${db[at(hz)].toFixed(2)}`)
    low = Math.min(low, db[at(80)])
    high = Math.max(high, db[at(80)])
    last = db
  }
  assert.ok(low < 1 && high > 11, 'the weight does move over: ' + low.toFixed(2) + ' to ' + high.toFixed(2))
})

test('a few bands are enough for a simple curve', () => {
  const hz = Array.from({ length: 121 }, (_, i) => 20 * 1000 ** (i / 120))
  for (const band of [
    { type: 'peaking', hz: 1000, gain: 6, q: 2 }, { type: 'peaking', hz: 90, gain: -9, q: .7 },
    { type: 'lowshelf', hz: 200, gain: 5, q: .7 }, { type: 'highshelf', hz: 6000, gain: -4, q: .7 },
  ]) for (const at of [44100, 48000, 96000]) {
    const curve = { hz, db: hz.map(response([band], at)) }
    const [fit, ...rest] = fitBands(curve, { rate: at })
    assert.deepEqual(rest, [])
    assert.equal(fit.type, band.type)
    assert.ok(Math.abs(Math.log2(fit.hz / band.hz)) < .05 && Math.abs(fit.gain - band.gain) < .25, JSON.stringify(fit))
    assert.ok(matchError(curve, [fit], at).peak < .3)
  }
})

test('random and broken curves keep every limit and repeat exactly', () => {
  const next = random(3), times = []
  const hz = Array.from({ length: 121 }, (_, i) => 20 * 1000 ** (i / 120))
  for (let run = 0; run < 40; run++) {
    let level = 0
    const spread = 2 ** (run % 6)
    const db = hz.map(() => {
      level = level * .9 + (next() - .5) * spread
      return run % 10 === 9 && next() < .1 ? [NaN, Infinity, -Infinity, 1e9][Math.floor(next() * 4)] : level
    })
    const curve = { hz, db, weight: hz.map(() => next()) }
    const most = run % 9, at = [32000, 44100, 48000, 192000][run % 4]
    const start = process.cpuUsage().user
    const bands = fitBands(curve, { rate: at, bands: most })
    times.push((process.cpuUsage().user - start) / 1000)
    checkBands(bands, most)
    assert.deepEqual(fitBands(curve, { rate: at, bands: most }), bands)
    const { rms, peak } = matchError(curve, bands, at), flat = matchError(curve, [], at)
    assert.ok(Number.isFinite(rms) && Number.isFinite(peak))
    // Rounding to the dials may cost a hair on a curve that is almost flat.
    assert.ok(rms <= flat.rms + .02, `run ${run}: ${rms} against ${flat.rms}`)
    const got = response(bands, at)
    for (const f of hz) assert.ok(Math.abs(got(Math.min(f, at * .49))) < 48)
  }
  times.sort((a, b) => a - b)
  assert.ok(times[20] < 50, `half of the fits took over ${times[20]} ms of processor time`)
  for (const pair of [[pink, take.levels], [take.levels, other.levels]]) assert.deepEqual(matchCurve(...pair), matchCurve(...pair))
})

test('the reported error is the distance from the real engine response', () => {
  const curve = matchCurve(pink, levels(hz => -30 - 10 * Math.log10(hz / 100) + 6 * Math.sin(Math.log2(hz / 60) * 1.3)))
  const bands = fitBands(curve), real = response(bands)
  const { peak, rms } = matchError(curve, bands)
  let worst = 0
  curve.hz.forEach((hz, i) => {
    if (hz >= 40 && hz <= 16000) worst = Math.max(worst, Math.abs(real(hz) - curve.db[i]))
  })
  assert.ok(Math.abs(worst - peak) < 1e-6, `${worst} and ${peak}`)
  assert.ok(rms < .3 && peak < 1, `rms ${rms}, peak ${peak}`)
})

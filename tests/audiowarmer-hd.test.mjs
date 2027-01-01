/** Original HD in AUDIOWARMER: the soft bend with less folding, beside the five warmers of saved songs. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['audiowarmer-catalog', 'audiowarmer-processor', 'audiowarmer-color', 'insert-design', 'settings', 'route-value']
      .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n') + `\nexport { shifted } from './packages/waterfall-core/src/controls/control-frame'`,
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const hd = m.warmModels.indexOf('Original HD')
const flat = { ...m.audiowarmer.defaults, audioWarmLow: 0, audioWarmHigh: 0, audioWarmCeiling: 0 }
const warmth = db => ({ audioWarmBands: 1, audioWarmLowBend: db, audioWarmMidBend: db, audioWarmHighBend: db })
const db = x => 20 * Math.log10(x)
const loudest = x => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)

function render(s, input, rate = 48000, right) {
  const dsp = m.makeWarmth(rate, s), l = new Float32Array(input.length), r = new Float32Array(input.length)
  for (let i = 0; i + 128 <= input.length; i += 128) {
    const part = x => x.subarray(i, i + 128)
    dsp.process(i / rate, part(input), right && part(right), part(l), part(r))
  }
  return l
}
const blocks = seconds => Math.floor(seconds * 375) * 128

// Tones sit on odd bins of the last N samples, so everything they make lands on a
// bin of its own. A Blackman-Harris window keeps a slow drift of the gain out.
const N = 32768
const bin = hz => Math.round(hz * N / 48000) | 1
const tones = (bins, level, seconds = 3) => Float32Array.from({ length: blocks(seconds) }, (_, i) =>
  bins.reduce((sum, b) => sum + level * Math.sin(2 * Math.PI * (b * i % N) / N), 0))
function spectrum(x) {
  const re = new Float64Array(N), im = new Float64Array(N)
  for (let i = 0; i < N; i++) {
    const t = 2 * Math.PI * i / N
    re[i] = x[x.length - N + i] * (.35875 - .48829 * Math.cos(t) + .14128 * Math.cos(2 * t) - .01168 * Math.cos(3 * t))
  }
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1
    for (; j & b; b >>= 1) j ^= b
    j ^= b
    if (i < j) [re[i], re[j]] = [re[j], re[i]]
  }
  for (let size = 2; size <= N; size *= 2) {
    const half = size / 2
    for (let k = 0; k < half; k++) {
      const c = Math.cos(2 * Math.PI * k / size), s = -Math.sin(2 * Math.PI * k / size)
      for (let p = k; p < N; p += size) {
        const q = p + half, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c
        re[q] = re[p] - x
        im[q] = im[p] - y
        re[p] += x
        im[p] += y
      }
    }
  }
  return Float64Array.from({ length: N / 2 }, (_, k) => re[k] ** 2 + im[k] ** 2)
}
const level = (p, b) => {
  let sum = 0
  for (let k = b - 5; k <= b + 5; k++) sum += p[k] ?? 0
  return Math.sqrt(sum)
}
/** Folded tones below 20 kHz against the sound itself, in dB. */
function folding(x, bins) {
  const p = spectrum(x), own = new Uint8Array(N / 2), folded = new Uint8Array(N / 2)
  const mark = (row, b) => row.fill(1, Math.max(0, b - 5), b + 6)
  const orders = bins.length === 1 ? 200 : 30
  for (let i = -orders; i <= orders; i++) for (let j = bins.length === 1 ? 0 : -orders; j <= (bins.length === 1 ? 0 : orders); j++) {
    const b = Math.abs(i * bins[0] + j * (bins[1] ?? 0)), back = b % N
    mark(b < N / 2 ? own : folded, Math.min(back, N - back))
  }
  let good = 0, bad = 0
  for (let k = 8; k < 20000 * N / 48000; k++) {
    if (own[k]) good += p[k]
    else if (folded[k]) bad += p[k]
  }
  return 10 * Math.log10(bad / good)
}

test('Original HD is the last warmer in the list and never the first choice', () => {
  assert.deepEqual(m.warmModels, ['Original', 'Studio 15', 'Triode', 'Line Iron', 'Germanium', 'Original HD'])
  for (const id of [...m.channelIds, 'Master']) {
    const key = m.deviceKeys(id).audioWarmModel
    assert.equal(m.defaults[key], 0, key)
    assert.deepEqual(m.controls[key].slice(1, 4), [0, 5, 1], key)
    // Songs with a relative route on this dial were made when it had five places.
    for (const from of [0, 2, 4]) for (const delta of [-1, -.25, 0, .25, .6, 1]) {
      const expected = Math.max(0, Math.min(4, Math.round(from + 4 * delta)))
      assert.equal(m.combineRoutes(key, from, 0, 0, delta, false), expected, key)
      assert.equal(m.shifted(key, from, delta), expected, key)
    }
    assert.equal(m.combineRoutes(key, 5, 0, 0, 0, false), 5, 'a route at rest leaves the new choice alone')
    assert.equal(m.detectorValue(key, 0, 1, 1, 1, { min: 0, max: 5, scale: 1, curve: 1 }), 5, 'a mapping can reach it')
  }
})

test('the five earlier warmers keep every bit of the sound that saved songs were mixed with', () => {
  // Printed by the kernel of commit 7ce0701f1.
  const prints = {
    44100: ['1a97103945b1', 'ab5cb043a1c5', '62d809390792', 'ba53b36f3392', '5f0c58fa0d5e'],
    48000: ['4ebf4c5d1ac0', 'e1246e599a01', 'faad6d4676fc', '51669094daa9', 'a60f08c5d5b6'],
    96000: ['2802abb4424f', '008d4f3dff8e', 'd2ec8b31e08b', 'c8b273aa438b', '6b7481da3e93'],
  }
  let seed = 1
  const roll = () => {
    seed = Math.imul(48271, seed) >>> 0
    return seed / 4294967296
  }
  for (const rate of [44100, 48000, 96000]) for (let model = 0; model < 5; model++) {
    seed = 77 + model
    const hash = createHash('sha256')
    for (const patch of [
      {}, { ...warmth(9), audioWarmDrive: 24, audioWarmMix: 60 },
      { audioWarmMachine: 1 + model, audioWarmDrive: 20, audioWarmOutput: 6, audioWarmCeiling: -6 },
      { audioWarmMachine: 6 - model, audioWarmDrive: 33, audioWarmValve: 1 + model % 2, audioWarmStock: 1, ...warmth(3) },
    ]) {
      const s = { ...m.audiowarmer.defaults, audioWarmModel: model, ...patch }
      const dsp = m.makeWarmth(rate, s), l = new Float32Array(128), r = new Float32Array(128)
      const left = new Float32Array(128), right = new Float32Array(128)
      for (let i = 0; i < 48; i++) {
        for (let j = 0; j < 128; j++) {
          left[j] = i % 24 > 20 ? 0 : .5 * Math.sin((128 * i + j) * .061) + .5 * (roll() - .5)
          right[j] = .7 * left[j]
        }
        // Then go through the neighbors while it plays.
        if (i === 30) dsp.update({ ...s, audioWarmModel: (model + 1) % 5, audioWarmBands: 1 - s.audioWarmBands })
        if (i === 40) dsp.update({ ...s, audioWarmMachine: 0, audioWarmMix: 35 })
        dsp.process(0, left, right, l, r)
        hash.update(new Uint8Array(l.buffer)).update(new Uint8Array(r.buffer)).update(new Uint8Array(dsp.meter.buffer))
      }
    }
    assert.equal(hash.digest('hex').slice(0, 12), prints[rate][model], `${m.warmModels[model]} at ${rate} Hz`)
  }
})

test('Original HD folds far less of loud highs back into the sound', () => {
  const hot = { ...flat, audioWarmDrive: 36 }, desk = { ...flat, audioWarmDrive: 24, audioWarmMachine: 1 }
  // The dials, the tone, and by how many dB the folded tones have to fall at least
  for (const [s, hz, less] of [
    [hot, [9810], 17], [hot, [12670], 23], [hot, [15070], 20], [{ ...flat, audioWarmDrive: 24 }, [15070], 18],
    [{ ...flat, ...warmth(24), audioWarmDrive: 18 }, [4730], 17], [{ ...flat, ...warmth(24), audioWarmDrive: 18 }, [12670], 22],
    [{ ...flat, ...warmth(12), audioWarmDrive: 18 }, [12670], 20],
    [desk, [4730], 8], [desk, [7090], 10], [desk, [12670], 8],
    // With a quick release the compressor itself makes more side tones than the bend folds.
    [{ ...hot, audioWarmSpeed: 0, audioWarmRelease: 4 }, [9810, 11230], 10],
    // Nothing to gain where the compressor sets the floor, and nothing to lose
    [flat, [997], -.5], [hot, [2470], -.5],
  ]) {
    const bins = hz.map(bin), input = tones(bins, .4 / bins.length)
    const [old, now] = [0, hd].map(audioWarmModel => folding(render({ ...s, audioWarmModel }, input), bins))
    assert.ok(old - now > less, `${hz} Hz: ${old.toFixed(1)} dB, now ${now.toFixed(1)}`)
  }
})

test('Original HD is as loud and as bright as Original', () => {
  for (const hz of [110, 3010, 9970]) for (const patch of [
    { audioWarmDrive: 0 }, {}, { audioWarmDrive: 36 }, { audioWarmDrive: 24, audioWarmMix: 50 }, { audioWarmDrive: 18, ...warmth(12) },
    { audioWarmDrive: 24, audioWarmMachine: 1 }, { audioWarmDrive: 24, audioWarmMachine: 6 },
  ]) {
    const b = bin(hz), input = tones([b], .3, 2)
    const [old, now] = [0, hd].map(audioWarmModel => spectrum(render({ ...flat, ...patch, audioWarmModel }, input)))
    const apart = db(level(now, b) / level(old, b)), third = 3 * hz < 10000 ? db(level(now, 3 * b) / level(old, 3 * b)) : 0
    // Their loudness meters differ. Original ends .1 dB under the sound it got, and Original HD closer.
    assert.ok(Math.abs(apart) < .15, `${hz} Hz ${JSON.stringify(patch)}: ${apart} dB`)
    assert.ok(patch.audioWarmDrive === 0 || Math.abs(third) < .2, `third harmonic of ${hz} Hz ${JSON.stringify(patch)}: ${third} dB`)
  }
  // All at once and quiet, so that the loudness match cannot hide a tilt
  const bins = [110, 997, 3010, 5030, 7990, 9970, 14990, 19870].map(bin), input = tones(bins, .0004, 2)
  for (const patch of [{}, warmth(12), { audioWarmMachine: 1 }]) {
    const [old, now] = [0, hd].map(audioWarmModel => spectrum(render({ ...flat, ...patch, audioWarmDrive: 0, audioWarmModel }, input)))
    for (const b of bins) assert.ok(Math.abs(db(level(now, b) / level(old, b))) < .06, `${b * 48000 / N} Hz ${db(level(now, b) / level(old, b))}`)
  }
})

test('the original in the blend waits for Original HD and loses the same treble', () => {
  let seed = 5
  const quiet = Float32Array.from({ length: blocks(3) }, () => {
    seed = seed * 16807 % 2147483647
    return 2e-5 * (seed / 1073741824 - 1)
  })
  for (const rate of [44100, 48000]) for (const patch of [{}, warmth(12), { audioWarmMachine: 1 }]) {
    const [wet, dry] = [100, 0].map(audioWarmMix => render({ ...flat, ...patch, audioWarmDrive: 0, audioWarmModel: hd, audioWarmMix }, quiet, rate).subarray(-N))
    let cross = 0, power = 0, left = 0
    for (let i = 0; i < N; i++) {
      cross += wet[i] * dry[i]
      power += dry[i] * dry[i]
    }
    for (let i = 0; i < N; i++) left += (wet[i] - cross / power * dry[i]) ** 2
    assert.ok(10 * Math.log10(left / power) < -85, `${rate} Hz ${JSON.stringify(patch)}: ${10 * Math.log10(left / power)} dB left`)
  }
})

test('Original HD stays calm on silence, a constant, full scale, tiny steps and broken samples', () => {
  const all = { ...flat, ...warmth(24), audioWarmMachine: 1, audioWarmDrive: 36, audioWarmOutput: 18, audioWarmCeiling: -6, audioWarmModel: hd }
  let seed = 9
  const roll = () => {
    seed = seed * 16807 % 2147483647
    return 2 * seed / 2147483647 - 1
  }
  for (const rate of [8000, 44100, 48000, 96000, 192000]) for (const s of [{ ...flat, audioWarmModel: hd }, all, { ...all, audioWarmMix: 40 }]) {
    const make = f => Float32Array.from({ length: 128 * 150 }, (_, i) => f(i)), top = 10 ** (s.audioWarmCeiling / 20) + 1e-6
    assert.equal(loudest(render(s, make(() => 0), rate)), 0)
    const still = render(s, make(() => 1), rate)
    assert.ok(still.every(Number.isFinite) && loudest(still) <= top)
    for (const f of [() => roll(), i => i % 7 < 3 ? 1 : -1, i => i % 2 ? 8 : -8, i => 1e-5 * Math.sin(i * .3), () => 1e-30 * roll()]) {
      const out = render(s, make(f), rate)
      assert.ok(out.every(Number.isFinite) && loudest(out) <= top, `${loudest(out)} at ${rate} Hz`)
    }
    for (const broken of [NaN, Infinity, -Infinity]) {
      const out = render(s, make(i => i === 700 ? broken : .1 * Math.sin(i * .3)), rate)
      assert.ok(out.every(Number.isFinite) && loudest(out.subarray(1280)) > 0, String(broken))
    }
  }
  // Steps between samples on both sides of the limit where the knee changes its sum
  for (const size of [1e-3, 1e-4, 2e-5, 1e-6]) {
    const s = { ...flat, audioWarmDrive: 0, audioWarmMachine: 1 }, input = tones([bin(997)], size, 2)
    const p = spectrum(render({ ...s, audioWarmModel: hd }, input)), own = level(p, bin(997))
    assert.ok(db(level(p, bin(7001)) / own) < -90, `noise at ${size}: ${db(level(p, bin(7001)) / own)}`)
  }
  // A constant leaves no offset once it has gone.
  const sound = new Float32Array(blocks(2.5)).fill(.4, 0, blocks(.5))
  assert.ok(loudest(render({ ...all, audioWarmMix: 100 }, sound).subarray(-4800)) < 1e-6)
})

test('changing to Original HD and back while it plays makes no click', () => {
  const input = tones([bin(440)], .3, 1.5), s = { ...flat, ...warmth(9), audioWarmDrive: 18, audioWarmMachine: 1, audioWarmMix: 70 }
  const steepest = change => {
    const dsp = m.makeWarmth(48000, { ...s, audioWarmModel: change ? 0 : hd }), out = new Float32Array(input.length), other = new Float32Array(128)
    for (let i = 0; i < input.length; i += 128) {
      if (change && i >= 48000 && i % 1920 < 128) dsp.update({ ...s, audioWarmModel: Math.floor(i / 1920) % 2 ? hd : 0 })
      dsp.process(0, input.subarray(i, i + 128), undefined, out.subarray(i, i + 128), other)
    }
    // A click shows in the second difference, which stays small for a low note.
    let most = 0
    for (let i = 48002; i < out.length; i++) most = Math.max(most, Math.abs(out[i] - 2 * out[i - 1] + out[i - 2]))
    return most
  }
  const [moving, resting] = [steepest(true), steepest(false)]
  assert.ok(moving < 1.05 * resting, `${moving} against ${resting}`)
})

test('a loud entry after a quiet part comes in at its own level', () => {
  const quiet = 3, seconds = 5
  const input = Float32Array.from({ length: blocks(seconds) }, (_, i) =>
    (i < quiet * 48000 ? .003 : .25) * Math.sin(2 * Math.PI * 1000 * i / 48000))
  const gain = (out, from, to) => {
    let before = 0, after = 0
    for (let i = Math.round((quiet + from) * 48000); i < (quiet + to) * 48000; i++) {
      before += input[i] ** 2
      after += out[i] ** 2
    }
    return 10 * Math.log10(after / before)
  }
  for (const [name, extra] of [['Heat 12', { audioWarmDrive: 12 }], ['Heat 24', { audioWarmDrive: 24 }],
    ['Heat 36', { audioWarmDrive: 36 }], ['CR-1604', { audioWarmDrive: 24, audioWarmMachine: 1 }], ['Warmth', { audioWarmDrive: 24, ...warmth(12) }]]) {
    const out = render({ ...m.audiowarmer.defaults, ...extra, audioWarmModel: hd }, input)
    const settled = gain(out, 1.5, 1.9)
    assert.ok(Math.abs(settled) < .5, name + ' keeps the loudness: ' + settled.toFixed(2))
    // Original is 5 to 17 dB down at first, and still 2 to 10 dB down after 10 ms.
    const first = gain(out, .002, .006) - settled, soon = gain(out, .01, .02) - settled
    assert.ok(first > -2.5 && first < 1.5, name + ' after 2 ms: ' + first.toFixed(2))
    assert.ok(soon > -1 && soon < 1.5, name + ' after 10 ms: ' + soon.toFixed(2))
    const top = (from, to) => loudest(out.subarray(Math.round((quiet + from) * 48000), Math.round((quiet + to) * 48000)))
    assert.ok(top(0, .05) < 1.35 * top(1.5, 1.9), name + ' does not jump out')
  }
})

test('a bass note after near silence is as loud as the original', () => {
  // The first span of the note was held against the silence before it. The bass
  // then stayed 5.7 dB down for as long as it lasted.
  for (const [hz, quiet, peak, rise] of [[90, .0001, .5, .0002], [1000, .00001, .25, 0]]) {
    const start = 48000 * .32, x = Float32Array.from({ length: blocks(2.4) }, (_, i) =>
      (i < start ? quiet : peak * (rise ? Math.min(1, (i - start) / (48000 * rise)) : 1)) * Math.sin(2 * Math.PI * hz * i / 48000))
    const y = render({ ...m.audiowarmer.defaults, audioWarmModel: hd }, x)
    const power = (x, from, to) => x.slice(start + from * 48000, start + to * 48000).reduce((sum, v) => sum + v * v, 0)
    for (const [from, to] of [[.05, .2], [.4, .6], [1.5, 2]]) {
      const change = 10 * Math.log10(power(y, from, to) / power(x, from, to))
      assert.ok(Math.abs(change) < .3, [hz, from, change].join(' '))
    }
  }
})

/** FUMAR0LE: its place on every strip, what it adds to saved scenes, and the sound of its filters. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      '../audio/filter-circuit', 'fumarole-design', 'fumarole-processor', 'half-band', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'camera', 'dynamics', 'share', 'dials', 'score-beat',
    ].map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
  },
  bundle: true, minify: true, format: 'esm', platform: 'node', target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults } = m.fumarole

test('FUMAR0LE can join every strip, both returns and Master, with dials of its own on each', () => {
  const scene = m.preset(0), seen = new Set()
  for (const id of [...m.channelIds, 'Master']) {
    assert.ok(m.availableEffects(id).includes('FUMAR0LE'), id)
    assert.ok(!m.rackOrder(scene, id).includes('FUMAR0LE'), id)
    for (const field of m.ventFields) {
      const key = m.deviceKeys(id)[field]
      assert.ok(!seen.has(key), key)
      seen.add(key)
      assert.equal(scene[key], defaults[field])
      assert.ok(m.assignable(key) && m.insertAdvice[key] && m.controls[key], key)
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'FUMAR0LE', key: field })
    }
  }
  assert.ok(m.logarithmicDial('audioFxFallsVentHzA') && !m.logarithmicDial('audioFxFallsVentPeakA'))
})

test('a scene without FUMAR0LE is saved as before, and one with it comes back from a file and a link', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  assert.ok(!m.sceneJSON(m.preset(0), camera, sim, 0).includes('Vent'))

  const s = { ...m.preset(0), effectChains: { Drums: ['EQ'] } }
  Object.assign(s, m.localPatch('Drums', m.ventPresets['Hits open it']), m.localPatch('Drums', { audioVentMix: 0, audioVentBypass: 1 }))
  Object.assign(s, m.editRack(s, 'Drums', { add: 'FUMAR0LE' }))
  assert.deepEqual(m.effectOrder(s, 'Drums'), ['EQ', 'FUMAR0LE'])
  assert.equal(s.audioFxDrumsVentMix, 100, 'an added effect is heard at once')
  assert.equal(s.audioFxDrumsVentBypass, 0)
  assert.equal(m.editRack(s, 'Drums', { add: 'FUMAR0LE' }), undefined)
  Object.assign(s, m.editMapping(s, { key: 'audioFxDrumsVentHzA', bit: 1, amount: .4 }))
  const saved = m.sceneJSON(s, camera, sim, 0)
  const url = await m.shareURL(saved, 'https://example.org/')
  for (const copy of [m.restoreScene(saved, camera, sim), m.restoreScene(await m.readShare(new URL(url).hash), camera, sim)]) {
    assert.deepEqual(copy.settings.effectChains, s.effectChains)
    assert.deepEqual(copy.settings.routes, s.routes)
    for (const field of m.ventFields) {
      const key = m.deviceKeys('Drums')[field]
      assert.equal(copy.settings[key], s[key], key)
    }
  }
})

test('the starting sounds are complete, in range and leave Mix and power alone', () => {
  const live = ['audioVentMix', 'audioVentBypass']
  for (const [name, preset] of Object.entries(m.ventPresets)) {
    assert.deepEqual(Object.keys(preset).sort(), m.ventFields.filter(key => !live.includes(key)).sort(), name)
    for (const [field, value] of Object.entries(preset)) {
      const [, min, max] = m.fumarole.controls[field]
      assert.ok(value >= min && value <= max, `${name} ${field}`)
    }
  }
})

const still = { ...defaults, audioVentSweep: 0, audioVentFollow: 0, audioVentSpread: 0, audioVentDrive: 0,
  beatStep: 0, beatTime: 0, beatSeconds: .15 }
function play(dsp, input, rate = 48000, start = 0) {
  const L = new Float32Array(input.length), R = new Float32Array(input.length)
  for (let i = 0; i + 128 <= input.length; i += 128) {
    dsp.process(start + i / rate, input.subarray(i, i + 128), undefined, L.subarray(i, i + 128), R.subarray(i, i + 128))
  }
  return [L, R]
}
const level = (x, hz, rate) => {
  let re = 0, im = 0
  for (let i = 0; i < x.length; i++) {
    re += x[i] * Math.cos(2 * Math.PI * hz * i / rate)
    im -= x[i] * Math.sin(2 * Math.PI * hz * i / rate)
  }
  return Math.hypot(re, im)
}
const loudest = x => x.reduce((most, v) => Math.max(most, Math.abs(v)), 0)
const seeded = () => {
  let seed = 7
  return () => { seed = seed * 16807 % 2147483647; return seed / 1073741824 - 1 }
}

test('the drawn curve is what the filters do, at every sample rate', () => {
  const looks = [
    { audioVentShapeA: 2, audioVentHzA: 640, audioVentPeakA: 60, audioVentShapeB: 0 },
    { audioVentShapeA: 6, audioVentHzA: 200, audioVentPeakA: 40, audioVentShapeB: 1, audioVentHzB: 3000, audioVentPeakB: 70 },
    { audioVentShapeA: 4, audioVentHzA: 400, audioVentPeakA: 60, audioVentShapeB: 3, audioVentHzB: 2500, audioVentPeakB: 60, audioVentRoute: 1 },
    { audioVentShapeA: 7, audioVentHzA: 500, audioVentPeakA: 20, audioVentShapeB: 8, audioVentHzB: 9000, audioVentPeakB: 50 },
    { audioVentShapeA: 5, audioVentHzA: 1500, audioVentPeakA: 20, audioVentShapeB: 0, audioVentMix: 50 },
  ]
  const places = [40, 130, 420, 900, 2400, 5200, 11000, 17500]
  for (const rate of [44100, 48000, 96000]) {
    for (const look of looks) {
      const s = { ...still, ...look }, click = new Float32Array(32768)
      click[0] = .002
      const [out] = play(m.makeVents(rate, s), click, rate)
      const curve = m.ventCurve(s, [s.audioVentHzA, s.audioVentHzB], places, rate)
      for (const [i, hz] of places.entries()) {
        // Far down, the first samples of so short a click say little.
        if (curve[i] < -45) continue
        const heard = 20 * Math.log10(level(out, hz, rate) / .002)
        assert.ok(Math.abs(heard - curve[i]) < .2, `${JSON.stringify(look)} at ${rate}, ${hz} Hz: ${heard} against ${curve[i]}`)
      }
    }
  }
})

test('full peaks stay at a safe level with full noise and the fastest sweep', () => {
  const random = seeded(), noise = Float32Array.from({ length: 48000 * 2 - 48000 * 2 % 128 }, random)
  for (const shape of [1, 2, 4, 6, 8]) {
    for (const drive of [0, 24]) {
      const dsp = m.makeVents(48000, { ...still, audioVentShapeA: shape, audioVentShapeB: 3, audioVentPeakA: 100, audioVentPeakB: 100,
        audioVentRoute: 1, audioVentDrive: drive, audioVentSweep: 4, audioVentLength: 8, audioVentWave: 1, audioVentFollow: 5, audioVentSpread: 2 })
      for (const out of play(dsp, noise)) {
        assert.ok(out.every(Number.isFinite))
        assert.ok(loudest(out) < 1.5, `shape ${shape}, drive ${drive}: ${loudest(out)}`)
      }
    }
  }
})

test('sound turned upside down comes out upside down, so the warmth leaves no offset', () => {
  const random = seeded(), sound = Float32Array.from({ length: 12800 }, random)
  const s = { ...still, audioVentPeakA: 100, audioVentDrive: 24, audioVentSweep: 3, audioVentLength: 6, audioVentFollow: 2 }
  const [up] = play(m.makeVents(48000, s), sound), [down] = play(m.makeVents(48000, s), sound.map(x => -x))
  assert.ok(up.every((x, i) => Math.abs(x + down[i]) < 1e-6))
})

test('a vent that sings by itself dies away once the sound stops, and silence costs nothing', () => {
  const random = seeded(), sound = new Float32Array(48000 * 8)
  for (let i = 0; i < 48000; i++) sound[i] = .05 * random()
  const [out] = play(m.makeVents(48000, { ...still, audioVentShapeA: 1, audioVentPeakA: 100, audioVentShapeB: 0 }), sound)
  assert.ok(loudest(out.subarray(24000, 48000)) > .05, 'it sings while there is sound')
  assert.equal(loudest(out.subarray(48000 * 7)), 0)
  const [quiet] = play(m.makeVents(48000, still), new Float32Array(4800))
  assert.equal(loudest(quiet), 0)
})

test('the volume in front of Master turns the whole sound down, also a vent that sings by itself', () => {
  const random = seeded(), sound = Float32Array.from({ length: 48000 }, () => .2 * random())
  const s = { ...still, audioVentPeakA: 97, audioVentDrive: 12, audioVentSweep: 1, audioVentFollow: 1, audioVentLength: 6 }
  const [full] = play(m.makeVents(48000, { ...s, loudness: 1 }), sound)
  assert.deepEqual(full, play(m.makeVents(48000, s), sound)[0], 'other strips say nothing')
  for (const volume of [.05, .5]) {
    const [low] = play(m.makeVents(48000, { ...s, loudness: volume }), sound.map(x => x * volume))
    const off = low.reduce((most, x, i) => Math.max(most, Math.abs(x / volume - full[i])), 0)
    assert.ok(off < .01, `volume ${volume}: ${off} apart`)
  }
})

test('a broken sample does not stay in the filters', () => {
  const dsp = m.makeVents(48000, still), sound = new Float32Array(12800).fill(.1)
  sound[300] = NaN
  const [out] = play(dsp, sound)
  assert.ok(out.every(Number.isFinite) && loudest(out.subarray(6400)) > 0)
})

test('the sweep keeps step with the bar, wherever the effect was switched on', () => {
  const s = { ...still, audioVentSweep: 2, audioVentLength: 3, beatStep: 32, beatTime: 5, beatSeconds: .125 }
  const at = time => {
    const dsp = m.makeVents(48000, s)
    play(dsp, new Float32Array(128 * 40).fill(.1), 48000, time - 128 * 40 / 48000)
    return dsp.meter[5]
  }
  // One bar of 16 steps takes two seconds. It starts at the bottom and is highest in the middle.
  assert.ok(Math.abs(at(7) + 1) < .001 && Math.abs(at(8) - 1) < .001 && Math.abs(at(6.5)) < .02)
  const ctx = {}
  assert.deepEqual(m.beatOf(ctx, 120), { step: 0, time: 0, seconds: .125 })
  let now = { step: 7, time: 3, seconds: .1 }
  m.keepBeat(ctx, () => now)
  assert.deepEqual(m.beatOf(ctx, 120), { step: 7, time: 3, seconds: .1 })
  now = undefined // the music rests
  assert.deepEqual(m.beatOf(ctx, 120), { step: 7, time: 3, seconds: .1 })
})

test('hits move the vents as far on a quiet strip as on a loud one', () => {
  const s = { ...still, audioVentFollow: 3, audioVentFall: 150, audioVentHzA: 200 }
  for (const loud of [.02, .7]) {
    const dsp = m.makeVents(48000, s), hits = new Float32Array(48000 * 3)
    for (let i = 0; i < hits.length; i++) hits[i] = loud * Math.sin(i * .05) * Math.exp(-(i % 24000) / 2400)
    let high = 0, low = 99999
    for (let i = 0; i < hits.length; i += 128) {
      play(dsp, hits.subarray(i, i + 128), 48000, i / 48000)
      if (i > 48000) { high = Math.max(high, dsp.meter[0]); low = Math.min(low, dsp.meter[0]) }
    }
    assert.ok(high > 900 && low < 420, `at ${loud}: ${low} to ${high} Hz`)
  }
})

test('a vent above the internal Nyquist limit never turns a gentle low pass into an oscillator', () => {
  for (const rate of [8000, 11025, 12000, 16000, 22050, 44100, 96000]) {
    const s = { ...still, audioVentShapeA: 1, audioVentShapeB: 0, audioVentPeakA: 0, audioVentHzA: 20000, audioVentMix: 100 }
    const dsp = m.makeVents(rate, s)
    const tone = Float32Array.from({ length: 4096 }, (_, i) => .04 * Math.sin(2 * Math.PI * 379 * i / rate))
    const [out] = play(dsp, tone, rate)
    const top = Math.min(20000, .499 * (rate < 80000 ? 2 * rate : rate))
    assert.ok(Math.abs(dsp.meter[0] - top) < .01)
    assert.ok(loudest(out) > .035 && loudest(out) < .05)
    // The preview also runs when the live meters have gone to sleep.
    // The corner chosen from dials alone must match the sounding one.
    const graph = hz => m.ventCurve(s, [hz, s.audioVentHzB], [379, rate * .32, rate * .46], rate)
    assert.deepEqual(graph(20000), graph(top))
    assert.ok(loudest(play(dsp, new Float32Array(8192), rate)[0].subarray(7168)) < .00001)
  }
})

test('the S950 full cascade reaches its half-power corner and rejects the next octave', () => {
  const pulse = new Float32Array(8192)
  pulse[0] = .01
  for (const rate of [32000, 48000, 96000]) {
    const dsp = m.makeVents(rate, { ...still, audioVentMachine: 1, audioVentShapeA: 2, audioVentHzA: 1000,
      audioVentPeakA: 0, audioVentShapeB: 0, audioVentMix: 100 })
    const [y] = play(dsp, pulse, rate)
    const db = hz => 20 * Math.log10(level(y, hz, rate) / pulse[0])
    assert.ok(Math.abs(db(1000) + 3.01) < .1)
    assert.ok(db(2000) < -35.9 && db(2000) > -37)
  }
})

test('circuit changes reach the minified worklet, preserve each ear and leave Off wired through', () => {
  let Processor
  runInNewContext(m.ventSource(), {
    sampleRate: 48000, currentTime: 0, AudioWorkletProcessor: class { port = {} },
    registerProcessor(name, implementation) {
      assert.equal(name, m.ventProcessor)
      Processor = implementation
    },
  })
  const random = seeded(), input = Float32Array.from({ length: 128 }, () => random() * .38)
  const zero = new Float32Array(128), heard = []
  for (let audioVentMachine = 0; audioVentMachine <= 6; audioVentMachine++) {
    const s = { ...still, audioVentShapeA: 2, audioVentShapeB: 0, audioVentHzA: 1540, audioVentPeakA: 67,
      audioVentMix: 100, audioVentMachine }
    const processor = new Processor({ processorOptions: s })
    const left = new Float32Array(128), right = new Float32Array(128)
    processor.process([[input, zero]], [[left, right]])
    assert.equal(loudest(right), 0)
    assert.deepEqual(left, play(m.makeVents(48000, s), input)[0])
    assert.ok(loudest(left) > .002)
    for (const other of heard) assert.ok(loudest(other.map((x, i) => x - left[i])) > .001)
    heard.push(left.slice())

    // Change the topology while it rings. The last change wins, even
    // when it arrives before the first crossfade has completed.
    processor.port.onmessage({ data: { ...s, audioVentMachine: (audioVentMachine + 1) % 7 } })
    processor.process([[input, zero]], [[left, right]])
    processor.port.onmessage({ data: { ...s, audioVentMachine: 5, audioVentShapeA: 0 } })
    for (let i = 0; i < 12; i++) processor.process([[input, zero]], [[left, right]])
    const off = m.makeVents(48000, { ...s, audioVentShapeA: 0 })
    const expected = new Float32Array(128)
    for (let i = 0; i < 14; i++) off.process(0, input, zero, expected, right)
    // The half-band filters retain a short history after a handoff.
    assert.ok(loudest(left.map((x, i) => x - expected[i])) < 1e-5)
  }
})

test('fast routing, full resonance and hot input stay bounded across the six circuits', () => {
  const random = seeded(), noise = Float32Array.from({ length: 128 }, () => random() * 8)
  const zero = new Float32Array(128), left = zero.slice(), right = zero.slice()
  for (const rate of [32000, 44100, 96000]) {
    for (const [audioVentMachine, ladderBendsEveryStage] of [[1], [2], [3], [3, true], [4], [5], [6]]) {
      const s = { ...still, audioVentMachine, ladderBendsEveryStage, audioVentShapeA: 2, audioVentShapeB: 3, audioVentHzA: 20,
        audioVentHzB: 20000, audioVentPeakA: 100, audioVentPeakB: 100, audioVentDrive: 24,
        audioVentSweep: 4, audioVentLength: 8, audioVentWave: 3, audioVentFollow: -5, audioVentSpread: 3 }
      const dsp = m.makeVents(rate, s)
      for (let i = 0; i < 64; i++) {
        if (!(i % 8)) dsp.update({ ...s, audioVentShapeA: 1 + i / 8, audioVentRoute: i % 16 ? 1 : 0 })
        dsp.process(i * 128 / rate, noise, zero, left, right)
        assert.ok(left.every(x => Number.isFinite(x) && Math.abs(x) <= 1.5))
        assert.equal(loudest(right), 0)
      }
    }
  }
})

test('both ladders keep the notch tuned when resonance changes the loop gain', () => {
  // At small signal the weighted taps must cancel at the corner while
  // passing the bass. Unequal diode pole spacing needs different weights.
  const rate = 96000, pulse = new Float32Array(8192)
  pulse[0] = .0001
  for (const [audioVentMachine, ladderBendsEveryStage] of [[3], [3, true], [4]]) {
    for (const audioVentPeakA of [0, 60]) {
      const dsp = m.makeVents(rate, { ...still, audioVentMachine, ladderBendsEveryStage, audioVentShapeA: 7, audioVentHzA: 1000,
        audioVentPeakA, audioVentShapeB: 0, audioVentMix: 100 })
      const [y] = play(dsp, pulse, rate)
      assert.ok(level(y, 80, rate) > .9 * pulse[0])
      assert.ok(level(y, 1000, rate) < .01 * pulse[0])
    }
  }
})

/** The ladder circuit itself: five exact tanh, solved in steps of 1/768000 s. */
function ladderReference(x, rate, hz, k) {
  const w = 2 * Math.PI * hz, over = 8, h = 1 / (rate * over), out = new Float64Array(x.length)
  let y = [0, 0, 0, 0], a = 0
  const flow = (y, u) => {
    const t = [u - k * y[3], ...y].map(Math.tanh)
    return y.map((_, i) => w * (t[i] - t[i + 1]))
  }
  const ahead = (d, by) => y.map((v, i) => v + by * d[i])
  for (let n = 0; n < x.length; n++) {
    const step = (x[n] - a) / over
    for (let i = 0; i < over; i++, a += step) {
      const one = flow(y, a), two = flow(ahead(one, h / 2), a + step / 2)
      const three = flow(ahead(two, h / 2), a + step / 2), four = flow(ahead(three, h), a + step)
      y = y.map((v, j) => v + h / 6 * (one[j] + 2 * two[j] + 2 * three[j] + four[j]))
    }
    a = x[n]
    out[n] = y[3]
  }
  return out
}

test('the ladder that bends in every stage follows the circuit from quiet to loud', () => {
  const rate = 96000, hz = 1000, g = Math.tan(Math.PI * hz / rate), dial = .75
  // The loop gain and the make-up gain that belong to this Peak.
  const k = 3.94 * dial + .36 * dial ** 8, makeup = 1 + .75 * k
  const tone = (amp, f) => Float64Array.from({ length: rate * .08 }, (_, n) => amp * Math.sin(2 * Math.PI * f * n / rate))
  const strength = (y, f) => level(y.subarray(-4800), f, rate) / 2400
  const ladder = x => {
    const c = m.filterCircuit(rate, true)
    c.prepare(3, 2, dial, 0)
    return Float64Array.from(x, v => c.tick(v / makeup, 0, g, dial, 0))
  }
  const db = ratio => 20 * Math.log10(ratio)
  for (const amp of [.02, .3, 1, 3]) {
    for (const f of [200, 700, 900]) {
      const x = tone(amp, f)
      const off = db(strength(ladder(x), f) / strength(ladderReference(x, rate, hz, k), f))
      assert.ok(Math.abs(off) < .3, `${f} Hz at ${amp}: ${off} dB`)
    }
  }
  for (const amp of [.3, 1, 3]) {
    const x = tone(amp, 200), third = y => db(strength(y, 600) / strength(y, 200))
    const off = third(ladder(x)) - third(ladderReference(x, rate, hz, k))
    assert.ok(Math.abs(off) < 2.2, `third harmonic at ${amp}: ${off} dB`)
  }
})

test('all eight shapes of that ladder are the five equations of the circuit, while cutoff and Peak move', () => {
  const random = seeded(), rate = 96000
  // The same gain for a transistor pair as in the filter, tanh(u) / u.
  const pass = u => u * u < 9 ? (27 + u * u) / (27 + 9 * u * u) : 1 / Math.abs(u)
  // How much of the current into the ladder and out of each stage a shape takes.
  const weights = { 3: [0, 2, -2, 0, 0], 4: [0, 0, 4, -8, 4], 5: [1, -2, 1, 0, 0], 6: [1, -4, 6, -4, 1] }
  for (let shape = 1; shape <= 8; shape++) {
    const c = m.filterCircuit(rate, true), held = [0, 0, 0, 0]
    // The circuit lets Peak glide over 9 ms, so go up and down with it.
    const slew = -Math.expm1(-1 / (.009 * rate))
    let q = 0
    c.prepare(3, shape, 0, 0)
    for (let n = 0; n < 8000; n++) {
      const dial = +(n % 4000 < 2500)
      q += slew * (dial - q)
      const x = 2 * random(), g = .001 + .4 * (1 + random())
      const k = 3.94 * q + (shape > 6 ? 0 : .36 * q ** 8), makeup = 1 + .75 * k, v = x * makeup
      const into = pass(v - k * held[3]), t = held.map(pass)
      // y1 to y4: stage n takes g times the difference of the currents beside it.
      // Four rows, solved by elimination without using their form.
      const rows = [0, 1, 2, 3].map(i => {
        const row = [0, 0, 0, 0, held[i]]
        row[i] += 1 + g * t[i]
        if (i) row[i - 1] -= g * t[i - 1]
        else { row[3] += g * into * k; row[4] += g * into * v }
        return row
      })
      for (let i = 0; i < 4; i++) {
        const best = rows.slice(i).reduce((at, row, j) => Math.abs(row[i]) > Math.abs(rows[at][i]) ? i + j : at, i)
        ;[rows[i], rows[best]] = [rows[best], rows[i]]
        for (let j = 0; j < 4; j++) {
          if (j === i) continue
          const by = rows[j][i] / rows[i][i]
          rows[j] = rows[j].map((value, at) => value - by * rows[i][at])
        }
      }
      const y = rows.map((row, i) => row[4] / row[i])
      const flow = [into * (v - k * y[3]), ...y.map((value, i) => t[i] * value)]
      y.forEach((value, i) => { held[i] = 2 * value - held[i] })
      const sum = w => w.reduce((all, by, i) => all + by * flow[i], 0)
      const band = sum([0, 0, 1, -2, 1]) * (4 - k) / makeup
      const want = shape === 1 ? y[1] : shape === 2 ? y[3] : shape === 7 ? x - band
        : shape === 8 ? x + 2 * q * band : sum(weights[shape])
      const heard = c.tick(x, 0, g, dial, 0)
      assert.ok(Math.abs(heard - want) < 1e-6 * (1 + Math.abs(want)), `shape ${shape}, sample ${n}: ${heard} against ${want}`)
    }
  }
})

test('the shapes of that ladder keep a steady level out, however hard it bends', () => {
  for (const shape of [3, 4, 5, 6]) {
    const c = m.filterCircuit(96000, true)
    c.prepare(3, shape, .5, 0)
    let y = 0
    for (let n = 0; n < 96000; n++) y = c.tick(2, 0, .03, .5, 0)
    assert.ok(Math.abs(y) < 1e-6, `shape ${shape}: ${y}`)
  }
})

test('at full Peak that ladder sings its own note, and dies away once the sound stops', () => {
  const random = seeded(), rate = 48000, sound = new Float32Array(rate * 8 - rate * 8 % 128)
  // One hit, then so little that only the filter itself can be heard, then nothing.
  for (let i = 0; i < rate * 2; i++) sound[i] = (i < 480 ? .2 : .0006) * random()
  const s = { ...still, audioVentMachine: 3, audioVentShapeA: 2, audioVentHzA: 1000, audioVentPeakA: 100, audioVentShapeB: 0 }
  const [now] = play(m.makeVents(rate, s), sound), [sings] = play(m.makeVents(rate, { ...s, ladderBendsEveryStage: true }), sound)
  const during = y => loudest(y.subarray(rate * 1.5, rate * 2))
  assert.ok(during(sings) > .08 && during(sings) < .3, `it sings at ${during(sings)}`)
  assert.ok(during(now) < .05, `the other one only rings, at ${during(now)}`)
  const held = sings.subarray(rate, rate * 2)
  assert.ok(level(held, 985, rate) > 5 * level(held, 900, rate), 'the note belongs to the dial')
  assert.ok(loudest(sings.subarray(rate * 7)) < 1e-5, 'silent five seconds after the sound')
})

const ladder = { ...still, ladderBendsEveryStage: true, audioVentMachine: 3, audioVentShapeA: 2, audioVentHzA: 1000,
  audioVentPeakA: 100, audioVentShapeB: 0, audioVentMix: 100 }
const dB = ratio => 20 * Math.log10(ratio + 1e-9)

test('noise too quiet to hear does not wake that ladder', () => {
  // One sample at -120 dB into two vents with everything open.
  const click = new Float32Array(48000)
  click[0] = 1e-6
  for (const audioVentRoute of [0, 1]) {
    const s = { ...ladder, audioVentShapeB: 4, audioVentHzB: 1000, audioVentPeakB: 100, audioVentDrive: 24, audioVentRoute }
    const heard = dB(loudest(play(m.makeVents(48000, s), click)[0]))
    assert.ok(heard < -60, `routing ${audioVentRoute}: ${heard} dB`)
  }
})

test('that ladder begins to sing little by little, not at one level of the sound', () => {
  // The output for a tone a little louder each time, once it has settled. Above the
  // point where the loop holds itself, the note grows with the root of what is left.
  let before = 0, most = 0
  for (let level = .00024; level < .00054; level *= 1.04) {
    const tone = Float32Array.from({ length: 72000 }, (_, i) => level * Math.sin(2 * Math.PI * 250 * i / 48000))
    const heard = loudest(play(m.makeVents(48000, ladder), tone)[0].subarray(-4800))
    most = Math.max(most, Math.abs(heard - before))
    before = heard
  }
  assert.ok(before > .1, 'it sings in the end, at ' + before)
  assert.ok(most < .7 * before, `4 % more sound changed the output by ${most}, and all of the note is ${before}`)
})

test('a short hit after a silence rings as long in an export at another rate', () => {
  const tails = [44100, 48000, 96000].map(rate => {
    const start = Math.ceil(8 * rate / 128) * 128, sound = new Float32Array(start + Math.ceil(rate / 128) * 128)
    // Something first, so that there is a silence to come out of.
    for (let i = 0; i < 9.75e-3 * rate; i++) sound[i] = sound[start + i] = .3 * Math.sin(2 * Math.PI * 900 * i / rate)
    const [out] = play(m.makeVents(rate, { ...ladder, audioVentHzA: 4000 }), sound, rate)
    return dB(loudest(out.subarray(start + Math.round(.2 * rate), start + Math.round(.22 * rate))))
  })
  assert.ok(Math.max(...tails) - Math.min(...tails) < 6, tails.join(', '))
})

test('a quiet passage leaves the notch of that ladder as deep as it was', () => {
  const depth = level => {
    const tone = Float32Array.from({ length: 48000 * 6 }, (_, i) => level * Math.sin(2 * Math.PI * 1000 * i / 48000))
    const [out] = play(m.makeVents(48000, { ...ladder, audioVentShapeA: 7 }), tone)
    return [out.subarray(48000, 48000 * 1.2), out.subarray(-9600)].map(part => dB(loudest(part) / level))
  }
  const [early, late] = depth(.0002)
  assert.ok(Math.abs(early - late) < 3, `${early} dB, then ${late} dB`)
})

test('two low vents of that ladder in a row fall silent after the music', () => {
  const sound = new Float32Array(48000 * 4)
  for (let i = 0; i < 24000; i++) sound[i] = .5 * Math.sin(2 * Math.PI * 40 * i / 48000)
  const s = { ...ladder, audioVentHzA: 40, audioVentShapeB: 2, audioVentHzB: 40, audioVentPeakB: 100, audioVentDrive: 24 }
  const [out] = play(m.makeVents(48000, s), sound)
  const tail = dB(loudest(out.subarray(24000 + 96000, 24000 + 96000 + 4800)))
  assert.ok(loudest(out.subarray(0, 24000)) > .2 && tail < -30, `${tail} dB two seconds later`)
})

test('the breath of that ladder starts anew each time its filters are emptied', () => {
  // 100 ms at half Peak, silence until the filters are empty, then Peak goes up and one
  // sample at -120 dB arrives.
  const s = { ...ladder, audioVentHzA: 4000 }, dsp = m.makeVents(48000, { ...s, audioVentPeakA: 50 })
  const sound = new Float32Array(48000)
  for (let i = 0; i < 4800; i++) sound[i] = .3 * Math.sin(2 * Math.PI * 500 * i / 48000)
  sound[9600] = 1e-6
  const l = new Float32Array(128), r = l.slice()
  let most = 0
  for (let at = 0; at + 128 <= sound.length; at += 128) {
    if (at === 9600 - 9600 % 128 - 128) dsp.update(s)
    const x = sound.subarray(at, at + 128)
    dsp.process(at / 48000, x, x, l, r)
    if (at >= 9600 - 128) most = Math.max(most, loudest(l))
  }
  assert.ok(dB(most) < -60, dB(most) + ' dB')
})

test('the slower part of the breath never decides where that ladder begins to sing', () => {
  // Two tones a hundredth apart in level, under a corner of 4 kHz.
  const [low, high] = [.000347, .000351].map(level => {
    const tone = Float32Array.from({ length: 96000 }, (_, i) => level * Math.sin(2 * Math.PI * 250 * i / 48000))
    return dB(loudest(play(m.makeVents(48000, { ...ladder, audioVentHzA: 4000 }), tone)[0].subarray(-9600)))
  })
  assert.ok(Math.abs(high - low) < 3, `${low} dB and ${high} dB`)
})

test('a short hit rings as long wherever it falls in the block', () => {
  const tails = [0, 1, 5, 11, 12, 15, 16, 40, 127].map(shift => {
    const sound = new Float32Array(48000), start = 12800 + shift
    for (let i = 0; i < 192; i++) sound[start + i] = .1 * Math.cos(2 * Math.PI * 9000 * i / 48000)
    const [out] = play(m.makeVents(48000, { ...ladder, audioVentHzA: 9000 }), sound)
    return dB(loudest(out.subarray(start + 9600, start + 9600 + 480)))
  })
  assert.ok(Math.max(...tails) - Math.min(...tails) < 6, tails.join(', '))
})

test('a note that ladder sings fades once after the music and never comes back', () => {
  // The last trace of the note once grew from -87 dB to -26 dB again in the open filter.
  for (const hz of [160, 1000, 4000, 9000]) for (const faint of [0, 1e-6]) {
    const sound = Float32Array.from({ length: 120000 }, (_, i) => (i < 24000 ? .3 : faint) * Math.sin(2 * Math.PI * hz * i / 48000))
    const [out] = play(m.makeVents(48000, { ...ladder, audioVentHzA: hz }), sound)
    let lowest = Infinity
    for (let at = 25600; at + 1920 <= out.length - out.length % 128; at += 1920) {
      const level = dB(loudest(out.subarray(at, at + 1920)))
      assert.ok(level < Math.max(lowest + 3, -70), `${hz} Hz comes back to ${level} dB from ${lowest} dB`)
      lowest = Math.min(lowest, level)
    }
    assert.ok(lowest < -70, `${hz} Hz still sounds at ${lowest} dB`)
  }
})

test('a hit rings as long when its source ends and takes the input away', () => {
  const [silent, gone] = [false, true].map(ends => {
    const dsp = m.makeVents(48000, { ...ladder, audioVentHzA: 9000 }), l = new Float32Array(128), r = l.slice()
    let level = 0
    // 4 ms that stop with the last sample of a block.
    for (let block = 0; block < 180; block++) {
      const x = Float32Array.from(l, (_, i) => block === 99 || block === 98 && i >= 64 ? .1 * Math.cos(2 * Math.PI * 9000 * i / 48000) : 0)
      const input = ends && block > 99 ? undefined : x
      dsp.process(block * 128 / 48000, input, input, l, r)
      if (block >= 175) level = Math.max(level, loudest(l))
    }
    return dB(level)
  })
  assert.ok(silent > -60, silent + ' dB')
  assert.ok(Math.abs(silent - gone) < 1, `${silent} dB against ${gone} dB`)
})

test('one sample more or less never decides whether that ladder sings', () => {
  // The same tone, begun one sample later. One of the two used to sing and the other to fall silent.
  const tones = [0, 1].map(shift => {
    const tone = Float32Array.from({ length: 144000 }, (_, i) => .00051 * Math.sin(2 * Math.PI * 125 * (i + shift) / 48000))
    return dB(loudest(play(m.makeVents(48000, { ...ladder, audioVentHzA: 4000 }), tone)[0].subarray(-9600)))
  })
  assert.ok(Math.abs(tones[0] - tones[1]) < 3, tones.join(' dB and ') + ' dB')
  // A hit of 4 ms, and a second one of 1 ms a second later, as the tail of the first one ends.
  const hits = [65839, 65840].map(second => {
    const sound = new Float32Array(second + 9600)
    for (const [start, frames] of [[12800, 192], [second, 48]]) {
      for (let i = 0; i < frames; i++) sound[start + i] = .1 * Math.cos(2 * Math.PI * 9000 * i / 48000)
    }
    const [out] = play(m.makeVents(48000, { ...ladder, audioVentHzA: 9000 }), sound)
    return dB(loudest(out.subarray(second + 4800, second + 5280)))
  })
  assert.ok(Math.abs(hits[0] - hits[1]) < 3, hits.join(' dB and ') + ' dB')
})

test('a bass tail of that ladder does not swell again on its way down', () => {
  // Two bands in a row, driven hard. Where the slow wave crosses zero the tail once
  // passed for over, and the filter opened again and again. The lowest note is followed by
  // real silence: two such bands lift even a tone at -120 dB until it can be measured.
  for (const [hz, faint] of [[20, 0], [40, 0], [40, 1e-6], [48, 1e-6], [90, 1e-6]]) {
    const sound = Float32Array.from({ length: 288000 }, (_, i) => (i < 24000 ? .5 : faint) * Math.sin(2 * Math.PI * hz * i / 48000))
    const s = { ...ladder, audioVentHzA: hz, audioVentShapeA: 4, audioVentHzB: hz, audioVentShapeB: 4, audioVentPeakB: 100, audioVentDrive: 24 }
    const [out] = play(m.makeVents(48000, s), sound)
    let lowest = Infinity
    // 50 ms hold a whole turn even at 20 Hz.
    for (let at = 28800; at + 2400 <= out.length - out.length % 128; at += 2400) {
      const level = dB(loudest(out.subarray(at, at + 2400)))
      assert.ok(level < Math.max(lowest + 3, -70), `${hz} Hz: ${level} dB after ${lowest} dB, ${(at / 48000).toFixed(2)} s in`)
      lowest = Math.min(lowest, level)
    }
  }
})

test('a hit finds that ladder open however quiet it was before', () => {
  // Three seconds of a tone at -86 dB, 2 ms of nothing and then a hit of 4 ms.
  const [after, alone] = [.00005, 0].map(before => {
    const start = 144096, sound = new Float32Array(start + 14400)
    for (let i = 0; i < 144000; i++) sound[i] = before * Math.sin(2 * Math.PI * 9000 * i / 48000)
    for (let i = 0; i < 192; i++) sound[start + i] = .1 * Math.cos(2 * Math.PI * 9000 * i / 48000)
    const [out] = play(m.makeVents(48000, { ...ladder, audioVentHzA: 9000 }), sound)
    return dB(loudest(out.subarray(start + 9600, start + 10080)))
  })
  assert.ok(alone > -60, alone + ' dB')
  assert.ok(Math.abs(after - alone) < 3, `${after} dB after a quiet tone, ${alone} dB after silence`)
})

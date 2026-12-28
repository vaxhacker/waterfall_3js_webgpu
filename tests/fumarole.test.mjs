/** FUMAR0LE: its place on every strip, what it adds to saved scenes, and the sound of its filters. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: [
      'fumarole-design', 'fumarole-processor', 'half-band', 'insert-design', 'effect-chains', 'rack-edit', 'settings', 'config',
      'modulation', 'camera', 'dynamics', 'share', 'dials', 'score-beat',
    ].map(name => `export * from './src/sim/${name}'`).join('\n'),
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

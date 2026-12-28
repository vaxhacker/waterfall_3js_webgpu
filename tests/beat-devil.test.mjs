import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['beat-devil-design', 'beat-devil', 'audio-design', 'settings', 'camera', 'config', 'share',
      'modulation', 'dynamics'].map(id => `export * from './src/sim/${id}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const scene = { ...m.audioDefaults, audioBeatDevil: 1, audioSynth: 50, audioBeat: 76, audioSwing: 0 }

test('Salt bypasses the deck. Each planet gives the same kick a distinct, repeatable response', () => {
  assert.equal(m.beatPair(scene).leader, 'Kick')
  const off = { ...scene, audioBeatDevil: 0 }
  assert.equal(m.beatMix(off, 0), off)
  assert.equal(m.beatMix(scene, undefined), scene)
  assert.equal(m.beatMix(scene, -1), scene)
  assert.equal(m.beatMix(scene, NaN), scene)
  const curves = m.signs.map((_, audioBeatDevil) => {
    const s = Object.freeze({ ...scene, audioBeatDevil })
    const sample = tick => {
      const mixed = m.beatMix(s, tick)
      if (mixed !== s) assert.deepEqual(Object.keys(mixed), ['audioMixSynthDry'])
      assert.equal(mixed.audioMixSynthTapeA, s.audioMixSynthTapeA)
      assert.equal(mixed.audioTempo, s.audioTempo)
      assert.equal(mixed.audioRoot, s.audioRoot)
      assert.ok(mixed.audioMixSynthDry <= s.audioMixSynthDry && mixed.audioMixSynthDry > -60)
      return mixed.audioMixSynthDry
    }
    const steps = Array.from({ length: 96 }, (_, i) => i / 8)
    const curve = steps.map(sample)
    assert.deepEqual(curve, steps.reverse().map(sample).reverse())
    return curve.join()
  })
  assert.equal(new Set(curves).size, 9)
})

test('a 20% swung kick reaches full reduction at its exact onset', () => {
  const s = { ...scene, audioSwing: 20, audioBreakShift: 1, audioBreaks: 0 }
  const pair = m.beatPair(s)
  const read = tick => m.beatReading(s, pair, tick).reduction
  assert.equal(read(1.2 - 1e-8), 0)
  assert.equal(read(1.2), 7)
  assert.ok(read(1.2 + 1e-8) > 6.99)
})

test('joint strikes respect Chance, swing and rolls. One offset makes the meetings disappear', () => {
  const s = { ...scene, audioTekher: 50, audioTekherA: 6, audioTekherB: 10, audioTekherShift: 4,
    audioTekherGate: 100, audioGrains: 44, audioTekherRoll: 100 }
  const pair = m.beatPair(s)
  assert.equal(pair.leader, 'A + B')
  assert.equal(pair.target, 'Grains')
  const hits = settings => Array.from({ length: 90 }, (_, i) => i).filter(i => m.beatReading(settings, pair, i).pulse === 1)
  assert.deepEqual(hits(s), [24, 54, 84])
  assert.deepEqual(hits({ ...s, audioTekherShift: 3 }), [])
  assert.deepEqual(hits({ ...s, audioTekherGate: 0 }), [])
  const swung = { ...s, audioTekherA: 5, audioTekherB: 7, audioTekherShift: 0, audioSwing: 25 }
  assert.equal(m.beatMix(swung, 35), swung)
  assert.equal(m.beatReading(swung, pair, 35.25).reduction, 7)
  assert.equal(m.beatReading({ ...swung, audioBeatDevil: 4 }, pair, 37.25).reduction, 0)
})

test('choose a sounding partner, respect mute and solo, and leave the silence floor intact', () => {
  const s = { ...scene, audioSteel: 70, audioSteelHits: 3, audioSankyoku: 52 }
  assert.equal(m.beatPair(s).target, 'Sankyoku')
  assert.equal(m.beatPair({ ...s, audioMixSteelMute: 1 }).leader, 'Kick')
  const rings = { ...scene, audioEuclid: 70, audioRing1Level: 90, audioRing1Voice: 0, audioRing1Pulses: 4 }
  assert.equal(m.beatPair(rings).leader, 'Ring kick')
  assert.equal(m.beatPair({ ...scene, audioMixDrumsSolo: 1 }), undefined)
  const falls = { ...m.audioDefaults, audioBeatDevil: 1 }
  assert.equal(m.beatPair(falls).leader, 'Silent wood')
  assert.equal(m.beatPair(falls).target, 'Falls')
  const low = { ...scene, audioMixSynthDry: -59.95 }
  assert.equal(m.beatMix(low, 0), low)
})

test('old scenes default to Salt and the new dial survives a shared scene and its route', async () => {
  const old = { ...m.defaults }
  delete old.audioBeatDevil
  assert.equal(m.validateSettings(old).audioBeatDevil, 0)
  const key = 'audioBeatDevil'
  assert.ok(m.assignable(key))
  const s = { ...m.defaults, audioBeatDevil: 8, ...m.editMapping(m.defaults, { key, bit: 1, amount: .25 }) }
  const url = await m.shareURL(m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0), 'https://example.org/')
  const restored = m.restoreScene(await m.readShare(new URL(url).hash), new m.CameraRig(), new m.Simulation()).settings
  assert.equal(restored.audioBeatDevil, 8)
  assert.equal(restored.routes[key], 1)
})

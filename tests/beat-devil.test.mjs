import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['beat-devil-design', 'beat-devil', 'tekher-pattern', 'audio-design', 'settings', 'camera', 'config', 'share',
      'modulation', 'dynamics'].map(id => `export * from './packages/waterfall-core/src/sim/${id}'`).join('\n'),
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

test('a remembered joint hit drives the deck and meter even after Chance closes', () => {
  const s = { ...scene, audioTekher: 50, audioGrains: 44, audioTekherGate: 100,
    audioTekherLength: 4, audioTekherMemory: 100 }
  const prior = { at: 0, seed: s.audioTekherSeed, event: m.tekherStep(s, 0) }
  const now = { ...s, audioTekherGate: 0 }
  const hit = { at: 4, seed: now.audioTekherSeed, event: m.tekherStep(now, 4, prior) }
  assert.ok(hit.event.count > 0 && hit.event.bass && hit.event.accent)
  const beats = []
  m.rememberBeat(beats, now, 4, hit)
  const pair = m.beatPair(now)
  assert.equal(m.beatReading(now, pair, 4, beats).reduction, 7)
  assert.equal(m.beatMix(now, 4, beats).audioMixGrainsDry, now.audioMixGrainsDry - 7)
  assert.equal(m.beatReading(now, pair, 4, []).reduction, 0)
  // A scheduled rest cannot turn into a hit when Chance reopens.
  m.rememberBeat(beats, now, 4, { ...hit, event: m.tekherStep(now, 4) })
  assert.equal(m.beatReading(s, pair, 4, beats).reduction, 0)
})

test('swung strikes land at the exact onset and keep their original timing through edits', () => {
  const s = { ...scene, audioTekher: 50, audioGrains: 44, audioTekherA: 1, audioTekherB: 1,
    audioSwing: 20, audioTekherGate: 100 }
  const pair = m.beatPair(s)
  assert.equal(m.beatReading(s, pair, 1.2).reduction, 7)
  const beats = []
  m.rememberBeat(beats, s, 1, { at: 1, event: m.tekherStep(s, 1), seed: s.audioTekherSeed })
  const edited = { ...s, audioSwing: 0 }
  assert.equal(m.beatReading(edited, pair, 1.19, beats).pulse, 0)
  assert.equal(m.beatReading(edited, pair, 1.2, beats).pulse, 1)
})

test('edits to other leaders cannot erase or invent attacks in the last twelve steps', () => {
  for (const s of [scene, { ...scene, audioEuclid: 64 }, { ...scene, audioSteel: 60, audioSteelHits: 8, audioSankyoku: 50 },
    { ...scene, audioBeat: 0, audioPulse: 60 }, { ...scene, audioBeat: 0 }]) {
    const pair = m.beatPair(s), beats = []
    for (let step = 0; step < 64; step++) {
      m.rememberBeat(beats, s, step)
      const tick = step + .3
      const edited = { ...s, audioSwing: 35, audioSteelHits: 1, audioBreakKick: 0 }
      assert.deepEqual(m.beatReading(edited, pair, tick, beats), m.beatReading(s, pair, tick), pair.leader)
    }
    assert.ok(beats.length <= 24)
  }
})

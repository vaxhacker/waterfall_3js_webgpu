import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/ui/carrier-tuning'
      export * from './packages/waterfall-core/src/ui/harmonic-drag'
      export { carrierDefaults, carrierControls, carrierPresets } from './packages/waterfall-core/src/sim/carrier'
      export { divinePresets } from './packages/waterfall-core/src/sim/audio-design'
      export { readShare, shareURL } from './packages/waterfall-core/src/sim/share'
      export { applyPatch, isolatedAudioEdit } from './packages/waterfall-core/src/sim/recipe'
    `,
  },
  bundle: true, platform: 'node', target: 'es2022', write: false, format: 'esm', minify: true,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const keys = Object.keys(m.carrierDefaults)
const pair = s => Object.fromEntries(keys.map(k => [k, s[k]]))

test('Carrier recipes reproduce both banks without changing source level or the mix', () => {
  assert.equal(keys.length, 8)
  const originals = { ...m.carrierPresets, ...m.divinePresets }
  const sounds = Object.values(originals).map(s => {
    const tone = pair(s)
    delete tone.audioCarrier
    return JSON.stringify(tone)
  })
  const unique = new Set()
  for (const { name, patch } of m.carrierRecipes) {
    assert.ok(!('audioCarrier' in patch))
    assert.deepEqual({ audioCarrier: originals[name].audioCarrier, ...patch }, pair(originals[name]))
    unique.add(JSON.stringify(patch))
    for (const [key, value] of Object.entries(patch)) {
      const [, low, high] = m.carrierControls[key]
      assert.ok(value >= low && value <= high)
    }
  }
  assert.deepEqual(unique, new Set(sounds))
  assert.equal(unique.size, m.carrierRecipes.length)
})

test('the original DMT scene link and saved tuning, silence and modulation round-trip unchanged', async () => {
  const scene = JSON.parse(await m.readShare('#p=1dmqxf6'))
  assert.equal(scene.preset, 'Divine Moment of Truth')
  assert.deepEqual(pair(scene.settings), pair(m.divinePresets[scene.preset]))
  assert.equal(scene.settings.routes.audioCarrierSweep, 4)
  const patch = { ...m.carrierPresets['Low mirror'], audioCarrierHz: 98.125, audioCarrier: 0 }
  const next = m.applyPatch(scene.settings, patch)
  assert.deepEqual(next, { ...scene.settings, ...patch })
  const link = await m.shareURL(JSON.stringify({ ...scene, settings: next }), 'https://cascade.test/')
  const restored = JSON.parse(await m.readShare(new URL(link).hash))
  assert.equal(restored.preset, scene.preset)
  assert.deepEqual(pair(restored.settings), patch)
  assert.deepEqual(restored.settings.routes, scene.settings.routes)
})

test('editing a sparse carrier link keeps absent control assignments implicit', () => {
  const settings = Object.freeze({ audioCarrierHz: 110, routes: {} })
  const patch = { audioCarrierHz: 220 }
  assert.ok(m.isolatedAudioEdit(settings, patch))
  assert.deepEqual(m.applyPatch(settings, patch), { ...settings, ...patch })
})

test('pitch ribbon reaches each octave, preserves fine offsets and clamps drags past the edges', () => {
  const { marks, noteName, position, ribbonPitch, ribbonBeat } = m
  const octaves = marks.filter(mark => mark.label)
  assert.deepEqual(octaves.map(mark => mark.label), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'])
  for (const { hz, left } of marks) assert.ok(Math.abs(ribbonPitch(Number.parseFloat(left) / 100) - hz) <= .051)
  for (let hz = 45; hz <= 3600; hz += 5) assert.equal(ribbonPitch(position(hz)), hz)
  assert.equal(noteName(98), 'G2')
  assert.equal(noteName(261.625), 'C4')
  assert.equal(ribbonPitch(-1), 45)
  assert.equal(ribbonPitch(1.5), 3600)
  for (const start of [0, .275, 5.3, 24.5, 32]) {
    assert.equal(ribbonBeat(start, -199), 0)
    assert.equal(ribbonBeat(start, 321), 32)
    for (const y of [-4, 0, 4]) assert.equal(ribbonBeat(start, y), start)
  }
})

test('ribbon keyboard steps are local, bounded and independent of the shared root', () => {
  const s = m.carrierDefaults
  assert.deepEqual(m.ribbonKey(s, 'ArrowRight'), { audioCarrierHz: 233.1 })
  assert.deepEqual(m.ribbonKey(s, 'ArrowLeft', true), { audioCarrierHz: 219.9 })
  assert.deepEqual(m.ribbonKey(s, 'ArrowUp'), { audioCarrierOffset: .1 })
  assert.deepEqual(m.ribbonKey(s, 'ArrowDown'), { audioCarrierOffset: 0 })
  assert.deepEqual(m.ribbonKey({ ...s, audioCarrierOffset: 32 }, 'ArrowUp'), { audioCarrierOffset: 32 })
  assert.deepEqual(m.ribbonKey(s, 'Home'), { audioCarrierHz: 45 })
  assert.deepEqual(m.ribbonKey(s, 'End'), { audioCarrierHz: 3600 })
  assert.equal(m.ribbonKey(s, 'Tab'), undefined)
})

test('The flower leans toward the tuned root and pure fifth while remaining continuous between them', () => {
  for (const root of [55, 110, 146.83, 220, 330]) {
    for (const hz of [45, 67.4, 110, 182.7, 239.8, 3513.1, 3600]) {
      const bend = m.harmonicDrag(hz, root)
      assert.equal(bend(0), hz)
      let previous = 45
      for (let i=-480; i<=480; i++) {
        const sample = bend(i/20)
        assert.ok(sample >= previous && sample <= 3600)
        previous = sample
      }
    }
    const bend = m.harmonicDrag(root, root)
    assert.equal(bend(12),Math.round(root*20)/10)
    const fifth = 12 * Math.log2(1.5)
    assert.ok(Math.abs(bend(fifth)-1.5*root) <= .051)
    assert.ok(bend(.4)>root && bend(.4)<root*2**(.4/12))
    assert.ok(bend(fifth+.5)>root*1.5 && bend(fifth+.5)<1.5*root*2**(.5/12))
  }
})

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { controls, defaults, preset, settingNames } from './src/sim/settings'
      export { laterDefaults } from './src/sim/later-settings'
      export { eqPlan, eqCurve, eqRecipes, outputEQDefaults } from './src/sim/equalizer'
      export { channelIds, deviceKeys, insertOwners, localPatch } from './src/sim/insert-design'
      export { equalizerAddress } from './src/ui/eq-address'
      export { presetPatch, restorePatch, sceneJSON, restoreScene, validateSettings } from './src/sim/config'
      export { CameraRig } from './src/sim/camera'
      export { Simulation } from './src/sim/dynamics'
      export { shareURL, readShare } from './src/sim/share'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', minify: true, target: 'es2022',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const tracks = ['Master', ...m.channelIds]
const mastering = tracks.flatMap(id => {
  const keys = m.deviceKeys(id)
  return [keys.audioEqEngine, keys.audioEqOversample]
})

test('Tideglass preserves every 1.19 setting and control index, including legacy strip aliases', () => {
  // Ordered names at a24b9edfb. Lock just the released prefix so future
  // groups can append fields and labels and ranges can still evolve.
  function prefix(keys, count, digest) {
    assert.equal(createHash('sha256').update(keys.slice(0, count).join('\n')).digest('hex'), digest)
    const later = new Set(keys.slice(count))
    for (const key of mastering) assert.ok(later.has(key), key)
  }
  prefix(m.settingNames, 13203, '370db693a7827ab71903e561af39f4c46106788f84bcf82c02a6c9703f5c90a3')
  prefix(Object.keys(m.controls), 13026, '00b7773c32aaf7d89952126ecc2ef5c20e4d678c5a631c18b780ad8d2e93abae')
  assert.equal(new Set(mastering).size, 2 * tracks.length)
  for (const key of mastering) {
    assert.equal(m.defaults[key], 0, key)
    assert.equal(m.laterDefaults[key], 0, key)
    assert.deepEqual(m.controls[key].slice(1, 4), [0, key.endsWith('Engine') ? 4 : 1, 1], key)
  }
  for (const id of m.channelIds) {
    const book = m.equalizerAddress('audio', id)
    const stem = id === 'TapeA' || id === 'TapeB' ? 'audio' + id : 'audioMix' + id
    const legacy = {
      AGain: 'Bass', AHz: 'BassHz', CGain: 'Mid', CHz: 'MidHz', CQ: 'MidQ',
      FGain: 'Air', FHz: 'AirHz', Bypass: 'Bypass',
    }
    for (const [field, suffix] of Object.entries(legacy)) assert.equal(book.at(field), stem + suffix)
    for (const field of ['Engine', 'Oversample']) {
      const key = 'audioFx' + id + 'Eq' + field
      assert.equal(book.at(field), key)
      assert.deepEqual(m.insertOwners.get(key), { id, device: 'EQ', key: 'audioEq' + field })
    }
  }
})

test('output recipes cover every engine, and the detector stays independent', () => {
  const output = m.eqRecipes('audio')
  assert.deepEqual(output.Flat, m.outputEQDefaults)
  assert.equal(output['Wide banks'].audioEqEngine, 0)
  assert.deepEqual(new Set(Object.values(output).map(p => p.audioEqEngine)), new Set([0, 1, 2, 3, 4]))
  for (const patch of Object.values(m.eqRecipes('chain'))) {
    assert.ok(!Object.keys(patch).some(key => /Eq(Engine|Oversample)$/.test(key)))
  }
  const shore = output['Tideglass · Open shore']
  assert.equal(shore.audioEqOversample, 1)
  assert.equal(shore.audioEqMode, 1)
  const [midBass, midAir] = m.eqCurve('audio', shore, [40, 14000], 48000, 0)
  const [sideBass, sideAir] = m.eqCurve('audio', shore, [40, 14000], 48000, 1)
  assert.ok(sideBass < midBass - 30 && sideAir > midAir + 1)
  const [low, ring, high] = m.eqCurve('audio', output['Tideglass · Hollow rock'], [60, 84, 110])
  assert.ok(ring < Math.min(low, high) - 3)
})

test('files, patches and share links preserve independent engines, both lanes and old strip edits', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const legacy = { ...m.preset(0), audioMixFallsBass: 2.3, audioEqSideCGain: -1.7 }
  const saved = m.sceneJSON(legacy, camera, sim, 0)
  const fields = JSON.parse(saved).settings
  const before = m.restoreScene(saved, camera, sim).settings
  for (const key of mastering) {
    assert.ok(!Object.hasOwn(fields, key), key)
    assert.equal(before[key], 0, key)
  }
  assert.equal(before.audioMixFallsBass, 2.3)
  assert.equal(before.audioEqSideCGain, -1.7)

  const recipes = m.eqRecipes('audio')
  const edits = {
    ...m.localPatch('Falls', recipes['Tideglass · Live keys']),
    ...m.localPatch('TapeA', recipes['Tideglass · River mist']),
    ...m.localPatch('TapeB', recipes['Tideglass · Hollow rock']),
    ...recipes['Tideglass · Open shore'],
    audioMixFallsBass: 23.96, audioMixFallsMidQ: 20, audioTapeAAir: -24,
    audioEqSideCGain: -2.04, audioEqSideCQ: 0.05,
  }
  const current = { ...legacy, ...edits }
  const text = m.sceneJSON(current, camera, sim, 0)
  const hash = new URL(await m.shareURL(text, 'https://example.org/')).hash
  const patch = JSON.parse(JSON.stringify(m.presetPatch(0, current)))
  for (const restored of [
    m.restoreScene(text, camera, sim).settings,
    m.restoreScene(await m.readShare(hash), camera, sim).settings,
    m.validateSettings(m.restorePatch(0, patch, assert.fail)),
  ]) {
    for (const [key, value] of Object.entries(edits)) assert.equal(restored[key], value, key)
    const book = m.equalizerAddress('audio', 'TapeB')
    assert.deepEqual(book.snapshot(restored).data, recipes['Tideglass · Hollow rock'])
  }
  for (const [key, bad] of [['audioEqEngine', 5], ['audioFxTapeAEqOversample', 2], ['audioMixFallsBass', 25]]) {
    assert.throws(() => m.validateSettings({ ...current, [key]: bad }), key)
  }
})

test('Filter solo applies a subset of the authored curve independently of region audition and Hunt', () => {
  const patch = { ...m.outputEQDefaults, audioEqEngine: 1, audioEqLowCut: 80, audioEqCGain: -5,
    audioEqAGain: 3, audioEqDGain: 6, audioEqMode: 1 }
  const plan = m.eqPlan('audio', patch, { lane: 0, filters: [3, 2] })
  assert.deepEqual(plan.common, [])
  assert.deepEqual(plan.lanes[0].filters.map(f => f.gain), [-5, 6])
  assert.equal(plan.lanes[1].level, 0)
  assert.equal(m.eqPlan('audio', patch, { lane: 0, band: 3 }).lanes[0].filters[0].type, 'bandpass')
  assert.equal(m.eqPlan('audio', patch).common.length, 1)
})

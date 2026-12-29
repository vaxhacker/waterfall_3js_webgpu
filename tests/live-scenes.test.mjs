import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/sim/settings'
      export * from './src/sim/config'
      export { liveScene } from './src/sim/live-scenes'
      export { macros } from './src/sim/macros'
      export { saveMacroPreset } from './src/sim/macro-library'
      export { detectorValue } from './src/sim/route-value'
    `,
  },
  target: 'es2022', platform: 'node', format: 'esm', bundle: true, write: false, loader: { '.bin': 'binary' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { presets, preset, presetView, presetBeforeLive, presetViewBeforeLive, controls, readAppPatch } = m

test('each gallery arrangement keeps its original inputs, sound levels and neutral macro position', () => {
  const fields = new Set(Object.keys(m.defaults))
  let glides = 0
  for (const [index, card] of presets.entries()) {
    const s = presetView(index), old = presetViewBeforeLive(index)
    const { name } = card
    const changes = Object.fromEntries(Object.keys(card.options).filter(k => s[k] !== old[k]).map(k => [k, s[k]]))
    const patch = readAppPatch(changes, fields)
    const takes = patch.macroLibrary.takes
    assert.ok(takes.length === 4 || takes.length === 5, name)
    if (takes.length === 5) glides++
    const roles = ['Draw', 'Peak', 'Echo', 'Home', 'Glide']
    const count = m.macros(s).length
    const home = Array.from({ length: count }, (_, i) => s['macro' + (i + 1)])
    assert.deepEqual(takes[3].positions, home, name)
    for (const [i, take] of takes.entries()) {
      assert.ok(take.name.startsWith(roles[i] + ' · '), name)
      assert.equal(take.positions.length, count, name)
      if (i !== 3) assert.notDeepEqual(take.positions, home, name)
    }
    for (const k of ['macroMap', 'octopus', 'audioTempo', 'tempo', 'audioLevel', 'quality', 'hdr', 'size', 'flow', 'path']) {
      assert.deepEqual(s[k], old[k], name + ' ' + k)
    }
    for (const field of ['routes', 'chainLanes', 'routeRanges', 'routeAmounts']) {
      for (const [k, value] of Object.entries(old[field])) assert.deepEqual(s[field][k], value, name + ' ' + k)
    }
    for (const [key, mask] of Object.entries(s.routes)) {
      if (old.routes[key] || mask !== 16) continue
      const lane = s.chainLanes[key]
      assert.ok(lane > 0, name)
      const depth = (lane < 4 ? s.chainDepth : s.sceneDepth) / 100
      const value = input => m.detectorValue(key, s[key], input, s.routeAmounts[key][16], depth)
      const [, low, high] = controls[key]
      assert.equal(value(0), s[key], name + ' ' + key)
      assert.ok(value(depth) >= low && value(depth) <= high, name + ' ' + key)
      assert.notEqual(value(depth), s[key], name + ' ' + key)
    }
  }
  assert.equal(glides, 12)
})

test('later arrangements own their controls, occupied routes and saved macro names', () => {
  const s = preset(0)
  const library = m.saveMacroPreset(s, m.macros(s).length, 'My setup')
  assert.deepEqual(library.takes.slice(0, -1), s.macroLibrary.takes)
  const input = {
    chop: .55, routes: { flow: 1 }, routeAmounts: { flow: { 1: .25 } }, macroLibrary: library,
  }
  const layered = m.liveScene(presets[0].name, input, m.defaults)
  assert.deepEqual(layered.macroLibrary, library)
  assert.equal(layered.chop, .55)
  assert.equal(layered.routes.flow, 1)
  assert.deepEqual(layered.routeAmounts.flow, { 1: .25 })
  assert.equal(layered.chainLanes.flow, undefined)
  assert.deepEqual(input.routes, { flow: 1 })
  assert.equal(m.liveScene('Untitled scene', input, m.defaults), input)
})

test('a saved edit inherits its own generation of the gallery in links, mixes and compact tours', () => {
  for (const title of ['Hidden Sanctuary', 'Infinite Fold', 'Rainforest A.M.', 'Ribbon Candy, Still Warm', 'Porcelain Eddy']) {
    const i = m.presetIndex(title)
    assert.ok(i >= 0, title)
    const live = preset(i), before = presetBeforeLive(i)
    const restore = patch => m.restorePatch(i, structuredClone(patch), assert.fail, title)
    const asCue = patch => ({ ...live, ...m.readTourPatch(patch, title) })
    for (const base of [before, live]) {
      const edited = { ...base, flow: 4.25 }
      const patch = m.presetPatch(i, edited)
      assert.equal(patch.$live, base === live ? 1 : undefined, title)
      assert.ok(!('macroLibrary' in patch), title)
      assert.deepEqual(restore(patch), edited, title)
      assert.deepEqual(asCue(patch), edited, title)
      if (base === live) assert.deepEqual(m.sparsePatch(i, { flow: 4.25 }), patch)
    }
    const legacy = { $mix: 1, flow: 4.25, hallCut: 2, resortReplace: 1 }
    for (const old of [restore(legacy), asCue(legacy)]) {
      assert.equal(old.flow, 4.25)
      for (const k of ['macroLibrary', 'routes', 'chainLanes', 'routeAmounts', 'chainDepth', 'chop']) {
        assert.deepEqual(old[k], before[k], title + ' ' + k)
      }
    }
    const clear = { ...live, routes: {}, macroLibrary: { takes: [] }, chainLanes: {}, routeAmounts: {} }
    assert.deepEqual(restore(m.presetPatch(i, clear)), clear, title)
    const malformed = { $mix: 1, $live: 2 }
    assert.throws(() => m.readTourPatch(malformed, title))
    assert.throws(() => m.restorePatch(i, malformed, () => Error('Unsupported marker')))
    assert.throws(() => m.restorePatch(i, { $live: 1 }, () => Error('Missing mixer version')))
  }
})

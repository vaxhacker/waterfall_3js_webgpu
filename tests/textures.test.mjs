import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { defaults, controls, looks } from './src/simulation/settings/settings'
      export { applyPatch, exactValue } from './src/simulation/settings/recipe'
      export { assignable } from './src/simulation/modulation/modulation'
      export { prints, printRecipe, textureControls } from './src/simulation/picture/textures/textures'
      export { drawing, drawingRecipes } from './src/simulation/picture/drawing'
      export * from './src/simulation/picture/textures/texture-programs'
      export { instrumentEntry, instrumentFor, instruments } from './src/interface/apps/instrument-catalog'
      export { searchPaths } from './src/interface/settings/paths'
      export { searchSettings, settingLabel } from './src/interface/settings/catalog'
      export { findApps } from './src/interface/apps/app-directory'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const displayed = s => {
  const { finish, mode } = m.textureDials(s)
  return ['look', ...finish, ...mode]
}

test('Every texture setting has an editor, a search path and a route', () => {
  const expected = [
    ...Object.keys(m.textureControls), ...Object.keys(m.drawing.controls),
    'look', 'textureScale', 'relief', 'microDetail', 'ink', 'hatching', 'inkLevels',
    'gilding', 'veil', 'rasterLines', 'vertexSnap', 'dither', 'blockSize',
  ].sort()
  assert.deepEqual([...m.textureKeys].sort(), expected)
  const seen = new Set()
  for (const look of m.looks) {
    const state = { ...m.defaults, look }
    const active = displayed(state)
    assert.equal(new Set(active).size, active.length)
    for (const key of active) seen.add(key)
    for (const key of expected) {
      const { focus, hint } = m.instrumentEntry(key, state)
      assert.ok(active.includes(focus), `${look} could not reveal ${key}`)
      assert.equal(!!hint, !active.includes(key), `${look} › ${key}`)
    }
  }
  assert.deepEqual([...seen].sort(), expected)
  for (const key of expected) {
    assert.equal(m.instrumentFor(key), 'textures')
    assert.deepEqual(m.searchPaths(key), ['Apps › Textures'])
    assert.equal(m.searchSettings(`Apps › Textures › ${m.settingLabel(key)}`)[0], key)
    if (key !== 'look') assert.ok(m.assignable(key), key)
  }
  for (const query of ['textures','texture mode','material finish']) assert.equal(m.searchSettings(query)[0], 'look')
  assert.ok(m.searchSettings('comic ink line width').includes('lineWeight'))
  assert.ok(m.searchSettings('anime shadow').includes('celShadow'))
  assert.ok(m.findApps('texture').ids.includes('textures'))
})

test('Hidden controls lead to an active parent and remain available across routed zero crossings', () => {
  for (const [look, source, target] of [
    ['Comic ink','inkDots','dotPitch'], ['Pulse','pulseAmount','pulseRate'],
    ['80s cartoon','celLine','celDetail'], ['DOS adventure','egaMix','egaDither'],
    ['SGI VRML','vrWire','vrWireWidth'], ['Medieval','folioWash','folioHue'],
    ['Film','surfaceColor','surfaceHue'],
  ]) {
    const state = {...m.defaults, look, [source]: 0}
    assert.ok(!displayed(state).includes(target), target)
    assert.equal(m.instrumentEntry(target, state).focus, source)
    const connected = {...state, routes:{[source]: 17}}
    assert.ok(displayed(connected).includes(target))
    assert.deepEqual(m.instrumentEntry(target, connected), { focus: target })
  }
  assert.ok(!displayed({...m.defaults, look:'80s cartoon'}).includes('celEra'))
  assert.ok(displayed({...m.defaults, look:'Anime'}).includes('celEra'))
  for (const look of m.looks) {
    const state = {...m.defaults, look, bed:'Glacial ice'}
    assert.equal(displayed(state).includes('microDetail'),
      ['Ultra photorealistic','Photorealistic','Elden Ring'].includes(look), look)
  }
})

test('All former print and drawing recipes reproduce their modes and preserve other edits', () => {
  const programs = new Map(m.texturePrograms.map(item => [item.name, item.patch]))
  const names = [...Object.values(m.prints).flatMap(Object.keys), ...Object.keys(m.drawingRecipes)]
  assert.deepEqual([...programs.keys()].sort(), names.sort())
  const initial = {
    ...m.defaults, surfaceColor: 1.67, textureScale: 1.25, audioLevel: .33,
    gravity: 5.8, routes:{ inkDots: 9, surfaceColor: 16 }, brushKnife:.73, celEra: 88,
  }
  for (const [name, patch] of programs) {
    const look = patch.look
    const keys = m.textureDials({...m.defaults, look}).mode
    const legacy = m.prints[look] ? m.printRecipe(look,m.prints[look][name])
      : {...m.drawing.defaults,...m.drawingRecipes[name]}
    assert.deepEqual(Object.keys(patch).sort(), ['look', ...keys].sort(), name)
    let manual = m.applyPatch(initial, {look})
    for (const key of keys) {
      assert.equal(patch[key], legacy[key], `${name} › ${key}`)
      assert.equal(m.exactValue(key, String(patch[key])), patch[key])
      manual = m.applyPatch(manual, {[key]:patch[key]})
    }
    assert.deepEqual(manual, m.applyPatch(initial, patch))
    assert.deepEqual(manual, {...initial, ...patch})
  }
})

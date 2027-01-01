import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { defaults, controls, looks, beds, preset } from './packages/waterfall-core/src/sim/settings'
      export { surfaceResponse, Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { restoreScene, sceneJSON } from './packages/waterfall-core/src/sim/config'
      export { shareURL, readShare } from './packages/waterfall-core/src/sim/share'
      export { applyPatch, exactValue } from './packages/waterfall-core/src/sim/recipe'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { prints, printRecipe, textureControls } from './packages/waterfall-core/src/sim/textures'
      export { drawing, drawingRecipes } from './packages/waterfall-core/src/sim/drawing'
      export * from './packages/waterfall-core/src/sim/texture-programs'
      export { instrumentFor, instruments } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { instrumentEntry } from './packages/waterfall-core/src/ui/instrument-entry'
      export { searchPaths } from './packages/waterfall-core/src/ui/paths'
      export { searchSettings, settingLabel } from './packages/waterfall-core/src/ui/catalog'
      export { findApps } from './packages/waterfall-core/src/ui/app-directory'
    `,
  },
  loader: { '.bin': 'binary' },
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
    'look', 'textureScale', 'relief', 'microDetail', 'rockScan', 'ink', 'hatching', 'inkLevels',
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

test('Texture presets recall only their own bank and preserve unrelated edits', () => {
  const programs = new Map(m.texturePrograms.map(item => [item.name, item.patch]))
  const names = [
    ...Object.values(m.prints).flatMap(Object.keys), ...Object.keys(m.drawingRecipes),
    'Arcade dusk', 'High resolution', 'Gilt ruins', 'Ash valley', 'Mosaic', 'Megalith',
  ]
  assert.equal(programs.size, m.texturePrograms.length)
  assert.deepEqual([...programs.keys()].sort(), names.sort())
  const initial = {
    ...m.defaults, surfaceColor: 1.67, textureScale: 1.25, audioLevel: .33,
    gravity: 5.8, routes:{ inkDots: 9, surfaceColor: 16 }, brushKnife:.73, celEra: 88,
  }
  for (const [name, patch] of programs) {
    const look = patch.look
    const keys = m.textureDials({...m.defaults, look}).mode
    const legacy = m.prints[look] ? m.printRecipe(look,m.prints[look][name])
      : m.drawingRecipes[name] && {...m.drawing.defaults,...m.drawingRecipes[name]}
    assert.deepEqual(Object.keys(patch).sort(), ['look', ...keys].sort(), name)
    let manual = m.applyPatch(initial, {look})
    for (const key of keys) {
      if (legacy) assert.equal(patch[key], legacy[key], `${name} › ${key}`)
      assert.equal(m.exactValue(key, String(patch[key])), patch[key])
      manual = m.applyPatch(manual, {[key]:patch[key]})
    }
    assert.deepEqual(manual, m.applyPatch(initial, patch))
    assert.deepEqual(manual, {...initial, ...patch})
  }
})

test('Mineral surfaces and texture presets survive scene files and edited links', async () => {
  const surfaces = ['Travertine', 'Rose granite', 'Malachite', 'Blue agate', 'Rippled sand']
  assert.deepEqual(m.beds.slice(21, 27), ['Cast iron', ...surfaces])
  const programs = ['Dry canvas', 'Gilt ruins', 'Mosaic', 'Arcade dusk', 'Lavender mist']
  for (const [index, bed] of surfaces.entries()) {
    const name = programs[index]
    const { patch } = m.texturePrograms.find(item => item.name === name)
    const settings = m.applyPatch(m.preset(0), { bed, textureScale: 1.75, ...patch })
    assert.equal(settings.bed, bed)
    assert.ok(m.surfaceResponse[bed].every(value => value > 0 && value <= 1))
    const file = m.sceneJSON(settings, new m.CameraRig(), new m.Simulation(), 0)
    const hash = new URL(await m.shareURL(file, 'https://example.org/')).hash
    for (const text of [file, await m.readShare(hash)]) {
      const saved = m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
      for (const [key, value] of Object.entries({ bed, textureScale: 1.75, ...patch }))
        assert.equal(saved[key], value, `${name} › ${key}`)
    }
  }
})

test('Rose granite keeps the grain continuous across faces and the two photo borders',
  { skip: !process.env.CASCADE_DAWN }, async () => {
    // At a distance the photos reduce to their measured crop means. Up close,
    // give each projection a different pattern to catch a switch of axes.
    const code = await withParts(`
      var<private> g: Globals;
      const mineralMaps = vec3u(1024, 1024, 5);
      fn textureNumLayers(t: vec3u) -> u32 { return t.z; }
      fn textureDimensions(t: vec3u) -> vec2u { return t.xy; }
      fn bankBed() -> f32 { return 23.; }
      fn noise(p: vec2f) -> f32 { return .5; }
      fn mineralTile(q: vec3f, w: vec3f, id: i32, lod: f32) -> vec3f {
        if (id >= 2) { return vec3f(.5); }
        let mean = select(vec3f(.5402, .5156, .5027), vec3f(.4889, .3870, .3348), id == 1);
        let grain = dot(w, sin(q * vec3f(13., 23., 31.)));
        return mean * (1. + select(.3 * grain, 0., lod > 3.));
      }
      @group(0) @binding(0) var<storage,read_write> out: array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) i: vec3u) {
        g.style.z = 1.;
        g.finishDetail.x = 1.;
        let p = vec3f(.3, 6.1, -2.88) + f32(i.x) * vec3f(.013, -.004, .009);
        let n = select(vec3f(1.,0.,0.), vec3f(0.,0.,1.), i.y == 1u);
        let pixel = select(.0001, .01, i.y == 2u);
        out[i.y * 128u + i.x] = vec4f(mineralSkin(p, n, n, n, vec3f(0.), 0., pixel).color, 1.);
      }`, 'common', 'minerals')
    const data = await shaderProof(process.env.CASCADE_DAWN, code, 128, 3)
    assert.ok(data.every(Number.isFinite))
    for (let channel = 0; channel < 3; channel++) {
      const plane = row => Array.from({ length: 128 }, (_, i) => data[4 * (row * 128 + i) + channel])
      const range = row => Math.max(...plane(row)) - Math.min(...plane(row))
      assert.ok(range(0) > .03, 'grain still visible')
      assert.deepEqual(plane(0), plane(1), 'shared edge')
      assert.ok(range(2) < .002, 'no grid of pale seams')
    }
  })

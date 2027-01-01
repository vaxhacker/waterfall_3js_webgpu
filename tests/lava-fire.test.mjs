import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, readGlobal, globalsLength, setup } from './gpu-commands.mjs'
import { shaderProof } from './shader-proof.mjs'
import { readShader, withParts } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/gpu/lava-fire'
      export { skiff } from './packages/waterfall-core/src/gpu/skiff'
      export { waterfrontUniforms } from './packages/waterfall-core/src/sim/waterfront'
      export { lavaFire } from './packages/waterfall-core/src/sim/lava'
      export { calderaFireKeys, calderaPrograms } from './packages/waterfall-core/src/sim/material-studio'
      export { generateScene, shuffleDefaults } from './packages/waterfall-core/src/sim/random'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
      export { modulate } from './packages/waterfall-core/src/sim/modulation'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const f = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(f.lavaFire.defaults)
const magma = { ...m.defaults, ...m.withLiquid('Magma') }

test('the draws and the shader divide the flames at the same places', async () => {
  const shader = readShader('lava-fire')
  for (const [name, first] of Object.entries(f.ventRanges)) {
    if (name === 'glow') continue
    assert.match(shader, new RegExp(`const FIRE_${name.toUpperCase()}=${first}u;`))
  }
  const draws = f.lavaFireDraws({ ...magma, magmaFire: 100, magmaSparks: 100, riverEnabled: true }, true, 2)
  const spans = draws.map(([count, first]) => [first, first + count]).sort((a, b) => a[0] - b[0])
  assert.equal(spans.length, 6)
  const limits = [...Object.values(f.ventRanges).slice(1), Infinity]
  for (const [i, [, end]] of spans.entries()) assert.ok(end <= limits[i], `range ${i} stays inside its own numbers`)
})

test('the fire near the camera is counted the same in the draws and the shader', async () => {
  const shader = readShader('lava-blaze')
  const read = (name) => Number(shader.match(new RegExp(`const ${name}=(\\d+)u;`))?.[1])
  assert.equal(f.nearFire.boxes, read('FIRE_CELLS') ** 2)
  assert.equal(f.nearFire.strandVertices, 6 * read('STRAND_ACROSS') * read('STRAND_DOWN'))
  assert.equal(f.nearFire.streams, read('FIRE_STREAMS'))
  assert.equal(f.nearFire.layers, read('STRAND_LAYERS'))
})

test('both fire passes check the vent and the drifting flame against the hull', async () => {
  const files = ['lava-fire', 'lava-blaze'].map(readShader)
  const source = new m.ShaderSource({ createShaderModule: spec => spec }, 'Lava', ...files)
  for (const entry of ['lavaMapFS', 'poolVent', 'lavaSpark'])
    assert.match(source.module(entry).code, /fn exposedLava\(/, entry)
  for (const entry of ['gasAt', 'lavaFlameFS'])
    assert.match(source.module(entry).code, /fn shelteredBySkiff\(/, entry)
})

test('the moving skiff shelters its floor but leaves the lake burning alongside', {
  skip: !process.env.CASCADE_DAWN,
}, async () => {
  const boats = m.presets.map((_, i) => m.preset(i)).filter(s => s.skiff > 0)
  assert.ok(f.lavaBurning(m.preset(m.sceneIndex('Boat Hire Closes at Six'))))
  const sites = boats.map(s => `vec4f(${f.waterfrontUniforms(s).slice(4, 8)})`)
  // The two edges of the actual bilge floor, from the bow to the transom.
  const floor = new Set()
  f.skiff((a, b, c, finish) => {
    if (finish[0] === 21.55) for (const point of [a, b, c]) floor.add(`vec3f(${point})`)
  }, () => {}, false, 0)
  assert.ok(floor.size > 40)
  const code = await withParts(`
    struct Boat { isleSkiff:vec4f }
    var<private> g:Boat;
    fn poolStage()->f32{return .7;}
    fn isleWater(p:vec2f)->f32{return poolStage()+dot(p-g.isleSkiff.xy,vec2f(.24,-.24));}
    @group(0) @binding(0) var<storage,read_write> result:array<vec4f>;
    @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
      if(id.x>=${floor.size}u){return;}
      let site=array(${sites})[id.y];
      g.isleSkiff=site;
      let p=skiffMotion(array(${[...floor]})[id.x],true);
      let side=site.xy+isleTurn(vec2f(site.z,0.),site.w);
      let under=exposedLava(p.xz);
      let inside=shelteredBySkiff(p)&&!shelteredBySkiff(p+vec3f(0.,2.*site.z,0.));
      let outside=exposedLava(side);
      g.isleSkiff.z=0.;
      result[id.y*${floor.size}u+id.x]=vec4f(under,select(0.,1.,inside),outside,exposedLava(p.xz));
    }`, 'waterfront', 'lava-fire')
  const values = await shaderProof(process.env.CASCADE_DAWN, code, floor.size, boats.length)
  for (let i = 0; i < values.length; i += 4)
    assert.deepEqual([...values.slice(i, i + 4)], [0, 1, 1, 1], `boat ${Math.floor(i / 4 / floor.size)}, vertex ${i / 4 % floor.size}`)
})

test('fire needs lava, and ice puts it out', () => {
  const lit = { ...magma, magmaFire: 80 }
  assert.equal(f.lavaBurning(magma), false, 'off unless asked for')
  assert.equal(f.lavaBurning(lit), true)
  assert.equal(f.lavaBurning({ ...lit, ...m.withLiquid('Water') }), false)
  assert.equal(f.lavaBurning({ ...lit, freeze: 100 }), false)
  const half = { ...lit, liquidB: 'Water', liquidMix: 50 }
  assert.ok(f.lavaFireUniforms(half)[0] < f.lavaFireUniforms(lit)[0])
  assert.ok(f.lavaFireUniforms({ ...lit, freeze: 50 })[0] < f.lavaFireUniforms(lit)[0])
})

test('fire that is off adds no draw, and fire that is on reaches the card without holding up a frame', async () => {
  const { device, output, rig, renderer, sim, maps, s } = setup(m.withLiquid('Magma'))
  try {
    const frame = (state) => {
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 0)
      const data = device.log.uniforms.filter((u) => u.length === globalsLength)
      assert.ok(data.length > 0)
      return data.map((u) => readGlobal(u, 'lavaFire'))
    }
    const flames = () => device.log.draws.filter(([vertex]) => vertex === 'lavaFlameVS')
    const near = () => new Set(device.log.draws.map(([vertex]) => vertex).filter((v) => /^lava(Map|Blaze|Strand)VS$/.test(v)))
    for (const value of frame(s)) assert.equal(value[0], 0)
    assert.equal(flames().length, 0)
    assert.equal(near().size, 0)
    const late = [], { createRenderPipeline } = device
    device.createRenderPipeline = (spec) => (late.push(spec.fragment?.entryPoint), createRenderPipeline(spec))
    const lit = { ...s, magmaFire: 50, magmaFlame: 2, magmaSparks: 25 }
    frame(lit)
    assert.equal(flames().length + near().size, 0, 'the lava goes on without fire while it compiles')
    assert.equal(renderer.growing, true, 'a paused scene draws again for it')
    await renderer.looks.pending
    assert.equal(renderer.growing, false)
    for (const value of frame(lit)) assert.deepEqual(value, [.5, 2, .25, 0])
    assert.deepEqual(late, [], 'no pass is compiled inside a frame')
    assert.ok(flames().length >= 3)
    assert.equal(near().size, 3)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('a scene that opens with fire burns in its first frame', () => {
  const { device, output, rig, renderer, sim, maps, s } = setup({ ...m.withLiquid('Magma'), magmaFire: 50 })
  try {
    renderer.render(output, rig, sim, s, 0)
    assert.ok(device.log.draws.some(([vertex]) => vertex === 'lavaFlameVS'))
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('no flames hang where the falls were when the lava runs down a rock slope', () => {
  for (const slideRun of [0, 1]) {
    const { device, output, rig, renderer, sim, maps, s } = setup({ ...m.withLiquid('Magma'), magmaFire: 50, slideRun })
    try {
      renderer.render(output, rig, sim, s, 0)
      const drawn = (pass) => device.log.draws.filter(([vertex]) => vertex === pass), flames = drawn('lavaFlameVS').map((draw) => draw.at(-1))
      assert.equal(drawn('slideStoneVS').length > 0, slideRun > 0)
      assert.equal(flames.includes(f.ventRanges.falls), !slideRun)
      assert.equal(drawn('lavaStrandVS').length > 0, !slideRun)
      // The pool burns on, and lava still spatters where it lands.
      for (const range of ['pool', 'spatter']) assert.ok(flames.includes(f.ventRanges[range]), range)
    } finally {
      renderer.destroy()
      output.destroy()
      maps.destroy()
    }
  }
})

// Scenes that were made to burn. The fire stays out in every other one.
const burning = new Set(['Do Not Look Up', ...['bank13', 'bank14'].flatMap((bank) => Object.keys(m.collections[bank] ?? {}))])

test('no other scene, random scene or Caldera program lights the fire', () => {
  for (const [i, p] of m.presets.entries())
    if (!burning.has(p.name)) assert.equal(m.preset(i).magmaFire, 0, p.name)
  for (const { name, patch } of f.calderaPrograms)
    for (const key of keys) assert.ok(!(key in patch), `${name} leaves ${key}`)
  for (let seed = 0; seed < 60; seed++) {
    const { index, settings: scene } = f.generateScene(magma, { ...f.shuffleDefaults, seed, wild: seed % 2 === 0 }, {}, Math.random)
    // One that begins as a burning scene goes on burning.
    if (!burning.has(m.presets[index].name)) assert.equal(scene.magmaFire, 0, `seed ${seed}`)
  }
})

test('scenes saved before the fire existed write the same file and link', async () => {
  const site = 'https://example.org/'
  let checked = 0
  for (const [index, { name }] of m.presets.entries()) {
    if (m.preset(index).liquid !== 'Magma' || burning.has(name)) continue
    checked++
    const rig = new m.CameraRig()
    rig.frame(m.preset(index))
    const now = m.sceneJSON(m.preset(index), rig, new m.Simulation(), index)
    const data = JSON.parse(now)
    for (const key of keys) delete data.settings[key]
    const old = JSON.stringify(data)
    assert.equal(now, old, name + ' leaves unused settings out')
    const restored = m.restoreScene(old, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) assert.equal(restored[key], f.lavaFire.defaults[key])
    const lit = m.sceneJSON({ ...restored, magmaFire: 60, magmaFlame: 1.5 }, rig, new m.Simulation(), index)
    const opened = await m.readShare(new URL(await m.shareURL(lit, site)).hash)
    const back = m.restoreScene(opened, new m.CameraRig(), new m.Simulation()).settings
    assert.equal(back.magmaFire, 60)
    assert.equal(back.magmaFlame, 1.5)
  }
  assert.ok(checked >= 10)
})

test('a scene that holds the removed Blue flame setting still opens', async () => {
  const index = m.presets.findIndex((_, i) => m.preset(i).liquid === 'Magma'), rig = new m.CameraRig()
  rig.frame(m.preset(index))
  const data = JSON.parse(m.sceneJSON({ ...m.preset(index), magmaFire: 60 }, rig, new m.Simulation(), index))
  Object.assign(data.settings, { magmaBlue: 40, routes: { magmaBlue: 1, magmaFire: 2 }, routeAmounts: { magmaBlue: { 1: .5 } },
    routeRanges: { magmaBlue: { 1: { min: 0, max: 50, scale: 50, curve: 1 } } }, chainLanes: { magmaBlue: 1 } })
  const opened = await m.readShare(new URL(await m.shareURL(JSON.stringify(data), 'https://example.org/')).hash)
  for (const file of [JSON.stringify(data), opened]) {
    const { settings } = m.restoreScene(file, new m.CameraRig(), new m.Simulation())
    assert.equal(settings.magmaFire, 60)
    assert.deepEqual(settings.routes, { magmaFire: 2 })
    assert.ok(!('magmaBlue' in settings))
  }
})

test('each fire setting takes an LFO like its neighbors and is filed under Caldera', () => {
  const filed = Object.entries(f.settingLocations).filter(([path]) => path.endsWith('Caldera')).flatMap(([, list]) => list.split(' '))
  assert.deepEqual([...f.calderaFireKeys], keys)
  for (const key of keys) {
    assert.ok(filed.includes(key), key)
    const routes = { [key]: 1 }
    assert.deepEqual(m.validateSettings({ ...magma, routes }).routes, routes, key)
    const base = { ...magma, magmaFire: 50, routes, shapeA: 'Sine', depthA: 60, rateA: 1 }
    const seen = new Set(Array.from({ length: 16 }, (_, i) => f.modulate(base, i * .031)[key]))
    assert.ok(seen.size > 8, key + ' moves with LFO A')
  }
})

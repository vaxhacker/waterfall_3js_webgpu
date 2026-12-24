import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { globalsLength, m, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { palmChoices, palmDefaults, palmDials, palmGrove, palmKinds, palmPlaces, palmsMove } from './src/sim/palms'
      export { hasTreeRoots } from './src/sim/tree-roots'
      export { buildPalms } from './src/gpu/palm-mesh'
      export { kindRows, kindTable, palmForms } from './src/gpu/palm-kinds'
      export { palmBreeze } from './src/gpu/palm-grove'
      export { standPalms, underPalms } from './src/gpu/palm-sites'
      export { rootedPatches } from './src/gpu/planting'
      export { palmBank } from './src/ui/palms'
      export { searchSettings } from './src/ui/catalog'
      export { settingLocations } from './src/ui/setting-locations'
      export { lockGroups, shuffleDefaults } from './src/sim/random'
      export { randomScene } from './src/sim/config'
      export { assignable } from './src/sim/destinations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { palmChoices, palmDefaults, palmDials, palmGrove, palmKinds, palmPlaces, palmsMove, hasTreeRoots, buildPalms, kindRows, kindTable,
  palmForms, palmBreeze, standPalms, underPalms, rootedPatches, palmBank, searchSettings, settingLocations, lockGroups, shuffleDefaults,
  randomScene, assignable } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(palmDefaults)
const scene = m.preset(m.presets.findIndex((p) => p.name === 'Palm Spring'))
/** Each new setting, moved off its start on its own. */
const moves = [{ palmKind: 'Royal' }, { palmPlace: 'Groves' }, { palmShare: 40 }, { palmUnder: 60 }, { palmSkirt: .5 }, { palmFruit: 6 },
  { palmShade: 1 }, { palmSnow: .7 }, { palmWind: 30 }]

test('every scene keeps the palms it has', () => {
  assert.deepEqual(Object.keys(m.defaults).slice(-keys.length), keys, 'links count on the order, so new settings go last')
  for (let i = 0; i < m.presets.length; i++) {
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], palmDefaults[key], m.presets[i].name + ' ' + key)
    assert.equal(palmGrove(s), false)
  }
  for (const patch of moves) {
    assert.equal(palmGrove({ ...scene, ...patch }), true, Object.keys(patch)[0])
    assert.equal(palmGrove({ ...scene, ...patch, palms: 0 }), false)
  }
  assert.equal(palmGrove({ ...scene, palmOther: 'Date' }), false, 'a second kind needs a share')
  assert.equal(palmGrove({ ...scene, routes: { palmWind: 1 } }), true, 'wind that is automated through 0 changes no palm')
})

test('saved scenes keep their bytes, and older ones open with their palms', () => {
  const index = m.presets.findIndex((p) => p.name === 'Palm Spring'), rig = new m.CameraRig()
  rig.frame(scene)
  const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), index)
  const text = save(scene)
  for (const key of keys) assert.ok(!text.includes(`"${key}"`), key)
  assert.deepEqual(m.validateSettings(JSON.parse(text).settings), scene)
  const grown = { ...scene, palmKind: 'Jungle', palmPlace: 'Frame', palmSkirt: .5, palmWind: 30 }
  assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
  assert.throws(() => m.validateSettings({ ...scene, palmKind: 'Plastic' }))
})

test('the folder holds every palm setting once, and search finds them', () => {
  const all = Object.keys(m.defaults).filter((key) => /^palm(s$|[A-Z])/.test(key)).sort()
  const shown = [...palmBank.fields, ...palmBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual([...shown].sort(), all)
  const placed = Object.entries(settingLocations).filter(([path]) => path.startsWith('World › Palm trees')).flatMap(([, list]) => list.split(' '))
  assert.deepEqual(placed.sort(), all)
  assert.equal(searchSettings('palm trees')[0], 'palms')
  assert.ok(searchSettings('coconut').includes('palmFruit'))
})

test('Plants locks them, random scenes leave them out, and every dial can be automated', () => {
  assert.ok(keys.every((key) => lockGroups.Plants.includes(key)))
  for (const wild of [true, false]) {
    const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild })
    for (const key of keys) assert.equal(settings[key], palmDefaults[key], key)
  }
  assert.ok(Object.keys(palmDials.controls).every(assignable))
})

/** A live scene that keeps a list of the passes built inside its frames. */
async function running(patch = {}) {
  const w = setup({ ...scene, ...patch }), { device, output, rig, sim, renderer } = w, late = []
  const make = device.createRenderPipeline
  let inside = false, s = w.s
  device.createRenderPipeline = (spec) => {
    if (inside) late.push(spec.label ?? spec.vertex.entryPoint)
    return make(spec)
  }
  device.createRenderPipelineAsync = async (spec) => make(spec)
  renderer.warm(s, false)
  await renderer.p.settled()
  return { ...w, late, frame(next = {}) {
    s = { ...s, ...next }
    device.log.draws.length = 0
    inside = true
    try { renderer.render(output, rig, sim, s, 0) } finally { inside = false }
    const drawn = (name) => device.log.draws.some((entry) => entry.includes(name))
    return { plain: drawn('palmVS'), grove: drawn('groveVS'), shade: drawn('groveSun') }
  }, end() {
    renderer.destroy()
    output.destroy()
    w.maps.destroy()
  } }
}
const plain = { plain: true, grove: false, shade: false }

test('the plain palms stay up until the grove is compiled, and come back at once', async () => {
  const w = await running()
  assert.deepEqual(w.frame(), plain)
  assert.equal(w.renderer.grove, undefined)
  for (const patch of [{ palmWind: 25 }, { palmShade: .8 }]) assert.deepEqual(w.frame(patch), plain, 'it waits')
  await w.renderer.looks.pending
  assert.deepEqual(w.frame(), { plain: false, grove: true, shade: true })
  assert.deepEqual(w.frame({ palmShade: 0 }), { plain: false, grove: true, shade: false })
  assert.deepEqual(w.frame({ palmWind: 0 }), plain)
  assert.equal(w.renderer.grove, undefined, 'and nothing is kept')
  await w.renderer.looks.pending
  w.frame({ palmWind: 5, routes: { palms: 1 } })
  const { grove } = w.renderer
  assert.deepEqual(w.frame({ palms: 0 }), { ...plain, plain: false })
  w.frame({ palms: 6 })
  assert.ok(grove && w.renderer.grove === grove, 'automated palms keep their mesh')
  assert.deepEqual(w.late, [], 'nothing is compiled inside a frame')
  w.end()
})

test('a scene that opens with a grove draws it in its first frame', async () => {
  const w = await running({ palmKind: 'Jungle', palmShade: 1 })
  assert.deepEqual(w.frame(), { plain: false, grove: true, shade: true })
  assert.deepEqual(w.late, [])
  w.end()
})

test('palms stand on the ground in every place, and plants only join them', () => {
  const { s, renderer } = setup({ ...scene, palms: 12 }), { terrain } = renderer, roots = new Float32Array(32 * 4)
  rootedPatches(s, terrain, roots)
  for (const palmPlace of palmPlaces) {
    const palms = standPalms({ ...s, palmPlace, palmLean: .3 }, terrain, roots)
    assert.ok(palms.length >= 8, `${palmPlace}: ${palms.length} palms`)
    for (const { x, y, z } of palms) assert.ok(Math.abs(terrain.at(x, z) - .18 - y) < .3, `${palmPlace} palm on the ground`)
    assert.deepEqual(standPalms({ ...s, palmPlace, palmLean: .3, palmWind: 90, palmFruit: 9 }, terrain, roots), palms)
  }
  const palms = standPalms({ ...s, palmShare: 50, palmKind: 'Royal' }, terrain, roots)
  assert.ok(palms.some(({ kind }) => kind === 'Royal') && palms.some(({ kind }) => kind === 'Fan'))
  const some = underPalms({ ...s, palmUnder: 40 }, terrain, palms), all = underPalms({ ...s, palmUnder: 100 }, terrain, palms)
  assert.ok(some.length > 20 && all.length > some.length)
  assert.deepEqual(all.slice(0, some.length), some)
  renderer.destroy()
})

test('the lists of faces fit their short numbers, and the kinds fit the shader', () => {
  const { indices, frond } = buildPalms(110)
  assert.ok(indices.every((i) => i < 65536) && indices.length % 3 === 0)
  assert.ok(frond(110, true).first + frond(110, true).count <= indices.length)
  assert.equal(kindTable(palmKinds).length, 4 * kindRows * palmKinds.length)
  assert.ok(kindTable(palmKinds).every(Number.isFinite))
  for (const kind of palmKinds) assert.ok(60 * palmForms[kind].pairs <= 110, kind)
})

test('wind starts at nothing and only grows, and still crowns keep their shade', () => {
  assert.deepEqual(palmBreeze({ palmWind: 0 }), [0, 0, 0])
  const pushes = [10, 25, 50, 75, 100].map((palmWind) => palmBreeze({ palmWind })).map(([steady, gusts]) => steady + gusts)
  assert.ok(pushes.every((push, i) => !i || push > pushes[i - 1]))
  const shaded = { ...scene, palmShade: 1, sway: 1, palmSway: 1, palmTempo: 1 }
  assert.equal(palmsMove(shaded), true)
  assert.equal(palmsMove({ ...shaded, sway: 0 }), false)
  assert.equal(palmsMove({ ...shaded, sway: 0, palmWind: 10 }), true)
  assert.equal(palmsMove({ ...shaded, palmShade: 0 }), false)
  assert.equal(hasTreeRoots({ ...scene, mangroves: 0, palmRoots: 1 }), true)
  assert.equal(hasTreeRoots({ ...scene, mangroves: 0, palmRoots: 1, palmWind: 10 }), false, 'the grove has feet of its own')
})

test('every kind keeps its shape over the whole range of its settings', {
  skip: !process.env.CASCADE_DAWN, timeout: 120000,
}, async () => {
  const { gpu, globals } = nativeGpu()
  const { GPUBufferUsage: B, GPUMapMode } = globals
  const device = await (await gpu.requestAdapter()).requestDevice()
  const w = await running({ palmKind: 'Jungle' }), { renderer, device: audit } = w
  try {
    const module = device.createShaderModule({
      code: renderer.p.grove.vertex.module.code + `
        @group(0) @binding(22) var<storage,read_write> points:array<vec4f>;
        @group(0) @binding(23) var<storage,read> drawn:array<vec2u>;
        @compute @workgroup_size(64) fn inspect(@builtin(global_invocation_id) id:vec3u) {
          let i=id.x;
          if(i<arrayLength(&points)){let v=gvPoint(GroveIn(drawn[i].x,drawn[i].y),false);points[i]=vec4f(v.p,length(v.n));}
        }`,
    })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'inspect' } })
    const dials = Object.keys(m.defaults).filter((k) => /^palm[A-Z]/.test(k) && typeof m.defaults[k] === 'number')
    const [low, high] = [1, 2].map((n) => Object.fromEntries(dials.map((k) => [k, m.controls[k][n]])))
    for (const palmKind of palmKinds) for (const patch of [{ palmWind: 25 }, { palmWind: 100, palmSnow: 1, palmSkirt: 1, palmFruit: 12, palmUnder: 100 }, { ...low, palmWind: 1 }, high]) {
      const written = new Map(), write = audit.queue.writeBuffer
      audit.queue.writeBuffer = (buffer, at, data, ...rest) => {
        written.set(buffer, data.slice())
        return write.call(audit.queue, buffer, at, data, ...rest)
      }
      audit.log.uniforms.length = 0
      w.frame({ ...scene, palmKind, ...patch, palms: 6 })
      audit.queue.writeBuffer = write
      // Each list the camera and the sun draw: some of its parts, and some of the points of each.
      const { look, lists, mesh: { plan } } = renderer.grove, drawn = []
      for (const { buffer, runs } of [lists.camera, lists.all]) for (const { first, count, from, many } of runs) {
        const ids = [...new Set(plan.indices.subarray(first, first + count))], words = written.get(buffer)
        for (let i = 0; i < many; i += Math.ceil(many / 6)) for (let j = i % 5; j < ids.length; j += Math.ceil(ids.length / 250)) drawn.push(ids[j], words[from + i])
      }
      const some = new Uint32Array(drawn), total = some.length / 2
      assert.ok(total > 2000, `${palmKind}: ${total} points`)
      const upload = (data, usage) => {
        const buffer = device.createBuffer({ size: data.byteLength, usage: usage | B.COPY_DST })
        device.queue.writeBuffer(buffer, 0, data)
        return buffer
      }
      const size = 16 * total
      const points = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC }), read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
      const frame = upload(audit.log.uniforms.find((data) => data.length === globalsLength), B.UNIFORM)
      const cmd = device.createCommandEncoder(), pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [
        { binding: 0, resource: { buffer: frame } }, { binding: 22, resource: { buffer: points } },
        { binding: 23, resource: { buffer: upload(some, B.STORAGE) } }] }))
      pass.setBindGroup(1, device.createBindGroup({ layout: pipeline.getBindGroupLayout(1), entries: [
        { binding: 0, resource: { buffer: upload(written.get(look), B.UNIFORM) } }] }))
      pass.dispatchWorkgroups(Math.ceil(total / 64))
      pass.end()
      cmd.copyBufferToBuffer(points, 0, read, 0, size)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const v = new Float32Array(read.getMappedRange())
      for (let i = 0; i < v.length; i += 4) {
        const told = `${palmKind} ${JSON.stringify(patch)} part ${some[i / 2 + 1] & 7} point ${some[i / 2]}: ${v.slice(i, i + 4).join(' ')}`
        assert.ok(Math.hypot(v[i], v[i + 1], v[i + 2]) < 45, told)
        assert.ok(v[i + 1] > -6 && v[i + 1] < 24, told)
        assert.ok(v[i + 3] > .4 && v[i + 3] < 1.6, told + ' has a normal')
      }
      points.destroy()
      read.destroy()
    }
  } finally {
    w.end()
    device.destroy()
  }
})

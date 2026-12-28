import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { treeRootMesh, mangroveSites } from './src/gpu/tree-roots'
      export { TreeRootDraw } from './src/gpu/tree-root-draw'
      export { rootedPatches } from './src/gpu/planting'
      export { treeRoots, hasTreeRoots } from './src/sim/tree-roots'
      export { settingLocations } from './src/ui/setting-locations'
      export { draftFrame } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { treeRootMesh, mangroveSites, TreeRootDraw, rootedPatches, treeRoots, hasTreeRoots, settingLocations, draftFrame } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const keys = Object.keys(treeRoots.defaults)
const on = { mangroves: 8, palmRoots: 1, palms: 6 }
const scenes = ['Hidden Sanctuary', 'Palm Spring', 'Florida Electric', 'Under the Mango Trees']

function grow(name, patch = on, level = 1) {
  const s = { ...regressionScene(m, name), ...patch }
  const { terrain } = m.landscapes.read(s)
  const palms = new Float32Array(32 * 4)
  rootedPatches(s, terrain, palms)
  return { s, terrain, palms, mesh: treeRootMesh(s, terrain, palms, level) }
}

// Scenes that were made with them. Every other one starts without.
const rooted = new Set(['bank13', 'bank14'].flatMap((bank) => Object.keys(m.collections[bank] ?? {})))

test('every other scene starts with mangroves and palm roots off', () => {
  for (let i = 0; i < m.presets.length; i++) {
    if (rooted.has(m.presets[i].name)) continue
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], treeRoots.defaults[key], m.presets[i].name + ' ' + key)
    assert.equal(hasTreeRoots(s), false)
  }
  assert.equal(hasTreeRoots({ ...m.preset(0), palmRoots: 1, palms: 0 }), false, 'palm roots need a palm')
})

test('saved scenes keep their bytes, and older ones open with the trees off', () => {
  for (const index of [0, 45, 130]) {
    const s = m.preset(index), rig = new m.CameraRig()
    rig.frame(s)
    const text = m.sceneJSON(s, rig, new m.Simulation(), index)
    for (const key of keys) assert.ok(!text.includes(`"${key}"`), key)
    assert.deepEqual(m.validateSettings(JSON.parse(text).settings), s)
    assert.ok(!keys.some((key) => key in m.presetPatch(index, s)))
    const changed = { ...s, mangroves: 3, rootReach: 1.4 }
    assert.deepEqual(m.presetPatch(index, changed), { ...m.presetPatch(index, s), mangroves: 3, rootReach: 1.4 })
    const again = JSON.parse(m.sceneJSON(changed, rig, new m.Simulation(), index)).settings
    assert.deepEqual(m.validateSettings(again), changed)
  }
})

test('LFO A and Input lane 1 on a root setting survive saving', () => {
  // Both are stored as 1, which is also where these three settings rest.
  const keys = ['rootSpread', 'rootDensity', 'rootReach']
  const s = {
    ...m.preset(0),
    routes: Object.fromEntries(keys.map((key) => [key, 17])),
    chainLanes: Object.fromEntries(keys.map((key) => [key, 1])),
  }
  for (const settings of [s, { ...s, routes: { rootSpread: 1, rootDensity: 1, rootReach: 1 }, chainLanes: {} }]) {
    assert.deepEqual(m.validateSettings(settings), settings)
    const scene = JSON.parse(m.sceneJSON(settings, new m.CameraRig(), new m.Simulation(), 0)).settings
    const tour = JSON.parse(JSON.stringify({ cues: [{ settings }] }, m.skipUnused)).cues[0].settings
    for (const saved of [scene, tour]) {
      assert.ok(!keys.some((key) => key in saved), 'the settings themselves are off')
      assert.deepEqual(m.validateSettings(saved), settings)
    }
  }
})

test('nothing is built when off, and a drag grows one tree a frame behind the old mesh', () => {
  const { s, terrain, palms } = grow('Palm Spring')
  const buffers = []
  const draw = new TreeRootDraw((data) => {
    const buffer = { size: data.byteLength, data, live: true, destroy() { this.live = false } }
    buffers.push(buffer)
    return buffer
  })
  const update = (patch, place = 'here') => draw.update({ ...s, ...patch }, terrain, place, palms, 1)
  update({ mangroves: 0, palmRoots: 0 })
  assert.deepEqual([buffers.length, draw.active, draw.revision, draw.growing], [0, false, 0, false])
  update({})
  update({ flow: 3 })
  assert.equal(buffers.length, 2, 'the first frame has its trees')
  assert.equal(draw.growing, false)
  // Move the slider on every frame, then let go.
  let frames = 0
  for (; frames < 40; frames++) update({ rootSpread: 1 + frames / 100 })
  assert.ok(draw.active && draw.revision > 1 && draw.revision < 12, 'progress shows during a drag: ' + draw.revision)
  const settled = { rootSpread: 1.39 }
  while (draw.growing) {
    update(settled)
    assert.ok(draw.active, 'old trees stay up')
    assert.ok(++frames < 90)
  }
  // A picture taken in the middle of a drag holds the trees of its settings.
  update({ rootSpread: .8 })
  update({ rootSpread: .9 })
  assert.ok(draw.growing)
  draw.update({ ...s, ...settled }, terrain, 'here', palms, 1, true)
  assert.equal(draw.growing, false)
  const { revision } = draw
  update(settled)
  assert.equal(draw.revision, revision)
  assert.deepEqual(buffers.map((b) => b.live), buffers.map((_, i) => i >= buffers.length - 2))
  assert.deepEqual(buffers.at(-2).data, treeRootMesh({ ...s, ...settled }, terrain, palms, 1).vertices, 'the settled mesh is the current one')
  update(settled, 'elsewhere')
  assert.equal(draw.growing, false, 'a new landscape never shows the old trees')
  assert.equal(draw.revision, revision + 1)
  update({ mangroves: 0, palmRoots: 0 })
  assert.ok(buffers.every((b) => !b.live))
  assert.equal(draw.active, false)
})

for (const [failed, method] of [['vertices', 'getMappedRange'], ['indices', 'unmap']]) {
  test(`an interrupted upload of tree ${failed} leaves no buffers and the same cut retries`, () => {
    const { s, terrain, palms } = grow('Palm Spring', { mangroves: 2 })
    const { renderer, device, maps, output } = setup()
    const { live } = device.log
    const draw = new TreeRootDraw((data, usage) => renderer.assets.upload(data, usage))
    const frame = area => draw.update(s, terrain, area, palms, 1)
    try {
      frame('before')
      assert.equal(device.log.live, live + 2)
      const first = draw.revision
      const create = device.createBuffer
      device.createBuffer = spec => {
        const buffer = create(spec)
        if (spec.usage & (failed === 'indices' ? GPUBufferUsage.INDEX : GPUBufferUsage.VERTEX)) {
          buffer[method] = () => { throw Error('upload interrupted') }
        }
        return buffer
      }
      assert.throws(() => frame('after'), /upload interrupted/)
      assert.equal(device.log.live, live, 'no old landscape or half-uploaded mesh')
      assert.equal(draw.active, false)
      device.createBuffer = create
      frame('after')
      assert.ok(draw.active && draw.revision > first, 'the same cut must try again')
      assert.equal(device.log.live, live + 2)
      draw.destroy()
      draw.destroy()
      assert.equal(device.log.live, live)
    } finally {
      for (const part of [draw, renderer, output, maps]) part.destroy()
    }
  })
}

test('one root mesh serves the sun, probe, camera, mirror and moss until the scene closes', () => {
  const { s, terrain, palms } = grow('Hidden Sanctuary')
  const device = deviceForAudit()
  const pass = device.createCommandEncoder().beginRenderPass()
  const roots = new TreeRootDraw((data, usage) => device.createBuffer({ size: data.byteLength, usage }))
  const pipeline = entryPoint => device.createRenderPipeline({ vertex: { entryPoint } })
  const p = {
    prop: item => pipeline(item.vertex),
    treeShadow: pipeline('treeSun'),
    coat: (plant, support) => pipeline(plant + support),
  }
  let bindings = 0
  const bind = () => { bindings++; return { entries: [] } }
  const plain = item => item
  const covered = item => pipeline(item.vertex.entryPoint + ' covered')
  roots.drawShadow(pass, p, bind)
  roots.draw(pass, p, plain)
  roots.drawCoat(pass, p, 'moss', covered)
  assert.deepEqual([bindings, device.log.draws.length], [0, 0])
  roots.update(s, terrain, 'here', palms, 1)
  const { vertices, indices, count } = roots.mesh
  assert.equal(vertices.usage, GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX)
  assert.equal(indices.usage, GPUBufferUsage.STORAGE | GPUBufferUsage.INDEX)
  roots.drawShadow(pass, p, bind)
  roots.draw(pass, p, plain)
  roots.draw(pass, p, covered)
  roots.draw(pass, p, covered)
  roots.drawCoat(pass, p, 'moss', covered)
  roots.drawShadow(pass, p, bind)
  assert.deepEqual(device.log.draws.map(([entry]) => entry),
    ['treeSun', 'treeVS', 'treeVS covered', 'treeVS covered', 'mossRoot covered', 'treeSun'])
  assert.ok(device.log.draws.every(([, , n]) => n === count))
  assert.deepEqual([bindings, device.log.live, device.log.peak], [1, 2, 2])
  roots.destroy()
  assert.equal(device.log.live, 0)
  roots.update(s, terrain, 'again', palms, 1)
  roots.drawShadow(pass, p, bind)
  assert.equal(bindings, 2, 'a new scene cannot keep a destroyed renderer’s uniform binding')
  roots.destroy()
  assert.equal(device.log.live, 0)
})

test('a routed scene grows the same trees', () => {
  const { s, terrain, palms } = grow('Hidden Sanctuary')
  const built = (settings) => {
    const meshes = []
    const upload = (data) => {
      meshes.push(data)
      return { destroy() {} }
    }
    new TreeRootDraw(upload).update(settings, terrain, 'here', palms, 1)
    return meshes
  }
  // A routed scene reaches the renderer as a frame that reads through to the scene.
  assert.deepEqual(built(draftFrame(s)), built(s))
})

test('mangrove roots leave the trunk above the water and end in the bed', () => {
  let trees = 0
  for (const name of scenes) {
    for (const patch of [on, { ...on, rootHeight: .3 }, { ...on, rootHeight: 1.6, rootSpread: 1.8, rootReach: 2.5, rootDensity: 2 }]) {
      for (const level of [0, 1]) {
        const { s, terrain, mesh } = grow(name, patch, level)
        const sites = mangroveSites(s, terrain)
        assert.ok(mesh.vertices.every(Number.isFinite))
        const roots = mesh.roots.filter((r) => !r.palm)
        trees += sites.length
        for (const [i, site] of sites.entries()) {
          assert.ok(site.y < .12 && site.y > -1.8, name + ' stands in the shallows')
          const own = roots.filter((r) => r.tree === 32 + i)
          assert.ok(own.length >= 5, `${name} tree ${i} has ${own.length} roots`)
          for (const { from, to, bed } of own) {
            assert.ok(from.y > .05, name + ' leaves above the water')
            assert.ok(to.y < bed - .02, `${name} ends ${to.y} over ${bed}`)
          }
          // A wide tree also braces itself on the bank behind it.
          const share = own.filter((r) => r.bed < 0).length / own.length
          assert.ok(share > (patch === on ? .3 : .15), `${name} tree ${i} has ${share} of its roots in water`)
        }
      }
    }
  }
  assert.ok(trees > 60)
})

test('picking a root names it, and lilies keep their own tags', () => {
  const s = m.preset(0)
  for (const [tag, label] of [[113, 'Tree root'], [114, 'Mangrove leaf'], [38, 'Lily pad'], [39, 'Water lily'], [115, 'Poppy']]) {
    assert.equal(m.identify(tag, s).label, label)
    assert.equal(m.zoneForTag(tag), 'Plants')
  }
})

test('every vertex keeps its part, its tree and its place on the bark', () => {
  const { mesh } = grow('Palm Spring')
  const parts = new Set()
  for (let i = 0; i < mesh.vertices.length; i += 8) {
    const kind = mesh.vertices[i + 6], id = Math.floor(kind), part = id >> 6, tree = id & 63
    parts.add(part)
    assert.ok(part === 0 || part === 1 ? tree >= 32 && tree < 40 : part < 4 && tree < 16, `part ${part} tree ${tree}`)
    // Bark coordinates are whole 1/65536ths, so float32 holds them exactly.
    assert.ok(Number.isInteger((kind - id) * 65536))
    assert.ok(Number.isInteger(mesh.vertices[i + 7]))
  }
  assert.deepEqual([...parts].sort(), [0, 1, 2, 3])
})

test('palm roots start on the trunk, and some reach the water', () => {
  const { s, palms, terrain, mesh } = grow('Hidden Sanctuary', { ...on, mangroves: 0 })
  let wet = 0
  for (const { tree, from, to } of mesh.roots) {
    const x = palms[4 * tree], y = palms[4 * tree + 1], z = palms[4 * tree + 2]
    assert.ok(Math.hypot(from.x - x, from.z - z) < .36 * s.palmGirth)
    assert.ok(from.y > y + .1 && from.y < y + .8)
    if (to.y < 0) wet++
    else {
      const d = terrain.spacing
      const near = [-d, 0, d].flatMap((a) => [-d, 0, d].map((b) => terrain.at(to.x + a, to.z + b)))
      assert.ok(to.y <= Math.max(...near), 'a dry end lies on the ground')
    }
  }
  assert.ok(wet > 10, `${wet} roots in the water`)
})

test('another mangrove never moves the ones already there', () => {
  const two = grow('Palm Spring', { mangroves: 2 }).mesh, three = grow('Palm Spring', { mangroves: 3 }).mesh
  assert.deepEqual(three.vertices.subarray(0, two.vertices.length), two.vertices)
  assert.deepEqual(three.indices.subarray(0, two.indices.length), two.indices)
})

test('only a scene with roots compiles or draws them', async () => {
  const opened = async (patch) => {
    const device = deviceForAudit(), labels = []
    for (const make of ['createRenderPipeline', 'createRenderPipelineAsync']) {
      const original = device[make]
      device[make] = (spec) => (labels.push(spec.vertex.entryPoint), original(spec))
    }
    const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
    const output = device.createTexture({ size: [960, 540], format: 'bgra8unorm' })
    const s = { ...m.preset(0), ...patch }, renderer = await m.Renderer.overlap(device, 'bgra8unorm')(maps, s)
    const sim = new m.Simulation(), rig = new m.CameraRig()
    rig.frame(s)
    sim.terrain = renderer.terrain
    rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
    renderer.render(output, rig, sim, s, 0)
    renderer.destroy()
    return labels.filter((l) => l === 'treeVS' || l === 'treeSun').sort()
  }
  assert.deepEqual(await opened({}), [])
  assert.deepEqual(await opened({ mangroves: 2 }), ['treeSun', 'treeVS'])
})

test('the settings sit beside the palms', () => {
  assert.match(settingLocations['World › Palm trees › Trunk'], /palmRoots/)
  assert.deepEqual(settingLocations['World › Mangroves & roots'].split(' ').sort(), keys.filter((k) => k !== 'palmRoots').sort())
})

test('a paused scene settles when a drag returns to the mesh that just finished', () => {
  const { s, terrain, palms } = grow('Palm Spring', { mangroves: 2 })
  const draw = new TreeRootDraw(() => ({ destroy() {} }))
  const update = (rootSpread) => draw.update({ ...s, rootSpread }, terrain, 'here', palms, 1)
  update(1)
  update(1.25)
  assert.ok(draw.growing)
  const initial = draw.revision
  for (let i = 0; i < 80 && draw.revision === initial; i++) update(1.5)
  assert.equal(draw.revision, initial + 1)
  assert.ok(draw.growing, 'the requested spread has moved on')
  update(1.25)
  assert.equal(draw.revision, initial + 1, 'the completed mesh already matches')
  assert.equal(draw.growing, false, 'the paused scene must stop requesting frames')
  draw.destroy()
})

test('a scene opens with the trees it had when rocks were placed or its slope was changed', () => {
  const rocks = m.writeRocks(Array.from({ length: 8 }, () => ({ shape: 'Round', material: 'Slate', turn: 0 })))
  const slope = { slideRun: 1, slideSteps: 3 }
  for (const [before, after, moves] of [[{}, { rocks }, false], [slope, { slideRun: 6 }, true]]) {
    const start = { mangroves: 6, foliage: false, ...before }
    const trees = (scene, s) => {
      do scene.renderer.render(scene.output, scene.rig, scene.sim, s, 0)
      while (scene.renderer.growing && scene.renderer.treeRoots.growing)
      const { vertices, indices } = scene.renderer.treeRoots.mesh
      return [vertices.size, indices.size]
    }
    const live = setup(start), opened = setup({ ...start, ...after })
    const first = trees(live, live.s), now = trees(live, m.validateSettings({ ...live.s, ...after }))
    assert.deepEqual(now, trees(opened, opened.s), Object.keys(after).join())
    assert.equal(now.join() !== first.join(), moves)
    for (const { renderer, output, maps } of [live, opened]) for (const part of [renderer, output, maps]) part.destroy()
  }
})

test('a paused A/B mix finishes both visible trees after crossing the midpoint', () => {
  const { s, rig, sim, renderer, device, maps, output } = setup({ mangroves: 4 })
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  try {
    sim.paused = true
    const mix = new m.Crossfader({ index: 0, settings: s }, 0)
    mix.mode = 'Match'
    mix.shape = { ...mix.shape, matchBlend: 90 }
    const draw = (position) => {
      mix.seek(position)
      const frame = mix.frame()
      stage.scrub(frame)
      return stage.draw(output, frame.settings, 0, 0, 0)
    }
    draw(0.48)
    mix.edit({ ...s, rootSpread: 1.65 })
    draw(0.48)
    assert.ok(renderer.growing)
    assert.ok(draw(0.52), 'crossing to B must keep drawing the unfinished A side')
    assert.equal(stage.arriving.renderer, renderer)
    assert.equal(stage.renderer.growing, false)
    assert.equal(draw(1), false, 'an invisible side must not keep the scene awake')
    let frames = 0
    while (draw(0.52)) assert.ok(++frames < 80, 'both sides should settle')
    assert.equal(renderer.growing, false)
    assert.equal(draw(0.52), false)
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

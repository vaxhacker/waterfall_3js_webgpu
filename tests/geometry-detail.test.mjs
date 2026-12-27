import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4, Vector3 } from 'three'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

test('device detail survives a reload and pressure changes only the live scale', () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let data
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => data, setItem: (_, value) => { data = value },
  } })
  try {
    const budget = new m.GeometryBudget()
    assert.deepEqual(budget.scale(), { projected: 0, micro: 0 })
    const options = { enabled: true, adaptive: true, detail: 100, micro: 50 }
    assert.ok(m.saveGeometry(options))
    budget.configure(m.loadGeometry())
    const full = budget.scale()
    assert.deepEqual(full, { projected: 2, micro: .5 })
    for (let i = 0; i < 10; i++) budget.sample(30, 60, 30)
    assert.deepEqual(budget.scale(), full)
    budget.sample(12, 60, 30)
    assert.deepEqual(budget.scale(), full)
    budget.sample(12, 60, 30)
    assert.ok(budget.scale().projected < full.projected && budget.scale().micro < full.micro)
    assert.deepEqual(budget.scale(true), full)
    assert.deepEqual(m.loadGeometry(), options)
    for (let i = 0; i < 5; i++) budget.sample(30, 60, 30)
    assert.deepEqual(budget.scale(), full)
    budget.configure({ ...options, adaptive: false })
    for (let i = 0; i < 20; i++) budget.sample(5, 60, 0)
    assert.deepEqual(budget.scale(), full)
    data = '{"enabled":true,"detail":-1,"micro":999}'
    assert.deepEqual(m.loadGeometry(), { enabled: true, detail: 0, micro: 100, adaptive: true })
    const cinema = { ...options, cinematic: m.cinematicDefaults }
    assert.ok(m.saveGeometry(cinema))
    assert.deepEqual(m.loadGeometry(), cinema)
    for (const enabled of [true, false]) {
      const old = { ...options, enabled }
      const on = m.toggleCinematic(old, true)
      on.cinematic = { ...on.cinematic, displacement: 33, surface: 'Red cliff', resolution: 2048 }
      budget.configure(on)
      assert.deepEqual(budget.scale(false, true), new m.GeometryBudget(old).scale())
      assert.ok(budget.scale().cinematic)
      m.saveGeometry(on)
      const off = m.toggleCinematic(m.loadGeometry(), false)
      assert.equal(off.enabled, enabled)
      assert.equal(off.cinematic, undefined)
      m.saveGeometry(off)
      assert.deepEqual(m.toggleCinematic(m.loadGeometry(), true), on)
    }
    data = JSON.stringify({ ...options, cinematic: { surface: 'unknown', resolution: 8192, vegetation: -1, displacement: 120 } })
    assert.deepEqual(m.loadGeometry().cinematic, {
      surface: 'Original', resolution: 2048, vegetation: 0, displacement: 100, denseWater: false,
    })
    data = 'broken'
    assert.equal(m.loadGeometry().enabled, false)
  } finally {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  }
})

test('each curved plant keeps its original vertices, material seams and bounds', () => {
  const scans = m.fieldScans(), device = deviceForAudit(), gpu = m.uploadScans(device)
  try {
    for (const mesh of scans.meshes.slice(5)) {
      const box = gpu.boxes.get(mesh.start), { vertices, indices } = m.refineSurface(scans, mesh, box)
      assert.equal(indices.length, 4 * mesh.length)
      assert.ok(indices.every(i => i < vertices.length / 8))
      assert.ok(vertices.every(Number.isFinite))
      assert.deepEqual(vertices.subarray(0, mesh.count * 8), scans.vertices.subarray(mesh.base * 8, (mesh.base + mesh.count) * 8))
      const p = new Vector3()
      for (let k = 0; k < vertices.length; k += 8) assert.ok(box.containsPoint(p.fromArray(vertices, k)))
      assert.equal(gpu.fine(mesh), gpu.fine(mesh))
    }
  } finally {
    gpu.releaseFine()
    gpu.vertices.destroy()
    gpu.indices.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('screen size splits visible batches in order with a hard ceiling on refinement', () => {
  const device = deviceForAudit(), gpu = m.uploadScans(device), field = new m.Field(device, gpu)
  const s = { ...m.preset(0), foliage: true, foreground: 1, shrubs: 100, space: 'Gorge', look: 'Photorealistic', pattern: 'None' }
  const vp = new Matrix4(), mesh = m.fieldScans().meshes[5]
  const values = new Float32Array(Array.from({ length: 70 }, (_, i) => {
    const r = i % 2 ? .001 : .4
    return [r, 0, 0, 0, 0, r, 0, 0, 0, 0, r, .5, 7, 0, 1, i]
  }).flat())
  const project = (pixels, mirror = false) => field.project(s, vp, mirror, undefined, pixels).draws
  try {
    field.update(s, undefined, { draws: [{ ...mesh, first: 0, instances: 70, plant: true }], values })
    assert.equal(project(0).length, 1)
    const runs = project(1400)
    assert.ok(runs.length > 2)
    assert.equal(runs, project(1400))
    let total = 0, cost = 0
    for (const d of runs) {
      assert.equal(d.first, total)
      total += d.instances
      if (d.level === 'fine') {
        assert.equal(d.first % 2, 0)
        cost += d.length * d.instances
      }
    }
    assert.equal(total, 70)
    assert.ok(cost > 150000 && cost <= 180000)
    assert.equal(project(1400, true)[0].level, undefined)
    assert.equal(project(1)[0].level, undefined)
    assert.equal(project(0)[0].instances, 70)
  } finally {
    field.destroy()
    gpu.indices.destroy()
    gpu.vertices.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('a boulder and its water use the same close mesh without changing supports', () => {
  const device = deviceForAudit(), stones = new m.PlacedStones(device), calls = []
  const pass = { setVertexBuffer() {}, setIndexBuffer() {}, setPipeline() {}, drawIndexed(...args) { calls.push(args) } }
  const data = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, .96, 0])
  try {
    stones.place([0], data)
    const base = stones.supports[0]
    assert.equal(stones.close(new Vector3(0, 0, 100), 800), 0)
    const near = stones.close(new Vector3(0, 0, 2), 800)
    stones.draw(pass, {}, near)
    stones.draw(pass, {}, near)
    assert.deepEqual(calls[0], calls[1])
    assert.equal(calls[0][0], 12 * base.triangles)
    const macro = stones.close(new Vector3(0, 0, 1), 800, true)
    stones.draw(pass, {}, macro)
    assert.equal(calls[2][0], 48 * base.triangles)
    stones.draw(pass, {}, near)
    assert.deepEqual(calls[3], calls[0])
    assert.deepEqual(stones.supports[0], base)
  } finally {
    stones.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('the main camera refines vegetation and restores the original draws on bypass', () => {
  const { device, maps, output, renderer, sim, rig, s } = setup({ foliage: true, shrubs: 100, foreground: 1,
    pines: 12, palms: 0, fungi: 16, fungusSize: 2, look: 'Photorealistic', space: 'Gorge', pattern: 'None' })
  const draw = (scale) => {
    renderer.geometryScale = scale
    device.log.draws.length = 0
    renderer.render(output, rig, sim, s, 0)
    const globals = device.log.uniforms.findLast(u => u.length === globalsLength)
    assert.deepEqual(readGlobal(globals, 'geometry').slice(0, 2), [scale.projected, scale.micro])
    return device.log.draws.filter(([v]) => ['scanVS', 'floraVS', 'pineVS'].includes(v))
  }
  try {
    const before = draw(m.originalScale)
    const after = draw({ projected: 2, micro: 1 })
    const grove = draws => draws.filter(([v]) => v === 'floraVS')
    const finest = draws => Math.max(...grove(draws).map(([, , indices]) => indices))
    const instances = draws => grove(draws).reduce((sum, [, , , count]) => sum + count, 0)
    assert.ok(finest(after) > finest(before))
    assert.equal(instances(after), instances(before))
    assert.ok(grove(after).every(([, , , , start = 0]) => start === 0))
    assert.ok(after.some(([v, , , , start]) => v === 'pineVS' && start >= 16384))
    assert.ok(after.filter(([v]) => v === 'scanVS').length > before.filter(([v]) => v === 'scanVS').length)
    assert.deepEqual(draw(m.originalScale), before)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('Cinematic respects sheet ceilings, fixed capture and adaptive load', () => {
  const budget = new m.GeometryBudget({ ...m.standardGeometry, enabled: true, cinematic: m.cinematicDefaults })
  const s = { ...m.preset(0), quality: 'Ultra', sheetTessellation: 2 }
  const grid = fixed => m.sheetGrid(s, false, budget.scale(fixed).cinematic.denseWater)
  assert.equal(grid(false), 456)
  assert.equal(m.sheetGrid(s, true, true), 32)
  for (const quality of ['Low', 'High']) {
    const state = { ...s, quality }
    assert.equal(m.sheetGrid(state, false, true), m.sheetGrid(state))
  }
  for (let i = 0; i < 8; i++) budget.sample(10, 60, 0)
  assert.equal(grid(false), 304)
  assert.ok(budget.reduced)
  assert.equal(budget.scale(false, true).cinematic, undefined)
  assert.equal(grid(true), 456)
  assert.equal(budget.scale().cinematic.rocks, false)
  assert.ok(budget.scale().cinematic.vegetation < budget.scale(true).cinematic.vegetation)
  assert.equal(budget.scale().cinematic.displacement, .7)
  for (let i = 0; i < 20; i++) budget.sample(60, 60, 0)
  assert.equal(budget.reduced, false)
  assert.equal(grid(false), 456)
})

test('Cinematic refines foreground plants twice and selects nearby outcrops within separate budgets', () => {
  const device = deviceForAudit(), gpu = m.uploadScans(device), field = new m.Field(device, gpu)
  const s = { ...m.preset(0), foliage: true, foreground: 1, shrubs: 100, space: 'Gorge', pattern: 'None' }
  const meshes = m.fieldScans().meshes
  const values = new Float32Array([3, 7].flatMap(id => [.3, 0, 0, 0, 0, .3, 0, 0, 0, 0, .3, .5, id, 0, 1, 0]))
  const project = (vegetation, rocks) => field.project(s, new Matrix4(), false, undefined, 6000, vegetation, rocks).draws
  try {
    field.update(s, undefined, { draws: [0, 5].map((i, first) => ({ ...meshes[i], first, instances: 1, plant: !!first })), values })
    const runs = project(1, true)
    assert.deepEqual(runs.map(d => d.level), ['fine', 'macro'])
    assert.equal(gpu.fine(runs[0]).length, 4 * meshes[0].length)
    assert.equal(gpu.fine(runs[1]).length, 16 * meshes[5].length)
    assert.deepEqual(project(0, false).map(d => d.level), [undefined, 'fine'])
    assert.equal(gpu.fine(project(0, false)[1]).length, 4 * meshes[5].length)
  } finally {
    field.destroy()
    gpu.releaseFine()
    gpu.indices.destroy()
    gpu.vertices.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('showcase edits and rock scan strength round-trip without changing the gallery', () => {
  for (const { scene, patch } of m.cinematicShots) {
    const index = m.presets.findIndex(p => p.name === scene)
    assert.ok(index >= 0, scene)
    const base = m.preset(index)
    for (const rockScan of [0, 42, 100]) {
      const s = m.validateSettings({ ...base, ...patch, rockScan })
      const save = m.presetPatch(index, s)
      const restored = m.restorePatch(index, save, () => Error('Invalid showcase'))
      assert.equal(restored.rockScan, rockScan)
      for (const key of Object.keys(patch)) assert.equal(restored[key], s[key], key)
    }
    assert.equal(m.preset(index).rockScan, 100)
  }
})

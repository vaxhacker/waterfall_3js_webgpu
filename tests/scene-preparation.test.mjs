import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { designSurface } from './packages/waterfall-core/src/sim/designer-flow'
      export { steady } from './packages/waterfall-core/src/sim/rock-contact'
      export { bambooRun } from './packages/waterfall-core/src/gpu/bamboo'
      export { LandscapeCache } from './packages/waterfall-core/src/gpu/cache'
      export { fieldKey, populate } from './packages/waterfall-core/src/gpu/field'
      export { landscape, groundPlants } from './packages/waterfall-core/src/gpu/landscape'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { altarForms } from './packages/waterfall-core/src/sim/altar'
      export { plantSite } from './packages/waterfall-core/src/gpu/planting'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { preset, presets } from './packages/waterfall-core/src/sim/settings'
    `,
  },
  platform: 'node',
  target: 'es2022',
  bundle: true,
  format: 'esm',
  loader: { '.bin': 'binary' },
  write: false,
})
const { designSurface, steady, bambooRun, LandscapeCache, fieldKey, populate, landscape, groundPlants, prepare, preset, presets, presetIndex, formerScene, plantSite, Terrain, altarForms } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const rain = preset(presets.findIndex((p) => p.name === 'Rain on the Desktop'))

test('a root at the edge of a raster cell stays on the supporting triangle', () => {
  // The raster samples x=0 inside this ledge. A request just outside its
  // edge still rounds to that height, with empty space directly below it.
  const points = [[-2, -2], [0.002, -2], [0.002, 2], [-2, -2], [0.002, 2], [-2, 2]]
  const data = new Float32Array(points.flatMap(([x, z]) => [x, 1 + x * 0.3 + z * 0.4, z, 0, 1, 0, 0, 1]))
  for (const span of [24, 33, 48]) {
    const terrain = new Terrain(data, 6, span)
    const x = 0.34 * terrain.spacing
    const site = plantSite(terrain, x, 0.01, 'grass')
    assert.ok(site && site.x <= 0.002)
    assert.ok(Math.abs(site.y - (1 + site.x * 0.3 + site.z * 0.4)) < 1e-6)
  }
})

test('the two free outlet crowns spare the shoulders, pool and channel-fed scenes', () => {
  const points = [[-6, -4], [4, -4], [4, 0], [-6, -4], [4, 0], [-6, 0]]
  const s = preset(0)
  for (const [x, y] of [[-3.75, 2.9], [1.8, 1.3], [-3.75, 0.4], [1.8, 0.4]]) {
    const rock = new Float32Array(points.flatMap(([u, z]) => [u, y, z, 0, 1, 0, 0, 1]))
    const terrain = new Terrain(rock, 6, s.basin)
    const marked = (u, patch = {}) => {
      const root = { x: u, y: 0, z: -1.7, start: 0, end: 8 }
      const blade = new Float32Array([u, 0, root.z, 0, 1, 0, 8.2, 12345])
      const v = groundPlants(blade, [root], terrain, { ...s, ...patch })
      assert.equal(v.length, 8)
      assert.equal(v[7] & 0x7fffff, 12345)
      return v[7] >= (1 << 23)
    }
    assert.equal(marked(x), y > 1)
    assert.ok(!marked(x - 0.68) && !marked(x + 0.68))
    assert.ok(!marked(x, { riverEnabled: true }) && !marked(x, { region: 'Power station' }))
  }
})

test('the outlet excludes entire rush groups, with roots at their usual depth', () => {
  const s = preset(0)
  const flag = 1 << 23
  assert.equal(fieldKey(s), fieldKey({ ...s, sideJets: 0, wind: 1, freeze: 70, spray: 0, flow: 1.4 }))
  for (const preview of [false, true]) {
    const { vertices, solidCount, roots } = landscape(s, preview)
    const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
    populate(s, terrain)
    const v = groundPlants(vertices, roots, terrain, s)
    let cleared = 0, retained = 0, awns = 0
    for (const { start, end, x, y, z } of roots) {
      if (Math.floor(v[start + 6]) !== 8) continue
      const marked = v[start + 7] >= flag
      if (marked) {
        cleared++
        assert.ok(Math.abs(y - terrain.at(x, z) + 0.074) < 1e-5)
        assert.ok(z > -2.75 && z < -0.45)
        assert.ok((y > 2 && Math.abs(x + 3.75) < 0.55) || (y > 0.7 && Math.abs(x - 1.8) < 0.5))
        for (let i = start; i < end; i += 8) {
          if (Math.floor(v[i + 6]) === 9) awns++
          assert.ok(v[i + 7] >= flag && ((v[i + 7] - flag) >> 18) <= 24)
        }
      } else {
        if (y > 2.5 && z > -2.5 && z < -1.4) assert.ok(Math.abs(x + 3.75) > 0.31)
        retained++
      }
    }
    assert.ok(cleared && awns && retained > 10 * cleared)
  }
})

test('grass is slim, keeps a direction for its on-screen width and never collapses', () => {
  for (const name of ['Wind Through Reeds', 'Foxglove Reach']) {
    const { vertices: v, solidCount } = prepare({ ...regressionScene({ preset, presetIndex, formerScene }, name), opening: 1 })
    let checked = 0
    for (let i = solidCount * 8; i < v.length; i += 24) {
      const kind = Math.floor(v[i + 6])
      if (kind !== 8 && kind !== 9) continue
      const [a, b, c] = [0, 8, 16].map((k) => v.subarray(i + k, i + k + 8))
      assert.ok(Math.hypot(a[3], a[5]) > 1e-3, 'a level part gives the shader its heading')
      const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k])
      const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2
      const long = Math.max(Math.hypot(...u), Math.hypot(...w))
      assert.ok(area > 0 && area / long < 0.011, `${name}: ${area / long}`)
      checked++
    }
    assert.ok(checked > 10000, `${name}: ${checked}`)
  }
})

for (const [name, counts] of [['Jade Monsoon', [13, 6]], ['Bamboo Downpour', [7, 10]]]) {
  test(`${name} keeps both groves clear of the main curtain and side streams`, () => {
    const s = preset(presetIndex(name))
    const sheet = designSurface(steady(s), 0)
    // Cross sections of the five outlets in landing.wgsl, at each centimetre
    // of height. The low spring starts 68 cm downstream of the upper lip.
    const slices = Array.from({ length: 649 }, () => [])
    for (const [slot, height] of [6.48, 6.39, 6.32, 6.43, 2.64].entries()) {
      const left = sheet.filament(-0.5, slot), right = sheet.filament(0.5, slot)
      for (let i = 0; i / 100 <= height; i++) {
        const row = sheet.station(Math.sqrt(1 - i / 100 / height))
        const a = left(row), b = right(row)
        slices[i].push([a.x - 0.72, b.x - 0.72, a.z - (slot === 4 ? 2.58 : 3.26)])
      }
    }
    for (const [preview, compact] of [[false, false], [true, false], [false, true]]) {
      const { vertices: v } = prepare(s, preview, undefined, compact)
      const [first, count] = bambooRun(v)
      const banks = [new Set(), new Set()]
      for (let i = first * 8; i < (first + count) * 8; i += 8) {
        const x = v[i], y = v[i + 1], z = v[i + 2]
        if ((v[i + 7] & 3) === 1 && y === v[i + 4]) banks[+(x > 0)].add(`${v[i + 3]}/${v[i + 5]}`)
        if (y < 0 || y > 6.48) continue
        for (const [left, right, depth] of slices[Math.round(y * 100)]) {
          if (x > left - 0.1 && x < right + 0.1 && Math.abs(z - depth) < 0.55)
            assert.fail(`bamboo in the falls at ${x}, ${y}, ${z}`)
        }
      }
      assert.deepEqual(banks.map((bank) => bank.size), counts, 'keep both banks planted')
    }
  })
}

test('bamboo leaf joints share their stalk height and buried growth origin', () => {
  const scene = preset(presets.findIndex((p) => p.name === 'Bamboo Downpour'))
  for (const preview of [true, false]) {
    const { vertices: v, solidCount, terrain } = prepare(scene, preview)
    // The pass for soft edges draws the whole grove as one run.
    const [first, count] = bambooRun(v)
    const canes = Array.from({ length: v.length / 8 }, (_, i) => i).filter((i) => Math.floor(v[i * 8 + 6]) === 11)
    assert.deepEqual([first, first + count - 1, count], [canes[0], canes.at(-1), canes.length])
    const plants = new Map()
    for (let i = solidCount * 8; i < v.length; i += 24) {
      if (Math.floor(v[i + 6]) !== 11) continue
      const [x, y, z] = v.subarray(i + 3, i + 6)
      const key = `${x}/${z}`
      if (!plants.has(key)) {
        assert.ok(Math.abs(terrain.at(x, z) - 0.074 - y) < 1e-6)
        plants.set(key, { y, nodes: new Map(), wood: new Map(), leaves: [], sides: new Map() })
      }
      const plant = plants.get(key)
      for (let k = i; k < i + 24; k += 8) {
        const p = v.subarray(k, k + 3), code = v[k + 7]
        assert.deepEqual([...v.subarray(k + 3, k + 6)], [x, plant.y, z])
        assert.ok(Number.isInteger(code) && code > 0 && code < 2 ** 24)
        assert.ok(p.every(Number.isFinite) && p[1] >= y && p[1] < y + 11.5)
        assert.ok(Math.hypot(p[0] - x, p[2] - z) < 4.5)
        const part = code & 3
        if (part === 1) {
          if (((code >> 6) & 3) === 1) plant.nodes.set((code >> 8) & 63, p[1])
          // A corner, by its node and its direction from the axis.
          plant.sides.set(code & 0x3ffc, [p, code >> 18])
        }
        if (part < 3) plant.wood.set(p[1], [...(plant.wood.get(p[1]) ?? []), p])
        else if (k === i && ((code >> 13) & 3) === 0) {
          // A blade has two triangles on the phone and adds a second
          // pair of corners on desktop. The final triangle ends in a tip.
          const tip = i + (preview ? 4 : 10) * 8
          assert.equal((v[tip + 7] >> 13) & 3, 3)
          assert.equal(v[tip + 7] & ~(3 << 13), code)
          if (!preview) {
            const far = i + 4 * 8
            assert.equal(v[far + 7], code | (1 << 23) | (1 << 13))
            assert.ok(v[far + 1] > p[1] + 0.67 * (v[tip + 1] - p[1]), 'the blade arches above its chord')
          }
          plant.leaves.push(p)
        }
      }
    }
    assert.ok(plants.size > 4)
    for (const { y, nodes, wood, leaves, sides } of plants.values()) {
      // Every node is there, one above the other, and the foot is bare.
      const rings = [...nodes].sort(([a], [b]) => a - b), every = preview ? 2 : 1
      const last = rings.at(-1)[0]
      assert.ok(last > 14)
      assert.deepEqual(rings.map(([j]) => j), rings.map((_, i) => Math.min(last, i * every)))
      for (let i = 1; i < rings.length; i++) assert.ok(rings[i][1] > rings[i - 1][1])
      // The soft outline lies on the culm: its packed radius is the drawn one.
      for (const [corner, [p, packed]] of sides) {
        const angle = (corner >> 2) & 15
        const ring = corner & ~(15 << 2)
        if (angle === 8) assert.deepEqual(p, sides.get(ring)[0], 'the grain seam closes')
        const opposite = sides.get(ring | (((angle + 4) % 8) << 2))[0]
        const r = Math.hypot(p[0] - opposite[0], p[2] - opposite[2]) / 2
        assert.ok(preview ? packed === 0 : Math.abs((packed * 0.14) / 63 - r) < 0.0012)
      }
      // The lip stands proud of both shoulders. Small views keep the
      // ring position but shade the lip on a straight section of cane.
      const foot = 1 << 8
      if (!preview) {
        const radius = (ring) => sides.get(foot | (ring << 6))[1]
        assert.ok(radius(1) > radius(0) && radius(1) > radius(2))
      }
      assert.equal(new Set(leaves.map((p) => p.join())).size, leaves.length, 'one blade per attachment')
      assert.ok(leaves.length > (preview ? 50 : 100), String(leaves.length))
      const crown = Math.max(...wood.keys())
      for (const p of leaves) {
        assert.ok(p[1] - y > 0.2 * (crown - y))
        // Same height exactly, or the wind would pull the leaf off its twig.
        assert.ok(wood.get(p[1])?.some((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 0.0031))
      }
    }
  }
  assert.deepEqual(bambooRun(prepare(rain).vertices), [0, 0])
})

test('rock texture projection agrees across facets and moving river blades retain their sign', () => {
  const scene = { ...preset(0), riverEnabled: true, foliage: true }
  const { vertices: v, solidCount } = prepare(scene, true)
  const shared = new Map()
  let repeated = 0
  for (let i = 0; i < solidCount * 8 && shared.size < 1200; i += 8) {
    const finish = v[i + 7]
    if (v[i + 6] !== 0 || finish <= 2) continue
    assert.ok(Number.isInteger(finish) && finish < 2 ** 24)
    const key = `${v[i]}/${v[i + 1]}/${v[i + 2]}`
    if (shared.has(key)) {
      assert.equal(finish, shared.get(key))
      repeated++
    } else shared.set(key, finish)
  }
  assert.ok(repeated > 100)
  let upstream = 0
  for (let i = solidCount * 8; i < v.length; i += 24) {
    if (Math.floor(v[i + 6]) !== 8 || v[i + 7] >= 0) continue
    assert.ok(v[i + 15] < 0 && v[i + 23] < 0)
    upstream++
  }
  assert.ok(upstream > 0)
})

test('switching foliage preserves solid triangles, collision heights, and fixed architecture', () => {
  const off = { ...rain, foliage: false }
  assert.notEqual(fieldKey(off), fieldKey(rain))
  const plants = prepare(rain, true)
  const bare = prepare(off, true)
  assert.equal(bare.solidCount, plants.solidCount)
  assert.equal(bare.vertices.length, bare.solidCount * 8)
  assert.deepEqual(bare.architecture, plants.architecture)
  assert.deepEqual(bare.terrain.heights, plants.terrain.heights)
  assert.ok(Buffer.from(bare.vertices.buffer, 0, bare.vertices.byteLength).equals(
    Buffer.from(plants.vertices.buffer, 0, bare.vertices.byteLength),
  ))
  assert.equal(fieldKey(rain), fieldKey({ ...rain, hemp: 100 }))
  assert.ok(plants.withoutHemp >= plants.solidCount)
  assert.ok(plants.withoutHemp < plants.vertices.length / 8)
  for (let i = plants.withoutHemp * 8; i < plants.vertices.length; i += 8)
    assert.equal(Math.floor(plants.vertices[i + 6]), 10)
  const vines = prepare({ ...rain, vineDensity: 1, vineDrop: 1 }, true)
  assert.equal(vines.withoutHemp, plants.withoutHemp)
  assert.equal(vines.vertices.length, plants.vertices.length, 'vines are no part of the land')
  assert.ok(!plants.terrain.vines && vines.terrain.vines.clumps.length > 0)
})

test('rapid selection coalesces in-flight landscape jobs, then releases waits after worker failure', async () => {
  const worker = globalThis.Worker
  const document = globalThis.document
  const messages = []
  const cache = new LandscapeCache()
  let running
  globalThis.document = { getElementById: () => null, querySelector: () => ({ content: 'terrain.js' }) }
  globalThis.Worker = class {
    constructor() {
      running = this
    }
    postMessage(message) {
      if (message.settings) messages.push(message)
    }
    terminate() {}
  }
  try {
    cache.prefetch(rain)
    const same = cache.request({ ...rain, hemp: 40 })
    const stale = cache.request(preset(0))
    const deck = cache.requestBeside(preset(2), rain)
    const latest = cache.request(preset(1))
    assert.ok(same() && latest())
    assert.equal(stale(), false)
    assert.ok(deck() && latest(), 'a deck of the Mixer waits for its turn')
    assert.equal(messages.length, 1)
    running.onmessageerror()
    await new Promise(setImmediate)
    assert.ok(!latest() && !same())
    deck()
    await new Promise(setImmediate)
    assert.ok(!deck())
  } finally {
    cache.dispose()
    if (worker === undefined) delete globalThis.Worker
    else globalThis.Worker = worker
    if (document === undefined) delete globalThis.document
    else globalThis.document = document
  }
})

test('a land that was just asked for stays when the next one arrives', () => {
  const four = () => new Float32Array(4)
  const land = { vertices: four(), terrain: { heights: four() }, field: { values: four() }, architecture: { bounds: four() } }
  const cache = new LandscapeCache(128), scenes = [0, 1, 2].map((i) => preset(i))
  for (const s of scenes.slice(0, 2)) cache.store(fieldKey(s), land)
  assert.equal(cache.request(scenes[0]), undefined)
  cache.store(fieldKey(scenes[2]), land)
  assert.deepEqual(scenes.map((s) => cache.has(s)), [true, false, true])
})

test('Decorative roots respect the shared altar footing, even on perfectly plantable terrain', () => {
  const area = [[-6,-4],[4,-4],[4,8],[-6,-4],[4,8],[-6,8]]
  const terrain = new Terrain(new Float32Array(area.flatMap(([x,z]) => [x,.34,z,0,1,0,0,1])), 6, 32)
  const open = { ...preset(0), fire: false, altar: false }
  for (const type of ['grass', 'hemp', 'fern', 'palm', 'shrub', 'bamboo', 'fungus']) {
    for (const [x,z] of [[-.52,3.14],[-1.81,2.19],[.77,4.09]]) {
      assert.ok(plantSite(terrain, x, z, type, open), type)
      for (const altarForm of altarForms) {
        const site = { ...open, altar: true, altarForm }
        assert.equal(plantSite(terrain, x, z, type, site), undefined)
        const moved = plantSite(terrain, x, z, type, site, 25)
        if (moved) assert.ok(Math.abs(moved.x + .52) >= 2.19 || Math.abs(moved.z - 3.14) >= 1.66)
      }
    }
  }
})

test('the terrain worker leaves settings, physics and factory macros on the page', async () => {
  const { metafile } = await build({
    entryPoints: ['packages/waterfall-core/src/gpu/prepare-worker.ts'],
    bundle: true,
    write: false,
    metafile: true,
    target: 'es2022',
    loader: { '.bin': 'empty' },
  })
  for (const file of ['packages/waterfall-core/src/sim/settings.ts', 'packages/waterfall-core/src/sim/dynamics.ts', 'packages/waterfall-core/src/sim/macro-recipes.ts'])
    assert.ok(!(file in metafile.inputs), `${file} is back in the terrain worker`)
})

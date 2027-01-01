import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { preset } from './packages/waterfall-core/src/sim/settings'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { bankPlan } from './packages/waterfall-core/src/gpu/bank-plan'
      export { populate, fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { mask, maskTerrain, maskRecipes, maskUniforms } from './packages/waterfall-core/src/sim/mask'
      export { maskBank } from './packages/waterfall-core/src/ui/mask'
      export { assignable, modulate } from './packages/waterfall-core/src/sim/modulation'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { jetSection } from './packages/waterfall-core/src/sim/nappe'
      export { station } from './packages/waterfall-core/src/gpu/station'
      export { gargoyle } from './packages/waterfall-core/src/gpu/mask'
      export { fangUniforms } from './packages/waterfall-core/src/gpu/mask-bones'
      export { identify } from './packages/waterfall-core/src/gpu/probe'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  loader: { '.bin': 'binary' },
  platform: 'node',
  format: 'esm',
})
const {
  CameraRig,
  Terrain,
  preset,
  presetIndex,
  formerScene,
  landscape,
  prepare,
  bankPlan,
  populate,
  station,
  gargoyle,
  fangUniforms,
  identify,
  fieldKey,
  validateSettings,
  mask,
  maskBank,
  maskTerrain,
  maskRecipes,
  maskUniforms,
  macros,
  applyPatch,
  assignable,
  modulate,
  jetSection,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const scene = (name) => regressionScene({ preset, presetIndex, formerScene }, name)

test('Ancient ruins widen by moving whole bays. Fire never shears a capital or a plinth.', () => {
  const model = scene('Temple of Tides')
  for (const preview of [true, false]) {
    for (const fire of [true, false]) {
      for (const opening of [1, 2.85, 4]) {
        const s = { ...model, opening, fire, bankStart: 0.1 }
        const { vertices, solidCount } = landscape(s, preview)
        let walls = 0
        const forecourt = []
        for (let k = 0; k < solidCount * 8; k += 24) {
          if (Math.floor(vertices[k + 6]) !== 6) continue
          const xs = [vertices[k], vertices[k + 8], vertices[k + 16]]
          const y = vertices[k + 1]
          const z = vertices[k + 2]
          if (y > 2.45 && z > 1.8) {
            assert.ok(Math.max(...xs) - Math.min(...xs) < 1.2, 'no stretched capitals above broken columns')
            if (z > 4 && xs[0] < 0 && y < 4.2) forecourt.push(...xs)
          }
          if (y >= 7.79 && y < 8.3 && z > -2 && z < 1.8) {
            walls++
            assert.ok(Math.max(...xs) - Math.min(...xs) < 1.3)
          }
        }
        assert.ok(walls > 100)
        assert.ok(forecourt.length > 300)
        assert.ok(Math.max(...forecourt) - Math.min(...forecourt) < 1.25, 'stacked drums stay concentric')
      }
    }
  }
})

// Read the horizontal contacts under the carved bases independently of
// the bank plan. Take the first triangle of each square exactly once.
function plinths({ vertices, solidCount }) {
  const feet = []
  for (let k = 0; k < 8 * solidCount; k += 24) {
    if (vertices[k + 6] !== 4 || Math.abs(vertices[k + 1] - 0.79) > 1e-5) continue
    if (vertices[k + 8] - vertices[k] < 1.9 || vertices[k + 2] !== vertices[k + 10]) continue
    feet.push([(vertices[k] + vertices[k + 8]) / 2, (vertices[k + 2] + vertices[k + 18]) / 2])
  }
  return feet
}

test('natural banks, scanned rocks and basalt columns leave the ten plinths clear and the sill intact', () => {
  for (const name of ['Temple of Tides', 'Each Skip a Lantern']) for (const preview of [true, false]) {
    const s = scene(name), land = landscape(s, preview)
    const terrain = new Terrain(land.vertices, land.solidCount, s.basin, s.depth)
    const feet = plinths(land)
    assert.equal(feet.length, 10)
    const check = () => {
      for (const [x, z] of feet) for (const dx of [-0.8, 0, 0.8]) for (const dz of [-0.8, 0, 0.8])
        assert.equal(terrain.at(x + dx, z + dz), Math.fround(0.79), `${name} buried plinth at ${x}, ${z}`)
      assert.ok(terrain.at(-0.72, -3.7) > 6, 'retain the rock sill under the falls')
    }
    check()
    populate(s, terrain)
    check()
  }
})

test('the lowest tread at the front of the court carries a level landing towards the pool', () => {
  const s = scene('The Sunken Forum')
  for (const preview of [true, false]) {
    const land = landscape(s, preview)
    const terrain = new Terrain(land.vertices, land.solidCount, s.basin, s.depth)
    const front = plinths(land).filter(([, z]) => z > 2)
    assert.equal(front.length, 4)
    for (const [x, z] of front) {
      // Sample along the last metre of the approach, clear of the riser.
      const tread = distance => terrain.at(x - Math.sign(x) * distance, z - .2)
      const y = tread(1.5)
      assert.ok(y > 0 && y < .2)
      for (const distance of [1.75, 2, 2.25, 2.5]) assert.equal(tread(distance), y, `gap at ${x}, ${z}`)
    }
  }
})

test('plantable ground beside the ruins stays green without roots through the plinths', () => {
  const s = scene('Temple of Tides')
  for (const [preview, compact] of [[true, false], [false, true], [false, false]]) {
    const land = prepare(s, preview, undefined, compact)
    const feet = plinths(land)
    assert.equal(feet.length, 10)
    const spots = land.terrain.plants
    assert.ok(spots.some(p => p.kind === 'grass') && spots.some(p => p.kind === 'shrubs'))
    for (const { x, z } of spots)
      assert.ok(feet.every(([u, w]) => Math.abs(x - u) >= 1.025 || Math.abs(z - w) >= 1.025))
  }
})

test('a built gate and galleries each replace only their own bays, including the contact surfaces', () => {
  const s = scene('High Water on Lamp Street')
  for (const [relicGate, relicBays, count] of [[0, 0, 10], [1, 0, 4], [0, 3, 6], [1, 3, 0]]) {
    const land = landscape({ ...s, relicGate, relicBays }, true)
    assert.equal(plinths(land).length, count)
  }
  // A fitted pool or gallery displaces the old court. A channel removes
  // natural banks altogether. Neither should leave a stale cut behind.
  const pool = bankPlan({ ...s, resortEnabled: true, resortReplace: 0 })
  assert.equal(pool.court, undefined)
  assert.deepEqual(pool.natural, [pool.site])
  const channel = bankPlan({ ...s, citySluice: 1 })
  assert.equal(channel.court, undefined)
  assert.deepEqual(channel.natural, [])
})

test('rocks between adjacent gate and gallery piers stay clear in both regions', () => {
  for (const name of ['The Ibis Gate', 'High Water on Lamp Street']) {
    const s = scene(name)
    for (const preview of [true, false]) {
      const { vertices: v, solidCount, terrain } = prepare(s, preview)
      const blocked = (x, z) => {
        const u = Math.abs(x + 0.72)
        if (Math.abs(u - 4.42) < 1.289 && Math.abs(z + 1.034) < 1.249) return true
        if (Math.abs(u - 5.83) >= 0.719) return false
        for (let i = 0; i <= s.relicBays; i++) if (Math.abs(z - 0.29 - i * 2.24) < 0.669) return true
        return false
      }
      for (let k = 0; k < solidCount * 8; k += 8)
        if (v[k + 6] === 0 && v[k + 1] > 0.15 && blocked(v[k], v[k + 2]))
          assert.fail(`${name} rock at ${v[k]}, ${v[k + 2]}`)
      for (const { x, z } of terrain.plants) assert.ok(!blocked(x, z), name)
      for (const side of [-1, 1]) {
        assert.ok(terrain.at(-0.72 + side * 4.42, -1.034) > 4)
        assert.ok(terrain.at(-0.72 + side * 5.83, 2.53) > 3)
      }
    }
  }
})

test('the ruins are the same sound mesh at every detail level', () => {
  const meshes = [true, false].map((preview) => {
    const { vertices, solidCount } = landscape(scene('Temple of Tides'), preview)
    const stone = []
    for (let k = 0; k < solidCount * 8; k += 24) {
      if (Math.floor(vertices[k + 6]) !== 6) continue
      const [a, b, c] = [0, 8, 16].map((i) => new Vector3().fromArray(vertices, k + i))
      assert.ok(b.sub(a).cross(c.sub(a)).length() > 1e-7, 'no empty triangle')
      for (const i of [3, 11, 19]) assert.ok(Math.abs(new Vector3().fromArray(vertices, k + i).length() - 1) < 1e-3)
      assert.ok(a.y < 10.05, 'the keystone stays under its old height')
      stone.push(...vertices.subarray(k, k + 24))
    }
    return stone
  })
  assert.ok(meshes[0].length > 0)
  assert.deepEqual(meshes[0], meshes[1])
})

test('a scanned rock raster matches its expanded triangles at a nonzero mesh and index offset', () => {
  const positions = [
    [-2, 1, 0],
    [1, 2, 0],
    [1, 3, 2],
    [-2, 1.5, 2],
    [0, 5, -1],
  ]
  const triangles = [0, 1, 2, 2, 3, 0]
  const packed = new Float32Array(triangles.flatMap((i) => [...positions[i], 0, 1, 0, 0, 1]))
  const reference = new Terrain(packed, triangles.length, 31)
  const indexed = new Terrain(new Float32Array(), 0, 31)
  const base = 47
  const indices = new Uint32Array([4, 1, 3, ...triangles, 1, 3, 4].map((i) => i + base))
  indexed.addIndexed(new Float32Array(positions.flat()), indices, base, 3, triangles.length)
  assert.ok(reference.at(0, 1) > 0)
  assert.deepEqual(indexed.heights, reference.heights)
})

test('worn pyramids keep their size, their courses in order and the rocks around them', () => {
  const model = scene('Dune Builder')
  let bank
  for (const tiers of [8, 54, 96]) {
    const s = { ...model, tiers, monumentHeight: 1, monumentSpacing: 1 }
    const { vertices, solidCount } = landscape(s, true)
    const rest = [], caps = [], sunk = new Map()
    let top = 0
    for (let k = 0; k < solidCount * 8; k += 24) {
      if (Math.floor(vertices[k + 6]) !== 6) {
        rest.push(...vertices.subarray(k, k + 24))
        continue
      }
      const [a, b, c] = [0, 8, 16].map((i) => new Vector3().fromArray(vertices, k + i))
      top = Math.max(top, a.y, b.y, c.y)
      assert.ok(b.sub(a).cross(c.sub(a)).length() > 1e-9, 'no empty triangle')
      if (vertices[k + 6] === 6.25 && vertices[k + 1] > 9) caps.push(k, k + 8)
      if (vertices[k + 6] !== 6.4375) continue
      for (const i of [0, 8, 16]) {
        assert.ok(Math.abs(new Vector3().fromArray(vertices, k + i + 3).length() - 1) < 1e-3)
        const loss = (vertices[k + i + 7] - 1) % 2
        assert.ok(loss >= 0 && loss < 1.2 && vertices[k + i + 1] - loss >= -s.depth - 0.21, 'erosion only lowers stone')
        const place = vertices.slice(k + i, k + i + 3).join()
        assert.equal(sunk.get(place) ?? loss, loss, 'faces that meet sink together')
        sunk.set(place, loss)
      }
    }
    assert.ok(Math.abs(top - 19.1) < 1e-4, 'the tallest point is the capstone')
    assert.equal(caps.length, 24)
    for (const k of caps) assert.equal(sunk.get(vertices.slice(k, k + 3).join()), 0, 'the course under a cap stays up')
    bank ??= rest
    assert.deepEqual(rest, bank)
  }
})

test('the ice altar reaches the bed and leaves water on both sides of its exposed rock', () => {
  const s = scene('Altar of Ice')
  const { vertices, solidCount } = landscape(s)
  const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
  populate(s, terrain)
  assert.ok(terrain.at(-0.52, 4.21) > 0, 'exposed rock beyond the front step')
  assert.ok(terrain.at(-2.8, 3.14) < 0, 'left channel')
  assert.ok(terrain.at(1.45, 2.56) < 0, 'right channel')
  let bottom = Infinity
  for (let i = 0; i < solidCount * 8; i += 8) {
    if (vertices[i + 6] === 4 && Math.hypot(vertices[i] + 0.52, vertices[i + 2] - 3.14) < 1.8) {
      bottom = Math.min(bottom, vertices[i + 1])
    }
  }
  assert.ok(bottom <= -s.depth)
})

test('the station sill sits under the falling sheet between two grounded piers', () => {
  const s = scene('Four Stacks')
  const { vertices, solidCount } = landscape(s, true)
  const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
  populate(s, terrain)
  const sill = terrain.at(-0.72, -3.46)
  assert.ok(sill > 6.34 && sill < 6.48)
  for (const x of [-4.81, 3.37]) assert.ok(terrain.at(x, -2.91) > 7, 'pier rises above the sill')
  assert.ok(terrain.at(-0.72, -1) < 0, 'open plunge pool')
})

test('the cap stones support the sheet across the approach and up to the brink', () => {
  for (const name of ['Hidden Sanctuary', 'Amber Thread', 'In the White Room']) {
    const s = scene(name)
    assert.equal(s.riverEnabled, false)
    for (const preview of [true, false]) {
      const { vertices, solidCount } = landscape(s, preview)
      const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
      for (const z of [-5.55, -4.6, -3.55, -3.26]) {
        for (let j = -10; j <= 10; j++) {
          const x = -0.72 + (1.95 * s.lip * j) / 10
          assert.ok(terrain.at(x, z) > 6.34, `${name} at (${x}, ${z}), preview=${preview}`)
          if (z === -5.55) assert.ok(terrain.at(x, z) > 6.46, 'conceal the start of the feed')
        }
        if (z >= -3.55) assert.ok(terrain.at(-0.72, z) < 6.48, 'leave the center of the spillway submerged')
      }
    }
  }
})

test('the mask bank restores each sculpture, with live material routes and static geometry', () => {
  const fields = [...maskBank.fields, ...maskBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(mask.defaults).sort())
  const s = scene('Water for Bones')
  for (const key of fields) {
    const [, min, max] = mask.controls[key]
    const low = { ...s, [key]: min },
      high = { ...s, [key]: max }
    assert.equal(fieldKey(low) !== fieldKey(high), maskTerrain.includes(key), key)
    assert.equal(assignable(key), !maskTerrain.includes(key), key)
    if (assignable(key)) assert.notDeepEqual(maskUniforms(low), maskUniforms(high), key)
  }
  for (const [name, recipe] of [
    ['The Big Drip', 'Big drip'],
    ['Water for Bones', 'Old bone'],
  ]) {
    const base = scene(name)
    const patch = { ...maskBank.base, ...maskBank.recipes[recipe] }
    assert.deepEqual(patch, Object.fromEntries(fields.map((key) => [key, base[key]])))
    assert.equal(macros(base)[4].label, 'Heavy drops')
    const dry = applyPatch(base, { macro5: 0 })
    const heavy = applyPatch(base, { macro5: 100 })
    assert.equal(dry.maskDrips, 0)
    assert.ok(heavy.maskDrips > base.maskDrips && heavy.stretch > base.stretch)
    assert.equal(fieldKey(dry), fieldKey(heavy))
    assert.deepEqual(maskUniforms(applyPatch(heavy, { macro5: 50 })), maskUniforms(base))
    const bright = applyPatch(base, { macro1: 100 })
    assert.equal(fieldKey(bright), fieldKey(base))
    assert.notDeepEqual(maskUniforms(bright), maskUniforms(base))
    assert.deepEqual(maskUniforms(applyPatch(bright, { macro1: base.macro1 })), maskUniforms(base))
  }
  assert.equal(macros(s)[0].label, 'Mineral light')
  assert.match(identify(94, s).detail, /12 teeth · 6 ribs/)
  assert.match(identify(94, { ...s, maskJaw: 1.16, maskTusks: 0.66 }).detail, /18 teeth · 6 ribs/)
  const old = { ...s }
  const keys = ['maskDrips', 'maskTusks', 'maskRibs', 'maskRibSpan', 'maskPhosphor', 'maskSutures']
  for (const key of keys) delete old[key]
  const loaded = validateSettings(old)
  for (const key of keys) assert.equal(loaded[key], mask.defaults[key])
  assert.throws(() => validateSettings({ ...s, routes: { maskRibs: 1 } }), /Invalid LFO route/)
  const mapped = validateSettings({
    ...s,
    routes: { maskSutures: 1, maskPhosphor: 16, maskDrips: 16 },
    shapeA: 'Sine',
    rateA: 1,
    phaseA: 0,
    syncA: false,
    depthA: 20,
    chainDepth: 40,
  })
  const live = modulate(mapped, 0.25, 0.28)
  assert.equal(fieldKey(live), fieldKey(mapped))
  assert.ok(
    live.maskSutures > s.maskSutures && live.maskPhosphor > s.maskPhosphor && live.maskDrips > s.maskDrips,
  )
})

test('each spillway carving has closed surfaces, recessed sockets and rooted teeth', () => {
  gargoyle(scene('Hidden Sanctuary'), () => assert.fail('mask is off'))
  // No built-in skull has a lower jaw. The settings for one still work.
  const jaws = { ...maskRecipes['Old bone'], maskJaw: 1.16, maskTusks: 0.66 }
  for (const [name, recipe] of [...Object.entries(maskRecipes), ['Old bone with a jaw', jaws]]) {
    if (!recipe.maskScale) continue
    const s = { ...scene('Hidden Sanctuary'), ...mask.defaults, ...recipe }
    for (const preview of [true, false]) {
      const points = new Map()
      const open = new Set()
      const apertures = new Set()
      const faces = []
      const roots = new Set()
      const tips = new Set()
      const lower = new Set()
      const crowns = new Set()
      const ribs = new Set()
      let ribPoints = 0,
        ribTriangles = 0
      let eyes = false
      function vertex(p, n, finish) {
        if (points.has(p)) return points.get(p)
        const id = points.size
        points.set(p, id)
        assert.ok(p.every(Number.isFinite) && Math.abs(Math.hypot(...n) - 1) < 1e-6, name)
        const x = (p[0] - s.maskX) / (s.maskScale * s.maskWidth)
        if (Math.abs(x) < 0.7 && Math.abs(p[2] + 3.26) < 0.08) assert.ok(p[1] > 6.5, 'open throat')
        if (finish > 220.94 && finish <= 221) {
          assert.ok(p[2] < s.maskZ + 0.78 * s.maskScale, 'cut into the front of the face')
          apertures.add(Math.abs(x) < 0.45 ? 0 : Math.sign(x))
        }
        if (finish >= 222 && finish <= 224) eyes = true
        if (finish >= 225 && finish < 225.5 && n[1] === 1) roots.add(p)
        if (finish >= 225 && finish < 225.5 && n[1] === -1) tips.add(p)
        if (finish >= 233 && finish < 233.5 && n[1] === -1) lower.add(p)
        if (finish >= 233 && finish < 233.5 && n[1] === 1) crowns.add(p)
        if (finish >= 232 && finish < 232.5) {
          ribPoints++
          assert.ok(Math.abs(x) > 0.84, 'rib clear of the falling sheet')
          ribs.add(Math.sign(x))
        }
        return id
      }
      // Opposite orientations of a shared edge cancel, including the
      // pole of each tooth and the seam at the back of the cranium.
      function edge(a, b) {
        if (!open.delete(b * 65536 + a)) open.add(a * 65536 + b)
      }
      gargoyle(
        s,
        (a, b, c, material, shade, na, nb, nc) => {
          assert.equal(material, 5.125)
          const [u, v, w] = Array.isArray(shade) ? shade : [shade, shade, shade]
          const i = vertex(a, na, u),
            j = vertex(b, nb, v),
            k = vertex(c, nc, w)
          edge(i, j)
          edge(j, k)
          edge(k, i)
          if (u >= 232 && u < 232.5) ribTriangles++
          if (u <= 221 && Math.min(a[1], b[1], c[1]) < s.maskY + s.maskScale) {
            faces.push([new Vector3(...a), new Vector3(...b), new Vector3(...c)])
          }
        },
        preview,
      )
      assert.ok(points.size < 65536)
      assert.equal(open.size, 0, name)
      assert.deepEqual(apertures, new Set([-1, 0, 1]), name)
      assert.equal(eyes, s.maskPop > 0, name)
      assert.equal(roots.size, s.maskFangs, name)
      assert.equal(tips.size, s.maskFangs, name)
      // Sample a raised ledge on one bank, open water on the other.
      const outlets = fangUniforms(s, { at: (x) => (x > 0 ? 0.42 : -2) })
      assert.equal(outlets.length, 16)
      for (let i = 0; i < 16; i += 4) {
        const [x, y, z, floor] = outlets.slice(i, i + 4)
        if (!s.maskDrips) {
          assert.deepEqual([x, y, z, floor], [0, 0, 0, 0])
          continue
        }
        const tip = Array.from(tips).find((p) => p[0] === x && p[1] === y && p[2] === z)
        assert.ok(tips.delete(tip), 'each outlet has a distinct upper tooth')
        assert.equal(floor, x > 0 ? 0.42 : 0)
      }
      assert.equal(lower.size, s.maskJaw && s.maskTusks ? 6 : 0, name)
      assert.equal(crowns.size, lower.size, name)
      assert.deepEqual(ribs, new Set(s.maskRibs ? [-1, 1] : []), name)
      // Each closed rib has sphere topology, so V - F/2 is two per rib.
      assert.equal(ribPoints - ribTriangles / 2, 4 * s.maskRibs, name)
      // Tilt the rays off the midline to avoid counting a shared edge
      // twice when an odd number of teeth puts an incisor in the centre.
      const hit = new Vector3()
      for (const p of [...lower, ...roots, ...crowns]) {
        const direction = roots.has(p) ? new Vector3(0.002, 0.001, 1) : new Vector3(1, 0.001, 0.002)
        const ray = new Ray(new Vector3(...p), direction.normalize())
        for (let side = 0; side < 2; side++) {
          const cuts = faces.filter(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit))
          if (crowns.has(p)) assert.equal(cuts.length % 2, 0, `${name} lower crown clears jaw`)
          else assert.equal(cuts.length % 2, 1, `${name} tooth root inside bone`)
          ray.direction.negate()
        }
      }
    }
  }
})

test('up to four distinct upper teeth feed the drops even on a sparse jaw', () => {
  const s = scene('The Big Drip')
  for (let maskFangs = 0; maskFangs <= mask.controls.maskFangs[2]; maskFangs++) {
    const outlets = fangUniforms({ ...s, maskFangs }, { at: () => 0 })
    const active = outlets.filter((v, i) => i % 4 === 1 && v > 0)
    assert.equal(active.length, Math.min(4, maskFangs))
    const positions = outlets.filter((_, i) => i % 4 === 0 && outlets[i + 1] > 0)
    assert.equal(new Set(positions).size, active.length)
  }
})

test('the skull and its falling stream fit portrait and landscape throughout the camera drift', () => {
  for (const name of ['The Big Drip', 'Water for Bones']) {
    const s = scene(name)
    const subject = new Set()
    const faces = []
    const incisors = new Set()
    function collect(p, n, shade) {
      if (shade < 231.5 || shade > 232.5) subject.add(p)
      const x = (p[0] - s.maskX) / (s.maskScale * s.maskWidth)
      if (shade >= 225 && shade < 225.5 && n[1] === -1 && Math.abs(x) < 0.37) incisors.add(p)
    }
    gargoyle(
      s,
      (a, b, c, _material, shade, na, nb, nc) => {
        const [u, v, w] = Array.isArray(shade) ? shade : [shade, shade, shade]
        if (Math.min(a[1], b[1], c[1]) < 6.48)
          faces.push([new Vector3(...a), new Vector3(...b), new Vector3(...c)])
        collect(a, na, u)
        collect(b, nb, v)
        collect(c, nc, w)
      },
      true,
    )
    // The central teeth hang forward of the jet. The jet appears
    // from behind those teeth when the shot swings to the side.
    const z = (u) => -3.26 + jetSection(s, u).distance * u
    assert.ok(incisors.size > 0)
    for (const p of incisors) {
      assert.ok(p[1] < 6.48 && p[2] > z(Math.sqrt(1 - p[1] / 6.48)) + 0.25, name)
    }
    const rig = new CameraRig()
    rig.frame(s)
    const stream = []
    for (let i = 0; i <= 8; i++) {
      const u = i / 8
      const p = [-0.72, 6.48 * (1 - u * u), z(u)]
      subject.add(p)
      if (i >= 5) stream.push(new Vector3(...p))
    }
    const point = new Vector3()
    for (const ratio of [9 / 16, 4 / 3, 16 / 9]) {
      for (const t of [0, 7.25, 15, 23, 31, 43]) {
        rig.clock = t * s.drift
        rig.arrival = s.settle + t
        rig.update(ratio, s.fov, 0, s)
        const eye = rig.camera.position
        for (const p of stream) {
          const ray = new Ray(eye, p.clone().sub(eye).normalize())
          const distance = eye.distanceToSquared(p)
          const hidden = faces.some(
            ([a, b, c]) =>
              ray.intersectTriangle(a, b, c, false, point) && point.distanceToSquared(eye) < distance,
          )
          assert.equal(hidden, false, `${name} jaw or rib blocks the stream at ${ratio} after ${t}s`)
        }
        for (const p of subject) {
          point.fromArray(p).applyMatrix4(rig.vp)
          assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && point.z > 0 && point.z < 1, name)
        }
      }
    }
  }
})

test('the bronze crown rises independently of the gate, with a clear span for the moving sheet', () => {
  const s = scene('The Bronze Giant')
  const legacy = { ...s }
  delete legacy.maskRegalia
  const bare = validateSettings(legacy)
  assert.equal(bare.maskRegalia, 0)
  assert.notEqual(fieldKey(s), fieldKey(bare))
  assert.equal(maskUniforms(s).at(-1), s.maskRegalia)
  const halfWidth = jetSection(s, 0).width / 2
  function cast(maskRegalia, preview) {
    let top = -Infinity
    const bases = new Set()
    const inlays = new Set()
    gargoyle(
      { ...s, maskRegalia },
      (a, b, c, _material, shade) => {
        if (typeof shade !== 'number' || shade < 227) return
        for (const [x, y, z] of [a, b, c]) {
          top = Math.max(top, y)
          if (y <= 6.48) assert.ok(Math.abs(x - s.maskX) > halfWidth, 'clear water below the lintel')
          if (y < 3 && z < -4) bases.add(Math.sign(x - s.maskX))
          if (shade === 230) inlays.add(`${x},${y},${z}`)
        }
      },
      preview,
    )
    return { top, bases, inlays }
  }
  for (const preview of [true, false]) {
    assert.equal(cast(0, preview).top, -Infinity)
    const low = cast(0.01, preview)
    const high = cast(1, preview)
    assert.ok(high.top > low.top + 0.5)
    assert.deepEqual(high.bases, new Set([-1, 1]))
    assert.ok(high.inlays.size > 0)
    assert.deepEqual(high.inlays, low.inlays)
  }
})

test('all four chimney rims are distinct and in frame throughout the station openings', () => {
  for (const name of ['Four Stacks', 'Shift Change', 'After Midnight']) {
    const s = scene(name)
    const rig = new CameraRig()
    rig.frame(s)
    const vertices = []
    station(s, (a, b, c) => vertices.push(a, b, c))
    const top = vertices.reduce((max, p) => Math.max(max, p[1]), 0)
    const rims = vertices.filter((p) => p[1] === top)
    for (const time of [0, s.settle / 2, s.settle]) {
      rig.arrival = time
      rig.update(16 / 9, s.fov, 0.12, s)
      const projected = rims.map((p) => new Vector3(...p).applyMatrix4(rig.vp))
      assert.ok(
        projected.every((p) => Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > 0 && p.z < 1),
        name,
      )
      const xs = projected.map((p) => p.x).sort((a, b) => a - b)
      // At the default framing, 0.02 NDC is one percent of the viewport.
      const gaps = xs.filter((x, i) => i && x - xs[i - 1] > 0.02)
      assert.equal(gaps.length, 3, name)
    }
  }
})

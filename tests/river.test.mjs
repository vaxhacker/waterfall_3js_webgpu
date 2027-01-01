import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { preset, presets, withLiquid } from './packages/waterfall-core/src/sim/settings'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { pickRiver, riverAt, riverPoint, riverCeiling, lipDraft, lipRun, stationVelocity } from './packages/waterfall-core/src/sim/channel'
      export { acrossAt, riverSection, shaped } from './packages/waterfall-core/src/sim/river-line'
      export { jetSection } from './packages/waterfall-core/src/sim/nappe'
      export { riverFlow } from './packages/waterfall-core/src/sim/discharge'
      export { whirlField, whirlAt } from './packages/waterfall-core/src/sim/whirlpool'
      export { grainRestitution } from './packages/waterfall-core/src/sim/sand'
      export { fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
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
  acrossAt,
  riverSection,
  shaped,
  preset,
  presets,
  fieldKey,
  landscape,
  Simulation,
  pickRiver,
  riverAt,
  riverPoint,
  riverCeiling,
  lipDraft,
  lipRun,
  stationVelocity,
  jetSection,
  riverFlow,
  whirlAt,
  whirlField,
  grainRestitution,
  withLiquid,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = preset(presets.findIndex((p) => p.name === 'Before the Plunge'))

test('the upstream camera frames the bend, crest and landing together, from downstream', () => {
  assert.equal(scene.path, 'Upstream')
  assert.equal(scene.riverEnabled, true)
  for (const aspect of [16 / 9, 1, 9 / 16]) {
    const rig = new CameraRig()
    rig.frame(scene)
    for (const time of [0, 5, 15, 40]) {
      rig.advance(time - rig.arrival, scene, new Set())
      rig.update(aspect, scene.fov, aspect > 1 ? 0.16 : 0, scene)
      assert.ok(rig.camera.position.z > 0)
      assert.ok(rig.camera.position.y > 6.48)
      for (const point of [
        [-0.72, 0, -0.65],
        [-0.72, 6.48, -3.26],
        [1.62, 6.8, -9.4],
      ]) {
        const p = new Vector3(...point).applyMatrix4(rig.vp)
        assert.ok(
          Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z > 0 && p.z < 1,
          `aspect ${aspect}, t=${time}, ${point} projects to ${p.toArray()}`,
        )
      }
    }
  }
})

test('the river adds terrain once and reshapes it without rebuilding the pool on every frame', () => {
  const base = fieldKey(scene)
  assert.notEqual(base, fieldKey({ ...scene, riverEnabled: false }))
  assert.equal(
    base,
    fieldKey({
      ...scene,
      meander: -3,
      riverWidth: 8,
      riverDepth: 2,
      riverLength: 4,
      riverSpeed: 0,
      lip: 0.2,
    }),
  )
})

test('an independent river keeps its legacy ten centimetres of draft at the waterfall lip', () => {
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria']) {
    const s = { ...scene, riverLinked: false, waterfallShape, fallStrength: 100 }
    for (const u of [-0.31, 0, 0.31]) {
      const { x, y, z } = riverPoint(s, 0, u)
      const hit = riverAt(s, x, z)
      assert.ok(hit)
      assert.ok(Math.abs(y - hit.bed - 0.1) < 1e-6)
    }
  }
})

test('falls without a river have a run in front of the lip, unless something else makes the edge', () => {
  const named = (name) => preset(presets.findIndex((p) => p.name === name))
  for (const name of ['Off Air at Dawn', 'Emerald Falls', 'Angel Falls', 'Caldera']) assert.ok(lipRun(named(name)) > 3, name)
  const pool = { ...named('Emerald Falls'), resortEnabled: true }
  assert.equal(lipRun(pool), 0)
  assert.ok(lipRun({ ...pool, resortReplace: 0 }) > 3)
  // A river, a rock slide, a room, a weir in a city, a dam and a cliff in a lake.
  for (const name of ['Before the Plunge', 'Mosquito Falls', 'A Room for Noon', 'Blackwater Exchange', 'Four Stacks', 'Make a Wish'])
    assert.equal(lipRun(named(name)), 0, name)
  assert.equal(presets.filter((_, i) => preset(i).riverEnabled && lipRun(preset(i))).length, 0)
})

test('upstream tracking respects reduced motion', () => {
  const rig = new CameraRig()
  rig.reducedMotion = true
  rig.frame(scene)
  rig.update(16 / 9, scene.fov, 0, scene)
  const initial = rig.camera.position.clone()
  rig.advance(12, scene, new Set())
  rig.update(16 / 9, scene.fov, 0, scene)
  assert.ok(initial.distanceTo(rig.camera.position) < 1e-8)
})

test('excavating the banks keeps the upstream rock positions, face normals and shading', () => {
  const river = (s) => {
    const { vertices, architecture } = landscape(s, true)
    // Negative shades mark the strip and rocks deformed by riverBank().
    const end = architecture.start * 8
    let start = end
    while (start && vertices[start - 1] < 0) start -= 8
    assert.ok(end > start)
    return { start, data: vertices.subarray(start, end) }
  }
  const original = river(scene)
  const hall = river({ ...scene, hallBays: 3, hallCut: 1, waterwaySource: 'Forest river' })
  assert.ok(hall.start < original.start)
  assert.deepEqual(hall.data, original.data)
})

const run = (sim, settings, ticks) => {
  for (let i = 0; i < ticks; i++) sim.tick(settings)
}
const openRiver = {
  ...scene,
  riverEnabled: true,
  riverLength: 20,
  riverWidth: 6,
  riverLinked: false,
  riverVelocity: 2.8,
  meander: 0,
  riverGrade: 0.04,
  wind: 0,
  riverRiffles: 0.2,
  dropHeight: 0.4,
  sky: 'Sunlight',
  path: 'Manual',
  ball: 'Cork',
  spray: 0,
}

test('the mean upstream surface inverts bends, shoals and shaped crests', () => {
  for (const waterfallShape of ['Natural', 'Victoria', 'Horseshoe']) {
    const s = { ...openRiver, meander: 1.85, waterfallShape }
    for (const d of [0.03, 0.4, 1.5, 3.5, 8, 12.6, 15])
      for (const u of [-0.37, 0, 0.31]) {
        const p = riverPoint(s, d, u)
        const hit = riverAt(s, p.x, p.z)
        assert.ok(
          hit &&
            Math.abs(hit.d - d) < 0.008 &&
            Math.abs(hit.u - u) < 0.004 &&
            Math.abs(hit.height - p.y) < 0.004,
          JSON.stringify({ waterfallShape, d, u, hit }),
        )
        assert.ok(hit.bed < hit.height)
      }
  }
  assert.equal(riverAt({ ...scene, riverEnabled: false }, 0, -5), undefined)
  assert.equal(riverAt(openRiver, 9, -6), undefined)
})

test('airborne drops clear the crest, stay over the upper river and still hit exposed ledges', () => {
  for (const waterfallShape of ['Natural', 'Victoria', 'Horseshoe']) {
    const s = {
      ...openRiver,
      waterfallShape,
      riverGrade: 0.14,
      riverRiffles: 1,
      rapids: 1,
      basin: 24,
    }
    const sim = new Simulation()
    const crest = riverPoint(s, 0.9)
    const upstream = riverPoint(s, 15)
    const ledge = new Vector3(9, crest.y, crest.z)
    for (const p of [crest, upstream, ledge]) {
      assert.ok(p.y <= riverCeiling(s, p.z))
      p.y += 2
      sim.bodies.push({
        p,
        v: new Vector3(),
        kind: 'drop',
        age: 0,
        radius: 0.01,
        skips: 0,
        angle: 0,
      })
    }
    sim.tick(s)
    assert.equal(sim.bodies.length, 3)
    // An undeformed ledge under the live channel cannot catch its spray.
    sim.terrain = { at: () => 12, normal: () => new Vector3(0, 1, 0) }
    sim.tick(s)
    assert.equal(sim.bodies.length, 2)
    assert.equal(sim.impacts[0].x, ledge.x)
    run(sim, s, 100)
    assert.equal(sim.bodies.length, 0)
    assert.equal(sim.impacts.length, 1)
    assert.ok(sim.riverWakes.data.some((value, i) => i % 4 === 3 && value > 0))
  }
})

test('the upstream camera picks the projected channel and leaves the pool reachable', () => {
  const rig = new CameraRig()
  rig.frame(scene)
  rig.update(16 / 9, scene.fov, 0.16, scene)
  for (const p of [riverPoint(scene, 4, 0.04), riverPoint(scene, 1, -0.11), new Vector3(-0.72, 0, 1.2)]) {
    const q = p.clone().applyMatrix4(rig.vp)
    const target = rig.pick((q.x + 1) / 2, (1 - q.y) / 2, (ray) => pickRiver(ray, scene))
    assert.ok(target.distanceTo(p) < 0.025, JSON.stringify({ p, q, target }))
  }
})

test('tool rays pick the first water above the pool and follow moving swells and the whirlpool floor', () => {
  const sim = new Simulation()
  const s = {
    ...openRiver,
    whirlX: 1,
    whirlZ: 4,
    whirlRadius: 1.7,
    whirlSpeed: 4,
    ripple: 155,
    swell: 1.3,
  }
  const down = new Vector3(0, -1, 0)
  const funnel = new Ray(new Vector3(1, 3, 4), down)
  const first = sim.pickWater(funnel, s)
  assert.ok(first.y < -0.5)
  assert.ok(Math.abs(first.y - sim.poolLevel(s, 1, 4)) < 0.0001)
  sim.splash(new Vector3(1, first.y, 4.5), s)
  run(sim, s, 19)
  const next = sim.pickWater(funnel, s)
  assert.ok(Math.abs(next.y - first.y) > 0.001)
  assert.ok(Math.abs(next.y - sim.poolLevel(s, 1, 4)) < 0.0001)
  const p = riverPoint(s, 1.2)
  const above = new Ray(new Vector3(p.x, 12, p.z), down)
  assert.ok(sim.pickWater(above, s).distanceTo(p) < 0.001)
  const below = new Ray(new Vector3(p.x, 2, p.z), down)
  assert.ok(Math.abs(sim.pickWater(below, s).y - sim.poolLevel(s, p.x, p.z)) < 0.0001)
  assert.equal(sim.pickWater(new Ray(new Vector3(0, 2, 1), new Vector3(0, 1, 0)), s), null)
  assert.equal(sim.pickWater(new Ray(new Vector3(100, 2, 1), down), s), null)
})

test('cork travels over the brink, clears the dry cliff and lands in the lower pool', () => {
  const sim = new Simulation(),
    s = { ...openRiver, riverGrade: 0.023 }
  sim.terrain = {
    at: (_, z) => (z < -2.61 ? 6.33 : -2),
    normal: () => new Vector3(0, 1, 0),
  }
  const origin = riverPoint(s, 3)
  sim.float(origin, s)
  const b = sim.bodies[0]
  assert.equal(b.p.y, origin.y + s.dropHeight)
  run(sim, s, 90)
  assert.ok(b.p.y > 6 && b.p.z > origin.z)
  assert.ok(sim.riverWakes.data.some((v) => v > 0))
  assert.equal(sim.impacts.length, 0)
  assert.ok(sim.rings.every((v) => v === 0))
  run(sim, s, 410)
  assert.ok(b.p.z > -3.2 && b.p.y < 1, JSON.stringify(b.p))
  assert.ok(sim.impacts.length > 0)
  assert.equal(sim.bodies.length, 1)
  sim.clear()
  assert.ok(sim.riverWakes.data.every((v) => v === 0))
})

test('a solid ignores the undeformed cliff on the exact tick it leaves the brink', () => {
  const sim = new Simulation()
  const s = { ...openRiver, waterfallShape: 'Natural', dropHeight: 0.01 }
  const p = riverPoint(s, 0.01)
  sim.terrain = { at: () => 12, normal: () => new Vector3(0, 1, 0) }
  sim.float(p, s)
  const cork = sim.bodies[0]
  cork.v.set(0, -1, 6)
  sim.tick(s)
  assert.ok(cork.overBrink)
  assert.ok(cork.v.y < 0)
  assert.ok(cork.p.y < p.y + s.dropHeight)
})

test('the stick lands upstream and makes a second real contact after falling from the brink', () => {
  const sim = new Simulation()
  const s = { ...openRiver, riverRiffles: 0, waterfallShape: 'Natural' }
  const point = riverPoint(s, 3)
  sim.hearth.release(s, point)
  for (let i = 0; i < 260 && sim.hearth.state === 'Airborne'; i++) sim.tick(s)
  assert.equal(sim.hearth.state, 'Floating')
  assert.ok(sim.hearth.tip.y > 6)
  assert.ok(sim.riverWakes.data[3] > 0)
  assert.equal(sim.impacts.length, 0)
  for (let i = 0; i < 650 && !sim.impacts.length; i++) sim.tick(s)
  assert.equal(sim.hearth.state, 'Floating')
  assert.ok(sim.hearth.tip.y < 1)
  assert.equal(sim.impacts.length, 1)
})

test('tossed objects, rock skips, splashes and a pinned pour work beyond the lower grid', () => {
  const sim = new Simulation()
  const p = riverPoint(openRiver, 14)
  const s = {
    ...openRiver,
    riverGrade: 0.01,
    pourX: p.x,
    pourZ: p.z,
    pourLocked: true,
    pourHeight: 0.51,
    pourTilt: 0,
    pourSpread: 0.02,
  }
  sim.float(p, s)
  sim.skip(p, new Vector3(0, 0, 1), s, 12)
  sim.splash(p, s)
  assert.ok(sim.bodies.every((b) => b.p.y > 6))
  assert.equal(sim.impacts.length, 0)
  assert.ok(sim.riverWakes.data[3] > 0)
  run(sim, s, 1)
  assert.ok(sim.bodies.some((b) => b.kind === 'drop' && b.p.y > 6))
  assert.ok(sim.bodies.some((b) => b.kind === 'stone'))
  sim.clear()
  run(sim, s, 141)
  assert.ok(sim.bodies.length && sim.bodies.length < 4096)
  assert.ok(sim.riverWakes.data.some((v, i) => i % 4 === 3 && v > 0))
  assert.equal(sim.impacts.length, 0)
})

test('whirlpool speed, free-surface depression and body motion share the same signed field', () => {
  const s = {
    ...openRiver,
    whirlX: 0,
    whirlZ: 3,
    whirlRadius: 1.5,
    whirlSpeed: 2,
    whirlDraw: 0.57,
    current: 0,
    riverEnabled: false,
  }
  const field = whirlField(s)
  const q = whirlAt(s, field, 1.5, 3)
  assert.equal(q.vz, field.speed)
  assert.equal(q.vx, -field.draw)
  assert.ok(Math.abs(q.height + field.depth / Math.E) < 1e-6)
  assert.equal(whirlField({ ...s, gravity: s.gravity * 2 }).depth, field.depth / 2)
  assert.equal(whirlField({ ...s, freeze: 100 }).speed, 0)
  assert.equal(whirlField({ ...s, whirlSpeed: 0 }).depth, 0)
  assert.ok(whirlField({ ...s, whirlSpeed: 10, gravity: 0.5 }).depth < s.depth)
  for (const dir of [-1, 1]) {
    const sim = new Simulation()
    sim.float(new Vector3(1.5, 0, 3), { ...s, dropHeight: 0.12 })
    run(sim, { ...s, whirlSpeed: dir * s.whirlSpeed }, 80)
    const b = sim.bodies[0]
    assert.ok(dir * (b.p.z - 3) > 0.1 && b.p.x < 1.5)
  }
})

test('sand grains lose rebound with moisture and come to rest after a few impacts', () => {
  const dry = {
    ...openRiver,
    ...withLiquid('Sand'),
    sandWet: 0,
    sandRelease: 1,
  }
  const damp = { ...dry, sandWet: 1 }
  assert.ok(grainRestitution(dry) > grainRestitution(damp))
  const sim = new Simulation()
  const sample = (s) => {
    sim.clear()
    sim.bodies.push({
      p: new Vector3(1, 0.01, 2),
      v: new Vector3(0, -3, 0),
      kind: 'drop',
      age: 0,
      radius: 0.03,
      skips: 0,
      angle: 0,
    })
    sim.tick(s)
  }
  sample(dry)
  assert.ok(sim.bodies[0].v.y > 0)
  run(sim, dry, 200)
  assert.equal(sim.bodies.length, 0)
  sample(damp)
  assert.equal(sim.bodies.length, 0)
  sample(openRiver)
  assert.equal(sim.bodies.length, 0)
})

test('large objects cannot touch a phantom extension of a Horseshoe bank', () => {
  const s = {
    ...scene, waterfallShape: 'Horseshoe', fallStrength: 96, lip: 1.08, flow: 16.2, opening: 2.38,
    riverWidth: 5.8, riverLength: 18, riverDepth: 0.72, riverRiffles: 0.39, riverGrade: 0.042, meander: 1.7,
  }
  assert.ok(riverAt(s, -0.72, -6))
  for (const x of [-10, 10])
    for (const z of [-0.5, -2, -4, -6]) {
      assert.equal(riverAt(s, x, z), undefined)
      assert.equal(riverAt(s, x, z, 0.58), undefined)
    }
})

test('bank, lip and head stay invertible at extreme widths, lengths and deflections', () => {
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria'])
    for (const riverLength of [4, 20])
      for (const riverWidth of [1, 8])
        for (const meander of [-3, 3])
          for (const lip of [0.2, 1, 1.7]) {
            const s = {
              ...openRiver,
              waterfallShape,
              riverWidth,
              riverLength,
              lip,
              meander,
              fallStrength: 100,
            }
            for (const d of [
              0,
              0.02,
              0.5,
              1.02,
              1.37,
              1.9,
              2.6,
              3.77,
              3.99,
              riverLength * 0.91,
              riverLength,
            ]) {
              let prev = -Infinity
              for (let j = -10; j <= 10; j++) {
                const u = j / 20
                const p = riverPoint(s, d, u)
                assert.ok(p.x > prev)
                prev = p.x
                const hit = riverAt(s, p.x, p.z)
                if (
                  !hit ||
                  Math.max(Math.abs(hit.d - d), Math.abs(hit.u - u), Math.abs(hit.height - p.y)) > 1e-6
                )
                  assert.fail(
                    JSON.stringify({
                      waterfallShape,
                      riverWidth,
                      riverLength,
                      lip,
                      meander,
                      d,
                      u,
                      p,
                      hit,
                    }),
                  )
              }
            }
          }
})

test('a wake remembers the distance already travelled through speed changes, stops and reversals', () => {
  const s = { ...openRiver, riverShear: 0, meander: 0, riverVelocity: 3, riverLength: 18 }
  const sim = new Simulation()
  const w = sim.riverWakes
  const step = (n, current) => {
    for (let i = 0; i < n; i++) sim.tick({ ...s, riverVelocity: current })
  }
  const expected = (d) => {
    const p = riverPoint(s, d, 0.22)
    assert.ok(Math.hypot(w.data[0] - p.x, w.data[1] - p.z) < 2e-6, JSON.stringify([d, p, ...w.data.slice(0, 2)]))
  }
  w.hit(riverPoint(s, 6, 0.22), 0, 0.6)
  step(60, 3)
  expected(4.5)
  step(60, 0)
  expected(4.5)
  step(30, -2)
  expected(5)
  assert.equal(w.data[2], 0)
  assert.equal(w.data[3], Math.fround(.6))
})

test('curved river wakes follow the bank lane and keep independent state after a copy or ring wrap', () => {
  const s = { ...openRiver, waterfallShape: 'Horseshoe', fallStrength: 100, meander: -1.4, riverVelocity: 1.5 }
  const w = new Simulation().riverWakes
  const c = new Simulation().riverWakes
  const hit = (d, u) => w.hit(riverPoint(s, d, u), 0, .3)
  hit(3.91, .34)
  for (let i = 0; i < 65; i++) w.advance(s, i / 120, 1 / 120)
  const a = riverAt(s, w.data[0], w.data[1])
  assert.ok(a && a.d < 3.91 && Math.abs(a.u - .34) < 1e-6)
  c.copy(w)
  c.advance(s, .55, 1 / 120)
  assert.notDeepEqual(c.data, w.data)
  w.advance(s, .55, 1 / 120)
  assert.deepEqual(c.data, w.data)
  for (let i = 0; i < 8; i++) hit(4.8 + i, -.24)
  w.advance(s, .56, 1 / 120)
  const b = riverAt(s, w.data[0], w.data[1])
  assert.ok(b && b.d > 11.76 && Math.abs(b.u + .24) < 1e-6)
  w.clear()
  assert.ok(w.data.every(x => !x))
})

test('linked flow accounts for bank drag, shoals and narrowing from the river to the lip', () => {
  const lanes = 1024
  let count = 0
  for (const [index, { name }] of presets.entries()) {
    const s = preset(index)
    if (!s.riverEnabled || !s.riverLinked) continue
    const q = riverFlow(s) * (1 - s.freeze / 100) * s.fallDirection
    if (q === 0) continue
    for (const d of [.73 * s.riverLength, Math.min(6, .5 * s.riverLength), 2, 1, 0]) {
      // The curved lip stops at each end of the crest. The slope there jumps.
      // A midpoint on one side cannot represent both sides of that corner.
      // Keep all 1,024 lanes and split only those crossing a crest end.
      const edges = Array.from({ length: lanes + 1 }, (_, i) => i / lanes - .5)
      if (shaped(s) && d > 0 && d < Math.min(5, s.riverLength)) {
        const { x, half } = riverSection(s, d)
        for (const side of [-.5, .5]) {
          const u = acrossAt(s, d, riverPoint(s, 0, side).x - x, 2 * half)
          if (u > -.5 && u < .5 && !edges.includes(u)) edges.push(u)
        }
        edges.sort((a, b) => a - b)
      }
      let prev = riverPoint(s, d, -.5)
      let flux = 0
      for (let i = 1; i < edges.length; i++) {
        const u = (edges[i - 1] + edges[i]) / 2
        const p = riverPoint(s, d, u)
        const right = riverPoint(s, d, edges[i])
        const sample = riverAt(s, p.x, p.z)
        assert.ok(sample && sample.height > sample.bed, name)
        assert.ok(Math.abs(sample.vz - stationVelocity(s, d, u).vz) < 1e-5, name)
        flux += (sample.height - sample.bed) * (sample.vz * (right.x - prev.x) - sample.vx * (right.z - prev.z))
        prev = right
      }
      assert.ok(Math.abs(flux / q - 1) < 2e-5, JSON.stringify({ name, d, q, flux }))
      count++
    }
  }
  assert.ok(count >= 100)
})

test('a linked sill joins jet depth and launch speed, limiting excavation in extreme scenes', () => {
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria']) {
    const s = { ...scene, waterfallShape, fallStrength: 100 }
    const p = riverPoint(s, 0, .43)
    const launch = jetSection(s, 0)
    const sample = riverAt(s, p.x, p.z)
    assert.ok(Math.abs(p.y - sample.bed - launch.depth) < 1e-6)
    assert.ok(Math.abs(sample.vz - launch.speed) < 1e-6)
    assert.ok(Math.abs(stationVelocity({ ...s, fallDirection: -1 }, 0, .43).vz + launch.speed) < 1e-6)
  }
  assert.equal(lipDraft({ ...scene, flow: 0 }), .1)
  const fast = {...scene, flow: 24, lip: .2, reach: .3, gravity: .5, riverWidth: 8, riverDepth: 2}
  assert.equal(lipDraft(fast), 1.85)
  assert.ok(Math.abs(stationVelocity(fast, 0, .4).vz) <= 32)
  assert.equal(stationVelocity({ ...fast, freeze: 100 }, 0, .4).vz, 0)
})

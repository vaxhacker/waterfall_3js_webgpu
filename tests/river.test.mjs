import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './src/sim/camera'
      export { preset, presets, withLiquid } from './src/sim/settings'
      export { Simulation } from './src/sim/dynamics'
      export { pickRiver, riverAt, riverPoint, riverCeiling } from './src/sim/channel'
      export { whirlField, whirlAt } from './src/sim/whirlpool'
      export { grainRestitution } from './src/sim/sand'
      export { fieldKey } from './src/gpu/field'
      export { landscape } from './src/gpu/landscape'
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
  preset,
  presets,
  fieldKey,
  landscape,
  Simulation,
  pickRiver,
  riverAt,
  riverPoint,
  riverCeiling,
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

test('the moving river bed keeps ten centimetres of draft at the waterfall lip', () => {
  for (const waterfallShape of ['Natural', 'Horseshoe', 'Victoria']) {
    const s = { ...scene, waterfallShape, fallStrength: 100 }
    for (const u of [-0.31, 0, 0.31]) {
      const { x, y, z } = riverPoint(s, 0, u)
      const hit = riverAt(s, x, z)
      assert.ok(hit)
      assert.ok(Math.abs(y - hit.bed - 0.1) < 1e-6)
    }
  }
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
  const hall = river({ ...scene, hallBays: 3, hallCut: 1 })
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
  const s = preset(presets.findIndex((p) => p.name === 'The Last Chord'))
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

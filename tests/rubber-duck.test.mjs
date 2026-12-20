import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { m } from './gpu-commands.mjs'

const settings = { ...m.defaults, ball: 'Rubber duck', wind: 0, current: 0, ripple: 0 }
// The harness bundles Three, so compare numeric state across Vector3 realms.
const snapshot = (sim) => sim.bodies.map((b) => ({ ...b, p: b.p.toArray(), v: b.v.toArray() }))
const launch = (s = settings, direction = new Vector3()) => {
  const sim = new m.Simulation()
  sim.float(new Vector3(0, 0, 3), s, direction)
  return sim
}
function step(sim, n, s = settings) {
  for (let i = 0; i < n; i++) sim.tick(s)
}
test('the rubber duck is a selectable solid with its own probe and a weighted floating hull', () => {
  assert.equal(m.dropObjects.at(-1), settings.ball)
  assert.equal(m.identify(83, settings).label, settings.ball)
  const sim = launch()
  const duck = sim.bodies[0]
  assert.equal(duck.kind, settings.ball)
  const sensor = []
  sim.waterInput = { impact: (_, key) => sensor.push(key), sampleWater() {} }
  let lowest = Infinity,
    rocking = 0
  for (let i = 0; i < 180; i++) {
    sim.tick(settings)
    lowest = Math.min(lowest, duck.p.y)
    rocking = Math.max(rocking, Math.abs(duck.pitch))
  }
  assert.ok(lowest < 0 && lowest > -settings.depth)
  assert.ok(rocking > 0.22)
  assert.ok(sim.impacts.length > 0 && sensor.includes('senseObjects'))
  step(sim, 540)
  assert.ok(duck.p.y > 0 && duck.p.y < m.halfHeight(duck, settings))
  assert.ok(Math.abs(duck.pitch) < 1e-4 && Math.abs(duck.pitchRate) < 1e-4)
  // The ellipsoid's displaced cap should support the mass in still water.
  const t = 0.5 - (0.5 * duck.p.y) / m.halfHeight(duck, settings)
  assert.ok(Math.abs(t * t * (3 - 2 * t) * settings.density - m.solidDensity[duck.kind]) < 0.2)
})
test('gravity, current, buoyancy and the wet floor affect the same body', () => {
  const run = (over, n) => {
    const s = { ...settings, ...over }
    const sim = launch(s)
    step(sim, n, s)
    return sim.bodies[0]
  }
  assert.ok(run({ gravity: 1.62 }, 40).p.y > run({ gravity: 9.81 }, 40).p.y + 0.35)
  const moving = run({ current: 2 }, 420)
  assert.ok(moving.p.z > 3.1 && Math.abs(moving.angle) < 0.55)
  assert.ok(run({ buoyancy: 1.4 }, 700).p.y > run({ buoyancy: 0.6 }, 700).p.y)
  const s = { ...settings, hardFloor: true }
  const sim = launch(s)
  step(sim, 480, s)
  const b = sim.bodies[0]
  assert.ok(b.p.y >= sim.floor.sample(b.p.x, b.p.z, 0) + m.halfHeight(b, s) - 1e-6)
})
test('another solid can tip a duck without forcing a motor or changing the total momentum', () => {
  const duck = launch().bodies[0]
  const stone = {
    ...duck,
    kind: 'stone',
    p: duck.p.clone().add(new Vector3(0.22, 0, 0)),
    v: new Vector3(-1, 0, 0),
  }
  const momentum = () => m.solidDensity.stone * stone.v.x + m.solidDensity[duck.kind] * duck.v.x
  const initial = momentum()
  m.collide([duck, stone], 0.4)
  assert.ok(Math.abs(duck.pitchRate) > 0 && duck.v.x < 0)
  assert.ok(Math.abs(momentum() - initial) < 1e-5)
  assert.ok(duck.p.distanceTo(stone.p) >= duck.radius + stone.radius - 1e-8)
})
test('scene JSON resumes a tipped duck exactly, rejects corrupt state and small links only select the toy', async () => {
  const sim = launch()
  const camera = new m.CameraRig()
  camera.frame(settings)
  step(sim, 85)
  const saved = m.sceneJSON(settings, camera, sim, 0)
  const restored = new m.Simulation()
  m.restoreScene(saved, camera, restored)
  const exposure = sim.forkForPhoto()
  for (const s of [sim, restored, exposure]) step(s, 7)
  assert.deepEqual(snapshot(restored), snapshot(sim))
  assert.deepEqual(snapshot(exposure), snapshot(sim))
  for (const [field, bad] of [
    ['pitch', 1],
    ['pitchRate', 999],
    ['pitchRate', '1'],
  ]) {
    const corrupt = JSON.parse(saved)
    corrupt.physics.bodies[0][field] = bad
    assert.throws(() => m.restoreScene(JSON.stringify(corrupt), camera, restored))
    assert.deepEqual(snapshot(restored), snapshot(sim))
  }
  const url = await m.shareURL(saved, 'https://example.org/')
  const decoded = await m.readShare(new URL(url).hash)
  assert.equal(m.restoreScene(decoded, camera, restored).settings.ball, settings.ball)
  assert.equal(restored.bodies.length, 0)
})
test('the toy shares the solid draw in Low, refines only its own mesh on High and skips suspended spray', () => {
  const sim = launch()
  const duck = sim.bodies[0]
  const make = (kind, x) => ({ ...duck, kind, p: new Vector3(x, 2, 0) })
  const bodies = [
    make('Oil drum', 1),
    make('drop', 2),
    make('Rubber duck', 3),
    make('Checkerball', 4),
    make('Steel', 5),
    make('Rubber duck', 6),
    { ...make('drop', 7), suspended: 0.4 },
    make('drop', 8),
  ]
  const data = new Float32Array(bodies.length * 12)
  for (const level of [0, 1, 2]) {
    const batch = m.packBodies(data, bodies, settings, 0, true, 1, level)
    assert.deepEqual([batch.bodyCount, batch.solidCount, batch.ducks], [6, 4, 2])
    const packed = Array.from({ length: 6 }, (_, i) => [data[i * 12], data[i * 12 + 8]])
    assert.deepEqual(packed, [
      [3, 13],
      [6, 13],
      [5, 4],
      [1, 12],
      [8, 0],
      [2, 0],
    ])
    const draws = []
    m.drawSolids({ draw: (...args) => draws.push(args) }, batch)
    assert.deepEqual(
      draws,
      level
        ? [
            [3456 * (level + 1) ** 2, 2],
            [3456, 2, 0, 2],
          ]
        : [[3456, 4, 0, 0]],
    )
  }
})

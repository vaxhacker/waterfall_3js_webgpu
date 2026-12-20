import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

const near = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol, `${a} differs from ${b}`)
const radians = Math.PI / 180
function withBanks(run) {
  const context = setup()
  try {
    context.rig.reducedMotion = true
    run(context)
  } finally {
    context.renderer.destroy()
    context.maps.destroy()
    context.output.destroy()
  }
}

test('Hidden Sanctuary clears its centre sightline through a complete orbit without moving the target', () => {
  withBanks(({ s, rig, sim }) => {
    const { terrain } = sim
    assert.equal(s.bankGuard, 100)
    const centre = rig.target.clone()
    const height = terrain.heights.slice()
    let previous = 0,
      previousLift = 0,
      highest = 0,
      unprotected = 0
    for (let i = -1800; i <= 1800; i++) {
      const yaw = i * 0.1 * radians
      rig.yaw = yaw
      rig.update(16 / 9, s.fov, 0, s, terrain)
      const eye = rig.camera.position
      const pitch = Math.asin((eye.y - centre.y) / rig.radius)
      const displacement = pitch - rig.pitch
      assert.ok(displacement >= -1e-8)
      assert.ok(
        i === -1800 || Math.abs(displacement - previousLift) < 0.38 * radians,
        'abrupt lift at ' + i / 10,
      )
      previousLift = displacement
      highest = Math.max(highest, displacement)
      near(eye.distanceTo(centre), rig.radius)
      near(centre.distanceTo(rig.target), 0)
      if (i === -1800) previous = pitch
      if (i === 1800) near(pitch, previous)
      for (let k = 13; k <= 100; k++) {
        const u = k / 100
        const x = centre.x + (eye.x - centre.x) * u,
          z = centre.z + (eye.z - centre.z) * u
        assert.ok(centre.y + (eye.y - centre.y) * u > terrain.at(x, z), 'blocked at ' + i / 10)
      }
      if (i % 40 === 0) {
        rig.update(16 / 9, s.fov, 0, { ...s, bankGuard: 0 }, terrain)
        if (eye.y < terrain.at(eye.x, eye.z)) unprotected++
      }
    }
    assert.ok(unprotected > 0)
    assert.ok(highest > Math.PI / 4)
    assert.deepEqual(terrain.heights, height)
  })
})

test('bank lift is reversible, independent of panel offset and separate from the macro rail', () => {
  withBanks(({ s, rig, sim }) => {
    rig.yaw = 43 * radians
    const view = (patch = {}, offset = 0, terrain = sim.terrain) => {
      rig.update(16 / 9, s.fov, offset, { ...s, ...patch }, terrain)
      return rig.camera.position.clone()
    }
    const low = view({ bankGuard: 0 })
    const high = view()
    assert.ok(low.y < high.y)
    const mid = view({ bankGuard: 50 })
    near(
      low.clone().sub(rig.target).angleTo(mid.clone().sub(rig.target)),
      high.clone().sub(rig.target).angleTo(mid.clone().sub(rig.target)),
    )
    near(view({}, 0.17).distanceTo(high), 0)
    const close = view({ macroRatio: 0.03 })
    near(view({ macroRatio: 0.03, bankGuard: 0 }).distanceTo(close), 0)
    near(view().distanceTo(high), 0)
    assert.ok(view({ bankSpace: 2.4 }).y > high.y)
    // An absent or disabled collision grid costs no extra work.
    const untouched = { sightHeight: () => assert.fail('unnecessary height query') }
    near(view({ bankGuard: 0 }, 0, untouched).distanceTo(low), 0)
    rig.radius = 1.3
    view({}, 0, untouched)
    for (const k of ['bankGuard', 'bankSpace', 'bankLookahead']) assert.ok(m.assignable(k), k)
    assert.deepEqual(m.validateSettings({ ...s }), s)
  })
})

test('late-arriving indexed rocks invalidate the camera envelope without changing nearby depth', () => {
  withBanks(({ sim }) => {
    const terrain = sim.terrain
    const before = terrain.sightHeight(0, 3.5)
    const h = terrain.at(0, 4.5)
    const rock = new Float32Array([-1, 12, 3, 1, 12, 3, 0, 12, 4])
    terrain.addIndexed(rock, new Uint32Array([0, 1, 2]), 0, 0, 3)
    near(terrain.sightHeight(0, 3.5), 12)
    assert.ok(terrain.sightHeight(0, 3.5) > before)
    near(terrain.at(0, 4.5), h)
    assert.ok(terrain.sightHeight(0, 4.5) > h)
    for (let x = -8; x < 8; x += 0.035) {
      const dh = terrain.sightHeight(x + 0.01, 4.1) - terrain.sightHeight(x, 4.1)
      assert.ok(Math.abs(dh) < 0.02401, 'height jump at ' + x)
    }
  })
})

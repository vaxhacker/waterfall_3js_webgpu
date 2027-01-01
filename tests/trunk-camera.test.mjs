import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { redwoodStand, trunkAt } from './packages/waterfall-core/src/gpu/redwoods/sites'\nexport { aroundTrunks, BesideTrunks } from './packages/waterfall-core/src/sim/trunks'\nexport { Vector3 } from 'three'`,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { aroundTrunks, BesideTrunks, redwoodStand, trunkAt, Vector3 } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const eye = (x, z) => new Vector3(x, 2, z), falls = eye(0, 0)
const led = (x, z, trunks) => { const at = eye(x, z); aroundTrunks(at, falls, trunks); return at }

test('an eye that would be in a trunk goes around it, and one beside it stays where it is', () => {
  const trunk = { x: 0, z: 12, radius: 3 }
  for (const [x, z] of [[4, 12], [0, 8], [0, 16.4], [-3, 9.4]]) assert.deepEqual(led(x, z, [trunk]), eye(x, z))
  for (let x = -3; x <= 3; x += .25) for (let z = 9; z <= 15; z += .25)
    assert.ok(led(x, z, [trunk]).distanceTo(eye(0, 12)) >= 3 - 1e-9, `${x}, ${z}`)
  assert.ok(led(0, 13, [trunk]).z < 9.1, 'around the front, where it sees the falls')
  for (const radius of [.01, 3, 40]) assert.ok(Number.isFinite(led(0, 0, [{ x: 0, z: 0, radius }]).x + led(0, 12, [{ ...trunk, radius }]).z))
})

test('an eye that is dragged through a trunk glides along its bark', () => {
  const trunk = { x: 0, z: 12, radius: 3 }
  for (const far of [9.5, 10.5, 12, 13]) {
    let longest = 0, last
    for (let turn = -.4; turn <= .4; turn += .001) {
      const at = led(Math.sin(turn) * far, Math.cos(turn) * far, [trunk])
      if (last) longest = Math.max(longest, at.distanceTo(last))
      last = at
    }
    assert.ok(longest < .008 * far, `${longest} m in a step of ${.001 * far} m`)
  }
})

test('where the way around a trunk changes sides, the eye glides over, and a cut is there at once', () => {
  const trunk = { x: 0, z: 12, radius: 3 }, before = eye(0, 14), after = eye(0, 14.2)
  const steps = (dt) => {
    const beside = new BesideTrunks(), path = []
    for (let i = 0; i < 120; i++) {
      const at = (i < 5 ? before : after).clone()
      beside.advance(i ? dt : 0)
      beside.lead(at, falls, [trunk])
      path.push(at)
    }
    return { path, still: !beside.advance(dt) }
  }
  const { path, still } = steps(1 / 60)
  assert.deepEqual(path[0], led(0, 14, [trunk]), 'the first picture is at its place')
  assert.ok(led(0, 14.2, [trunk]).distanceTo(path[4]) > 5, 'the other side is far away')
  for (let i = 1; i < 120; i++) assert.ok(path[i].distanceTo(path[i - 1]) < 1.1, `a leap at ${i}`)
  assert.deepEqual(path[119], led(0, 14.2, [trunk]))
  assert.ok(still)
  assert.deepEqual(steps(1 / 60).path, path, 'the same each time')
  assert.deepEqual(steps(0).path[5], led(0, 14.2, [trunk]), 'without time there is nothing to glide through')
})

test('an orbit in a grove never enters a trunk, and nothing moves where none stands', () => {
  for (const [name, redwoodKind] of [['Hidden Sanctuary', 'Coast redwood'], ['Hotline 2400', 'Giant sequoia']]) {
    const index = m.presetIndex(name)
    assert.ok(index >= 0, name)
    const { s, rig, sim, renderer, maps, output } = setup({ ...m.preset(index), redwoodKind })
    assert.equal(s.space, 'Gorge', 'redwoods grow in the gorge')
    const grove = { ...s, redwoods: 24 }, wood = redwoodStand(grove, sim.terrain).filter((tree) => tree.wood === 'tree')
    let met = 0
    for (let step = 0; step < 1440; step++) {
      rig.yaw = step * Math.PI / 720
      const { position } = rig.camera
      rig.update(16 / 9, s.fov, 0, s, { ...sim.terrain, trunks: undefined, sightHeight: (x, z) => sim.terrain.sightHeight(x, z) })
      const plain = position.clone()
      rig.update(16 / 9, s.fov, 0, s, sim.terrain)
      assert.deepEqual(position, plain)
      rig.update(16 / 9, s.fov, 0, grove, sim.terrain)
      met += +!position.equals(plain)
      for (const tree of wood) {
        const { x, z, radius } = trunkAt(tree, position.y - tree.y)
        assert.ok(Math.hypot(position.x - x, position.z - z) > radius + .3, `${redwoodKind}, step ${step}`)
      }
    }
    assert.ok(met > 100, `${met} of 1440 steps lead around a trunk`)
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

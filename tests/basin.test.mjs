import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
  export {CameraRig} from './packages/waterfall-core/src/sim/camera'
  export {Simulation} from './packages/waterfall-core/src/sim/dynamics'
  export {defaults,preset,presets} from './packages/waterfall-core/src/sim/settings'
  export {restoreScene,sceneJSON} from './packages/waterfall-core/src/sim/config'
  export {barrelPositions,outfallContacts} from './packages/waterfall-core/src/sim/foundry'
  export {jetImpacts} from './packages/waterfall-core/src/sim/drains'
  export {primaryOnly,sprayUniforms,landingShape} from './packages/waterfall-core/src/sim/whitewater'
  export {identify} from './packages/waterfall-core/src/gpu/probe'
  export {poolHall} from './packages/waterfall-core/src/gpu/liminal'
  export {landscape} from './packages/waterfall-core/src/gpu/landscape'
  export {Terrain} from './packages/waterfall-core/src/sim/terrain'
  export {fieldKey} from './packages/waterfall-core/src/gpu/field'
  export {liminal,hallTerrain} from './packages/waterfall-core/src/sim/liminal'
  export {assignable} from './packages/waterfall-core/src/sim/modulation'
 `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  format: 'esm',
  target: 'es2022',
  platform: 'node',
  write: false,
  bundle: true,
})
const {
  CameraRig,
  Simulation,
  defaults,
  restoreScene,
  sceneJSON,
  barrelPositions,
  outfallContacts,
  jetImpacts,
  primaryOnly,
  sprayUniforms,
  landingShape,
  identify,
  poolHall,
  landscape,
  Terrain,
  fieldKey,
  hallTerrain,
  liminal,
  assignable,
  preset,
  presets,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('the editable plunge is finite at a collapsed twist and shares its footprint with the solver', () => {
  const s = { ...defaults, sideJets: 0, impactWidth: 0.61, reach: 1.72, fallTwist: 180 }
  const physical = landingShape(s)
  assert.deepEqual(sprayUniforms(s).slice(-8), physical)
  assert.equal(physical[6], s.impactWidth)
  assert.equal(physical[7], s.reach)
  assert.ok(primaryOnly(s))
  assert.ok(!primaryOnly({ ...s, sideJets: 0.9 }))
  const shape = new Array(16).fill(0)
  shape[0] = 0.5
  shape[1] = 1
  shape[6] = 0.5
  const folded = landingShape(s, shape)
  assert.ok(folded.every(Number.isFinite))
  assert.ok(folded[0] < 0.00001)
  assert.equal(landingShape({ ...s, freeze: 100 })[7], s.reach * 0.52)
})

test('the two banks of outfalls hit the wave grid where gravity brings the jets down', () => {
  const s = { ...defaults, outfallCount: 8, outfallHeight: 2.14, cityChannel: 8, outfallFlow: 0.72 }
  const hits = jetImpacts(s, 0.02, 1)
  assert.equal(hits.length, 8)
  assert.deepEqual(
    hits.map(({ x, z }) => ({ x, z })),
    outfallContacts(s),
  )
  assert.ok(hits[0].x < hits[1].x && hits[0].z < hits[2].z)
  assert.ok(outfallContacts({ ...s, gravity: 2 })[0].x > hits[0].x)
  assert.equal(hits[0].strength, 2 * jetImpacts(s, 0.01, 1)[0].strength)
  for (const change of [{ outfallCount: 0 }, { outfallFlow: 0 }, { freeze: 100 }])
    assert.deepEqual(jetImpacts({ ...s, ...change }, 0.1, 1), [])
})

test('a placed drum can be picked, cooled by a pour and doused independently of the hearth', () => {
  const s = { ...defaults, barrelCount: 2, fire: false }
  const sim = new Simulation()
  const { x, y, z } = barrelPositions(s)[0]
  const mouth = new Vector3(x, y + 0.92 * s.barrelScale, z)
  const ray = new Ray(mouth.clone().add(new Vector3(0, 0, 3)), new Vector3(0, 0, -1))
  assert.ok(sim.drumFires.pick(ray, s).distanceTo(mouth) < 1e-6)
  const rain = mouth.clone()
  rain.y -= 0.015
  assert.ok(sim.drumFires.drop(rain, s, mouth.y + 0.12, 0.03))
  assert.ok(sim.drumFires.heat[0] < 1 && sim.drumFires.heat[0] > 0)
  sim.splash(mouth, s)
  assert.equal(sim.drumFires.heat[0], 0)
  assert.equal(sim.drumFires.heat[1], 1)
  assert.equal(sim.drumFires.pick(ray, s), null)
  assert.equal(sim.drumFires.steaming, true)
  assert.equal(sim.quench.steam, 0)
  assert.equal(sim.drumFires.uniforms().length, 64)
  sim.drumFires.tick(28, s)
  assert.equal(sim.drumFires.steaming, false)
  sim.clear()
  assert.equal(sim.drumFires.heat[0], 1)
})

test('an oil drum is throwable, cools on impact and restores fuel and steam atomically', () => {
  const sim = new Simulation(),
    rig = new CameraRig()
  const s = { ...defaults, ball: 'Oil drum', dropHeight: 1.3, barrelCount: 1 }
  sim.float(new Vector3(0, 0, 4), s)
  assert.equal(sim.bodies[0].heat, 1)
  for (let i = 0; i < 8; i++) sim.advance(0.1, s)
  assert.equal(sim.bodies[0].heat, 0)
  assert.ok(sim.drumFires.steaming)
  const saved = sceneJSON(s, rig, sim, 0)
  const copy = new Simulation()
  restoreScene(saved, rig, copy)
  assert.deepEqual(copy.drumFires.snapshot(), sim.drumFires.snapshot())
  assert.equal(copy.bodies[0].heat, 0)
  const invalid = JSON.parse(saved)
  invalid.physics.drumFires.heat[0] = 2
  assert.throws(() => restoreScene(JSON.stringify(invalid), rig, copy), /drum fire/)
  assert.deepEqual(copy.drumFires.snapshot(), sim.drumFires.snapshot())
  for (const [id, name] of [
    [61, 'Flying toaster'],
    [62, 'Buttered toast'],
    [81, 'Ball'],
    [82, 'Oil drum'],
    [87, 'Steel drum'],
    [88, 'Gallery'],
  ])
    assert.equal(identify(id, s).label, name)
})

test('walkway contacts leave the swimming lane open beneath a ceiling and extend below the water', () => {
  const s = { ...defaults, hallBays: 5, hallWidth: 4, hallAisles: 2, hallDeck: 0.64, hallStairs: 2 }
  const vertices = []
  const tri = (a, b, c, kind, finish) => {
    for (const p of [a, b, c]) vertices.push(...p, 0, 1, 0, kind, finish)
  }
  poolHall(defaults, tri)
  assert.equal(vertices.length, 0)
  poolHall(s, tri)
  assert.ok(vertices.length > 0 && vertices.every(Number.isFinite))
  const terrain = new Terrain(new Float32Array(vertices), vertices.length / 8, s.basin, s.depth)
  assert.ok(terrain.at(-0.72, 2) < -1)
  assert.ok(terrain.at(4.72, 2) > 0.5)
  assert.ok(terrain.at(-0.72, -4) > 6)
  for (const key of Object.keys(liminal.controls)) {
    assert.equal(assignable(key), !hallTerrain.includes(key))
    if (!hallTerrain.includes(key)) assert.deepEqual(fieldKey(s), fieldKey({ ...s, [key]: s[key] + 0.02 }))
  }
  for (const name of ['After Closing', 'Nine Steps Under', 'The Other End']) {
    const scene = preset(presets.findIndex((p) => p.name === name))
    assert.ok(scene.hallBays > 0)
    assert.ok(scene.hallHeight > 6.48)
  }
})

test('After Closing tiles clear the rock floor while the collision bed stays at basin depth', () => {
  const scene = preset(presets.findIndex((p) => p.name === 'After Closing'))
  for (const depth of [0.8, scene.depth, 7]) {
    const floor = []
    const contact = []
    poolHall({ ...scene, depth }, (a, b, c, kind, finish) => {
      if (a[1] !== b[1] || a[1] !== c[1] || a[1] > 0 || a[1] < -depth - 0.1) return
      if (kind === 4) contact.push(a[1])
      if (finish === 100) floor.push(a[1])
    })
    assert.equal(floor.length, 2)
    assert.equal(contact.length, 2)
    assert.ok(floor.every((y) => y > -depth + 0.01))
    assert.ok(contact.every((y) => Math.abs(y + depth) < 1e-6))
  }
})

test('excavation clears the rear passage floor and preserves the distant bank', () => {
  const s = { ...preset(presets.findIndex((p) => p.name === 'Nine Steps Under')), hallCut: 1 }
  const width = s.hallWidth + 2.5 + s.hallAisles * s.hallLength
  const depth = s.hallLength * s.hallPassages
  assert.ok(depth > 0)
  for (const preview of [true, false]) {
    const original = landscape({ ...s, hallPassages: 0 }, preview)
    const hall = landscape(s, preview)
    let cleared = 0,
      distant = 0
    for (let i = 0; i < hall.architecture.start * 8; i += 8) {
      const x = Math.abs(hall.vertices[i] + 0.72)
      const z = hall.vertices[i + 2] + 3.26
      const y = hall.vertices[i + 1]
      if (x < width && z < 0 && z > -depth) {
        assert.ok(y <= -s.depth + 0.0001)
        if (original.vertices[i + 1] > s.hallDeck) cleared++
      }
      if (x > width + 6) {
        assert.equal(y, original.vertices[i + 1])
        if (y > 0) distant++
      }
    }
    assert.ok(cleared > 0 && distant > 0)
  }
})

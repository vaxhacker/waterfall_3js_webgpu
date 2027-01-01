import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'
import { readShader } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { crown } from './packages/waterfall-core/src/gpu/redwoods/crown'
      export { crownWood, redwoodTop } from './packages/waterfall-core/src/gpu/redwoods/tops'
      export { redwoodSites, trunkAt } from './packages/waterfall-core/src/gpu/redwoods/sites'
      export { Frustum, Matrix4, PerspectiveCamera, Sphere, WebGPUCoordinateSystem } from 'three'`,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { crown, crownWood, redwoodTop, redwoodSites, trunkAt, Frustum, Matrix4, PerspectiveCamera, Sphere, WebGPUCoordinateSystem } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const land = () => 0
function grown(patch) {
  const { s, renderer } = setup(m.preset(0))
  const settings = { ...s, redwoods: 24, ...patch }, wood = redwoodSites(settings, renderer.terrain)
  renderer.destroy()
  const part = crown.create()
  part.grow({ s: settings, wood, sequoia: settings.redwoodKind === 'Giant sequoia', land })
  /** All that one look draws, with an eye that sees every side at once. */
  const look = (sight) => {
    const draws = []
    part.aim({ view: 'camera', eye: { x: 0, y: 2, z: 6 }, pixels: 750, level: 2, sees: () => true, ...sight }, (pass, mesh, row) => draws.push({ pass, mesh, row }))
    return draws
  }
  return { settings, wood, look }
}

test('a storey holds as many limbs in the shader as in the code', () => {
  const [, count] = /const RED_LIMBS=(\d+)u;/.exec(readShader('redwoods/crown'))
  const { look } = grown({})
  for (const { pass, mesh, row } of look({})) if (pass === 'limb') assert.equal(mesh.quads, +count * row[4] * row[5])
})

test('second tops leave room for logs and stumps, and start on the wood they grow from', () => {
  for (let redwoodSeed = 0; redwoodSeed < 16; redwoodSeed++) for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) {
    const { settings, wood } = grown({ redwoodSeed, redwoodKind }), standing = wood.filter((one) => one.wood === 'tree')
    const tops = crownWood(settings, standing, land)
    assert.ok(tops.length <= 34)
    for (const top of tops) {
      const near = Math.min(...standing.map((tree) => {
        const at = trunkAt(tree, Math.min(tree.length, Math.max(0, top.y - tree.y)))
        return Math.hypot(at.x - top.x, at.z - top.z) - at.radius
      }))
      assert.ok(near < 4.5, `a second top stands ${near.toFixed(1)} m from its trunk`)
      assert.ok(top.y > 5 && top.radius > 0 && top.height > 1)
    }
  }
})

test('only some tops are broken, and never far down', () => {
  for (let i = 0; i <= 100; i++) {
    const { share, broken } = redwoodTop(i / 100, false)
    assert.ok(share > .7 && share < 1)
    assert.equal(broken, i < 28)
    assert.equal(redwoodTop(i / 100, true).broken, false)
  }
})

test('every row of a crown is finite and fits its pass', () => {
  for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) for (const redwoodCrown of [0, 1, 1.5]) {
    const { look } = grown({ redwoodKind, redwoodCrown })
    for (const sight of [{}, { eye: { x: 0, y: 45, z: 9 }, level: 3 }, { view: 'mirror', level: 1 }, { view: 'sun', pixels: 200 }, { view: 'around', pixels: 200, level: 1 }, { level: 0 }]) {
      const draws = look(sight)
      assert.ok(draws.length > 0)
      for (const { pass, mesh, row } of draws) {
        assert.equal(row.length, 4 * crown.passes[pass].rows)
        assert.ok(row.every(Number.isFinite), `${pass} ${row}`)
        // Indices have 16 bits.
        const corners = 'quads' in mesh ? 4 * mesh.quads : (mesh.grid[0] + 1) * (mesh.grid[1] + 1)
        assert.ok(Number.isInteger(corners) && corners > 0 && corners <= 65536, `${pass} has ${corners} corners`)
      }
      if (!redwoodCrown) assert.ok(draws.every(({ pass, row }) => pass !== 'spray' || row[10] % 4 === 1), 'no living leaves at a density of 0')
    }
  }
})

test('from far away a limb shows fewer branches, and each of them is larger', () => {
  const { look } = grown({})
  // The larger part of each storey: near ones can be a mixture of two.
  const leaves = (z) => [...look({ eye: { x: 0, y: 40, z } }).filter(({ pass, row }) => pass === 'spray' && row[10] % 4 === 0)
    .reduce((all, one) => { const key = one.row.slice(0, 4).join(), old = all.get(key); return old && old.row[11] > one.row[11] ? all : all.set(key, one) }, new Map()).values()]
  const mean = (list, i) => list.reduce((sum, { row }) => sum + row[i], 0) / list.length
  const near = leaves(70), far = leaves(220)
  assert.equal(near.length, far.length, 'no storey loses its leaves')
  assert.ok(mean(far, 6) < mean(near, 6))
  assert.ok(mean(far, 11) > mean(near, 11))
  for (const { row, mesh } of far) assert.ok(mesh.quads >= 8 * row[5] * row[6])
})

test('a storey knows the standing trunks nearest to it, and never its own', () => {
  for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) {
    const { look, wood } = grown({ redwoodKind })
    let met = 0
    for (const { pass, row } of look({ eye: { x: 0, y: 45, z: 9 } })) {
      if (pass !== 'limb') continue
      const code = Math.floor(row[10] / 4), near = [code % 256, Math.floor(code / 256)].filter(Boolean).map((n) => n - 1)
      met += near.length
      assert.equal(new Set(near).size, near.length)
      for (const n of near) {
        assert.notEqual(n, row[0])
        assert.ok(['tree', 'leader'].includes(wood[n]?.wood), `trunk ${n} stands`)
      }
      // A vertex row holds 32-bit floats.
      assert.equal(Math.fround(row[10]), row[10])
    }
    assert.ok(met > 20)
  }
})

test('all the wood of a view is drawn before its leaves', () => {
  for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) for (const view of ['camera', 'mirror', 'sun', 'around']) {
    const passes = grown({ redwoodKind }).look({ view, eye: { x: 0, y: 45, z: 9 } }).map(({ pass }) => pass.startsWith('spray'))
    assert.ok(passes.includes(true) && passes.includes(false))
    assert.ok(passes.lastIndexOf(false) < passes.indexOf(true), `wood after leaves for ${view}`)
  }
})

test('single sprays take over from boughs without a jump', () => {
  const { look } = grown({})
  // Leaf area of each detail on one storey, seen from nearer and nearer.
  let last
  for (let z = 60; z > 12; z -= .25) {
    const row = look({ eye: { x: 0, y: 45, z } }).filter(({ pass, row }) => pass === 'spray' && row[10] % 4 === 0 && row[0] === 0 && row[1] < 45 && row[2] > 45)
    const area = [0, 1, 2].map((detail) => row.filter(({ row }) => row[4] === detail).reduce((sum, { row }) => sum + row[11] ** 2, 0))
    if (last) assert.ok(Math.abs(area[2] - last[2]) < .16, `sprays jump from ${last[2].toFixed(2)} to ${area[2].toFixed(2)} at ${z} m`)
    last = area
  }
})

test('a plain tree has the same leaves on every screen, and only soft ones are finished later', () => {
  for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) {
    const { look } = grown({ redwoodKind }), eye = { x: 0, y: 40, z: 900 }
    const leaves = (sight) => look({ eye, ...sight }).filter(({ pass }) => pass.startsWith('spray'))
    assert.deepEqual(leaves({ pixels: 28 * 900, edges: 'plain' }), leaves({ pixels: 60 * 900, edges: 'plain' }), redwoodKind)
    for (const edges of ['hard', 'plain']) assert.ok(leaves({ pixels: 28 * 900, edges }).every(({ pass }) => pass === 'spray'), edges)
    assert.ok(leaves({ pixels: 28 * 900 }).some(({ pass }) => pass === 'sprayEdge'))
  }
})

test('no view draws more than 4500 instances of the densest crowns', () => {
  const { look } = grown({ redwoodCrown: 1.5 }), ball = new Sphere()
  // The sun and the small pictures around see every tree at once.
  for (const view of ['sun', 'around']) {
    const { length } = look({ view, pixels: 200, level: 1 })
    assert.ok(length > 0 && length < 3400, `${length} instances for ${view}`)
  }
  let most = 0
  for (const [x, y, z] of [[0, 2, 6], [0, 45, 9]]) for (const fov of [50, 75]) for (let turn = 0; turn < 12; turn++) for (const rise of [-.7, 0, .5, 1, 1.5]) {
    const camera = new PerspectiveCamera(fov, 16 / 9, .1, 400), a = turn * Math.PI / 6
    camera.coordinateSystem = WebGPUCoordinateSystem
    camera.position.set(x, y, z)
    camera.lookAt(x + Math.cos(a) * Math.cos(rise), y + Math.sin(rise), z + Math.sin(a) * Math.cos(rise))
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    const frustum = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), WebGPUCoordinateSystem)
    const sees = (px, py, pz, radius) => {
      ball.center.set(px, py, pz)
      ball.radius = radius
      return frustum.intersectsSphere(ball)
    }
    most = Math.max(most, look({ eye: camera.position, pixels: 540 / Math.tan(fov * Math.PI / 360), level: 3, sees }).length)
  }
  assert.ok(most > 0 && most < 4500, `${most} instances`)
})

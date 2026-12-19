import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './src/sim/camera'
      export { Terrain } from './src/sim/terrain'
      export { preset, presets } from './src/sim/settings'
      export { landscape } from './src/gpu/landscape'
      export { populate } from './src/gpu/field'
      export { station } from './src/gpu/station'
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
const { CameraRig, Terrain, preset, presets, landscape, populate, station } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const scene = (name) => preset(presets.findIndex((p) => p.name === name))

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
  assert.ok(sill > 6 && sill < 6.48)
  for (const x of [-4.81, 3.37]) assert.ok(terrain.at(x, -2.91) > 7, 'pier rises above the sill')
  assert.ok(terrain.at(-0.72, -1) < 0, 'open plunge pool')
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

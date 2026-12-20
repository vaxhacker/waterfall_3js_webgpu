import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './src/sim/camera'
      export { Terrain } from './src/sim/terrain'
      export { preset, presets } from './src/sim/settings'
      export { landscape } from './src/gpu/landscape'
      export { populate, fieldKey } from './src/gpu/field'
      export { validateSettings } from './src/sim/config'
      export { maskUniforms } from './src/sim/mask'
      export { jetSection } from './src/sim/nappe'
      export { station } from './src/gpu/station'
      export { gargoyle } from './src/gpu/mask'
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
  presets,
  landscape,
  populate,
  station,
  gargoyle,
  fieldKey,
  validateSettings,
  maskUniforms,
  jetSection,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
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

test('each spillway carving has closed surfaces, recessed sockets and teeth rooted in the palate', () => {
  gargoyle(scene('Hidden Sanctuary'), () => assert.fail('mask is off'))
  for (const name of ['Water for Bones', 'The Big Drip', 'A Quiet Appetite', 'The Bronze Giant']) {
    const s = scene(name)
    for (const preview of [true, false]) {
      const points = new Map()
      const open = new Set()
      const apertures = new Set()
      const faces = []
      const roots = new Set()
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
      for (const p of roots) {
        const ray = new Ray(new Vector3(...p), new Vector3(0, 0, 1))
        const hit = new Vector3()
        assert.ok(
          faces.some(([a, b, c]) => ray.intersectTriangle(a, b, c, false, hit)),
          name,
        )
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

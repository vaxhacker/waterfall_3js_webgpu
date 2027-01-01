import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: { contents: "export { needle } from './packages/waterfall-core/src/gpu/needles'", resolveDir: process.cwd() },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, write: false,
})
const { needle } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const widened = (z) => 1 + 1.4 * Math.min(1, Math.max(0, (z - 1.8) / 6))
const cases = [
  { x: 8, z: -6, peak: 9, tilt: 0.1, scale: () => 1 },
  { x: 7, z: 5, peak: 11, tilt: -0.12, scale: widened },
  { x: -8, z: -3, peak: 2, tilt: -0.4, scale: () => 1 },
]
const stand = ({ x, z, peak, tilt, scale }, preview) =>
  needle(x, peak / 2 - 1, z, 0.56, peak / 2 + 1, 0.72, tilt, 3.3, 1, scale, preview).faces
    .map(([a, b, c]) => [a, b, c].map((p) => new Vector3(p[0] * scale(p[2]), p[1], p[2])))

test('a needle keeps the place, height and spread of the rock it replaces, in a preview too', () => {
  for (const c of cases) for (const preview of [false, true]) {
    const points = stand(c, preview).flat()
    const top = points.reduce((a, b) => (b.y > a.y ? b : a))
    const spread = c.scale(c.z)
    const crest = (c.x + Math.tan(c.tilt) * (c.peak / 2 + 1)) * spread
    assert.ok(top.y < c.peak + 0.5 && top.y > c.peak - 1.2, `${top.y} against ${c.peak}`)
    assert.ok(Math.abs(top.x - crest) < 0.56 * spread + 0.4)
    assert.ok(points.every((p) => Math.abs(p.z - c.z) < 1.2))
    assert.ok(Math.min(...points.map((p) => p.y)) < -1.7, 'rooted below the bed')
  }
})

test('packed columns have no holes: every line of sight meets an outer face first', () => {
  const ray = new Ray(), hit = new Vector3(), normal = new Vector3(), side = new Vector3()
  for (const c of cases) for (const preview of [false, true]) {
    const faces = stand(c, preview)
    let seen = 0
    for (let i = 0; i < 1200; i++) {
      const y = (c.peak + 0.2) * ((i * 0.618034) % 1)
      const target = new Vector3((c.x + Math.tan(c.tilt) * (y - c.peak / 2 + 1)) * c.scale(c.z), y, c.z)
      target.x += Math.sin(i * 7.7) * 0.7
      target.z += Math.sin(i * 3.1) * 0.7
      ray.direction.set(Math.cos(i), -0.1 - (i % 9) / 6, Math.sin(i)).normalize()
      ray.origin.copy(target).addScaledVector(ray.direction, -40)
      let nearest = Infinity, facing = 0
      for (const [a, b, d] of faces) {
        if (!ray.intersectTriangle(a, b, d, false, hit)) continue
        const distance = hit.distanceTo(ray.origin)
        if (distance >= nearest) continue
        nearest = distance
        facing = normal.subVectors(b, a).cross(side.subVectors(d, a)).dot(ray.direction)
      }
      if (nearest === Infinity) continue
      seen++
      assert.ok(facing < 0, `hole at ${ray.at(nearest, hit).toArray()}`)
    }
    assert.ok(seen > 600)
  }
})

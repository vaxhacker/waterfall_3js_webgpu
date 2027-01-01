import { build } from 'esbuild'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
const {
  outputFiles: [file],
} = await build({
  stdin: {
    contents:
      'export * from "./tests/felis-study/fit.mjs"; export * from "./packages/waterfall-core/src/sim/felis/conformation"; export * from "./packages/waterfall-core/src/ui/felis/specimen"',
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
})
const { pose, registered, readBuild, toeAt } = await import(
  'data:text/javascript;base64,' + Buffer.from(file.contents).toString('base64')
)
// Regression pass for the labeled local collection, independent of the UI.
const input = process.argv[2]
if (!input) throw Error('Pass the measurements.json produced by run.mjs')
const data = JSON.parse(readFileSync(input, 'utf8'))
const rows = data.filter(r => r.fit)
assert.ok(rows.length > 0)
assert.equal(rows.length, data.filter(row => row.viewHint).length, 'Missing calibrated comparison')
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)
let n = 0,
  feet = 0,
  steps = 0,
  tail = 0,
  minClear = 99,
  badAngles = 0,
  fast = 0
const shared = rows.filter(r => r.track).map(r => r.track)
assert.equal(shared.length, data.filter(row => row.group === 'Sequence').length)
for (const a of shared)
  for (const k of ['k', 'turn', 'nod', 'yaw', 'tilt', 'build', 'advance', 'start'])
    assert.deepEqual(shared[0][k], a[k])
for (const r of rows) {
  const view = r.track ?? r.fit
  const params = readBuild(JSON.stringify(view.build))
  assert.ok(params, r.id)
  const cat = pose(view)
  assert.deepEqual(registered(view), registered({ ...view, build: params }), r.id)
  for (const k of r.contacts ?? r.support ?? []) {
    const l = cat.legs[Number(/fore/i.test(k)) + (k.startsWith('far') ? 2 : 0)]

    assert.ok(l.planted, r.id + ' ' + k)
  }
  for (const k of r.air ?? [])
    assert.ok(!cat.legs[Number(/fore/i.test(k)) + (k.startsWith('far') ? 2 : 0)].planted, r.id + ' ' + k)
  let prev
  for (let i = 0; i <= 180; i++) {
    const c = pose({ ...view, phase: i / 180, build: params })
    n++
    for (const [j, l] of c.legs.entries()) {
      feet++
      const scale = 1 + (params.limb ?? 0)
      for (const [a, b, d] of [
        [l.socket, l.joint, l.front ? 9.28 : 9.8],
        [l.joint, l.ankle, l.front ? 9.47 : 11.1],
        [l.ankle, l.foot, l.front ? 2.61 : 6],
      ]) {
        assert.ok(Math.abs(dist(a, b) - scale * d) < 1e-5, r.id + ' ' + i + ' ' + j)
      }
      if (prev && dist(l.joint, prev.legs[j].joint) > 3) fast++
      if (
        !l.front &&
        (l.joint.x - l.ankle.x) * (l.foot.y - l.ankle.y) >= (l.joint.y - l.ankle.y) * (l.foot.x - l.ankle.x)
      )
        badAngles++
      minClear = Math.min(minClear, toeAt(l, 1).y)
      if (l.planted && prev?.legs[j].planted) {
        steps++
        assert.equal(prev.legs[j].foot.z, l.foot.z)
        assert.equal(l.foot.y, 1.15)
        assert.ok(Math.abs(prev.travel + prev.legs[j].foot.x - c.travel - l.foot.x) < 0.0001, r.id)
      }
    }
    for (let j = 1; j < c.tail.length; j++)
      if (params.tail) {
        tail++
        assert.ok(
          Math.abs(dist(c.tail[j - 1], c.tail[j]) - Math.hypot(...params.tail.slice(3 * j - 3, 3 * j))) <
            0.0001,
        )
      }
    prev = c
  }
}
console.log({ poses: n, limbs: feet, stanceIntervals: steps, tailSegments: tail, minClear, badAngles, fast })
assert.equal(badAngles, 0, 'Hock inversion')
assert.equal(fast, 0, 'Joint displacement exceeded 3 cm in one 180th of a cycle')
assert.ok(minClear >= 0.77)

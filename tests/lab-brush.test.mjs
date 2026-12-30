import { test } from 'node:test'
import assert from 'node:assert/strict'
import { brushVelocity, drawPigment } from './lab-brush.mjs'

test('a drag moves landed dye, leaves the jet and distant points alone and respects dry terrain', () => {
  const row = {
    dose: 1.2,
    points: [
      { x: 0, z: 0, stage: 1 },
      { x: 0, z: 0, stage: 0 },
      { x: 2, z: 0, stage: 1 },
    ],
  }
  const flow = { rows: [row], revision: 1 }
  const [p, fall, far] = row.points
  assert(drawPigment(flow, { at: (x) => (x > 0.3 ? 1 : -1) }, { x: 0, z: 0 }, { x: 1, z: 0 }))
  assert(p.x > 0.24 && p.x <= 0.3)
  assert.equal(fall.x, 0)
  assert.equal(far.x, 2)
  assert.equal(row.dose, 1.2)
  assert.equal(flow.revision, 2)
  assert.equal(drawPigment(flow, null, far, { x: NaN, z: 0 }), false)
  assert.equal(flow.revision, 2)
})

test('tap and reverse tap preserve distance and unwind each other', () => {
  const p = { x: 0.29, z: -0.17, stage: 1 }
  const origin = { x: 0, z: 0 }
  const flow = { rows: [{ points: [p] }], revision: 0 }
  const r = Math.hypot(p.x, p.z)
  drawPigment(flow, null, origin, origin, 2.8)
  assert(p.z > 0)
  assert(Math.abs(Math.hypot(p.x, p.z) - r) < 1e-7)
  drawPigment(flow, null, origin, origin, -2.8)
  assert(Math.hypot(p.x - 0.29, p.z + 0.17) < 1e-7)
})

test('drag field has a return flow, compact support and near-zero divergence', () => {
  const v = (x, z) => brushVelocity(x, z, 1, 0)
  assert.equal(v(0, 0).x, 1)
  assert(v(0, 0.7).x < 0)
  assert.equal(Math.hypot(...Object.values(v(1, 1))), 0)
  const h = 0.00001
  let peak = 0
  for (let a = -50; a <= 50; a++)
    for (let b = -50; b <= 50; b++) {
      const x = a / 40,
        z = b / 40
      const div = (v(x + h, z).x - v(x - h, z).x + v(x, z + h).z - v(x, z - h).z) / (2 * h)
      peak = Math.max(peak, Math.abs(div))
    }
  assert(peak < 1e-7, String(peak))
})

test('a moving brush reaches the leading edge continuously', () => {
  const points = [1.11999, 1.12001].map(x => ({ x, z: 0, stage: 1 }))
  const flow = { rows: [{ points }], revision: 0 }
  drawPigment(flow, null, { x: 0, z: 0 }, { x: 0.045, z: 0 })
  assert(points[1].x > 1.12001)
  assert(Math.abs(points[1].x - points[0].x - 0.00002) < 0.000001)
})

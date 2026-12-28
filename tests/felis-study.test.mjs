import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const {
  outputFiles: [bundle],
} = await build({
  stdin: {
    contents: ['fit', 'tables', 'layer'].map(k => `export * from './tests/felis-study/${k}.mjs'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64'))
const pose = {
  action: 'Walk',
  phase: 0.05,
  lower: 0.14,
  turn: 12,
  nod: 5,
  carry: -0.35,
  flip: 1,
  yaw: 24,
  tilt: 4,
  x: 327,
  y: 400,
  k: 7,
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b)

test('ruler, interior angle and all unordered pairs include the edge samples', () => {
  const marks = { nose: [0, 3], eye: [0, 0], ear: [4, 0], edge001: [6, 3] }
  const row = { id: 'sample', marks, inferred: ['ear'] }
  close(m.length(marks.nose, marks.ear), 5)
  close(m.angle(marks.nose, marks.eye, marks.ear), 90)
  assert.equal(m.angle(marks.eye, marks.eye, marks.nose), null)
  assert.equal(m.anchors(row).length, 3)
  const { pairs, bends } = m.tables([row])
  assert.equal(pairs.length, 7)
  assert.equal(bends.length, 2)
  assert.ok(pairs.some(line => line.includes('ear,edge001,1,0')))
})

test('uniform fit recovers the same scale for reflections and oblique views', () => {
  for (const flip of [-1, 1]) {
    const view = { ...pose, flip }
    const marks = m.registered(view)
    const sample = m.anchors({ marks, inferred: [] })
    const recovered = m.registration(sample, m.landmarks(m.pose(view)), view)
    close(recovered.x, pose.x)
    close(recovered.y, pose.y)
    close(recovered.k, pose.k)
    assert.ok(recovered.rms < 0.0001)
  }
})

test('the overlay and the model use the same optical projection', () => {
  const row = { id: 'frame', group: 'Sequence' }
  const { plate, origin, size } = m.layer(row, pose, 'Coat')
  const marks = m.registered(pose)
  for (const [key, point] of Object.entries(m.landmarks(m.pose(pose)))) {
    const p = plate.project(point)
    close(pose.x + size * (p.x - origin.x), marks[key][0])
    close(pose.y + size * (p.y - origin.y), marks[key][1])
  }
  const nearest = m.nearestBoundary({ plate, origin, size }, { edge001: marks.nose }, pose)
  assert.ok(m.length(nearest.edge001, marks.nose) < 12)
})

test('the exposure series shares camera, pose, scale and time step', () => {
  const rows = Array.from({ length: 6 }, (_, i) => ({
    marks: m.registered({ ...pose, yaw: 2, turn: 1, phase: 0.02 + i * 0.05, x: 310 + 660 * i }),
    inferred: [],
  }))
  const frames = m.sequence(rows)
  for (const [i, f] of frames.entries()) {
    for (const key of ['yaw', 'tilt', 'turn', 'lower', 'nod', 'carry', 'advance', 'k'])
      close(f[key], frames[0][key])
    if (i) close((1 + f.phase - frames[i - 1].phase) % 1, f.advance)
  }
})

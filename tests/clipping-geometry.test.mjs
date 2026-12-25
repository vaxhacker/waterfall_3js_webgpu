import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, WebGPUCoordinateSystem } from 'three'
import { concerns, geometry, lens, Stone, traceWater } from './clipping-geometry.mjs'

// Three adjacent wet lanes pass a slab bounded by z = 0 and z = -0.6.
// Leave padding at the end of each row, as in a GPU readback.
function section(path, kind = 'bank', level = 0) {
  const cols = 3, stride = 5, rows = path.length
  const data = new Float32Array(rows * stride * 4)
  for (const [row, z] of path.entries()) {
    if (z == null) continue
    for (let lane = 0; lane < cols; lane++)
      data.set([lane / 8, 6 - row / 2, z, 1], 4 * (row * stride + lane))
  }
  const rock = new Stone(data)
  for (const z of [0, -0.6]) {
    const a = [-1, 0, z], b = [2, 0, z], c = [2, 8, z], d = [-1, 8, z]
    for (const tri of [[a, b, c], [a, c, d]]) {
      if (z < 0) tri.reverse()
      rock.add(...tri.flat(), kind)
    }
  }
  return traceWater(rock, { data, cols, rows, stride, streams: 1 }, level, false)[0]
}

test('shallow rock contact, a spring starting inside the bank and a hidden stream stay clear', () => {
  const graze = section([0.5, 0.5, -0.03, -0.06, -0.06, -0.02])
  assert.equal(graze.contacts, 12)
  assert.equal(graze.buried, 0)
  assert.deepEqual(concerns(graze), [])
  assert.equal(section([-0.4, -0.4, -0.4, 0.5, 0.5]).buried, 0)
  assert.equal(section([0.4, 0.4, -0.7, -0.7, 0.3, 0.3]).buried, 0)
})

test('sustained crossings count each lane once and distinguish a return from a landing', () => {
  const crossing = section([0.4, 0.4, -0.5, -0.3, 0.5, 0.5, -0.4, -0.4, 0.5, 0.5])
  assert.equal(crossing.samples, 30)
  assert.equal(crossing.buried, 12)
  assert.equal(crossing.lanes, 3)
  assert.equal(crossing.reappear, 3)
  assert.equal(crossing.depth, 0.5)
  assert.deepEqual(crossing.where, [0, 5, -0.5])
  assert.deepEqual(concerns(crossing), ['reappears'])
  const landing = [0.4, 0.4, -0.3, -0.3, -0.3]
  assert.deepEqual(concerns(section(landing)), ['buried'])
  assert.deepEqual(concerns(section(landing, 'boulder')), [])
  assert.deepEqual(concerns(section([...landing, 0.3, 0.3], 'boulder')), ['reappears'])
})

test('one displaced row, a dry interval and the pool surface cannot complete a crossing', () => {
  assert.equal(section([0.5, 0.5, -0.4, 0.2, 0.3]).buried, 0)
  assert.equal(section([0.5, 0.5, null, -0.4, -0.4, 0.2, 0.3]).buried, 0)
  assert.equal(section([0.5, 0.5, -0.4, -0.4, null, 0.2, 0.3]).reappear, 0)
  assert.equal(section([0.5, 0.5, -0.4, -0.4, 0.2, 0.3], 'bank', 3.5).reappear, 0)
})

function camera() {
  const eye = new PerspectiveCamera(80, 16 / 9, 0.25, 60)
  eye.coordinateSystem = WebGPUCoordinateSystem
  eye.updateProjectionMatrix()
  eye.updateMatrixWorld()
  return eye
}

test('the near rectangle catches a cut at the corner without flagging foreground occlusion', () => {
  const eye = lens(camera())
  for (const [z, name] of [[-0.5, 'occluder'], [-0.09, 'too near'], [-0.25, 'corner'], [-0.26, 'beyond']])
    eye.check([0.32, 0.19, z, 0.42, 0.19, z, 0.32, 0.22, z], 0, 3, 6, name)
  assert.deepEqual([...eye.findings], ['corner'])
})

test('the near check respects dry gaps and separate side streams', () => {
  const view = camera()
  const land = { solidCount: 0, field: { draws: [] } }
  const rows = 2, cols = 2, streams = 2
  const data = new Float32Array(rows * cols * streams * 4)
  const check = () => geometry({}, land, {}, view, { data, cols, rows, stride: cols, streams }).near
  for (let row = 0; row < rows * streams; row++)
    for (let x = 0; x < cols; x++)
      data.set([x * 0.1, row * 0.03, row < rows ? -0.4 : -0.1, 1], 4 * (cols * row + x))
  assert.deepEqual(check(), [])
  const left = rows * cols * 4
  data[left + 2] = -0.4
  assert.deepEqual(check(), ['left'])
  data[left + 3] = 0
  assert.deepEqual(check(), [])
})

import assert from 'node:assert/strict'
import { balance, reorder } from './playback.mjs'

// Construct whole slices first so the reference never indexes into the tape.
function checkOrders(count, width, orders) {
  const slots = Array.from({ length: count }, (_, slot) =>
    Array.from({ length: width }, (_, i) => (slot % 2 ? -1 : 1) * (slot * width + i + 1)))
  const tape = Float32Array.from(slots.flat())
  const silence = new Array(width).fill(0)
  for (const order of orders) {
    const expected = order.flatMap(id => {
      if (id === 0) return silence
      const slot = slots[Math.abs(id) - 1]
      return id > 0 ? slot : [...slot].reverse()
    })
    assert.deepEqual([...reorder(tape, Object.freeze(order))], expected, `order ${order}`)
  }
  assert.deepEqual([...tape], slots.flat())
}

checkOrders(1, 3, [[-1], [0], [1]])

// All 9^4 signed four-slot orders, including duplicate reads and all mute.
const ids = Array.from({ length: 9 }, (_, i) => i - 4)
const pairs = ids.flatMap(a => ids.map(b => [a, b]))
checkOrders(4, 5, pairs.flatMap(a => pairs.map(b => [...a, ...b])))

// Rotate all 65 choices through every destination on the largest grid.
const choices = Array.from({ length: 65 }, (_, i) => i - 32)
const ring = [...choices, ...choices]
const rotations = choices.map((_, i) => ring.slice(i, i + 32))
for (const width of [1, 17]) checkOrders(32, width, rotations)

// Recover pan from the gain vector, including fixed and reversed ranges.
const limits = [-50, -17.5, 0, 31.25, 50]
for (const low of limits) {
  for (const high of limits) {
    for (let rows = 2; rows <= 21; rows++) {
      for (let row = 1; row <= rows; row++) {
        const [left, right] = balance(row, rows, low, high)
        const expected = ((rows - row) * high + (row - 1) * low) / (rows - 1)
        const pan = Math.atan2(right, left) * 200 / Math.PI - 50
        const label = `row ${row}/${rows}, range ${low} to ${high}`
        assert.ok(Math.abs(pan - expected) < 1e-12, label)
        assert.ok(Math.abs(Math.hypot(left, right) - Math.SQRT2) < 1e-12, label)
      }
    }
  }
}

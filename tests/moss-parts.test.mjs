import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { arcPoint, arcShare } from './packages/waterfall-core/src/ui/arc-slider'
      export { radioPlace } from './packages/waterfall-core/src/ui/radio-keys'
      export { balanceAt, balancePoint } from './packages/waterfall-core/src/ui/balance-pad'
      export { plateColor } from './packages/waterfall-core/src/ui/balance-crust'
      export { crust } from './packages/waterfall-core/src/ui/crust'
    `,
  },
  // The elements themselves need a browser. See moss-parts-device.mjs.
  banner: { js: 'const HTMLElement = class extends EventTarget {}, customElements = { define() {}, get() {} }' },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { arcPoint, arcShare, radioPlace, balanceAt, balancePoint, plateColor, crust } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

test('an arc reads the angle of the pointer, and holds its ends', () => {
  const top = { from: -50, to: 50 }, foot = { from: 230, to: 130 }
  for (const arc of [top, foot]) for (const share of [0, .25, .5, 1])
    assert.ok(Math.abs(arcShare(arc, ...arcPoint(arc.from + share * (arc.to - arc.from), 80)) - share) < 1e-9)
  // Past an end the nearer end counts, all the way around the ring.
  assert.equal(arcShare(top, ...arcPoint(90, 80)), 1)
  assert.equal(arcShare(top, ...arcPoint(-120, 80)), 0)
  assert.equal(arcShare(foot, ...arcPoint(300, 80)), 0)
  assert.equal(arcShare(foot, ...arcPoint(60, 80)), 1)
})

test('the arrow keys go around a radio group', () => {
  const to = (key, at, more) => radioPlace({ key, ...more }, at, 7)
  assert.deepEqual([to('ArrowRight', 2), to('ArrowDown', 6), to('ArrowLeft', 2), to('ArrowUp', 0), to('Home', 4), to('End', 4)], [3, 0, 1, 6, 0, 6])
  assert.deepEqual([to('Enter', 2), to('ArrowRight', 2, { ctrlKey: true })], [undefined, undefined])
})

test('one point of the diamond is two amounts', () => {
  assert.deepEqual([[0, 0], [1, 0], [0, 1], [1, 1]].map(([left, right]) => balancePoint({ left, right })), [[.5, 1], [0, .5], [1, .5], [.5, 0]])
  for (const left of [0, .3, 1]) for (const right of [0, .62, 1])
    assert.deepEqual(balanceAt(...balancePoint({ left, right })), { left, right })
  // The corners of the square lie outside. Each gives the nearest edge.
  assert.deepEqual(balanceAt(0, 0), { left: 1, right: .5 })
  assert.deepEqual(balanceAt(1, 1), { left: 0, right: .5 })
})

test('a crust is always the same, covers its place and leaves cracks', () => {
  const shape = { size: 5, seed: 'test' }, plates = crust(60, 40, shape)
  assert.deepEqual(plates, crust(60, 40, shape))
  assert.notDeepEqual(plates, crust(60, 40, { ...shape, seed: 'other' }))
  assert.ok(plates.every(({ path, tone, chance }) => /^M[\d. LQ-]+Z$/.test(path) && tone >= 0 && tone < 1 && chance >= 0 && chance < 1))
  // Any place has a plate within a few steps.
  for (let x = 0; x <= 60; x += 6) for (let y = 0; y <= 40; y += 5)
    assert.ok(plates.some(plate => Math.hypot(plate.x - x, plate.y - y) < 1.2 * shape.size), `nothing near ${x}, ${y}`)
  // Corners stay nearer to their own plate than half the way to the next.
  for (const { x, y, path } of plates) for (const [, cx, cy] of path.matchAll(/Q(-?[\d.]+) (-?[\d.]+)/g))
    for (const other of plates) {
      const apart = Math.hypot(other.x - x, other.y - y)
      if (apart) assert.ok(((cx - x) * (other.x - x) + (cy - y) * (other.y - y)) / apart < apart / 2 - .3)
    }
})

test('moss stands on the left of the diamond, lichen on the right, nothing at the foot', () => {
  const kinds = { left: 0, right: 0, bare: 0 }
  const count = (inside) => {
    const seen = { ...kinds }
    for (const plate of crust(100, 100, { size: 3.7, seed: 'balance' })) if (inside(plate)) {
      const color = plateColor(plate, ['left'], ['right'])
      seen[color in seen ? color : 'bare']++
    }
    return seen
  }
  const near = (x, y) => plate => Math.hypot(plate.x - x, plate.y - y) < 14
  const left = count(near(8, 50)), right = count(near(92, 50)), foot = count(near(50, 95)), top = count(near(50, 10))
  assert.ok(left.left > 5 * (left.right + left.bare), JSON.stringify(left))
  assert.ok(right.right > 5 * (right.left + right.bare), JSON.stringify(right))
  assert.ok(foot.bare > 5 * (foot.left + foot.right), JSON.stringify(foot))
  assert.ok(top.left > 5 && top.right > 5 && top.bare < 5, JSON.stringify(top))
})

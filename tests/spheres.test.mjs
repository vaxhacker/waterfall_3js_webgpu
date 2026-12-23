import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/ui/spheres-layout'
      export { StopSeats, cardAt } from './src/ui/stop-seats'
      export { suspension } from './src/sim/suspended'
      export { controls, defaults } from './src/sim/settings'
      export { instrumentFor, isOpaque } from './src/ui/instrument-catalog'
      export { searchPaths } from './src/ui/paths'`,
    resolveDir: '.', loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'text', '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const sizes = [[640, 756], [640, 572], [600, 640], [505, 700], [390, 700], [374, 640], [344, 560]]

test('the index prints every sphere setting once, under its eleven real groups', () => {
  assert.equal(m.spherePages.length, 11)
  assert.deepEqual(m.spherePages.map(page => page.fields.length), [7, 8, 6, 3, 6, 10, 8, 5, 10, 9, 7])
  const keys = m.spherePages.flatMap(page => page.fields)
  assert.equal(keys.length, 79)
  assert.deepEqual([...keys].sort(), Object.keys(m.suspension.controls).sort())
  for (const key of keys) {
    assert.equal(m.instrumentFor(key), 'spheres')
    assert.deepEqual(m.searchPaths(key), ['Apps › Spheres'])
    assert.ok(m.spherePages[m.pageOf(key)].fields.includes(key))
  }
  assert.equal(m.pageOf('flow'), -1)
  for (const key of m.counted) assert.equal(m.controls[key][3], 1)
})

test('a drag across the sleeve and back returns the same value', () => {
  for (const key of ['orbX', 'orbY', 'orbAcross', 'orbClear']) {
    const [, min, max, step] = m.controls[key]
    let last
    for (let i = 0; i <= 40; i++) {
      const value = min + (max - min) * i / 40, at = m.reach(key, value)
      assert.ok(Math.abs(m.unreach(key, at) - value) < step / 4, `${key} ${value}`)
      if (last !== undefined) assert.ok(key === 'orbX' || key === 'orbAcross' ? at > last : at < last)
      last = at
    }
  }
  assert.deepEqual(m.placeKeys({ ...m.defaults, orbAnchor: .5 }), ['orbX', 'orbY'])
  assert.deepEqual(m.placeKeys({ ...m.defaults, orbAnchor: 1 }), ['orbAcross', 'orbClear'])
})

test('the sleeve leaves room for its controls, and the frame holds still while the orbs move', () => {
  for (const [width, height] of sizes) {
    const at = m.sleeve(width, height), s = { ...m.defaults, orbCount: 5 }, frame = m.frameOf(s, at)
    assert.ok(at.spine + at.side < width - 20, `${width}`)
    assert.ok(height - at.side >= (at.phone ? 240 : 256), `${width} ${height}`)
    assert.deepEqual(m.frameOf({ ...s, orbStretch: 2, orbPulse: .4 }, at).scale, m.frameOf({ ...s, orbStretch: 1, orbPulse: .4 }, at).scale)
    assert.ok(frame.x > at.spine && frame.x < width && frame.y > 0 && frame.y < at.side)
    // The largest size still leaves the middle orb on the sleeve.
    const big = { ...s, orbRadius: 3.6, orbCount: 1 }
    assert.ok(3.6 * m.frameOf(big, at).scale < at.side * .5)
    assert.ok(3.6 * m.frameOf(big, at).scale > .82 * m.frameOf({ ...s, orbCount: 1 }, at).scale)
  }
})

test('stops keep off the orbs where there is room, and stay put while the orbs drift', () => {
  const seats = new m.StopSeats(), room = { left: 58, right: 640, bottom: 484, inset: 18, gap: 15 }, card = { width: 173, height: 46 }
  const orb = { x: 340, y: 230, r: 90, h: 90 }, neighbour = { x: 240, y: 330, r: 60, h: 60 }
  const seat = shift => seats.seat('centre', { ...orb, x: orb.x + shift }, [{ ...orb, x: orb.x + shift }, neighbour], [], room, card, {})
  const first = seat(0), box = m.cardAt(first.x, first.y, first.lean, card)
  for (const { x, y, r } of [orb, neighbour]) {
    assert.ok(Math.hypot(first.x - x, first.y - y) > r)
    assert.ok(Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y) > r)
  }
  for (let shift = 1; shift < 8; shift++) {
    const next = seat(shift)
    assert.equal(next.lean, first.lean)
    assert.ok(Math.abs(next.x - first.x - shift) < 1e-9)
  }
})

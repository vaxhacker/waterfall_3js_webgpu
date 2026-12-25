import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/interface/water/spheres/spheres-layout'
      export { StopSeats, cardAt } from './src/interface/water/spheres/stop-seats'
      export { suspension, SuspendedField } from './src/simulation/water/spheres/suspended'
      export { controls, defaults } from './src/simulation/settings/settings'
      export { instrumentFor, isOpaque } from './src/interface/apps/instrument-catalog'
      export { searchPaths } from './src/interface/settings/paths'`,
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

test('the sleeve leaves room for its controls', () => {
  for (const [width, height] of sizes) {
    const at = m.sleeve(width, height)
    assert.ok(at.spine + at.side < width - 20, `${width}`)
    assert.ok(height - at.side >= (at.phone ? 240 : 256), `${width} ${height}`)
  }
})

test('every orb is in full on the sleeve, wherever the group is and whatever its shape', () => {
  const field = new m.SuspendedField()
  const groups = [
    {}, { orbCount: 1 }, { orbCount: 1, orbRadius: 3.6 }, { orbCount: 12, orbSatellites: 24 }, { orbX: -12, orbY: 12 },
    { orbCount: 4, orbStretch: 2.5, orbSpread: .1 }, { orbCount: 7, orbLead: 0, orbSeed: 88, orbDrift: 1, orbPulse: .3 },
    { orbAnchor: 1 }, { orbAnchor: 2, riverEnabled: true, orbAlong: 7 }, { orbCount: 5, orbOrbit: .2 },
  ]
  for (const patch of groups) for (const [width, height] of sizes) for (const time of [0, 9.3, 41]) {
    const s = { ...m.defaults, orbCount: 5, orbElastic: 0, ...patch }, at = m.sleeve(width, height), frame = m.frameOf(s, at, time)
    field.update(s, time, true)
    for (let i = 0; i < s.orbCount; i++) {
      const { x, y, r, h } = m.spotOf(field, i, s, 0, frame), say = `${JSON.stringify(patch)} ${width} at ${time}: ${[x, y, r, h].map(Math.round)}`
      assert.ok(x - r > at.spine && x + r < width && y - h > 0 && y + h < at.side, say)
    }
  }
})

test('the frame rests while the orbs drift, and eases to a new group without overshoot', () => {
  const at = m.sleeve(640, 756), s = { ...m.defaults, orbCount: 5, orbOrbit: 0, orbDrift: 1, orbPulse: .3, orbElastic: .5 }
  assert.deepEqual(m.frameOf(s, at, 0), m.frameOf(s, at, 17))
  const to = m.frameOf({ ...s, orbCount: 1 }, at)
  let frame = m.frameOf(s, at), looks = 0
  for (; frame !== to && looks < 200; looks++) {
    const next = m.ease(frame, to, -Math.expm1(-.033 / .28))
    for (const key of ['x', 'y', 'scale']) assert.ok(Math.abs(to[key] - next[key]) <= Math.abs(to[key] - frame[key]))
    frame = next
  }
  assert.ok(looks > 20 && looks < 90, `${looks} looks`)
  const moved = m.nudge(to, s, { ...s, orbX: 2 }, at)
  assert.ok(moved.x > to.x && moved.y === to.y)
  assert.equal(m.nudge(to, s, { ...s, orbAnchor: 1, orbX: 2 }, at), to)
})

test('a dragged group stays where it was put, and stops at the edge of the sleeve', () => {
  for (const [width, height] of sizes) {
    const at = m.sleeve(width, height), s = { ...m.defaults, orbCount: 3, orbSpread: .1, orbRadius: .5 }, middle = m.frameOf(s, at)
    const after = (now, frame = middle, was = s) => { const held = m.nudge(frame, was, now, at); return [held, m.frameOf(now, at, 0, 0, held.aside)] }
    const near = { ...s, orbX: .5, orbY: 3 }, [held, put] = after(near)
    for (const key of ['x', 'y', 'scale']) assert.ok(Math.abs(put[key] - held[key]) < .01, `${width} ${key} ${put[key]} vs ${held[key]}`)
    assert.ok(put.x > middle.x && put.y < middle.y)
    // One other setting leaves it there. A new scene's group is centered.
    assert.deepEqual(after({ ...near, orbMirror: .3 }, put, near)[1].aside, put.aside)
    const scene = { ...near, orbMirror: .3, orbPulse: .2, orbX: 1 }
    assert.deepEqual(after(scene, put, near)[1], m.frameOf(scene, at))
    // Pulled past an edge, it touches that edge and keeps its other place.
    const far = m.frameOf(s, at, 0, 0, { x: 9 * at.side, y: -5 }), further = m.frameOf(s, at, 0, 0, { x: 99 * at.side, y: -5 })
    assert.deepEqual(far, further)
    assert.ok(far.x > put.x && far.aside.y === -5, `${width}`)
    assert.ok(m.frameOf(s, at, 0, 0, { x: -9 * at.side, y: 0 }).x < middle.x)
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

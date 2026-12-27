import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fallProfile } from './fall-profile.mjs'

function observe(fill, area = [0, 0, 1, 1], lean = 0, tilt = 0) {
  const profile = fallProfile(20, 10, area, lean, tilt)
  // Reuse one buffer, just as we do when reading frames back from the GPU.
  const pixels = new Uint8Array(20 * 10 * 4)
  for (let t = 0; t < 4; t++) {
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 20; x++) {
        const i = 4 * (y * 20 + x)
        pixels.fill(fill(x, y, t), i, i + 3)
        pixels[i + 3] = 255
      }
    }
    profile.sample(pixels)
  }
  return profile.report()
}

test('fall review separates hanging stripes from a horizontal lake seam', () => {
  const curtain = observe((x) => x % 2 * 180)
  const lake = observe((x, y) => y < 5 ? 0 : 180)
  assert.equal(curtain.motion, 0)
  assert.equal(curtain.mean, 90)
  assert.equal(curtain.columnRms, 72)
  assert.equal(curtain.rowRms, 0)
  assert.equal(lake.columnRms, 0)
  assert.equal(lake.rowRms, 30)
})

test('a moving pattern has detail without leaving stripes in the average', () => {
  const moving = observe((x, y, t) => (x + t) % 2 * 180)
  assert.equal(moving.mean, 90)
  assert.equal(moving.motion, 180)
  assert.equal(moving.columnRms, 0)
  assert.equal(moving.rowRms, 0)
  const slope = observe((x, y) => x * 4 + y)
  assert.equal(slope.columnDip, 0)
  assert.equal(slope.rowDip, 0)
  assert.equal(slope.columnRms, 0)
  assert.equal(slope.rowRms, 0)
})

test('crop excludes the bank while full-frame comparison still catches it in a single frame', () => {
  const box = [.25, .2, .75, .8]
  const a = observe(() => 60, box)
  const b = observe((x, y, t) => x === 4 && t === 1 ? 180 : 60, box)
  assert.deepEqual(b.box, [5, 2, 15, 8])
  assert.equal(b.mean, a.mean)
  assert.equal(b.motion, 0)
  assert.notEqual(a.sequence, b.sequence)
  assert.equal(a.sequence, observe(() => 60).sequence)
})

test('a missing sample, wrong size or invalid crop cannot give a clean report', () => {
  for (const box of [[], [0, 0, 9, 1], [NaN, 0, 1, 1], [.5, .1, .6, .9], [0, .6, 1, .3]]) {
    assert.throws(() => fallProfile(20, 10, box))
  }
  const p = fallProfile(20, 10, [0, 0, 1, 1])
  assert.throws(() => p.sample(new Uint8Array(799)))
  p.sample(new Uint8Array(800))
  assert.throws(() => p.report())
})

test('a thin diagonal slit is visible when the crop follows the fall', () => {
  for (const sign of [1, -1]) {
    const start = sign === 1 ? 0 : 10
    const box = [start / 20, 0, (start + 10) / 20, 1]
    const gap = (x, y) => x === start + 5 + sign * y ? 20 : 170
    const along = observe(gap, box, sign * .45)
    const upright = observe(gap, box)
    assert.equal(along.shiftX, sign * 9)
    assert.equal(along.columnDip, 150)
    assert.ok(upright.columnDip < 20)
    assert.equal(along.rowDip, 0)
    assert.equal(along.motion, 0)
    assert.equal(along.sequence, upright.sequence)
  }
  assert.equal(observe((x, y) => y === 4 ? 10 : 225).rowDip, 215)
})

test('a leaning crop may touch either frame edge but cannot wrap around', () => {
  const area = [.25, .2, .75, .8]
  for (const lean of [-.25, .25]) {
    const edge = lean > 0 ? 19 : 0
    const report = observe((x, y) => y === 7 && x === edge ? 120 : 0, area, lean)
    assert.equal(report.mean, 2)
  }
  for (const lean of [NaN, Infinity, -.28, .28]) assert.throws(() => fallProfile(20, 10, area, lean))
})

test('a sloping waterline leaves a deep trough in the tilted row profile', () => {
  for (const sign of [1, -1]) {
    const start = sign > 0 ? 0 : 5
    const area = [0, start / 10, 1, (start + 5) / 10]
    const seam = (x, y) => y === start + 2 + Math.round(sign * 5 * x / 19) ? 20 : 170
    const aligned = observe(seam, area, 0, sign * .5)
    const level = observe(seam, area)
    assert.equal(aligned.shiftY, sign * 5)
    assert.equal(aligned.rowDip, 150)
    assert.ok(level.rowDip < 45)
    assert.equal(aligned.columnDip, 0)
    assert.equal(aligned.motion, 0)
    assert.equal(aligned.sequence, level.sequence)
  }
})

test('a tilted crop stops exactly at the top or bottom and accepts only one direction', () => {
  const area = [.25, .2, .75, .8]
  for (const tilt of [-.2, .2]) {
    const edge = tilt > 0 ? 9 : 0
    const report = observe((x, y) => x === 14 && y === edge ? 120 : 0, area, 0, tilt)
    assert.equal(report.mean, 2)
  }
  for (const tilt of [NaN, Infinity, -.26, .26]) assert.throws(() => fallProfile(20, 10, area, 0, tilt))
  assert.throws(() => fallProfile(20, 10, area, .1, -.1), /one at a time/)
})

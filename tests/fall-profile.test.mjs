import assert from 'node:assert/strict'
import { test } from 'node:test'
import { crestIndices, crestStudy, crestView } from './crest-motion.mjs'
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
  assert.equal(curtain.minDetail, 180)
  assert.equal(lake.minDetail, 0)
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

test('the crest check follows both scene names and rejects a different framing', () => {
  const scenes = ['Other', 'Carmine Returns', 'Hidden Sanctuary'].map(name => ({ name }))
  assert.deepEqual(crestIndices(scenes), [2, 1])
  assert.throws(() => crestIndices(scenes.slice(1, 2)), /Hidden Sanctuary/)
  assert.throws(() => crestIndices(scenes.slice(2)), /Carmine Returns/)
  assert.throws(() => crestStudy('Other', 960, 540), /Unknown crest/)
  assert.throws(() => crestView(960, 600), /960/)
  assert.throws(() => crestView(384, 540), /832/)
})

test('a narrow hanging groove at the lip can escape the middle of the fall', () => {
  const crest = crestStudy('Hidden Sanctuary', 960, 540)
  const middle = fallProfile(960, 540, [.38, .32, .59, .63])
  const pixels = new Uint8Array(960 * 540 * 4)
  for (let frame = 0; frame < 2; frame++) {
    pixels.fill(160 + 10 * frame)
    for (let y = 82; y < 102; y++) pixels.fill(45, 4 * (960 * y + 424), 4 * (960 * y + 425))
    crest.sample(pixels)
    middle.sample(pixels)
  }
  const { roll, upper } = crest.report()
  const body = middle.report()
  assert.equal(roll.sequence, body.sequence)
  assert.equal(upper.sequence, body.sequence)
  assert.equal(body.columnDip, 0)
  assert.ok(roll.columnDip > upper.columnDip && upper.columnDip > 18)
  assert.ok(roll.motion > 9)
})

test('both portrait measurements follow the correct slope and sample the same frames', () => {
  for (const [name, shift, bounds] of [
    ['Hidden Sanctuary', 7, [50, 131, 296, 262]],
    ['Carmine Returns', 21, [61, 316, 257, 495]],
  ]) {
    const study = crestStudy(name, 384, 832)
    const pixels = new Uint8Array(384 * 832 * 4)
    study.sample(pixels.fill(180))
    study.sample(pixels.fill(190))
    const { roll, upper } = study.report()
    assert.deepEqual(upper.box, bounds)
    assert.equal(upper.shiftX, shift)
    assert.equal(roll.shiftX, 0)
    assert.equal(roll.sequence, upper.sequence)
    assert.equal(upper.motion, 10)
  }
})

test('the weakest frame preserves horizontal detail even when other frames have texture', () => {
  const oneFlat = observe((x, y, t) => t === 2 ? 175 : 135 + (x % 2) * 80)
  assert.equal(oneFlat.minDetail, 0)
  const changing = observe((x, y, t) => (x % 2) * (10 - t))
  assert.equal(changing.minDetail, 7)
})

const hiddenCamera = {
  time: 41 / 30,
  eye: [-2.64258, 2.82501, 11.91146],
  look: [.15607, -.06802, -.9854],
  up: [.01064, .99768, -.06718],
  projection: [1.32517, 2.35585, 0, 0],
}

test('a featureless pulsing image can match brightness and motion at the lip', () => {
  const study = crestStudy('Hidden Sanctuary', 960, 540)
  const pixels = new Uint8Array(960 * 540 * 4)
  for (let i = 0; i < 36; i++) study.sample(pixels.fill(i % 2 ? 182 : 173))
  const crest = study.report()
  const picture = { crest, bands: { sequence: crest.roll.sequence } }
  assert.equal(crest.roll.motion, 9)
  assert.equal(crest.roll.mean, 177.5)
  const errors = study.check({ ...hiddenCamera, picture })
  assert.equal(errors.length, 2)
  assert.match(errors[0], /roll horizontal detail/)
  assert.match(errors[1], /upper horizontal detail/)
})

test('the crest check rejects a frozen, washed out, overactive or misframed replacement', () => {
  const study = crestStudy('Hidden Sanctuary', 960, 540)
  const sample = { frames: 36, sequence: 'same', columnRms: 4, columnDip: 12, mean: 178, motion: 9, minDetail: 3 }
  const shot = {
    ...hiddenCamera,
    picture: { bands: { sequence: 'same' }, crest: { roll: sample, upper: sample } },
  }
  assert.deepEqual(study.check(shot), [])
  for (const region of ['roll', 'upper']) {
    for (const change of [
      { columnRms: 7 }, { columnDip: 27 }, { motion: 0 }, { motion: 20 }, { mean: 220 }, { mean: 120 },
      { frames: 35 }, { sequence: 'different' }, { motion: NaN }, { minDetail: 1.9 },
    ]) {
      const bad = structuredClone(shot)
      bad.picture.crest[region] = { ...sample, ...change }
      const errors = study.check(bad)
      assert.equal(errors.length, 1)
      assert.ok(errors[0].includes(region))
    }
  }
  assert.match(study.check({ ...shot, eye: [0, 0, 0] })[0], /eye changed/)
  assert.match(study.check({ ...shot, look: [] })[0], /look changed/)
  assert.match(study.check({ ...shot, up: [0, 1, 0] })[0], /up changed/)
  for (const projection of [[1.31, 2.34, 0, 0], [1.32517, 2.35585, .1, 0], undefined]) {
    assert.match(study.check({ ...shot, projection })[0], /projection changed/)
  }
  assert.match(study.check({ ...shot, time: 1 })[0], /simulation time/)
})

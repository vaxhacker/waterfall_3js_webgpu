import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { curtainStudy } from './curtain-detector.mjs'

const width = 80, height = 96, frames = 24
const strip = (left, right) => [
  { x: left, y: 0 }, { x: right, y: 0 }, { x: right, y: height }, { x: left, y: height },
]
const sheet = {
  slot: 0, x0: 0, y0: 0, x1: width, y1: height, down: { x: 0, y: 1 },
  lipVisible: true, impactVisible: true, polygons: [strip(0, width)],
}

// Add repeatable, independently moving grain, even to the negative controls.
function scan(pixel, regions = [sheet], grain = 12) {
  const study = curtainStudy(width, height, frames)
  const luma = new Uint8Array(width * height)
  let seed = 17
  for (let t = 0; t < frames; t++) {
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const noise = grain * (seed / 0x80000000 - 1)
      luma[y * width + x] = Math.round(pixel(x, y, t) + noise)
    }
    study.sampleLuma(luma)
  }
  return study.report({ regions, reason: null })
}

const centres = [21, 57]
const band = (x, size = 5) => centres.some(c => Math.abs(x - c) < size / 2)
const dark = x => band(x) ? 50 : 130

for (const [kind, level] of [['groove', 50], ['ridge', 210]]) {
  for (const size of [1, 5, 13]) {
    test(`two persistent ${size}px ${kind}s are located separately on moving water`, () => {
      const result = scan(x => band(x, size) ? level : 130)
      assert.equal(result.status, 'review')
      for (const c of centres) {
        assert.ok(result.streams[0].lines.some(line => line.kind === kind && line.length > height / 2 &&
          [line.from, line.to].every(([x]) => Math.abs(x - c) < size / 2)), `missing ${kind} near x=${c}`)
      }
    })
  }
}

for (const [name, pixel] of [
  ['ordinary grain', () => 130],
  ['smooth gradient', x => 35 + 2 * x],
  ['one interface edge', x => x < 40 ? 55 : 190],
  ['moving streaks', (x, _y, t) => dark((x + 3 * t) % width)],
  ['travelling waves', (x, y, t) => 130 + 65 * Math.sin(.41 * x + .27 * y + .8 * t)],
  ['early crest only', (x, y, t) => y < 24 && t < frames / 3 ? dark(x) : 130],
  ['reversing contrast', (x, _y, t) => t < frames / 2 ? dark(x) : 260 - dark(x)],
]) {
  test(`${name} leaves measurable motion without a persistent fold`, () => {
    assert.equal(scan(pixel).status, 'quiet')
  })
}

test('a still image and global exposure flicker do not establish moving water', () => {
  for (const [gain, lift] of [[1, 0], [1, 20], [.5, 0], [2, 10]]) {
    const result = scan((x, _y, t) => t % 2 ? dark(x) : Math.min(255, gain * dark(x) + lift), [sheet], 0)
    assert.equal(result.status, 'unresolved')
    assert.equal(result.streams[0].measured, false)
    assert.deepEqual(result.streams[0].lines, [])
  }
})

test('fold evidence belongs to the wet stream only, even inside overlapping bounds', () => {
  const side = { ...sheet, slot: 2, polygons: [strip(32, 46)] }
  const result = scan(dark, [side, sheet])
  assert.equal(result.status, 'review')
  assert.equal(result.streams[0].measured, true)
  assert.equal(result.streams[0].score, 0)
  assert.equal(result.streams[1].score, result.score)
  assert.equal(result.streams[1].slot, sheet.slot)
})

test('shoulders on opposite sides of a real opening cannot form a groove', () => {
  const split = { ...sheet, polygons: [strip(0, 39), strip(41, width)] }
  const banks = x => x >= 36 && x < 44 ? 45 : 145
  assert.equal(scan(banks).status, 'review')
  assert.equal(scan(banks, [split]).status, 'quiet')
})

for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
  test(`a stable short crest follows the projected drop (${dx}, ${dy})`, () => {
    const region = { ...sheet, down: { x: dx, y: dy } }
    const depth = (x, y) => dx ? dx > 0 ? x : width - 1 - x : dy > 0 ? y : height - 1 - y
    const crest = (x, y) => depth(x, y) < 22 ? dark(dx ? y : x) : 130
    const result = scan(crest, [region])
    assert.equal(result.status, 'review')
    const [line] = result.streams[0].lines
    assert.equal(line.kind, 'groove')
    assert.equal(line.zone, 'crest')
    assert.ok(depth(...line.from) < 6 && depth(...line.to) > 14)
    assert.ok([line.from, line.to].every(([x, y]) => band(dx ? y : x)))
  })
}

test('a tilted track is followed through the body when the crest is cropped', () => {
  const region = { ...sheet, lipVisible: false, down: { x: 1 / Math.sqrt(10), y: 3 / Math.sqrt(10) } }
  const across = (x, y) => x - Math.round(y / 3)
  const result = scan((x, y) => across(x, y) === 22 ? 45 : 135, [region])
  assert.equal(result.status, 'review')
  const [track] = result.streams[0].lines
  assert.equal(track.zone, 'body')
  assert.ok(track.length > height / 2)
  assert.equal(across(...track.from), 22)
  assert.equal(across(...track.to), 22)
})

test('short frames, incomplete sequences and extra frames are rejected', () => {
  const study = curtainStudy(3, 2, frames)
  assert.throws(() => study.sample(new Uint8Array(23)))
  assert.throws(() => study.sampleLuma(new Uint8Array(5)))
  const frame = new Uint8Array(6)
  for (let i = 1; i < frames; i++) study.sampleLuma(frame)
  assert.throws(() => study.report({ regions: [] }), /Incomplete/)
  study.sampleLuma(frame)
  assert.throws(() => study.sampleLuma(frame))
  assert.equal(study.report({ regions: [], reason: 'no-flow' }).status, 'no-flow')
})

test('RGBA and luma agree on ordered evidence, including every individual frame', () => {
  const samples = Array.from({ length: 11 }, (_, t) => Uint8Array.of(t * 20, 54, 182, 19))
  const rgba = curtainStudy(2, 2, samples.length)
  for (const [gray] of samples) {
    rgba.sample(Uint8Array.of(gray, gray, gray, 255, 255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255))
  }
  const view = { regions: [], reason: 'out-of-view' }
  const evidence = pixels => {
    const study = curtainStudy(2, 2, pixels.length)
    for (const frame of pixels) study.sampleLuma(frame)
    return study.report(view)
  }
  const expected = createHash('sha256').update(Buffer.concat(samples)).digest('hex')
  const report = rgba.report(view)
  assert.equal(report.frames, samples.length)
  assert.equal(report.luma, expected)
  assert.deepEqual(evidence(samples), report)
  assert.notEqual(evidence([...samples].reverse()).luma, expected)
  for (const [i, frame] of samples.entries()) {
    const replacement = frame.slice()
    replacement[0]++
    assert.notEqual(evidence(samples.with(i, replacement)).luma, expected)
  }
})

test('an authored opening is separate from the score, and a bank is not a jet gap', () => {
  const split = { ...sheet, divided: true, polygons: [strip(0, 39), strip(41, width)] }
  const pixel = x => x >= 36 && x < 44 ? 45 : 145
  const result = scan(pixel, [split])
  assert.equal(result.status, 'quiet')
  assert.ok(result.streams[0].openings.some(line => line.gapShare === 1 && line.kind === 'groove'))
  const bank = { ...sheet, divided: true, polygons: [strip(0, 45)] }
  assert.deepEqual(scan(pixel, [bank]).streams[0].openings, [])
})

test('a long window spanning the lip cannot label later contrast as a crest defect', () => {
  const result = scan((x, y) => y < height / 3 ? 130 : dark(x))
  assert.equal(result.status, 'review')
  assert.ok(result.streams[0].lines.every(l => l.zone === 'body'))
})

test('a uniform opening below a dark groove cannot borrow contrast from that groove', () => {
  const top = strip(0, width).map(p => ({ ...p, y: Math.min(68, p.y) }))
  const split = { ...sheet, divided: true, polygons: [top, strip(0, 39), strip(41, width)] }
  const result = scan((x, y) => y < 68 && x >= 36 && x < 44 ? 45 : 145, [split], 5)
  assert.equal(result.status, 'review')
  assert.deepEqual(result.streams[0].openings, [])
})

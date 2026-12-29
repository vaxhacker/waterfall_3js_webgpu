import assert from 'node:assert/strict'

// Each drag begins in the middle of its track. Overshoot both ends to
// exercise pointer capture, then release at an interior value. Reverse the
// order and change the release point on alternate visits to the same track.
export const sliders = [
  'flow',
  'spray',
  'wind',
  'gravity',
  'foam',
  'impactMist',
  'temperature',
  'reflection',
  'rayFocus',
  'stainTannin',
  'stainSilt',
  'fov',
  'exposure',
  'bloom',
  'sun',
  'sunlight',
  'sunColumns',
  'mossCover',
  'riverWidth',
  'orbCount',
]

// Rock slope enables the slope and course sliders. Leave it at an interior
// value before moving any of them.
export const slideSliders = [
  'slideRun',
  'slideSteps',
  'slideLedge',
  'slideGather',
  'slideRound',
  'slideCut',
  'slideBulge',
  'slideBeds',
  'slideDrop',
  'slideBend',
  'slideFinish',
  'slideSplit',
]

// Switch between ordinary settings and paced terrain edits. Keep the
// terrain controls in order so Rock slope enables the remaining controls.
export function burstOrder(round) {
  const quick = ['flow', 'spray', 'gravity', 'reflection', 'exposure', 'bloom', 'wind', 'sunlight']
  return round % 2 ? [...quick, ...slideSliders] : [...slideSliders, ...quick]
}

export function checkedInput({ key, round, inputs, tunes, min, max, pressed, released }) {
  assert.ok(released > pressed, `Lost the ${key} gesture`)
  assert.ok(inputs.length > 8, `Too few trusted changes to ${key}`)
  assert.equal(tunes.length, inputs.length, `Expected a tune for every change to ${key}`)
  assert.equal(Math.min(...inputs), min, `Did not reach the minimum for ${key}`)
  assert.equal(Math.max(...inputs), max, `Did not reach the maximum for ${key}`)
  return { key, round, inputs, tunes, changes: inputs.length, value: tunes.at(-1) }
}

// The first matching draw must be followed by eleven more matching
// draws. Count the edits that overlapped a later press separately.
export function burstSummary(batch, actual, rounds) {
  const results = batch.drags.map(checkedInput)
  const expected = Object.fromEntries(results.map(drag => [drag.key, drag.value]))
  const sequence = Array.from({ length: rounds }, (_, i) => burstOrder(i).map(key => [i, key])).flat()
  assert.deepEqual(
    results.map(drag => [drag.round, drag.key]),
    sequence,
    'Incomplete burst',
  )
  assert.deepEqual(actual, expected, 'An edit was lost')
  assert.deepEqual(batch.seen, expected, 'Stale settings in the final draw')
  assert.equal(batch.settled, 12)
  assert.ok(batch.moved, 'The picture stayed frozen after the last release')
  const elapsed = batch.released - batch.pressed
  assert.ok(elapsed > 0 && batch.done >= batch.first && batch.first >= batch.released, 'Invalid burst timing')
  const trustedChanges = results.reduce((n, r) => n + r.changes, 0)
  const summary = {
    drags: results.length,
    trustedChanges,
    changesPerSecond: Number(((trustedChanges * 1000) / elapsed).toFixed(2)),
    pendingAtNextPress: batch.pendingAtNextPress,
    catchupMs: Math.round(batch.first - batch.released),
    gpuDoneMs: Math.round(batch.done - batch.released),
    frameGapsMs: sampleTimes(batch.gaps),
  }
  return { results, summary }
}

export function dragPath(round) {
  const path = [
    0, 1, 0, 1, 0.03, 0.97, 0.31, 0.64, 0.16, 0.81, 1, 0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25, 0, 1, 0, 1,
    0.37,
  ]
  return round % 2 ? path.map(value => 1 - value) : path
}

// Drive several sliders on the same draw, one event apart. Quantize using
// the simulator's own bounds and steps, including negative ranges.
function* sweep(controls, keys, round) {
  const path = dragPath(round)
  for (let frame = 0; frame < path.length; frame++) {
    const patch = {}
    for (const [index, key] of keys.entries()) {
      const [, low, high, step] = controls[key]
      const value = path[(frame + index) % path.length]
      const tick = Math.round((value * (high - low)) / step)
      patch[key] = Math.max(low, Math.min(high, Number((low + tick * step).toFixed(6))))
    }
    yield patch
  }
}

export function* edits(controls, round) {
  const groups = []
  for (let i = 0; i < sliders.length; i += 4) groups.push(sliders.slice(i, i + 4))
  for (const group of [...groups, sliders]) {
    for (const patch of sweep(controls, group, round))
      yield { patch, phase: group === sliders ? 'all' : group[0] }
  }
}

// Sweep every dimension of the rock, taking it out of the scene and
// bringing it back while the water is running. End with a free fall.
export function* slideEdits(controls) {
  yield { phase: 'cut', patch: { slideRun: 0 } }
  for (const round of [0, 1]) {
    for (const patch of sweep(controls, slideSliders, round)) yield { phase: 'slide', patch }
    yield { phase: 'redraw', patch: {} }
  }
  yield { phase: 'slide', patch: { slideRun: 0 } }
}

// Keep motion separate from the latency of accepting a new shape.
// The last timestamp is the first draw of the released setting.
export function drawIntervals({ pressed, released, times, first }) {
  assert.equal(times.at(-1), first)
  const gap = times.map((time, i) => time - (times[i - 1] ?? pressed))
  const draws = times.filter(time => time < released).length
  return {
    draws,
    waitingDraws: times.length - draws - 1,
    maxGapMs: Math.round(Math.max(...gap)),
  }
}

// Keep the two builds in frame order. The median averages the middle
// samples for an even count. Use the nearest rank for the 95th percentile.
export function sampleTimes(samples) {
  if (!samples.length) return
  assert.ok(samples.every(Number.isFinite), 'Missing timing sample')
  const ordered = samples.toSorted((a, b) => a - b)
  const n = ordered.length
  const median = (ordered[Math.floor((n - 1) / 2)] + ordered[Math.floor(n / 2)]) / 2
  return { median, p95: ordered[Math.ceil(n * 0.95) - 1], worst: ordered[n - 1] }
}

export function timings(drags) {
  if (!drags.length) return
  const series = key => sampleTimes(drags.map(drag => drag[key]))
  const slowest = drags.reduce((a, b) => (b.maxGapMs > a.maxGapMs ? b : a))
  return {
    count: drags.length,
    releaseMs: series('releaseMs'),
    gpuDoneMs: series('gpuDoneMs'),
    maxGapMs: series('maxGapMs'),
    maxRenderMs: series('maxRenderMs'),
    maxTerrainMs: series('maxTerrainMs'),
    slowest: { key: slowest.key, round: slowest.round },
  }
}

// A fixed-scale run must present every observed draw at the requested
// scale. In the default run keep the histogram and let Auto fit work.
export function checkScale({ scales, reconstructed }, renderScale) {
  if (renderScale === undefined) return
  const count = scales[renderScale]
  assert.ok(count > 0 && Object.keys(scales).length === 1, `Expected only ${renderScale}% draws`)
  assert.equal(reconstructed, renderScale < 100 ? count : 0, 'Unexpected reconstruction count')
}

// A shared release point can hide a missed event halfway through a drag.
// Compare the raw track values and the settings emitted by the UI separately.
// A logarithmic control has different units for these two sequences.
export function checkReplay(before, after) {
  for (const key of ['scene', 'adapter', 'architecture', 'fallback'])
    assert.equal(after.start[key], before.start[key], `Different ${key} across the two runs`)
  assert.deepEqual(after.start.limits, before.start.limits, 'Different device limits across the two runs')
  assert.equal(after.results.length, before.results.length, 'Different number of gestures')
  for (const [index, expected] of before.results.entries()) {
    const actual = after.results[index]
    const where = ` on ${expected.key}, round ${expected.round}`
    for (const key of ['key', 'round', 'inputs', 'tunes', 'value'])
      assert.deepEqual(actual[key], expected[key], `Different ${key}${where}`)
  }
}

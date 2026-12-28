import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'
import {
  captureTextures,
  compareBuffers,
  comparePixels,
  compareTextures,
  drawPair,
  waitForLooks,
} from './render-comparison.mjs'
import {
  burstOrder,
  burstSummary,
  checkReplay,
  checkScale,
  dragPath,
  drawIntervals,
  edits,
  sampleTimes,
  slideEdits,
  slideSliders,
  sliders,
  timings,
} from './slider-path.mjs'

test('slider stress visits the full range and releases inside it in both directions', () => {
  for (const round of [0, 1]) {
    const path = dragPath(round)
    assert.ok(path.at(-1) > 0 && path.at(-1) < 1)
    const frames = [...edits(m.controls, round)]
    assert.deepEqual(frames, [...edits(m.controls, round)])
    assert.equal(frames.filter(frame => frame.phase === 'all').length, path.length)
    for (const key of sliders) {
      const [, min, max, step] = m.controls[key]
      const values = frames.map(({ patch }) => patch[key]).filter(v => v !== undefined)
      assert.equal(values.length, 2 * path.length, key)
      assert.equal(Math.min(...values), min, key)
      assert.equal(Math.max(...values), max, key)
      for (const value of values) {
        const count = (value - min) / step
        assert.ok(Math.abs(count - Math.round(count)) < 1e-8, key)
      }
    }
  }
  assert.notEqual(dragPath(0).at(-1), dragPath(1).at(-1))
})

test('slide stress rebuilds every dimension and returns to free fall', () => {
  const frames = [...slideEdits(m.controls)]
  assert.equal(frames[0].patch.slideRun, 0)
  assert.equal(frames.at(-1).patch.slideRun, 0)
  assert.equal(frames.filter(frame => frame.phase === 'redraw').length, 2)
  for (const key of m.slideKeys) {
    const [, low, high] = m.controls[key]
    const values = frames.map(({ patch }) => patch[key]).filter(value => value !== undefined)
    assert.equal(Math.min(...values), low, key)
    assert.equal(Math.max(...values), high, key)
  }
})

test('a burst reverses groups and keeps every terrain control after Rock slope', () => {
  const first = burstOrder(0),
    second = burstOrder(1)
  const n = m.slideKeys.length
  assert.equal(new Set(first).size, n + 8)
  assert.deepEqual(first.slice(n), ['flow', 'spray', 'gravity', 'reflection', 'exposure', 'bloom', 'wind', 'sunlight'])
  assert.equal(first[0], 'slideRun')
  assert.deepEqual(new Set(first.slice(0, n)), new Set(m.slideKeys))
  assert.deepEqual(first.slice(0, n), slideSliders)
  assert.deepEqual(second, [...first.slice(n), ...slideSliders])
  assert.deepEqual(burstOrder(2), first)
})

test('a burst checks the last edit to every slider and the full gesture history', () => {
  const drags = [0, 1].flatMap(round =>
    burstOrder(round).map(key => ({
      key,
      round,
      inputs: dragPath(round),
      tunes: dragPath(round).map(v => v * 10),
      min: 0,
      max: 1,
      pressed: 5,
      released: 6,
    })),
  )
  const seen = Object.fromEntries(drags.map(d => [d.key, d.tunes.at(-1)]))
  const batch = {
    drags,
    seen,
    moved: true,
    settled: 12,
    pendingAtNextPress: 3,
    gaps: [12, 15, 60],
    pressed: 5,
    released: 1005,
    first: 1095,
    done: 1108,
  }
  const { results, summary } = burstSummary(batch, seen, 2)
  const gestures = 2 * (m.slideKeys.length + 8)
  assert.equal(results.length, gestures)
  assert.equal(summary.catchupMs, 90)
  assert.equal(summary.gpuDoneMs, 103)
  assert.equal(summary.trustedChanges, gestures * dragPath(0).length)
  assert.equal(summary.pendingAtNextPress, 3)
  assert.equal(summary.frameGapsMs.worst, 60)
  const stale = { ...seen, flow: results.find(r => r.key === 'flow').value }
  assert.throws(() => burstSummary(batch, stale, 2), /edit was lost/)
  assert.throws(() => burstSummary({ ...batch, seen: stale }, seen, 2), /Stale settings/)
  assert.throws(() => burstSummary({ ...batch, moved: false }, seen, 2), /stayed frozen/)
  assert.throws(() => burstSummary({ ...batch, drags: drags.slice(1) }, seen, 2), /Incomplete burst/)
  drags[0].tunes.pop()
  assert.throws(() => burstSummary(batch, seen, 2), /Expected a tune/)
})

test('a paced rebuild waits for the final shape while the renderer keeps drawing', () => {
  const gesture = { pressed: 0, released: 15, first: 65, times: [8, 14, 22, 35, 45, 55, 65] }
  assert.deepEqual(drawIntervals(gesture), { draws: 2, waitingDraws: 4, maxGapMs: 13 })
  assert.deepEqual(drawIntervals({ ...gesture, times: [8, 14, 65] }), {
    draws: 2,
    waitingDraws: 0,
    maxGapMs: 51,
  })
})

test('timings preserve frame order and distinguish a missing GPU timer from a zero interval', () => {
  const frames = [4.75, 0, 2.25, 1]
  assert.deepEqual(sampleTimes(frames), { median: 1.625, p95: 4.75, worst: 4.75 })
  assert.deepEqual(frames, [4.75, 0, 2.25, 1])
  assert.deepEqual(sampleTimes([0]), { median: 0, p95: 0, worst: 0 })
  assert.equal(sampleTimes([]), undefined)
  assert.throws(() => sampleTimes([0, undefined]), /Missing timing/)
})

test('slider timings keep the slowest gesture and nearest-rank tail without reordering edits', () => {
  const drags = Array.from({ length: 20 }, (_, i) => ({
    round: 2,
    key: sliders[i],
    maxGapMs: i === 4 ? 120 : i,
    maxRenderMs: i,
    maxTerrainMs: i === 8 ? 32 : 0,
    gpuDoneMs: 20 - i,
    releaseMs: 3,
  }))
  assert.equal(timings([]), undefined)
  assert.deepEqual(timings(drags), {
    count: 20,
    maxGapMs: { median: 10.5, p95: 19, worst: 120 },
    maxRenderMs: { median: 9.5, p95: 18, worst: 19 },
    maxTerrainMs: { median: 0, p95: 0, worst: 32 },
    releaseMs: { median: 3, p95: 3, worst: 3 },
    gpuDoneMs: { median: 10.5, p95: 19, worst: 20 },
    slowest: { key: sliders[4], round: 2 },
  })
  assert.deepEqual(timings([drags[0]]).gpuDoneMs, { median: 20, p95: 20, worst: 20 })
  assert.equal(drags[0].gpuDoneMs, 20)
})

test('each draw keeps its own bytes through the next draw, in either order', async () => {
  const glow = { format: 'r8unorm', width: 2, height: 2, depthOrArrayLayers: 2, mipLevelCount: 2 }
  for (const frame of [0, 1]) {
    const order = []
    const source = Buffer.alloc(8)
    const draw = async slot => {
      order.push(slot)
      source.fill(slot + 1)
    }
    const capture = () =>
      captureTextures({ glow, mirror: undefined }, async (texture, level) => {
        await Promise.resolve()
        assert.equal(texture, glow)
        return Buffer.from(source.subarray(0, level ? 2 : 8))
      })
    const [a, b] = await drawPair(frame, draw, capture)
    assert.deepEqual(order, [frame, 1 - frame])
    assert.deepEqual(Object.keys(a), ['glow'])
    assert.deepEqual(a.glow.levels, [Buffer.alloc(8, 1), Buffer.alloc(2, 1)])
    assert.deepEqual(b.glow.levels, [Buffer.alloc(8, 2), Buffer.alloc(2, 2)])
    for (const bytes of b.glow.levels) bytes.fill(1)
    assert.equal(compareTextures([a, b], 'Cut', frame), 4)
    b.glow.levels[1][1] = 3
    assert.throws(() => compareTextures([a, b], 'Cut', frame), /glow mip 1 first byte 1: 1 vs 3/)
  }
})

test('only an entirely black disabled mirror can shrink to one texel', () => {
  const mirror = { format: 'depth32float', width: 2, height: 1, depthOrArrayLayers: 1 }
  const a = { mirrorDepth: { ...mirror, levels: [Buffer.alloc(8)] } }
  const b = { mirrorDepth: { ...mirror, width: 1, levels: [Buffer.alloc(4)] } }
  assert.equal(compareTextures([a, b], 'Pool', 0), 1)
  assert.throws(() => compareTextures([a, {}], 'Pool', 0))
  assert.throws(() => compareTextures([{ depth: a.mirrorDepth }, { depth: b.mirrorDepth }], 'Pool', 0))
  b.mirrorDepth.levels[0][2] = 1
  assert.throws(() => compareTextures([a, b], 'Pool', 0))
  b.mirrorDepth.levels[0][2] = 0
  a.mirrorDepth.levels[0][7] = 1
  assert.throws(() => compareTextures([a, b], 'Pool', 0))
})

test('storage and displayed pixels retain separate, exact diagnostics', () => {
  const waves = Buffer.from([0, 0, 0, 0, 1, 2, 3, 4])
  const changed = Buffer.from([0, 0, 0, 7, 2, 2, 3, 1])
  assert.equal(compareBuffers([{ waves }, { waves: Buffer.from(waves) }]), 1)
  assert.throws(() => compareBuffers([{ waves }, {}]))
  assert.throws(() => compareBuffers([{ waves }, { waves: changed }]), /waves differs at byte 3/)
  const output = bytes => ({ output: { format: 'rgba8unorm', width: 2, height: 1, levels: [bytes] } })
  assert.deepEqual(comparePixels([output(waves), output(waves)]), { changed: 0, max: 0 })
  assert.deepEqual(comparePixels([output(waves), output(changed)]), { changed: 2, max: 7 })
})

test('two draws cross a cold effect boundary together when one compilation finishes late', async () => {
  const players = [setup(), setup()]
  let finish
  const slow = new Promise(resolve => {
    finish = resolve
  })
  const draw = (player, on) =>
    player.renderer.looks.shows('wet rock', on, 'flood', false, () =>
      player === players[0] ? Promise.resolve() : slow,
    )
  try {
    for (const player of players) {
      assert.equal(draw(player, false), false)
      player.renderer.looks.open()
      assert.equal(draw(player, true), false)
    }
    let ready = false
    const next = waitForLooks(players).then(() => {
      ready = true
    })
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(ready, false)
    finish()
    await next
    for (const player of players) assert.equal(draw(player, true), true)
  } finally {
    for (const { renderer, maps, output } of players) {
      renderer.destroy()
      output.destroy()
      maps.destroy()
    }
  }
})

test('a fixed render scale checks every observed draw and its reconstruction', () => {
  const mixed = { scales: { 67: 1, 100: 4 }, reconstructed: 1 }
  checkScale(mixed)
  for (const scale of [67, 100]) {
    assert.throws(() => checkScale(mixed, scale), /Expected only/)
    assert.throws(() => checkScale({ scales: {}, reconstructed: 0 }, scale), /Expected only/)
    const scales = { [scale]: 5 }
    checkScale({ scales, reconstructed: scale < 100 ? 5 : 0 }, scale)
    assert.throws(() => checkScale({ scales, reconstructed: 1 }, scale), /reconstruction count/)
  }
  const a = { start: { limits: { edge: 1920, renderScale: 100 } }, results: [] }
  const b = structuredClone(a)
  b.start.limits.edge = 640
  assert.throws(() => checkReplay(a, b), /Different device limits/)
})

test('a replay catches a missing event even when the released setting matches', () => {
  const reference = {
    start: { scene: 0, adapter: 'nvidia' },
    results: [{ key: 'flow', round: 2, inputs: [0, 1000, 0, 350], tunes: [1, 50, 1, 8], value: 8 }],
  }
  checkReplay(reference, structuredClone(reference))
  for (const field of ['inputs', 'tunes']) {
    const candidate = structuredClone(reference)
    candidate.results[0][field].splice(1, 1)
    assert.throws(() => checkReplay(reference, candidate), new RegExp(`${field} on flow, round 2`))
  }
  assert.throws(() => checkReplay(reference, { ...reference, start: { scene: 1 } }), /Different scene/)
})

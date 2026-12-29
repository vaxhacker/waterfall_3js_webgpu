// node tests/rock-rebuilds.mjs ../before
// Isolate CPU work while the rock changes. No GPU or built site needed.
import assert from 'node:assert/strict'
import { comparisonBuilds } from './comparison-builds.mjs'
import { sampleTimes, slideEdits, slideSliders } from './slider-path.mjs'

const [base] = process.argv.slice(2)
if (!base) throw Error('Pass a baseline checkout or . for a self-comparison')
const builds = await comparisonBuilds(base, '.', [
  'sim/settings',
  'sim/rock-slide',
  'sim/slide-flow',
  'sim/terrain',
  'gpu/rock-slide',
])

function player(m) {
  const land = new m.Terrain(new Float32Array(), 0, undefined, 2.4, true)
  const times = []

  function rebuild(settings, flow, warmup) {
    const start = performance.now()
    const profile = m.slideFront(settings)
    const mesh = m.slideMesh(profile)
    const meshed = performance.now()
    // Use the mesh directly so ground() never needs uploaded GPU buffers.
    const { heights, footing } = m.RockSlide.prototype.ground.call({ mesh }, land)
    const grounded = performance.now()
    const water = new m.SlideFlow(profile)
    const shaped = performance.now()
    water.solve(flow)
    const end = performance.now()
    if (!warmup)
      times.push({
        mesh: meshed - start,
        collision: grounded - meshed,
        water: shaped - grounded,
        solve: end - shaped,
        total: end - start,
      })
    return {
      vertices: mesh.vertices,
      indices: mesh.indices,
      heights,
      footing,
      water: water.data,
      depth: water.depth,
    }
  }

  function summary() {
    const ms = {}
    for (const key of Object.keys(times[0])) {
      const { median, p95, worst } = sampleTimes(times.map(result => result[key]))
      ms[key] = { median: +median.toFixed(3), p95: +p95.toFixed(3), worst: +worst.toFixed(3) }
    }
    return ms
  }
  return { rebuild, summary }
}

function bytes(array) {
  return Buffer.from(array.buffer, array.byteOffset, array.byteLength)
}

const players = builds.map(player)
const initial = builds[0].preset(0)
// The course dials arrived together in 1.22. Earlier scenes used the
// original drop, straight bends, natural step heights and no lip stone.
// Compare the eight shared sliders there. A current baseline sweeps all 12.
const course = ['slideDrop', 'slideBend', 'slideFinish', 'slideSplit']
const missing = slideSliders.filter(key => !Object.hasOwn(builds[0].controls, key))
if (missing.length) assert.deepEqual(missing, course)
const fixed = Object.fromEntries(missing.map(key => [key, builds[1].defaults[key]]))
if (missing.length) assert.deepEqual(fixed, { slideDrop: 6.43, slideBend: 0, slideFinish: 0, slideSplit: 0 })
for (const key of slideSliders.filter(key => !missing.includes(key))) {
  assert.deepEqual(builds[0].controls[key].slice(1, 4), builds[1].controls[key].slice(1, 4), key)
}
const sliders = slideSliders.length - missing.length
let comparedBytes = 0
let edits = 0
let warmup = 0
const seeds = 6
for (let i = 0; i < seeds; i++) {
  const terrainSeed = initial.terrainSeed + i * 75
  const settings = { ...initial, terrainSeed }
  for (const { patch, phase } of slideEdits(builds[1].controls)) {
    Object.assign(settings, patch, fixed)
    if (phase !== 'slide' || !settings.slideRun) continue
    const outputs = []
    // Change which version goes first. Verify the warmup seed but omit it from the timings.
    for (const slot of edits % 2 ? [0, 1] : [1, 0]) {
      outputs[slot] = players[slot].rebuild(settings, 1.5 + (edits % 11), i === 0)
    }
    for (const [key, field] of Object.entries(outputs[0])) {
      const before = bytes(field)
      const after = bytes(outputs[1][key])
      if (!before.equals(after)) {
        const first = before.findIndex((value, index) => after[index] !== value)
        assert.fail(
          `${key} byte ${first < 0 ? before.length : first} changed on edit ${edits}, seed ${terrainSeed}, ${JSON.stringify(patch)}`,
        )
      }
      comparedBytes += before.length
    }
    if (i === 0) warmup++
    edits++
  }
}
assert.ok(edits > warmup && warmup > 0, 'Expected both warmup and measured edits')
const [beforeMs, afterMs] = players.map(player => player.summary())
console.log(JSON.stringify({ sliders, seeds, edits, warmup, comparedBytes, beforeMs, afterMs }))

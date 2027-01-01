import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { boulderShapes } from './packages/waterfall-core/src/sim/boulder-shapes'
      export { CascadeTransit } from './packages/waterfall-core/src/sim/cascade'
      export { riverFlow } from './packages/waterfall-core/src/sim/discharge'
      export { landscapes } from './packages/waterfall-core/src/gpu/cache'
      export { placeRocks } from './packages/waterfall-core/src/gpu/placed-rocks'
      export { writeRocks } from './packages/waterfall-core/src/sim/placed-rocks'
      export { footing, layPile, places } from './packages/waterfall-core/src/sim/rock-places'
      export { openFalls, seatRocks } from './packages/waterfall-core/src/sim/rock-seat'
      export { rockMesh } from './packages/waterfall-core/src/sim/rock-shapes'
      export { rockProblem, RockViewer } from './packages/waterfall-core/src/sim/rock-view'
      export { preset, presets } from './packages/waterfall-core/src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** The falls of Boulder's window. */
const falls = (y) => Array.from({ length: 17 }, (_, i) => ({ x: -2.7 + i * 5.4 / 16, z: -1.04 - .16 * y }))
const sets = Array.from({ length: 255 }, (_, n) => r.places.flatMap((_, i) => n + 1 >> i & 1 ? [i] : []))
const all = sets.at(-1)
let seed = 7
const dice = (n) => {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return Math.floor(seed / 4294967296 * n)
}
const rock = () => ({ shape: r.boulderShapes[dice(5)], turn: dice(4), material: 'Slate' })
const pile = (set) => r.places.map((_, i) => set.includes(i) ? rock() : null)

const cell = .04, cells = 170
/** What the mesh of a boulder covers, on two grids: how high it stands over
 * each cell of the pool, and how near it is to an eye in front of the falls. */
function drawn({ shape, x, y, z, size, yaw, form }, middle) {
  const { vertices: v, indices } = r.rockMesh(shape), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180), up = [], front = []
  for (let i = 0; i < v.length; i += 8) {
    const at = [x - middle.x + form[0] * size * (c * v[i] + s * v[i + 2]), y + form[1] * size * v[i + 1], z - middle.z + form[2] * size * (c * v[i + 2] - s * v[i])]
    up.push([at[0] / cell + cells / 2, at[2] / cell + cells / 2, at[1]])
    const w = 1 - (at[2] + middle.z) / 13
    front.push([at[0] / w / cell + cells / 2, (2.1 + (at[1] - 2.1) / w) / cell, at[2]])
  }
  const paint = (points) => {
    const grid = new Float32Array(cells * cells).fill(-Infinity)
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, d] = [points[indices[t]], points[indices[t + 1]], points[indices[t + 2]]], turn = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
      if (Math.abs(turn) < 1e-9) continue
      for (let j = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]) - .5)); j <= Math.max(a[1], b[1], d[1]) - .5; j++) for (let i = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]) - .5)); i <= Math.max(a[0], b[0], d[0]) - .5; i++) {
        const px = i + .5 - a[0], py = j + .5 - a[1], f = (px * (d[1] - a[1]) - (d[0] - a[0]) * py) / turn, g = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / turn
        if (f >= 0 && g >= 0 && f + g <= 1) grid[j * cells + i] = Math.max(grid[j * cells + i], a[2] + f * (b[2] - a[2]) + g * (d[2] - a[2]))
      }
    }
    return grid
  }
  let left = Infinity, right = -Infinity
  for (const [px, , h] of up) if (h > 0) {
    left = Math.min(left, (px - cells / 2) * cell)
    right = Math.max(right, (px - cells / 2) * cell)
  }
  return { plan: paint(up), face: paint(front), left, right }
}
/** How a pile looks: whether it is one, the share of each boulder that is in
 * view from the front and the share that is inside others. */
function look(poses, middle = { x: 0, z: -1 }) {
  const stones = poses.flatMap((p) => p ? [drawn(p, middle)] : []), touch = stones.map(() => new Set())
  const count = stones.map(() => ({ own: 0, seen: 0, bulk: 0, sunk: 0 }))
  for (let k = 0; k < cells * cells; k++) {
    let first = -1
    stones.forEach(({ plan, face }, i) => {
      if (face[k] > -Infinity) {
        count[i].own++
        if (first < 0 || face[k] > stones[first].face[k]) first = i
      }
      if (plan[k] <= 0) return
      let shared = 0
      stones.forEach((other, j) => {
        if (j === i || other.plan[k] <= 0) return
        touch[i].add(j)
        shared = Math.max(shared, Math.min(plan[k], other.plan[k]))
      })
      count[i].bulk += plan[k]
      count[i].sunk += shared
    })
    if (first >= 0) count[first].seen++
  }
  const together = new Set([0])
  for (const i of together) for (const j of touch[i]) together.add(j)
  return { stones, whole: together.size === stones.length, view: count.map((c) => c.seen / c.own), sunk: count.map((c) => c.sunk / c.bulk) }
}

/** How far two boulders cover each other from the front, half way up the lower
 * one, as a share of the narrower. */
function covered(a, b) {
  const rows = [a, b].map(({ face }) => Array.from({ length: cells }, (_, j) => {
    const at = Array.from({ length: cells }, (_, i) => i).filter((i) => face[j * cells + i] > -Infinity)
    return at.length ? [at[0], at.at(-1) + 1] : null
  }))
  const low = rows.map((list) => list.findIndex((row) => row)), high = rows.map((list) => list.findLastIndex((row) => row)), lower = high[0] < high[1] ? 0 : 1
  const [p, q] = rows.map((list) => list[Math.max(...low, (low[lower] + high[lower]) >> 1)])
  return (Math.min(p[1], q[1]) - Math.max(p[0], q[0])) / Math.min(p[1] - p[0], q[1] - q[0])
}

test('neighbors overlap for whoever looks at the falls', () => {
  const left = (a, b) => r.places[a].x - r.places[b].x
  for (const set of [...sets.filter((s) => s.length === 2), [0, 1, 2], [0, 1, 3], [0, 1, 4], all, all]) for (let n = 0; n < 3; n++) {
    const poses = r.layPile(falls, pile(set)), { stones } = look(poses), row = set === all ? [2, 0, 1, 3] : [...set].sort(left)
    row.slice(1).forEach((b, i) => {
      const share = covered(stones[set.indexOf(row[i])], stones[set.indexOf(b)])
      assert.ok(share > .2, `${set}: ${row[i]} and ${b} cover ${share.toFixed(2)} of each other`)
    })
  }
})

test('whichever places are filled, the boulders lean on each other as one pile', () => {
  for (const set of sets) for (let n = 0; n < 2; n++) {
    const rocks = pile(set), { stones, whole, view, sunk } = look(r.layPile(falls, rocks)), name = set.map((i) => i + rocks[i].shape + rocks[i].turn).join(' ')
    assert.ok(whole, `${name} stands apart`)
    set.forEach((place, i) => {
      assert.ok(view[i] > .13, `${name}: only ${view[i].toFixed(2)} of ${place} can be seen`)
      assert.ok(sunk[i] < .8, `${name}: ${sunk[i].toFixed(2)} of ${place} is inside others`)
      set.forEach((other, j) => {
        if (r.places[place].x < r.places[other].x) assert.ok(stones[i].left + stones[i].right < stones[j].left + stones[j].right + .4, `${name}: ${place} is left of ${other}`)
      })
    })
  }
})

test('the pile stays near its places and under the falls', () => {
  const middle = ({ left, right }) => (left + right) / 2
  for (let n = 0; n < 20; n++) {
    const at = (set) => look(r.layPile(falls, pile(set))).stones.map(middle)
    assert.ok(at([1, 7]).every((x) => x > .5), 'on the right')
    assert.ok(at([2, 5]).every((x) => x < -.8), 'on the left')
    at([3]).forEach((x) => { assert.ok(Math.abs(x - 1.9) < .1, 'one alone keeps its place') })
    const full = at(all)
    assert.ok(full[6] < -.1, 'the tall one stands off the middle')
    full.forEach((x, i) => { assert.ok(Math.abs(x - r.places[i].x) < .8, `${i} of a full pile is where the design has it`) })
  }
  const scenes = r.presets.flatMap((_, i) => i % 11 || r.rockProblem(r.preset(i)) ? [] : [r.openFalls(r.preset(i))])
  let narrow = 0
  for (const water of scenes) {
    const { middle: x, width } = r.footing(water), z = water(1.2).map((p) => p.z).sort((a, b) => a - b)[8]
    if (width < 3) narrow++
    for (const set of [all, [dice(8)], sets[dice(255)], sets[dice(255)]]) {
      const { stones, whole } = look(r.layPile(water, pile(set)), { x, z }), left = Math.min(...stones.map((s) => s.left)), right = Math.max(...stones.map((s) => s.right))
      assert.ok(whole)
      assert.ok(right - left > width - .1 ? Math.abs(left + right) < .2 : left > -width / 2 - .1 && right < width / 2 + .1, `${set} in falls ${width.toFixed(1)} m wide`)
    }
  }
  assert.ok(scenes.length > 20 && narrow > 4)
})

test('turning one boulder hardly moves the others', () => {
  const moves = []
  for (const set of sets) if (set.length > 1) {
    const rocks = pile(set), before = r.layPile(falls, rocks), i = set[dice(set.length)]
    assert.deepEqual(r.layPile(falls, rocks), before, 'the same pile stands the same')
    const after = r.layPile(falls, rocks.map((b, j) => j === i ? { ...b, turn: (b.turn + 1) % 4 } : b))
    moves.push(Math.max(...set.map((j) => j === i ? 0 : Math.hypot(after[j].x - before[j].x, after[j].z - before[j].z))))
  }
  moves.sort((a, b) => a - b)
  assert.ok(moves[moves.length >> 1] < .04, `${moves[moves.length >> 1]} m as a rule`)
  const most = moves[Math.floor(.95 * moves.length)]
  assert.ok(most < .3, `${most} m at 19 of 20`)
})

test('the pile moves with the falls and never jumps', () => {
  const rocks = [all, [1, 2], [0, 3, 5, 7]].map(pile), scenes = []
  let eligible = 0
  for (let i = 0; i < r.presets.length; i++) {
    const scene = r.preset(i)
    if (r.rockProblem(scene)) continue
    if (eligible++ % 60 === 7) scenes.push(scene)
  }
  for (const s of scenes) for (const [key, low, high, step] of [['fallFlare', .12, 2, .02], ['fallTwist', -720, 720, 2], ['fallSpread', -.64, .91, .02], ['fallArch', -1, 3, .04], ['lip', 1, 8, .05]]) {
    // The samples and poses below are numeric snapshots. The next value
    // can use the same full scene once the previous curve has been read.
    const sweep = { ...s }
    let last
    for (let v = low; v <= high; v += step) {
      sweep[key] = v
      const falls = r.openFalls(sweep), strands = falls(1.2).concat(falls(2.4)), poses = rocks.map((b) => r.layPile(falls, b))
      if (v === low || v + step > high) {
        const fresh = r.openFalls({ ...s, [key]: v })
        assert.deepEqual(strands, fresh(1.2).concat(fresh(2.4)))
        assert.deepEqual(poses, rocks.map(b => r.layPile(fresh, b)))
      }
      if (last) {
        const flow = Math.max(...strands.map((p, i) => Math.hypot(p.x - last.strands[i].x, p.z - last.strands[i].z)))
        for (const [n, now] of poses.entries()) for (const [i, p] of now.entries()) {
          if (p) assert.ok(Math.hypot(p.x - last.poses[n][i].x, p.z - last.poses[n][i].z) < flow + .08, `${key} ${v.toFixed(2)}: ${i} jumps`)
        }
      }
      last = { strands, poses }
    }
  }
  assert.ok(scenes.length > 4)
})

test('the tall one shows its top in front of the water', () => {
  // The falls come out as they come down, so a pile that stands well at the pool can still hide its highest top.
  const scenes = r.presets.flatMap((_, i) => i % 4 || r.rockProblem(r.preset(i)) ? [] : [r.openFalls(r.preset(i))]), tall = 6
  let hidden = 0, count = 0
  for (const water of scenes) for (const set of [all, all, [0, 1, 4, 5, tall]]) {
    const { middle: x } = r.footing(water), z = water(1.2).map((p) => p.z).sort((a, b) => a - b)[8], pose = r.layPile(water, pile(set))[tall]
    const { plan, left, right } = drawn(pose, { x, z }), high = .75 * Math.max(...plan), middle = (left + right) / 2, over = []
    for (const strand of water(high)) if (Math.abs(strand.x - x - middle) < .3 * (right - left)) {
      const i = Math.floor((strand.x - x) / cell + cells / 2), near = Array.from({ length: cells }, (_, j) => j).findLast((j) => plan[j * cells + i] > high)
      if (near !== undefined) over.push(strand.z - z - (near + .5 - cells / 2) * cell)
    }
    if (!over.length) continue
    count++
    if (over.filter((d) => d > 0).length > over.length / 2 && Math.max(...over) > .35) hidden++
  }
  assert.ok(count > 200, `${count} piles`)
  assert.ok(hidden < .035 * count, `${hidden} of ${count} stand behind the falls`)
})

// The catalog grew from 520 to 547 scenes. Keep both original sets of
// piles even if an earlier test draws more lots, or this test runs alone.
const waters = ['Milkweed at Noon', 'The Gilded Shoal', 'Hot Springs', 'Storm at the Abbey', 'Firefly Garden']
for (const start of [3867166461, 125082847]) test('water reaches every boulder of a pile · ' + start, () => {
  seed = start
  let count = 0
  for (const name of waters) {
    const s = regressionScene(r, name), { terrain } = r.landscapes.read(s), falling = new r.CascadeTransit()
    falling.profile.fill(r.riverFlow(s))
    for (const set of [[0, 6], [1, 2], [2, 3], [1, 7], [0, 1, 4, 6], [0, 3, 5, 7], [1, 2, 4, 5], all]) {
      const scene = { ...s, rocks: r.writeRocks(pile(set)) }, { wet } = new r.RockViewer().read(scene, r.placeRocks(r.seatRocks(scene), terrain).terrain, falling)
      // The outermost of all eight may stand beside narrow falls.
      wet.forEach((share, i) => { assert.ok(share > .05 || set === all && [2, 3, 5, 7].includes(i), `${name}, ${set}: ${set[i]} is ${share.toFixed(2)} wet`) })
      count += wet.length
    }
  }
  assert.ok(count > 130)
})

test('even the short front boulder under the falls catches water at every turn', () => {
  const variants = r.boulderShapes.flatMap(shape => [0, 1, 2, 3].map(turn => ({ shape, turn, material: 'Slate' })))
  assert.ok(variants.length >= 20)
  for (const name of waters) {
    const s = regressionScene(r, name), { terrain } = r.landscapes.read(s), falling = new r.CascadeTransit()
    falling.profile.fill(r.riverFlow(s))
    for (const right of variants) for (const left of variants) {
      const rocks = r.places.map((_, i) => i === 1 ? right : i === 2 ? left : null)
      const scene = { ...s, rocks: r.writeRocks(rocks) }
      const { wet } = new r.RockViewer().read(scene, r.placeRocks(r.seatRocks(scene), terrain).terrain, falling)
      assert.equal(wet.length, 2)
      assert.ok(wet.every(share => share > .05), name + ' ' + scene.rocks + ' wet shares ' + wet)
    }
  }
})

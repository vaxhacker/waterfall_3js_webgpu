import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { deerRoles, deerStances } from './packages/waterfall-core/src/sim/placed-deer'
      export { deerMotion } from './packages/waterfall-core/src/gpu/deer-motion'
      export { sounds } from './packages/waterfall-core/src/gpu/deer-mind'
      export { strideOf, walk, swinging } from './packages/waterfall-core/src/gpu/deer-gait'
      export { poseFloats, solvePose } from './packages/waterfall-core/src/gpu/deer-pose'
      export { rigOf } from './packages/waterfall-core/src/gpu/deer-rig'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const { PI, abs, atan2, cos, hypot, max, min, sin } = Math
const seeds = [.05, .31, .55, .82], easy = { deerMovement: .5, deerAlert: .4 }, most = { deerMovement: 1, deerAlert: 1 }
/** Out for three metres, and home around a narrow loop, as the deer of a scene go. */
const radius = .3, loop = [
  { length: 3, at: (d) => ({ x: 0, z: d, heading: 0 }) },
  { length: 7, at: (d) => {
    const turn = (z, start, t) => ({ x: radius * (start ? 1 + cos(PI * t) : 1 - cos(PI * t)), z: z + (start ? -1 : 1) * radius * sin(PI * t), heading: start + PI * t })
    return d < 2 ? turn(3, 0, d / 2) : d < 5 ? { x: 2 * radius, z: 5 - d, heading: PI } : turn(0, PI, (d - 5) / 2)
  } },
]
const flat = (stance = 'Standing', seed = .5, more = {}) => ({ slot: Math.round(100 * seed), animal: { kind: 'White-tailed deer', role: 'female' }, stance, seed, size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route: stance === 'Walking' ? loop : [], ...more })
const rig = r.rigOf(flat().animal), tall = rig.at.bladeL[1]
/** The poses of some seconds, and the time of each. */
function* film(deer, s, from, to, fps = 60, herd = [deer]) {
  for (let i = Math.round(from * fps); i <= to * fps; i++) yield { t: i / fps, ...r.deerMotion(deer, s, i / fps, herd) }
}
const down = ({ y, fold }) => y < 1e-9 && !fold

test('the foreleg folds behind the shoulder and reaches low before it takes weight', () => {
  const start = { x: 0, y: 0, z: 0 }, end = { ...start, z: 1 }
  const at = t => r.swinging(start, end, t, false, 1, .1, () => 0, .32, .15)
  const folded = at(.38), reaching = at(.82)
  assert.ok(folded.y > .09 && folded.fold > .9 && folded.z < .32)
  assert.ok(reaching.y < .025 && reaching.z > .94 && reaching.tip < 0)
  assert.ok(reaching.fold > 0 && reaching.fold < .1)
  assert.equal(at(1).tip, 0)
  assert.equal(at(1).fold, 0)
})

test('a walk releases and catches the load smoothly, including the very first and last steps', () => {
  const deer = flat('Walking'), stride = r.strideOf(deer)
  for (const length of [.55 * stride, 4.2 * stride, 12 * stride]) {
    const path = { length, at: z => ({ x: 0, z, heading: 0 }) }
    const n = Math.ceil(600 * length / stride)
    let before = r.walk(deer, path, 0).feet
    for (let i = 1; i <= n; i++) {
      const { feet } = r.walk(deer, path, i / n * length)
      for (const [k, foot] of feet.entries()) {
        assert.ok(abs(foot.load - before[k].load) < .05, `hoof ${k} at ${i}/${n} takes weight abruptly`)
        assert.ok(abs(foot.tip - before[k].tip) < .065, `hoof ${k} at ${i}/${n} snaps upright`)
      }
      before = feet
    }
    // The inverse distance search can round the very last sample up to the end.
    assert.ok(r.walk(deer, path, length * (1 - 1e-12)).feet.every(foot => Number.isFinite(foot.load)))
  }
})

test('the weight crosses between the supporting legs while the head stays steadier than a full neck nod', () => {
  const deer = flat('Walking'), stride = r.strideOf(deer), out = new Float32Array(r.poseFloats)
  const path = { length: 9 * stride, at: z => ({ x: 0, z, heading: 0 }) }
  const stand = r.deerMotion(deer, { deerMovement: 0, deerAlert: 0 }, 0)
  const heights = [], shifts = []
  for (let i = 0; i <= 240; i++) {
    const step = r.walk(deer, path, (3 + i / 120) * stride)
    const pose = { ...stand, ...step, neck: [stand.neck[0] + step.nod, 0], head: [stand.head[0] - .35 * step.nod, 0, 0] }
    heights.push(r.solvePose(rig, pose, out).spot.head.y)
    shifts.push(pose.sway[0])
  }
  const bounce = (max(...heights) - min(...heights)) / tall
  assert.ok(bounce > .006 && bounce < .035, `head travels ${bounce} shoulder heights`)
  assert.ok(min(...shifts) < -.008 && max(...shifts) > .008)
})

test('the lower jaw stays below the upper jaw, works to both sides and rests when drinking', () => {
  const sides = new Set()
  for (const stance of ['Standing', 'Grazing', 'Drinking']) {
    for (const pose of film(flat(stance, .31), easy, 0, 96, 20)) {
      assert.ok(pose.jaw >= 0 && pose.jaw < .21, `${stance} at ${pose.t} opens ${pose.jaw} radians`)
      assert.ok(abs(pose.grind) < .023)
      if (stance === 'Drinking') assert.equal(pose.grind, 0)
      else if (abs(pose.grind) > .007) sides.add(Math.sign(pose.grind))
    }
  }
  assert.equal(sides.size, 2)
})

test('a blink closes quickly, meets and opens more slowly while the eyes anticipate a lift', () => {
  const frames = [...film(flat('Grazing', .31), most, 0, 16, 240)]
  let first, shut, open, end
  for (const { t, blink } of frames) {
    if (blink > .01) first ??= t
    if (blink > .99) { shut ??= t; open = t }
    if (shut && blink < .01) { end = t; break }
  }
  assert.ok(open > shut && end - open > shut - first)
  assert.ok(frames.some(({ gaze }) => abs(gaze[0]) > .02))
  assert.ok(frames.every(({ gaze }) => abs(gaze[0]) <= .15 && abs(gaze[1]) <= .35))
})

test('a walk has four beats: left hind, left fore, right hind, right fore', () => {
  const deer = flat('Walking'), stride = r.strideOf(deer), path = { length: 12 * stride, at: (d) => ({ x: 0, z: d, heading: 0 }) }, landings = [], held = [0, 0, 0, 0], step = .005
  let before, count = 0
  // From the third stride to the last but two it goes evenly.
  for (let strides = 3; strides < 9; strides += step) {
    const { feet } = r.walk(deer, path, strides * stride), now = feet.map(down)
    for (const [i, on] of now.entries()) {
      if (on && before && !before[i]) landings.push({ i, at: strides })
      held[i] += on
    }
    assert.ok(now.filter(Boolean).length >= 2, 'it hangs on one hoof')
    before = now
    count++
  }
  const order = landings.map(({ i }) => i).join('')
  assert.ok('203120312031203120312031203120312031'.includes(order), `the hooves come down in the order ${order}`)
  for (const [k, { at }] of landings.entries()) if (k) assert.ok(abs(at - landings[k - 1].at - .25) < .06, `${(at - landings[k - 1].at).toFixed(2)} of a stride between two beats`)
  for (const share of held) assert.ok(share / count > .58 && share / count < .68, `a hoof is on the ground for ${(share / count).toFixed(2)} of a stride`)
})

test('nobody stands like a statue: it steps on the spot, no planted hoof slides, and it keeps to its own room', () => {
  for (const stance of ['Standing', 'Grazing', 'Drinking']) for (const seed of seeds) {
    const deer = flat(stance, seed), steps = [0, 0, 0, 0], high = [0, 0, 0, 0]
    let before
    for (const { t, x, z, heading, sway, feet } of film(deer, most, 0, 90)) {
      for (const [i, foot] of feet.entries()) {
        high[i] = max(high[i], foot.y)
        if (!before) continue
        const was = before[i]
        if (down(foot) && down(was)) assert.ok(hypot(foot.x - was.x, foot.z - was.z) < 1e-9, `${stance}, seed ${seed}: hoof ${i} slides at ${t.toFixed(2)} s`)
        else if (down(foot)) steps[i]++
      }
      before = feet
      const cx = x + sway[1] * sin(heading) + sway[0] * cos(heading), cz = z + sway[1] * cos(heading) - sway[0] * sin(heading)
      for (const along of [-.42, 0, .42]) {
        const far = hypot(cx + along * tall * sin(heading), cz + along * tall * (cos(heading) - 1)) / tall
        assert.ok(far < .14, `${stance}, seed ${seed}: the back is ${far.toFixed(2)} heights off its place at ${t.toFixed(2)} s`)
      }
    }
    const least = { Standing: 4, Grazing: 6, Drinking: 2 }[stance]
    assert.ok(steps.every((count) => count >= least), `${stance}, seed ${seed}: ${steps} steps in 90 seconds`)
    assert.ok(high.every((y) => y > .02 && y < .2), `${stance}, seed ${seed}: hooves come ${high.map((y) => (100 * y).toFixed(1))} cm off the ground`)
  }
})

test('nothing jumps from one frame to the next, whatever a deer does', () => {
  const out = new Float32Array(r.poseFloats)
  for (const stance of r.deerStances) for (const [k, seed] of seeds.entries()) for (const s of k % 2 ? [easy] : [most]) {
    const role = r.deerRoles[k % 3], deer = flat(stance, seed, { animal: { kind: 'White-tailed deer', role } }), own = r.rigOf(deer.animal)
    let before
    for (const pose of film(deer, s, 40, 85)) {
      const { spot } = r.solvePose(own, pose, out), now = { points: Object.values(spot).map(({ x, y, z }) => [x + pose.x, y + pose.y, z + pose.z]), turns: [...pose.head, ...pose.ears.flat(), ...pose.tail, pose.jaw, pose.bend, pose.pitch, pose.roll] }
      if (before) {
        const moved = max(...now.points.map((p, i) => hypot(...p.map((x, j) => x - before.points[i][j])))), turns = now.turns.map((x, i) => abs(x - before.turns[i])), turned = max(...turns)
        assert.ok(moved < .11, `${stance}, ${role}, seed ${seed}: a joint moves ${(100 * moved).toFixed(1)} cm in a frame at ${pose.t.toFixed(2)} s`)
        assert.ok(turned < .4, `${stance}, ${role}, seed ${seed}: number ${turns.indexOf(turned)} turns by ${turned.toFixed(2)} in a frame at ${pose.t.toFixed(2)} s`)
      }
      before = now
    }
  }
})

test('the head comes to rest without a hop after a deer looks up', () => {
  const out = new Float32Array(r.poseFloats), male = { kind: 'White-tailed deer', role: 'male' }, own = r.rigOf(male)
  for (const stance of ['Standing', 'Grazing']) for (const seed of seeds) {
    const deer = flat(stance, seed, { animal: male }), s = { ...most, deerAlert: .4 }
    const head = (time) => { const pose = r.deerMotion(deer, s, time, [deer]); return r.solvePose(own, pose, out).spot.head.clone().add(pose) }
    let last = head(0), pace = 0
    for (let i = 1; i < 90 * 60; i++) {
      const now = head(i / 60), moved = now.distanceTo(last)
      // A quick move gets smaller with the time between two looks. A hop does not.
      if (moved > .004 && moved > 1.3 * pace + .002) {
        let [from, to, a, b] = [(i - 1) / 60, i / 60, last, now]
        while (to - from > 1e-6) {
          const mid = (from + to) / 2, c = head(mid)
          if (a.distanceTo(c) > c.distanceTo(b)) [to, b] = [mid, c]
          else [from, a] = [mid, c]
        }
        assert.ok(a.distanceTo(b) < .002, `${stance}, seed ${seed}: ${(100 * a.distanceTo(b)).toFixed(1)} cm at ${from.toFixed(3)} s`)
      }
      last = now
      pace = moved
    }
  }
})

test('the same moment has the same pose, forward, backward and from anywhere', () => {
  for (const stance of r.deerStances) {
    const times = Array.from({ length: 80 }, (_, i) => 3.7 * i + .13), herd = () => seeds.map((seed) => flat(stance, seed)), first = herd()
    const forward = times.map((t) => first.map((deer) => r.deerMotion(deer, easy, t, first))), again = herd()
    for (const i of [...times.keys()].sort((a, b) => sin(9 * a) - sin(9 * b))) {
      const numbers = (poses) => { const all = []; JSON.stringify(poses, (_, x) => { if (typeof x === 'number') all.push(x); return x }); return all }
      const now = numbers(again.map((deer) => r.deerMotion(deer, easy, times[i], again))), then = numbers(forward[i])
      assert.equal(now.length, then.length)
      // A hoof finds its hold to the last bit of a number.
      assert.ok(now.every((x, k) => abs(x - then[k]) < 1e-9), `${stance} at ${times[i].toFixed(2)} s`)
    }
  }
})

test('every deer keeps its own time, and none repeats itself', () => {
  for (const stance of ['Standing', 'Grazing', 'Walking']) {
    // What the head and the hooves do, four times a second for ten minutes.
    const series = seeds.slice(0, 3).map((seed) => [...film(flat(stance, seed), easy, 0, 600, 4)].map(({ x, z, neck, head, feet }) => [neck[0], neck[1], head[1], x, z, ...feet.flatMap((foot) => [4 * foot.x, 8 * foot.y])]))
    const apart = (a, b, lag) => {
      let sum = 0, count = 0
      for (let i = 0; i + lag < a.length; i += 3) for (let j = 0; j < a[i].length; j++) { sum += abs(a[i][j] - b[i + lag][j]); count++ }
      return sum / count
    }
    const usual = [700, 900, 1100, 1300].reduce((sum, lag) => sum + apart(series[0], series[0], lag) / 4, 0), lags = (from, to, a, b) => Array.from({ length: to - from }, (_, i) => apart(a, b, from + i) / usual)
    // One that walks is at home most of the time, and goes round the same way.
    const least = stance === 'Walking' ? .3 : .6, again = lags(60, 1500, series[0], series[0])
    assert.ok(min(...again) > least, `${stance}: after ${(60 + again.indexOf(min(...again))) / 4} seconds it does the same again, but for ${min(...again).toFixed(2)}`)
    for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) {
      const step = lags(0, 40, series[a], series[b])
      assert.ok(min(...step) > least, `${stance}: two deer do the same ${step.indexOf(min(...step)) / 4} seconds apart, but for ${min(...step).toFixed(2)}`)
    }
  }
})

/** Four that graze around the middle, and which way each has its nose in the world. */
const herd = seeds.map((seed, i) => flat('Grazing', seed, { slot: i, x: 2 * cos(1.6 * i), z: 2 * sin(1.6 * i), heading: 1.1 * i }))
const up = ({ neck }) => neck[0] > -1

test('a sound goes through the herd: they look up one after the other, and the same way', () => {
  let heard = 0, there = 0, all = 0
  const late = []
  for (let n = 1; n < 120; n++) {
    const { at, x, z, lasts } = r.sounds.at(n), firsts = herd.map((deer) => {
      if (up(r.deerMotion(deer, most, at, herd))) return undefined
      for (const { t, ...pose } of film(deer, most, at, at + 2.5, 30, herd)) if (up(pose)) {
        // Unless it looks at something of its own, its nose points there a little later.
        const now = r.deerMotion(deer, most, t + .5, herd), way = atan2(x - now.x, z - now.z) - now.heading - now.head[1]
        return { t: t - at, off: abs(atan2(sin(way), cos(way))), behind: abs(atan2(sin(way + now.head[1]), cos(way + now.head[1]))) }
      }
      return undefined
    }).filter((one) => one && one.behind < 1.4)
    if (firsts.length < 2 || lasts < 2) continue
    heard++
    there += firsts.filter(({ off }) => off < .45).length
    all += firsts.length
    const times = firsts.map(({ t }) => t).sort((a, b) => a - b)
    late.push(times.at(-1) - times[0])
  }
  assert.ok(heard > 8, `only ${heard} sounds reach two of them`)
  // The others look up for something of their own.
  assert.ok(there > .75 * all, `${there} of ${all} look toward it`)
  late.sort((a, b) => a - b)
  // Now and then one of them looks up later on, for something of its own.
  assert.ok(late[late.length >> 1] > .1 && late[Math.floor(.85 * late.length)] < 1.2, `between the first and the last are ${late.map((t) => t.toFixed(2))} seconds`)
})

test('while the others eat one of them keeps watch, and they take turns', () => {
  const s = { deerMovement: .5, deerAlert: .4 }, share = (deer, all) => { let sum = 0, count = 0; for (const pose of film(deer, s, 0, 900, 2, all)) { sum += up(pose); count++ } return sum / count }
  const together = herd.map((deer) => share(deer, herd)), alone = herd.map((deer) => share(deer, [deer]))
  assert.ok(together.every((x, i) => x > alone[i] + .04), `with the herd ${together.map((x) => x.toFixed(2))}, alone ${alone.map((x) => x.toFixed(2))}`)
  let watched = 0
  for (let t = 0; t < 900; t++) watched += herd.some((deer) => up(r.deerMotion(deer, s, t, herd)))
  assert.ok(watched / 900 > .5, `somebody has its head up for ${(watched / 900).toFixed(2)} of the time`)
  // One that stands there anyway watches for all of them.
  const guarded = [...herd, flat('Standing', .7, { slot: 9, x: 5 })]
  assert.deepEqual(herd.map((deer) => share(deer, guarded)), alone)
})

test('the head turns before the neck, and the neck before the back', () => {
  const lead = { head: [], neck: [] }
  for (const seed of seeds) {
    const poses = [...film(flat('Standing', seed), { deerMovement: .5, deerAlert: 1 }, 0, 240)], tracks = [(p) => p.head[1], (p) => p.neck[1], (p) => p.bend].map((of) => poses.map(of))
    for (let i = 60; i < poses.length - 90; i++) {
      // A turn that starts from rest and ends at rest.
      const [head] = tracks, still = (a, b) => max(...head.slice(a, b)) - min(...head.slice(a, b)) < .02
      if (abs(head[i + 45] - head[i]) < .35 || !still(i - 40, i) || abs(head[i + 1] - head[i]) < .002 || !still(i + 45, i + 80)) continue
      const half = tracks.map((track) => { const a = track[i], b = track[i + 75]; return track.findIndex((x, k) => k >= i && (x - a) / (b - a) >= .5) - i })
      lead.head.push(half[1] - half[0])
      lead.neck.push(half[2] - half[1])
      i += 80
    }
  }
  for (const [part, frames] of Object.entries(lead)) {
    assert.ok(frames.length > 12, `only ${frames.length} turns`)
    assert.ok(frames.filter((n) => n > 0).length > .95 * frames.length, `the ${part} leads by ${frames} frames`)
  }
})

test('a grazing mouth stays at the grass while it goes from tuft to tuft', () => {
  for (const seed of seeds) for (const slope of [-.12, 0, .12]) {
    const deer = flat('Grazing', seed, { ground: (x, z) => 1 + slope * z }), out = new Float32Array(r.poseFloats), places = []
    for (const pose of film(deer, { deerMovement: 1, deerAlert: 0 }, 0, 60, 5)) {
      const { spot, spin } = r.solvePose(rig, pose, out), mouth = spot.head.clone().set(0, -.16 * rig.skull, .86 * rig.skull).applyQuaternion(spin.head).add(spot.head), over = mouth.y + pose.y - 1 - slope * (mouth.z + pose.z)
      assert.ok(over > -.05, `seed ${seed}: the mouth is ${(-100 * over).toFixed(1)} cm in the ground at ${pose.t} s`)
      if (over < .09) places.push([mouth.x + pose.x, mouth.z + pose.z])
    }
    assert.ok(places.length > 200, `it eats in ${places.length} of 300 pictures`)
    const wide = (k) => max(...places.map((p) => p[k])) - min(...places.map((p) => p[k]))
    assert.ok(wide(0) > .2 && wide(1) > .1, `the mouth keeps to ${wide(0).toFixed(2)} by ${wide(1).toFixed(2)} m`)
  }
})

test('a walking deer stops to listen, now with a forefoot in the air, and no round is like the last', () => {
  let raised = 0, stops = 0
  const times = new Set()
  for (const seed of seeds) {
    const deer = flat('Walking', seed)
    let since, last, begun
    for (const { t, x, z, feet } of film(deer, easy, 0, 300, 30)) {
      const moving = last && hypot(x - last.x, z - last.z) > 1e-6
      if (moving && since !== undefined) {
        const home = hypot(x, z) < .02 || hypot(x, z - 3) < .02
        if (!home && t - since > 1) {
          stops++
          raised += feet.slice(0, 2).some(({ fold }) => fold > .5)
        }
        since = undefined
        begun ??= t
      } else if (!moving && since === undefined) {
        if (begun !== undefined) times.add((t - begun).toFixed(1))
        begun = undefined
        since = t
      }
      last = { x, z }
    }
  }
  assert.ok(stops > 10, `${stops} stops`)
  assert.ok(raised > .25 * stops && raised < stops, `a forefoot is up in ${raised} of ${stops} stops`)
  assert.ok(times.size > 15, `its ways take ${[...times]} seconds`)
})

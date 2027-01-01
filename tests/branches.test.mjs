import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Triangle, Vector3 } from 'three'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'gpu/branch-field', 'gpu/branch-mesh', 'gpu/branch-draw', 'gpu/vine-forms', 'gpu/vine-layouts', 'gpu/vine-parts', 'gpu/station', 'sim/branches', 'sim/branch-music', 'sim/terrain',
      'sim/sidechain', 'sim/scene-signals', 'sim/scene-search', 'sim/sequencer', 'ui/growth',
    ].map((key) => `export * from './packages/waterfall-core/src/${key}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', target: 'es2022', bundle: true, write: false,
})
const b = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const base = { ...m.defaults, ...b.branchRecipes.Maidenhair, wind: 0, sway: 0, rain: 0, spray: 0 }
const branchKeys = b.growthBank.groups.find((g) => g.slot === 'branch-score').fields

function panel(x0, x1, z, material = 0, finish = 1) {
  const points = [[x0, 0], [x1, 0], [x1, 5], [x0, 5]]
  return [0, 1, 2, 0, 2, 3].flatMap((i) => [...points[i], z, 0, 0, 1, material, finish])
}

const face = new Float32Array(panel(-3, 3, 0))
const grow = (v, s = base, preview = false) => b.branchField(v, s, preview)
const colonies = grow(face)
const plant = (list, small) => {
  const parts = new b.VineParts()
  return { sites: b.branchMesh(list, small, parts), vines: parts.finish([]) }
}
const { sites, vines } = plant(colonies, false)
function attached() {
  const sim = new m.Simulation()
  sim.terrain = new b.Terrain(face, 6)
  sim.terrain.branches = sites
  sim.terrain.vines = vines
  return sim
}

test('colonization follows exposed triangles across seams without crossing glass, lamps, moving props or gaps', () => {
  const station = { ...base, region: 'Power station' }
  const mesh = new Float32Array([
    ...panel(-5, -1, -1, 6), ...panel(1, 5, -1, 4),
    ...panel(-3, -2, 0, 6, 4), ...panel(2, 3, 0, 6, 7),
  ])
  const plants = grow(mesh, station)
  assert.ok(plants.length > 10 && plants.length <= b.branchLimit)
  assert.equal(b.branchField(mesh, station, false, () => 'mask').length, 0)
  for (const [mat, finish] of [[6, 4], [6, 7], [6.4375, 1], [6 + 17 / 256, 1], [0, -1]])
    assert.equal(grow(new Float32Array(panel(-2, 2, 0, mat, finish)), station).length, 0)
  assert.deepEqual(grow(mesh, station), plants)
  assert.notDeepEqual(grow(mesh, { ...station, terrainSeed: 1 })[0], plants[0])
  let forks = 0, crossed = 0
  for (const { joints, prop } of plants) {
    assert.ok(prop && joints.length <= 32)
    for (const [i, joint] of joints.entries()) {
      const { p, n, children, gate } = joint
      assert.equal(p.z, -1)
      assert.ok(p.y > 0 && p.y <= 5 && Math.abs(p.x) >= 1)
      assert.ok(Math.abs(p.x) <= 2 || Math.abs(p.x) >= 3, 'fitting')
      assert.equal(n.z, 1)
      if (children.length === 2) forks++
      if (!i) continue
      const last = joints[joint.parent]
      assert.ok(joint.parent < i && last.children.includes(i))
      assert.ok(p.distanceTo(last.p) < 0.26)
      assert.equal(joint.depth, last.depth + 1)
      assert.ok(gate <= 62 && (!last.gate || gate > last.gate))
      if (last.children[1] === i) assert.ok(gate > 0)
      const side = (v) => v.y - 5 * ((v.x > 0 ? v.x - 1 : v.x + 5) / 4)
      if (side(p) * side(last.p) < 0) crossed++
    }
  }
  assert.ok(forks > 0 && crossed > 0)
  const preview = grow(mesh, station, true)
  assert.ok(preview.length <= 32 && preview.every((p) => p.joints.length <= 16))
})

test('leaders climb, roots descend and the low draw budget keeps a blend of both', () => {
  const low = colonies.slice(0, b.lowBranchLimit)
  for (const root of [true, false]) {
    const candidates = low.filter((plant) => plant.root === root)
    assert.ok(candidates.length > 12)
    let travel = 0
    for (const { joints } of candidates) {
      let tip = joints[0]
      while (tip.children.length) tip = joints[tip.children[0]]
      travel += (root ? -1 : 1) * (tip.p.y - joints[0].p.y)
    }
    assert.ok(travel / candidates.length > 0.4)
  }
  assert.deepEqual(grow(face, { ...base, quality: 'Low' }), colonies)
  assert.ok(b.settingTags(base).includes('climbing vines'))
  const roots = { ...base, branchRoots: 1 }
  assert.ok(b.settingTags(roots).includes('roots'))
  assert.ok(!b.settingTags(roots).includes('flowers'))
  assert.ok(!b.settingTags({ ...roots, vineReach: 0 }).includes('branching'))
})

test('a new static surface can opt in while the moving parts, lights and windows remain clear', () => {
  for (const finish of [10, 14, 32, 100, 101, 155, 220]) assert.equal(b.branchSupport(5.125, finish, false), 'support')
  for (const finish of [16, 42, 46, 92, 95, 104, 145, 149, 164, 169, 222])
    assert.notEqual(b.branchSupport(5.125, finish, false), 'support')
  const support = new Float32Array(panel(-2, 2, 0, 5.125, 101))
  assert.ok(grow(support).some((plant) => plant.prop && !plant.root))
  const custom = new Float32Array(panel(-2, 2, 0, 45))
  assert.equal(grow(custom).length, 0)
  const plants = b.branchField(custom, base, false, (material) => material === 45 ? 'support' : 'mask')
  assert.ok(plants.length && plants.every((plant) => plant.prop))
})

test('Lamp garden follows the actual battered spillway wall without rooting on glass or lamps', () => {
  const s = { ...base, ...b.branchRecipes['Lamp garden'], region: 'Power station' }
  const data = []
  b.station(s, (a, b, c, material, finish) => {
    for (const p of [a, b, c]) data.push(...p, 0, 0, 0, material, finish)
  })
  const vertices = Float32Array.from(data)
  const plants = grow(vertices, s)
  assert.ok(plants.length >= 48)
  const tri = new Triangle()
  const closest = new Vector3()
  let sloping = 0, holdings = 0
  const contact = ({ p, face, prop, lift }) => {
    assert.ok(prop)
    assert.ok(lift >= 0 && lift <= 0.0286)
    assert.ok([1, 2, 3, 5].includes(vertices[face + 7]))
    tri.a.fromArray(vertices, face)
    tri.b.fromArray(vertices, face + 8)
    tri.c.fromArray(vertices, face + 16)
    assert.ok(tri.closestPointToPoint(p, closest).distanceTo(p) < 1e-5)
  }
  for (const { joints, root } of plants) for (const joint of joints) {
    contact(joint)
    const { p, n, face, hold } = joint
    if (hold) {
      assert.ok(root && hold.p.distanceTo(p) < 0.3)
      contact(hold)
      holdings++
    }
    if (vertices[face + 7] === 2 && n.z > 0.9 && n.y > 0.03) sloping++
  }
  assert.ok(sloping > 20 && holdings > 10)
  const sim = attached()
  sim.terrain.branches = plant(plants, false).sites
  const frame = new Float32Array(b.branchLimit * 2)
  assert.equal(b.branchFrame(s, sim, frame), 0)
  sim.time = s.growSeconds
  b.branchFrame(s, sim, frame)
  assert.ok(frame.some((stage, i) => i % 2 === 0 && stage > 5))
  b.branchFrame({ ...s, vineWall: 0 }, sim, frame)
  assert.ok(frame.every((value) => value === 0))
})

test('the old stem of a plant stays on its support and ends at another plant or an edge', () => {
  let long = 0
  for (const { joints, stem, root, prop } of colonies) {
    let last = joints[0]
    for (const at of stem) {
      assert.equal(at.p.z, 0)
      assert.equal(at.prop, prop)
      assert.ok(Math.abs(at.p.x) <= 3 && at.p.y > 0.1 && at.p.y < 5)
      assert.ok(at.p.distanceTo(last.p) < 0.24)
      last = at
    }
    if (stem.length > 2) {
      long++
      assert.ok(root ? last.p.y > joints[0].p.y : last.p.y < joints[0].p.y)
    }
    for (const { p, lee } of joints) if (lee) {
      assert.equal(lee.length, 4)
      for (const corner of lee) assert.ok(Math.abs(corner.z - 0.004) < 1e-6 && corner.distanceTo(p) < 0.3)
    }
  }
  assert.ok(long > 10)
})

test('every piece of a vine belongs to its plant, waits for the joint it grows on and stays inside its bounds', () => {
  const words = new Float32Array(vines.data), codes = new Uint32Array(vines.data)
  const n = b.pieceWords, { spans, bounds } = vines
  assert.equal(bounds.length, 4 * colonies.length)
  let end = 0
  for (const key of b.vineLists) {
    assert.equal(spans[key][0], end)
    end = spans[key].at(-1)
    assert.ok(spans[key].length === colonies.length + 1 && end > spans[key][0], key)
  }
  assert.equal(end * n, words.length)
  for (const [id, { joints, stem, root }] of colonies.entries()) {
    const deepest = Math.max(...joints.map((joint) => joint.depth)), [x, y, z, r] = bounds.subarray(4 * id)
    const due = [...joints.map(({ p, depth, gate }) => ({ p, depth, gate: gate ? gate + 1 : 0 })), ...stem.map(({ p }) => ({ p, depth: 1, gate: 0 }))]
    for (const key of b.vineLists) for (let i = spans[key][id]; i < spans[key][id + 1]; i++) {
      const at = i * n, code = codes[at + 12]
      assert.equal((code >> 14) & 127, id)
      assert.ok((code & 255) / 8 <= Math.max(2, deepest))
      if (key === 'leaf' || key === 'bloom')
        assert.ok(due.some(({ p, depth, gate }) => gate === ((code >> 8) & 63) && (code & 255) / 8 >= depth - 0.07 &&
          Math.hypot(words[at] - p.x, words[at + 1] - p.y, words[at + 2] - p.z) < 0.06), `${key} ${i} opens before its joint`)
      const points = key === 'shade' ? 12 : 8
      assert.ok(words.subarray(at, at + points).every(Number.isFinite))
      assert.ok(Math.hypot(words[at] - x, words[at + 1] - y, words[at + 2] - z) <= r + 1e-4)
      if (key === 'leaf') assert.equal(!!(code & (1 << 21)), root, 'leaves above roots thin out with the root share')
      if (key === 'bloom') assert.ok(!root && code & (1 << 22))
    }
  }
  const small = plant(colonies, true).vines
  assert.equal(small.spans.fill[0], small.spans.fill.at(-1))
  assert.ok(small.data.byteLength < 0.75 * vines.data.byteLength)
})

test('sections of an old stem stay in growth order even when two joints share a rounded time', () => {
  const codes = new Uint32Array(vines.data)
  let shared = 0
  for (const [site, { stem, root }] of colonies.entries()) {
    assert.ok(stem.length <= 16)
    const copies = root ? 3 : 2
    let last = -1
    for (let j = 0; j < stem.length; j++) {
      const start = vines.spans.wood[site] + copies * j
      const code = codes[start * b.pieceWords + 12]
      assert.equal(code >>> 27, stem.length - 1)
      assert.equal((code >>> 23) & 15, j)
      if (last === (code & 255)) shared++
      last = code & 255
      for (let k = 1; k < copies; k++) assert.equal(codes[(start + k) * b.pieceWords + 12], code)
    }
  }
  assert.ok(shared > 0)
})

test('extra leaves start on the curved stem at its half joint', () => {
  const parts = new b.VineParts()
  const mids = [], fills = []
  // Capture the unquantized tangents as the plant is assembled.
  parts.wood = (a, end, _ra, _rb, leave, arrive) => {
    const delta = leave.clone().sub(arrive).multiplyScalar(a.distanceTo(end) / 8)
    mids.push(a.clone().lerp(end, 0.5).add(delta))
  }
  parts.leaf = (foot, _length, _arm, _wide, _tip, _face, _look, _bend, _code, fill) => {
    if (fill) fills.push(foot)
  }
  b.branchMesh(colonies.slice(0, 12), false, parts)
  assert.ok(fills.length > 20)
  for (const foot of fills) assert.ok(mids.some((mid) => mid.distanceTo(foot) < 1e-6))
})

test('the shapes of leaves, flowers and wood are whole at every level of detail', () => {
  const { points, faces, levels } = b.buildForms()
  assert.ok(points.every(Number.isFinite))
  assert.equal(faces.byteLength % 4, 0, 'the graphics card takes whole words')
  assert.ok(faces.every((i) => i < points.length / b.formFloats) && faces.length % 3 === 0)
  for (let i = 0; i < faces.length; i += 3) assert.equal(new Set(faces.subarray(i, i + 3)).size, 3)
  for (const key of ['leaf', 'flower', 'wood']) {
    const counts = levels.map((level) => level[key].count / 3)
    assert.ok(counts.every((n, i) => !i || n >= counts[i - 1]) && counts[0] <= 10, `${key} ${counts}`)
  }
  for (const tag of [30, 31, 32, 33]) assert.equal(m.identify(tag, base).target, 'Plants')
})

test('all vine forms carry stalks, solid flower centers and unfolded leaf triangles', () => {
  const { points, faces, levels } = b.buildForms()
  const triangles = ({ first, count }, part) => {
    const result = []
    for (let i = first; i < first + count; i += 3) {
      const tri = Array.from(faces.subarray(i, i + 3), (id) => points.subarray(id * b.formFloats, (id + 1) * b.formFloats))
      if (tri[0][5] === b.vineParts.indexOf(part)) result.push(tri)
    }
    return result
  }
  for (const { leaf, flower } of levels) {
    for (const form of [leaf, flower]) {
      const ends = triangles(form, 'stalk').flat().map((p) => p[1])
      assert.ok(ends.includes(0) && ends.includes(1))
    }
    for (const tri of triangles(leaf, 'blade')) for (const w of [0, 0.25, 0.5, 0.75, 1]) {
      const [[x, y], [ax, ay], [bx, by]] = tri.map(([x, y, u, v]) => [x + w * (u - x), y + w * (v - y)])
      const area = (ax - x) * (by - y) - (ay - y) * (bx - x)
      assert.ok(area * Math.sign(x + ax + bx) < -1e-6, 'each blade half keeps its winding from heart to arrow')
    }
    const throat = triangles(flower, 'throat')
    if (!throat.length) {
      const cup = triangles(flower, 'petal')
      assert.ok(cup.length >= 5 && cup.every((tri) => tri.some(([x, y, z, w]) => x === 0 && y === 0 && z === 0 && w === 1)))
      continue
    }
    const floor = throat.filter((tri) => tri.every((p) => p[1] === 0))
    assert.ok(floor.length >= 5 && floor.length % 5 === 0)
    for (const tri of floor) assert.ok(tri.some(([x, , z]) => x === 0 && z === 0))
    assert.equal(throat.filter((tri) => tri.filter((p) => p[1] === 1).length === 2).length, floor.length)
  }
})

test('branch growth is opt-in, routed through zero and stable under extreme LFO, macro and weather edits', () => {
  const off = { ...m.defaults, foliage: true }
  assert.equal(b.hasBranches(off), false)
  const key = m.fieldKey(base)
  assert.notEqual(m.fieldKey(off), key)
  assert.equal(m.fieldKey({ ...base, foliage: false }), m.fieldKey({ ...off, foliage: false }))
  const target = { key: 'branchCover', low: 0, home: 0.5, high: 1, at: 50, curve: 1 }
  const routed = { ...off, routes: { macro1: 1 }, macroMap: [{ label: 'Reach', targets: [target] }] }
  assert.equal(m.fieldKey(routed), key)
  for (const k of branchKeys) {
    assert.ok(m.assignable(k))
    assert.throws(() => m.validateSettings({ ...base, [k]: m.controls[k][2] + 1 }))
  }
  const routes = Object.fromEntries(branchKeys.map((k) => [k, 1]))
  const s = { ...off, shapeA: 'Square', depthA: 100, rateA: 12, syncA: false, routes }
  const sim = attached()
  const output = new Float32Array(2 * b.branchLimit)
  const extrema = new Set()
  for (let i = 0; i < 120; i++) {
    sim.time = i / 120
    const live = m.modulate(s, sim.time)
    extrema.add(live.branchCover)
    assert.equal(m.fieldKey(live), key)
    const n = b.branchFrame(live, sim, output)
    if (!live.branchCover) assert.equal(n, 0)
    for (let j = 0; j < n; j++) {
      assert.ok(output[2 * j] >= 0 && output[2 * j] <= 20)
      assert.ok(output[2 * j + 1] >= 0 && output[2 * j + 1] <= 64)
    }
  }
  assert.deepEqual([...extrema].sort(), [0, 1])
})

test('a wake opens nearby forks, dries out, survives a save and does not affect a rewind or a frozen photo', () => {
  const sim = attached()
  const s = { ...base, wetness: 0, branchThirst: 1, branchPulse: 1, branchMemory: 6, branchForks: 1 }
  const read = (clock, settings = s) => {
    const stages = new Float32Array(2 * b.branchLimit)
    const n = b.branchFrame(settings, clock, stages)
    return stages.slice(0, 2 * n)
  }
  sim.time = 1
  const dry = read(sim)
  const picture = sim.forkForPhoto()
  sim.splash(new Vector3(-2, 0, 0), s)
  sim.time = 2
  const wet = read(sim)
  const supply = (frame) => frame.filter((_, i) => i % 2)
  assert.ok(supply(dry).every((v) => v === 0))
  assert.ok(supply(wet).some((v) => v > 40))
  assert.ok(supply(wet).some((v, i) => v === 0 && sites[i].x > 1))
  assert.deepEqual(read(picture), dry)
  assert.deepEqual(read(sim, { ...s, branchPulse: 0 }), dry)
  assert.deepEqual(read(sim, { ...s, branchForks: 0 }), dry)
  const text = m.sceneJSON(s, new m.CameraRig(), sim, 0)
  const out = attached()
  const restored = m.restoreScene(text, new m.CameraRig(), out)
  assert.deepEqual(read(out, restored.settings), wet)
  sim.time = 7.1
  assert.deepEqual(read(sim), dry)
  sim.time = 0.5
  assert.deepEqual(read(sim), dry)
  const rain = { ...s, weather: 'Rain', rain: 100 }
  assert.ok(supply(read(sim, rain)).some((v) => v > 40))
  assert.deepEqual(read(sim, { ...rain, weather: 'Clear' }), dry)
  const sunny = { ...base, sun: 180, elevation: 25, branchThirst: 1, branchRoots: 0.5 }
  const shade = read(sim, { ...sunny, sun: 0 })
  assert.ok(supply(read(sim, sunny)).some((v, i) => v < supply(shade)[i]))
  assert.deepEqual(read(sim, { ...sunny, sunlight: 0 }), shade)
  const spray = { ...base, flow: 16, spray: 125, wetness: 60, freeze: 0, branchThirst: 1 }
  const dryAir = { ...spray, wind: 4, airTemp: 35 }
  const mist = supply(read(sim, spray))
  for (const weather of [dryAir, { ...spray, freeze: 100 }, { ...spray, flow: 0 }]) {
    const less = supply(read(sim, weather))
    assert.ok(less.every((v, i) => v <= mist[i]) && less.some((v, i) => v < mist[i]))
  }
})

test('growth accents clock the synth on real new forks at the same ordinals across frame rates', () => {
  const visual = { ...base, ...b.branchRecipes['Rain bells'], timeScale: 1 }
  const s = m.validateSettings({ ...visual, ...b.branchMusic(visual) })
  assert.equal(s.chainLanes.audioSynth, 27)
  assert.equal(s.chainLanes.audioSynthTone, 26)
  assert.equal(s.chainLanes.vineGlow, 27)
  assert.equal(b.sceneMask(s), 1 << b.sensorIndex(26))
  const run = (frames) => {
    const sim = attached()
    const chain = new b.Sidechain(() => assert.fail('external input'), () => s)
    chain.syncWater(sim, s)
    const clock = new b.SceneClock((lane) => chain.scene.trigger(lane))
    const notes = []
    let peak = 0
    for (let i = 0; i < frames * 12; i++) {
      sim.advance(1 / frames, s)
      const live = m.modulate(s, sim.signalTime, chain)
      peak = Math.max(peak, live.audioSynth)
      assert.ok(clock.update(live, (ordinal) => notes.push(ordinal)))
    }
    assert.ok(peak > 0 && notes.length > 2)
    assert.equal(chain.pickup, undefined)
    assert.ok(chain.lane(26) > 0)
    const atRest = chain.lane(26)
    sim.paused = true
    sim.advance(1, s)
    assert.equal(chain.lane(26), atRest)
    sim.paused = false
    const count = chain.scene.trigger(27).count
    sim.time = 1000
    sim.tick(s)
    assert.equal(chain.scene.trigger(27).count, count)
    assert.equal(chain.lane(27), 0, 'no hanging trigger after a seek')
    sim.tick({ ...s, branchCover: 0 })
    assert.equal(chain.lane(26), 0)
    assert.equal(chain.lane(27), 0)
    sim.tick({ ...s, growSeconds: 0 })
    assert.equal(chain.lane(27), 0, 'no replay when enabling a mature plant')
    sim.tick({ ...s, vineRock: 0, vineWall: 0 })
    assert.equal(chain.lane(26), 0, 'muted surfaces release both lanes')
    assert.equal(chain.lane(27), 0)
    return notes
  }
  assert.deepEqual(run(24), run(120))
})

test('silent mature shoots stay silent across detail changes, bank changes and clock jumps', () => {
  const sim = attached()
  const s = { ...base, branchCover: 1, branchRoots: 0.5, branchThirst: 0, branchForks: 1, quality: 'High' }
  const sensor = new b.BranchSensor()
  const tick = (patch = {}) => {
    sim.time += 1 / 120
    sensor.sample({ ...s, ...patch }, sim, 1 / 120)
    return sensor.hit
  }
  assert.ok(sites.length > 48)
  assert.equal(tick(), 0)
  assert.equal(tick({ quality: 'Low' }), 0)
  assert.equal(tick(), 0)
  assert.equal(tick({ branchForks: 0 }), 0)
  assert.ok(tick() > 0, 'new growth')
  assert.equal(tick(), 0)
  assert.equal(tick({ branchForks: 0 }), 0)
  sim.time = 500
  assert.equal(tick(), 0)
  assert.equal(tick({ branchForks: 0 }), 0)
  sim.time = 0
  assert.equal(tick(), 0)
  assert.equal(tick({ branchForks: 0 }), 0)
  sim.terrain.branches = [...sites]
  assert.equal(tick(), 0)
})

test('branch recipes use ordinary knobs and preserve occupied routes, strips and master level', () => {
  for (const recipe of Object.values(b.branchRecipes)) {
    const s = m.validateSettings({ ...base, ...recipe })
    const linked = m.applyPatch(s, b.branchMusic(s))
    const text = m.sceneJSON(linked, new m.CameraRig(), new m.Simulation(), 0)
    const saved = m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
    for (const k of Object.keys(recipe)) assert.equal(saved[k], recipe[k])
    assert.deepEqual(saved.chainLanes, linked.chainLanes)
    assert.equal(saved.audioLevel, s.audioLevel)
    assert.deepEqual(b.branchMusic(linked), {})
    const math = m.equations(linked, 3)['Wind & leaves']
    assert.ok(math.find((entry) => entry.label === 'Branching site limit'))
    assert.ok(math.every((entry) => Number.isFinite(entry.value)))
  }
  const prior = {
    ...base, routes: { audioSynth: 1, audioSynthTone: 16, vineGlow: 16 },
    chainLanes: { audioSynthTone: 4, vineGlow: 12 },
    routeAmounts: { audioSynth: { 1: 0.2 }, vineGlow: { 16: 0.38 } },
    routeRanges: { audioSynth: { 16: { min: 0, max: 0, curve: 1, scale: 1 } } },
  }
  const patch = b.branchMusic(prior)
  assert.equal(patch.sceneCooldown, undefined)
  assert.equal(b.branchMusic({ ...base, sceneCooldown: 140 }).sceneCooldown, undefined)
  assert.equal(b.branchMusic(base).sceneCooldown, 260)
  assert.equal(patch.routes.audioSynth, 17)
  assert.equal(patch.routeAmounts.audioSynth[1], 0.2)
  assert.equal(patch.routeRanges.audioSynth?.[16], undefined)
  assert.ok(prior.routeRanges.audioSynth[16])
  assert.equal(patch.chainLanes.audioSynthTone, 4)
  assert.equal(patch.chainLanes.vineGlow, 12)
  assert.equal(patch.routeAmounts.vineGlow[16], 0.38)
})

test('small changes in a moving growth front respect the shadow budget and paused edits respond immediately', () => {
  const sim = attached()
  const { device } = setup(base)
  const draw = new b.BranchDraw(device, {}, false)
  const s = { ...base, quality: 'Low', shadows: true, branchThirst: 0 }
  draw.update(s, sim, 8)
  const revision = draw.revision
  s.branchForks -= 0.02
  sim.time = 1 / 60
  draw.update(s, sim, 8)
  assert.equal(draw.revision, revision)
  sim.time = 1 / 8
  draw.update(s, sim, 8)
  assert.equal(draw.revision, revision + 1)
  sim.paused = true
  draw.update({ ...s, branchCover: 0 }, sim, 8)
  assert.equal(draw.revision, revision + 2)
  assert.ok(draw.frame.every((v) => !v))
  draw.update({ ...s, shadows: false }, sim, 8)
  assert.equal(draw.revision, revision + 2)
  sim.paused = false
  sim.time += 1 / 120
  draw.update(s, sim, 8)
  sim.time += 1 / 120
  draw.update({ ...s, branchCover: 0 }, sim, 8)
  assert.equal(draw.revision, revision + 4, 'a hard bypass never leaves a detached shadow')
})

test('the sun, the pool and the camera draw the same plants, and low detail leaves out whole plants', () => {
  const { s, device, maps, output, rig, renderer, sim } = setup({
    ...base, quality: 'High', branchRoots: 0.5, branchCover: 1, vineRock: 1, vineWall: 1, shadows: true,
    reflection: 100, routes: { branchCover: 1 },
  })
  try {
    const terrain = sim.terrain
    const { branches: plans, vines: { spans } } = terrain
    assert.ok(plans.length > b.branchBudget({ ...s, quality: 'Low' }))
    const draw = (changes = {}) => {
      const state = { ...s, ...changes }
      device.log.uniforms.length = device.log.draws.length = 0
      renderer.render(output, rig, sim, state, 0)
      assert.equal(terrain, sim.terrain)
      const frames = device.log.uniforms.filter((u) => u.length === globalsLength)
      assert.equal(frames.length, 2)
      const phase = readGlobal(frames[0], 'shoots')
      assert.deepEqual(phase, readGlobal(frames[1], 'shoots'))
      assert.equal(phase.length, 2 * b.branchLimit)
      const pieces = (entry) => device.log.draws.filter(([vs]) => vs === entry).reduce((sum, call) => sum + call[3], 0)
      return { sun: pieces('vineSun'), seen: pieces('vineVS'), phase }
    }
    const upTo = (n, keys) => keys.reduce((sum, key) => sum + spans[key][n] - spans[key][0], 0)
    const full = draw()
    assert.ok(full.phase.every((v) => v > 0))
    assert.equal(full.sun, upTo(plans.length, ['wood', 'leaf', 'fill', 'bloom']))
    assert.ok(full.seen > 0 && full.seen < 2 * full.sun, 'plants out of sight are left out')
    assert.equal(draw().sun, 0, 'paused shadow reused')
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, reflection: 0 }, 0)
    const alone = device.log.draws.filter(([vs]) => vs === 'vineVS').reduce((sum, call) => sum + call[3], 0)
    assert.ok(alone > 0 && alone < full.seen, 'the pool draws them too')
    const low = draw({ quality: 'Low' })
    const bare = draw({ branchCover: 0 })
    const n = b.branchBudget({ ...s, quality: 'Low' })
    assert.ok(bare.phase.every((v) => !v))
    assert.deepEqual([bare.sun, bare.seen], [0, 0])
    assert.deepEqual(low.phase.slice(0, 2 * n), full.phase.slice(0, 2 * n))
    assert.ok(low.phase.slice(2 * n).every((v) => !v))
    assert.equal(low.sun, upTo(n, ['wood', 'leaf', 'bloom']))
    assert.deepEqual(draw().phase, full.phase)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

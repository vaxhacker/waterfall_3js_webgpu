import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { palmKinds, palmPlaces } from './packages/waterfall-core/src/sim/palms'
      export { findGround, growPalms, palmRoots, standPalms } from './packages/waterfall-core/src/gpu/palm-sites'
      export { palmLooks } from './packages/waterfall-core/src/ui/frondz-settings'
      export { alongTrunk } from './packages/waterfall-core/src/gpu/palm-view'
      export { rootedPatches } from './packages/waterfall-core/src/gpu/planting'
      export { hash } from './packages/waterfall-core/src/gpu/tree-roots'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export * from './packages/waterfall-core/src/sim/built-space'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { palmKinds, palmPlaces, findGround, growPalms, palmRoots, standPalms, palmLooks, alongTrunk, rootedPatches, hash, Terrain, Buildings, builtSpace, freeOfBuildings } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** The faces of the buildings on a land, in columns of a meter by a meter. */
function facesOf({ vertices, solidCount }) {
  const columns = new Map()
  for (let i = 0; i < 8 * solidCount; i += 24) {
    // Rock and ground are below 1, and 4 is the bed inside the steps.
    if (vertices[i + 6] <= 1 || vertices[i + 6] === 4) continue
    const face = [0, 8, 16].map((k) => [vertices[i + k], vertices[i + k + 1], vertices[i + k + 2]])
    const [x, z] = [0, 2].map((axis) => face.map((corner) => corner[axis]))
    for (let a = Math.floor(Math.min(...x)); a <= Math.max(...x); a++) for (let b = Math.floor(Math.min(...z)); b <= Math.max(...z); b++) {
      const key = `${a} ${b}`
      if (!columns.has(key)) columns.set(key, [])
      columns.get(key).push(face)
    }
  }
  return columns
}
const less = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** Whether a line of a palm goes through a face of a building. */
function strikes(line, columns) {
  return line.slice(1).some((to, i) => {
    const from = line[i], way = less(to, from), near = new Set([from, to].flatMap(([x, , z]) => columns.get(`${Math.floor(x)} ${Math.floor(z)}`) ?? []))
    return [...near].some(([a, b, c]) => {
      const u = less(b, a), v = less(c, a), p = cross(way, v), size = dot(u, p)
      if (Math.abs(size) < 1e-12) return false
      const s = less(from, a), q = cross(s, u), across = dot(s, p) / size, along = dot(way, q) / size, t = dot(v, q) / size
      return across >= 0 && along >= 0 && across + along <= 1 && t >= 0 && t <= 1
    })
  })
}
const steps = Array.from({ length: 13 }, (_, i) => i / 12)
/** Four lines up the bark and the rib of every frond of a plain palm, as palms.wgsl draws them. */
function plainPalm(s, [x, y, z, side], i, room = 0) {
  const phase = 13.71 * i + .7, height = (2.8 + 1.7 * hash(phase)) * s.palmHeight
  const axis = (t) => [x - side * height * s.palmLean * (t - .65 * s.palmCurve * t * (1 - t)), y + height * t, z + .31 * Math.sin(4 * t + phase) * t]
  const bark = (t) => s.palmGirth * (.146 * (1 - s.palmTaper * t) + .084 * Math.exp(-12 * t)) + room
  // It starts in the ground, under the steps of some buildings.
  const trunk = [0, 1, 2, 3].map((k) => steps.slice(1).map((t) => axis(t).map((v, n) => v + bark(t) * [Math.cos(k * Math.PI / 2), 0, Math.sin(k * Math.PI / 2)][n])))
  return [...trunk, ...Array.from({ length: Math.floor(s.palmFronds) }, (_, k) => {
    const age = (k + 1) / s.palmFronds, angle = phase + (k + 1) * 2.39996 + s.palmTwist * Math.PI / 180, own = hash(angle)
    const [a, b] = [Math.cos(angle), Math.sin(angle)], reach = s.palmReach * s.palmHeight * (1.18 + .43 * own + .83 * age), aside = .3 * reach * (7 * own % 1 - .5)
    const foot = axis(1 - .05 * age), rise = [a * reach, s.palmHeight * (1.95 - .67 * age), b * reach], fall = [-b * aside, -s.palmHeight * s.palmDroop * (.96 + 1.48 * age), a * aside]
    return steps.map((t) => foot.map((v, n) => v + t * (rise[n] + t * fall[n])))
  })]
}

/** Every scene with palms and something built, or with a sea arch. */
const scenes = m.presets.map(({ name }, i) => ({ name, s: m.preset(i) })).filter(({ s }) => s.palms >= 1)
  .map((scene) => ({ ...scene, faces: facesOf(m.landscapes.read(scene.s)) })).filter(({ faces }) => faces.size)
/** The renderer of a scene after its first frame. */
function drawn(scene) {
  const { renderer, output, rig, sim, s } = setup(scene)
  renderer.render(output, rig, sim, s, 0)
  return renderer
}

const arched = scenes.filter(({ s }) => s.region === 'Sea arch')
test('no palm of a scene grows into a column or a step', () => {
  // Scenes come and go, but enough of them must be left for this to mean something.
  assert.ok(scenes.length >= 10 && arched.length, `${scenes.length} scenes have both, ${arched.length} with a sea arch`)
  for (const { name, s, faces } of scenes) if (s.region !== 'Sea arch') {
    const renderer = drawn(s)
    for (let i = 0; i < Math.floor(s.palms); i++) {
      const root = renderer.objects.roots.subarray(4 * i, 4 * i + 4)
      assert.ok(root[1] > -50, `${name}: palm ${i + 1} has a place`)
      assert.ok(!plainPalm(s, root, i).some((line) => strikes(line, faces)), `${name}: palm ${i + 1} is clear of what is built`)
    }
    renderer.destroy()
  }
})

test('under a sea arch no trunk grows into the rock, no more fronds do than before, and a clear trunk stays', () => {
  const rooted = new Float32Array(128)
  for (const { name, s, faces } of arched) {
    const renderer = drawn(s), fronds = [0, 0]
    rootedPatches(s, renderer.terrain, rooted)
    for (let i = 0; i < Math.floor(s.palms); i++) {
      const [old, own] = [rooted, renderer.objects.roots].map((all) => all.subarray(4 * i, 4 * i + 4)), moved = Math.hypot(own[0] - old[0], own[2] - old[2])
      // A palm may grow at the foot of the rock, so a trunk counts from half a meter up.
      const [before, now] = [old, own].map((root) => plainPalm(s, root, i).map((line, k) => strikes(k < 4 ? line.slice(1) : line, faces)))
      assert.ok(own[1] > -50 && !now.slice(0, 4).includes(true), `${name}: palm ${i + 1} has a place with its trunk clear of the rock`)
      // Or closer to the rock than a hand's breadth or two.
      const inRock = plainPalm(s, old, i, .25).slice(0, 4).some((line) => strikes(line.slice(1), faces))
      assert.ok(!moved || inRock, `${name}: palm ${i + 1} moves ${moved.toFixed(1)} m though its trunk was clear`)
      for (const [k, hits] of [before, now].entries()) fronds[k] += hits.slice(4).filter(Boolean).length
    }
    assert.ok(fronds[1] <= fronds[0], `${name}: ${fronds[1]} fronds in the rock, ${fronds[0]} before`)
    renderer.destroy()
  }
})

test('an upright picture of the ruins has a palm in it', () => {
  for (const { name, s } of scenes.filter(({ s }) => s.region === 'Ancient ruins')) {
    const renderer = drawn(s), rig = new m.CameraRig()
    rig.frame(s)
    rig.update(390 / 844, s.fov, 0, s)
    rig.camera.updateMatrixWorld()
    const crowns = [0, 1, 2, 3].map((i) => new Vector3(...plainPalm(s, renderer.objects.roots.subarray(4 * i, 4 * i + 4), i)[0].at(-1)).project(rig.camera))
    assert.ok(crowns.some(({ x, y, z }) => Math.abs(x) < .8 && Math.abs(y) < .9 && z < 1), name)
    renderer.destroy()
  }
})

const cities = ['Blackwater Exchange', 'Rain Debt', 'Caustic Violet', 'The Cobalt Works', 'Last Watch']
/** A land with this many palms, and where they were rooted before they made room. */
function planted(name, palms) {
  const s = { ...m.preset(m.presets.findIndex((scene) => scene.name === name)), palms }, land = m.landscapes.read(s), rooted = new Float32Array(128)
  rootedPatches(s, land.terrain, rooted)
  return { s, land, terrain: land.terrain, rooted, roots: palmRoots(s, land.terrain, rooted) }
}

test('whoever asks for palms in a city gets them, close to where they always stood and in fewer walls', () => {
  let before = 0, now = 0
  for (const name of cities) {
    const { s, land, terrain, rooted, roots } = planted(name, 12), faces = facesOf(land)
    /** Whether a trunk goes through a wall over the decks. */
    const walled = (root, i) => plainPalm(s, root, i).slice(0, 4).some((line) => strikes(line.filter(([, y]) => y > root[1] + 1.5), faces))
    for (let i = 0; i < 12; i++) {
      const [old, own] = [rooted, roots].map((all) => all.subarray(4 * i, 4 * i + 4))
      if (old[1] < -50) continue
      assert.ok(own[1] > -50 && Math.hypot(own[0] - old[0], own[2] - old[2]) < 2.6, `${name}: palm ${i + 1}`)
      before += walled(old, i)
      now += walled(own, i)
    }
    for (const [look, patch] of Object.entries(palmLooks)) {
      const palms = standPalms({ ...s, ...patch }, terrain, roots).filter(Boolean).length
      assert.ok(palms > .6 * patch.palms, `${name} · ${look}: ${palms} of ${patch.palms} palms`)
    }
  }
  assert.ok(now < .6 * before, `${now} trunks in walls, ${before} before`)
})

test('where walls leave no free place at all, palms stay', () => {
  const { s, terrain, rooted, roots } = planted('300% Electronica', 12)
  terrain.buildings = new Buildings({ city: false, close: false }, () => new Uint32Array(terrain.heights.length).fill(0xffffffff))
  assert.deepEqual(palmRoots(s, terrain, rooted), rooted)
  for (const [look, patch] of Object.entries(palmLooks)) {
    const palms = standPalms({ ...s, ...patch }, terrain, roots).filter(Boolean).length
    assert.ok(palms > .6 * patch.palms, `${look}: ${palms} of ${patch.palms} palms`)
  }
})

test('a palm goes along with a slider and does not jump about among buildings', () => {
  for (const name of ['300% Electronica', 'The Wind Gallery']) {
    const { s, terrain, roots } = planted(name, 6)
    for (const [key, from, to] of [['palmDistance', -1, 1], ['palmSpread', .4, 2]]) {
      let last
      for (let step = 0; step <= Math.round((to - from) / .05); step++) {
        const at = +(from + .05 * step).toFixed(2), ground = findGround({ ...s, [key]: at }, terrain, roots)
        ground.forEach((palm, i) => {
          const far = last ? Math.hypot(palm.x - last[i].x, palm.z - last[i].z) : 0
          assert.ok(far < 5, `${name}, ${key} ${at}: palm ${i + 1} moves ${far.toFixed(1)} m`)
        })
        last = ground
      }
    }
  }
})

test('nobody looks for buildings before a palm is there', () => {
  let asked = 0
  const { s, terrain, rooted } = planted('300% Electronica', 0), { space } = terrain.buildings
  terrain.buildings = new Buildings({ city: false, close: false }, () => { asked++; return space })
  assert.equal(findGround(s, terrain, rooted).length, 0)
  const { renderer, output, rig, sim } = setup(s)
  renderer.render(output, rig, sim, s, 0)
  assert.equal(asked, 0)
  renderer.destroy()
  palmRoots({ ...s, palms: 4 }, terrain, rooted)
  findGround({ ...s, palms: 4 }, terrain, rooted)
  assert.equal(asked, 1)
})

test('a phone knows the buildings without keeping the vertices', () => {
  const s = m.preset(m.presets.findIndex(({ name }) => name === '300% Electronica')), { terrain, vertices } = m.prepare(s, false, undefined, true)
  vertices.fill(0)
  assert.ok(terrain.buildings.space)
  // Without a palm it has not looked yet, and draws up the land once more when the first one comes.
  assert.deepEqual(m.prepare({ ...s, palms: 0 }, false, undefined, true).terrain.buildings.space, terrain.buildings.space)
})

test('a palm that was clear already keeps its place', () => {
  // The test of the sea arches above says the same for those.
  const rooted = new Float32Array(128), places = (roots, s) => [...roots.subarray(0, 4 * s.palms)]
  for (const { name, s } of scenes) if (!['Ancient ruins', 'Sea arch'].includes(s.region) && !/Ibis|Mark/.test(name)) {
    const renderer = drawn(s)
    rootedPatches(s, renderer.terrain, rooted)
    assert.deepEqual(places(renderer.objects.roots, s), places(rooted, s), name)
    renderer.destroy()
  }
})

test('nor does the trunk of any other kind, wherever palms are told to stand', () => {
  for (const [name, count] of [['300% Electronica', 8], ['The Wind Gallery', 16], ['Turbine House', 16]]) {
    const { s, land, terrain, roots } = planted(name, count), faces = facesOf(land)
    for (const palmPlace of palmPlaces) for (const palmKind of palmKinds) {
      const look = { ...s, palmPlace, palmKind }, palms = growPalms(look, findGround(look, terrain, roots))
      assert.ok(palms.length > .7 * count, `${name} · ${palmPlace}: ${palms.length} palms`)
      for (const palm of palms) assert.ok(!strikes(steps.slice(1).map((t) => alongTrunk(palm, t)), faces), `${name} · ${palmPlace} · ${palmKind}: at ${palm.x.toFixed(1)}, ${palm.z.toFixed(1)}`)
    }
  }
})

test('space is free beside a wall, above it and under a beam', () => {
  const quad = (a, b, c, d, material) => [a, b, c, a, c, d].flatMap((corner) => [...corner, 0, 0, 1, material, 1])
  const wall = quad([-2, 0, 3], [2, 0, 3], [2, 3, 3], [-2, 3, 3], 6), beam = quad([-2, 5, 6], [2, 5, 6], [2, 5, 7], [-2, 5, 7], 6)
  const terrain = new Terrain(new Float32Array(), 0), vertices = new Float32Array([...wall, ...beam, ...quad([-9, 0, 9], [9, 0, 9], [9, 0, -9], [-9, 0, -9], 0)])
  const free = (...ball) => freeOfBuildings(terrain, ...ball)
  assert.ok(free(0, 1, 3, .5), 'before anything is built')
  assert.equal(builtSpace(terrain, vertices, { parts: [[12, 18]] }), undefined, 'ground is not built')
  terrain.buildings = new Buildings({ city: false, close: false }, () => builtSpace(terrain, vertices, { parts: [[0, 12]] }))
  assert.deepEqual([free(0, 1, 3, .5), free(0, 1, 4, 1.2), free(0, 1, 4, .7), free(0, 4.4, 3, .9), free(0, 4.4, 3, 1.8), free(3, 1, 3, .8)], [false, false, true, true, false, true])
  assert.deepEqual([free(0, 2, 6.5, 2), free(0, 4.5, 6.5, .8)], [true, false])
  const started = performance.now(), far = quad([-9000, -50, 3], [9000, -50, 3], [9000, 900, 3], [-9000, 900, 3], 6)
  terrain.buildings = new Buildings({ city: false, close: false }, () => builtSpace(terrain, new Float32Array(far), { parts: [[0, 6]] }))
  assert.equal(free(9, 9, 3, .5), false)
  assert.ok(performance.now() - started < 1000, 'a tower costs no more than the part of it near the pool')
  assert.ok(free(9, 9, 4, .5))
})

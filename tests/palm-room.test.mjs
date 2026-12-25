import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { palmKinds, palmPlaces } from './src/sim/palms'
      export { findGround, growPalms, palmRoots, standPalms } from './src/gpu/palm-sites'
      export { palmLooks } from './src/ui/frondz-settings'
      export { alongTrunk } from './src/gpu/palm-view'
      export { rootedPatches } from './src/gpu/planting'
      export { hash } from './src/gpu/tree-roots'
      export { Terrain } from './src/sim/terrain'
      export * from './src/sim/built-space'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { palmKinds, palmPlaces, findGround, growPalms, palmRoots, standPalms, palmLooks, alongTrunk, rootedPatches, hash, Terrain, builtSpace, freeOfBuildings } =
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
function plainPalm(s, [x, y, z, side], i) {
  const phase = 13.71 * i + .7, height = (2.8 + 1.7 * hash(phase)) * s.palmHeight
  const axis = (t) => [x - side * height * s.palmLean * (t - .65 * s.palmCurve * t * (1 - t)), y + height * t, z + .31 * Math.sin(4 * t + phase) * t]
  const bark = (t) => s.palmGirth * (.146 * (1 - s.palmTaper * t) + .084 * Math.exp(-12 * t))
  // It starts in the ground, under the steps of some buildings.
  const trunk = [0, 1, 2, 3].map((k) => steps.slice(1).map((t) => axis(t).map((v, n) => v + bark(t) * [Math.cos(k * Math.PI / 2), 0, Math.sin(k * Math.PI / 2)][n])))
  return [...trunk, ...Array.from({ length: Math.floor(s.palmFronds) }, (_, k) => {
    const age = (k + 1) / s.palmFronds, angle = phase + (k + 1) * 2.39996 + s.palmTwist * Math.PI / 180, own = hash(angle)
    const [a, b] = [Math.cos(angle), Math.sin(angle)], reach = s.palmReach * s.palmHeight * (1.18 + .43 * own + .83 * age), aside = .3 * reach * (7 * own % 1 - .5)
    const foot = axis(1 - .05 * age), rise = [a * reach, s.palmHeight * (1.95 - .67 * age), b * reach], fall = [-b * aside, -s.palmHeight * s.palmDroop * (.96 + 1.48 * age), a * aside]
    return steps.map((t) => foot.map((v, n) => v + t * (rise[n] + t * fall[n])))
  })]
}

/** Every scene with palms and something built. A sea arch is rock. */
const scenes = m.presets.map(({ name }, i) => ({ name, s: m.preset(i) })).filter(({ s }) => s.palms >= 1 && s.region !== 'Sea arch')
  .map((scene) => ({ ...scene, faces: facesOf(m.landscapes.read(scene.s)) })).filter(({ faces }) => faces.size)
/** The renderer of a scene after its first frame. */
function drawn(scene) {
  const { renderer, output, rig, sim, s } = setup(scene)
  renderer.render(output, rig, sim, s, 0)
  return renderer
}

test('no palm of a scene grows into a column, a step or an arch', () => {
  assert.ok(scenes.length >= 10, `${scenes.length} scenes have both`)
  for (const { name, s, faces } of scenes) {
    const renderer = drawn(s)
    for (let i = 0; i < Math.floor(s.palms); i++) {
      const root = renderer.roots.subarray(4 * i, 4 * i + 4)
      assert.ok(root[1] > -50, `${name}: palm ${i + 1} has a place`)
      assert.ok(!plainPalm(s, root, i).some((line) => strikes(line, faces)), `${name}: palm ${i + 1} is clear of what is built`)
    }
    renderer.destroy()
  }
})

test('an upright picture of the ruins has a palm in it', () => {
  for (const { name, s } of scenes.filter(({ s }) => s.region === 'Ancient ruins')) {
    const renderer = drawn(s), rig = new m.CameraRig()
    rig.frame(s)
    rig.update(390 / 844, s.fov, 0, s)
    rig.camera.updateMatrixWorld()
    const crowns = [0, 1, 2, 3].map((i) => new Vector3(...plainPalm(s, renderer.roots.subarray(4 * i, 4 * i + 4), i)[0].at(-1)).project(rig.camera))
    assert.ok(crowns.some(({ x, y, z }) => Math.abs(x) < .8 && Math.abs(y) < .9 && z < 1), name)
    renderer.destroy()
  }
})

test('whoever asks for palms in a city gets them, and fewer in its walls', () => {
  for (const name of ['Caustic Violet', 'Last Watch']) {
    const s = { ...m.preset(m.presets.findIndex((scene) => scene.name === name)), palms: 12 }, land = m.landscapes.read(s), faces = facesOf(land), rooted = new Float32Array(128)
    rootedPatches(s, land.terrain, rooted)
    const roots = palmRoots(s, land.terrain, rooted), numbers = [...Array(12).keys()].filter((i) => rooted[4 * i + 1] > -50)
    assert.ok(numbers.every((i) => roots[4 * i + 1] > -50), name)
    /** How many trunks go through a wall. */
    const walled = (all) => numbers.filter((i) => plainPalm(s, all.subarray(4 * i, 4 * i + 4), i).slice(0, 4).some((line) => strikes(line, faces))).length
    assert.ok(walled(roots) < walled(rooted), `${name}: ${walled(roots)} trunks in walls, ${walled(rooted)} before`)
    for (const [look, patch] of Object.entries(palmLooks)) {
      const palms = standPalms({ ...s, ...patch }, land.terrain, roots).filter(Boolean).length
      assert.ok(palms > .6 * patch.palms, `${name} · ${look}: ${palms} of ${patch.palms} palms`)
    }
  }
})

test('a palm that was clear already keeps its place', () => {
  const rooted = new Float32Array(128), places = (roots, s) => [...roots.subarray(0, 4 * s.palms)]
  for (const { name, s } of scenes) if (s.region !== 'Ancient ruins' && !/Ibis|Mark|Meridian/.test(name)) {
    const renderer = drawn(s)
    rootedPatches(s, renderer.terrain, rooted)
    assert.deepEqual(places(renderer.roots, s), places(rooted, s), name)
    renderer.destroy()
  }
})

test('nor does the trunk of any other kind, wherever palms are told to stand', () => {
  const { s, faces } = scenes.find(({ name }) => name === '300% Electronica'), renderer = drawn(s)
  for (const palmPlace of palmPlaces) for (const palmKind of palmKinds) {
    const look = { ...s, palms: 8, palmPlace, palmKind }, palms = growPalms(look, findGround(look, renderer.terrain, renderer.roots))
    assert.ok(palms.length >= 6, `${palmPlace}: ${palms.length} palms`)
    for (const palm of palms) assert.ok(!strikes(steps.slice(1).map((t) => alongTrunk(palm, t)), faces), `${palmPlace} · ${palmKind}: at ${palm.x.toFixed(1)}, ${palm.z.toFixed(1)}`)
  }
  renderer.destroy()
})

test('space is free beside a wall, above it and under a beam', () => {
  const quad = (a, b, c, d, material) => [a, b, c, a, c, d].flatMap((corner) => [...corner, 0, 0, 1, material, 1])
  const wall = quad([-2, 0, 3], [2, 0, 3], [2, 3, 3], [-2, 3, 3], 6), beam = quad([-2, 5, 6], [2, 5, 6], [2, 5, 7], [-2, 5, 7], 6)
  const terrain = new Terrain(new Float32Array(), 0), vertices = new Float32Array([...wall, ...beam, ...quad([-9, 0, 9], [9, 0, 9], [9, 0, -9], [-9, 0, -9], 0)])
  const free = (...ball) => freeOfBuildings(terrain, ...ball)
  assert.ok(free(0, 1, 3, .5), 'before anything is built')
  assert.equal(builtSpace(terrain, vertices, [[12, 18]]), undefined, 'ground is not built')
  terrain.built = builtSpace(terrain, vertices, [[0, 12]])
  assert.deepEqual([free(0, 1, 3, .5), free(0, 1, 4, 1.2), free(0, 1, 4, .7), free(0, 4.4, 3, .9), free(0, 4.4, 3, 1.8), free(3, 1, 3, .8)], [false, false, true, true, false, true])
  assert.deepEqual([free(0, 2, 6.5, 2), free(0, 4.5, 6.5, .8)], [true, false])
  const started = performance.now(), far = quad([-9000, -50, 3], [9000, -50, 3], [9000, 900, 3], [-9000, 900, 3], 6)
  terrain.built = builtSpace(terrain, new Float32Array(far), [[0, 6]])
  assert.ok(performance.now() - started < 200, 'a tower costs no more than the part of it near the pool')
  assert.deepEqual([free(9, 9, 3, .5), free(9, 9, 4, .5)], [false, true])
})

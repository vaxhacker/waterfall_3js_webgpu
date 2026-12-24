import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { prepare } from './src/gpu/preparation'
      export { bedKey, fieldKey } from './src/gpu/field'
      export { overhangs, lakeCliffMesh } from './src/gpu/lake-cliff'
      export { cliffForm, cliffVeer, lakeCliff, lakeCliffProfile, lakeCliffUniforms } from './src/sim/lake-cliff'
      export { rockOut } from './src/sim/rock-profile'
      export { slideFront } from './src/sim/rock-slide'
      export { regions } from './src/sim/setting-options'
      export { lakeCliffBank } from './src/ui/lake-cliff'
      export { settingLocations } from './src/ui/setting-locations'
      export { preset, presets } from './src/sim/settings'
      export { randomScene, restoreScene, sceneJSON, validateSettings } from './src/sim/config'
      export { shuffleDefaults } from './src/sim/random'
      export { readShare, shareURL } from './src/sim/share'
      export { CameraRig } from './src/sim/camera'
      export { Simulation } from './src/sim/dynamics'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const lake = { ...m.preset(0), region: 'Lake cliff', foliage: false, riverEnabled: false }
const cliffs = m.lakeCliffBank.recipes.map(({ name, patch }) => [name, { ...lake, ...patch }])

test('the formation comes last, so older links keep their number', () => {
  assert.equal(m.regions.at(-1), 'Lake cliff')
  assert.equal(m.regions.length, 15)
})

test('its settings touch no other landscape', () => {
  const plain = { ...m.preset(0), foliage: false }
  const other = { ...plain, cliffBelly: -70, cliffShore: 50, cliffCap: 1.2, cliffCaves: 90, cliffLedges: 10, cliffTrees: 5, cliffShallows: 12 }
  assert.equal(m.fieldKey(other), m.fieldKey(plain))
  assert.deepEqual(m.lakeCliffUniforms(other), [0, 0, 0, 0])
  assert.notEqual(m.fieldKey({ ...lake, cliffBelly: 10 }), m.fieldKey(lake))
  const planted = { ...lake, foliage: true }
  assert.equal(m.bedKey({ ...planted, cliffTrees: 5 }), m.bedKey(planted), 'trees leave the lake at rest')
})

test('every edge of the cliff meets another, down to the bed of the lake', () => {
  for (const [name, s] of cliffs) {
    const { vertices, solidCount } = m.prepare(s), edges = new Map()
    const point = (i) => [0, 1, 2].map((k) => Math.round(vertices[i + k] * 2048)).join()
    let count = 0
    for (let i = 0; i < solidCount * 8; i += 24) {
      if (!m.overhangs(vertices[i + 6])) continue
      // The sand beyond the pool is a sheet, not a part of the cliff.
      if (vertices[i + 7] === 1 && vertices[i + 15] === 1 && vertices[i + 23] === 1) continue
      count++
      const at = [point(i), point(i + 8), point(i + 16)]
      for (let k = 0; k < 3; k++) {
        const a = at[k], b = at[(k + 1) % 3]
        if (a === b) continue
        const key = a < b ? a + '/' + b : b + '/' + a
        edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1))
      }
    }
    assert.ok(count > 40000, name)
    const low = (-s.depth - 0.25) * 2048
    const loose = [...edges].filter(([key, sum]) => sum && key.split('/').some((p) => Number(p.split(',')[1]) > low))
    assert.equal(loose.length, 0, `${name}: ${loose.slice(0, 3)}`)
  }
})

test('the ground inside the cliff is solid, and stays behind the stone in view', () => {
  for (const [name, s] of cliffs) {
    const { terrain } = m.prepare(s), form = m.cliffForm(s)
    for (let along = -9; along <= 9; along += 0.4) {
      const { x, z, nx, nz } = form.spot(along)
      const inside = Math.min(...[0.2, 1, 2, 3, 4, 5].map((y) => form.out(along, y)))
      for (const back of [0.5, 1.2]) {
        const px = x + nx * (inside - back), pz = z + nz * (inside - back)
        if (pz < -11.5) continue
        assert.ok(terrain.at(px, pz) > 1, `${name}: a hole at ${px.toFixed(1)}, ${pz.toFixed(1)}`)
      }
      const front = Math.max(...[0.1, 0.4, 1].map((y) => form.out(along, y))) + 0.4
      const px = x + nx * front, pz = z + nz * front
      if (Math.abs(px) < 15 && pz < 18 && pz > -11) assert.ok(terrain.at(px, pz) < 0.9, `${name}: land in the lake at ${px.toFixed(1)}, ${pz.toFixed(1)}`)
    }
  }
})

test('the ground the water feels never shows through the stone', () => {
  for (const [name, s] of cliffs) {
    const form = m.cliffForm(s), core = []
    let sand = false
    m.lakeCliffMesh(s, (a, b, c, material, shade) => {
      sand ||= shade === 1 && material === 0
      if (!sand && material === 0) core.push([[a, b, c], shade])
    })
    let least = Infinity
    for (const [points, shade] of core) for (const [u, v] of [[0, 0], [0.5, 0], [0, 0.5], [0.33, 0.33]]) {
      const mix = (k) => k(0) * (1 - u - v) + k(1) * u + k(2) * v
      const [x, y, z] = [0, 1, 2].map((k) => mix((i) => points[i][k])), along = 128 * (mix((i) => shade[i]) - 1)
      if (y < 0.05 || y > 5.35) continue
      const at = form.spot(along), d = (x - at.x) * at.nx + (z - at.z) * at.nz
      least = Math.min(least, form.out(along, y) - d)
    }
    assert.ok(core.length > 1000 && least > 0, `${name}: ${least}`)
  }
})

test('stains follow the water down and keep to the reach of the shader', () => {
  for (const [name, s] of cliffs) {
    const veer = m.cliffVeer(m.cliffForm(s))
    let most = 0
    for (let along = -50; along <= 50; along += 0.7) {
      assert.ok(Math.abs(veer(along, 5.62)) < 1e-6, name)
      for (let y = 5.5; y > -0.5; y -= 0.3) most = Math.max(most, Math.abs(veer(along, y)))
    }
    assert.ok(most <= 2.9, name)
    if (name === 'Headland') assert.ok(most > 0.4, 'on a slope they veer')
  }
})

test('the falls have air behind them and deep water below', () => {
  for (const [name, s] of cliffs) for (const lip of [0.4, 1.05, 1.7]) {
    const scene = { ...s, lip }, { terrain } = m.prepare(scene), form = m.cliffForm(scene)
    for (let x = -0.72 - 1.5 * lip; x <= -0.72 + 1.5 * lip; x += 0.3) {
      for (let y = 0; y < 6; y += 0.5) {
        const fall = 1.48 * s.reach * Math.sqrt(1 - y / 6.48)
        assert.ok(form.out(x + 0.72, y) < fall + 0.02, `${name}, lip ${lip}: stone in the water at ${x.toFixed(1)}, ${y}`)
      }
      for (const z of [-1.5, -1, -0.5, 0.5]) assert.ok(terrain.at(x, z) < -0.55, `${name}, lip ${lip}: ${terrain.at(x, z)} deep at ${x.toFixed(1)}, ${z}`)
    }
  }
})

test('beside the stream it is the shared front, so water laid on that lies on the stone', () => {
  const s = { ...lake, cliffBelly: 0 }, form = m.cliffForm(s), front = m.lakeCliffProfile(s)
  for (const y of [6.2, 6]) assert.ok(Math.abs(form.out(0, y) - (m.rockOut(front, -0.72, y) + 3.26)) < 0.05)
})

test('random scenes leave the cliff and its settings alone', () => {
  for (const wild of [false, true]) for (let i = 0; i < 60; i++) {
    const { settings } = m.randomScene(m.preset(0), { ...m.shuffleDefaults, wild, seed: `lake ${i}` })
    assert.notEqual(settings.region, 'Lake cliff')
    for (const [key, value] of Object.entries(m.lakeCliff.defaults)) assert.equal(settings[key], value, key)
  }
})

test('people find all eight settings in one place', () => {
  const keys = Object.keys(m.lakeCliff.defaults)
  assert.equal(keys.length, 8)
  assert.deepEqual(m.settingLocations['World › Lake cliff'].split(' '), keys)
  assert.deepEqual([...m.lakeCliffBank.fields], keys)
})

test('older scenes write the same link, and a lake cliff comes back from one', async () => {
  const keys = Object.keys(m.lakeCliff.defaults), rig = new m.CameraRig()
  for (let i = 0; i < m.presets.length; i += 9) {
    // Scenes that stand on the cliff do write it.
    if (m.preset(i).region === 'Lake cliff') continue
    rig.frame(m.preset(i))
    const { settings } = JSON.parse(m.sceneJSON(m.preset(i), rig, new m.Simulation(), i))
    for (const key of keys) assert.ok(!(key in settings), `${m.presets[i].name} writes ${key}`)
  }
  const s = { ...m.preset(0), region: 'Lake cliff', cliffBelly: -40, cliffShallows: 9.5 }
  rig.frame(s)
  const file = m.sceneJSON(s, rig, new m.Simulation(), 0)
  const opened = await m.readShare(new URL(await m.shareURL(file, 'https://example.org/')).hash)
  const { settings } = m.restoreScene(opened, new m.CameraRig(), new m.Simulation())
  assert.equal(settings.region, 'Lake cliff')
  for (const key of keys) assert.equal(settings[key], s[key], key)
})

test('the rock of a slide stands in front of the cliff, and meets it on both sides', () => {
  for (const [name, s] of cliffs) for (const slideRun of [0.5, 2, 5]) {
    const scene = { ...s, slideRun }, form = m.cliffForm(scene), rock = m.slideFront(scene)
    const ahead = (along, y) => m.rockOut(rock, along - 0.72, y) + 3.26 - form.out(along, y)
    for (let y = 0.1; y < 5.6; y += 0.3) {
      for (let along = -1.95 * s.lip; along <= 1.95 * s.lip; along += 0.2) assert.ok(ahead(along, y) > 0.05, `${name}, ${slideRun} m: cliff in the water at ${along.toFixed(1)}, ${y.toFixed(1)}`)
      for (const side of [-1, 1]) assert.ok(ahead(side * (rock.half + rock.fade), y) < 0, `${name}, ${slideRun} m: a gap at ${side}, ${y.toFixed(1)}`)
    }
  }
})

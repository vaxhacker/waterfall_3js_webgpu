import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './src/sim/foundry'
    export {foundryArchitecture} from './src/gpu/foundry'
    export {fieldKey,populate} from './src/gpu/field'
    export {landscape} from './src/gpu/landscape'
    export {identify} from './src/gpu/probe'
    export {moteBatches} from './src/sim/motes'
    export {foundryTour} from './src/sim/foundry-tour'
    export {foundryBank} from './src/ui/foundry'
    export {defaults,preset,presets} from './src/sim/settings'
    export {validateSettings,sceneJSON,restoreScene} from './src/sim/config'
    export {Simulation} from './src/sim/dynamics'
    export {CameraRig} from './src/sim/camera'
    export {assignable} from './src/sim/modulation'
    export {Terrain} from './src/sim/terrain'
    export {jetImpacts} from './src/sim/drains'
    export {riverFlow} from './src/sim/environment'
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  loader: { '.bin': 'binary' },
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  write: false,
})
const {
  foundry,
  foundryTerrain,
  foundryRecipes,
  foundryUniforms,
  foundryArchitecture,
  fieldKey,
  populate,
  landscape,
  identify,
  moteBatches,
  sluice,
  foundryTour,
  foundryBank,
  barrelPositions,
  outfallContacts,
  jetImpacts,
  riverFlow,
  skyService,
  defaults,
  preset,
  presets,
  validateSettings,
  sceneJSON,
  restoreScene,
  Simulation,
  CameraRig,
  assignable,
  Terrain,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Neon Runoff exposes every dial once and reserves only geometry changes for rebuilds', () => {
  const fields = [...foundryBank.fields, ...foundryBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(foundry.controls).sort())
  for (const key of fields) {
    assert.ok(foundry.advice[key].length > 0)
    assert.equal(assignable(key), !foundryTerrain.includes(key), key)
  }
  for (const patch of Object.values(foundryRecipes)) validateSettings({ ...defaults, ...patch })
  assert.equal(foundryTour.length, 8)
  const shots = foundryTour.map(({ name }) => preset(presets.findIndex((p) => p.name === name)))
  for (const shot of shots) {
    validateSettings(shot)
    assert.equal(shot.ball, 'Oil drum')
    assert.ok(shot.cityTowers > 0)
    if (!shot.cityBasin) assert.ok(shot.outfallCount > 0)
  }
  assert.ok(shots.some((s) => s.liquid === 'Sewage' && s.barrelCount > 0))
  assert.ok(shots.some((s) => s.liquid === 'Toxic waste' && s.barrelCount > 0))
  assert.equal(shots.filter((s) => s.cityLift > 0 && s.cityClouds > 0 && s.cityBasin > 0).length, 2)
})

test('both levels of detail leave open water under every working sluice and outlet', () => {
  const counts = [2, 2, 2, 6, 4, 2]
  for (const [i, { name }] of foundryTour.slice(0, 6).entries()) {
    const s = preset(presets.findIndex((p) => p.name === name))
    assert.ok(sluice(s) && s.flow > 0, name)
    assert.equal(s.sideJets, 0)
    const impacts = jetImpacts(s, 1 / 60, 3)
    assert.equal(impacts.length, counts[i], name)
    for (const preview of [true, false]) {
      const mesh = landscape(s, preview)
      const bed = new Terrain(mesh.vertices, mesh.solidCount, s.basin, s.depth)
      populate(s, bed)
      assert.ok(bed.at(-0.72, -3.6) > 6, name)
      assert.ok(bed.at(-0.72, -0.48) < 0, name)
      for (const { x, z, radius } of impacts) {
        for (const d of [-radius, 0, radius]) {
          assert.ok(bed.at(x + d, z) < -0.5, name)
          assert.ok(bed.at(x, z + d) < -0.5, name)
        }
        const bank = -0.72 + Math.sign(x + 0.72) * (s.cityChannel + 0.45)
        assert.ok(bed.at(bank, z) > 0 && bed.at(bank, 11.25) > 0, name)
      }
      for (const { x, z } of barrelPositions(s)) assert.ok(bed.at(x, z) > 0, name)
    }
  }
})

test('gate clearance rebuilds the yard while steam, discharge and trains use live controls', () => {
  const index = presets.findIndex((p) => p.name === 'Blackwater Exchange')
  const s = { ...preset(index), flow: 0, cityTraffic: 1 }
  const sim = new Simulation()
  const count = (settings, family) =>
    moteBatches(settings, sim).find(({ first }) => first === family * 4096)?.count ?? 0
  assert.notEqual(fieldKey(s), fieldKey({ ...s, citySluice: 0 }))
  const still = { ...s, cityExhaust: 0, cityTraffic: 0, outfallFlow: 0 }
  assert.equal(fieldKey(s), fieldKey(still))
  assert.equal(count(s, 1), s.impactMist)
  assert.equal(count(s, 9), s.cityExhaust)
  assert.equal(count(still, 1) + count(still, 9), 0)
  assert.equal(count({ ...s, freeze: 100 }, 1), 0)
  assert.equal(count({ ...s, cityBasin: 3 }, 9), 0)
  assert.equal(count({ ...s, citySluice: 0 }, 9), 0)
  assert.equal(foundryUniforms(s)[7], s.citySluice)
  assert.equal(foundryUniforms({ ...s, cityBasin: 3 })[7], 0)
  assert.match(identify(86, s).detail, /2 flowing drains/)
  assert.match(identify(86, still).detail, /0 flowing drains/)
  assert.doesNotMatch(identify(86, { ...s, cityBasin: 3 }).detail, /gate clearance/)
  assert.equal(
    identify(86, { ...s, citySluice: 0, cityTowers: 1, outfallCount: 1 }).detail,
    '1 tower · 1 flowing drain',
  )
  for (const cityMotion of [-1, 1]) {
    const moving = { ...s, cityMotion }
    const start = skyService(moving, 1.72)
    const end = skyService(moving, 2.72)
    assert.ok((end[1] - start[1]) * cityMotion < 0)
    assert.ok((end[2] - start[2]) * cityMotion > 0)
  }
  assert.deepEqual(skyService(still, 3), [0, 0, 0, 0])
  assert.deepEqual(skyService({ ...s, cityMotion: 0 }, 3), skyService({ ...s, cityMotion: 0 }, 13))
})

test('an odd bank of elevated tanks keeps each landing clear as the mesh grows', () => {
  const s = {
    ...defaults,
    foliage: false,
    cityChannel: 8,
    citySluice: 3,
    cityTowers: 72,
    cityBridge: 22,
    cityWorks: 1.5,
    cityPipes: 4,
    citySigns: 8,
    outfallCount: 7,
    outfallWidth: 1.4,
    outfallHeight: 14,
    outfallFlow: 2.5,
    gravity: 0.5,
  }
  const scratch = new Float32Array(1024)
  const mesh = landscape(s, false, scratch)
  assert.ok(mesh.vertices.length > scratch.length)
  assert.ok(mesh.vertices.subarray(0, mesh.solidCount * 8).every(Number.isFinite))
  const bed = new Terrain(mesh.vertices, mesh.solidCount, s.basin, s.depth)
  const hits = outfallContacts(s)
  assert.equal(hits.length, 7)
  for (const { x, z } of hits) assert.ok(bed.at(x, z) < 0)
})

test('the gate, stack emission and both train phases round-trip without changing legacy banks', () => {
  const index = presets.findIndex((p) => p.name === 'Blackwater Exchange')
  const s = { ...preset(index), citySluice: 1.85, cityExhaust: 234 }
  const sim = new Simulation()
  const copy = new Simulation()
  const camera = new CameraRig()
  sim.time = 3.72
  const json = sceneJSON(s, camera, sim, index)
  const { settings } = restoreScene(json, camera, copy)
  assert.equal(settings.citySluice, s.citySluice)
  assert.equal(settings.cityExhaust, s.cityExhaust)
  assert.deepEqual(skyService(settings, copy.time), skyService(s, sim.time))
  assert.deepEqual(outfallContacts(settings), outfallContacts(s))
  const legacy = JSON.parse(json)
  delete legacy.settings.citySluice
  delete legacy.settings.cityExhaust
  const old = restoreScene(JSON.stringify(legacy), camera, copy).settings
  assert.equal(old.citySluice, 0)
  assert.equal(old.cityExhaust, 0)
  assert.equal(sluice(old), false)
})

test('the freight lift and first train stop for the chosen dwell time in both directions', () => {
  for (const [title, run, index, stop] of [
    ['Cloud Customs', 6, 1, 1],
    ['Reservoir of Air', 8, 2, 0],
  ]) {
    const s = preset(presets.findIndex((p) => p.name === title))
    for (const speed of [-1.2, 0.7, 1.89]) {
      const moving = { ...s, cityMotion: speed }
      const get = (time) => skyService(moving, time)[index]
      const arrival = run / Math.abs(speed)
      assert.notEqual(get(arrival - 0.5), stop)
      assert.equal(get(arrival + 0.01), stop)
      assert.equal(get(arrival + s.cityStop - 0.01), stop)
      assert.notEqual(get(arrival + s.cityStop + 0.5), stop)
      assert.deepEqual(skyService({ ...s, cityMotion: 0 }, 100), skyService(s, 0))
    }
  }
})

test('sky port settings and service phase survive a save, and old snapshots retain natural banks', () => {
  const index = presets.findIndex((p) => p.name === 'Reservoir of Air')
  const s = { ...preset(index), cityBasin: 3.6, cityStop: 1.5, cityOpenSpan: 10.4 }
  const sim = new Simulation()
  const copy = new Simulation()
  const camera = new CameraRig()
  sim.time = 4.36
  const json = sceneJSON(s, camera, sim, index)
  const { settings } = restoreScene(json, camera, copy)
  assert.deepEqual(skyService(settings, copy.time), skyService(s, sim.time))
  const old = JSON.parse(json)
  for (const key of ['cityBasin', 'cityOpenSpan', 'cityStop']) {
    assert.equal(settings[key], s[key])
    delete old.settings[key]
  }
  assert.equal(restoreScene(JSON.stringify(old), camera, copy).settings.cityBasin, 0)
  assert.deepEqual(skyService({ ...s, cityTraffic: 0 }, sim.time), skyService({ ...s, cityTraffic: 0 }, 0))
})

test('drum mesh, footing height and GPU heat slots agree on both banks', () => {
  const s = {
    ...defaults,
    barrelCount: 6,
    barrelScale: 1.4,
    barrelSpacing: 1,
    barrelZ: 1.72,
    barrelDeck: 0.88,
  }
  const vertices = []
  const bounds = Array.from({ length: 6 }, () => ({ min: Infinity, max: -Infinity }))
  const tri = (a, b, c, kind, finish) => {
    for (const p of [a, b, c]) {
      vertices.push(...p, 0, 1, 0, kind, finish)
      if (finish < 64) continue
      const extent = bounds[Math.floor((finish - 64) / 4)]
      extent.min = Math.min(extent.min, p[1])
      extent.max = Math.max(extent.max, p[1])
    }
  }
  foundryArchitecture(defaults, tri)
  assert.equal(vertices.length, 0)
  foundryArchitecture(s, tri)
  const floor = new Terrain(new Float32Array(vertices), vertices.length / 8, s.basin, s.depth)
  const fire = [1, 0, 0.28, 0.77, 0, 0.04]
  const uniforms = foundryUniforms(s, fire)
  assert.equal(uniforms.length, 64)
  for (const [i, { x, y, z }] of barrelPositions(s).entries()) {
    assert.ok(floor.at(x, z) > 0)
    assert.ok(floor.at(s.barrelX, z) < 0)
    assert.equal(bounds[i].min, y)
    assert.ok(Math.abs(bounds[i].max - y - 0.92 * s.barrelScale) < 1e-8)
    assert.deepEqual(uniforms.slice(40 + 4 * i, 44 + 4 * i), [x, y, z, fire[i]])
  }
  const empty = foundryUniforms({ ...s, barrelCount: 1 }, fire).slice(44)
  assert.deepEqual(empty, new Array(20).fill(0))
})

test('a fully occupied sky district keeps the channel open under its suspended outlets', () => {
  const s = {
    ...defaults,
    cityTowers: 72,
    cityLift: 18,
    cityClouds: 1.5,
    cityWorks: 1,
    cityBridge: 12,
    cityPipes: 4,
    citySigns: 8,
    outfallCount: 8,
    outfallWidth: 1.4,
    outfallHeight: 14,
    outfallFlow: 2.5,
    gravity: 0.5,
  }
  const counts = []
  for (const preview of [true, false]) {
    let faces = 0
    const vertices = []
    foundryArchitecture(
      s,
      (a, b, c, kind, finish) => {
        faces++
        if (![...a, ...b, ...c].every(Number.isFinite)) assert.fail('Non-finite vertex')
        if (kind === 4) for (const p of [a, b, c]) vertices.push(...p, 0, 1, 0, kind, finish)
      },
      preview,
    )
    counts.push(faces)
    const terrain = new Terrain(new Float32Array(vertices), vertices.length / 8, s.basin, s.depth)
    for (const { x, z } of outfallContacts(s)) {
      assert.ok(terrain.at(x, z) < 0)
      assert.ok(Math.abs(x + 0.72) > 0.39)
    }
    assert.ok(terrain.at(5.6, 2.1) > 0)
  }
  assert.ok(counts[0] > 0 && counts[1] > counts[0])
})

test('the upper canal and paired spillways discharge inside a closed, navigable basin', () => {
  const shot = (name) => preset(presets.findIndex((p) => p.name === name))
  const customs = shot('Cloud Customs')
  assert.ok(customs.riverEnabled && riverFlow(customs) > 0)
  assert.equal(customs.sideJets, 0)
  assert.equal(customs.outfallCount, 0)
  assert.deepEqual(outfallContacts(customs), [])

  const air = shot('Reservoir of Air')
  assert.equal(air.outfallCount, 2)
  assert.equal(riverFlow(air), 0)
  const hits = outfallContacts(air)
  assert.ok(hits[1].x - hits[0].x > 3 * air.outfallWidth)
  const travel = Math.sqrt((2 * air.outfallHeight) / air.gravity)
  const speed = 0.42 + 1.37 * air.outfallFlow
  for (const hit of hits) {
    assert.ok(Math.abs(Math.abs(hit.x + 0.72) - (air.cityChannel - 0.53 - travel * speed)) < 1e-6)
    assert.ok(Math.abs(hit.z - (-2.32 + (2.05 / travel) * travel)) < 1e-6)
  }
  assert.deepEqual(
    jetImpacts(air, 1 / 60, 3).map(({ x, z }) => ({ x, z })),
    hits,
  )
  for (const s of [air, customs]) {
    const front = skyService(s, 0)[0]
    for (const preview of [true, false]) {
      const points = []
      foundryArchitecture(
        s,
        (a, b, c, kind, finish) => {
          for (const p of [a, b, c]) {
            if (!p.every(Number.isFinite)) assert.fail('Non-finite floating structure')
            if (kind === 4) points.push(...p, 0, 1, 0, kind, finish)
          }
        },
        preview,
      )
      const terrain = new Terrain(new Float32Array(points), points.length / 8, s.basin, s.depth)
      assert.ok(terrain.at(-0.72, front + 0.19) > 0)
      assert.ok(terrain.at(-0.72, -4.1) > 0)
      for (const sign of [-1, 1]) assert.ok(terrain.at(-0.72 + sign * (s.cityChannel + 0.81), 0) > 0)
      for (const { x, z } of [...outfallContacts(s), { x: -0.72, z: -0.53 }]) {
        assert.ok(terrain.at(x, z) < 0)
        assert.ok(terrain.at(x, z + 1) < 0)
      }
    }
  }
})

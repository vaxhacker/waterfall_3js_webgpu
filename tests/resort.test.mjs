import { test } from 'node:test'
import { sites } from './fixtures/water-sites.mjs'
import assert from 'node:assert/strict'
import { regressionScene } from './fixtures/scene.mjs'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/sim/resort'
      export * from './packages/waterfall-core/src/sim/waterway'
      export { waterway } from './packages/waterfall-core/src/gpu/waterway'
      export { riverAt } from './packages/waterfall-core/src/sim/channel'
      export { sceneBase, galleryOn } from './packages/waterfall-core/src/sim/scene-base'
      export { sceneFrame } from './packages/waterfall-core/src/sim/scene-frame'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export * from './packages/waterfall-core/src/sim/resort-programs'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { presetIndex, formerScene, validateSettings, presetPatch, readTourPatch, restorePatch, sparsePatch, skipUnused } from './packages/waterfall-core/src/sim/config'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { hallPrograms, galleryPower, entryBays } from './packages/waterfall-core/src/sim/hall-programs'
      export { skyService } from './packages/waterfall-core/src/sim/foundry'
      export { poolSite } from './packages/waterfall-core/src/gpu/pool-site'
      export { fieldKey, populate } from './packages/waterfall-core/src/gpu/field'
      export { poolHall } from './packages/waterfall-core/src/gpu/liminal'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { landscape, groundPlants } from './packages/waterfall-core/src/gpu/landscape'
      export { identify } from './packages/waterfall-core/src/gpu/probe'
    `,
  },
  loader: { '.bin': 'binary' },
  format: 'esm', platform: 'node', target: 'es2022', bundle: true, write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { defaults, resortPrograms, resortPlan, poolAxis, poolHead } = m
const pool = { ...defaults, ...resortPrograms['Palm Springs ’86'] }

function shell(s, preview = false) {
  const vertices = []
  m.poolHall(s, (a, b, c, kind, finish) => {
    for (const point of [a, b, c]) vertices.push(...point, 0, 1, 0, kind, finish)
  }, preview)
  assert.ok(vertices.every(Number.isFinite))
  const terrain = new m.Terrain(new Float32Array(vertices), vertices.length / 8, s.basin, s.depth)
  return { vertices, terrain }
}

test('saved pools and galleries keep the old banks while new patches carry their chosen landscape', () => {
  for (const title of ['After Closing', 'Open All Winter']) {
    const index = m.presets.findIndex(p => p.name === title)
    const today = m.preset(index)
    const old = { $mix: 1, bloom: 41 }
    const open = patch => m.restorePatch(index, patch, () => Error(title), title)
    const tour = patch => ({ ...today, ...m.readTourPatch(patch, title) })
    const file = { ...today, hallCut: 1 }
    for (const key of ['resortReplace', 'mushroomPatches', 'audioChoirDrift']) delete file[key]
    for (const settings of [open(old), tour(old), m.validateSettings(file)]) {
      assert.equal(settings.hallCut, 1)
      assert.equal(settings.resortReplace, 0)
      assert.equal(m.sceneBase(settings), 'landscape')
      assert.equal(settings.audioChoirDrift, defaults.audioChoirDrift)
    }
    const base = today.hallBays ? 'gallery' : 'pool'
    assert.equal(m.sceneBase(today), base)
    const current = { ...today, bloom: 41, audioChoirDrift: 62 }
    const patch = m.presetPatch(index, current)
    assert.deepEqual(m.sparsePatch(index, { bloom: 41, audioChoirDrift: 62 }), patch)
    const compact = JSON.parse(JSON.stringify({ settings: current }, m.skipUnused))
    for (const settings of [open(patch), tour(patch), m.validateSettings(compact.settings)]) {
      assert.equal(m.sceneBase(settings), base)
      assert.deepEqual(settings, current)
    }
  }
})

test('Riveria patches recall only the design, not the gallery, camera, water or sound', () => {
  const keys = [...m.resortKeys].sort()
  const s = { ...defaults, hallBays: 5, tubeRate: 0.23, depth: 4.1, flow: 0, hardFloor: true,
    frameYaw: 31, audioPad: 18, clearWater: 3.7, routes: { resortLampHue: 1 } }
  assert.equal(m.validateSettings(Object.fromEntries(Object.entries(defaults)
    .filter(([key]) => !keys.includes(key)))).resortEnabled, false)
  assert.ok(Object.keys(resortPrograms).length >= 8)
  for (const [name, patch] of Object.entries(resortPrograms)) {
    assert.deepEqual(Object.keys(patch).sort(), keys, name)
    const applied = m.applyPatch(s, patch)
    assert.equal(applied.resortEnabled, true)
    assert.deepEqual(m.validateSettings(applied), applied, name)
    for (const [key, value] of Object.entries(s)) {
      if (!keys.includes(key)) assert.deepEqual(applied[key], value, `${name} / ${key}`)
    }
    assert.equal(m.identify(93, applied).label, 'Swimming pool')
  }
})

test('disabled pools leave terrain unchanged and animated finishes never request new terrain', () => {
  assert.equal(shell(defaults).vertices.length, 0)
  const gallery = { ...defaults, hallBays: 3, hallRails: 3 }
  const off = { ...gallery, ...resortPrograms['Iron sluice'], resortEnabled: false }
  assert.deepEqual(shell(off).vertices, shell(gallery).vertices)
  assert.deepEqual(m.fieldKey(off), m.fieldKey(gallery))
  assert.ok(m.resortUniforms(off).every(v => v === 0))
  assert.notEqual(m.fieldKey(defaults), m.fieldKey(pool))
  for (const key of Object.keys(m.resort.controls)) {
    const [, min, max] = m.controls[key]
    const edit = { ...pool, [key]: pool[key] === max ? min : max }
    const geometry = m.resortTerrain.includes(key)
    assert.equal(m.assignable(key), !geometry, key)
    assert.equal(m.fieldKey(pool) !== m.fieldKey(edit), geometry, key)
    if (!geometry) assert.notDeepEqual(m.resortUniforms(pool), m.resortUniforms(edit), key)
    const bypass = { ...edit, resortEnabled: false }
    assert.deepEqual(m.fieldKey(bypass), m.fieldKey(defaults))
  }
})

test('construction, gallery, industrial and shallow-end contacts use the shared solver terrain', () => {
  for (const [title, design] of [
    ['Shallow End, 3:17 AM', 'Palm Springs ’86'], ['Executive Aquarium', 'Midnight at the Sands'],
    ['The Other End', 'Endless jade'], ['After Closing', 'Municipal baths'],
    ['Flood Control Room', 'Iron sluice'], ['The Cobalt Works', 'Cold filtration'],
  ]) {
    const scene = regressionScene(m, title)
    const s = { ...scene, ...resortPrograms[design] }
    const p = resortPlan(s)
    const { vertices, solidCount } = m.landscape(s, true)
    const terrain = new m.Terrain(vertices, solidCount, s.basin, s.depth)
    const z = poolHead + p.length * 0.53
    const at = terrain.samplePosition(poolAxis, z)
    const depth = s.depth - p.rise * (at.z - poolHead) / p.length
    assert.ok(Math.abs(terrain.at(poolAxis, z) + depth) < 0.002, title)
    assert.ok(terrain.at(poolAxis + p.half + 0.33, z) > 0, title)
    assert.ok(terrain.at(poolAxis, p.end + 0.18) > 0, title)
    assert.ok(p.end < s.basin - 12 && p.half + Math.abs(poolAxis) < s.basin / 2)
    if (p.indoor) assert.ok(p.half <= s.hallWidth && p.length <= s.hallBays * s.hallLength)
    if (p.channel) assert.ok(p.half <= s.cityChannel)
  }
  const p = resortPlan(pool)
  const { terrain } = shell(pool)
  const rounded = shell({ ...pool, resortRadius: 2.5 }).terrain
  const corner = [poolAxis + p.half - 0.31, poolHead + 0.3]
  assert.ok(rounded.at(...corner) > 0 && terrain.at(...corner) < 0)
  assert.ok(rounded.at(poolAxis, poolHead + 0.3) < 0)
  const x = poolAxis + p.half - 0.54
  const heights = Array.from({ length: 6 }, (_, i) => terrain.at(x, p.end - (i + 0.5) * 0.355))
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] < heights[i - 1])
})

test('drops wet a dry coping, objects disturb the open water and a steel ball reaches the sloping floor', () => {
  const s = { ...pool, flow: 0, sideJets: 0, wind: 0, dropHeight: 0.7, swell: 0, ball: 'Steel', radius: 0.08 }
  const sim = new m.Simulation()
  const { terrain } = shell(s)
  sim.terrain = terrain
  const p = resortPlan(s)
  const z = poolHead + p.length * 0.49
  const deck = poolAxis - p.half - 0.2
  const down = new Vector3(0, -1, 0)
  assert.equal(sim.pickWater(new Ray(new Vector3(deck, 5, z), down), s), null)
  assert.ok(sim.pickWater(new Ray(new Vector3(poolAxis, 5, z), down), s))
  sim.bodies.push({ kind: 'drop', p: new Vector3(deck, p.edge + 0.03, z), v: new Vector3(0, -4, 0),
    angle: 0, radius: 0.014, age: 0, skips: 0 })
  for (let i = 0; i < 5; i++) sim.tick(s)
  assert.equal(sim.bodies.length, 0)
  assert.ok(sim.impacts.some(v => Math.abs(v.x - deck) < 0.05))
  sim.float(new Vector3(poolAxis, 0, z), s)
  let touched = false
  for (let i = 0; i < 280; i++) {
    sim.tick(s)
    const body = sim.bodies[0]
    assert.ok(body)
    const gap = body.p.y - body.radius - terrain.at(body.p.x, body.p.z)
    assert.ok(gap > -1e-6)
    if (Math.abs(gap) < 1e-5) touched = true
  }
  assert.ok(sim.wakeSnapshot())
  assert.ok(touched)
  const wet = new m.Simulation()
  wet.terrain = terrain
  const cork = { ...s, ball: 'Cork' }
  wet.float(new Vector3(poolAxis, 0, z), cork)
  for (let i = 0; i < 280; i++) wet.tick(cork)
  assert.ok(Math.abs(wet.bodies[0].p.y) < 0.28)
  assert.ok(wet.impacts.some(v => Math.abs(v.x - poolAxis) < 0.05))
})

test('local pool triangle budget stays bounded at both ends of each dial', () => {
  for (const limit of [1, 2]) {
    const values = Object.fromEntries(Object.entries(m.resort.controls).map(([key, spec]) => [key, spec[limit]]))
    const s = { ...pool, ...values, basin: limit === 2 ? 60 : 24 }
    const full = shell(s)
    const draft = shell(s, true)
    assert.ok(full.vertices.length / 24 < 8500)
    assert.ok(draft.vertices.length <= full.vertices.length)
    assert.deepEqual(full.terrain.heights, draft.terrain.heights)
    assert.ok(m.resortUniforms(s).every(Number.isFinite))
  }
})

function scene(name) {
  const index = m.presets.findIndex(preset => preset.name === name)
  assert.notEqual(index, -1)
  return m.preset(index)
}

function grounded(s) {
  const { vertices, solidCount, architecture, roots } = m.landscape(s, true)
  const terrain = new m.Terrain(vertices, solidCount, s.basin, s.depth)
  const scans = m.populate(s, terrain)
  const data = m.groundPlants(vertices, roots, terrain, s)
  return { terrain, data, roots, scans, architecture }
}

test('either structure can leave the other intact and both switches restore the same banks and scans', () => {
  const base = scene('Hidden Sanctuary')
  const gallery = { ...base, ...m.hallPrograms['Pool rooms'] }
  const resort = { ...base, ...resortPrograms['Coral cabanas'] }
  const both = { ...resort, ...m.hallPrograms['Pool rooms'] }
  const bytes = data => Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  for (const [original, bypass] of [
    [gallery, { ...both, resortEnabled: false }],
    [resort, { ...both, hallBypass: true }],
    [base, { ...both, hallBypass: true, resortEnabled: false }],
  ]) {
    assert.equal(m.fieldKey(original), m.fieldKey(bypass))
    const a = grounded(original), b = grounded(bypass)
    assert.ok(bytes(a.data).equals(bytes(b.data)))
    assert.ok(bytes(a.terrain.heights).equals(bytes(b.terrain.heights)))
    assert.ok(bytes(a.scans.values).equals(bytes(b.scans.values)))
    assert.deepEqual(a.scans.draws, b.scans.draws)
  }
})

test('Riveria clears the fitted site and preserves the banks beyond the deck', () => {
  const base = scene('Hidden Sanctuary')
  const s = { ...base, ...resortPrograms['Thermal spring'], resortReplace: 0 }
  const site = m.poolSite(s)
  const before = grounded(base)
  const after = grounded(s)
  let untouched = 0, compared = 0
  const t = after.terrain
  for (let i = 0; i < t.heights.length; i++) {
    const x = (i % 256 - 128) * t.spacing
    const z = Math.floor(i / 256) * t.spacing - 12
    if (Math.abs(x - poolAxis) < site.width + 3 || z < 0 || z > site.end - 1) continue
    if (before.terrain.heights[i] <= 0) continue
    compared++
    if (before.terrain.heights[i] === t.heights[i]) untouched++
  }
  assert.ok(compared > 1000 && untouched > 0.97 * compared, `${untouched} / ${compared} dry bank samples`)
  for (const settings of [s, { ...s, ...m.hallPrograms['Pool rooms'], hallCut: 1 }]) {
    const bounds = m.poolSite(settings)
    const { data, roots, architecture, scans } = settings === s ? after : grounded(settings)
    const clear = (x, z) => Math.abs(x - poolAxis) >= bounds.width - 0.001 ||
      z <= bounds.start + 0.001 || z >= bounds.end - 0.001
    for (let i = 0; i < architecture.start * 8; i += 8) {
      if (data[i + 6] === 0 && data[i + 1] > 0) assert.ok(clear(data[i], data[i + 2]))
    }
    for (const root of roots) assert.ok(clear(root.x, root.z))
    for (const draw of scans.draws.filter(draw => draw.plant)) {
      for (let j = draw.first; j < draw.first + draw.instances; j++)
        assert.ok(clear(scans.values[16 * j + 3], scans.values[16 * j + 11]))
    }
  }
})

test('gate feet, station piers and gallery columns leave the sloping swim lane clear', () => {
  for (const title of ['Orchid Gate', 'Flood Control Room', 'A Room for Noon', 'The Other End',
    'The Cobalt Works', 'Cloud Customs', 'Reservoir of Air']) {
    const s = { ...scene(title), ...resortPrograms['Midnight at the Sands'], resortReplace: 0, hallCut: 1 }
    const p = resortPlan(s)
    const { terrain } = grounded(s)
    const stride = terrain.spacing * 2
    let samples = 0
    for (let z = poolHead + p.radius + 0.2; z < p.end - Math.max(p.stepRun, p.radius) - 0.2; z += stride) {
      for (let x = poolAxis - p.half + 0.2; x < poolAxis + p.half - 0.2; x += stride) {
        const at = terrain.samplePosition(x, z)
        const bed = -s.depth + p.rise * (at.z - poolHead) / p.length
        assert.ok(Math.abs(terrain.at(x, z) - bed) < 0.002, `${title} at ${x}, ${z}`)
        samples++
      }
    }
    assert.ok(samples > 100, title)
    if (p.channel) assert.ok(p.half + p.deck < s.cityChannel)
    if (s.cityBasin) {
      assert.ok(p.end + p.apron < m.skyService(s, 0)[0])
      const wide = { ...s, resortWidth: 20, resortRadius: 0 }
      const span = resortPlan(wide).half
      assert.ok(span < s.cityOpenSpan / 2 - 0.28)
      const bed = grounded(wide).terrain
      for (const side of [-1, 1]) assert.ok(bed.at(poolAxis + side * (span - 0.2), poolHead + 0.3) < 0)
    }
    if (p.indoor) assert.ok(p.end + p.apron < poolHead + s.hallLength * s.hallBays + 0.65)
  }
})

test('rounded wall, lamp pitch, gallery shoes and stair clearance follow the same fitted plan', () => {
  for (const panel of [{}, ...Object.values(m.hallPrograms)]) {
    for (const program of Object.values(resortPrograms)) {
      const s = { ...defaults, ...panel, ...program, resortRadius: 4, resortLadders: 8, resortLamps: 18 }
      const p = resortPlan(s)
      const [radius, spacing, bezel, stretch] = m.resortUniforms(s).slice(-4)
      assert.equal(radius, p.radius)
      assert.ok(2 * bezel < spacing)
      assert.ok(Math.abs(2 * radius + spacing * s.resortLamps - p.length) < 1e-6)
      assert.ok(Math.abs(stretch * p.length - Math.hypot(p.length, p.rise)) < 1e-6)
      assert.equal(m.insideResort(s, poolAxis + p.half - 0.05, poolHead + 0.05), false)
      assert.equal(m.insideResort(s, poolAxis, poolHead + 0.05), true)
      for (const side of [-1, 1]) {
        const { places } = m.resortLadders(s, p, side)
        for (const [i, d] of places.entries()) {
          assert.ok(d > radius + 0.4 && d < p.length - radius - 0.4)
          if (side > 0) assert.ok(d < p.length - p.stepRun - 0.4)
          if (p.indoor && p.half + 0.45 > s.hallWidth + 0.18 - s.hallBeam * 0.5) {
            assert.ok(Math.abs(d - Math.round(d / s.hallLength) * s.hallLength) > s.hallBeam * 0.5 + 0.49)
          }
          for (const other of places.slice(i + 1)) assert.ok(Math.abs(d - other) >= 1.03)
        }
      }
    }
  }
  const s = { ...pool, resortSteps: 10, resortRadius: 4, resortLadders: 8, resortShades: 10,
    resortLength: 51, resortWidth: 20, basin: 60 }
  const full = shell(s)
  assert.ok(full.vertices.length / 24 < 8500)
  assert.deepEqual(full.terrain.heights, shell(s, true).terrain.heights)
})

test('replacement owns the whole landscape, contact bed and scan field, including in previews', () => {
  const original = scene('Hidden Sanctuary')
  const gallery = m.hallPrograms['Pool rooms']
  const resort = resortPrograms['Palm Springs ’86']
  for (const patch of [gallery, resort, { ...gallery, ...resort }]) {
    const s = { ...original, ...patch, basin: 48 }
    const busy = { ...s, region: 'Lake cliff', riverEnabled: false, cityBasin: 1, cityWorks: 1,
      stoneGateway: 1, rainTemple: 1, machineRibs: 4, altar: true, rockHeight: 3, slideRun: 3,
      fire: true, jetty: 1, palms: 9, foliage: true, redwoods: 3, terrainSeed: 335 }
    assert.equal(m.sceneBase(s), patch.hallBays ? 'gallery' : 'pool')
    assert.equal(m.fieldKey(busy), m.fieldKey(s))
    assert.notEqual(m.fieldKey(s), m.fieldKey(original))
    assert.deepEqual(m.resortPlan(busy), m.resortPlan(s))
    const frame = m.sceneFrame(busy)
    assert.equal(frame.riverEnabled, false)
    assert.equal(frame.palms + frame.redwoods + frame.slideRun + frame.machineRibs, 0)
    assert.equal(frame.flow, busy.flow)
    assert.equal(busy.riverEnabled, false)
    assert.equal(busy.palms, 9)
    const full = m.prepare(busy)
    const preview = m.prepare(s, true)
    assert.deepEqual(full.terrain.heights, preview.terrain.heights)
    assert.equal(full.architecture.start, 0)
    assert.equal(full.architecture.end, full.solidCount)
    assert.equal(full.solidCount * 8, full.vertices.length)
    assert.deepEqual(full.field.draws, [])
    assert.equal(full.field.values.length, 0)
    assert.ok(full.terrain.at(poolAxis, 2) < 0)
    assert.ok(full.terrain.at(poolAxis + 23, 2) > 0)
    assert.ok(full.terrain.at(poolAxis, -10) > 0)
    if (s.resortEnabled) assert.ok(full.terrain.at(poolAxis, m.resortPlan(s).end + 6) > 0)
    for (let i = 6; i < full.vertices.length; i += 8)
      assert.ok(full.vertices[i] === 4 || full.vertices[i] === 5.125)
  }
})

test('gallery controls the site until bypassed, then the pool or the original landscape takes over', () => {
  const s = { ...defaults, ...resortPrograms['Swim club'], ...m.hallPrograms['Open baths'] }
  assert.equal(m.sceneBase(s), 'gallery')
  assert.equal(m.sceneBase({ ...s, resortEnabled: false }), 'gallery')
  assert.equal(m.sceneBase({ ...s, hallBypass: true }), 'pool')
  assert.equal(m.sceneBase({ ...s, hallBays: 0 }), 'pool')
  assert.equal(m.sceneBase({ ...s, hallCut: 1 }), 'landscape')
  assert.equal(m.sceneBase({ ...s, hallCut: 0 }), 'landscape')
  assert.equal(m.sceneBase({ ...s, hallBypass: true, resortReplace: 0 }), 'landscape')
  const off = { ...s, hallBypass: true, resortEnabled: false }
  assert.equal(m.sceneFrame(off), off)
  assert.equal(m.fieldKey(off), m.fieldKey(defaults))
})

test('no second pool, upstream water target or submerged seam beyond the swim lane', () => {
  const sim = new m.Simulation()
  for (const patch of [
    { basin: 24, resortEdge: 0.06 },
    { basin: 48, resortLength: 17.885, resortWidth: 6.94 },
    { basin: 60, hallBays: 5, hallWidth: 7, hallDeck: 0.5, resortLength: 9, resortWidth: 4 },
  ]) {
    const s = { ...defaults, resortEnabled: true, riverEnabled: false, swell: 0, ...patch }
    const p = resortPlan(s)
    const { terrain } = m.prepare(s, true)
    sim.terrain = terrain
    const down = new Vector3(0, -1, 0)
    assert.equal(sim.pickWater(new Ray(new Vector3(poolAxis, 12, -7), down), s), null)
    assert.ok(sim.pickWater(new Ray(new Vector3(poolAxis, 12, 1), down), s))
    let wet = 0
    for (let i = 0; i < terrain.heights.length; i++) {
      const x = (i % 256 - 128) * terrain.spacing
      const z = Math.floor(i / 256) * terrain.spacing - 12
      if (Math.abs(x - poolAxis) <= p.half + 0.01 && z >= poolHead - 0.01 && z <= p.end + 0.01) continue
      if (terrain.heights[i] <= 0) wet++
    }
    assert.equal(wet, 0, JSON.stringify(patch))
  }
})

test('Waterway matches both ends independently and leaves the river on the shared solver', () => {
  const start = { ...defaults, meander: 0, riverEnabled: true, flow: 5.25, frameYaw: 7, audioPad: 16 }
  const terrace = m.applyPatch(start, sites.Riveria)
  assert.deepEqual(m.match(m.route(terrace)), { source: 'Tiled canal', entry: 'Infinity edge', destination: 'Riveria' })
  const mixed = m.applyPatch(terrace, { ...sites['Liminal Spaces'], waterwaySource: 'Forest river' })
  assert.deepEqual(m.match(m.route(mixed)), { source: 'Forest river', entry: 'Concrete spillway', destination: 'Liminal Spaces' })
  const gallery = m.applyPatch(mixed, { waterwaySource: 'Match', waterwayEntry: 'Steel floodgate' })
  assert.equal(m.match(m.route(gallery)).source, 'Liminal corridor')
  assert.equal(m.sceneBase(gallery), 'gallery')
  const basin = m.applyPatch(gallery, { ...sites['Industrial basin'], hallBypass: true })
  assert.equal(m.match(m.route(basin)).source, 'Industrial canal')
  for (const s of [terrace, mixed, gallery, basin]) {
    assert.deepEqual(m.validateSettings(s), s)
    const frame = m.sceneFrame(s)
    assert.equal(frame.riverEnabled, true)
    const point = m.riverAt(frame, poolAxis, -7)
    assert.ok(point.height > 6)
    const sim = new m.Simulation()
    sim.terrain = m.prepare(s, true).terrain
    const ray = new Ray(new Vector3(poolAxis, 12, -7), new Vector3(0, -1, 0))
    assert.ok(sim.pickWater(ray, s)?.y > 6)
    const hidden = m.applyPatch(s, { riverEnabled: false })
    assert.equal(sim.pickWater(ray, hidden), null)
    assert.notEqual(m.fieldKey(hidden), m.fieldKey(s))
    assert.equal(m.fieldKey({ ...s, riverWidth: 6, meander: 1, riverLength: 18 }), m.fieldKey(s))
    assert.equal(s.frameYaw, start.frameYaw)
    assert.equal(s.flow, start.flow)
    assert.equal(s.audioPad, start.audioPad)
  }
})

test('a curved steel gate carries its plate behind each vertical bar', () => {
  const s = { ...defaults, riverEnabled: true, waterwayEntry: 'Steel floodgate', waterfallShape: 'Horseshoe', fallStrength: 100 }
  const plate = [], bars = new Map()
  m.waterway(s, (a, b, c, _, finish) => {
    const corners = [a, b, c]
    if (finish === 103 && corners.every(([, y]) => y > .5)) plate.push(...corners)
    // Only the vertical bars cross this height. The crossbeam is overhead.
    if (finish !== 102 || !corners.some(([, y]) => y < 1) || !corners.some(([, y]) => y > 1)) return
    const xs = corners.map(([x]) => x), centre = (Math.min(...xs) + Math.max(...xs)) / 2
    if (Math.max(...xs) === Math.min(...xs)) return
    const depths = bars.get(centre) ?? []
    depths.push(...corners.map(([, , z]) => z))
    bars.set(centre, depths)
  })
  assert.equal(bars.size, 9)
  // All these corners use the same live channel transform. The plate must
  // run through each bar, even before a change of lip width or curvature.
  for (const [centre, depths] of bars) {
    assert.ok(plate.some(([x, , z]) => Math.abs(x - centre) < .0001 &&
      z > Math.min(...depths) && z < Math.max(...depths)), `bar at ${centre}`)
  }
})

test('all 392 Waterway combinations survive editing and produce finite geometry with distinct terrain keys', () => {
  const keys = new Set()
  for (const destination of m.destinations) for (const source of [...m.rivers, 'Hidden']) for (const entry of m.entrances) {
    const choices = { source, entry, destination }
    const s = m.applyPatch(defaults, {
      ...sites[destination], waterwayEntry: entry, riverEnabled: source !== 'Hidden',
      waterwaySource: source === 'Hidden' ? 'Match' : source,
    })
    assert.deepEqual(m.route(s), choices)
    const key = m.fieldKey(s)
    assert.ok(!keys.has(key), JSON.stringify(choices))
    keys.add(key)
    let triangles = 0
    m.waterway(m.sceneFrame(s), (a, b, c, material, shade) => {
      triangles++
      if (!a.every(Number.isFinite) || !b.every(Number.isFinite) || !c.every(Number.isFinite) ||
          !Number.isFinite(material) || !Number.isFinite(shade)) assert.fail(JSON.stringify(choices))
    })
    if (source !== 'Hidden' && source !== 'Forest river') assert.ok(triangles > 0)
  }
  assert.equal(keys.size, 392)
})

test('a fitted room or pool keeps the river banks across edits and scene saves', () => {
  const candy = scene('Ribbon Candy, Still Warm')
  const built = s => {
    let triangles = 0
    m.waterway(m.sceneFrame(s), () => triangles++)
    return triangles
  }
  const pool = m.applyPatch(candy, { ...sites.Riveria, hallBypass: true, resortReplace: 0 })
  for (const s of [candy, { ...candy, hallCut: 0 }, pool]) {
    const recalled = m.validateSettings(JSON.parse(JSON.stringify(s)))
    for (const view of [s, recalled]) {
      assert.equal(m.sceneBase(view), 'landscape')
      assert.equal(m.match(m.route(view)).source, 'Forest river')
      assert.equal(m.match(m.route(view)).entry, 'Rock ledge')
      assert.equal(built(view), 0)
    }
    if (s.hallBays && !s.hallBypass) assert.equal(recalled.hallCut, s.hallCut)
    assert.ok(built(m.applyPatch(s, { waterwayEntry: 'Roman arch' })) > 0)
    assert.ok(built(m.applyPatch(s, { waterwaySource: 'Tiled canal' })) > 0)
  }
  const standalone = m.applyPatch(candy, sites['Liminal Spaces'])
  assert.equal(m.sceneBase(standalone), 'gallery')
  assert.equal(m.match(m.route(standalone)).source, 'Liminal corridor')
  assert.ok(built(standalone) > 0)
})

test('adding a room and pool, saving, then removing them preserves every underlying scene', () => {
  for (const [i, { name }] of m.presets.entries()) {
    const s = m.preset(i)
    const room = m.applyPatch(s, m.galleryPower(s, true))
    assert.equal(room.hallBays, s.hallBays || m.entryBays, name)
    assert.equal(room.resortEnabled, s.resortEnabled, name)
    const both = m.applyPatch(room, { resortEnabled: true })
    assert.equal(m.poolSite(both).pool.indoor, true, name)
    const saved = m.restorePatch(i, m.presetPatch(i, both), () => Error(name), name)
    assert.equal(m.poolSite(saved).pool.indoor, true, name)
    const outdoor = m.applyPatch(saved, m.galleryPower(saved, false))
    assert.equal(m.poolSite(outdoor).pool.indoor, false, name)
    assert.equal(m.sceneBase(outdoor), s.resortReplace ? 'pool' : 'landscape', name)
    const land = m.applyPatch(outdoor, { resortEnabled: false })
    assert.equal(m.sceneFrame(land), land, name)
    const original = { ...s, hallBypass: true, resortEnabled: false }
    assert.equal(m.fieldKey(land), m.fieldKey(original), name)
    // Only the dormant room's initial bay count and the two switches can change.
    assert.deepEqual(land, { ...original, hallBays: s.hallBays || m.entryBays }, name)
  }
})

test('the room decides placement indoors and gives the saved outdoor choice back to the pool', () => {
  const base = scene('Golden Hour')
  for (const hallBays of [0, m.entryBays]) for (const hallBypass of [true, false])
    for (const hallCut of [0, 1, 2]) for (const resortEnabled of [true, false]) for (const resortReplace of [0, 1]) {
      const s = m.applyPatch(base, { hallBays, hallBypass, hallCut, resortEnabled, resortReplace })
      const room = hallBays > 0 && !hallBypass
      assert.equal(m.galleryOn(s), room)
      assert.equal(m.sceneBase(s), room ? (hallCut === 2 ? 'gallery' : 'landscape')
        : resortEnabled && resortReplace ? 'pool' : 'landscape')
      assert.equal(!!m.poolSite(s)?.pool, resortEnabled)
      if (resortEnabled) assert.equal(m.poolSite(s).pool.indoor, room)
      const withoutPool = m.applyPatch(s, { resortEnabled: false })
      assert.equal(m.galleryOn(withoutPool), room)
      assert.equal(m.fieldKey(m.applyPatch(withoutPool, m.galleryPower(withoutPool, false))), m.fieldKey(base))
    }
})

test('room power lets automatic styles follow the site and leaves explicit choices and city works alone', () => {
  const base = { ...defaults, riverEnabled: true, region: 'Bamboo grove', hallCut: 2, cityBasin: 1, citySluice: 1 }
  const room = m.applyPatch(base, m.galleryPower(base, true))
  assert.equal(m.match(m.route(room)).source, 'Liminal corridor')
  assert.equal(m.match(m.route(room)).entry, 'Concrete spillway')
  const fitted = m.applyPatch(room, { hallCut: 1 })
  assert.equal(m.match(m.route(fitted)).source, 'Forest river')
  let triangles = 0
  m.waterway(m.sceneFrame(fitted), () => triangles++)
  assert.equal(triangles, 0)
  const pinned = { ...room, waterwaySource: 'Aqueduct', waterwayEntry: 'Roman arch' }
  const off = m.applyPatch(pinned, m.galleryPower(pinned, false))
  assert.equal(m.match(m.route(off)).source, 'Aqueduct')
  assert.equal(m.match(m.route(off)).entry, 'Roman arch')
  m.waterway(m.sceneFrame({ ...off, riverEnabled: false }), () => triangles++)
  assert.ok(triangles > 0)
  const landscape = m.applyPatch(room, m.galleryPower(room, false))
  for (const key of ['region', 'space', 'waterwaySource', 'waterwayEntry', 'cityBasin', 'citySluice'])
    assert.equal(landscape[key], base[key], key)
})

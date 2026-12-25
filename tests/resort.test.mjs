import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/simulation/buildings/resort/resort'
      export * from './src/simulation/buildings/resort/resort-programs'
      export { Simulation } from './src/simulation/core/dynamics'
      export { controls, defaults, preset, presets } from './src/simulation/settings/settings'
      export { validateSettings } from './src/simulation/scenes/sharing/config'
      export { assignable } from './src/simulation/modulation/modulation'
      export { applyPatch } from './src/simulation/settings/recipe'
      export { hallPrograms } from './src/simulation/buildings/halls/hall-programs'
      export { skyService } from './src/simulation/buildings/foundry/foundry'
      export { poolSite } from './src/renderer/water/pool/pool-site'
      export { fieldKey, populate } from './src/renderer/land/terrain/field'
      export { poolHall } from './src/renderer/buildings/halls/liminal'
      export { Terrain } from './src/simulation/land/terrain/terrain'
      export { landscape, groundPlants } from './src/renderer/land/terrain/landscape'
      export { identify } from './src/renderer/camera/probe/probe'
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
    const scene = m.preset(m.presets.findIndex(x => x.name === title))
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
  assert.ok(sim.wakes.snapshot(s, sim.time))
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

test('each overlay can leave the other intact and both switches restore the same banks and scans', () => {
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
  const s = { ...base, ...resortPrograms['Thermal spring'] }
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
  for (const settings of [s, { ...s, ...m.hallPrograms['Pool rooms'] }]) {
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
    const s = { ...scene(title), ...resortPrograms['Midnight at the Sands'] }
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

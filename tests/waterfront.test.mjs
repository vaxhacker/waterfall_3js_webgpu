import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sanctuary115 } from './fixtures/sanctuary-115.mjs'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/waterfront'
      export { retroTour } from './packages/waterfall-core/src/sim/retro-tour'
      export { waterfront } from './packages/waterfall-core/src/gpu/waterfront'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
      export { towerLight } from './packages/waterfall-core/src/gpu/lighthouse'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { waterfrontBank } from './packages/waterfall-core/src/ui/waterfront'
      export { defaults, presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { restorePatch, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { morph } from './packages/waterfall-core/src/sim/slides'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  retroTour,
  waterfrontBank,
  waterfrontAdvice,
  waterfrontControls,
  waterfrontTerrain,
  waterfrontUniforms,
  skiffOffset,
  defaults,
  preset,
  presets,
  restorePatch,
  validateSettings,
  morph,
  assignable,
  fieldKey,
  waterfront,
  landscape,
  towerLight,
  Terrain,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('waterfront objects are optional and live controls preserve the terrain cache', () => {
  const fields = [...waterfrontBank.fields, ...waterfrontBank.groups.flatMap(({ fields }) => fields)]
  assert.deepEqual(fields.sort(), Object.keys(waterfrontControls).sort())
  const legacy = { ...defaults }
  const full = { ...defaults, jetty: 8, skiff: 1, signalTower: 1, tideWheel: 1 }
  for (const [key, [label, lo, hi, step]] of Object.entries(waterfrontControls)) {
    delete legacy[key]
    const baked = waterfrontTerrain.includes(key)
    assert.ok(label && waterfrontAdvice[key], key)
    assert.equal(assignable(key), !baked, key)
    assert.throws(() => validateSettings({ ...full, [key]: hi + step }))
    const low = validateSettings({ ...full, [key]: lo })
    const high = validateSettings({ ...full, [key]: hi })
    assert.equal(fieldKey(low) !== fieldKey(high), baked, key)
    if (baked) {
      assert.equal(morph(low, high, 0.5, false)[key], lo, key)
      assert.throws(() => validateSettings({ ...full, routes: { [key]: 1 } }))
    } else {
      assert.notDeepEqual(waterfrontUniforms(low), waterfrontUniforms(high), key)
    }
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  waterfront(defaults, () => assert.fail('The unmodified scene must have no waterfront objects'))
  for (const recipe of waterfrontBank.recipes)
    validateSettings({ ...defaults, ...waterfrontBank.base, ...recipe.patch })
})

test('legacy patches keep the dock, wheel and live routes and discard retired settings', () => {
  const legacy = {
    orrery: 1.2,
    orreryClock: 1,
    orreryLift: 0.84,
    meridianDial: 315,
    jetty: 7,
    tideWheel: 1,
    routes: { meridianDial: 2, tideDrive: 1 },
    routeAmounts: { meridianDial: { 2: 0.2 }, tideDrive: { 1: 0.4 } },
    routeRanges: { meridianDial: { 2: { min: 0, max: 80, scale: 80, curve: 1 } } },
    chainLanes: { meridianDial: 1 },
  }
  const clean = {
    ...preset(0),
    jetty: 7,
    tideWheel: 1,
    routes: { tideDrive: 1 },
    routeAmounts: { tideDrive: { 1: 0.4 } },
    routeRanges: {},
    chainLanes: {},
  }
  const invalid = () => Error('Unknown key')
  assert.deepEqual(validateSettings({ ...preset(0), ...legacy }), clean)
  // An old patch only contains the values the visitor changed. It still
  // uses the water that Hidden Sanctuary had when the patch was written.
  const archived = {
    ...clean, hallCut: 1, resortReplace: 0,
    ...sanctuary115, routes: clean.routes, routeAmounts: clean.routeAmounts,
    spray: 129, realLight: 0, realAir: 1, realShade: 1, realFootLine: 0, realGlow: 0,
  }
  assert.deepEqual(validateSettings(restorePatch(0, legacy, invalid)), archived)
  const explicit = { ...legacy, spray: 82, realAir: .74 }
  assert.deepEqual(validateSettings(restorePatch(0, explicit, invalid)), { ...archived, spray: 82, realAir: .74 })
  assert.throws(() => restorePatch(0, { ...legacy, unknown: 2 }, invalid), /Unknown key/)
  assert.throws(() => validateSettings({ ...clean, routes: { unknown: 2 } }), /Invalid LFO route/)
})

test('the retro and ink shots keep only their intended waterfront objects', () => {
  for (const [title, expected] of [
    ['First World.wrl', []],
    ['A Measure of Rain', [4, 5.125]],
  ]) {
    const index = presets.findIndex(({ name }) => name === title)
    assert.ok(index >= 0, title)
    const s = preset(index)
    const groups = new Set()
    waterfront(s, (_a, _b, _c, kind) => groups.add(kind))
    assert.deepEqual(groups, new Set(expected), title)
    assert.equal(waterfrontUniforms(s).length, 16)
  }
})

test('only grounded feet enter the wave raster, with moving parts tied to separate pivots', () => {
  for (const preview of [false, true]) {
    const s = { ...defaults, jetty: 12, skiff: 1.6, skiffLamp: 1, signalTower: 1.8, tideWheel: 1.65 }
    const groups = new Set()
    let triangles = 0,
      bed = Infinity,
      top = -Infinity
    waterfront(
      s,
      (a, b, c, kind, finish) => {
        groups.add(kind)
        triangles++
        assert.ok([...a, ...b, ...c].every(Number.isFinite))
        const [x, y, z] = b.map((v, i) => v - a[i])
        const [dx, dy, dz] = c.map((v, i) => v - a[i])
        assert.ok(Math.hypot(y * dz - z * dy, z * dx - x * dz, x * dy - y * dx) > 1e-9)
        if (kind === 4) {
          bed = Math.min(bed, a[1], b[1], c[1])
          top = Math.max(top, a[1], b[1], c[1])
          assert.ok(finish < 1)
        } else for (const f of [finish].flat()) assert.ok(f >= 10 && Math.abs(f - Math.round(f)) < 0.46)
      },
      preview,
    )
    assert.ok(bed < -s.depth && top < 3)
    assert.ok(triangles < 40000)
    assert.deepEqual(groups, new Set([4, 5.125, 5.25, 5.28125, 5.90625, 5.9375]))
  }
})

test('the skiff straddles the waterline and keeps clear of the jetty when it turns', () => {
  const free = { ...defaults, skiff: 1, jettyX: 0.2, jettyZ: 2.5 }
  const boat = (patch) => waterfrontUniforms({ ...free, ...patch }).slice(4, 8)
  assert.deepEqual(boat({}), [free.jettyX, free.jettyZ, 1, 0])
  let min = Infinity,
    max = -Infinity,
    beam = 0
  let floor = Infinity
  waterfront(free, (a, b, c, kind, finish, na, nb, nc) => {
    assert.equal(kind, 5.9375)
    for (const n of [na, nb, nc]) assert.ok(!n || Math.abs(Math.hypot(...n) - 1) < 1e-9)
    // Painted planks take the light on the outside.
    if (Array.isArray(finish) && Math.round(finish[0]) === 20 && finish[0] !== finish[2]) assert.ok(na[0] * a[0] > -1e-6)
    // The bilge floor stays above the pool.
    if (Array.isArray(finish) && finish[0] > 21.5 && finish[0] < 21.6) floor = Math.min(floor, a[1], b[1], c[1])
    for (const [x, y] of [a, b, c]) {
      min = Math.min(min, y)
      max = Math.max(max, y)
      beam = Math.max(beam, Math.abs(x))
    }
  })
  assert.ok(min < -0.2 && max > 0.45 && beam > 0.6)
  assert.ok(floor > 0.08)
  const [x, z] = boat({ jetty: 8 })
  const [rx, rz] = boat({ jetty: 8, jettyYaw: 90 })
  assert.ok(x - free.jettyX - beam > 1)
  assert.ok(Math.abs(rx - free.jettyX - (z - free.jettyZ)) < 1e-9)
  assert.ok(Math.abs(rz - free.jettyZ + (x - free.jettyX)) < 1e-9)
})

test('the tide mill keeps all 24 scoops aligned with the wake and the selected draft', () => {
  for (const preview of [false, true]) {
    for (const tideDraft of [0.04, 0.4]) {
      const s = { ...defaults, tideWheel: 1.3, tideX: -3.1, tideZ: 3.8, tideYaw: 90, tideDraft, tideSpray: 100 }
      const u = waterfrontUniforms(s)
      assert.deepEqual([u[0], u[2], u[3]], [s.tideX, s.tideZ, s.tideWheel])
      assert.equal(u[8], Math.PI / 2)
      const blades = new Set()
      const drops = new Set()
      let radius = 0
      let supports = 0
      waterfront(s, (a, b, c, kind, finish) => {
        if (kind === 5.265625) {
          assert.equal(finish, 30)
          const ids = [a, b, c].map(([x]) => Math.round(x))
          assert.equal(new Set(ids).size, 1)
          drops.add(ids[0])
        }
        for (const [x, y] of [a, b, c]) {
          if (kind === 4) {
            // With the axle along X the submerged piers flank the tips.
            assert.ok(Math.abs(x - s.tideX) > 0.51 * s.tideWheel)
            supports++
          }
          if (kind !== 5.25) continue
          radius = Math.max(radius, Math.hypot(x, y))
          if (finish === 26) blades.add(Math.round(12 * Math.atan2(x, y) / Math.PI + 24) % 24)
        }
      }, preview)
      assert.equal(blades.size, 24)
      assert.ok(drops.size > 0 && supports > 0)
      assert.ok(Math.abs(radius - 1.79) < 0.002)
      assert.ok(Math.abs(radius - u[1] / u[3] - tideDraft) < 0.002)
      const reverse = { ...s, tideDrive: -s.tideDrive }
      assert.equal(fieldKey(reverse), fieldKey(s))
      assert.equal(waterfrontUniforms(reverse)[10], -u[10])
    }
  }
})

test('the mills leave clear water for a full revolution of the paddles', () => {
  const mill = waterfrontBank.recipes.find(({ patch }) => patch.tideWheel)
  const stops = retroTour.filter(({ options }) => options.tideWheel)
  for (const { name, options } of [...stops, { name: mill.name, options: mill.patch }]) {
    const s = { ...defaults, ...options }
    const { vertices, architecture } = landscape(s)
    const uniforms = waterfrontUniforms(s)
    const [x, y, z, size] = uniforms
    const c = Math.cos(uniforms[8]), d = Math.sin(uniforms[8])
    // Transform bank triangles into the wheel's frame. Even their boxes
    // must miss the cylinder swept by the paddle tips and rim bolts.
    const point = (i) => {
      const u = vertices[i] - x, v = vertices[i + 2] - z
      return [u * c - v * d, vertices[i + 1] - y, u * d + v * c]
    }
    const gap = (a, b, c) => Math.max(0, Math.min(a, b, c), -Math.max(a, b, c))
    let clearance = Infinity
    for (let i = 0; i < architecture.start * 8; i += 24) {
      const a = point(i), b = point(i + 8), c = point(i + 16)
      const dz = gap(a[2], b[2], c[2]) - 0.56 * size
      if (dz > clearance) continue
      const r = Math.hypot(gap(a[0], b[0], c[0]), gap(a[1], b[1], c[1]))
      clearance = Math.min(clearance, Math.max(dz, r - 1.79 * size))
    }
    assert.ok(clearance > 0.05, `${name} has ${clearance.toFixed(3)} m clearance`)
  }
})

test('the skiff lantern hangs clear of the bow seat and the painter runs from the pile to the stem', () => {
  for (const skiffLamp of [0, 0.7, 1.2]) {
    const s = { ...defaults, skiff: 1.2, jetty: 5, skiffLamp }
    const hung = { low: Infinity, high: -Infinity }
    let stem = Infinity, pile = Infinity
    const [u, v] = skiffOffset(s)
    waterfront(s, (a, b, c, kind, finish) => {
      for (const [x, y, z] of [a, b, c]) {
        if (kind === 5.28125) {
          stem = Math.min(stem, Math.hypot(x, y - 0.69, z + 1.87))
          pile = Math.min(pile, Math.hypot(s.skiff * x + u - 0.79, s.skiff * y - 1.06, s.skiff * z + v))
        }
        if (kind !== 5.90625) continue
        hung.low = Math.min(hung.low, y)
        hung.high = Math.max(hung.high, y)
      }
    })
    assert.ok(stem < 0.03 && pile < 0.03)
    if (!skiffLamp) assert.equal(hung.low, Infinity)
    else {
      // 30 cm tall at 1x, over a seat at 0.3 m.
      assert.ok(Math.abs(hung.high - hung.low - 0.3 * skiffLamp) < 0.01)
      assert.ok(hung.low > 0.6 && hung.high < 1.2)
    }
  }
})

/** The tower's own triangles, given the land without it. */
function tower(s, preview = false) {
  const { vertices, solidCount } = landscape({ ...s, signalTower: 0, foliage: false }, preview)
  const land = vertices.slice(0, solidCount * 8), parts = []
  // These banks have moved apart already.
  waterfront({ ...s, skiff: 0, jetty: 0, opening: 1 }, (a, b, c, kind, finish) => parts.push({ points: [a, b, c], kind, finish: [finish].flat()[0] }), preview, preview, land)
  return { parts, terrain: new Terrain(vertices, solidCount, s.basin, s.depth) }
}

test('every lighthouse stands on the ground with its foot in sight and its lamp in the sky', () => {
  const scenes = presets.map((_, i) => preset(i)).filter((s) => s.signalTower > 0)
  assert.equal(scenes.length, 7)
  const beacon = presets.findIndex(({ name }) => name === 'The Beacon Holds Its Breath')
  assert.ok(beacon >= 0 && preset(beacon).signalTower > 0)
  for (const s of [...scenes, { ...defaults, signalTower: 1 }, { ...defaults, signalTower: 0.4, region: 'Open highlands' }]) for (const preview of [false, true]) {
    const { parts, terrain } = tower(s, preview), size = s.signalTower
    const heights = (from, to) => parts.filter(({ kind, finish }) => kind === 5.125 && finish >= from && finish < to).flatMap(({ points }) => points.map(([, y]) => y))
    const wall = Math.min(...heights(10.19, 10.46)), pier = Math.min(...heights(10.06, 10.18))
    const lens = heights(16.1, 16.3), lamp = (Math.min(...lens) + Math.max(...lens)) / 2
    // Most of the ground under the wall lies below it, and the pier goes on down until it stands on the lowest.
    let below = 0
    for (let i = 0; i < 16; i++) {
      const at = (r) => terrain.at(s.towerX + r * size * Math.sin(i * Math.PI / 8), s.towerZ + r * size * Math.cos(i * Math.PI / 8))
      below += at(1) < wall
      assert.ok(pier < Math.max(-s.depth, at(2)), `${s.region} ${s.towerX}: the pier hangs at ${i} of 16`)
    }
    assert.ok(below >= 10 && pier < wall - 0.6 * size, `${s.region} ${s.towerX}: ${below} of 16`)
    assert.ok(lamp > 11.6 * size - 0.01 && lamp - wall > 2.8 * size)
    if (s.towerX !== defaults.towerX) assert.ok(Math.abs(lamp - 11.65 * size) < 0.02)
  }
})

test('the lamp over the door joins the lights of the scene after the Christmas trees', () => {
  const s = { ...defaults, signalTower: 1, towerX: 0, towerZ: 5 }, dark = Array(56).fill(0)
  const land = { at: () => 0.6 }
  assert.equal(towerLight(defaults, dark, land), dark)
  const [x, y, z, height, red, green, blue, wide] = towerLight(s, dark, land)
  assert.ok(z > 6 && Math.abs(x) < 0.5 && y > 1 && height > 0 && wide > 0 && red > green && green > blue)
  const trees = [...dark]
  for (let i = 0; i < 48; i += 8) trees[i + 3] = 1
  assert.equal(towerLight(s, trees, land), trees, 'one place is too few')
  assert.equal(towerLight({ ...s, signalPower: 0 }, dark, land)[4], 0)
})

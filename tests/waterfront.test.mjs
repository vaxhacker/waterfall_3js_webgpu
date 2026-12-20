import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/waterfront'
      export { retroTour } from './src/sim/retro-tour'
      export { waterfront } from './src/gpu/waterfront'
      export { landscape } from './src/gpu/landscape'
      export { fieldKey } from './src/gpu/field'
      export { waterfrontBank } from './src/ui/waterfront'
      export { defaults, presets, preset } from './src/sim/settings'
      export { restorePatch, validateSettings } from './src/sim/config'
      export { assignable } from './src/sim/modulation'
      export { morph } from './src/sim/slides'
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
  assert.deepEqual(validateSettings(restorePatch(0, legacy, invalid)), clean)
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
    const s = { ...defaults, jetty: 12, skiff: 1.6, signalTower: 1.8, tideWheel: 1.65 }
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
        } else assert.ok(finish >= 10)
      },
      preview,
    )
    assert.ok(bed < -s.depth && top < 3)
    assert.ok(triangles < 40000)
    assert.deepEqual(groups, new Set([4, 5.125, 5.25, 5.28125, 5.9375]))
  }
})

test('the skiff straddles the waterline and keeps clear of the jetty when it turns', () => {
  const free = { ...defaults, skiff: 1, jettyX: 0.2, jettyZ: 2.5 }
  const boat = (patch) => waterfrontUniforms({ ...free, ...patch }).slice(4, 8)
  assert.deepEqual(boat({}), [free.jettyX, free.jettyZ, 1, 0])
  let min = Infinity,
    max = -Infinity,
    beam = 0
  waterfront(free, (a, b, c, kind) => {
    assert.equal(kind, 5.9375)
    for (const [x, y] of [a, b, c]) {
      min = Math.min(min, y)
      max = Math.max(max, y)
      beam = Math.max(beam, Math.abs(x))
    }
  })
  assert.ok(min < -0.2 && max > 0.45 && beam > 0.6)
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

test('the skiff lantern sits on its deck and the mooring runs to the port cleat', () => {
  for (const skiffLamp of [0, 0.7, 1.2]) {
    const s = { ...defaults, skiff: 1.2, jetty: 5, skiffLamp }
    let glass = 0
    let nearest = Infinity
    let highest = 0
    let deck = false
    waterfront(s, (a, b, c, kind, finish) => {
      for (const [x, y, z] of [a, b, c]) {
        if (kind === 5.28125) {
          nearest = Math.min(nearest, Math.hypot(x + 0.28, y - 0.555, z + 1.34))
        }
        if (kind !== 5.9375) continue
        if (finish === 16) glass++
        if (finish === 14 && y === 0.518) deck = true
        highest = Math.max(highest, y)
      }
    })
    assert.ok(deck)
    assert.ok(nearest < 0.02)
    assert.equal(glass > 0, skiffLamp > 0)
    assert.ok(highest <= Math.max(0.69, 0.518 + 0.568 * skiffLamp))
  }
})

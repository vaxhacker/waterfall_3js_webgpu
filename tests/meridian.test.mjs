import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/meridian-controls'
      export { meridian } from './src/sim/meridian'
      export { islandMachinery } from './src/gpu/meridian'
      export { fieldKey } from './src/gpu/field'
      export { meridianBank } from './src/ui/meridian'
      export { defaults } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
      export { exactValue } from './src/sim/recipe'
      export { assignable, modulate } from './src/sim/modulation'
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
  meridian,
  meridianBank,
  meridianAdvice,
  meridianControls,
  meridianTerrain,
  meridianUniforms,
  defaults,
  validateSettings,
  exactValue,
  morph,
  assignable,
  modulate,
  fieldKey,
  islandMachinery,
  indexBearing,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('island machinery is optional in old scenes and its live controls preserve the terrain cache', () => {
  const fields = [...meridianBank.fields, ...meridianBank.groups.flatMap(({ fields }) => fields)]
  assert.deepEqual(fields.sort(), Object.keys(meridianControls).sort())
  const legacy = { ...defaults }
  const full = { ...defaults, jetty: 8, skiff: 1, signalTower: 1, tideWheel: 1, orrery: 1 }
  for (const [key, [label, lo, hi, step]] of Object.entries(meridianControls)) {
    delete legacy[key]
    const baked = meridianTerrain.includes(key)
    assert.ok(label && meridianAdvice[key], key)
    assert.equal(assignable(key), !baked, key)
    assert.throws(() => validateSettings({ ...full, [key]: hi + step }))
    const low = validateSettings({ ...full, [key]: lo })
    const high = validateSettings({ ...full, [key]: hi })
    assert.equal(fieldKey(low) !== fieldKey(high), baked, key)
    if (baked) {
      assert.equal(morph(low, high, 0.5, false)[key], lo, key)
      assert.throws(() => validateSettings({ ...full, routes: { [key]: 1 } }))
    } else {
      assert.notDeepEqual(meridianUniforms(low), meridianUniforms(high), key)
    }
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  islandMachinery(defaults, () => assert.fail('The unmodified scene must have no machinery'))
  for (const recipe of meridianBank.recipes)
    validateSettings({ ...defaults, ...meridianBank.base, ...recipe.patch })
})

test('all eight island stops use editable settings and the dial opens the two shells at northwest', () => {
  assert.equal(meridian.length, 8)
  assert.equal(new Set(meridian.map(({ name }) => name)).size, 8)
  for (const { name, options, tags } of meridian) {
    assert.ok(tags.includes('Myst') && tags.includes('island'), name)
    const s = { ...defaults, ...options }
    assert.deepEqual(validateSettings(s), s, name)
    for (const [key, value] of Object.entries(options)) {
      if (typeof value === 'number') assert.equal(exactValue(key, String(value)), value, `${name} ${key}`)
    }
    for (const time of [0, 3.1, 6.2, 10]) {
      const uniforms = meridianUniforms(modulate(s, time))
      assert.equal(uniforms.length, 20)
      assert.ok(uniforms.every(Number.isFinite), name)
    }
  }
  const lift = (meridianDial) => meridianUniforms({ ...defaults, orrery: 1, meridianDial }).at(-1)
  assert.equal(indexBearing, 315)
  assert.equal(lift(0), 0)
  assert.equal(lift(360), 0)
  assert.equal(lift(indexBearing), 1)
  assert.equal(lift(indexBearing + 12), 0.5)
  assert.equal(lift(indexBearing - 12), 0.5)
  const sweep = { ...defaults, ...meridian.find(({ options }) => options.routes.meridianDial).options }
  assert.equal(meridianUniforms(modulate(sweep, 0)).at(-1), 0)
  assert.equal(meridianUniforms(modulate(sweep, 3.125)).at(-1), 1)
})

test('only grounded feet enter the wave raster, with moving parts tied to separate pivots', () => {
  for (const preview of [false, true]) {
    const s = { ...defaults, jetty: 12, skiff: 1.6, signalTower: 1.8, tideWheel: 1.65, orrery: 2 }
    const groups = new Set()
    let triangles = 0,
      bed = Infinity,
      top = -Infinity
    islandMachinery(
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
    assert.deepEqual(groups, new Set([4, 5.125, 5.25, 5.375, 5.5, 5.625, 5.75, 5.875, 5.9375]))
  }
})

test('the skiff straddles the waterline and keeps clear of the jetty when it turns', () => {
  const free = { ...defaults, skiff: 1, jettyX: 0.2, jettyZ: 2.5 }
  const boat = (patch) => meridianUniforms({ ...free, ...patch }).slice(8, 12)
  assert.deepEqual(boat({}), [free.jettyX, free.jettyZ, 1, 0])
  let min = Infinity,
    max = -Infinity,
    beam = 0
  islandMachinery(free, (a, b, c, kind) => {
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

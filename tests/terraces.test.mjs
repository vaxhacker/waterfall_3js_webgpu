import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { terraces, terraceTerrain } from './src/sim/terraces'
      export { terracedFalls } from './src/sim/terrace-tour'
      export { terraceArchitecture } from './src/gpu/terraces'
      export { terraceBank } from './src/ui/terraces'
      export { fieldKey } from './src/gpu/field'
      export { defaults, presets, preset } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
      export { exactValue } from './src/sim/recipe'
      export { assignable } from './src/sim/modulation'
      export { Terrain } from './src/sim/terrain'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  target: 'es2022',
  format: 'esm',
  platform: 'node',
  bundle: true,
  write: false,
})
const {
  terraces,
  terraceTerrain,
  terracedFalls,
  terraceArchitecture,
  terraceBank,
  fieldKey,
  defaults,
  presets,
  preset,
  validateSettings,
  exactValue,
  assignable,
  Terrain,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Cloud Terraces is optional, and only paint changes without rebuilding the site', () => {
  terraceArchitecture(defaults, () => assert.fail('Unexpected architecture in the default gorge'), false)
  const legacy = { ...defaults }
  const fields = [...terraceBank.fields, ...terraceBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(terraces.controls).sort())
  for (const [key, [, minimum, maximum, step]] of Object.entries(terraces.controls)) {
    delete legacy[key]
    const baked = terraceTerrain.includes(key)
    assert.equal(baked, key !== 'terracePaint')
    assert.equal(assignable(key), !baked, key)
    assert.notEqual(terraces.advice[key], '', key)
    const low = fieldKey({ ...defaults, [key]: minimum })
    const high = fieldKey({ ...defaults, [key]: maximum })
    assert.equal(low !== high, baked, key)
    assert.throws(() => validateSettings({ ...defaults, [key]: maximum + step }))
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  for (const { patch } of terraceBank.recipes)
    validateSettings({ ...defaults, ...terraceBank.base, ...patch })
})

test('all six landscapes have editable settings and a unique gallery entry', () => {
  assert.equal(terracedFalls.length, 6)
  for (const { name, options } of terracedFalls) {
    const index = presets.findIndex((scene) => scene.name === name)
    assert.ok(index >= 0, name)
    assert.equal(
      presets.findLastIndex((scene) => scene.name === name),
      index,
    )
    const settings = preset(index)
    for (const [key, value] of Object.entries(options)) {
      if (typeof value === 'number') assert.equal(exactValue(key, String(value)), value, `${name} ${key}`)
    }
    assert.deepEqual(validateSettings(settings), settings)
  }
})

// Rasterize only the site, in the same interleaved format used by landscape().
function site(options, preview) {
  const data = []
  const settings = { ...defaults, ...options }
  terraceArchitecture(
    settings,
    (a, b, c, material, shade) => {
      assert.ok(material === 0 || (material > 6 && material < 6.1), material)
      const [x, y, z] = b.map((value, i) => value - a[i])
      const [u, v, w] = c.map((value, i) => value - a[i])
      assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-10)
      for (const [x, y, z] of [a, b, c]) data.push(x, y, z, 0, 0, 0, material, shade)
    },
    preview,
  )
  assert.ok(data.length && data.length / 24 < 25000)
  assert.ok(data.every(Number.isFinite))
  return new Terrain(new Float32Array(data), data.length / 8, settings.basin, settings.depth)
}

test('the carved plinth displaces water while the open gateway spans it', () => {
  const maximum = Object.fromEntries(Object.entries(terraces.controls).map(([key, [, , max]]) => [key, max]))
  for (const preview of [true, false]) {
    const gateway = site({ stoneGateway: 1 }, preview)
    assert.ok(gateway.at(-0.72, -1.39) < 0)
    assert.ok(gateway.at(3.56, -1.39) > 0)
    const sculpture = site({ chacMool: 1 }, preview)
    assert.ok(sculpture.at(-0.72, 3.31) > 0.6)
    assert.ok(sculpture.at(-0.72, 4.51) < 0)
    site(maximum, preview)
    site({ ...maximum, terraceRelief: 0, terraceLevels: 3, causeway: 0.1, riverEnabled: true }, preview)
  }
})

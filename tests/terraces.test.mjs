import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { terraces, terraceTerrain } from './packages/waterfall-core/src/sim/terraces'
      export { forgeDials } from './packages/waterfall-core/src/sim/forge'
      export { terracedFalls } from './packages/waterfall-core/src/sim/terrace-tour'
      export { terraceArchitecture } from './packages/waterfall-core/src/gpu/terraces'
      export { terraceBank } from './packages/waterfall-core/src/ui/terraces'
      export { fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { defaults, presets, preset } from './packages/waterfall-core/src/sim/settings'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { exactValue } from './packages/waterfall-core/src/sim/recipe'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { wheelHub, wheelYaw } from './packages/waterfall-core/src/sim/waterfront'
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
  forgeDials,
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
  wheelHub,
  wheelYaw,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Cloud Terraces is optional, with live paint and forge controls', () => {
  terraceArchitecture(defaults, () => assert.fail('Unexpected architecture in the default gorge'), false)
  const legacy = { ...defaults }
  const fields = [...terraceBank.fields, ...terraceBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(terraces.controls).sort())
  for (const [key, [, minimum, maximum, step]] of Object.entries(terraces.controls)) {
    delete legacy[key]
    const baked = terraceTerrain.includes(key)
    assert.equal(baked, key !== 'terracePaint' && !Object.hasOwn(forgeDials, key))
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
function site(options, preview, budget = 25000) {
  const data = []
  const settings = { ...defaults, ...options }
  terraceArchitecture(
    settings,
    (a, b, c, material, shade, ...normals) => {
      assert.ok(material === 0 || (material > 6 && material < 6.1), material)
      for (const n of normals) assert.ok(Math.abs(1 - Math.hypot(...n)) < 1e-6)
      const [x, y, z] = b.map((value, i) => value - a[i])
      const [u, v, w] = c.map((value, i) => value - a[i])
      assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-10)
      for (const [j, [x, y, z]] of [a, b, c].entries())
        data.push(x, y, z, 0, 0, 0, material, typeof shade === 'number' ? shade : shade[j])
    },
    preview,
  )
  // A single scene remains inside the original budget. Stress the
  // combined mesh separately, including the furnace and carved markers.
  assert.ok(data.length && data.length / 24 < budget)
  assert.ok(data.every(Number.isFinite))
  return new Terrain(new Float32Array(data), data.length / 8, settings.basin, settings.depth)
}

test('the carved plinth displaces water while the open gateway spans it', () => {
  const maximum = Object.fromEntries(Object.entries(terraces.controls).map(([key, [, , max]]) => [key, max]))
  for (const preview of [true, false]) {
    for (const { options } of terracedFalls) site(options, preview)
    const gateway = site({ stoneGateway: 1 }, preview)
    assert.ok(gateway.at(-0.72, -1.39) < 0)
    assert.ok(gateway.at(3.56, -1.39) > 0)
    const sculpture = site({ chacMool: 1 }, preview)
    assert.ok(sculpture.at(-0.72, 3.31) > 0.6)
    assert.ok(sculpture.at(-0.72, 4.51) < 0)
    site({ ...maximum, tideWheel: 1.65 }, preview, 64000)
    site(
      { ...maximum, terraceRelief: 0, terraceLevels: 3, causeway: 0.1, riverEnabled: true },
      preview,
      64000,
    )
  }
})

test('both carved markers have open bores at the smallest and largest settings', () => {
  const s = preset(presets.findIndex((scene) => scene.name === 'The Flooded Ballcourt'))
  for (const courtRing of [0.6, s.courtRing, 1.24]) {
    const w = s.courtWalls * courtRing
    const offset = 4.75 * s.terraceSpread - 0.11 * s.courtWalls - 0.96 * w
    const y = 3.24 * s.courtWalls
    for (const preview of [true, false]) {
      const rays = [-1, 1].flatMap((sign) =>
        [0, 0.29, 0.63].map((r) => ({ x: -0.72 + sign * offset, y: y + r * w, hit: false })),
      )
      // Project along the court axis, the same direction as the bore.
      terraceArchitecture(
        { ...s, courtRing },
        (a, b, c) => {
          const u = b[0] - a[0],
            v = b[1] - a[1]
          const h = c[0] - a[0],
            k = c[1] - a[1]
          const det = u * k - v * h
          if (Math.abs(det) < 1e-10) return
          for (const ray of rays) {
            const x = ray.x - a[0],
              y = ray.y - a[1]
            const i = (x * k - y * h) / det,
              j = (y * u - x * v) / det
            if (Math.min(i, j, 1 - i - j) >= -1e-8) ray.hit = true
          }
        },
        preview,
      )
      assert.deepEqual(
        rays.map((r) => r.hit),
        [false, false, true, false, false, true],
      )
    }
  }
})

test('the bowl fills inside its rim and leaves the pool collision mask unchanged', () => {
  const s = preset(presets.findIndex((scene) => scene.name === 'Splayed Upon the Chac Mool'))
  const dry = site({ ...s, chacWater: 0 }, false)
  for (const water of [0, 1, 50, 100]) {
    const levels = new Set()
    terraceArchitecture(
      { ...s, chacWater: water },
      (a, b, c, m) => {
        if (m === 6 + 7 / 256) for (const p of [a, b, c]) levels.add(p[1] / s.chacMool)
      },
      false,
    )
    assert.equal(levels.size, Number(water > 0))
    for (const h of levels) assert.ok(h > 1.267 && h < 1.404)
    assert.deepEqual(site({ ...s, chacWater: water }, false).heights, dry.heights)
  }
})

test('the forge has its own waterworks and the mill clears the workshop', () => {
  const s = preset(presets.findIndex((scene) => scene.name === 'The Drowned Forge'))
  assert.ok(s.oreForge && s.tideWheel && s.tideDrive)
  assert.equal(s.courtWalls + s.stoneGateway + s.hallBays, 0)
  assert.deepEqual(validateSettings(s), s)
  for (const preview of [true, false]) {
    const ground = site(s, preview)
    assert.ok(ground.at(-0.72, 1.26) < 0)
    const [hx, hy, hz] = wheelHub(s)
    const angle = wheelYaw(s)
    let clearance = Infinity
    const parts = new Set()
    terraceArchitecture(
      s,
      (a, b, c, m) => {
        parts.add(m)
        // Sample each facet against the cylinder swept by the paddle tips.
        for (let i = 0; i <= 4; i++)
          for (let j = 0; j <= 4 - i; j++) {
            const coordinate = (k) => a[k] + ((b[k] - a[k]) * i + (c[k] - a[k]) * j) / 4
            const x = coordinate(0) - hx,
              y = coordinate(1) - hy,
              z = coordinate(2) - hz
            const radial = Math.hypot(x * Math.cos(angle) - z * Math.sin(angle), y)
            const axial = Math.abs(x * Math.sin(angle) + z * Math.cos(angle))
            clearance = Math.min(clearance, Math.max(radial - 1.79 * s.tideWheel, axial - 0.54 * s.tideWheel))
          }
      },
      preview,
    )
    assert.ok(clearance > 0.1, clearance)
    const stationary = new Set()
    terraceArchitecture({ ...s, tideWheel: 0 }, (_a, _b, _c, m) => stationary.add(m), preview)
    for (const id of [17, 18, 19]) {
      assert.ok(parts.has(6 + id / 256))
      assert.ok(!stationary.has(6 + id / 256))
    }
  }
})

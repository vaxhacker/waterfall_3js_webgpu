import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/station'
      export { station } from './src/gpu/station'
      export { defaults } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
      export { assignable } from './src/sim/modulation'
      export { stationBank } from './src/ui/station'
      export { searchSettings } from './src/ui/catalog'
      export { settingTags } from './src/sim/scene-search'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  target: 'es2022',
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  defaults,
  validateSettings,
  assignable,
  station,
  stationBank,
  searchSettings,
  settingTags,
  stationControls,
  stationAdvice,
  stationUniforms,
  stationHalls,
  stationX,
  stackBase,
  stackRise,
  gateLamps,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('station dials are exposed, independently mappable and optional in older scenes', () => {
  const legacy = { ...defaults }
  const slots = new Set()
  const fields = [...stationBank.fields, ...stationBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), [...Object.keys(stationControls), 'windows', 'stackHeight'].sort())
  const results = searchSettings('substation')
  assert.ok(fields.every((field) => results.includes(field)))
  for (const [key, [label, lo, hi, step]] of Object.entries(stationControls)) {
    assert.ok(label && stationAdvice[key] && assignable(key), key)
    delete legacy[key]
    assert.throws(() => validateSettings({ ...defaults, [key]: hi + step }))
    const low = stationUniforms(validateSettings({ ...defaults, [key]: lo }))
    const high = stationUniforms(validateSettings({ ...defaults, [key]: hi }))
    const changes = low.flatMap((n, i) => (n === high[i] ? [] : [i]))
    assert.equal(changes.length, 1, key)
    slots.add(changes[0])
    assert.ok([...low, ...high].every(Number.isFinite), key)
  }
  assert.equal(slots.size, 12)
  assert.deepEqual(validateSettings(legacy), defaults)
})

test('station recipes leave the camera, liquid, stack height and modulation routes alone', () => {
  const source = { ...defaults, frameRadius: 17, stackHeight: 0.77, routes: { windows: 1 } }
  for (const { name, patch } of stationBank.recipes) {
    const s = validateSettings({ ...source, ...stationBank.base, ...patch })
    assert.equal(s.region, 'Power station', name)
    const tags = settingTags(s)
    assert.ok(tags.includes('substation'))
    assert.equal(tags.includes('lit windows'), !!(s.windows && s.windowCoverage))
    assert.equal(tags.includes('sluice lamps'), !!s.gateLights)
    for (const key of ['frameRadius', 'liquid', 'stackHeight', 'routes', 'sky'])
      assert.deepEqual(s[key], source[key], key)
    if (name === 'Blackout') assert.equal(s.windows + s.gateLights + s.stackBeacons, 0)
    else assert.ok(s.windows * s.windowCoverage > 0)
  }
})

test('four tapered ladders register with the filtered rungs and recess fully inside the shafts', () => {
  for (const stackHeight of [0.55, 0.95, 1.55]) {
    const s = { ...defaults, region: 'Power station', stackHeight }
    const y0 = stackBase + 0.54
    const run = stackRise(s) - 1.35
    const count = Math.round(run / 0.31)
    const ladders = new Map()
    station(s, (a, b, c, kind, finish) => {
      if (finish !== 10) return
      assert.equal(kind, 6, 'steel must stay out of the water raster')
      const rear = a[2] < -14
      const x = stationX + Math.sign(a[0] - stationX) * (rear ? 5.61 : 7.54)
      const z = rear ? -17.32 : -10.24
      const pts = [a, b, c]
      for (const [u, y, v] of pts) {
        const t = (y - y0) / run
        const inside = (0.81 - 0.235 * t) * Math.cos(Math.PI / 36)
        assert.ok(Math.hypot(u - x, v - z - 0.19) < inside, 'subpixel steel still breaking the silhouette')
      }
      // Only the rungs cross the axis. Check both edges, not the
      // brackets and tubes alongside them.
      if (!pts.some((p) => p[0] < x) || !pts.some((p) => p[0] > x)) return
      const heights = ladders.get(x) ?? new Set()
      ladders.set(x, heights)
      for (const [u, y, v] of pts) {
        assert.ok(Math.abs(Math.abs(u - x) - 0.16) < 1e-8)
        assert.ok(v - z > 0.81 - 0.235 * (y - y0) / run, 'rung buried in close view')
        heights.add(y)
      }
    })
    assert.equal(ladders.size, 4)
    for (const heights of ladders.values()) {
      assert.equal(heights.size, count * 2)
      const edges = [...heights].sort((a, b) => a - b)
      for (let i = 0; i < count; i++) {
        const center = y0 + (run * (i + 0.5)) / count
        assert.ok(Math.abs(edges[2 * i] - center + 0.014) < 1e-8)
        assert.ok(Math.abs(edges[2 * i + 1] - center - 0.014) < 1e-8)
      }
    }
  }
})

test('the gallery and outdoor light sources coincide with the glazing and lamp meshes', () => {
  for (const riverEnabled of [false, true]) {
    const s = { ...defaults, region: 'Power station', riverEnabled, stackHeight: riverEnabled ? 0.55 : 1.55 }
    const u = stationUniforms(s)
    assert.equal(u.length, 40)
    assert.deepEqual(u.slice(28), gateLamps(riverEnabled).flat())
    const lamps = [],
      glass = [],
      beacons = []
    let top = -Infinity
    station(s, (a, b, c, kind, finish) => {
      assert.ok([4, 6].includes(kind))
      assert.ok([...a, ...b, ...c].every(Number.isFinite))
      const [x, y, z] = b.map((v, i) => v - a[i])
      const [dx, dy, dz] = c.map((v, i) => v - a[i])
      assert.ok(Math.hypot(y * dz - z * dy, z * dx - x * dz, x * dy - y * dx) > 1e-9, 'finite face normal')
      top = Math.max(top, a[1], b[1], c[1])
      if (finish === 7 || finish === 4 || finish === 8) {
        assert.equal(kind, 6, 'glass and light fixtures must never enter the collision raster')
        const points = finish === 7 ? lamps : finish === 8 ? beacons : glass
        points.push(a, b, c)
      }
    })
    assert.equal(top, u[14], 'actual chimney rim')
    assert.ok(beacons.length && beacons.every(([, y]) => y < top && y > top - 0.44))
    for (const side of [-1, 1])
      for (const [d, y, z] of gateLamps(riverEnabled)) {
        assert.ok(lamps.some(([lx, ly, lz]) => Math.hypot(lx - stationX - side * d, ly - y, lz - z) < 0.11))
      }
    for (const [row, hall] of stationHalls(riverEnabled).entries()) {
      const i = 16 + 4 * row
      const front = glass.filter(
        ([, y, z]) => z < hall.z && z > hall.z - 0.1 && y >= hall.bottom && y < hall.top,
      )
      assert.ok(front.length)
      assert.equal(Math.min(...front.map((p) => p[1])), u[i + 1], 'sill')
      assert.equal(Math.max(...front.map((p) => p[1])), u[i + 2], 'crown')
    }
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from './src/sim/transit-station'
    export {ticketTour} from './src/sim/ticket-tour'
    export {transitArchitecture} from './src/gpu/transit-station'
    export {transitBank} from './src/ui/transit-station'
    export {defaults,preset} from './src/sim/settings'
    export {sceneCatalog,sceneFilter} from './src/sim/scene-search'
    export {validateSettings} from './src/sim/config'
    export {exactValue} from './src/sim/recipe'
    export {assignable} from './src/sim/modulation'
    export {fieldKey} from './src/gpu/field'
    export {morph} from './src/sim/slides'
    export {tours,sceneIndex,parseTour} from './src/sim/tours'
  `,
  },
  target: 'es2022',
  platform: 'node',
  format: 'esm',
  loader: { '.bin': 'binary' },
  bundle: true,
  write: false,
})
const {
  stationArt,
  stationArtUniforms,
  ticketTour,
  transitTerrain,
  transitArchitecture,
  transitBank,
  defaults,
  preset,
  sceneCatalog,
  sceneFilter,
  validateSettings,
  exactValue,
  assignable,
  fieldKey,
  morph,
  tours,
  sceneIndex,
  parseTour,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('station controls are optional, editable and split between geometry and live material settings', () => {
  const fields = [...transitBank.fields, ...transitBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(stationArt.controls).sort())
  const legacy = { ...defaults }
  const full = { ...defaults, transitGates: 3, trolleyCars: 2, trolleyTwin: 1, transitInverted: 1 }
  for (const [key, [label, lo, hi, step]] of Object.entries(stationArt.controls)) {
    delete legacy[key]
    const baked = transitTerrain.includes(key)
    assert.ok(label && stationArt.advice[key], key)
    assert.equal(assignable(key), !baked, key)
    assert.throws(() => validateSettings({ ...full, [key]: hi + step }), key)
    const low = validateSettings({ ...full, [key]: lo }),
      high = validateSettings({ ...full, [key]: hi })
    assert.equal(fieldKey(low) !== fieldKey(high), baked, key)
    if (baked) {
      assert.equal(morph(low, high, 0.5, false)[key], lo, key)
      assert.throws(() => validateSettings({ ...full, routes: { [key]: 1 } }), key)
    } else assert.notDeepEqual(stationArtUniforms(low), stationArtUniforms(high), key)
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  transitArchitecture(defaults, () => assert.fail('An unchanged scene has no station'))
  for (const patch of Object.values(transitBank.recipes))
    validateSettings({ ...defaults, ...transitBank.base, ...patch })
})

test('the return line mirrors each solid car across the hall and keeps the stationary gates separate', () => {
  for (const preview of [false, true]) {
    const s = {
      ...defaults,
      hallBays: 12,
      transitGates: 12,
      trolleyCars: 4,
      trolleyTwin: 1,
      transitInverted: 1,
    }
    const batches = [[], [], []]
    transitArchitecture(
      s,
      (a, b, c, kind, finish) => {
        assert.equal(kind, 5.125)
        assert.ok(finish >= 180 && finish < 210)
        assert.ok([...a, ...b, ...c].every(Number.isFinite))
        const [x, y, z] = b.map((v, i) => v - a[i]),
          [u, v, w] = c.map((q, i) => q - a[i])
        assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-9, 'degenerate face')
        batches[Math.floor((finish - 180) / 10)].push([a, b, c, finish])
      },
      preview,
    )
    const [gates, outward, inbound] = batches
    assert.ok(gates.length && outward.length)
    assert.ok(gates.length + outward.length + inbound.length < 50000)
    assert.equal(outward.length, inbound.length)
    for (const [i, [a, , , finish]] of outward.entries()) {
      const [b, , , other] = inbound[i]
      assert.equal(other, finish + 10)
      assert.ok(Math.abs(a[0] + b[0] + 1.44) < 1e-8)
      assert.ok(Math.abs(a[1] + b[1] - s.hallDeck - s.hallHeight) < 1e-8)
      assert.equal(a[2], b[2])
    }
  }
})

test('The Return Ticket uses ordinary editable gallery settings and artist aliases', () => {
  const tour = tours.find((t) => t.name === 'The Return Ticket')
  assert.deepEqual(parseTour(JSON.stringify(tour)), tour)
  assert.deepEqual(
    tour.cues.map((c) => c.scene),
    ticketTour.map((s) => s.name),
  )
  for (const { name, options } of ticketTour) {
    const s = preset(sceneIndex(name))
    for (const [key, value] of Object.entries(options)) {
      if (typeof value === 'number') assert.equal(exactValue(key, String(value)), value, `${name} ${key}`)
    }
    assert.deepEqual(validateSettings(s), s, name)
    const uniforms = stationArtUniforms(s)
    assert.equal(uniforms.length, 8)
    assert.ok(uniforms.every(Number.isFinite))
  }
  for (const alias of ['#Paul Kirchner', '#Kirchener Paul', '#paul-kirchner', '#kirchener-paul']) {
    assert.ok(
      sceneCatalog.filter(sceneFilter(alias)).some((s) => s.name === 'Platform Zero'),
      alias,
    )
  }
  const ink = preset(sceneIndex('Platform Zero'))
  assert.equal(ink.look, 'Comic ink')
  assert.deepEqual([ink.monoMix, ink.monoTint], [1, 0])
  assert.ok(ink.fallDirection < 0 && ink.lineWeight < 1 && ink.printChroma === 0)
})

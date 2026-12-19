import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './src/sim/foundry'
    export {foundryArchitecture} from './src/gpu/foundry'
    export {foundryTour} from './src/sim/foundry-tour'
    export {foundryBank} from './src/ui/foundry'
    export {defaults,preset,presets} from './src/sim/settings'
    export {validateSettings} from './src/sim/config'
    export {assignable} from './src/sim/modulation'
    export {Terrain} from './src/sim/terrain'
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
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
  foundryTour,
  foundryBank,
  barrelPositions,
  outfallContacts,
  defaults,
  preset,
  presets,
  validateSettings,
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
    assert.ok(shot.cityTowers > 0 && shot.outfallCount > 0)
  }
  assert.ok(shots.some((s) => s.liquid === 'Sewage' && s.barrelCount > 0))
  assert.ok(shots.some((s) => s.liquid === 'Toxic waste' && s.barrelCount > 0))
  assert.equal(shots.filter((s) => s.cityLift > 0 && s.cityClouds > 0 && s.outfallHeight > 5.7).length, 2)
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

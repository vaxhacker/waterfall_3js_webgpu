import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export {defaults} from './packages/waterfall-core/src/sim/settings'
      export {validateSettings} from './packages/waterfall-core/src/sim/config'
      export {exactValue, applyPatch} from './packages/waterfall-core/src/sim/recipe'
      export {hallKeys, hallPrograms, tubePrograms} from './packages/waterfall-core/src/sim/hall-programs'
      export {hallRecipes, hallTerrain, liminalUniforms} from './packages/waterfall-core/src/sim/liminal'
      export {poolHall} from './packages/waterfall-core/src/gpu/liminal'
      export {galleryData} from './packages/waterfall-core/src/sim/ballast'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Gallery programs recall only local controls and survive exact entry and scene validation', () => {
  const original = {
    ...m.defaults,
    hallBypass: true,
    hallBays: 4,
    hallStairs: 5,
    tileWear: 0.75,
    tubeSeed: 112,
    tubeFailures: 0.59,
    tubeRate: 0.9,
    tubeFlicker: 0.36,
    gravity: 3,
    audioLevel: 25,
    routes: { tubePower: 7 },
  }
  for (const key of m.hallTerrain) assert.ok(m.hallKeys.includes(key))
  assert.equal(m.hallKeys.length, 41)
  for (const [name, patch] of Object.entries(m.hallPrograms)) {
    assert.deepEqual(Object.keys(patch).sort(), [...m.hallKeys].sort(), name)
    let manual = original
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'number') assert.equal(m.exactValue(key, String(value)), value, `${name} · ${key}`)
      manual = m.applyPatch(manual, { [key]: value })
    }
    const applied = m.applyPatch(original, patch)
    assert.deepEqual(applied, { ...original, ...patch })
    assert.deepEqual(applied, manual)
    assert.deepEqual(m.validateSettings(applied), applied)
    const active = name !== 'Remove building'
    assert.equal(applied.hallBypass, !active)
    assert.equal(applied.hallBays > 0, active)
    assert.equal(m.liminalUniforms(applied)[0], patch.hallBays)
    let faces = 0
    m.poolHall(
      applied,
      (a, b, c) => {
        faces++
        assert.ok([...a, ...b, ...c].every(Number.isFinite))
      },
      true,
    )
    assert.equal(faces > 0, active, name)
  }
  for (const [name, patch] of Object.entries(m.hallRecipes))
    for (const [key, value] of Object.entries(patch)) assert.equal(m.hallPrograms[name][key], value)
})

test('Tube choices leave gallery power, architecture and shared circuit timing untouched', () => {
  const clock = { ballastTurns: 0.4, restartTurns: 0.6 }
  const outputs = new Set()
  for (const patch of Object.values(m.tubePrograms)) {
    for (const key of Object.keys(patch)) assert.ok(m.hallKeys.includes(key) && key.startsWith('tube'))
    const room = { ...m.defaults, hallBypass: true, hallBays: 6, tubeRate: 0.73, tubeFlicker: 0.37 }
    const next = m.applyPatch(room, patch)
    assert.deepEqual(m.validateSettings(next), next)
    assert.deepEqual(m.galleryData(next, clock), m.galleryData(room, clock))
    const lights = m.galleryData({ ...next, hallBypass: false }, clock)
    assert.ok(lights.every(Number.isFinite))
    outputs.add(JSON.stringify(lights.slice(12)))
  }
  assert.equal(outputs.size, 3)
})

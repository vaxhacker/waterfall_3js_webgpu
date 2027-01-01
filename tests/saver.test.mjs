import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/sim/saver-programs'
      export { saverDefaults, saverRecipes, saverUniforms } from './packages/waterfall-core/src/sim/saver'
      export { idle, idleRecipes, idleUniforms } from './packages/waterfall-core/src/sim/idle'
      export { night, nightRecipes, nightUniforms } from './packages/waterfall-core/src/sim/night-effects'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { sceneProps } from './packages/waterfall-core/src/gpu/props'
    `,
  },
  platform: 'node', format: 'esm', bundle: true, minify: true, target: 'es2022', write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const dials = { ...m.idle.defaults, ...m.night.defaults, ...m.saverDefaults }
const scene = {
  ...m.defaults, checkerBall: 0.5, codeHue: 62, codeLayers: 3, audioPad: 43, gravity: 5.17,
  routes: { toastHeat: 2 }, toastSeed: 12, crtCount: 4, soap: 1, lattice: 1.45, saverBypass: true,
}
const pick = s => Object.fromEntries(m.saverKeys.map(key => [key, s[key]]))

test('each screensaver recalls a complete isolated patch, including the original effect recipes', () => {
  const known = { ...m.idleRecipes, ...m.saverRecipes, ...m.nightRecipes }
  assert.deepEqual([...m.saverKeys].sort(), [...Object.keys(dials), 'saverBypass'].sort())
  assert.deepEqual(m.saverResets.classic, { ...m.idle.defaults, ...known.Clear })
  assert.deepEqual(m.saverResets.desktop, { ...m.night.defaults, ...known['Clear desktop'] })
  delete known.Clear
  delete known['Clear desktop']
  const names = new Set()
  for (const item of m.saverPrograms) {
    const { name, patch, layer } = item
    names.add(name)
    assert.ok(patch[layer] > 0, name)
    assert.equal(patch.saverBypass, false)
    assert.deepEqual(Object.keys(patch).sort(), [...m.saverKeys].sort(), name)
    if (known[name]) assert.deepEqual(patch, { ...dials, ...known[name], saverBypass: false }, name)
    for (const key of Object.keys(dials)) {
      const [, min, max] = m.controls[key]
      assert.ok(patch[key] >= min && patch[key] <= max, key)
    }
    const loaded = m.applyPatch(scene, patch)
    assert.deepEqual(loaded, { ...scene, ...patch }, name)
    assert.deepEqual(pick(m.validateSettings(loaded)), patch, name)
    assert.equal(m.currentSaver(loaded), item, name)
    assert.equal(m.hasSaver(loaded), true)
    assert.equal(m.currentSaver({ ...loaded, toastScale: 1.827 }), undefined)
  }
  assert.equal(names.size, m.saverPrograms.length)
  assert.ok(Object.keys(known).every(name => names.has(name)))
})

test('power seeds the empty desktop, protects prepared values and preserves routed zeroes', () => {
  for (const saverBypass of [true, false]) {
    const empty = { ...m.defaults, saverBypass }
    assert.equal(m.hasSaver(empty), false)
    const first = m.applyPatch(empty, m.saverPower(empty))
    assert.ok(first.toasters > 0 && first.toastSlices > 0)
    assert.equal(first.saverBypass, false)
    assert.equal(m.currentSaver(first).name, 'Breakfast flight')
    const custom = { ...empty, toastSpeed: -1.52, toastHue: 170 }
    const flight = m.applyPatch(custom, m.saverPower(custom))
    assert.deepEqual(flight, { ...custom, toasters: first.toasters, saverBypass: false })
    const routed = { ...empty, routes: { soap: 1 } }
    assert.equal(m.hasSaver(routed), true)
    assert.deepEqual(m.saverPower(routed), { saverBypass: !saverBypass })
  }
})

test('bypass gates actual render batches and uniforms without hiding sky glyphs or the physics ball', () => {
  const bare = { ...scene, ...dials, saverBypass: false }
  for (const item of m.saverPrograms) {
    const active = { ...scene, ...item.patch }
    const off = m.applyPatch(active, m.saverPower(active))
    assert.deepEqual(off, { ...active, saverBypass: true })
    assert.equal(m.currentSaver(off), item)
    assert.equal(m.validateSettings(off).saverBypass, true)
    assert.deepEqual(m.applyPatch(off, m.saverPower(off)), active)
    let changed = false
    for (const prop of m.sceneProps.filter(p => p.module === 'saver')) {
      if (prop.id === 'checkerball') {
        assert.equal(prop.instances(off), 1)
        assert.equal(prop.instances(active), 1)
      } else {
        assert.equal(prop.instances(off), 0)
        changed ||= prop.instances(active) > 0
      }
    }
    for (const pack of [m.saverUniforms, m.idleUniforms, m.nightUniforms]) {
      assert.deepEqual(pack(off), pack(bare))
      assert.ok(pack(active).every(Number.isFinite))
      changed ||= pack(active).some((value, i) => value !== pack(bare)[i])
    }
    assert.ok(changed, item.name)
  }
})

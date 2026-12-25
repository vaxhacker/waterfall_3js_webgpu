import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { pipes, pour, pours, pulseAt, toxicIdle, toxicKeys, toxicLooks } from './src/ui/toxic-settings'
      export { toxicApp } from './src/ui/toxic-app'
      export { shownAt, waterAt, outfallView } from './src/gpu/outfall-view'
      export { effluentRecipes } from './src/sim/effluent'
      export { applyPatch } from './src/sim/recipe'
      export { controls, defaults } from './src/sim/settings'
      export { otherLocations, settingLocations } from './src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const {
  pipes, pour, pours, pulseAt, toxicIdle, toxicKeys, toxicLooks, toxicApp, shownAt, waterAt, outfallView, effluentRecipes, applyPatch, controls, defaults,
  otherLocations, settingLocations,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

const scene = (patch) => applyPatch(defaults, patch)

test('TOXIC holds every effluent setting once', () => {
  const effluent = settingLocations['Fluid › Effluent'].split(' ').sort()
  assert.deepEqual([...toxicKeys].sort(), effluent)
  assert.deepEqual(Object.keys(otherLocations).filter((key) => otherLocations[key].includes('Apps › TOXIC')).sort(), effluent)
})

test('the looks are the recipes that were there, each with every value of the window', () => {
  assert.deepEqual(Object.keys(toxicLooks), Object.keys(effluentRecipes))
  for (const [name, look] of Object.entries(toxicLooks)) {
    assert.deepEqual(Object.keys(look).sort(), [...toxicKeys].sort(), name)
    for (const [key, value] of Object.entries(look)) {
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
      assert.equal(value, effluentRecipes[name][key] ?? defaults[key], `${name} ${key}`)
    }
  }
})

test('it knows whether waste pours, also in a mixture', () => {
  const states = [
    [{}, false, false],
    [{ liquid: 'Sewage' }, true, false],
    [{ liquid: 'Toxic waste' }, false, true],
    [{ liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 40 }, true, true],
    [{ liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 0 }, true, false],
    [{ liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 100 }, false, true],
    [{ liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 0, routes: { liquidMix: 1 } }, true, true],
    [{ liquidC: 'Toxic waste', mixDoseC: 20 }, false, true],
    [{ liquidD: 'Sewage', mixDoseD: 0 }, false, false],
  ]
  for (const [patch, sewage, toxic] of states) {
    const s = scene(patch)
    assert.deepEqual([pours(s, 'Sewage'), pours(s, 'Toxic waste')], [sewage, toxic], JSON.stringify(patch))
    assert.equal(toxicApp.active(s), [sewage && 'Sewage', toxic && 'Toxic waste'].filter(Boolean).join(' + '))
  }
})

test('pouring a waste puts it in, and taking it out restores the scene', () => {
  for (const waste of ['Sewage', 'Toxic waste']) {
    assert.deepEqual(pour(scene({ liquid: waste }), waste), {}, 'nothing to do')
    for (const patch of [{}, { liquidMix: 100, liquidB: 'Oil' }, { liquidMix: 40, liquidB: 'Oil' }]) {
      const before = scene(patch), change = pour(before, waste), after = applyPatch(before, change)
      assert.ok(pours(after, waste), `${waste} ${JSON.stringify(patch)}`)
      const [slot] = Object.keys(change)
      const back = applyPatch(after, { [slot]: before[slot] })
      assert.ok(!pours(back, waste))
      for (const key of toxicKeys) assert.equal(back[key], before[key], key)
    }
  }
  // One waste takes the place of the other and leaves the rest of the mixture alone.
  const mixed = scene({ liquid: 'Oil', liquidB: 'Sewage', liquidMix: 40 })
  assert.deepEqual(pour(mixed, 'Toxic waste'), { liquidB: 'Toxic waste' })
})

test('a slider rests while it would change nothing, and says why', () => {
  const idle = (patch) => toxicKeys.filter((key) => toxicIdle(key, scene(patch))).sort()
  const glow = ['wasteFlecks', 'wasteGlow', 'wastePulse', 'wasteRate']
  assert.deepEqual(idle({}), [...toxicKeys].sort())
  assert.deepEqual(idle({ liquid: 'Sewage' }), glow)
  assert.deepEqual(idle({ liquid: 'Toxic waste' }), ['sludge', 'wasteRate'])
  assert.deepEqual(idle({ liquid: 'Toxic waste', wastePulse: .5 }), ['sludge'])
  assert.deepEqual(idle({ liquid: 'Toxic waste', wastePulse: .5, wasteGlow: 0 }), ['sludge', 'wasteFlecks', 'wastePulse', 'wasteRate'])
  assert.deepEqual(idle({ liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 40, wastePulse: .5 }), [])
  // Automation can bring them up from zero.
  assert.deepEqual(idle({ liquid: 'Toxic waste', wasteGlow: 0, routes: { wasteGlow: 1, wastePulse: 1 } }), ['sludge'])
})

test('the pipes follow the shares of the scene, and pour an example without any', () => {
  assert.deepEqual(pipes(scene({})), { sewage: 1, toxic: 1 })
  assert.deepEqual(pipes(scene({ liquid: 'Sewage' })), { sewage: 1, toxic: 0 })
  const mix = pipes(scene({ liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 25 }))
  assert.equal(mix.sewage, 1)
  assert.ok(mix.toxic > 0 && mix.toxic < 1, String(mix.toxic))
})

test('the pulse runs with the clock of the scene', () => {
  assert.equal(pulseAt({ wastePulse: 0, wasteRate: 1 }, 3.3), 1)
  assert.equal(pulseAt({ wastePulse: .8, wasteRate: .5 }, 0), 1)
  assert.ok(Math.abs(pulseAt({ wastePulse: .8, wasteRate: .5 }, 1) - .2) < 1e-9)
})

test('a place on the water and its place in the picture are one', () => {
  for (const shape of [.8, 1.2, 1.8, 2.6]) {
    const view = outfallView(shape)
    for (const [x, z] of [[0, .6], [-1.1, 1.4], [.9, 2]]) {
      const at = shownAt(view, [x, 0, z]), back = waterAt(view, ...at)
      assert.ok(back && Math.abs(back[0] - x) < 1e-6 && Math.abs(back[1] - z) < 1e-6, `${shape} ${x} ${z}`)
    }
    assert.equal(waterAt(view, .5, .02), undefined, 'the wall is no water')
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { frondzIdle, frondzKeys, palmGroups, palmLooks, palmsPlanted } from './packages/waterfall-core/src/ui/frondz-settings'
      export { palmShape, windShape } from './packages/waterfall-core/src/ui/palm-shapes'
      export { palmChoices, palmDials, palmGrove, palmKinds } from './packages/waterfall-core/src/sim/palms'
      export { controls, defaults } from './packages/waterfall-core/src/sim/settings'
      export { choices } from './packages/waterfall-core/src/ui/catalog'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const {
  frondzIdle, frondzKeys, palmGroups, palmLooks, palmsPlanted, palmShape, windShape, palmChoices, palmDials, palmGrove, palmKinds,
  controls, defaults, choices, otherLocations, settingLocations,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

test('FRONDZ holds every palm setting once', () => {
  const all = Object.keys(defaults).filter(key => /^palm(s$|[A-Z])/.test(key)).sort()
  assert.ok([...Object.keys(palmDials.controls), ...Object.keys(palmChoices)].every(key => all.includes(key)))
  assert.deepEqual([...frondzKeys].sort(), all)
  assert.deepEqual(['palms', ...Object.keys(palmChoices), ...Object.values(palmGroups).flatMap(group => Object.keys(group))].sort(), all, 'one slider or list for each')
  // World has them too, and comes first.
  const world = Object.entries(settingLocations).filter(([path]) => path.startsWith('World › Palm trees')).flatMap(([, keys]) => keys.split(' '))
  assert.deepEqual(world.sort(), all)
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › FRONDZ')).sort(), all)
  assert.equal(palmGroups.Mix.palmShare, controls.palmShare[0], 'one name for the share, wherever it is')
})

test('every look sets every palm setting but the arrangement, each within its range', () => {
  const palms = frondzKeys.filter(key => key !== 'palmSeed').sort(), kinds = new Set()
  for (const [name, patch] of Object.entries(palmLooks)) {
    assert.deepEqual(Object.keys(patch).filter(key => key !== 'elevation').sort(), palms, name)
    assert.ok(palmGrove({ ...defaults, ...patch }), name)
    kinds.add(patch.palmKind)
    if (patch.palmShare) kinds.add(patch.palmOther)
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'string') { assert.ok(choices[key][1].includes(value), `${name} ${key}`); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
  assert.deepEqual([...kinds].sort(), [...palmKinds].sort(), 'together they show all six kinds')
})

test('the sliders rest until palms grow', () => {
  const idle = patch => frondzKeys.filter(key => frondzIdle(key, { ...defaults, ...patch }))
  assert.deepEqual(idle({}), frondzKeys.filter(key => key !== 'palms'))
  assert.deepEqual(idle({ palms: 1 }), [])
  // Automation can bring the palms up from zero.
  assert.ok(palmsPlanted({ ...defaults, routes: { palms: 1 } }))
  assert.deepEqual(idle({ routes: { palms: 1 } }), [])
})

test('the drawings are whole, and stand as tall as the palms do beside each other', () => {
  /** How high each path reaches above the ground. */
  const top = path => Math.max(...[...path.matchAll(/[ML]-?[\d.]+ (-?[\d.]+)/g)].map(([, y]) => -y))
  const tall = Object.fromEntries(palmKinds.map(kind => [kind, top(palmShape(kind))]))
  assert.ok(palmKinds.every(kind => !/NaN|undefined|Infinity/.test(palmShape(kind))))
  assert.ok(tall.Royal > tall.Coconut && tall.Jungle > tall.Date && tall.Clump < .6 * tall.Coconut, JSON.stringify(tall))
  assert.ok(Math.max(...Object.values(tall)) < 122, 'the sky has room for the tallest')
  const reach = path => Math.max(...[...path.matchAll(/[ML](-?[\d.]+) /g)].map(([, x]) => +x))
  const fronds = [0, .25, .5, 1].map(wind => windShape(wind, 3)), lee = fronds.map(reach)
  assert.ok(lee.every((far, i) => !i || far > lee[i - 1]), `more wind lays them farther over: ${lee.join(' ')}`)
  assert.ok(top(fronds[0]) < 100 && top(fronds[3]) < .8 * top(fronds[0]), 'and a storm bends them down')
  assert.equal(palmShape('Fan'), palmShape('Fan'))
})

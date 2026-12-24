import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { growLichen, growMoss, lichenTones, mossTones, peltGroups, peltIdle, peltKeys, peltLooks } from './src/ui/pelt-settings'
      export { lichenKinds, mossChoices, mossDials, mossKinds } from './src/sim/moss'
      export { controls, defaults } from './src/sim/settings'
      export { choices } from './src/ui/catalog'
      export { otherLocations, settingLocations } from './src/ui/setting-locations'
      export { growthBank } from './src/ui/growth'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const {
  growLichen, growMoss, lichenTones, mossTones, peltGroups, peltIdle, peltKeys, peltLooks,
  lichenKinds, mossChoices, mossDials, mossKinds, controls, defaults, choices, otherLocations, settingLocations, growthBank,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

const older = ['mossCover', 'mossScale', 'mossPile', 'mossHue', 'lichen', 'lichenSize', 'lichenHue', 'propGrowth', 'growthWet']
const all = [...Object.keys(mossDials.controls), ...Object.keys(mossChoices), ...older].sort()

test('PELT holds every setting for moss and lichen once, and World has them too', () => {
  assert.deepEqual([...peltKeys].sort(), all)
  assert.equal(new Set(Object.values(peltGroups).flat()).size, all.length - 5, 'two kinds, two amounts and the ring stand outside the groups')
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › PELT')).sort(), all)
  assert.deepEqual(settingLocations['World › Growth & vines › Moss & lichen'].split(' ').sort(), all)
  assert.deepEqual([...growthBank.groups.find(({ title }) => title === 'Moss & lichen').fields].sort(), all)
})

test('eight looks set every setting that is theirs alone, each within its range', () => {
  assert.equal(Object.keys(peltLooks).length, 8)
  const own = all.filter(key => key !== 'propGrowth' && key !== 'growthWet')
  for (const [name, patch] of Object.entries(peltLooks)) {
    assert.deepEqual(Object.keys(patch).sort(), own, name)
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'string') { assert.ok(choices[key][1].includes(value), `${name} ${key}`); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
})

test('a press on a picture shows its plant, and leaves an amount that is set', () => {
  assert.deepEqual(growMoss({ ...defaults, mossCover: 0 }, 'Peat'), { mossKind: 'Peat', mossCover: 1 })
  assert.deepEqual(growMoss({ ...defaults, mossCover: .2 }, 'Peat'), { mossKind: 'Peat' })
  assert.deepEqual(growLichen({ ...defaults, lichen: 0 }, 'Map'), { lichenKind: 'Map', lichen: .5 })
  assert.deepEqual(growLichen({ ...defaults, lichen: 0, routes: { lichen: 1 } }, 'Map'), { lichenKind: 'Map' })
})

test('a slider rests, and says why, only while it would change nothing', () => {
  const idle = patch => peltKeys.filter(key => peltIdle(key, { ...defaults, ...patch })).sort()
  const both = ['mossSpread', 'mossSpeed', 'mossHabitat', 'mossDry'], flatMoss = ['mossDepth', 'mossShoots', 'mossStalks', 'mossDrops', 'mossGlow', 'mossBlush']
  const lichen = ['lichenSize', 'lichenHue', 'lichenCurl']
  assert.deepEqual(idle({ lichen: 0 }), [...both, ...flatMoss, 'mossHang', ...lichen].sort())
  assert.deepEqual(idle({ mossKind: 'Cushion', lichen: 0 }), [...lichen].sort())
  assert.deepEqual(idle({ mossKind: 'Cushion', lichen: .4 }), ['lichenCurl'])
  assert.deepEqual(idle({ mossKind: 'Cushion', lichenKind: 'Map', lichen: .4 }), [])
  // Beards hang as well, whatever the moss.
  assert.deepEqual(idle({ lichenKind: 'Beards', lichen: .4 }), [...flatMoss].sort())
  assert.ok(idle({ lichenKind: 'Map', lichen: .4 }).includes('mossHang'))
  assert.deepEqual(idle({ mossKind: 'Star', mossCover: 0, lichenKind: 'Map', lichen: .4 }), [...flatMoss, 'mossHang', 'mossScale', 'mossPile', 'mossHue'].sort())
})

test('each kind has its colors and its picture, and the pictures stay small', async () => {
  assert.deepEqual([Object.keys(mossTones), Object.keys(lichenTones)], [[...mossKinds], [...lichenKinds]])
  assert.ok((await stat('src/ui/samples/moss.webp')).size < 130_000)
})

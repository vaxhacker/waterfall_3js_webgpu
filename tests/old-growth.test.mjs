import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { oldGrowthIdle, oldGrowthKeys, planted, plantTrees, treeGroups, treeLooks } from './src/ui/old-growth-settings'
      export { tallText } from './src/ui/tall-letters'
      export { footRadius } from './src/ui/redwood-drawing'
      export { redwoodChoices, redwoods } from './src/sim/redwoods'
      export { controls, defaults } from './src/sim/settings'
      export { choices } from './src/ui/catalog'
      export { otherLocations } from './src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const {
  oldGrowthIdle, oldGrowthKeys, planted, plantTrees, treeGroups, treeLooks, tallText, footRadius, redwoodChoices, redwoods, controls, defaults, choices,
  otherLocations,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

test('OLD GROWTH holds every redwood setting once', () => {
  const all = [...Object.keys(redwoods.controls), ...Object.keys(redwoodChoices)].sort()
  assert.deepEqual([...oldGrowthKeys].sort(), all)
  const shown = [...Object.values(treeGroups).flatMap(group => Object.keys(group)), 'redwoodHeight', ...Object.keys(redwoodChoices)]
  assert.deepEqual(shown.sort(), all, 'one slider or list for each')
  assert.deepEqual(Object.keys(otherLocations).filter(key => otherLocations[key].includes('Apps › OLD GROWTH')).sort(), all)
})

test('eight looks set every tree setting but the arrangement, each within its range', () => {
  assert.equal(Object.keys(treeLooks).length, 8)
  const trees = oldGrowthKeys.filter(key => key !== 'redwoodSeed').sort()
  for (const [name, patch] of Object.entries(treeLooks)) {
    assert.deepEqual(Object.keys(patch).filter(key => key.startsWith('redwood')).sort(), trees, name)
    for (const key of ['frost', 'elevation']) assert.equal(typeof patch[key], 'number', `${name} leaves nothing of the look before it`)
    assert.ok(patch.redwoods > 0, `${name} grows trees`)
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'string') { assert.ok(choices[key][1].includes(value), `${name} ${key}`); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
})

test('a look and the button grow trees that can be seen, in whatever space the scene is', () => {
  for (const space of ['Gorge', choices.space[1].find(name => name !== 'Gorge')]) for (const look of [undefined, ...Object.values(treeLooks)]) {
    const s = { ...defaults, space }
    assert.ok(planted({ ...s, ...plantTrees(s, look) }), space)
  }
})

test('a slider rests, and says why, only while it would change nothing', () => {
  const idle = patch => oldGrowthKeys.filter(key => oldGrowthIdle(key, { ...defaults, ...patch })).sort()
  assert.deepEqual(idle({}), ['redwoodSeed'])
  assert.deepEqual(idle({ redwoods: 1 }), [])
  // Automation can bring the trees up from zero.
  assert.ok(planted({ ...defaults, routes: { redwoods: 1 } }))
  assert.deepEqual(idle({ routes: { redwoods: 1 } }), [])
})

test('the tall letters cover the name and every number', () => {
  for (const text of ['OLD GROWTH', '0123456789']) {
    const { width, glyphs } = tallText(text, { height: 100 })
    assert.equal(glyphs.length, text.replace(' ', '').length)
    assert.ok(glyphs.every(({ x, path }, i) => x < width && x > (glyphs[i - 1]?.x ?? -1) && !/NaN|undefined/.test(path)))
  }
  assert.deepEqual(tallText('', { height: 100 }), { width: 0, glyphs: [] })
  assert.ok(footRadius({ girth: 9, flare: 2 }) > footRadius({ girth: 9, flare: 1 }))
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { oldGrowthIdle, oldGrowthKeys, planted, treeGroups, treeLooks } from './src/ui/old-growth-settings'
      export { tallText } from './src/ui/tall-letters'
      export { footRadius } from './src/ui/redwood-drawing'
      export { redwoodChoices, redwoods } from './src/sim/redwoods'
      export { controls, defaults } from './src/sim/settings'
      export { choices } from './src/ui/catalog'
      export { heightInPicture, inPicture } from './src/sim/scene-crop'
      export { otherLocations } from './src/ui/setting-locations'
      export { PerspectiveCamera } from 'three'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const {
  oldGrowthIdle, oldGrowthKeys, planted, treeGroups, treeLooks, tallText, footRadius, redwoodChoices, redwoods, controls, defaults, choices,
  heightInPicture, inPicture, otherLocations, PerspectiveCamera,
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
    assert.equal(typeof patch.frost, 'number', `${name} clears or lays the snow`)
    assert.ok(patch.redwoods > 0, `${name} grows trees`)
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'string') { assert.ok(choices[key][1].includes(value), `${name} ${key}`); continue }
      const [, low, high, step] = controls[key], steps = (value - low) / step
      assert.ok(value >= low && value <= high && Math.abs(steps - Math.round(steps)) < 1e-6, `${name} ${key} ${value}`)
    }
  }
})

test('a slider rests, and says why, only while it would change nothing', () => {
  const idle = patch => oldGrowthKeys.filter(key => oldGrowthIdle(key, { ...defaults, ...patch })).sort()
  assert.deepEqual(idle({}), ['redwoodFog', 'redwoodSeed', 'redwoodSway'])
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

test('the height at the edge of the picture lands on that edge', () => {
  const camera = new PerspectiveCamera(45, 16 / 9, .1, 200)
  for (const [y, look] of [[2, 3], [1.2, 9], [8, 1]]) {
    camera.position.set(1, y, 12)
    camera.lookAt(2, look, 0)
    camera.updateMatrixWorld()
    for (const down of [0, .4, .9]) {
      const height = heightInPicture(camera, 7.6, .6, down)
      assert.ok(Math.abs(inPicture(camera, 7.6, height, .6).y - down) < 1e-6)
    }
  }
  assert.equal(heightInPicture(camera, 0, 40), undefined, 'nothing behind the camera')
})

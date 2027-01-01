import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/sim/whitewater'
      export {sprayBank,sheetPages,impactPages,foldPages} from './packages/waterfall-core/src/ui/whitewater'
      export {cobaltFace,gripAt,gripPull} from './packages/waterfall-core/src/ui/cobalt-face'
      export {instruments,instrumentFor} from './packages/waterfall-core/src/ui/instrument-catalog'
      export {pathFor} from './packages/waterfall-core/src/ui/paths'
      export {settingLocations,otherLocations} from './packages/waterfall-core/src/ui/setting-locations'
      export {defaults} from './packages/waterfall-core/src/sim/settings'
      export {applyPatch} from './packages/waterfall-core/src/sim/recipe'
    `,
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  loader: { '.bin': 'binary' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { fields, groups, recipes, base } = m.sprayBank
const beams = ['sheetBeam', 'beamFog', 'beamFocus', 'beamRibs']
const folder = [...fields, ...groups.flatMap((group) => group.fields)]
const foam = folder.filter((key) => !m.curtainKeys.includes(key))
// These depend on the rocks and the river of a scene, so no recipe sets them.
const ofScene = ['rockSpray', 'stainTannin', 'stainSilt', 'stainClay', 'stainStreaks']

test('Simulation has one list of all the recipes, and each sets the falls and the foam', () => {
  assert.equal(Object.keys(recipes).length, 11)
  // Beamz sets the light through the falls.
  assert.deepEqual(beams.filter((key) => !(key in m.whitewater.defaults) || key in base || Object.values(recipes).some((recipe) => key in recipe)), [])
  for (const [name, recipe] of Object.entries(recipes)) {
    const after = m.applyPatch({ ...m.defaults, ...Object.fromEntries(folder.map((key) => [key, .31])) }, { ...base, ...recipe })
    for (const key of folder) {
      const set = ofScene.includes(key) ? .31 : recipe[key] ?? (key === 'foamLife' ? 1 : m.whitewater.defaults[key])
      assert.equal(after[key], set, `${name} sets ${key}`)
    }
  }
})

test('a recipe in WHITEWATER sets the falls as Simulation does and leaves the foam alone', () => {
  assert.equal(m.curtainKeys.length, 40)
  assert.equal(foam.length, 32)
  for (const [name, patch] of Object.entries(m.curtainRecipes)) {
    assert.deepEqual(Object.keys(patch).sort(), m.curtainKeys.filter((key) => !ofScene.includes(key)).sort(), name)
    for (const [key, value] of Object.entries(patch)) assert.equal(value, recipes[name][key] ?? base[key], `${name} ${key}`)
  }
})

test('the falls live in WHITEWATER, the foam floats in its own app, and the folder still shows both', () => {
  assert.deepEqual(m.instruments.whitewater.keys, m.curtainKeys)
  for (const key of m.curtainKeys) {
    assert.equal(m.instrumentFor(key), 'whitewater', key)
    assert.equal(m.pathFor(key), 'Apps › WHITEWATER', key)
    assert.ok(m.otherLocations[key].includes('Apps › WHITEWATER'), key)
  }
  for (const key of foam) {
    assert.equal(m.instrumentFor(key), 'foam', key)
    assert.equal(m.pathFor(key), 'Apps › Foam', key)
  }
  const listed = Object.entries(m.settingLocations).filter(([path]) => path.startsWith('Fluid › Whitewater')).flatMap(([, keys]) => keys.split(' '))
  assert.deepEqual(listed.sort(), folder.sort())
})

test('every setting of WHITEWATER has a fader, on full pages at both sizes', () => {
  for (const size of [3, 4]) {
    const pages = [m.sheetPages, m.impactPages].flatMap((bank) => m.foldPages(bank, size))
    for (const { title, fields } of pages) assert.equal(fields.length, size, title)
    assert.deepEqual(new Set(pages.flatMap(({ fields }) => fields)), new Set([...m.curtainKeys, 'plunge']))
  }
})

test('the drawn falls run from the lip to the pool at every width', () => {
  for (const width of [360, 390, 515, 640]) {
    const face = m.cobaltFace(width)
    const [x, y] = face.jet(0, 0), [u, v] = face.jet(face.flow, 0)
    assert.ok(Math.hypot(x - face.lipX, y - face.lipY) < .01, `${width} starts at the lip`)
    assert.ok(Math.hypot(u - face.foot, v - face.base) < .01, `${width} lands at the foot`)
    assert.ok(u < width && v < face.height)
  }
})

test('a grip on the picture stays under the hand', () => {
  for (const width of [386, 515, 640]) for (const key of ['airPath', 'fallChunks', 'plumeHeight', 'plumeSpread']) {
    const face = m.cobaltFace(width), [x, y] = m.gripAt(key, .5, face)
    for (const to of [0, .2, .8, 1]) {
      const [hx, hy] = m.gripAt(key, to, face), [gx, gy] = m.gripAt(key, .5 + m.gripPull(key, hx - x, hy - y, face), face)
      assert.ok(Math.hypot(gx - hx, gy - hy) < 4, `${key} at ${width} is ${Math.hypot(gx - hx, gy - hy).toFixed(1)} px off`)
    }
  }
})

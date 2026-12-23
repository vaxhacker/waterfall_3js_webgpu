import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/sim/whitewater'
      export {sprayBank,whitewaterFolder,sheetPages,impactPages,foldPages} from './src/ui/whitewater'
      export {cobaltFace,gripAt,gripPull} from './src/ui/cobalt-face'
      export {instruments,instrumentFor} from './src/ui/instrument-catalog'
      export {pathFor} from './src/ui/paths'
      export {settingLocations,otherLocations} from './src/ui/setting-locations'
      export {defaults} from './src/sim/settings'
      export {applyPatch} from './src/sim/recipe'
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
const backlight = ['sheetBeam', 'beamFog', 'beamFocus', 'beamRibs']

test('the old bank is split once between the falls, the pool foam and Beamz', () => {
  const fields = [...m.sprayBank.fields, ...m.sprayBank.groups.flatMap((group) => group.fields)]
  assert.equal(m.curtainKeys.length, 36)
  assert.equal(m.foamKeys.length, 32)
  assert.deepEqual([...m.curtainKeys, ...m.foamKeys].sort(), fields.sort())
  const written = new Set([...Object.keys(m.whitewater.defaults), 'foamLife'])
  const owned = new Set([...m.curtainKeys, ...m.foamKeys, ...backlight])
  owned.delete('rockSpray')
  assert.deepEqual([...owned].sort(), [...written].sort())
})

test('a recipe sets all of its own part and leaves every other setting alone', () => {
  for (const [recipes, keys] of [[m.curtainRecipes, m.curtainKeys.filter((key) => key !== 'rockSpray')], [m.foamRecipes, m.foamKeys]]) {
    for (const [name, patch] of Object.entries(recipes)) {
      assert.deepEqual(Object.keys(patch).sort(), [...keys].sort(), name)
      const before = { ...m.defaults, rockSpray: .4, flow: 7.7, sheetBeam: 1.9 }
      for (const key of m.curtainKeys) if (!keys.includes(key)) before[key] = .31
      for (const key of m.foamKeys) if (!keys.includes(key)) before[key] = .31
      const after = m.applyPatch(before, patch)
      for (const key of Object.keys(before)) if (!keys.includes(key)) assert.deepEqual(after[key], before[key], `${name} keeps ${key}`)
      for (const key of keys) {
        const old = m.waterRecipes[name][key] ?? (key === 'foamLife' ? 1 : m.whitewater.defaults[key])
        assert.equal(after[key], old, `${name} still sets ${key}`)
      }
    }
  }
  assert.deepEqual(new Set([...Object.keys(m.curtainRecipes), ...Object.keys(m.foamRecipes)]), new Set(Object.keys(m.waterRecipes)))
})

test('the falls live in WHITEWATER, the foam keeps its place in Simulation, and the folder still shows both', () => {
  assert.deepEqual(m.instruments.whitewater.keys, m.curtainKeys)
  for (const key of m.curtainKeys) {
    assert.equal(m.instrumentFor(key), 'whitewater', key)
    assert.equal(m.pathFor(key), 'Apps › WHITEWATER', key)
    assert.ok(m.otherLocations[key].includes('Apps › WHITEWATER'), key)
  }
  for (const key of m.foamKeys) {
    assert.equal(m.instrumentFor(key), undefined, key)
    assert.match(m.pathFor(key), /^Fluid › Whitewater/, key)
  }
  const listed = Object.entries(m.settingLocations).filter(([path]) => path.startsWith('Fluid › Whitewater')).flatMap(([, keys]) => keys.split(' '))
  assert.deepEqual(listed.sort(), [...m.curtainKeys, ...m.foamKeys].sort())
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

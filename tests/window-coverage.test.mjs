import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Window geometry should stay independent of the shell and browser.
const file = 'packages/waterfall-core/src/ui/window-regions.ts'
const { outputFiles, metafile } = await build({
  entryPoints: [file], bundle: true, metafile: true, write: false, format: 'esm',
})
assert.deepEqual(Object.keys(metafile.inputs), [file])
const { viewportRegions, glassBounds, windowCoverage } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const box = (left, top, right, bottom) => ({ left, top, right, bottom })
const sheet = box(0, 0, 100, 100)

test('paint order distinguishes a clear window, a shared cover and a partial filter apron', () => {
  const desktop = { width: 100, height: 100, opacity: .8, blur: 16, radius: 0 }
  const left = box(-5, -4, 80, 107), right = box(80, -3, 140, 105)
  const panes = [sheet, left, right]
  assert.equal(windowCoverage(panes, 0, desktop).covered, true)
  assert.equal(windowCoverage(panes, 1, desktop), undefined)
  assert.equal(windowCoverage(panes, 2, desktop), undefined)
  const partial = windowCoverage([sheet, left], 0, desktop)
  assert.equal(partial.inset, '0px 0px 0px 30px')
  assert.deepEqual(partial.areas, viewportRegions([box(80, 0, 100, 100)], 100, 100))
  assert.deepEqual(windowCoverage([sheet, left], 0, { ...desktop, opacity: 1 }), { ...partial, inset: '' })
  const middle = windowCoverage([sheet, box(5, 0, 90, 100)], 0, desktop)
  assert.equal(middle.inset, '')
  assert.equal(middle.areas.length, 2)
  assert.equal(windowCoverage([sheet, sheet], 0, { ...desktop, radius: 12 }).covered, true)
  assert.equal(windowCoverage([sheet, left], 0, { ...desktop, width: 60 }).covered, true)
})

test('glass keeps the last coincident outline, removes nested panes and ignores offscreen layers', () => {
  const outside = box(-40, 0, 0, 100), corner = box(75, 75, 180, 200)
  const tiny = box(20, 20, 30, 32), copy = { ...sheet }
  assert.deepEqual(glassBounds([outside, tiny], 100, 100), { bounds: [tiny], layered: false })
  assert.deepEqual(glassBounds([sheet, tiny], 100, 100), { bounds: [sheet], layered: true })
  const result = glassBounds([tiny, sheet, outside, corner, copy], 100, 100)
  assert.equal(result.layered, true)
  assert.deepEqual(result.bounds, [corner, copy])
  assert.equal(result.bounds[1], copy)
  assert.equal(glassBounds([tiny, box(30, 0, 80, 65)], 100, 100).layered, false)
})

// Optional side-by-side check. Supply a trusted, unpacked math-donuts
// checkout. It never enters the example, SDK archives or browser bundle.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const [, , original, consumer = 'packages/donut'] = process.argv
assert.ok(original, 'Pass the math-donuts checkout, then optionally the installed example directory')

async function load(resolveDir, contents) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: resolve(resolveDir), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022',
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

// Read the expected prose directly from the original project's test oracle.
const prose = await readFile(resolve(original, 'packages/waterfall-core/src/learn/learn.test.ts'), 'utf8')
const sentences = prose.match(/^const SENTENCES:[\s\S]*?^};/m)
assert.ok(sentences, 'Use math-donuts revision 76149d957')
// Extract the original pure preset functions. No React or state-store
// dependency is needed to compare the effect on an existing measurement.
const store = await readFile(resolve(original,'packages/waterfall-core/src/store.ts'),'utf8')
const originalFunctions = [
  /^export function secondStart\([\s\S]*?^}/m, /^export function loopsFor\([\s\S]*?^}/m,
  /^const restT = .*$/m, /^export function presetPatch\([\s\S]*?^}/m,
].map(pattern => {
  const match = store.match(pattern)
  assert.ok(match, 'Use math-donuts revision 76149d957')
  return match[0]
})
const old = await load(original, [
  "import { presetById, presetTerms, SHAPES } from './packages/waterfall-core/src/core/index'",
  ...originalFunctions,
  "export * from './packages/waterfall-core/src/core/index'",
  "export { SPREADS } from './packages/waterfall-core/src/core/spreads'",
  "export { CODE_IDS } from './packages/waterfall-core/src/core/codes'",
  'export ' + sentences[0],
].join('\n'))
const sdk = await load(consumer, [
  "export * from '@waterfallsim/donut/math'",
  "export { presetSections } from '@waterfallsim/donut/gallery'",
  "export { SPREADS } from '@waterfallsim/donut/math/spreads'",
  "export { CODE_IDS } from '@waterfallsim/donut/math/codes'",
  "export { GUIDES } from '@waterfallsim/donut/guides'",
  "export { lesson } from '@waterfallsim/donut/lessons'",
  "export { opening, position, readPoint, recall } from '@waterfallsim/donut/scene'",
].join('\n'))

const ids = items => items.map(x => x.id)
const values = terms => terms.map(({ n, m, amount }) => [n, m, amount.x, amount.y])
assert.deepEqual(sdk.SHAPE_IDS, old.SHAPE_IDS)
assert.deepEqual(sdk.SPREADS, old.SPREADS)
assert.deepEqual(sdk.CODE_IDS, old.CODE_IDS)
assert.deepEqual(ids(sdk.OPS), ids(old.OPS))
// Check the menu, captions, amount pairs, pins, relief sizes, paint and spread choices too.
assert.deepEqual(sdk.PRESETS, old.PRESETS)
assert.deepEqual(sdk.presetSections, [
  ...old.SCENE_GROUPS.map(name => ({kind:'scenes',name,items:old.SCENES.filter(p => old.sceneGroup(p)===name)})),
  ...old.PRESET_GROUPS.map(name => ({kind:'lists',name,items:old.PRESETS.filter(p => !p.scene && p.group===name)})),
])
console.log('Original gallery matched ·',sdk.PRESETS.length,'presets in',sdk.presetSections.length,'groups')
let points = 0, transforms = 0, steps = 0, recalls = 0

for (const preset of old.PRESETS) {
  const input = old.presetTerms(preset)
  const scene = sdk.recall(sdk.opening(), sdk.presetById(preset.id))
  assert.deepEqual(values(scene.terms), values(input), preset.id)
  for (const [i, op] of old.OPS.entries()) {
    assert.deepEqual(values(sdk.OPS[i].apply(scene.terms)), values(op.apply(input)), preset.id + ' ' + op.id)
    transforms++
  }
  for (const code of old.CODE_IDS) {
    assert.deepEqual(values(sdk.code(scene.terms, code)), values(old.code(input, code)), preset.id + ' ' + code)
    transforms++
  }
  // Deliberately apply each list even outside its menu suggestions.
  for (const id of old.SHAPE_IDS) {
    const shape = old.SHAPES[id]
    const at = (c, t) => c.min + (c.max - c.min) * t
    const pin = { u: at(shape.u, .29), v: at(shape.v, .57) }
    for (const measure of ['off','between','loop']) {
      const start = { ...sdk.opening(), ...sdk.position(id), pin, measure, loopT:.37, loop:'circle', picks:0 }
      const actual = sdk.recall(start, sdk.presetById(preset.id))
      const expected = { ...start, ...old.presetPatch(preset.id,start) }
      for (const key of ['shapeId','probe','probe2','pin','paint','relief','reliefSize','spread','contours','paintAll','loop','loopT'])
        assert.deepEqual(actual[key],expected[key],[preset.id,id,measure,key].join(' '))
      recalls++
    }
    for (const { id: spread } of old.SPREADS) {
      old.setSpreadNow(spread, pin)
      const field = { ...scene, ...sdk.position(id), spread, pin }
      const check = p => {
        const expected = old.storedPair(shape, input, p.u, p.v)
        assert.ok(Number.isFinite(expected.x) && Number.isFinite(expected.y))
        assert.deepEqual(sdk.readPoint(field, p), expected, [preset.id,id,spread,p.u,p.v].join(' '))
        points++
      }
      check(pin)
      for (const u of [0,.16,.5,.93,1]) for (const v of [0,.31,.5,.74,1]) {
        check({ u: at(shape.u, u), v: at(shape.v, v) })
      }
    }
  }
}
assert.deepEqual(ids(sdk.GUIDES).sort(), Object.keys(old.SENTENCES).sort())
for (const guide of sdk.GUIDES) {
  const text = guide.steps.map((_, i) => sdk.lesson(guide,i).text)
  assert.deepEqual(text, old.SENTENCES[guide.id], guide.id)
  steps += text.length
}
// Both implementations could lose a preset, operation or lesson together.
// Pin the size of the verified corpus independently of either catalog.
assert.deepEqual({points, transforms, recalls, steps}, {
  points:185328, transforms:1512, recalls:3564, steps:157,
})
console.log('Matched math-donuts on', points, 'point readings,', transforms, 'list changes,', recalls, 'preset recalls and', steps, 'guide steps.')

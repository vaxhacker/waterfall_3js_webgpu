import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { opiumIdle, opiumKeys } from './packages/waterfall-core/src/ui/opium-settings'
      export { poppies, poppyChoices, poppyKinds } from './packages/waterfall-core/src/sim/poppies'
      export { initialPattern } from './packages/waterfall-core/src/sim/px24'
      export { modulate } from './packages/waterfall-core/src/sim/modulation'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { otherLocations, settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { initialPattern, modulate, opiumIdle, opiumKeys, poppies, poppyChoices, poppyKinds, defaults, otherLocations, settingLocations } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

test('OPIUM holds every poppy setting once', () => {
  const all = [...Object.keys(poppies.controls), ...Object.keys(poppyChoices)].sort()
  assert.deepEqual([...opiumKeys].sort(), all)
  // World has them too, and comes first.
  const world = Object.entries(settingLocations).filter(([path]) => path.startsWith('World › Poppies')).flatMap(([, keys]) => keys.split(' '))
  assert.deepEqual(world.sort(), all)
  assert.deepEqual(Object.keys(otherLocations).filter((key) => otherLocations[key].includes('Apps › OPIUM')).sort(), all)
})

test('a slider rests, and says why, only while it would change nothing', () => {
  const idle = patch => opiumKeys.filter(key => opiumIdle(key, { ...defaults, ...patch }))
  const pods = ['poppyCutShare', 'poppyBeads']
  assert.deepEqual(idle({}), ['poppyFringe', ...pods])
  assert.deepEqual(idle({ poppyCuts: 3 }), ['poppyFringe'])
  assert.deepEqual(idle({ poppyKind: 'Scarlet fringe', poppyCuts: 3 }), [])
  // The corn poppy has whole petals and unmarked pods, unless another kind grows beside it.
  assert.deepEqual(idle({ poppyKind: 'Corn poppy', poppyCuts: 3 }), ['poppyFringe', 'poppyCuts', ...pods])
  assert.deepEqual(idle({ poppyKind: 'Corn poppy', poppyOther: 'Danish flag', poppyShare: 30, poppyCuts: 3 }), [])
  // The peony form marks its pods and keeps smooth petals.
  assert.deepEqual(idle({ poppyKind: 'Peony form', poppyCuts: 3 }), ['poppyFringe'])
  // Automation can raise a setting that rests at zero.
  assert.deepEqual(idle({ poppyKind: 'Danish flag', routes: { poppyCuts: 1 } }), [])
})

test('a live pattern can mark pods without changing the written number of cuts', () => {
  const px24 = initialPattern()
  px24.on = true
  const lane = px24.lanes[0]
  Object.assign(lane, { key: 'poppyCuts', low: 0, high: 3, glide: 0 })
  const s = { ...defaults, poppies: 2, poppyKind: 'Danish flag', poppyCuts: 0, px24 }
  assert.ok(modulate(s, 0).poppyCuts > 0)
  assert.equal(s.poppyCuts, 0)
  assert.equal(opiumIdle('poppyBeads', s), undefined)
  lane.muted = true
  assert.ok(opiumIdle('poppyBeads', s))
})

test('the pictures of the eight kinds stay small', async () => {
  assert.equal(poppyKinds.length, 8)
  assert.ok((await stat('packages/waterfall-core/src/ui/samples/poppies.webp')).size < 40_000)
})

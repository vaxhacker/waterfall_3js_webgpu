import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { opiumIdle, opiumKeys } from './src/interface/plants/poppies/opium-settings'
      export { poppies, poppyChoices, poppyKinds } from './src/simulation/plants/poppies/poppies'
      export { defaults } from './src/simulation/settings/settings'
      export { otherLocations, settingLocations } from './src/interface/settings/jumps/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { opiumIdle, opiumKeys, poppies, poppyChoices, poppyKinds, defaults, otherLocations, settingLocations } =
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

test('the pictures of the eight kinds stay small', async () => {
  assert.equal(poppyKinds.length, 8)
  assert.ok((await stat('src/interface/plants/poppies/poppies.webp')).size < 40_000)
})

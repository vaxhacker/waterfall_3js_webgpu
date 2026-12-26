/**
 * The effects of a rack: one row for each, and every place that follows from it.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { recordAudio } from './recorded-audio.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/simulation/sound/mixer/effect-chains'
      export { channelIds, insertOwners, isReturn } from './src/simulation/sound/mixer/insert-design'
      export { insertPath } from './src/simulation/sound/mixer/insert-path'
      export { editRack } from './src/simulation/sound/mixer/rack-edit'
      export { defaults } from './src/simulation/settings/settings'
      export { editors } from './src/interface/sound/mixer/mixer-address'
    `,
  },
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  bundle: true,
  write: false,
  loader: { '.bin': 'empty', '.css': 'empty' },
})
const m = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const tracks = [...m.channelIds, 'Master']

test('the racks of older files keep their order', () => {
  // A file without an order of its own plays through these.
  assert.deepEqual(m.effectOrder({}, 'Master'), ['Tape', 'EQ', 'Glue', 'Converter'])
  assert.deepEqual(m.effectOrder({}, 'Falls'), ['Tape', 'EQ', 'Glue'])
  assert.deepEqual(m.deckEffects, ['Tape', 'EQ'])
  assert.deepEqual(m.availableEffects('Master'), [
    'Tape',
    'EQ',
    'Glue',
    'Converter',
    'Reverb',
    'BLKH0LE',
  ])
  assert.deepEqual(m.availableEffects('TapeA'), ['Tape', 'EQ', 'Glue', 'Reverb', 'BLKH0LE'])
  assert.deepEqual(m.editors('Master'), [
    'Sound',
    'Tape',
    'EQ',
    'Glue',
    'Converter',
    'Reverb',
    'BLKH0LE',
    'Limiter',
  ])
  assert.deepEqual(m.editors('TapeB'), ['ReturnReverb', 'Tape', 'EQ', 'Glue', 'Reverb', 'BLKH0LE'])
  assert.deepEqual(m.editors('Falls'), ['Source', 'Tape', 'EQ', 'Glue', 'Reverb', 'BLKH0LE'])
  for (const effectChains of [
    { Falls: ['Chorus'] },
    { Falls: ['Converter'] },
    { Falls: ['EQ', 'EQ'] },
  ])
    assert.throws(() => m.readEffectChains(effectChains), /Invalid effect order/)
})

test('an effect that is added is switched on and heard, on every track', () => {
  for (const id of tracks)
    for (const name of m.availableEffects(id)) {
      const { bypass, mix } = m.effectDials(id, name)
      for (const key of [bypass, mix]) assert.ok(!key || key in m.defaults, `${id} ${name} ${key}`)
      const off = {
        ...m.defaults,
        [bypass]: 1,
        ...(mix && { [mix]: 0 }),
        effectChains: { [id]: [] },
      }
      assert.ok(!m.effectOn(off, id, name), `${id} ${name}`)
      const patch = m.editRack(off, id, { add: name })
      assert.deepEqual(patch.effectChains[id], [name])
      assert.ok(m.effectOn({ ...off, ...patch }, id, name), `${id} ${name}`)
      // A mix that someone has set stays.
      if (mix) assert.ok(!(mix in m.editRack({ ...off, [mix]: 7 }, id, { add: name })))
    }
})

test('a rack builds each effect that it can hold, and refuses one it does not know', async () => {
  const audio = recordAudio()
  await audio.visit(() => {
    const { ctx } = audio
    const path = (id, order) => m.insertPath(id, order, ctx.createGain(), ctx.createGain())
    for (const id of ['Falls', 'TapeB', 'Master'])
      for (const name of m.availableEffects(id)) {
        const { tap, close } = path(id, [name])
        assert.ok(
          tap(name, () => {}),
          `${id} ${name}`,
        )
        close()
      }
    assert.throws(() => path('Falls', ['Chorus']), /Chorus/)
  })
})

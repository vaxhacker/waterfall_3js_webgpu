// One entry is all that a new group of settings takes.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const trial = `
const trialSettings = settingGroup({
  lock: 'Pool',
  dials: defineDials({
    trialReeds: [0, 'Trial reeds', 0, 10, 1, '', 'Grow reeds for this test.'],
    trialShore: [1, 'Trial shore', 0, 2, .1, 'm', 'Move the shore for this test.'],
  }),
  choices: { trialKind: ['Bulrush', 'Kind of trial', ['Bulrush', 'Papyrus'], 'Choose the reed for this test.'] },
  texts: { trialPlan: ['', 'Where the reeds of this test stand.', (value) => { if (value !== '' && value !== 'shore') throw Error('Invalid trial plan') }] },
  ground: ['trialShore'],
  words: 'wetland marshland',
})
`
async function load(added) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { settingGroups } from './src/simulation/settings/setting-groups'
        export { controls, defaults, preset, presets, settingNames } from './src/simulation/settings/settings'
        export { laterDefaults } from './src/simulation/settings/later-settings'
        export { presetPatch, randomScene, restorePatch, validateSettings } from './src/simulation/scenes/sharing/config'
        export { lockGroups, shuffleDefaults } from './src/simulation/scenes/random'
        export { assignable } from './src/simulation/modulation/destinations'
        export { choices, searchSettings } from './src/interface/settings/catalog'
        export { advice } from './src/interface/settings/advice'
      `,
    },
    plugins: [
      {
        name: 'trial group',
        setup(b) {
          if (added)
            b.onLoad({ filter: /setting-groups\.ts$/ }, async ({ path }) => ({
              loader: 'ts',
              contents:
                `import { defineDials } from './dials'\nimport { settingGroup } from './setting-group'\n` +
                (await readFile(path, 'utf8'))
                  .replace('export const settingGroups', trial + 'export const settingGroups')
                  .replace('\n] as const', '\n  trialSettings,\n] as const'),
            }))
        },
      },
    ],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    target: 'es2022',
    loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
}
const [today, m] = await Promise.all([load(false), load(true)])
const added = ['trialPlan', 'trialReeds', 'trialShore', 'trialKind']

test('every group reaches the lists that are built from it', () => {
  for (const group of m.settingGroups)
    for (const key of Object.keys(group.defaults)) {
      assert.equal(m.defaults[key], group.defaults[key], key)
      assert.equal(m.laterDefaults[key], group.defaults[key], key)
      assert.ok(m.advice[key], `${key} has no help`)
      assert.ok(m.lockGroups[group.lock].includes(key), `${key} is not in ${group.lock}`)
    }
})

test('a new group goes last, with its sliders and choices', () => {
  assert.deepEqual(m.settingNames.slice(-4), added)
  assert.deepEqual(m.settingNames.slice(0, -4), today.settingNames)
  assert.deepEqual(m.controls.trialReeds, ['Trial reeds', 0, 10, 1, ''])
  assert.deepEqual(m.choices.trialKind, ['Kind of trial', ['Bulrush', 'Papyrus']])
  assert.ok(
    m
      .searchSettings('marshland')
      .flat(9)
      .some((found) => JSON.stringify(found).includes('trialReeds')),
  )
  assert.deepEqual([m.assignable('trialReeds'), m.assignable('trialShore')], [true, false])
})

test('links and files from before a new group open without it, and new ones keep it', () => {
  for (const index of [0, 5, 100]) {
    const old = today.presetPatch(index, { ...today.preset(index), flow: 3 })
    const opened = m.validateSettings(m.restorePatch(index, old, () => Error('refused')))
    assert.deepEqual(
      added.map((key) => opened[key]),
      ['', 0, 1, 'Bulrush'],
    )
    assert.deepEqual(m.presetPatch(index, opened), old)
    const own = { ...opened, trialReeds: 4, trialKind: 'Papyrus', trialPlan: 'shore' }
    const again = m.validateSettings(
      m.restorePatch(index, JSON.parse(JSON.stringify(m.presetPatch(index, own))), () =>
        Error('refused'),
      ),
    )
    assert.deepEqual(
      [again.trialReeds, again.trialKind, again.trialPlan, again.flow],
      [4, 'Papyrus', 'shore', 3],
    )
  }
  const { trialReeds, trialShore, trialKind, trialPlan, ...file } = m.preset(0)
  assert.equal(m.validateSettings(file).trialReeds, 0)
  assert.throws(() => m.validateSettings({ ...m.preset(0), trialReeds: 11 }))
  assert.throws(() => m.validateSettings({ ...m.preset(0), trialKind: 'Oak' }))
  assert.throws(() => m.validateSettings({ ...m.preset(0), trialPlan: 'sea' }))
})

test('old seeds keep their scenes', () => {
  const never = () => {
    throw Error('A seeded scene drew an unseeded number')
  }
  for (const seed of ['river', 0, 21])
    for (const wild of [true, false]) {
      const roll = (of) => of.randomScene(of.defaults, { ...of.shuffleDefaults, seed, wild }, never)
      const { settings, index } = roll(m),
        before = roll(today)
      assert.deepEqual(
        added.map((key) => settings[key]),
        ['', 0, 1, 'Bulrush'],
      )
      for (const key of added) delete settings[key]
      assert.equal(index, before.index)
      assert.deepEqual(settings, before.settings)
    }
})

// One definition is all that a new app takes, besides its element.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const trial = `
const trialApp = {
  id: 'trial', title: 'TRIAL', group: 'Water', heading: 'Water', element: 'trial-studio', keys: ['rockSpray'],
  needs: ['live', 'rig'], active: (s) => s.rockSpray ? 'On trial' : '', words: 'zeppelin', glyph: 'M1 1h2',
  tags: ['water', 'test', 'trial'], use: 'Try an app.', lore: 'It was never there.',
} as const
`
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { definedApps } from './src/ui/apps'
      export { appDirectory, appGlyph, findApps } from './src/ui/app-directory'
      export { appNotes } from './src/ui/app-notes'
      export { sceneActivity } from './src/ui/app-activity'
      export { instrumentFor, instrumentIds, isInstrument } from './src/ui/instrument-catalog'
      export { defaults } from './src/sim/settings'
    `,
  },
  plugins: [
    {
      name: 'trial app',
      setup(b) {
        b.onLoad({ filter: /ui\/apps\.ts$/ }, async ({ path }) => ({
          loader: 'ts',
          contents: (await readFile(path, 'utf8')).replace(
            'export const definedApps = [',
            trial + 'export const definedApps = [trialApp, ',
          ),
        }))
      },
    },
  ],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.svg': 'empty' },
})
const m = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('a new app is in the catalog, the menu, search and the notes', () => {
  assert.ok(m.isInstrument('trial') && m.instrumentIds.includes('trial'))
  assert.equal(m.appDirectory.trial.title, 'TRIAL')
  assert.equal(m.appGlyph('trial'), 'M1 1h2')
  assert.equal(m.appNotes.trial.use, 'Try an app.')
  assert.ok(
    m
      .findApps()
      .groups.flat()
      .find(({ label }) => label === 'Water')
      .ids.includes('trial'),
  )
  assert.deepEqual(m.findApps('zeppelin').ids, ['trial'])
})

test('its light and its settings lead to it', () => {
  assert.equal(m.sceneActivity('trial', m.defaults), '')
  assert.equal(m.sceneActivity('trial', { ...m.defaults, rockSpray: 1 }), 'On trial')
  assert.ok(m.instrumentFor('poppies') === 'opium' && m.instrumentFor('palms') === 'frondz')
})

test('surface tension starts at the drop, while a closed A leads to the mix control', () => {
  for (const term of ['water surface tension', 'capillary length', 'meniscus', 'wetting', '#tension'])
    assert.equal(m.findApps(term).ids[0], 'tension')
  for (const key of ['tension', 'contactAngle', 'capillaryWaves']) assert.equal(m.instrumentFor(key, m.defaults), 'tension')
  assert.equal(m.instrumentFor('tension', { ...m.defaults, liquidMix: 100 }), 'liquid')
  assert.equal(m.sceneActivity('tension', m.defaults), '')
  assert.equal(m.sceneActivity('tension', { ...m.defaults, tension: 39 }), '39 mN/m')
  assert.equal(m.sceneActivity('tension', { ...m.defaults, contactAngle: 105 }), '105°')
  assert.equal(m.sceneActivity('tension', { ...m.defaults, capillaryWaves: .8 }), '0.8× ripples')
})

test('the switcher lives in the editors and picture controls belong to Video effects', () => {
  assert.ok(!m.findApps().ids.includes('toaster'))
  assert.equal(m.instrumentFor('vtMosaic', m.defaults), 'videofx')
  assert.equal(m.sceneActivity('videofx', { ...m.defaults, vtMosaic: 48 }), 'Video effects')
})

test('every defined app stands in the menu once, and its element is loaded', async () => {
  const listed = m.findApps().ids
  assert.equal(new Set(listed).size, listed.length)
  assert.deepEqual([...listed].sort(), Object.keys(m.appDirectory).sort())
  const list = resolve('src/ui/instrument-studios.ts')
  const studios = await readFile(list, 'utf8')
  const files = await Promise.all(
    [...studios.matchAll(/^import '(\..*)'/gm)].map(([, path]) =>
      readFile(resolve(dirname(list), `${path}.ts`), 'utf8').catch(() => ''),
    ),
  )
  for (const { element } of m.definedApps)
    if (element !== 'trial-studio')
      assert.ok(
        files.some((text) => text.includes(`define('${element}'`)),
        `${element} is not in instrument-studios.ts`,
      )
})

test('a live microphone and the virtual microphones stay searchable in their original groups', () => {
  const matches = m.findApps('microphone')
  assert.ok(matches.ids.includes('field') && matches.ids.includes('input'))
  assert.equal(matches.keyword, 'input')
  assert.equal(m.findApps('microphones').keyword, 'field')
  assert.equal(m.findApps('microphone', new Set(['field'])).keyword, undefined)
  assert.equal(m.findApps('microphone', undefined, 'A–Z').keyword, undefined)
})

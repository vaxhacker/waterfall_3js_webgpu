// One definition is all that a new app takes, besides its element.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const trial = `
const trialApp = {
  id: 'trial', title: 'TRIAL', group: 'Water', heading: 'Water', element: 'trial-studio', keys: ['rockSpray'],
  needs: ['settings', { readClock: 'readSignalTime' }], windowNeeds: ['rig'], active: (s) => s.rockSpray ? 'On trial' : '', words: 'zeppelin', glyph: 'M1 1h2',
  tags: ['water', 'test', 'trial'], use: 'Try an app.', lore: 'It was never there.',
} as const
`
const { metafile, outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { instrumentApps, shellApps } from './src/interface/apps/apps'
      export { appDirectory, appGlyph, findApps } from './src/interface/apps/app-directory'
      export { sceneActivity } from './src/interface/apps/app-activity'
      export { instrumentFor, instrumentIds, isInstrument } from './src/interface/apps/instrument-catalog'
      export { controls, defaults } from './src/simulation/settings/settings'
      export { formationKeys } from './src/interface/land/terrain/cliffz-app'
      export { otherLocations } from './src/interface/settings/jumps/setting-locations'
      export { markers, moved, handles, sectionWidth, sectionHeight } from './src/interface/land/terrain/cliffz-section'
      export { givenTo } from './src/interface/apps/app-feeds'
      export { properties } from './src/interface/apps/app-properties'
    `,
  },
  plugins: [
    {
      name: 'trial app',
      setup(b) {
        b.onLoad({ filter: /interface\/apps\/apps\.ts$/ }, async ({ path }) => ({
          loader: 'ts',
          contents: (await readFile(path, 'utf8')).replace(
            'export const instrumentApps = [',
            trial + 'export const instrumentApps = [trialApp, ',
          ),
        }))
      },
    },
  ],
  bundle: true,
  metafile: true,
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
  assert.equal(m.appDirectory.trial.use, 'Try an app.')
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

test('its element gets what it needs, and more in a window than in a preview', () => {
  const trial = m.instrumentApps.find(({ id }) => id === 'trial')
  const shared = [
    ['settings', 'settings'],
    ['readClock', 'readSignalTime'],
  ]
  assert.deepEqual(m.givenTo(trial, false), shared)
  assert.deepEqual(m.givenTo(trial, true), [...shared, ['rig', 'rig']])
})

test('an element is only touched where a value has changed', () => {
  const set = []
  const element = new Proxy({}, { set: (_, key, value) => set.push([key, value]) })
  const part = { type: 6, element }
  const read = (key) => ({ property: key, read: (source) => source[key] })
  const list = [read('flow'), read('foam')]
  const { _$litDirective$: Properties } = m.properties(list, {})
  const properties = new Properties(part)
  properties.update(part, [list, { flow: 1, foam: undefined }])
  assert.deepEqual(Object.fromEntries(set.splice(0)), { flow: 1, foam: undefined })
  properties.update(part, [list, { flow: 1, foam: undefined }])
  assert.deepEqual(set.splice(0), [])
  properties.update(part, [list, { flow: 1, foam: 2 }])
  assert.deepEqual(set.splice(0), [['foam', 2]])
  // Another list belongs to another app, so it starts over.
  properties.update(part, [[read('foam')], { foam: 2 }])
  assert.deepEqual(set.splice(0), [['foam', 2]])
})

test('every app stands in the menu once, under the heading that it names', () => {
  const listed = m.findApps().ids
  assert.equal(new Set(listed).size, listed.length)
  assert.deepEqual([...listed].sort(), Object.keys(m.appDirectory).sort())
  const headings = new Map(
    m
      .findApps()
      .groups.flatMap((column) => column.flatMap(({ label, ids }) => ids.map((id) => [id, label]))),
  )
  for (const { id, heading } of [...m.instrumentApps, ...m.shellApps])
    assert.equal(headings.get(id), heading, id)
})

test('no setting belongs to two apps', () => {
  const owners = new Map()
  for (const { id, keys } of m.instrumentApps)
    for (const key of keys) {
      if (id === 'trial') continue // it borrows one
      assert.ok(!owners.has(key), `${key} is in ${owners.get(key)} and ${id}`)
      owners.set(key, id)
    }
})

test('the element of every app is loaded', async () => {
  const read = (path) => readFile(path, 'utf8').catch(() => '')
  const imported = async (path, pattern) =>
    Promise.all(
      [...(await read(path)).matchAll(pattern)].map(([, name]) =>
        read(resolve(dirname(path), `${name}.ts`)),
      ),
    )
  // Together with the others, with the window, or when somebody wants to see it.
  const files = [
    ...(await imported('src/interface/apps/instrument-studios.ts', /^import '(\..*)'/gm)),
    ...(await imported('src/interface/apps/instrument-view.ts', /(?:from |import\()'(\..*)'/g)),
  ]
  for (const { element } of m.instrumentApps)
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

test('CLIFFZ shares nine World controls and BOULDER keeps the stones', () => {
  assert.equal(m.instrumentFor('rocks', m.defaults), 'boulder')
  assert.equal(m.formationKeys.length, 9)
  for (const key of m.formationKeys) {
    assert.equal(m.instrumentFor(key, m.defaults), 'cliffz', key)
    assert.deepEqual(m.otherLocations[key], ['Apps › CLIFFZ'])
  }
  assert.deepEqual(m.findApps('strata').ids, ['drone'])
  for (const term of ['cliffz', 'cliffs', 'strata frequency', 'rock height', 'minerals'])
    assert.ok(m.findApps(term).ids.includes('cliffz'), term)
})

test('each cliff grip reaches the full slider range and clamps beyond the drawing', () => {
  for (const key of m.handles) {
    const [, min, max] = m.controls[key]
    for (const from of [min, m.defaults[key], max]) {
      const s = { ...m.defaults, [key]: from }, a = m.markers(s)[key]
      assert.ok(a.x > 0 && a.x < m.sectionWidth && a.y > 0 && a.y < m.sectionHeight)
      for (const to of [min, m.defaults[key], max]) {
        const b = m.markers({ ...s, [key]: to })[key]
        assert.equal(m.moved(key, s, b.x - a.x, b.y - a.y), to, key)
      }
      assert.equal(m.moved(key, s, -20 * a.dx, -20 * a.dy), min)
      assert.equal(m.moved(key, s, 20 * a.dx, 20 * a.dy), max)
    }
  }
})

test('the list of apps loads no element, and nothing in it needs the list', async () => {
  const reached = new Set(['src/interface/apps/apps.ts'])
  for (const file of reached)
    for (const { path } of metafile.inputs[file].imports)
      if (metafile.inputs[path]) reached.add(path)
  assert.ok(reached.has('src/interface/plants/poppies/opium-app.ts'))
  for (const file of ['apps/instrument-catalog', 'apps/app-directory'])
    assert.ok(!reached.has(`src/interface/${file}.ts`), `${file} is loaded by an app's definition`)
  for (const file of reached)
    if (file.startsWith('src/'))
      assert.doesNotMatch(await readFile(file, 'utf8'), /customElements\.define/, file)
})

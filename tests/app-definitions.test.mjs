// One definition is all that a new app takes, besides its element.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const trial = `
const trialApp = {
  id: 'trial', title: 'TRIAL', group: 'Water', heading: 'Water', element: 'trial-studio', keys: ['trialSpray'],
  needs: ['live', 'rig'], active: (s) => s.trialSpray ? 'On trial' : '', words: 'zeppelin', glyph: 'M1 1h2',
  tags: ['water', 'test', 'trial'], use: 'Try an app.', lore: 'It was never there.',
} as const
`
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { definedApps } from './src/ui/apps'
      export { stokesPresets } from './src/sim/stokes'
      export { revealInstrument } from './src/ui/instrument-jump'
      export { appDirectory, appGlyph, findApps } from './src/ui/app-directory'
      export { appNotes } from './src/ui/app-notes'
      export { outputName } from './src/ui/binding-catalog'
      export { bindingTools } from './src/webmcp/binding-tools'
      export { achievements } from './src/achievements/catalog'
      export { collections } from './src/ui/app-collections'
      export { settingPlace } from './src/ui/setting-place'
      export { pathFor } from './src/ui/paths'
      export { sceneActivity } from './src/ui/app-activity'
      export { instrumentFor, instrumentOn, instrumentIds, isInstrument } from './src/ui/instrument-catalog'
      export { controls, defaults } from './src/sim/settings'
      export { formationKeys } from './src/ui/cliffz-app'
      export { otherLocations } from './src/ui/setting-locations'
      export { markers, moved, handles, sectionWidth, sectionHeight } from './src/ui/cliffz-section'
    `,
  },
  plugins: [
    {
      name: 'trial app',
      setup(b) {
        // Change titles only in this bundle. This exercises real catalog consumers
        // without creating persistent aliases or touching a user's saved apps.
        b.onLoad({ filter: /app-titles\.ts$/ }, async ({ path }) => ({
          loader: 'ts',
          contents: (await readFile(path, 'utf8')) +
            "\nObject.assign(appTitles, { bindings: 'Control room', agate: 'Clock stones' })",
        }))
        // Use the same lazy boundary as a window whose editors have arrived.
        b.onLoad({ filter: /ui\/studio-loader\.ts$/ }, () => ({ contents: 'export const studiosReady = () => true' }))
        b.onLoad({ filter: /ui\/reveal\.ts$/ }, () => ({ contents: 'export const revealSetting = (view, key) => view.find(key)' }))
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

test('each sound instrument owns its controls independently of every other strip', () => {
  const owners = new Map()
  for (const { bus, keys } of m.definedApps) {
    if (!bus) continue
    for (const key of keys) {
      assert.ok(!owners.has(key), `${key} belongs to both ${owners.get(key)} and ${bus}`)
      owners.set(key, bus)
    }
  }
  for (const [key, bus] of Object.entries({
    audioSwell: 'Falls', audioFieldIn: 'Field', audioDrift: 'Drone', audioChoirDrift: 'Choir',
    audioNatureSeed: 'Birds', audioCricketSeed: 'Crickets', audioBreakKit: 'Drums',
  })) assert.equal(owners.get(key), bus, key)
})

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

test('Mr. Stokes keeps all six current controls local to its Water app and off by default', () => {
  const app = m.definedApps.find(({ id }) => id === 'stokes')
  assert.equal(m.appDirectory.stokes.title, 'Mr. Stokes')
  assert.ok(m.findApps().groups.flat().find(({ label }) => label === 'Water').ids.includes(app.id))
  for (const term of ['Mr. Stokes', 'Navier Stokes', 'rock wake', 'bioluminescence'])
    assert.ok(m.findApps(term).ids.includes(app.id), term)
  const keys = ['labEddy', 'labFloor', 'labWake', 'labMist', 'labSheet', 'stokesLight']
  assert.deepEqual(new Set(app.keys), new Set(keys))
  assert.equal(m.sceneActivity(app.id, m.defaults), '')
  for (const key of keys) {
    assert.equal(m.defaults[key], 0, key)
    assert.deepEqual(m.settingPlace(key, m.defaults), { window: 'apps', app: app.id, name: 'Mr. Stokes' }, key)
    assert.equal(m.sceneActivity(app.id, { ...m.defaults, [key]: 1 }), 'Current study', key)
  }
  for (const { name, patch } of m.stokesPresets)
    assert.deepEqual(new Set(Object.keys(patch)), new Set(keys), name)
  assert.deepEqual(m.stokesPresets[0].patch, Object.fromEntries(keys.map(key => [key, 0])))
})

test('Farbank is searchable under Water and owns the mistfall and riverbank fog', () => {
  const app = m.definedApps.find(({ id }) => id === 'farbank')
  assert.equal(m.appDirectory.farbank.title, 'Farbank')
  assert.ok(m.findApps().groups.flat().find(({ label }) => label === 'Water').ids.includes(app.id))
  for (const term of ['Farbank', 'far bank', 'mistfall', 'falling fog', 'waterfall fog', '#mistfall', 'riverbank', 'shore mist'])
    assert.ok(m.findApps(term).ids.includes(app.id), term)
  assert.equal(m.sceneActivity(app.id, m.defaults), '')
  assert.equal(m.sceneActivity(app.id, { ...m.defaults, mistfall: 1, flow: 0 }), 'Mistfall')
  assert.equal(m.sceneActivity(app.id, { ...m.defaults, mistfallBankRight: .4 }), 'Bank mist')
  assert.deepEqual(new Set(app.keys), new Set(Object.keys(m.defaults).filter(key => key.startsWith('mistfall'))))
  for (const key of app.keys)
    assert.deepEqual(m.settingPlace(key, m.defaults), { window: 'apps', app: app.id, name: 'Farbank' }, key)
  for (const [key, owner] of Object.entries({ wind: 'forecast', flow: 'designer', groundFog: 'dryft', impactMist: 'dryft' }))
    assert.equal(m.instrumentFor(key), owner, key)
})

test('Octopus owns its dial and wiring, and only lights up with an assigned arm', () => {
  assert.equal(m.findApps('octopus').ids[0], 'octopus')
  assert.ok(m.findApps('parameter router').ids.includes('octopus'))
  assert.equal(m.instrumentFor('octopusInput'), 'octopus')
  assert.equal(m.instrumentFor('octopus'), 'octopus')
  assert.equal(m.sceneActivity('octopus', m.defaults), '')
  const octopus = { source: 'octopusInput', targets: [{ key: 'mist' }] }
  assert.equal(m.sceneActivity('octopus', { ...m.defaults, octopus }), '1 destination')
})

test('a registered face can handle its own jumps without a branch in the app shell', async () => {
  const calls = []
  let current = true
  const face = { async reveal(field) { calls.push(field); return field === 'trialSpray' } }
  const view = {
    isConnected: true, updateComplete: Promise.resolve(true),
    shadowRoot: { querySelector(tag) { calls.push(tag); return face } },
    find(key) { calls.push('fallback ' + key); return true },
  }
  const jump = (id, field) => m.revealInstrument(view, id, field, () => ({ ...m.defaults, syncD: false }), () => current)
  assert.equal(await jump('trial', 'trialSpray'), true)
  assert.deepEqual(calls.splice(0), ['trial-studio', 'trialSpray'])
  assert.equal(await jump('trial', 'mist'), true)
  assert.deepEqual(calls.splice(0), ['trial-studio', 'mist', 'fallback mist'])
  face.reveal = async key => { calls.push(key); return true }
  assert.match(await jump('lfo', 'divisionD'), /Switch on Sync/)
  assert.deepEqual(calls.splice(0), ['lfo-rack', 'syncD'])
  face.reveal = async () => { current = false; return false }
  assert.equal(await jump('trial', 'mist'), undefined)
  assert.deepEqual(calls.splice(0), ['trial-studio'])
  assert.equal(await jump('trial', 'trialSpray'), undefined)
  assert.deepEqual(calls, [])
})

test('a source rename follows the ID through search, controls, help and saved folders', () => {
  assert.deepEqual(m.findApps('Control room').ids, ['bindings'])
  assert.deepEqual(m.findApps('clock stones', new Set(['agate'])).ids, ['agate'])
  assert.equal(m.outputName('bindings'), 'Control room')
  const help = m.bindingTools.filter(tool => /^(find_binding_controls|show_binding)$/.test(tool.name))
  assert.equal(help.length, 2)
  for (const tool of help) assert.match(tool.description, /Control room/)
  const tasks = m.achievements.filter(item => ['padTest', 'padBind'].includes(item.goal.best))
  assert.equal(tasks.length, 2)
  for (const item of tasks) assert.match(item.task, /Control room/)
  const saved = [{ name: 'Recording', links: [{ app: 'bindings' }, { app: 'agate', preset: 'Lunar dub' }] }]
  assert.deepEqual(m.collections(JSON.stringify(saved)), saved)
  assert.equal(m.pathFor('audioRing1Steps'), 'Apps › Clock stones')
  assert.deepEqual(m.settingPlace('audioRing1Steps'), { window: 'apps', app: 'agate', name: 'Clock stones' })
})

test('its light and its settings lead to it', () => {
  assert.equal(m.sceneActivity('trial', m.defaults), '')
  assert.equal(m.sceneActivity('trial', { ...m.defaults, trialSpray: 1 }), 'On trial')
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

test('setting and bus ownership is independent of launcher order', () => {
  for (const { id, keys, bus } of m.definedApps) {
    for (const key of keys) assert.equal(m.instrumentFor(key), id, key)
    if (bus) assert.equal(m.instrumentOn(bus), id, bus)
  }
})

test('an editor never asks for two sources for the same input', () => {
  const aliases = { windowLive: 'live', windowRig: 'rig', windowRunning: 'running' }
  for (const { id, needs, bus } of m.definedApps) {
    const inputs = needs.map(need => aliases[need] ?? need)
    if (bus) inputs.push('running', 'scene', 'readTime', 'readTick', 'beatClock', 'meterLevels', 'readVoice')
    assert.equal(new Set(inputs).size, inputs.length, id)
  }
})

test('every defined app stands in the menu once, and its element is loaded', async () => {
  const listed = m.findApps().ids
  assert.equal(new Set(listed).size, listed.length)
  assert.deepEqual([...listed].sort(), Object.keys(m.appDirectory).sort())
  assert.deepEqual(m.definedApps.map(({ id }) => id).sort(), [...m.instrumentIds].sort())
  const list = resolve('src/ui/instrument-studios.ts')
  const studio = createRequire(list)
  const studios = await readFile(list, 'utf8')
  const files = await Promise.all(
    [...studios.matchAll(/^import '(@waterfallsim\/studio\/[^']+)'/gm)]
      .map(([, id]) => readFile(studio.resolve(id), 'utf8')),
  )
  // The shell needs the loupe before the studios load. The encyclopedia
  // has its own lazy bundle shared by previews and open windows.
  const view = await readFile(studio.resolve('@waterfallsim/studio/ui/instrument-view'), 'utf8')
  for (const id of ['@waterfallsim/studio/ui/loupe', '@waterfallsim/studio/ui/encascada/encascada-book']) {
    assert.ok(view.includes(`'${id}'`))
    files.push(await readFile(studio.resolve(id), 'utf8'))
  }
  for (const { element } of m.definedApps)
    if (element !== 'trial-studio')
      assert.ok(
        files.some((text) => text.includes(`define('${element}'`)),
        `${element} has no registration in the editor bundles`,
      )
})

test('Noise Machine owns the colors, surf and both LFOs on a separate channel', () => {
  assert.ok(m.findApps('white noise').ids.includes('noisemachine'))
  assert.equal(m.instrumentFor('audioField'), 'field')
  assert.equal(m.instrumentFor('audioNoise'), 'metal')
  for (const suffix of ['', 'Color', 'Tone', 'Period', 'AShape', 'ATarget', 'ARate', 'ADepth', 'BShape', 'BTarget', 'BRate', 'BDepth']) {
    const key = `audioNoiseMachine${suffix}`
    assert.equal(m.instrumentFor(key), 'noisemachine')
    assert.equal(m.pathFor(key), 'Apps › Noise Machine')
  }
  assert.equal(m.pathFor('audioMixNoiseMachineSolo'), 'Mixer › Noise Machine')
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

test('instrument ownership does not construct the Explorer search index or import navigation', async () => {
  const { metafile } = await build({
    entryPoints: ['src/ui/instrument-catalog.ts'], bundle: true, write: false, metafile: true,
    format: 'esm', external: ['lit', 'three'],
    loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.svg': 'empty' },
  })
  assert.ok(Object.keys(metafile.inputs).length > 1)
  for (const name of ['catalog', 'paths', 'mixer-address', 'instrument-entry'])
    assert.ok(!metafile.inputs['src/ui/' + name + '.ts'], name)
})

test('channel and entrance have separate editors, even with the river off', () => {
  assert.equal(m.isInstrument('waterway'), false)
  const scene = { ...m.defaults, riverEnabled: false }
  assert.equal(m.instrumentFor('waterwaySource', scene), 'river')
  assert.ok(m.findApps('waterway').ids.includes('river'))
  assert.equal(m.pathFor('waterwayEntry', scene), 'Apps › Entrances')
  assert.equal(m.settingPlace('waterwayEntry', scene).app, 'entrances')
  assert.deepEqual(m.definedApps.find(app => app.id === 'entrances').keys, ['waterwayEntry'])
  for (const word of ['entrance', 'tunnel', 'arch', 'floodgate'])
    assert.ok(m.findApps(word).ids.includes('entrances'))
  assert.ok(!m.findApps('waterway').ids.includes('designer'))
  assert.ok(m.findApps('steps').ids.includes('designer'))
})

test('SCRUBZ is a Sound design app with device controls outside the scene', () => {
  const app = m.definedApps.find(x => x.id === 'scrubz')
  assert.equal(app.title, 'SCRUBZ')
  assert.equal(app.heading, 'Sound design')
  assert.deepEqual(app.needs, ['jog', 'muted', 'paused', 'preview'])
  assert.deepEqual(app.keys, [])
  for (const term of ['scrubz', 'torque', 'tape jog', 'jogwheel sensitivity', 'rewind', 'inertia'])
    assert.ok(m.findApps(term).ids.includes('scrubz'), term)
})

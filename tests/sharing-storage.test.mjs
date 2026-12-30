// Exercise the real share and launcher controls against separate views of one browser store.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { SharePanel } from './src/ui/share-panel'
      export { CommunityPanel } from './src/ui/community-panel'
      export { keepFollow, keepTours } from './src/ui/tours'
      export { defaults, preset, presets } from './src/sim/settings'
      export { CameraRig } from './src/sim/camera'
      export { Crossfader } from './src/sim/crossfader'
      export { Simulation } from './src/sim/dynamics'
      export { sceneJSON, renamedScenes } from './src/sim/config'
      export { tours, followAction } from './src/sim/tours'
      export { readDocument } from './src/sim/shared-document'
      export { tourURL, readTour } from './src/sim/share'
      export { openText } from './src/sim/incoming'
      export { InstrumentMenu } from './src/ui/instrument-menu'
      export { savedApps, appDirectory } from './src/ui/app-directory'
      export { addStars, toggleStar } from './src/ui/library-controls'
      export { savedChoices } from './src/sim/library-choices'
      export { savedSceneNames } from './src/sim/scene-finder'
      export { AppPresetLibrary } from './src/ui/app-presets'
      export { collectionKey } from './src/ui/app-collections'
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.svg': 'empty' },
  banner: { js: `
    const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
    const requestAnimationFrame = () => 1
    const cancelAnimationFrame = () => {}
    const matchMedia = () => ({ matches: false })
    const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
    class IntersectionObserver { observe() {} unobserve() {} }
    class ResizeObserver { observe() {} disconnect() {} }
    const addEventListener = window.addEventListener.bind(window)
    const customElements = { define() {} }
    const location = { protocol: 'file:', pathname: '/', origin: 'https://test.invalid' }
  ` },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text + '\n//# sourceURL=sharing.mjs').toString('base64'))
function memory(t) {
  const store = new Map()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const value = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value })
  t.after(() => previous ? Object.defineProperty(globalThis, 'localStorage', previous) : Reflect.deleteProperty(globalThis, 'localStorage'))
  return store
}

function share(settings = m.preset(0), mix) {
  const panel = new m.SharePanel()
  panel.scene = m.sceneJSON(settings, new m.CameraRig(), new m.Simulation(), 0, mix)
  panel.willUpdate(new Map([['scene', null], ['visit', null]]))
  return panel
}
const stop = () => ({ scene: m.presets[0].name, hold: 6, mode: 'Fade', out: 1, in: 1 })

test('Include scene folders covers the A/B slots and captured stops in packs and individual tours', async t => {
  memory(t)
  const folders = [{ id: 'a', name: 'Locations', note: 'studio rehearsal', parent: '', links: [{ key: 'flow' }] }]
  const settings = { ...m.preset(0), flow: 7.25, explorerFolders: folders }
  const mix = new m.Crossfader({ index: 0, settings })
  mix.slot('B').settings.explorerFolders = folders
  m.keepTours([{ name: 'Draft', loop: false, cues: [stop(), { ...stop(), settings }] }])
  const panel = share(settings, mix.serialize())
  panel.subject = 'pack'
  panel.picked = new Set(['scene', 'tour-0'])
  const full = JSON.parse(panel.text('file'))
  for (const source of [full.scene.settings, full.scene.crossfader.a.patch, full.scene.crossfader.b.patch, full.tours[0].shots[1].patch])
    assert.deepEqual(source.explorerFolders, folders)
  panel.includeFolders = false
  const text = panel.text('file')
  assert.doesNotMatch(text, /studio rehearsal|explorerFolders/)
  assert.equal(m.readDocument(text).tours[0].cues[1].settings.flow, settings.flow)
  panel.picked = new Set(['tour-0'])
  assert.equal(panel.offersFolders, true)
  assert.doesNotMatch(panel.text('gist'), /studio rehearsal/)
  panel.subject = 'tour'
  assert.equal(panel.offersFolders, true)
  for (const format of ['file', 'gist']) {
    const tour = m.readDocument(panel.text(format)).tours[0]
    assert.deepEqual(tour.cues[1].settings.explorerFolders, [])
  }
  const linked = await m.readTour(new URL(await panel.makeURL()).hash)
  assert.deepEqual(linked.cues[1].settings.explorerFolders, [])
  panel.includeFolders = true
  assert.deepEqual(m.readDocument(panel.text('gist')).tours[0].cues[1].settings.explorerFolders, folders)
  // A preview straight from the editor can still have full settings.
  panel.tour = { name: 'Playing', loop: true, cues: [{ ...stop(), settings }] }
  panel.willUpdate(new Map([['visit', null], ['tour', null]]))
  assert.equal(panel.offersFolders, true)
  panel.includeFolders = false
  assert.doesNotMatch(panel.text('file'), /studio rehearsal/)
  assert.deepEqual(panel.tour.cues[0].settings.explorerFolders, folders)
})

test('Share uses the stored Stop and Random choices for inactive built-in tours', async t => {
  memory(t)
  const builtIn = m.tours[0]
  for (const after of [undefined, { morph: { mode: 'Fade', out: 1, in: 2 } }]) {
    m.keepFollow({ ...builtIn, loop: false, after })
    const panel = share()
    panel.subject = 'tour'
    const linked = await m.readTour(new URL(await panel.makeURL()).hash)
    for (const tour of [linked, m.readDocument(panel.text('file')).tours[0], m.readDocument(panel.text('gist')).tours[0]]) {
      assert.equal(tour.name, builtIn.name)
      assert.equal(m.followAction(tour), after ? 'Random' : 'Stop')
      assert.deepEqual(tour.after, after)
    }
    assert.equal(m.followAction(builtIn), 'Loop')
  }
})

test('Open accepts the legacy greeting card prefix on pasted tour links and rejects damage', async t => {
  memory(t)
  const tour = { name: 'Greetings', loop: false, cues: [stop()] }
  const url = await m.tourURL(tour, 'https://example.invalid/')
  const card = url.replace('#tour=', '#card=')
  assert.match(card, /#card=/)
  assert.deepEqual((await m.openText(card)).tours, (await m.openText(url)).tours)
  await assert.rejects(m.openText('#card=broken'), /incomplete/)
})

test('two Apps menus merge recent launches and show the latest favorites and ordering', t => {
  const store = memory(t)
  const first = new m.InstrumentMenu(), second = new m.InstrumentMenu()
  first.focusSearch = second.focusSearch = () => {}
  const recent = 'waterfallsim.app-recent.v1', favorites = 'waterfallsim.app-stars.v1'
  first.opened('lens')
  second.opened('agate')
  assert.deepEqual(JSON.parse(store.get(recent)), ['agate', 'lens'])
  first.favorite('lens')
  second.favorite('agate')
  assert.deepEqual([...second.stars], ['lens', 'agate'])
  first.expanded = first.starred = true
  first.order = 'Recent first'
  first.libraryChanged({ key: favorites })
  first.libraryChanged({ key: recent })
  assert.deepEqual(first.results.ids, ['agate', 'lens'])
  first.current = 1
  second.opened('lens')
  first.libraryChanged({ key: recent })
  assert.equal(first.current, 0)
  second.favorite('lens')
  first.libraryChanged({ key: favorites })
  assert.deepEqual(first.results.ids, ['agate'])
  store.clear()
  first.libraryChanged({ key: null })
  assert.deepEqual(first.results.ids, [])
})

test('read-only browser storage keeps favorites and recent launches usable in memory', t => {
  const store = memory(t)
  localStorage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  const menu = new m.InstrumentMenu()
  menu.focusSearch = () => {}
  menu.opened('lens')
  menu.opened('agate')
  menu.favorite('lens')
  menu.favorite('agate')
  menu.favorite('lens')
  assert.deepEqual([...menu.recent], ['agate', 'lens'])
  assert.deepEqual([...menu.stars], ['agate'])
  assert.equal(store.size, 0)
})

test('favorites and launches made while storage was full are saved with the next one', t => {
  const store = memory(t)
  const write = localStorage.setItem, full = () => { throw new DOMException('Full', 'QuotaExceededError') }
  const recent = 'waterfallsim.app-recent.v1', favorites = 'waterfallsim.app-stars.v1'
  const read = key => JSON.parse(store.get(key))
  const menu = new m.InstrumentMenu()
  menu.focusSearch = () => {}
  for (const id of ['speed', 'agate']) menu.favorite(id)
  menu.opened('speed')
  localStorage.setItem = full
  menu.opened('lens')
  menu.favorite('lens')
  menu.favorite('speed')
  // Another tab clears one and adds one in the meantime.
  store.set(favorites, JSON.stringify(['speed', 'mixer']))
  store.set(recent, JSON.stringify(['mixer', 'speed']))
  for (const key of [favorites, recent]) menu.libraryChanged({ key })
  assert.deepEqual([...menu.stars].sort(), ['lens', 'mixer'])
  assert.deepEqual([...menu.recent], ['lens', 'mixer', 'speed'])
  assert.deepEqual([...new m.InstrumentMenu().stars].sort(), ['lens', 'mixer'], 'a second menu shows the same')
  localStorage.setItem = write
  menu.opened('agate')
  menu.favorite('bash')
  assert.deepEqual(read(recent), ['agate', 'lens', 'mixer', 'speed'])
  assert.deepEqual([...menu.recent], read(recent))
  assert.deepEqual(read(favorites).sort(), ['bash', 'lens', 'mixer'])
  assert.deepEqual([...menu.stars].sort(), ['bash', 'lens', 'mixer'])
  // Once saved, another tab decides again.
  store.set(favorites, '["bash"]')
  menu.favorite('agate')
  assert.deepEqual(read(favorites), ['bash', 'agate'])
  localStorage.setItem = full
  menu.favorite('bash')
  localStorage.setItem = write
  assert.ok(m.addStars(favorites, ['bash']))
  assert.deepEqual(read(favorites).sort(), ['agate', 'bash'], 'a shared list added later wins')
})

test('a slower Share copy cannot replace a scene link copied in Community', async t => {
  const writes = [], had = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async text => { writes.push(text) } } } })
  t.after(() => Object.defineProperty(globalThis, 'navigator', had))
  const settle = () => new Promise(setImmediate)
  const panel = new m.SharePanel(), community = new m.CommunityPanel()
  let finish
  panel.url = new Promise(resolve => { finish = resolve })
  const slow = panel.copyLink()
  community.copy('abc')
  await settle()
  finish('old link')
  await slow
  assert.deepEqual(writes, ['https://test.invalid/#community=abc'])
  assert.equal(community.notice, 'Scene link copied.')
})

test('older catalogs keep unknown favorites on disk while removing renamed scenes by their current name', t => {
  const store = memory(t)
  const key = 'favorites'
  store.set(key, '["scrubz"]')
  const old = new Set(Object.keys(m.appDirectory))
  old.delete('scrubz')
  const decode = data => m.savedChoices(data, old)
  const visible = m.toggleStar(key, new Set(), 'lens', decode)
  assert.deepEqual([...visible], ['lens'])
  assert.deepEqual([...m.savedApps(store.get(key))], ['scrubz', 'lens'])
  m.toggleStar(key, visible, 'lens', decode)
  assert.deepEqual(JSON.parse(store.get(key)), ['scrubz'])
  const [before, now] = [...m.renamedScenes][0]
  store.set(key, JSON.stringify([before, 'A future scene']))
  const scenes = m.savedSceneNames(store.get(key))
  assert.ok(scenes.has(now))
  m.toggleStar(key, scenes, now, m.savedSceneNames, m.renamedScenes)
  assert.equal(m.addStars(key, ['Another scene'], m.renamedScenes), true)
  assert.deepEqual(JSON.parse(store.get(key)), ['A future scene', 'Another scene'])
})

test('a preset rename rolls back if only the bank fits and the pinned folder hits quota', t => {
  const store = memory(t)
  const library = new m.AppPresetLibrary('speed', () => localStorage)
  library.save('A', library.capture(m.defaults))
  const links = [{ app: 'speed', saved: true, preset: 'A' }]
  store.set(m.collectionKey, JSON.stringify([{ name: 'Folder', links }]))
  const original = new Map(store)
  const size = () => [...store.values()].reduce((sum, text) => sum + text.length, 0)
  const quota = size() + 5
  localStorage.setItem = (key, value) => {
    if (size() - store.get(key).length + value.length > quota) throw new DOMException('Full', 'QuotaExceededError')
    store.set(key, value)
  }
  assert.throws(() => library.rename('A', 'Longer'), { name: 'QuotaExceededError' })
  assert.deepEqual(store, original)
  store.set(m.collectionKey, 'broken')
  library.rename('A', 'B')
  assert.equal(store.get(m.collectionKey), 'broken')
  assert.equal(library.saved()[0].name, 'B')
})

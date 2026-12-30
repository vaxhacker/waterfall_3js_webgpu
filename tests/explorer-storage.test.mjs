import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

// Donut lives in a package of its own and imports Studio by its public names.
const studio = JSON.parse(await readFile('src/package.json', 'utf8')).exports
const { outputFiles } = await build({
  alias: Object.fromEntries(Object.entries(studio).map(([name, file]) =>
    ['@waterfallsim/studio' + name.slice(1), process.cwd() + '/src' + file.slice(1)])),
  plugins: [litStyles], write: false, bundle: true, format: 'esm', platform: 'node', target: 'es2022',
  loader: { '.webp': 'dataurl', '.wgsl': 'empty', '.bin': 'empty', '.css': 'empty' },
  banner: { js: 'const matchMedia = () => ({matches: false})' },
  stdin: { resolveDir: process.cwd(), contents: `
    export { defaults, presets } from './src/sim/settings'
    export { readDocument } from './src/sim/shared-document'
    export { AppPresetManager } from './src/ui/app-preset-manager'
    export { appLibrary } from './src/ui/app-presets'
    export { findApps } from './src/ui/app-directory'
    export { InsertLibrary } from './src/ui/insert-library'
    export { eqFields } from './src/sim/insert-design'
    export { PresetGallery } from './packages/donut/preset-browser'
    export { surfaceLibrary, presetKey } from './packages/donut/gallery'
    export { capture } from './packages/donut/morph'
    export { opening } from './packages/donut/scene'
    export { ExplorerFolders } from './src/ui/explorer-folders'
    export { pruned, trailTo } from './src/ui/explorer-nodes'
    export { storage } from './src/ui/folder-library'
    export { LiveTiles } from './src/ui/live-tiles'
    export { OpenPanel } from './src/ui/open-panel'
    export { SceneSharing } from './src/ui/scene-sharing'
    export { SettingTags } from './src/ui/setting-tags'
    export { SharePanel } from './src/ui/share-panel'
    export { ShroomzStudio } from './src/ui/instruments/shroomz/shroomz'
  ` },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text + '\n//# sourceURL=explorer-review.mjs').toString('base64'))

function stub(t, key, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, key)
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key))
}
function disk(t) {
  const data = new Map()
  stub(t, 'localStorage', { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) })
  return data
}
const folder = (id, keys, parent = '', name = id) => ({ id, parent, name, note: '', links: keys.map(key => ({ key })) })
function explorer(t, input) {
  const data = disk(t)
  data.set(m.storage, JSON.stringify(input))
  const host = Object.assign(new EventTarget(), {
    base: m.defaults, addController() {}, requestUpdate() {}, updateComplete: Promise.resolve(),
  })
  let shown
  const folders = new m.ExplorerFolders(host, () => '~mine', () => {}, (id, filtered) =>
    m.trailTo(filtered ? shown : folders.nodes(), id).find(node => node.id === id))
  shown = folders.nodes()
  t.after(() => clearTimeout(folders.timer))
  return {
    folders, read: () => JSON.parse(data.get(m.storage)),
    filter(keys) {
      shown = m.pruned(folders.nodes(), new Set(keys), m.defaults)
      folders.trimSelection()
    },
  }
}

for (const whole of [true, false]) {
  test('Select all and Delete spare hidden ' + (whole ? 'subfolders' : 'shortcuts'), t => {
    const input = whole
      ? [folder('a', []), folder('x', ['flow'], 'a'), folder('y', ['bloom'], 'a')]
      : [folder('a', ['flow', 'bloom'])]
    const at = '~mine › a' + (whole ? ' › x' : '#flow')
    const { folders, filter, read } = explorer(t, input)
    folders.command('select', at)
    assert.equal(folders.marked.length, 2)
    filter(['flow'])
    assert.deepEqual(folders.marked, [at], 'old selection shrank after filtering')
    folders.command('select', at)
    assert.deepEqual(folders.marked, [at])
    folders.command('remove', at)
    assert.deepEqual(read().flatMap(row => row.links), [{ key: 'bloom' }])
    folders.command('undo', '~mine')
    assert.deepEqual(read(), input)
  })
}

test('a range of filtered shortcuts skips hidden rows between the two ends', t => {
  const { folders, filter, read } = explorer(t, [folder('a', ['flow', 'bloom', 'gravity'])])
  filter(['flow', 'gravity'])
  folders.last = '~mine › a#flow'
  folders.target = () => '~mine › a#gravity'
  folders.pick({ shiftKey: true, preventDefault() {}, stopPropagation() {}, composedPath: () => [] })
  assert.deepEqual(folders.marked, ['~mine › a#flow', '~mine › a#gravity'])
  folders.command('remove', '~mine › a#gravity')
  assert.deepEqual(read()[0].links, [{ key: 'bloom' }])
})

test('the folder picker distinguishes repeated names and adds to the named parent', t => {
  const { folders, read } = explorer(t, [folder('a', []), folder('b', []), folder('x', [], 'a', 'FX'), folder('y', [], 'b', 'FX')])
  const menu = folders.popup({ at: 'source#flow', x: 0, y: 0, picker: true })
  const actions = menu.values.find(Array.isArray)
  for (const name of ['a', 'b']) {
    actions.find(row => row.label === 'My folders › ' + name + ' › FX').run()
    assert.deepEqual(read().filter(row => row.links.length).map(row => row.parent), [name])
    folders.command('undo', '~mine')
  }
})

test('failed tag edits survive without undoing other tabs’ renames or deletions', () => {
  let text = '{"flow":["Dawn"],"wind":["Gone"]}', full = true
  const store = { getItem: () => text, setItem(_, value) { if (full) throw Error('Full'); text = value } }
  const a = new m.SettingTags(() => store), b = new m.SettingTags(() => store)
  a.add('bloom', 'Private draft')
  full = false
  b.rename('Dawn', 'Dusk')
  b.add('bloom', 'Other')
  a.receive('cascade.tags.v1')
  assert.deepEqual(a.of('flow'), ['Dusk'])
  b.delete('Gone')
  a.add('gravity', 'Next')
  assert.deepEqual(JSON.parse(text), { flow: ['Dusk'], bloom: ['Other', 'Private draft'], gravity: ['Next'] })
})

test('only eligible app titles can take precedence over prefix matches', () => {
  const favorites = new Set(['droplets'])
  for (const query of ['dro', 'drop', 'dropl', 'drop #water']) {
    assert.deepEqual(m.findApps(query, favorites).ids, ['droplets'])
  }
  assert.deepEqual(m.findApps('drop').ids, ['drop'])
  assert.ok(m.findApps('drop #shape').ids.includes('droplets'))
})

test('Open updates Share in place and preserves the selected tour and privacy choice', t => {
  const data = disk(t)
  const share = new m.SharePanel(), open = new m.OpenPanel(), dialog = new m.SceneSharing()
  share.makeURL = async () => ''
  share.willUpdate(new Map([['visit', undefined]]))
  dialog.renderRoot = { querySelector: tag => tag === 'share-panel' ? share : null }
  const view = dialog.render()
  open.dispatchEvent = event => {
    const handler = view.values.find((_, i) => view.strings[i].endsWith('@' + event.type + '='))
    handler(event)
    return true
  }
  const names = m.presets.slice(0, 3).map(p => p.name)
  function keep(name, scene) {
    open.found = m.readDocument(JSON.stringify({
      pack: 1, favorites: [scene], tours: [{ name, loop: true, cues: [{ scene, hold: 6, mode: 'Cut', in: 0, out: 0 }] }],
    }))
    open.keep()
    assert.match(open.notice, /Saved/)
  }
  keep('First', names[0])
  assert.deepEqual(share.items().map(item => item.label), ['This scene', 'First', 'Favorite scenes'])
  share.subject = 'pack'
  share.chosen = share.saved[0]
  share.picked = new Set(['tour-0', 'favorites'])
  share.includeFolders = false
  keep('Second', names[1])
  assert.equal(share.includeFolders, false)
  assert.equal(share.chosen.name, 'First')
  assert.ok(share.saved.includes(share.chosen))
  const pack = m.readDocument(share.text('file'))
  assert.deepEqual(pack.tours.map(tour => tour.name), ['First'])
  assert.deepEqual(new Set(pack.favorites), new Set(names.slice(0, 2)))
  localStorage.setItem = (key, value) => {
    if (key === 'cascade.scene-stars.v1') throw Error('Full')
    data.set(key, value)
  }
  keep('Third', names[2])
  assert.match(open.notice, /could not save the favorite scenes/)
  assert.equal(share.saved[0].name, 'Third')
  assert.deepEqual(new Set(share.favorites), new Set(names.slice(0, 2)))
})

test('live previews recover from a missing frame and cancel both timers', t => {
  const targets = [0, 1].map(index => ({ dataset: { preview: String(index) }, isConnected: true, appendChild() {} }))
  const timers = new Map(), attempts = []
  let id = 0, visible, ready
  stub(t, 'window', { setTimeout(fn, ms) { timers.set(++id, { fn, ms }); return id } })
  stub(t, 'clearTimeout', token => timers.delete(token))
  stub(t, 'document', Object.assign(new EventTarget(), { createElement: () => ({ dataset: {}, setAttribute() {}, remove() {} }) }))
  stub(t, 'MutationObserver', class { constructor(callback) { ready = callback } observe() {} disconnect() {} })
  stub(t, 'IntersectionObserver', class { constructor(callback) { visible = callback } observe() {} disconnect() {} })
  function tick() {
    assert.equal(timers.size, 1)
    const [key, job] = timers.entries().next().value
    timers.delete(key)
    job.fn()
  }
  const list = Object.assign(new EventTarget(), { querySelectorAll: () => targets })
  const tiles = new m.LiveTiles(list, (canvas, index) => {
    attempts.push(index)
    if (index === 1) canvas.dataset.time = '1'
    return () => {}
  })
  tiles.start()
  visible(targets.map(target => ({ target, isIntersecting: true, intersectionRatio: 1 })))
  tick()
  tick()
  assert.deepEqual(attempts, [0, 1])
  ready()
  assert.deepEqual([...timers.values()].map(job => job.ms), [2550])
  tiles.pause()
  assert.equal(timers.size, 0)
  tiles.resume()
  tick()
  tiles.destroy()
  assert.equal(timers.size, 0)
})

test('an app preset confirmation cannot alter a replacement with the same name', t => {
  disk(t)
  const lib = m.appLibrary('speed'), name = 'Saturday study'
  const first = new EventTarget(), second = new EventTarget()
  stub(t, 'StorageEvent', class extends Event { key = lib.storageKey })
  stub(t, 'window', first)
  lib.save(name, { patch: { timeScale: .5 } })
  const panel = new m.AppPresetManager()
  panel.renderRoot = { querySelector: () => null }
  panel.capture = () => ({ patch: { timeScale: .9 } })
  panel.select('speed')
  const begin = mode => {
    const actions = panel.row(panel.items.find(row => row.saved === name)).values.find(Array.isArray)
    const button = actions.find(item => item.values.includes(mode))
    button.values.find(value => typeof value === 'function')()
    assert.equal(panel.editing.mode, mode)
  }
  // The shared editor's own form listener, as a click on its button runs it.
  const submit = event => {
    const form = panel.render().values.find(value => value?.strings?.[0].startsWith('<form'))
    form.values.find(value => typeof value === 'function')(event)
  }
  begin('Delete')
  globalThis.window = second
  lib.rename(name, 'Old copy')
  lib.save(name, { patch: { timeScale: .25 } })
  first.dispatchEvent(new StorageEvent('storage'))
  assert.equal(panel.editing, undefined)
  let timeScale = .25
  for (const mode of ['Delete', 'Update', 'Rename']) {
    begin(mode)
    timeScale += .125
    lib.save(name, { patch: { timeScale } }, name)
    // Confirm before the storage event reaches this tab.
    submit({ preventDefault() {}, currentTarget: { querySelector: () => ({ value: 'Other' }) } })
    assert.match(panel.message, /changed/)
    assert.deepEqual(lib.saved().map(row => [row.name, row.patch.timeScale]), [[name, timeScale], ['Old copy', .5]])
  }
  begin('Delete')
  lib.save('Another', { patch: { timeScale: .75 } })
  globalThis.window = first
  first.dispatchEvent(new StorageEvent('storage'))
  assert.equal(panel.editing.mode, 'Delete', 'an unrelated save leaves the confirmation intact')
  submit({ preventDefault() {}, currentTarget: { querySelector: () => null } })
  assert.deepEqual(lib.saved().map(row => row.name), ['Another', 'Old copy'])
})

const pressed = (list, name) => list.find(item => item.values.includes(name)).values.find(value => typeof value === 'function')
function presetTab(t) {
  stub(t, 'StorageEvent', class extends Event {})
  stub(t, 'window', new EventTarget())
  return disk(t)
}

test('a confirmation tells two presets apart by a setting that its app no longer uses', t => {
  const data = presetTab(t)
  const library = m.appLibrary('designer'), panel = new m.AppPresetManager()
  library.save('Work', library.capture(m.defaults))
  const rows = JSON.parse(data.get(library.storageKey))
  panel.renderRoot = { querySelector: () => null }
  panel.select('designer')
  const actions = panel.row(panel.items.find(row => row.saved === 'Work')).values.find(Array.isArray)
  pressed(actions, 'Delete')()
  rows[0].data.patch.waterwayEntry = 'Roman arch'
  const stored = JSON.stringify(rows)
  data.set(library.storageKey, stored)
  const form = panel.render().values.find(value => value?.strings?.[0].startsWith('<form'))
  form.values.find(value => typeof value === 'function')({ preventDefault() {}, currentTarget: { querySelector: () => null } })
  assert.match(panel.message, /changed/)
  assert.equal(data.get(library.storageKey), stored)
  assert.ok(!('waterwayEntry' in library.saved()[0].patch), 'Designer still cannot apply it')
})

test('My looks in Shroomz spares a look that another tab has just replaced', async t => {
  const data = presetTab(t)
  const library = m.appLibrary('shroomz'), name = 'Night grove'
  const look = fungi => ({ patch: { ...library.capture(m.defaults).patch, fungi } })
  library.save(name, look(5))
  const studio = new m.ShroomzStudio()
  let answer = name, typing
  Object.defineProperties(studio, {
    isConnected: { value: true }, requestUpdate: { value() {} },
    renderRoot: { value: { querySelector: () => ({ ask: async () => { typing?.(); return answer } }) } },
  })
  studio.settings = { ...m.defaults, fungi: 9 }
  studio.refreshLooks()
  const act = detail => studio.manage({ detail, stopPropagation() {} }, studio.saved.find(row => row.name === name))
  const acts = {
    remove: () => act('remove'),
    rename: () => { answer = 'Other'; return act('rename') },
    save: () => { answer = name; return studio.save() },
  }
  let fungi = 20
  const elsewhere = () => {
    const rows = JSON.parse(data.get(library.storageKey))
    rows.find(row => row.name === name).look.fungi = ++fungi
    data.set(library.storageKey, JSON.stringify(rows))
  }
  const stored = () => JSON.parse(data.get(library.storageKey)).map(row => [row.name, row.look.fungi])
  for (const [action, run] of Object.entries(acts)) {
    elsewhere()
    await run()
    assert.deepEqual(stored(), [[name, fungi]], action)
    assert.match(studio.notice, /changed/, action)
    assert.equal(studio.saved[0].look.fungi, fungi, 'the list shows what is there now')
    assert.equal(studio.temporary, false)
  }
  // It can also change while the name is being typed.
  typing = elsewhere
  for (const action of ['rename', 'save']) {
    await acts[action]()
    assert.deepEqual(stored(), [[name, fungi]], action)
    assert.match(studio.notice, /changed/, action)
  }
})

test('My looks in Shroomz saves under a name that another tab has just given up', async t => {
  const data = presetTab(t)
  const library = m.appLibrary('shroomz')
  const { patch } = library.capture(m.defaults)
  for (const told of [true, false]) {
    data.clear()
    library.save('Mine', { patch: { ...patch, fungi: 5 } })
    const studio = new m.ShroomzStudio()
    const elsewhere = () => {
      const rows = JSON.parse(data.get(library.storageKey))
      rows[0].name = 'Old'
      data.set(library.storageKey, JSON.stringify(rows))
      if (told) studio.refreshLooks()
    }
    Object.defineProperties(studio, {
      isConnected: { value: true }, requestUpdate: { value() {} },
      renderRoot: { value: { querySelector: () => ({ ask: async () => { elsewhere(); return 'Mine' } }) } },
    })
    studio.settings = { ...m.defaults, fungi: 9 }
    studio.refreshLooks()
    await studio.save()
    assert.deepEqual(library.saved().map(row => [row.name, row.patch.fungi]), [['Mine', 9], ['Old', 5]])
    assert.equal(studio.temporary, false)
  }
})

test('My looks in Shroomz never replaces a stored look that its list does not show', async t => {
  presetTab(t)
  const library = m.appLibrary('shroomz')
  library.save('Mine', { patch: { ...library.capture(m.defaults).patch, fungi: 5 } })
  const studio = new m.ShroomzStudio()
  let answer = 'Mine Classic'
  Object.defineProperties(studio, {
    isConnected: { value: true }, requestUpdate: { value() {} },
    renderRoot: { value: { querySelector: () => ({ ask: async () => answer }) } },
  })
  studio.settings = { ...m.defaults, fungi: 5 }
  studio.refreshLooks()
  // Storage is full, so the new name lasts for this session only.
  const { setItem } = localStorage
  localStorage.setItem = () => { throw Error('full') }
  await studio.manage({ detail: 'rename', stopPropagation() {} }, studio.saved[0])
  localStorage.setItem = setItem
  assert.equal(studio.temporary, true)
  studio.settings = { ...m.defaults, fungi: 9 }
  answer = 'Mine'
  await studio.save()
  assert.deepEqual(library.saved().map(row => [row.name, row.patch.fungi]), [['Mine', 5]])
  assert.deepEqual(studio.saved.map(row => [row.name, row.look.fungi]), [['Mine', 9], ['Mine Classic', 5]])
})

test('replacing one session look in Shroomz keeps the others, also when storage has room again', async t => {
  presetTab(t)
  const library = m.appLibrary('shroomz'), studio = new m.ShroomzStudio()
  let answer
  Object.defineProperties(studio, {
    isConnected: { value: true }, requestUpdate: { value() {} },
    renderRoot: { value: { querySelector: () => ({ ask: async () => answer }) } },
  })
  const unwatch = library.watch(studio.refreshLooks)
  studio.refreshLooks()
  const save = (name, fungi) => {
    answer = name
    studio.settings = { ...m.defaults, fungi }
    return studio.save()
  }
  const { setItem } = localStorage
  localStorage.setItem = () => { throw Error('full') }
  await save('Fern', 5)
  await save('Moss', 9)
  localStorage.setItem = setItem
  await save('Moss', 12)
  assert.deepEqual(studio.saved.map(row => [row.name, row.look.fungi]), [['Moss', 12], ['Fern', 5]])
  unwatch()
})

test('My looks in Shroomz still changes a look that nobody else touched', async t => {
  presetTab(t)
  const library = m.appLibrary('shroomz')
  library.save('Mine', { patch: { ...library.capture(m.defaults).patch, fungi: 5 } })
  const studio = new m.ShroomzStudio()
  let answer = 'Mine'
  Object.defineProperties(studio, {
    isConnected: { value: true }, requestUpdate: { value() {} },
    renderRoot: { value: { querySelector: () => ({ ask: async () => answer }) } },
  })
  studio.settings = { ...m.defaults, fungi: 9 }
  const unwatch = library.watch(studio.refreshLooks)
  studio.refreshLooks()
  const act = detail => studio.manage({ detail, stopPropagation() {} }, studio.saved[0])
  const names = () => library.saved().map(row => [row.name, row.patch.fungi])
  await studio.save()
  assert.deepEqual(names(), [['Mine', 9]])
  answer = 'Yours'
  await act('rename')
  assert.deepEqual(names(), [['Yours', 9]])
  await act('remove')
  assert.deepEqual(names(), [])
  await act('restore')
  assert.deepEqual(names(), [['Yours', 9]])
  assert.equal(studio.notice, undefined)
  unwatch()
})

test('a mixer strip spares a preset that was replaced behind a confirmation', async t => {
  const data = presetTab(t)
  const strip = new m.InsertLibrary('EQ', m.eqFields, () => {})
  await strip.toggle()
  const { library } = strip, patch = library.capture(m.defaults).patch
  const click = mode => {
    const view = strip.render('Master', m.defaults, () => {})
    pressed(view.values.find(value => Array.isArray(value) && value.some(item => item.values.includes(mode))), mode)()
  }
  const store = audioEqAHz => {
    const rows = JSON.parse(data.get(library.storageKey))
    rows[0].data.patch.audioEqAHz = audioEqAHz
    data.set(library.storageKey, JSON.stringify(rows))
  }
  library.save('Mine', { patch })
  let hz = 45
  for (const mode of ['Replace', 'Delete']) {
    strip.selected = strip.name = 'Mine'
    click(mode)
    store(++hz)
    click(mode)
    assert.match(strip.message, /changed/)
    assert.deepEqual(library.saved().map(row => [row.name, row.patch.audioEqAHz]), [['Mine', hz]])
    assert.equal(strip.rows[0].patch.audioEqAHz, hz, 'the list shows what is there now')
  }
  click('Replace')
  click('Replace')
  assert.equal(library.saved()[0].patch.audioEqAHz, patch.audioEqAHz)
  click('Delete')
  click('Delete')
  assert.equal(library.saved().length, 0)
  strip.close()
})

test('Donut spares a preset that was replaced behind a confirmation', t => {
  presetTab(t)
  const surfaces = m.surfaceLibrary(), scene = m.opening()
  let updates = 0
  const gallery = new m.PresetGallery(() => { updates++ }, () => {}, () => {}, surfaces)
  // Another tab writes to the same storage and tells this one with an event.
  const elsewhere = (change, told = true) => {
    const tab = globalThis.window
    globalThis.window = new EventTarget()
    change()
    globalThis.window = tab
    if (told) tab.dispatchEvent(Object.assign(new StorageEvent('storage'), { key: m.presetKey }))
  }
  const begin = mode => {
    const row = gallery.personal(scene).values.find(Array.isArray).find(item => item.values.includes('Work'))
    pressed(row.values.find(value => Array.isArray(value) && value.some(item => item.values.includes(mode))), mode)()
    assert.equal(gallery.editing.mode, mode)
  }
  const submit = () => gallery.personal(scene).values.find(value => value?.strings?.[0].startsWith('<form'))
    .values.find(value => typeof value === 'function')({ preventDefault() {}, currentTarget: { querySelector: () => ({ value: 'New' }) } })
  surfaces.save('Work', m.capture(scene))
  gallery.connect()
  let zoom = 1.5
  for (const mode of ['Delete', 'Update', 'Rename']) {
    begin(mode)
    zoom += .1
    // The event has not arrived yet.
    elsewhere(() => surfaces.save('Work', m.capture({ ...scene, zoom }), 'Work'), false)
    submit()
    assert.match(gallery.message, /changed/)
    assert.deepEqual(surfaces.list().map(row => [row.name, row.data.zoom]), [['Work', zoom]])
    assert.equal(gallery.saved[0].data.zoom, zoom)
  }
  // The other tab's storage event ends the confirmation as well.
  begin('Delete')
  const drawn = updates
  elsewhere(() => surfaces.save('Other', m.capture(scene)))
  assert.equal(gallery.editing.mode, 'Delete', 'an unrelated save leaves it alone')
  assert.equal(gallery.saved.length, 2)
  elsewhere(() => surfaces.save('Work', m.capture(scene), 'Work'))
  assert.equal(gallery.editing, undefined)
  assert.equal(updates, drawn + 2)
  begin('Rename')
  submit()
  assert.deepEqual(surfaces.list().map(row => row.name).sort(), ['New', 'Other'])
  gallery.disconnect()
})

test('blank Explorer space and a stale Delete spare a folder that the filter hides', t => {
  const input = [folder('a', ['bloom']), folder('b', ['flow'])]
  const { folders, filter, read } = explorer(t, input)
  stub(t, 'Element', class { matches() { return false } closest() { return null } })
  stub(t, 'HTMLElement', class extends Element {})
  const blank = new Element()
  const click = () => {
    folders.menu = undefined
    folders.context({ composedPath: () => [blank], preventDefault() {}, stopPropagation() {}, clientX: 0, clientY: 0 })
    return folders.menu?.at
  }
  folders.current = () => '~mine › a'
  assert.equal(click(), '~mine › a')
  filter(['flow'])
  assert.equal(click(), undefined, 'the menu would not say which folder it deletes')
  for (const action of ['remove', 'cut']) folders.command(action, '~mine › a')
  assert.deepEqual(read(), input)
  folders.command('remove', '~mine › b#flow')
  assert.deepEqual(read().map(row => row.links), [[{ key: 'bloom' }], []])
})

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { litStyles } from '../build/styles.mjs'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const consumer = process.env.WATERFALL_MUSIC_CONSUMER
const { outputFiles } = await build({
  absWorkingDir: consumer ?? process.cwd(),
  stdin: {
    resolveDir: consumer ?? resolve('examples/mixer'),
    contents: `export * from '@waterfallmusic/sdk/device-finder'
      export { MusicDeviceBrowser, MusicAddDevice } from '@waterfallmusic/sdk/device-browser'
      export { html } from 'lit'`,
  },
  alias: consumer ? {} : Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  plugins: [litStyles],
  loader: { '.svg': 'text', '.webp': 'dataurl' },
  platform: 'browser', format: 'iife', globalName: 'picker', bundle: true, write: false,
})
const code = new Script(outputFiles[0].text + '\npicker')

const folders = {
  midi: ['Pattern makers', 'Note tools', 'Monitors'],
  instrument: ['Synths', 'Drums', 'Samplers'],
  effect: ['EQ', 'Reverb', 'Delay', 'Dynamics', 'Distortion', 'Modulation', 'Filter'],
  modulator: ['Shapes'],
}
const device = (key, title, kind, folder, more = {}) =>
  ({ key, title, kind, folder, help: '', tags: [], scope: 'track', ...more })
const strip = (title, folder, tags = []) => device('strip:' + title, title, 'effect', folder, { tags })
// About as many rows as the full catalog, in all four kinds.
function fixture() {
  const rows = [
    device('chain:pulseforge', 'Pulse Forge', 'instrument', 'Drums', { tags: ['Drums', 'Generator'], help: 'Six dividers drive a percussion rack.' }),
    device('chain:orbitloom', 'Orbit Loom', 'midi', 'Pattern makers', { tags: ['Generator', 'Melody'], help: 'Weaves a pulse from two orbits.' }),
    device('song:cavern', 'Cavern Clubhouse', 'effect', 'Reverb', { tags: ['Space'], help: 'A room under the falls.', scope: 'song' }),
    device('wf33', 'WF-33', 'instrument', 'Synths', { tags: ['Bass'], help: 'One oscillator and a filter.' }),
    device('chain:equinox', 'Equinox', 'midi', 'Note tools', { help: 'Balances an equal reverb, delay and compressor.' }),
    device('chain:echoes', 'Delay lines', 'midi', 'Note tools'),
    device('chain:tidegate', 'Tide Gate', 'midi', 'Note tools', { tags: ['Dynamics', 'Reverb', 'Delay'] }),
    strip('MISTBANK', 'Reverb', ['Diffusion']), strip('Peak limiter', 'Dynamics'), strip('Gate', 'Dynamics'),
    strip('Channel 76', 'EQ', ['Vintage']), strip('SPACEDUB', 'Delay', ['Tape']), strip('RIPTIDE', 'Distortion'),
    strip('Glue compressor', 'Dynamics'), strip('Vari-tube', 'Dynamics', ['Compressor']), strip('Dotted echo', 'Delay'),
    strip('Reverb', 'Reverb'), strip('Equalizer', 'EQ'), strip('EQ+', 'EQ'), strip('Overdrive', 'Distortion'),
    strip('ROT0R', 'Modulation', ['Rotary']), strip('Comb filter', 'Filter'),
  ]
  const kinds = Object.keys(folders)
  while (rows.length < 250) {
    const i = rows.length
    const kind = kinds[i % 4]
    rows.push(device('row:' + i, 'Unit ' + i, kind, folders[kind][(i >> 2) % folders[kind].length], { tags: i % 5 ? [] : ['Texture'] }))
  }
  return rows
}

function page(t, setup = () => {}) {
  const dom = new JSDOM('<!doctype html><main></main>', { runScripts: 'outside-only', url: 'https://music.test/', pretendToBeVisual: true })
  const { window } = dom
  t.after(() => window.close())
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  setup(window)
  return { window, api: code.runInContext(dom.getInternalVMContext()) }
}
async function mount(t, props = {}, setup) {
  const { window, api } = page(t, setup)
  const view = window.document.createElement('music-device-browser')
  Object.assign(view, { entries: fixture(), target: 'CH 01 · Bass', ...props })
  const added = []
  view.addEventListener('add-device', e => added.push({ ...e.detail }))
  window.document.querySelector('main').append(view)
  await view.updateComplete
  const root = view.shadowRoot
  const find = selector => root.querySelector(selector)
  const settle = async (ms = 0) => {
    await new Promise(done => setTimeout(done, ms))
    await view.updateComplete
  }
  const key = async (target, name, init = {}) => {
    const event = new window.KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    await view.updateComplete
    return event
  }
  const type = async text => {
    find('input').value = text
    find('input').dispatchEvent(new window.Event('input', { bubbles: true }))
    await view.updateComplete
  }
  const tree = find('tree-view')
  const places = () => [...tree.nodes].flatMap(node => [node, ...(node.children ?? [])]).map(({ id, count }) => [id, count])
  return {
    window, api, view, root, find, settle, key, type, added, tree, places,
    rows: () => [...root.querySelectorAll('[role=option]')].map(row => row.dataset.key),
    active: () => find('[role=option][aria-selected=true]')?.dataset.key,
    status: () => find('[role=status]').textContent,
    choose: async id => {
      tree.dispatchEvent(new window.CustomEvent('choose-node', { detail: id, bubbles: true, composed: true }))
      await settle()
    },
  }
}

test('search ranks titles, reads every field and forgives a slip', t => {
  const { api } = page(t)
  const index = api.indexDevices(fixture())
  const none = { favorites: new Set(), recent: [] }
  const look = (query, tags = [], place = 'all') => api.findDevices(index, { query, tags: new Set(tags), place }, none)
  const keys = (...args) => Array.from(look(...args).rows, row => row.key)

  // The title comes before the same word in the help of an earlier device.
  assert.deepEqual(keys('pulse'), ['chain:pulseforge', 'chain:orbitloom'])
  assert.deepEqual(keys('wf33'), ['wf33'])
  assert.deepEqual(keys('melody'), ['chain:orbitloom'])
  assert.deepEqual(keys('dividers'), ['chain:pulseforge'])
  assert.ok(keys('reverb').includes('song:cavern'))
  assert.deepEqual(keys('forge pulse'), ['chain:pulseforge'])

  for (const slip of ['pulze', 'puse', 'pluse', 'pullse', 'cavren', 'clubhuose']) {
    const found = look(slip)
    assert.ok(found.near, slip)
    assert.equal(found.rows.length, 1, slip)
  }
  assert.equal(look('pulse').near, false)
  assert.equal(api.nearly('wf4', 'wf33'), false, 'a short word has to be right')
  assert.deepEqual(keys('qqqqqq'), [])

  // Tags, folders and words narrow together, and the counts follow.
  assert.deepEqual(keys('', ['Generator']), ['chain:orbitloom', 'chain:pulseforge'])
  assert.deepEqual(keys('', ['Generator', 'Drums']), ['chain:pulseforge'])
  assert.deepEqual(keys('pulse', ['Generator'], 'midi/Pattern makers'), ['chain:orbitloom'])
  const { counts, tags } = look('pulse')
  assert.equal(counts.get('all'), 2)
  assert.equal(counts.get('instrument/Drums'), 1)
  assert.equal(counts.get('effect'), undefined)
  assert.equal(tags.get('Melody'), 1)
  assert.equal(tags.get('Space'), undefined)

  // An empty result leads back with the least that has to go.
  const out = (query, tagNames, place) => api.wayOut(index, { query, tags: new Set(tagNames), place }, none)?.label
  assert.equal(out('pulse', [], 'effect'), 'Show 2 in all devices')
  assert.equal(out('pulse', ['Space'], 'all'), 'Show 2 without tags')
  assert.equal(out('qqqqqq', ['Space'], 'effect'), 'Show all 250')
  assert.equal(api.wayOut([], { query: '', tags: new Set(), place: 'all' }, none), undefined)
})

test('everyday names put the right effects first', t => {
  const { api } = page(t)
  const index = api.indexDevices(fixture())
  const find = query => Array.from(
    api.findDevices(index, { query, tags: new Set(), place: 'all' }, { favorites: new Set(), recent: [] }).rows, row => row.title)
  const folder = name => fixture().filter(row => row.folder === name).map(row => row.title)
  const starts = (query, expected) => assert.deepEqual(find(query).slice(0, expected.length), expected, query)
  // Then the rest of the folder, before a title or help that only mentions it.
  const holds = (query, name) => assert.deepEqual(find(query).slice(0, folder(name).length).sort(), folder(name).sort(), query)

  starts('eq', ['EQ+', 'Equalizer', 'Channel 76'])
  starts('equalizer', ['Equalizer'])
  starts('reverb', ['Reverb'])
  starts('verb', ['Reverb'])
  starts('compressor', ['Glue compressor', 'Vari-tube', 'Peak limiter', 'Gate'])
  for (const [query, name] of [['eq', 'EQ'], ['eqs', 'EQ'], ['equalizer', 'EQ'], ['reverb', 'Reverb'], ['verb', 'Reverb'], ['verbs', 'Reverb'],
    ['delay', 'Delay'], ['delays', 'Delay'], ['echo', 'Delay'], ['compressor', 'Dynamics'], ['fuzz', 'Distortion'], ['chorus', 'Modulation']]) holds(query, name)
  const delay = find('delay')
  assert.ok(delay.indexOf('Delay lines') >= folder('Delay').length)
  assert.equal(find('compressor').at(-1), 'Equinox', 'help comes last')
  const plural = api.indexDevices([
    device('a', 'Rock Echo', 'midi', 'Note tools'), device('b', 'SPACEDUB', 'effect', 'Delays and echoes')])
  for (const query of ['echo', 'echoes', 'delay'])
    assert.equal(api.findDevices(plural, { query, tags: new Set(), place: 'all' }, { favorites: new Set(), recent: [] }).rows[0].key, 'b', query)
  // A letter on its way to a folder's name still looks at titles.
  assert.equal(find('e')[0], 'Equinox')
})

test('a strip that takes only effects shows their folders and nothing else', async t => {
  const { places, status, type, rows, view, settle } = await mount(t, { kinds: ['effect'] })
  const effects = fixture().filter(row => row.kind === 'effect')
  assert.deepEqual(places().map(([id]) => id).sort(), ['all', ...folders.effect.map(name => 'effect/' + name)].sort())
  assert.equal(status(), effects.length + ' devices')
  await type('pulse')
  assert.deepEqual(rows(), [])
  await type('')
  view.kinds = ['effect', 'modulator']
  await settle()
  assert.ok(places().some(([id]) => id === 'modulator'))
})

test('the tree holds the kinds and folders of the catalog and nothing else', async t => {
  const { places, tree, rows, choose, status, find, root } = await mount(t)
  const ids = places().map(([id]) => id)
  // One folder would only repeat its kind, so Modulators has none.
  assert.deepEqual(ids.filter(id => !id.includes('/')), ['all', ...Object.keys(folders)])
  assert.deepEqual(ids.filter(id => id.includes('/')).sort(), Object.entries(folders)
    .flatMap(([kind, names]) => names.length > 1 ? names.map(name => kind + '/' + name) : []).sort())
  assert.equal(tree.label, 'Device folders')
  assert.equal(status(), '250 devices')
  assert.equal(rows().length, 250)
  await choose('effect/Reverb')
  assert.equal(status(), rows().length + ' devices in Reverb')
  assert.ok(rows().includes('song:cavern'))
  assert.equal(root.activeElement, find('[role=listbox]'))
  assert.equal(find('[role=listbox]').getAttribute('aria-label'), 'Reverb')
})

test('the keyboard finds, walks and adds without reaching the song', async t => {
  const { window, view, find, key, type, active, added, rows, root } = await mount(t, { present: new Set(['chain:orbitloom']) })
  const leaked = []
  window.addEventListener('keydown', e => leaked.push(e.key))
  let dismissed = 0
  let above = 0
  view.addEventListener('dismiss', () => dismissed++)
  window.document.addEventListener('dismiss', () => above++)
  view.focus()
  const search = find('input')
  assert.equal(root.activeElement, search)
  // The first device that can be added, not the one the track has.
  assert.equal(rows()[0], 'chain:orbitloom')
  assert.equal(active(), rows()[1])

  await type('pulse')
  assert.equal(active(), 'chain:pulseforge')
  await key(search, 'ArrowDown')
  assert.equal(active(), 'chain:orbitloom')
  assert.equal(search.getAttribute('aria-activedescendant'), find('[aria-selected=true]').id)
  await key(search, 'Enter')
  assert.deepEqual(added, [], 'the track already has it')
  await key(search, 'ArrowUp')
  await key(search, 'Enter', { repeat: true })
  assert.deepEqual(added, [], 'a held key does not add')
  await key(search, 'Enter')
  assert.deepEqual(added, [{ key: 'chain:pulseforge' }])

  const list = find('[role=listbox]')
  list.focus()
  await key(list, 's')
  assert.equal(root.activeElement, search, 'a letter goes to the search')
  list.focus()
  await key(list, 'End')
  assert.equal(active(), rows().at(-1))
  await key(list, ' ')
  const closing = await key(list, 'Escape')
  assert.ok(closing.defaultPrevented)
  assert.equal(dismissed, 1)
  assert.equal(above, 0, 'a window around the picker closes on dismiss')
  assert.deepEqual(leaked, [])
})

test('only the highlighted row is drawn, once it settles', async t => {
  const drawn = []
  const asked = []
  const { api, view, find, key, settle } = await mount(t)
  view.preview = id => {
    drawn.push(id)
    return api.html`<p>${id}</p>`
  }
  view.programs = id => {
    asked.push(id)
    return [{ id: 'a', name: 'Low <b>', bank: 'Factory' }, { id: 'b', name: 'Mine', bank: 'User' }]
  }
  const list = find('[role=listbox]')
  for (let i = 0; i < 6; i++) await key(list, 'ArrowDown')
  assert.deepEqual(drawn, [])
  await settle(140)
  const row = find('[aria-selected=true]').dataset.key
  assert.deepEqual(drawn, [row])
  assert.deepEqual(asked, [row])
  const face = find('app-preview')
  assert.ok(face.passive)
  assert.equal(face.getAttribute('aria-hidden'), 'true')
  // A playing song redraws its owner with the same rows and new callbacks.
  view.entries = [...view.entries]
  view.present = new Set(view.present)
  view.preview = () => assert.fail('drawn again')
  assert.equal(view.isUpdatePending, false)
  assert.deepEqual([...find('select').options].map(o => o.textContent), ['Default', 'Low <b>', 'Mine'])
  assert.deepEqual([...find('select').querySelectorAll('optgroup')].map(o => o.label), ['Factory', 'User'])
})

test('a preset goes with the device, and a song device says that it moves', async t => {
  const { window, find, type, settle, added } = await mount(t, {
    programs: () => [{ id: 'b', name: 'Mine', bank: 'User' }],
    elsewhere: new Map([['song:cavern', 'CH 03 · Pads']]),
  })
  await type('cavern')
  await settle(140)
  assert.equal(find('.moves').textContent, 'In use on CH 03 · Pads. Adding it moves it here.')
  assert.equal(find('.add').textContent.trim(), 'Move to CH 01 · Bass')
  const select = find('select')
  select.value = 'b'
  select.dispatchEvent(new window.Event('change', { bubbles: true }))
  await settle()
  find('.add').click()
  assert.deepEqual(added, [{ key: 'song:cavern', program: 'b' }])
})

test('a preset that the search finds is named in the row, chosen and added', async t => {
  const { find, type, settle, key, added, rows } = await mount(t, {
    programs: () => ['Default', 'Vapor', 'Chimes'].map(name => ({ id: 'factory:' + name, name, bank: 'Factory' })),
  })
  const about = () => find('[role=option][aria-selected=true] small').textContent
  const chosen = () => find('select').selectedOptions[0].textContent
  // The tags of the presets come from preset-tags.ts.
  await type('bells pluck')
  assert.deepEqual(rows(), ['wf33'])
  assert.equal(about(), 'Chimes')
  await settle(140)
  assert.equal(chosen(), 'Chimes')
  await key(find('input'), 'Enter')
  // The next search on the same device asks for another preset, or for none.
  await type('slow voice')
  assert.equal(about(), 'Vapor')
  assert.equal(chosen(), 'Vapor')
  await type('wf33')
  assert.equal(about(), 'Synths')
  assert.equal(chosen(), 'Default')
  await key(find('input'), 'Enter')
  assert.deepEqual(added, [{ key: 'wf33', program: 'factory:Chimes' }, { key: 'wf33' }])
})

test('the story stands between the text and the picture, and only where there is one', async t => {
  const story = 'The river asked for its note back. <b>We gave it two.</b>'
  const entries = fixture().map(row => row.key === 'song:cavern' ? { ...row, story } : row)
  const { api, view, find, type, settle } = await mount(t, { entries })
  view.preview = id => api.html`<p>${id}</p>`
  await type('cavern')
  await settle(140)
  assert.equal(find('.lore').textContent, story)
  assert.equal(find('.words').lastElementChild, find('.lore'), 'after the tags, the help and the note about moving')
  // The words scroll. The picture and the Add key are outside them, so a long
  // story cannot push either out of sight.
  assert.equal(find('.words').nextElementSibling, find('.face'))
  assert.ok(!find('.words').contains(find('.add')))
  await type('orbit')
  assert.equal(find('.lore'), null)
})

test('tags combine, never lead nowhere, and one press clears them', async t => {
  const { root, find, settle, rows, status, choose, key, added } = await mount(t)
  const tag = name => [...root.querySelectorAll('.tags button')].find(b => b.value === name)
  assert.equal(root.querySelectorAll('.tags button[tabindex="0"]').length, 1)
  tag('Generator').click()
  await settle()
  assert.deepEqual(rows(), ['chain:orbitloom', 'chain:pulseforge'])
  assert.equal(tag('Space').disabled, true)
  await choose('effect')
  assert.equal(status(), '0 devices in Audio effects')
  assert.equal(find('.out').textContent, 'Show 2 in all devices')
  await key(find('input'), 'Enter')
  assert.equal(rows().length, 2)
  assert.deepEqual(added, [], 'that press only shows them')
  await choose('effect')
  find('.out').click()
  await settle()
  assert.equal(rows().length, 2)
  find('.clear').click()
  await settle()
  assert.equal(rows().length, 250)
  assert.equal(find('.clear'), null)
})

test('favorites and recent appear with their first device and are kept', async t => {
  const stored = 'waterfallmusic.picker.v1'
  const { window, find, type, settle, places, choose, rows, added } = await mount(t, {}, window =>
    window.localStorage.setItem(stored, '{"favorites":7,"recent":["gone",3]}'))
  assert.ok(!places().some(([id]) => id === 'favorites' || id === 'recent'), 'neither has a device yet')
  await type('orbit')
  find('.star').click()
  await settle()
  await type('pulse forge')
  find('.add').click()
  await settle()
  assert.equal(added.length, 1)
  await type('')
  assert.deepEqual(places().slice(0, 3), [['all', 250], ['favorites', 1], ['recent', 1]])
  assert.deepEqual(JSON.parse(window.localStorage.getItem(stored)), { favorites: ['chain:orbitloom'], recent: ['chain:pulseforge', 'gone'] })
  await choose('favorites')
  assert.deepEqual(rows(), ['chain:orbitloom'])
  find('.star').click()
  await settle()
  assert.equal(rows().length, 250, 'an empty list gives way to all devices')
})

test('the picker works with storage that throws or holds junk', async t => {
  for (const setup of [
    window => Object.defineProperty(window, 'localStorage', { get() { throw Error('denied') } }),
    window => window.localStorage.setItem('waterfallmusic.picker.v1', '{broken'),
    window => { window.Storage.prototype.setItem = () => { throw Error('full') } },
  ]) {
    const { find, type, settle, places, rows } = await mount(t, {}, setup)
    assert.equal(rows().length, 250)
    for (const name of ['orbit', 'wf33']) {
      await type(name)
      find('.star').click()
      await settle()
    }
    assert.ok(places().some(([id]) => id === 'favorites'))
    await type('')
    assert.equal(places().find(([id]) => id === 'favorites')[1], 2)
  }
})

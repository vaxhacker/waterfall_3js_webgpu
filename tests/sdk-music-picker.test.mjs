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
  window.CSS = { escape: text => text.replace(/[^\w-]/g, '\\$&') }
  window.Element.prototype.scrollIntoView ??= () => {}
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
  // The picker is made of parts, each with a shadow root of its own.
  const parts = (from = root) => [from, ...[...from.querySelectorAll('*')].flatMap(el => el.shadowRoot ? parts(el.shadowRoot) : [])]
  const all = selector => parts().flatMap(part => [...part.querySelectorAll(selector)])
  const find = selector => all(selector)[0]
  const focused = (from = root) => from.activeElement?.shadowRoot?.activeElement ? focused(from.activeElement.shadowRoot) : from.activeElement
  const tree = () => find('tree-view')
  const settle = async (ms = 0) => {
    await new Promise(done => setTimeout(done, ms))
    await view.updateComplete
    // A part can draw another one.
    for (let depth = 0; depth < 3; depth++) for (const el of all('*')) await el.updateComplete
  }
  const key = async (target, name, init = {}) => {
    const event = new window.KeyboardEvent('keydown', { key: name, bubbles: true, composed: true, cancelable: true, ...init })
    target.dispatchEvent(event)
    await settle()
    return event
  }
  const type = async text => {
    find('input').value = text
    find('input').dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
    await settle()
  }
  const branches = (nodes = tree()?.nodes ?? []) => nodes.flatMap(node => node.children ? [node, ...branches(node.children)] : [])
  const leaves = (nodes = tree()?.nodes ?? []) => nodes.flatMap(node => node.children ? leaves(node.children) : [node])
  await settle()
  return {
    window, api, view, find, all, focused, settle, key, type, added, tree,
    places: () => Array.from(branches(), ({ id, count }) => [id, count]),
    rows: () => Array.from(leaves(), ({ id }) => id),
    row: id => tree().shadowRoot.querySelector(`[role=treeitem][data-id="${id}"]`),
    active: () => tree()?.selected,
    status: () => find('[role=status]').textContent,
    preset: name => all('.choice').find(b => b.querySelector('span').textContent === name),
  }
}

test('search ranks titles, reads every field and forgives a slip', t => {
  const { api } = page(t)
  const index = api.indexDevices(fixture())
  const none = { favorites: new Set() }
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
  assert.equal(api.nearly('wf3', 'wf33'), true)
  assert.equal(api.nearly('plse', 'pulseforge'), true, 'an inserted letter at the prefix limit')
  assert.equal(api.nearly('plsefrge', 'pulseforgeplus'), true, 'a long word permits two insertions')
  assert.equal(api.nearly('pulsexy', 'pulse'), false, 'too many extra letters')
  assert.equal(api.nearly('pulsedxy', 'pulsed'), true, 'two extra letters at the length limit')
  assert.deepEqual(keys('qqqqqq'), [])

  // Tags, folders and words narrow together, and the tags count what is left.
  assert.deepEqual(keys('', ['Generator']), ['chain:orbitloom', 'chain:pulseforge'])
  assert.deepEqual(keys('', ['Generator', 'Drums']), ['chain:pulseforge'])
  assert.deepEqual(keys('pulse', ['Generator'], 'midi/Pattern makers'), ['chain:orbitloom'])
  const { tags } = look('pulse')
  assert.equal(tags.get('Melody'), 1)
  assert.equal(tags.get('Space'), undefined)
})

test('everyday names put the right effects first', t => {
  const { api } = page(t)
  const index = api.indexDevices(fixture())
  const find = query => Array.from(
    api.findDevices(index, { query, tags: new Set(), place: 'all' }, { favorites: new Set() }).rows, row => row.title)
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
    assert.equal(api.findDevices(plural, { query, tags: new Set(), place: 'all' }, { favorites: new Set() }).rows[0].key, 'b', query)
  // A letter on its way to a folder's name still looks at titles.
  assert.equal(find('e')[0], 'Equinox')
})

test('a strip that takes only effects shows their folders and nothing else', async t => {
  const { places, status, type, rows, view, settle } = await mount(t, { kinds: ['effect'] })
  const effects = fixture().filter(row => row.kind === 'effect')
  assert.deepEqual(places().map(([id]) => id).sort(), folders.effect.map(name => 'effect/' + name).sort())
  assert.equal(status(), effects.length + ' devices')
  await type('pulse')
  assert.deepEqual(rows(), [])
  await type('')
  view.kinds = ['effect', 'modulator']
  await settle()
  assert.ok(places().some(([id]) => id === 'modulator'))
})

test('one tree holds every device under its kind and folder', async t => {
  const { places, tree, rows, row, status, active, settle } = await mount(t)
  const ids = places().map(([id]) => id)
  // One folder would only repeat its kind, so Modulators has none.
  assert.deepEqual(ids.filter(id => !id.includes('/')), Object.keys(folders))
  assert.deepEqual(ids.filter(id => id.includes('/')).sort(), Object.entries(folders)
    .flatMap(([kind, names]) => names.length > 1 ? names.map(name => kind + '/' + name) : []).sort())
  assert.equal(tree().label, 'Devices')
  assert.equal(status(), '250 devices')
  assert.deepEqual([...rows()].sort(), fixture().map(({ key }) => key).sort())
  // The first device is selected and its folder open. The rest is folded.
  assert.equal(active(), rows()[0])
  assert.ok(row(rows()[0]))
  assert.equal(row('song:cavern'), null)
  row('effect/Reverb').querySelector('.row').click()
  await settle()
  assert.ok(row('song:cavern'))
  assert.equal(active(), rows()[0], 'a folder opens and leaves the choice alone')
  row('effect/Reverb').querySelector('.row').click()
  await settle()
  assert.equal(row('song:cavern'), null)
})

test('a search opens what it finds and starts from its best answer', async t => {
  const { type, tree, places, active, rows, row } = await mount(t)
  await type('reverb')
  assert.equal(active(), rows()[0])
  assert.equal(places()[0][0], 'effect/Reverb', 'the folder of the best answer comes first')
  assert.ok(rows().every(id => tree().expanded.size && row(id)))
  assert.equal(tree().nodes[0].note, 'Audio effects')
})

test('browsing search results and changing track state skip the catalog search', async t => {
  let reads = 0
  // Count tag reads on an unselected result. Only the search needs those tags.
  const watch = { ...strip('Meter', 'Dynamics'), help: 'Pulse', get tags() { reads++; return ['Meter'] } }
  const { find, view, type, active, key, settle, rows } = await mount(t, {
    entries: [...fixture(), watch],
  })
  await type('pulse')
  const chips = find('tag-chips')
  assert.equal(chips.counts.get('Meter'), 1)
  reads = 0
  await key(find('input'), 'ArrowDown')
  assert.equal(active(), 'chain:orbitloom')
  await key(find('input'), 'ArrowUp')
  assert.equal(active(), 'chain:pulseforge')
  view.present = new Set([active()])
  await settle(140)
  assert.ok(find('.add').disabled)
  assert.equal(reads, 0)
  await type('meter')
  assert.deepEqual(rows(), [watch.key])
  view.entries = fixture()
  await settle()
  assert.deepEqual(rows(), [])
})

test('arrow keys and a settled picture reuse the device tree until the track changes', async t => {
  let checks = 0
  const { find, view, tree, key, settle, row, type, active } = await mount(t, {
    fit() { checks++ },
  })
  const nodes = tree().nodes
  checks = 0
  await key(find('input'), 'ArrowDown')
  await key(find('input'), 'ArrowUp')
  await settle(140)
  assert.equal(tree().nodes, nodes)
  assert.ok(checks < 10, 'two steps should only check the selected rows, got ' + checks)
  const selected = active()
  view.fit = id => id === selected ? { state: 'blocked', reason: 'Unavailable' } : undefined
  await settle()
  assert.equal(row(selected).getAttribute('aria-disabled'), 'true')
  assert.equal(find('.add').title, 'Unavailable')
  await type('pulse')
  const results = tree().nodes
  row('midi/Pattern makers').querySelector('.row').click()
  await settle()
  assert.equal(row('chain:orbitloom'), null)
  await key(find('input'), 'ArrowDown')
  assert.equal(tree().nodes, results)
  assert.equal(active(), 'chain:orbitloom')
  assert.equal(row(active()).getAttribute('aria-selected'), 'true', 'navigation reopens a folded result')
})

test('the keyboard finds, walks and adds without reaching the song', async t => {
  const { window, view, find, key, type, active, added, rows, row, focused, tree, settle } = await mount(t, { present: new Set(['chain:orbitloom']) })
  const leaked = []
  window.addEventListener('keydown', e => leaked.push(e.key))
  let dismissed = 0
  let above = 0
  view.addEventListener('dismiss', () => dismissed++)
  window.document.addEventListener('dismiss', () => above++)
  view.focus()
  const search = find('input')
  assert.equal(focused(), search)
  // The first device that can be added, not the one the track has.
  assert.equal(rows()[0], 'chain:orbitloom')
  assert.equal(active(), rows()[1])

  await type('pulse')
  assert.equal(active(), 'chain:pulseforge')
  await key(search, 'ArrowDown')
  assert.equal(active(), 'chain:orbitloom')
  assert.equal(find('.said').textContent, 'Orbit Loom, On this track')
  await key(search, 'Enter')
  assert.deepEqual(added, [], 'the track already has it')
  await key(search, 'ArrowUp')
  await key(search, 'Enter', { repeat: true })
  assert.deepEqual(added, [], 'a held key does not add')
  await key(search, 'Enter')
  assert.deepEqual(added, [{ key: 'chain:pulseforge' }])

  await type('')
  const first = row(active())
  first.focus()
  await key(first, 's')
  assert.equal(focused(), search, 'a letter goes to the search')
  row(active()).focus()
  const next = rows()[rows().indexOf(active()) + 1]
  await key(row(active()), 'ArrowDown')
  await settle()
  assert.equal(active(), next, 'the choice follows the focus in the tree')
  assert.equal(tree().shadowRoot.activeElement.dataset.id, next)
  await key(row(active()), 'Enter')
  assert.deepEqual(added.at(-1), { key: next })
  const closing = await key(row(active()), 'Escape')
  assert.ok(closing.defaultPrevented)
  assert.equal(dismissed, 1)
  assert.equal(above, 0, 'a window around the picker closes on dismiss')
  assert.deepEqual(leaked, [])
})

test('only the selected device is drawn, once it settles', async t => {
  const drawn = []
  const asked = []
  const { api, view, find, all, key, settle, active } = await mount(t)
  view.preview = (id, program) => {
    drawn.push(program ? id + ' ' + program : id)
    return api.html`<p>${id}</p>`
  }
  view.programs = id => {
    asked.push(id)
    return [{ id: 'a', name: 'Low <b>', bank: 'Factory' }, { id: 'b', name: 'Mine', bank: 'User' }]
  }
  for (let i = 0; i < 6; i++) await key(find('input'), 'ArrowDown')
  assert.deepEqual(drawn, [])
  await settle(140)
  assert.deepEqual(drawn, [active()])
  assert.ok(asked.includes(active()))
  const face = find('app-preview')
  assert.ok(face.passive)
  assert.equal(face.getAttribute('aria-hidden'), 'true')
  find('.choice[value=b]').click()
  await settle()
  assert.deepEqual(drawn, [active(), active() + ' b'], 'and again with the preset')
  // A playing song redraws its owner with the same rows and new callbacks.
  view.entries = [...view.entries]
  view.present = new Set(view.present)
  view.preview = () => assert.fail('drawn again')
  assert.equal(view.isUpdatePending, false)
  assert.equal(find('h4').textContent, 'Presets')
  assert.deepEqual(all('.choices').map(g => [g.getAttribute('aria-label'), ...[...g.querySelectorAll('button span')].map(b => b.textContent)]),
    [['Factory presets', 'Low <b>'], ['User presets', 'Mine']])
})

test('a preset goes with the device, and a song device says that it moves', async t => {
  const { find, all, type, settle, preset, added, tree, row } = await mount(t, {
    programs: () => [{ id: 'b', name: 'Mine', bank: 'User' }],
    elsewhere: new Map([['song:cavern', 'CH 03 · Pads']]),
  })
  await type('cavern')
  await settle(140)
  assert.equal(tree().shadowRoot.getElementById(row('song:cavern').getAttribute('aria-describedby')).textContent, 'CH 03 · Pads')
  assert.equal(find('.add').textContent.trim(), 'Move Cavern Clubhouse to CH 01 · Bass')
  assert.deepEqual(all('article p').map(p => p.textContent), ['A room under the falls.', 'Space'], 'no note about it')
  preset('Mine').click()
  await settle()
  assert.equal(preset('Mine').getAttribute('aria-pressed'), 'true')
  assert.equal(find('.add').textContent.trim(), 'Move Cavern Clubhouse to CH 01 · Bass with Mine')
  preset('Mine').click()
  await settle()
  assert.equal(preset('Mine').getAttribute('aria-pressed'), 'false', 'a second press goes back to the plain device')
  preset('Mine').click()
  await settle()
  find('.add').click()
  assert.deepEqual(added, [{ key: 'song:cavern', program: 'b' }])
})

const drift = device('chain:driftbank', 'Drift Bank', 'instrument', 'Synths')
const bank = ['Glass inlet', 'Suspended rain'].map((name, i) => ({ id: 'f' + i, name, bank: 'Factory' }))
  .concat([{ id: 'u0', name: 'Mine', bank: 'User' }])
// Facts of its own, so a device can change without a change here.
const facts = (key, { name, bank } = {}) => key !== drift.key || bank === 'User' ? undefined
  : [name === 'Suspended rain' ? 'playsItself' : 'needsNotes', 'makesSound']
const labels = el => [...el.shadowRoot.querySelectorAll('li')].map(li => li.textContent.trim())

test('icons say what a device needs, and follow the preset', async t => {
  const { find, all, type, settle, row, preset, tree } = await mount(t, { entries: [drift, ...fixture()], facts, programs: key => key === drift.key ? bank : [] })
  await type('drift bank')
  await settle(140)
  const icons = () => find('article music-device-facts')
  const shown = () => labels(icons())
  assert.deepEqual(shown(), ['Needs notes', 'Makes sound'])
  // The names are for tooltips and screen readers. A list can ask for them.
  assert.deepEqual([...icons().shadowRoot.querySelectorAll('li')].map(li => li.title), shown())
  assert.equal(icons().words, false)
  icons().words = true
  await settle()
  assert.ok(icons().hasAttribute('words') && !icons().shadowRoot.querySelector('li[title]'))
  icons().words = false
  // The row has the icon, and its name for whoever cannot see it.
  const item = row(drift.key)
  assert.ok(item.querySelector('.row > svg path'))
  const more = tree().shadowRoot.getElementById(item.getAttribute('aria-describedby'))
  assert.deepEqual(labels(more.querySelector('music-device-facts')), ['Needs notes'])
  // Only the preset that differs is marked.
  assert.deepEqual(all('.choice').map(b => [b.textContent.trim(), !!b.querySelector('svg')]),
    [['Glass inlet', false], ['Suspended rain', true], ['Mine', false]])
  const mark = preset('Suspended rain').querySelector('[role=img]')
  assert.deepEqual([mark.getAttribute('aria-label'), mark.title], ['Plays by itself', 'Plays by itself'])
  preset('Suspended rain').click()
  await settle()
  assert.deepEqual(shown(), ['Plays by itself', 'Makes sound'])
  preset('Glass inlet').click()
  await settle()
  assert.deepEqual(shown(), ['Needs notes', 'Makes sound'])
  // Nothing is claimed about a preset of your own. The row keeps its place.
  preset('Mine').click()
  await settle()
  assert.deepEqual(shown(), [])
  for (const svg of all('svg')) assert.equal(svg.getAttribute('aria-hidden'), 'true')
})

test('one Tab stop and the arrows reach every preset', async t => {
  const { find, all, focused, key, type, settle, preset } = await mount(t, { entries: [drift, ...fixture()], facts, programs: () => bank })
  await type('drift bank')
  await settle(140)
  const stops = () => all('.choice').filter(b => b.tabIndex === 0).map(b => b.value)
  assert.deepEqual(stops(), ['f0'])
  preset('Glass inlet').focus()
  await key(focused(), 'ArrowRight')
  assert.equal(focused(), preset('Suspended rain'))
  assert.deepEqual(stops(), ['f1'])
  assert.equal(preset('Suspended rain').getAttribute('aria-pressed'), 'false', 'the arrows only move')
  await key(focused(), 'End')
  assert.equal(focused(), preset('Mine'))
  await key(focused(), 'ArrowRight')
  assert.equal(focused(), preset('Glass inlet'))
  assert.equal(find('.choices').getAttribute('aria-label'), 'Factory presets')
})

test('choosing another preset during a pending preview draws the final choice once', async t => {
  const draws = []
  const { type, settle, preset, view, window } = await mount(t, {
    entries: [drift],
    programs: () => bank,
    preview: (key, id) => { draws.push(id) },
  })
  await settle(300)
  draws.length = 0
  await type('suspended rain')
  assert.equal(view.program, 'f1')
  preset('Glass inlet').click()
  await settle(160)
  assert.deepEqual(draws, ['f0'])
  await type('suspended rain ')
  view.remove()
  await settle(160)
  assert.deepEqual(draws, ['f0'])
  window.document.querySelector('main').append(view)
  await settle(160)
  assert.deepEqual(draws, ['f0', 'f1'])
})

test('indexing preset names keeps an unfiltered tree and later finds the right preset', async t => {
  const reads = []
  const { tree, find, type, view, settle } = await mount(t, {
    entries: [drift],
    names: id => { reads.push(id); return bank },
  })
  const nodes = tree().nodes
  const counts = find('tag-chips').counts
  await settle(350)
  assert.deepEqual(reads, [drift.key])
  assert.ok(tree().nodes === nodes)
  assert.ok(find('tag-chips').counts === counts)
  await type('suspended rain')
  assert.equal(view.program, 'f1')
})

test('Add rechecks a User preset deleted after search indexed it', async t => {
  let saved = [{ id: 'user:Tide pool', name: 'Tide pool', bank: 'User' }]
  const { view, type, settle, find, added } = await mount(t, {
    entries: [drift],
    programs: () => saved,
  })
  await settle(350)
  await type('tide pool')
  assert.equal(view.program, 'user:Tide pool')
  find('.add').click()
  saved = []
  find('.add').click()
  assert.deepEqual(added, [{ key: drift.key, program: 'user:Tide pool' }, { key: drift.key }])
})

test('a preset found after its device is already selected still goes with it', async t => {
  const { type, settle, find, added, active } = await mount(t, {
    entries: [{ ...drift, help: 'Made for suspended rain.' }],
    programs: () => bank,
  })
  await type('suspended rain')
  assert.equal(active(), drift.key)
  await settle(350)
  find('.add').click()
  assert.deepEqual(added, [{ key: drift.key, program: 'f1' }])
})

test('taking out the picker pauses its bank reads and putting it back resumes them', async t => {
  const { window } = page(t)
  const view = window.document.createElement('music-device-browser')
  const read = []
  Object.assign(view, { entries: [drift], names: key => { read.push(key); return bank } })
  const main = window.document.querySelector('main')
  main.append(view)
  view.remove()
  await view.updateComplete
  await new Promise(done => setTimeout(done, 250))
  assert.deepEqual(read, [])
  main.append(view)
  await new Promise(done => setTimeout(done, 250))
  assert.deepEqual(read, [drift.key])
})

test('the search finds presets too, after names and tags', async t => {
  const { type, active, rows, row, settle, status, preset, find, added, key, tree } = await mount(t, {
    entries: [drift, device('chain:other', 'Other', 'instrument', 'Synths', { help: 'Made for rain.' }), ...fixture()],
    programs: id => id === drift.key ? bank : id === 'wf33' ? [{ id: 'x', name: 'Rainfall', bank: 'Factory' }, { id: 'd', name: 'Default', bank: 'Factory' }] : [],
  })
  // The banks are read a little later, while the picker is in use already.
  await type('suspended rain')
  await settle(400)
  assert.deepEqual(rows(), [drift.key])
  assert.equal(row(drift.key).querySelector('.count'), null, 'only folders say how much is in them')
  assert.equal(active(), drift.key)
  assert.equal(status(), '1 device')
  assert.equal(tree().shadowRoot.getElementById(row(drift.key).getAttribute('aria-describedby')).textContent, 'Suspended rain')
  await settle(140)
  assert.equal(preset('Suspended rain').getAttribute('aria-pressed'), 'true')
  assert.ok(preset('Suspended rain').hasAttribute('data-found'))
  assert.equal(find('.add').textContent.trim(), 'Add Drift Bank to CH 01 · Bass with Suspended rain')
  await key(find('input'), 'Enter')
  assert.deepEqual(added, [{ key: drift.key, program: 'f1' }])
  await type('rain')
  assert.deepEqual([...rows()].sort(), ['chain:driftbank', 'chain:other', 'wf33'])
  assert.equal(rows().at(-1), 'chain:other', 'a word in the help comes last')
  // The name of a device wins and its presets are only marked.
  await type('drift')
  await settle(140)
  assert.equal(find('.choice[aria-pressed=true]'), undefined)
  await type('default')
  assert.ok(!rows().includes('wf33'), 'every device has a Default')
})

test('Enter on a room name loads the matching room even before the preset index is ready', async t => {
  const reads = []
  const { type, added, find, key } = await mount(t, {
    entries: [device('strip:Reverb', 'Reverb', 'effect', 'Reverb', { help: 'Silk plate and other rooms.' }), drift],
    names: id => {
      reads.push(id)
      return [{ id: 'factory:Silk plate', name: 'Silk plate', bank: 'Factory' }]
    },
  }, window => { window.setTimeout = () => 0 })
  await type('Silk plate')
  await key(find('input'), 'Enter')
  assert.deepEqual(reads, ['strip:Reverb'])
  assert.deepEqual(added, [{ key: 'strip:Reverb', program: 'factory:Silk plate' }])
})

test('a better answer that arrives late is chosen, unless somebody has chosen already', async t => {
  const entries = [drift, device('chain:other', 'Other', 'instrument', 'Synths', { help: 'Made for suspended rain.' })]
  const late = async () => {
    const tab = await mount(t, { entries, programs: id => id === drift.key ? bank : [] })
    // Only the help text answers until the banks are read.
    await tab.type('suspended rain')
    assert.equal(tab.active(), 'chain:other')
    return tab
  }
  const waits = await late()
  await waits.settle(400)
  assert.deepEqual([waits.rows()[0], waits.active()], [drift.key, drift.key])
  await waits.key(waits.find('input'), 'Enter')
  assert.deepEqual(waits.added, [{ key: drift.key, program: 'f1' }])
  const chosen = await late()
  await chosen.key(chosen.find('input'), 'ArrowDown')
  await chosen.settle(400)
  assert.equal(chosen.active(), 'chain:other')
})

test('the search finds presets by their tags, and the device can answer a part', async t => {
  const tagged = (name, ...tags) => ({ id: 'factory:' + name, name, bank: 'Factory', tags })
  const { type, rows, settle, preset, key, find, added } = await mount(t, {
    entries: [drift, ...fixture()],
    programs: id => id === drift.key ? [tagged('Default', 'dark', 'slow'), tagged('Night mooring', 'dark', 'slow'), tagged('Dawn', 'bright')] : [],
  })
  await type('dark synth')
  await settle(400)
  assert.deepEqual(rows(), [drift.key], 'the folder is Synths and the preset is dark')
  await settle(140)
  assert.equal(preset('Night mooring').getAttribute('aria-pressed'), 'true', 'a preset with a name goes before Default')
  await key(find('input'), 'Enter')
  await type('#bright')
  await settle(140)
  assert.equal(preset('Dawn').getAttribute('aria-pressed'), 'true', 'the same device by another preset')
  await key(find('input'), 'Enter')
  assert.deepEqual(added, ['Night mooring', 'Dawn'].map(name => ({ key: drift.key, program: 'factory:' + name })))
})

test('the picker opens at a device, a folder or a kind', async t => {
  const { api, view, settle, active, rows, find } = await mount(t, { at: 'song:cavern' })
  assert.equal(active(), 'song:cavern')
  const step = () => find('.case').dataset.step
  assert.equal(step(), 'device', 'a phone shows the device and not the tree')
  const index = api.indexDevices(fixture())
  for (const [at, first] of [
    ['effect/EQ', index.find(({ entry }) => entry.folder === 'EQ')],
    ['modulator', index.find(({ entry }) => entry.kind === 'modulator')],
  ]) {
    view.at = at
    await settle()
    assert.equal(active(), first.entry.key, at)
    assert.equal(step(), 'tree')
  }
  assert.equal(rows().length, fixture().length, 'the rest is still there')
})

test('devices that do not fit are greyed out, say why and stay in reach', async t => {
  let empty = true
  const asked = []
  const fit = () => (key, program) => {
    if (program) asked.push([key, program.name])
    if (key === 'song:cavern') return { state: 'blocked', reason: 'Not for a track' }
    if (key === drift.key && empty && program?.name !== 'Suspended rain') return { state: 'idle', reason: 'Nothing plays it' }
    return undefined
  }
  const { view, find, all, type, settle, row, tree, key, added, preset, rows, active } = await mount(t, { entries: [drift, ...fixture()], facts, programs: id => id === drift.key ? bank : [], fit: fit() })
  const order = rows()
  const reason = id => tree().shadowRoot.getElementById(row(id).getAttribute('aria-describedby')).textContent
  // The reason is a tooltip and a description. It is printed nowhere.
  const printed = text => all('*').some(el =>
    !el.hidden && !el.matches('.said, style') && [...el.childNodes].some(node => node.nodeType === 3 && node.data.includes(text)))
  await type('drift bank')
  await settle(140)
  assert.equal(row(drift.key).querySelector('.row').dataset.dim, 'soft')
  assert.equal(row(drift.key).getAttribute('aria-disabled'), null, 'it can still be added')
  assert.equal(reason(drift.key), 'Nothing plays it')
  assert.equal(row(drift.key).querySelector('.row').title, 'Nothing plays it')
  assert.equal(printed('Nothing plays it'), false)
  assert.equal(find('.add').disabled, false)
  preset('Suspended rain').click()
  await settle()
  assert.ok(asked.some(([, name]) => name === 'Suspended rain'))
  assert.equal(row(drift.key).querySelector('.row').dataset.dim, undefined, 'the row follows the chosen preset')
  preset('Suspended rain').click()
  await settle()
  assert.equal(row(drift.key).querySelector('.row').dataset.dim, 'soft')
  // Reset the program while keeping this device selected.
  preset('Suspended rain').click()
  await settle()
  assert.equal(row(drift.key).querySelector('.row').dataset.dim, undefined)
  await type('drift')
  assert.equal(active(), drift.key)
  assert.equal(row(drift.key).querySelector('.row').dataset.dim, 'soft')
  // The track gets notes while the picker is open.
  empty = false
  view.fit = fit()
  await settle()
  assert.equal(row(drift.key).querySelector('.row').dataset.dim, undefined)

  await type('cavern')
  await settle(140)
  assert.equal(row('song:cavern').querySelector('.row').dataset.dim, 'off')
  assert.equal(row('song:cavern').getAttribute('aria-disabled'), 'true')
  assert.equal(reason('song:cavern'), 'Not for a track')
  assert.equal(active(), 'song:cavern', 'it can still be read')
  assert.equal(find('.add').disabled, true)
  assert.equal(find('.add').title, 'Not for a track')
  assert.equal(find('.add').textContent.trim(), 'Add Cavern Clubhouse to CH 01 · Bass')
  assert.equal(printed('Not for a track'), false)
  await key(find('input'), 'Enter')
  assert.deepEqual(added, [])
  await type('')
  assert.deepEqual(rows(), order, 'nothing is hidden or moved')
})

test('the story comes after the picture and the presets, and only where there is one', async t => {
  const story = 'The river asked for its note back. <b>We gave it two.</b>'
  const entries = fixture().map(row => row.key === 'song:cavern' ? { ...row, story } : row)
  const { api, view, find, type, settle } = await mount(t, { entries })
  view.preview = id => api.html`<p>${id}</p>`
  await type('cavern')
  await settle(140)
  assert.equal(find('.lore').textContent, story)
  // A long story cannot push the picture or the presets out of sight.
  assert.equal(find('article').lastElementChild, find('.lore'))
  assert.ok(find('.look').compareDocumentPosition(find('.lore')) & 4)
  assert.ok(!find('article').contains(find('.add')))
  await type('orbit')
  await settle(140)
  assert.equal(find('.lore'), undefined)
})

test('a tag starts from the first device that can be added, words from the best answer', async t => {
  const fit = key => key === 'chain:orbitloom' ? { state: 'blocked', reason: 'Already on this track' } : undefined
  const { all, find, settle, rows, type, active } = await mount(t, { fit })
  find('.more').click()
  await settle()
  all('[role=toolbar] button').find(b => b.value === 'Generator').click()
  await settle()
  assert.deepEqual(rows(), ['chain:orbitloom', 'chain:pulseforge'])
  assert.equal(active(), 'chain:pulseforge')
  assert.equal(find('.add').disabled, false)
  await type('orbit')
  assert.equal(active(), 'chain:orbitloom')
})

test('tags combine, never lead nowhere, and one press clears them', async t => {
  const { all, find, settle, rows, status, type, key, added } = await mount(t)
  const chips = (more = '') => all('[role=toolbar] button' + more)
  const tag = name => chips().find(b => b.value === name)
  assert.equal(chips('[tabindex="0"]').length, 1)
  // A short row to start with. More brings the rest, and a tag in use stays.
  assert.equal(chips('[value]').length, 10)
  assert.equal(tag('Vintage'), undefined)
  find('.more').click()
  await settle()
  assert.equal(find('.more').getAttribute('aria-expanded'), 'true')
  tag('Vintage').click()
  await settle()
  find('.more').click()
  await settle()
  assert.equal(tag('Vintage').getAttribute('aria-pressed'), 'true')
  find('.clear').click()
  find('.more').click()
  await settle()
  assert.equal(find('.clear').disabled, true)
  tag('Generator').click()
  await settle()
  assert.deepEqual(rows(), ['chain:orbitloom', 'chain:pulseforge'])
  assert.equal(tag('Space').disabled, true)
  await type('cavern')
  assert.equal(status(), '0 devices')
  assert.equal(find('.add').disabled, true)
  await key(find('input'), 'Enter')
  assert.deepEqual(added, [])
  tag('Generator').click()
  await settle()
  assert.deepEqual(rows(), ['song:cavern'])
  assert.equal(tag('Generator').disabled, true, 'it would lead nowhere')
  find('.clear').click()
  await settle()
  assert.equal(rows().length, 250)
})

test('favorites appear with their first device and are kept', async t => {
  const stored = 'waterfallmusic.picker.v1'
  const { window, find, type, settle, places, row, active, added } = await mount(t, {}, window =>
    window.localStorage.setItem(stored, '{"favorites":7}'))
  const kept = id => places().find(([place]) => place === id)?.[1]
  assert.equal(kept('favorites'), undefined, 'it has no device yet')
  await type('orbit')
  find('[aria-label^=Favorite]').click()
  await settle()
  await type('pulse forge')
  find('.add').click()
  await settle()
  assert.equal(added.length, 1)
  await type('')
  assert.deepEqual(places()[0], ['favorites', 1])
  assert.equal(kept('recent'), undefined, 'an added device is only in its folder')
  assert.deepEqual(JSON.parse(window.localStorage.getItem(stored)), { favorites: ['chain:orbitloom'] })
  row('favorites').querySelector('.row').click()
  await settle()
  row('favorites|chain:orbitloom').querySelector('.row').click()
  await settle()
  assert.equal(find('h3').textContent, 'Orbit Loom')
  find('[aria-label^=Favorite]').click()
  await settle()
  assert.equal(kept('favorites'), undefined)
  assert.ok(active(), 'something else is selected')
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
      find('[aria-label^=Favorite]').click()
      await settle()
    }
    await type('')
    assert.equal(places().find(([id]) => id === 'favorites')[1], 2)
  }
})

test('the key opens a window over the page and gives the focus back', async t => {
  const { window, api } = page(t, window => {
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
    window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')) }
  })
  const key = window.document.createElement('music-add-device')
  const fit = () => undefined
  Object.assign(key, { entries: fixture(), target: 'CH 01 · Bass', fit })
  let reads = 0
  const setTrack = name => {
    key.locations = () => {
      reads++
      return new Map([['song:cavern', name]])
    }
  }
  setTrack('Pads')
  window.document.querySelector('main').append(key)
  await key.updateComplete
  assert.equal(reads, 0, 'A closed picker does not inspect other tracks')
  const opener = key.shadowRoot.querySelector('.opener')
  const dialog = key.shadowRoot.querySelector('dialog')
  const added = []
  key.addEventListener('add-device', e => added.push({ ...e.detail }))
  assert.ok(api.MusicAddDevice)
  for (const leave of [
    browser => browser.shadowRoot.querySelector('.add').click(),
    browser => browser.shadowRoot.querySelector('.close').click(),
    () => dialog.click(),
  ]) {
    await key.show()
    assert.ok(dialog.open)
    assert.equal(opener.getAttribute('aria-expanded'), 'true')
    const browser = dialog.querySelector('music-device-browser')
    assert.equal(browser.fit, fit)
    assert.equal(browser.elsewhere.get('song:cavern'), 'Pads')
    setTrack('Lead')
    await key.updateComplete
    assert.equal(browser.elsewhere.get('song:cavern'), 'Lead')
    assert.equal(key.shadowRoot.activeElement, browser)
    assert.equal(browser.shadowRoot.activeElement.localName, 'search-field')
    leave(browser)
    await key.updateComplete
    assert.equal(dialog.open, false)
    assert.equal(dialog.querySelector('music-device-browser'), null, 'a closed picker costs nothing')
    const previous = reads
    setTrack('Pads')
    await key.updateComplete
    assert.equal(reads, previous)
    assert.equal(key.shadowRoot.activeElement, opener)
  }
  assert.equal(added.length, 1)
})

test('a closed Add device button defers the catalog but exposes the current choices on demand', async t => {
  const { window } = page(t, window => {
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
    window.HTMLDialogElement.prototype.close = function () { this.open = false }
  })
  const key = window.document.createElement('music-add-device')
  window.document.querySelector('main').append(key)
  await key.updateComplete
  const entries = fixture().slice(0, 3)
  let reads = 0, draws = 0
  const draw = key.render.bind(key)
  key.render = () => { draws++; return draw() }
  const refresh = async choices => {
    key.entries = () => { reads++; return choices }
    key.fit = () => undefined
    await key.updateComplete
  }
  for (let i = 0; i < 12; i++) await refresh(entries)
  assert.deepEqual([reads, draws], [0, 0])
  assert.equal(key.entries, entries)
  key.target = 'CH 02 · Keys'
  await key.show('wf33')
  const browser = key.shadowRoot.querySelector('music-device-browser')
  assert.equal(browser.entries, entries)
  assert.equal(browser.target, key.target)
  assert.equal(reads, 2)
  await refresh(entries.slice(1))
  assert.deepEqual(browser.entries, entries.slice(1))
  assert.equal(reads, 3)
  key.close()
  await key.updateComplete
  await refresh(entries)
  assert.equal(reads, 3)
  await key.show()
  assert.equal(key.shadowRoot.querySelector('music-device-browser').entries, entries)
  assert.equal(reads, 4)
})

test('a picker that opens again right after it closed keeps its devices', async t => {
  // Chrome reports a closed dialog with its next picture, which can be late.
  const late = []
  const { window } = page(t, window => {
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
    window.HTMLDialogElement.prototype.close = function () {
      if (!this.open) return
      this.open = false
      late.push(() => this.dispatchEvent(new window.Event('close')))
    }
  })
  const key = window.document.createElement('music-add-device')
  Object.assign(key, { entries: fixture(), target: 'CH 01 · Bass' })
  window.document.querySelector('main').append(key)
  await key.updateComplete
  const dialog = key.shadowRoot.querySelector('dialog')
  const browser = () => dialog.querySelector('music-device-browser')
  const report = () => { for (const send of late.splice(0)) send() }
  // The report can come before the window is up again, or after.
  for (const early of [true, false]) {
    await key.show()
    key.close()
    const again = key.show()
    if (early) report()
    await again
    report()
    await key.updateComplete
    assert.ok(dialog.open && browser(), early ? 'before it is up' : 'after it is up')
    key.close()
    report()
    await key.updateComplete
    assert.equal(browser(), null)
  }
  // The browser can close it by itself, such as with the back key of a phone.
  await key.show()
  dialog.close()
  report()
  await key.updateComplete
  assert.equal(browser(), null)
  await key.show()
  assert.ok(dialog.open && browser())
  dialog.close()
  const again = key.show('wf33')
  report()
  await again
  assert.ok(dialog.open && browser(), 'reopened before the browser reported its own close')
  key.remove()
  assert.equal(dialog.open, false)
  // An outstanding launch can reach the opener just after the track has gone.
  await key.show('wf33')
  assert.equal(dialog.open, false)
})

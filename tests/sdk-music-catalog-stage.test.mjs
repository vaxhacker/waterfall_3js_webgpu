import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { litStyles } from '../build/styles.mjs'
import { policy } from '../build/sdk-check.mjs'

// The real chain with the real catalog. Its pictures are a browser check:
// tests/sdk-music-picker-browser.mjs.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const music = Object.entries(manifest('examples/mixer').exports)
  .map(([id, file]) => ['@waterfallmusic/sdk' + id.slice(1), resolve('examples/mixer', file)])
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: ['catalog-stage', 'chain-place', 'device-facts', 'devices/bank', 'documents', 'programs', 'project', 'track-chain', 'track-device-view', 'track-devices', 'transport']
      .map(name => `export * from '@waterfallmusic/sdk/${name}'`).join('\n') + `\nexport { nothing, render } from 'lit'`,
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]).concat(music)),
  plugins: [litStyles], loader: { '.svg': 'text', '.webp': 'dataurl', '.wgsl': 'text', '.bin': 'dataurl' },
  platform: 'browser', format: 'iife', globalName: 'music', bundle: true, write: false, outdir: 'out', logLevel: 'error',
})
const code = new Script(outputFiles.find(file => file.path.endsWith('.js')).text + '\nmusic')

function page(t) {
  const dom = new JSDOM('<!doctype html><main></main>', { runScripts: 'outside-only', url: 'https://music.test/', pretendToBeVisual: true })
  const { window } = dom
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  window.CSS = { escape: text => text.replace(/[^\w-]/g, '\\$&'), supports: () => false }
  window.Element.prototype.scrollIntoView ??= () => {}
  window.HTMLCanvasElement.prototype.getContext = () => null
  window.structuredClone ??= structuredClone
  const api = code.runInContext(dom.getInternalVMContext())
  const project = new api.MusicProject()
  const transport = new api.MusicTransport(project)
  const documents = new api.MusicDocuments(project, transport)
  for (let i = 0; i < 2; i++) project.addMidiTrack()
  project.addAudioTrack()
  t.after(() => { project.close(); window.close() })
  return { window, api, project, transport, song: () => documents.save() }
}
const brief = programs => Array.from(programs, ({ id, name, bank }) => [id, name, bank])

test('a Piano Roll preview requested on a live track stays empty and inert', async t => {
  const { api, project, transport, window, song } = page(t)
  api.addDevice(project, 1, 'roll')
  project.sequence.setNotes(1, { length: 16, notes: [{ at: 0, length: 1, note: 64, velocity: 90 }] })
  const before = song()
  const stage = window.document.querySelector('main')
  api.render(api.previewDevice(project, transport, 1, 'roll'), stage)
  const grid = stage.querySelector('roll-grid')
  await grid.updateComplete
  assert.ok(grid.hasAttribute('inert'))
  assert.equal(grid.notes.length, 0)
  assert.equal(song(), before)
})

test('the picker reads a preview bank without building a second device and still follows user saves', t => {
  const { api, project, transport, song } = page(t)
  const before = song()
  const put = t.mock.method(api.DeviceStage.prototype, 'put')
  const key = 'chain:driftbank'
  api.catalogPreview(transport, 1, key, undefined, 'factory:Reed current')
  assert.ok(api.programsFor(1, key).some(p => p.id === 'factory:Reed current'))
  assert.equal(put.mock.callCount(), 1)
  api.catalogPreview(transport, 1, 'chain:pedal')
  assert.ok(api.programsFor(2, 'chain:pedal').length)
  assert.equal(put.mock.callCount(), 2)
  assert.deepEqual(brief(api.programsFor('Master', key)), [], 'a MIDI preview cannot enable a strip instrument')
  assert.equal(song(), before)
  const uid = api.addDevice(project, 1, key)
  const source = api.programSource(api.trackDevices(project, 1).find(d => d.uid === uid))
  const { id } = source.save('A new patch')
  assert.deepEqual(brief(api.programsFor(2, key)).at(-1), [id, 'A new patch', 'User'])
  source.remove(id)
  assert.ok(!api.programsFor(1, key).some(p => p.id === id))
  const saved = song()
  api.catalogPreview(transport, 1, key, undefined, id)
  assert.equal(song(), saved)
})

test('discarding a preview releases the old placement and its program choice', t => {
  const { api, song } = page(t)
  const before = song()
  const stage = new api.DeviceStage()
  const key = 'constellation:foreverfalls'
  const id = api.programsFor(1, key)[1].id
  const count = () => api.rememberPrograms(stage.project.scene).reduce((n, [, choices]) => n + choices.length, 0)
  for (let i = 0; i < 4; i++) stage.preview(1, key, id)
  assert.ok(count() <= 1)
  stage.preview(1, 'chain:pedal')
  assert.equal(count(), 0)
  assert.ok(!stage.project.constellation.foreverfalls)
  assert.equal(song(), before)
})

test('clearing a staged preset restores the plain generator on the next preview', t => {
  const { api } = page(t)
  const stage = new api.DeviceStage()
  const key = 'generator:rill'
  const root = () => stage.project.sequence.generator(1).patches.rill.root
  stage.preview(1, key)
  const plain = root()
  stage.preview(1, key, 'factory:Spray')
  assert.notEqual(root(), plain)
  stage.preview(1, key)
  assert.equal(root(), plain)
  stage.preview(1, 'chain:driftbank', 'factory:Reed current')
  assert.ok(!stage.project.sequence.generator(1).patches.rill)
  stage.preview(1, 'chain:pedal')
  assert.ok(!stage.project.sequence.chain(1).patches?.driftbank)
})

test('a device has the same presets before and after it is added', t => {
  const { api, project, song } = page(t)
  const before = song()
  let presets = 0
  for (const { key } of api.catalog()) {
    const shown = brief(api.programsFor(1, key))
    if (key === 'roll') assert.equal(shown.length, 0, 'Piano Roll stores notes on its own device')
    else assert.ok(shown.length, key)
    assert.equal(new Set(shown.map(([id]) => id)).size, shown.length, key)
    // The search of the picker reads this list for every device at once.
    assert.deepEqual(brief(api.programNames(1, key)).sort(), shown.sort(), key + ' in the search')
    presets += shown.length
    assert.equal(song(), before, 'reading a bank leaves the song alone')
  }
  assert.ok(presets > 1300, String(presets))
  const some = [
    ...['driftbank', 'legowelt', 'pulseforge', 'orbitloom', 'pedal', 'range'].map(id => 'chain:' + id),
    'generator:rill', 'strip:Reverb', 'strip:EQ+', 'strip:Avenue', 'constellation:cascade8', 'constellation:bentreed', 'studio:bells', 'wf33',
  ]
  for (const key of some) {
    const uid = api.addDevice(project, 1, key)
    const device = api.trackDevices(project, 1).find(d => d.uid === uid)
    assert.deepEqual(brief(api.programSource(device).list()), brief(api.programsFor(1, key)), key)
    // Saved on one track, it is offered to the next one, with one id.
    const { id } = api.programSource(device).save('Mine')
    assert.deepEqual(brief(api.programsFor(1, key)).at(-1), [id, 'Mine', 'User'], key)
    assert.deepEqual(brief(api.programsFor(2, key)).at(-1), [id, 'Mine', 'User'], key)
    assert.deepEqual(brief(api.programNames(1, key)).at(-1), [id, 'Mine', 'User'], key + ' in the search')
    device.remove()
  }
  assert.deepEqual([...api.programsFor(1, 'chain:nothing')], [])
  assert.deepEqual([...api.programNames(1, 'chain:nothing')], [])
})

test('an audio strip offers the same presets as Master and as a track', t => {
  const { api, project } = page(t)
  const [strip] = project.tracks.audio
  for (const place of [strip, 'TapeA', 'Master'])
    for (const { key } of api.addable(place)) {
      const shown = brief(api.programsFor(place, key))
      assert.ok(shown.length, place + ' ' + key)
      assert.deepEqual(shown, brief(api.programsFor(1, key)), place + ' ' + key)
    }
  assert.deepEqual([...api.programsFor(strip, 'chain:driftbank')], [], 'no instrument goes on a strip')
})

test('Default is how a device starts, so one that can play by itself does', t => {
  const { api, project } = page(t)
  for (const [i, id] of ['driftbank', 'brackish', 'cirrusbay'].entries()) {
    const key = 'chain:' + id
    const uid = api.addDevice(project, 1 + (i % 2), key)
    const device = () => api.trackDevices(project, 1 + (i % 2)).find(d => d.uid === uid)
    const source = api.programSource(device())
    assert.deepEqual({ ...source.current() }, { id: 'factory:Default', edited: false }, key)
    const fresh = device().settings.read()
    assert.ok(api.deviceBank.get(id).continuous(fresh), key + ' sounds at once')
    assert.deepEqual([...api.factsOf(key)], ['playsItself', 'makesSound'], key)
    source.load(source.list().at(-1).id)
    source.load('factory:Default')
    assert.deepEqual(device().settings.read(), fresh, key + ' goes back to it')
    device().remove()
  }
})

function deviceChain(t) {
  const desk = page(t)
  const { window, project, transport } = desk
  const chain = window.document.createElement('music-track-chain')
  Object.assign(chain, { project, transport, channel: 1 })
  window.document.querySelector('main').append(chain)
  const settle = async (ms = 0) => {
    await new Promise(done => setTimeout(done, ms))
    await chain.updateComplete
  }
  return { ...desk, chain, settle, adder: () => chain.shadowRoot.querySelector('music-add-device') }
}

test('a preset chosen in the picker is the one on the track, folded or open', async t => {
  const { window, api, project, song, chain, settle, adder } = deviceChain(t)
  await settle()
  assert.deepEqual(Array.from(adder().entries, ({ key }) => key), Array.from(api.addableDevices('track'), ({ key }) => key))
  const reed = { key: 'chain:driftbank', program: 'factory:Reed current' }
  const choice = Array.from(adder().programs(reed.key)).find(({ id }) => id === reed.program)
  assert.equal(adder().fit(reed.key), undefined, 'it plays by itself')
  assert.equal(adder().fit(reed.key, choice).reason, 'Needs notes')
  // Drawing a preset is no edit of the song.
  const before = song()
  assert.notEqual(adder().preview(reed.key, reed.program), api.nothing)
  assert.equal(song(), before)

  adder().dispatchEvent(new window.CustomEvent('add-device', { detail: reed, bubbles: true, composed: true }))
  await settle(20)
  const bar = () => chain.shadowRoot.querySelector('rack-device[data-device=driftbank]')
  const device = () => api.trackDevices(project, 1).find(({ entry }) => entry.key === reed.key)
  assert.equal(bar().program.name, 'Reed current')
  assert.equal(bar().program.edited, false)
  assert.deepEqual({ ...api.programSource(device()).current() }, { id: reed.program, edited: false })
  bar().dispatchEvent(new window.CustomEvent('fold-device', { detail: true }))
  await settle(20)
  assert.equal(bar().program.name, 'Reed current')
  bar().dispatchEvent(new window.CustomEvent('choose-program', { detail: 'factory:Default' }))
  await settle(20)
  assert.equal(bar().program.name, 'Default')
  assert.ok(adder().entries.some(({ key }) => key === reed.key), 'another instance can have its own preset')
  const first = device()
  adder().dispatchEvent(new window.CustomEvent('add-device', { detail: reed, bubbles: true, composed: true }))
  await settle(20)
  const copies = api.trackDevices(project, 1).filter(({ entry }) => entry.key === reed.key)
  assert.equal(copies.length, 2)
  const second = copies.find(d => d.uid !== first.uid)
  assert.equal(api.programSource(second).current().id, reed.program)
  assert.equal(api.programSource(first).current().id, 'factory:Default')
})

test('the picture of a device leaves its presets to the picker, as the chain leaves them to the titlebar', async t => {
  const { window, api, transport, settle } = deviceChain(t)
  const deep = root => [...root.querySelectorAll('*')].flatMap(el => [el, ...(el.shadowRoot ? deep(el.shadowRoot) : [])])
  const presets = async titled => {
    const place = window.document.createElement('div')
    window.document.querySelector('main').append(place)
    api.render(api.catalogPreview(transport, 1, 'strip:EQ'), place)
    if (!titled) place.querySelector('[data-titled]').removeAttribute('data-titled')
    // Tell the parts about it.
    if (!titled) window.document.querySelector('main').append(place)
    await settle(30)
    const found = deep(place).filter(el => el.localName === 'select' && /preset/i.test(el.getAttribute('aria-label') ?? '')).length
    place.remove()
    return found
  }
  assert.equal(await presets(true), 0)
  assert.ok(await presets(false), 'the face alone has them')
})

test('every device that a place takes has a picture, with any preset, and the song stays as it is', async t => {
  const { api, project, song, chain, settle, adder } = deviceChain(t)
  await settle()
  const before = song()
  const draw = () => {
    for (const { key } of adder().entries) {
      if (/^(studio:|wf33)/.test(key)) continue // The desk draws these.
      const last = Array.from(adder().programs(key)).at(-1)
      assert.notEqual(adder().preview(key), api.nothing, key)
      assert.notEqual(adder().preview(key, last?.id), api.nothing, key)
    }
  }
  draw()
  chain.bus = project.tracks.audio[0]
  await settle(20)
  assert.ok(adder().entries.length > 20)
  draw()
  assert.equal(song(), before)
})

test('the picker stays open when the first device arrives, and when the last one goes', async t => {
  const { api, project, chain, settle, adder } = deviceChain(t)
  // Its steps play on the next track, so nothing is left on this one.
  project.sequence.setTrack(1, { channel: 2 })
  for (const [place, key] of [[1, 'chain:glassfin'], [project.tracks.audio[0], 'strip:Reverb']]) {
    chain.bus = typeof place === 'number' ? undefined : place
    await settle(20)
    assert.ok(chain.shadowRoot.querySelector('.empty'), key + ' is the first device')
    const first = adder()
    first.open = true
    await settle(20)
    const browser = first.shadowRoot.querySelector('music-device-browser')
    assert.ok(browser)
    // From another window, or by a script.
    api.addTo(project, place, key)
    await settle(20)
    assert.equal(chain.shadowRoot.querySelector('.empty'), null)
    assert.equal(adder(), first)
    assert.equal(first.shadowRoot.querySelector('music-device-browser'), browser)
    assert.ok(browser.isConnected)
    assert.ok(first.entries.some(entry => entry.key === key), key + ' stays available')
    api.addTo(project, place, key)
    await settle(20)
    const copies = api.devicesOn(project, place).filter(device => device.entry.key === key)
    assert.equal(new Set(copies.map(device => device.uid)).size, 2, key)
    assert.equal(first.shadowRoot.querySelector('music-device-browser'), browser)
    for (const device of api.devicesOn(project, place)) if (api.canRemove(device)) device.remove()
    await settle(20)
    assert.ok(chain.shadowRoot.querySelector('.empty'))
    assert.equal(adder(), first)
    assert.ok(browser.isConnected)
  }
})

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { popovers } from './music-dropdown.mjs'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'
import { mixerPage } from '../build/host.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const consumer = process.env.WATERFALL_MUSIC_CONSUMER
const musicDir = consumer ? resolve(consumer, 'node_modules/@waterfallmusic/sdk') : resolve('examples/mixer')
const bundle = contents => build({
  absWorkingDir: consumer ?? process.cwd(),
  stdin: { resolveDir: consumer ?? musicDir, contents },
  alias: consumer ? {} : Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  platform: 'browser', format: 'iife', globalName: 'controls', bundle: true, write: false, metafile: true,
})
const { outputFiles, metafile } = await bundle(`export * from '@waterfallmusic/sdk/elements'
  export { deviceBank, defaultsFor, patchFor } from '@waterfallmusic/sdk/devices/bank'
  export { rackPanel } from '@waterfallmusic/sdk/devices/panel'
  export { rangeInput } from '@waterfallsim/sdk/controls'
  export { adoptStyles, nothing, render } from 'lit'`)

// Run Lit in the DOM's own realm. Other Node suites keep their usual globals.
function fixture(t, code = outputFiles[0].text) {
  const dom = new JSDOM('<!doctype html><main></main><aside></aside>', { runScripts: 'outside-only' })
  const { window } = dom
  t.after(() => window.close())
  // JSDOM leaves these out. Songs copy their settings and meters watch the page.
  window.structuredClone = structuredClone
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  const { document } = window
  const listeners = []
  for (const host of [window, document]) {
    const add = host.addEventListener.bind(host)
    host.addEventListener = (type, ...args) => {
      if (/^(key|pointer|touch|wheel|input|change|resize)/.test(type)) listeners.push(type)
      add(type, ...args)
    }
  }
  const api = new Script(code + '\ncontrols').runInContext(dom.getInternalVMContext())
  const roots = [...document.body.children].map(host => host.attachShadow({ mode: 'open' }))
  return { api, roots, window, listeners }
}

test('public Lit entry leaves the desktop, custom element registry and document alone', t => {
  const pkg = manifest(musicDir)
  assert.equal(pkg.exports['./elements'], './waterfallmusic/elements.ts')
  assert.ok(pkg.files.includes('waterfallmusic/elements.ts'))
  for (const path of Object.keys(metafile.inputs)) {
    if (consumer && path !== '<stdin>') assert.ok(path.startsWith('node_modules/'), path)
    assert.doesNotMatch(path, /\/(desktop|workstation|transport|project|scheduler|host)\.ts$/)
  }
  const { api, window, listeners } = fixture(t)
  assert.ok(api.ids.includes('foreverfalls'))
  for (const tag of ['music-guitar', 'music-one-wave', 'music-step-lane', 'music-step-rules', 'music-slice-scope', ...api.ids.flatMap(id => [id + '-studio', 'music-' + id + '-studio'])])
    assert.equal(window.customElements.get(tag), undefined, tag)
  assert.equal(window.document.body.innerHTML, '<main></main><aside></aside>')
  assert.equal(window.document.head.childElementCount, 0)
  assert.deepEqual(listeners, [])
  assert.throws(() => api.devicePanel({}, '__proto__', () => {}), /Unknown Constellation device/)
})

test('opening components register on demand and keep each host’s artwork and status separate', async t => {
  const { api, roots, window } = fixture(t)
  const { document, customElements } = window
  for (const tag of ['music-opening', 'music-waveform']) assert.equal(customElements.get(tag), undefined)
  api.registerMusicOpening()
  api.registerMusicOpening()
  const [a, b] = roots.map(root => {
    const screen = document.createElement('music-opening')
    root.append(screen)
    return screen
  })
  a.innerHTML = '<span slot="title">My studio</span><i slot="artwork"></i>Opening song'
  await Promise.all([a.updateComplete, b.updateComplete])
  const first = a.shadowRoot, second = b.shadowRoot
  assert.equal(first.querySelector('slot[name=title]').assignedElements()[0].textContent, 'My studio')
  assert.equal(first.querySelector('slot[name=artwork]').assignedElements()[0].tagName, 'I')
  assert.equal(first.querySelector('[role=status] slot').assignedNodes()[0].textContent, 'Opening song')
  assert.equal(second.querySelector('h1').textContent, 'WaterfallMusic')
  assert.equal(second.querySelector('[role=status]').textContent, 'Opening studio…')
  const wave = first.querySelector('music-waveform')
  wave.peaks = [0, 1]
  await wave.updateComplete
  assert.equal(wave.shadowRoot.querySelectorAll('path').length, 3)
  assert.ok(second.querySelector('music-waveform').shadowRoot.querySelectorAll('path').length > 3)
})

test('indentation around named slots leaves the opening status visible until a host supplies one', async t => {
  const { api, roots: [root], window } = fixture(t)
  api.registerMusicOpening()
  const screen = window.document.createElement('music-opening')
  screen.innerHTML = `
    <span slot="title">Studio A</span>
    <i slot="artwork"></i>
  `
  root.append(screen)
  await screen.updateComplete
  const status = screen.shadowRoot.querySelector('[role=status]')
  const slot = status.querySelector('slot')
  const title = screen.querySelector('[slot=title]')
  const fallback = status.querySelector('span')
  assert.equal(fallback.textContent, 'Opening studio…')
  assert.ok(!fallback.hidden)
  const message = screen.lastChild
  message.data = 'Loading song…'
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(fallback.hidden)
  assert.ok(slot.assignedNodes().includes(message))
  message.data = '\n  '
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(!fallback.hidden)
  const custom = window.document.createElement('b')
  custom.textContent = 'Song ready'
  screen.append(custom)
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(fallback.hidden)
  assert.equal(slot.assignedElements()[0], custom)
  screen.remove()
  custom.remove()
  root.append(screen)
  assert.ok(!fallback.hidden)
  assert.equal(screen.shadowRoot.querySelector('[role=status] slot'), slot)
  assert.equal(screen.querySelector('[slot=title]'), title)
})

test('Music has its own icons on a nested site and in a single offline file', async t => {
  const head = async poster => {
    const html = await mixerPage('waterfallmusic', poster)
    const dom = new JSDOM(html.slice(0, html.indexOf('</head>')).replace('<head>', '<head><base href="../../">'), {
      url: 'https://example.test/project/examples/waterfallmusic/',
    })
    t.after(() => dom.window.close())
    return dom.window.document
  }
  const site = await head('preview.webp')
  const offline = await head('data:,')
  for (const doc of [site, offline]) {
    assert.equal(doc.querySelector('meta[name=application-name]').content, 'WaterfallMusic')
    assert.equal(doc.querySelector('meta[name=app-version]').content, manifest('.').version)
    assert.ok(doc.querySelector('meta[name=theme-color]'))
  }
  for (const [size, name, type] of [
    ['any', 'music-icon.svg', 'svg+xml'],
    ['32x32', 'music-icon-32.png', 'png'],
    ['180x180', 'music-icon-180.png', 'png'],
  ]) {
    const rel = size === '180x180' ? 'apple-touch-icon' : 'icon'
    const selector = `link[rel="${rel}"][sizes="${size}"]`
    assert.equal(site.querySelector(selector).href, `https://example.test/project/${name}`)
    const file = readFileSync(`public/${name}`)
    assert.equal(offline.querySelector(selector).href, `data:image/${type};base64,${file.toString('base64')}`)
    if (type === 'png') assert.equal(`${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`, size)
  }
})

test('the Music page paints before the catalog and waits for the desktop and its first app', async t => {
  const html = await mixerPage('waterfallmusic')
  for (const name of ['mixer', 'duet']) assert.doesNotMatch(await mixerPage(name), /music-opening|music-icon/)
  const start = async (desk, song) => {
    const dom = new JSDOM(html, { runScripts: 'outside-only' })
    const { window } = dom
    t.after(() => window.close())
    const { document } = window
    const [entry, pictures, tape, worker] = document.scripts
    const pads = document.getElementById('music-pad-processor')
    assert.equal(pads.type, 'text/plain')
    assert.match(pads.textContent, /registerProcessor\(["']music-pad["']/)
    assert.ok(pads.textContent.length < 200000, 'recordings stay in the host')
    assert.equal(pictures.id, 'desktop-pictures')
    assert.equal(worker.id, 'wf33-edit-worker')
    assert.equal(worker.type, 'text/plain')
    assert.match(worker.textContent, /\.onmessage\s*=/)
    assert.equal(tape.id, 'four-processor')
    assert.equal(tape.type, 'text/plain')
    assert.match(tape.textContent, /registerProcessor\(["']waterfall-four["']/)
    assert.ok(entry.textContent.length < 32 * 1024, 'Keep instruments out of the opening script')
    new Script(entry.textContent).runInContext(dom.getInternalVMContext())
    assert.equal(typeof window.waterfallMusicReady?.then, 'function')
    const screen = document.querySelector('music-opening')
    assert.equal(screen.querySelector('[data-status]').textContent, 'Loading instruments…')
    assert.ok(screen.querySelector('[slot=caption]').textContent.includes(`v${manifest('.').version}`))
    assert.match(screen.querySelector('[slot=landscape]').src, /^data:image\/svg\+xml;base64,/)
    assert.ok(screen.compareDocumentPosition(entry) & window.Node.DOCUMENT_POSITION_FOLLOWING)
    window.waterfallMusic = desk
    window.waterfallMusicOpening = song
    if (desk) document.getElementById('waterfallmusic').innerHTML = '<div class="backdrop"></div>'
    await screen.updateComplete
    await new Promise(resolve => setImmediate(resolve))
    return screen
  }
  let ready
  const updateComplete = new Promise(resolve => { ready = resolve })
  const shell = { updateComplete }
  const opening = await start({ shell })
  const page = opening.ownerDocument.defaultView
  let settled = false
  page.waterfallMusicReady.then(() => { settled = true })
  assert.ok(opening.isConnected)
  assert.match(opening.textContent, /Opening studio/)
  assert.equal(opening.shadowRoot.querySelector('h1').textContent, 'WaterfallMusic')
  let finish
  shell.updateComplete = new Promise(resolve => { finish = resolve })
  ready(false) // The shell has rendered and queued the update that opens MIDI Mixer.
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(opening.isConnected)
  assert.equal(settled, false)
  finish(true)
  assert.equal(await page.waterfallMusicReady, page.waterfallMusic)
  assert.ok(!opening.isConnected)
  assert.ok(opening.ownerDocument.querySelector('.backdrop'))
  assert.match((await start()).textContent, /Reload/)

  // The song of the last visit is still on its way, so there is no desk yet.
  for (const found of [true, false]) {
    let arrive
    const waiting = await start(undefined, new Promise(resolve => { arrive = resolve }))
    assert.ok(waiting.isConnected)
    assert.match(waiting.textContent, /Restoring your song/)
    assert.doesNotMatch(waiting.textContent, /Reload/)
    if (found) waiting.ownerDocument.defaultView.waterfallMusic = { shell: { updateComplete: Promise.resolve(true) } }
    const tab = waiting.ownerDocument.defaultView
    arrive()
    assert.equal(await tab.waterfallMusicReady, tab.waterfallMusic)
    assert.equal(waiting.isConnected, !found)
    if (!found) assert.match(waiting.textContent, /Reload/)
  }

  let rejectSong
  const refused = await start(undefined, new Promise((_, reject) => { rejectSong = reject }))
  rejectSong(Error('Opening failed'))
  assert.equal(await refused.ownerDocument.defaultView.waterfallMusicReady, undefined)
  assert.match(refused.textContent, /Reload/)

  const closedDesk = await start({ closed: true, shell })
  assert.equal(await closedDesk.ownerDocument.defaultView.waterfallMusicReady, undefined)
  assert.match(closedDesk.textContent, /Reload/)

  for (const queued of [false, true]) {
    let done, fail, closed = 0
    const shell = { updateComplete: new Promise((resolve, reject) => { done = resolve; fail = reject }) }
    const failed = await start({
      shell,
      close() {
        closed++
        if (queued) throw Error('Interrupted cleanup')
        failed.ownerDocument.querySelector('.backdrop').remove()
      },
    })
    if (queued) {
      shell.updateComplete = new Promise((_, reject) => { fail = reject })
      done(false)
      await new Promise(resolve => setImmediate(resolve))
      assert.ok(failed.isConnected)
    }
    fail(Error('Desktop render failed'))
    assert.equal(await failed.ownerDocument.defaultView.waterfallMusicReady, undefined)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(closed, 1)
    assert.ok(failed.isConnected)
    assert.equal(failed.ownerDocument.querySelector('.backdrop'), null)
    const status = failed.shadowRoot.querySelector('[role=status]')
    assert.match(status.querySelector('slot').assignedNodes()[0].textContent, /couldn’t start/)
    assert.ok(failed.hasAttribute('failure'))
    assert.equal(failed.querySelector('button').textContent, 'Reload')
    assert.ok(failed.querySelector('[slot=landscape]'))
    assert.ok(status.querySelector('span').hidden)
  }
})

test('two copies of Falls Forever edit independent snapshots and show independent playheads', t => {
  const { api, roots, window, listeners } = fixture(t)
  const id = 'foreverfalls'
  const initial = { [id]: api.fresh(id), millwheel: api.fresh('millwheel') }
  const snapshots = [initial, initial]
  const calls = [0, 0]
  const draw = (i, tick = 0) => api.render(api.devicePanel(snapshots[i], id, next => {
    snapshots[i] = next
    calls[i]++
    draw(i, tick)
  }, { running: true, tick, tempo: 120 }), roots[i])
  roots.forEach((root, i) => {
    api.adoptStyles(root, [api.deviceStyles])
    draw(i)
  })
  const [a, b] = roots
  const phase = root => root.querySelector('.scope svg g[transform]').getAttribute('transform')
  a.querySelector('.power').click()
  assert.equal(a.querySelector('.power').getAttribute('aria-pressed'), 'true')
  assert.equal(b.querySelector('.power').getAttribute('aria-pressed'), 'false')
  assert.equal(phase(a), phase(b))
  draw(0, 4.5)
  assert.notEqual(phase(a), phase(b))
  const rate = b.querySelector('input[aria-label="Rate"]')
  rate.value = '0'
  rate.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.equal(snapshots[1][id].patch.rate, 0)
  assert.equal(snapshots[0][id].patch.rate, 3)
  assert.equal(initial[id].patch.rate, 3)
  assert.equal(initial[id].on, false)
  assert.deepEqual(calls, [1, 1])
  assert.equal(api.readRack(snapshots[1]).millwheel.strip, 'Master')
  const detached = a.querySelector('.power')
  api.render(api.nothing, a)
  detached.click()
  b.querySelector('.power').click()
  assert.deepEqual(calls, [1, 2])
  assert.equal(snapshots[1][id].on, true)
  assert.equal(snapshots[1][id].patch.rate, 0)
  api.render(api.nothing, b)
  assert.deepEqual(listeners, [])
})

test('insert power and guitar patch edits stay in their own roots', t => {
  const { api, roots: [a, b], window, listeners } = fixture(t)
  let rack = {}
  const patch = {}
  api.render(api.devicePanel(rack, 'millwheel', next => { rack = next }), a)
  api.render(api.guitarFace('Amp', patch, values => Object.assign(patch, values)), b)
  assert.equal(a.querySelector('select[aria-label="Input strip"]'), null)
  a.querySelector('.power').click()
  assert.equal(api.readRack(rack).millwheel.on, true)
  assert.deepEqual(patch, {})
  b.querySelector('button[aria-label="Amp"]').click()
  assert.deepEqual(patch, { audioAmpBypass: 1 })
  assert.deepEqual(Object.keys(rack), ['millwheel'])
  assert.equal(window.document.querySelector('button'), null)
  api.render(api.nothing, a)
  api.render(api.nothing, b)
  assert.deepEqual(listeners, [])
})

test('a host can name the strips in the Input menu without changing what a choice saves', t => {
  const { api, roots: [a, b], window } = fixture(t)
  let rack = {}
  const change = next => { rack = next }
  api.render(api.devicePanel(rack, 'headwater', change, { stripName: id => 'Audio · ' + id }), a)
  api.render(api.devicePanel(rack, 'headwater', change), b)
  const [named, plain] = [a, b].map(root => root.querySelector('select[aria-label="Input strip"]'))
  const names = select => [...select.options].map(option => option.textContent)
  assert.ok(names(plain).includes('Drums'))
  assert.deepEqual(names(named), names(plain).map(id => 'Audio · ' + id))
  assert.equal(named.selectedOptions[0].textContent, 'Audio · Wf33')
  named.selectedIndex = names(plain).indexOf('Drums')
  named.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.equal(api.readRack(rack).headwater.source, 'Drums')
})

test('mute, solo, dry off and level zero add no warning to the instrument', async t => {
  const { outputFiles: [code] } = await bundle(`export { devicePanel } from '@waterfallmusic/sdk/constellation/faces/host'
    export { deviceStrips, stripTitle } from '@waterfallmusic/sdk/channel-title'
    export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { mixKey } from '@waterfallsim/studio/scene/mixer'
    export { render } from 'lit'`)
  const { api, roots: [a] } = fixture(t, code.text)
  const { mixKey } = api
  let id = 'trailglass'
  const project = new api.MusicProject()
  t.after(() => project.close())
  const alert = async () => {
    const { constellation } = project
    api.render(api.devicePanel(id, { settings: { ...project.settings, constellation }, ...api.deviceStrips(project, id) }), a)
    const panel = a.firstElementChild
    await panel.updateComplete
    return panel.shadowRoot.querySelector('[role=status]')?.textContent.trim() ?? ''
  }
  const mute = (bus, on = 1) => project.tune({ [mixKey(bus, 'Mute')]: on })
  project.renameAudio(1, 'Lead')
  project.setConstellation({ [id]: { ...api.fresh(id), on: true, channel: 2 } })
  project.routeAudio(2, 'Falls')
  const { title } = project.constellationReceivers().find(slot => slot.id === id)
  assert.ok(project.audioInputSources().get('Falls').some(source => source.label === title), 'The sound goes to this strip')
  assert.deepEqual({ ...api.deviceStrips(project, id).output }, { bus: 'Falls', title: 'Lead' })
  assert.equal(await alert(), '')
  mute('Synth')
  assert.equal(await alert(), '', 'Another strip does not matter')
  mute('Falls')
  assert.equal(await alert(), '')
  mute('Falls', 0)
  project.tune({ [mixKey('Falls', 'Dry')]: -60 })
  assert.equal(await alert(), '')
  project.setConstellation({ [id]: { ...project.constellation[id], level: 0 } })
  assert.equal(await alert(), '')
  project.routeAudio(2, 'off')
  assert.equal(await alert(), '', 'The track says that it has no output')
  // Without a MIDI channel it plays on its own strip.
  project.setConstellation({ [id]: { ...project.constellation[id], channel: 0 } })
  assert.equal(await alert(), '')
  // One that plays its own pattern follows the track it is placed on.
  id = Object.keys(api.devices).find(id => api.devices[id].kind === 'instrument' && !api.devices[id].midi)
  project.routeAudio(2, 'Falls')
  project.placements.place('constellation:' + id, 2, () =>
    project.setConstellation({ ...project.constellation, [id]: { ...api.fresh(id), on: true } }))
  assert.equal(api.deviceStrips(project, id).output.bus, 'Falls')
  assert.equal(await alert(), '')
  mute('Falls')
  assert.equal(await alert(), '')
})

test('the chain editor and the picker preview use the strip names and the right output', async t => {
  const { outputFiles: [code] } = await bundle(`export { deviceView, previewDevice } from '@waterfallmusic/sdk/track-device-view'
    export { trackDevices } from '@waterfallmusic/sdk/track-devices'
    export { stripTitle } from '@waterfallmusic/sdk/channel-title'
    export { fresh } from '@waterfallmusic/sdk/constellation/bank'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { MusicTransport } from '@waterfallmusic/sdk/transport'
    export { mixKey } from '@waterfallsim/studio/scene/mixer'
    export { render } from 'lit'`)
  const { api, roots, window } = fixture(t, code.text)
  popovers(window)
  const project = new api.MusicProject()
  const transport = new api.MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  project.renameAudio(1, 'Lead')
  project.setConstellation({
    trailglass: { ...api.fresh('trailglass'), on: true, channel: 2 },
    millwheel: { ...api.fresh('millwheel'), on: true },
  })
  project.routeAudio(2, 'Falls')
  project.tune({ [api.mixKey('Synth', 'Mute')]: 1 })
  const instrument = api.trackDevices(project, 2).find(({ entry }) => entry.key === 'constellation:trailglass')
  const draw = async view => {
    api.render(view, roots[0])
    const panel = roots[0].querySelector('music-trailglass-studio, music-millwheel-studio')
    await panel.updateComplete
    return panel.shadowRoot
  }
  const views = {
    chain: () => api.deviceView(project, transport, instrument),
    preview: () => api.previewDevice(project, transport, 2, instrument.entry.key),
  }
  const warning = async view => (await draw(view())).querySelector('[role=status]')?.textContent.trim() ?? ''
  for (const [name, view] of Object.entries(views)) {
    assert.equal(await warning(view), '', name + ' ignores a strip it does not play on')
    project.tune({ [api.mixKey('Falls', 'Mute')]: 1 })
    assert.equal(await warning(view), '', name)
    project.tune({ [api.mixKey('Falls', 'Mute')]: 0 })
  }
  const preview = await draw(api.previewDevice(project, transport, 2, 'constellation:millwheel'))
  assert.ok(![...preview.querySelectorAll('music-dropdown')].some(menu => /Input strip|Output/.test(menu.label)))
  assert.equal(preview.querySelector('[role=status]')?.textContent.trim() ?? '', '')
})

test('only the original strip effect requests a live project snapshot', async t => {
  const { outputFiles: [code] } = await bundle(`export { deviceView } from '@waterfallmusic/sdk/track-device-view'
    export { addStripDevice, stripDevices } from '@waterfallmusic/sdk/track-devices'
    export { MusicProject } from '@waterfallmusic/sdk/project'`)
  const { api } = fixture(t, code.text)
  const project = new api.MusicProject()
  t.after(() => project.close())
  const bus = project.addAudioTrack()
  const original = api.addStripDevice(project, bus, 'strip:EQ')
  const copy = api.addStripDevice(project, bus, 'strip:EQ')
  const devices = api.stripDevices(project, bus)
  const face = uid => api.deviceView(project, { playing: true }, devices.find(d => d.uid === uid))
  const live = t.mock.getter(project, 'live')
  face(copy)
  assert.equal(live.mock.callCount(), 0)
  face(original)
  assert.ok(live.mock.callCount() > 0)
})

test('the panel of a playing device follows the pass that its own song repeats', async t => {
  const { outputFiles: [code] } = await bundle(`export { deviceView } from '@waterfallmusic/sdk/track-device-view'
    export { trackDevices } from '@waterfallmusic/sdk/track-devices'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { renderParts } from '@waterfallmusic/sdk/transport'
    export { render } from 'lit'`)
  const { api, roots: [root], window } = fixture(t, code.text)
  // The renderer only needs the shape of an AudioBuffer.
  window.AudioBuffer = class {
    constructor({ length }) { this.sides = [0, 1].map(() => new window.Float32Array(length)) }
    getChannelData(side) { return this.sides[side] }
  }
  const project = new api.MusicProject()
  t.after(() => project.close())
  const { sequence } = project
  // Three scenes of four steps in a pass of one bar, or 16 steps. The second pass goes on
  // from the first, so it begins with the second scene.
  const patch = { repeats: 1, count: 3, span1: 4, span2: 4, span3: 4, mix: 0 }
  sequence.setChain(1, { ...sequence.chain(1), order: ['driftbank'], patches: { driftbank: patch } })
  const seconds = step => (step * 15) / sequence.tempo
  const scene = step => {
    const [device] = api.trackDevices(project, 1).filter(({ entry }) => entry.key === 'chain:driftbank')
    api.render(api.deviceView(project, { playing: true, position: seconds(step) }, device), root)
    const lamps = [...root.querySelectorAll('music-key[label^="Edit scene "]')].map(lamp => lamp.hasAttribute('data-live'))
    assert.equal(lamps.filter(Boolean).length, 1)
    return 1 + lamps.indexOf(true)
  }
  api.renderParts(project, true)
  // The same place in the opening and, after its end, in the pass that repeats.
  assert.deepEqual([2, 14, 16 + 2].map(scene), [1, 1, 2])
})

// While a worker plays a turn of a dial, the song may play the turn before. After Random that
// would be a sound of the throw before, so Random has to tell the song that it is a new one.
test('Random on Abyssal Engine is a new sound to the song, and a fader move is not', async t => {
  const { outputFiles: [code] } = await bundle(`export { deviceView } from '@waterfallmusic/sdk/track-device-view'
    export { trackDevices } from '@waterfallmusic/sdk/track-devices'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { render } from 'lit'`)
  const { api, roots: [root], window } = fixture(t, code.text)
  const project = new api.MusicProject()
  t.after(() => project.close())
  const { sequence } = project
  sequence.setChain(1, { ...sequence.chain(1), order: ['abyssal'] })
  const device = () => api.trackDevices(project, 1).find(({ entry }) => entry.key === 'chain:abyssal')
  const patch = () => JSON.stringify(sequence.chainPatch(1, 'abyssal'))
  const draw = () => api.render(api.deviceView(project, { playing: false }, device()), root)
  draw()
  let before = patch()
  const { epoch } = sequence
  const fader = root.querySelector('.ab-strip-lane[data-lane="33"] input')
  fader.value = '31'
  fader.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.notEqual(patch(), before)
  assert.equal(sequence.epoch, epoch)
  draw()
  before = patch()
  ;[...root.querySelectorAll('.ab-shell-latch')].find(key => key.textContent.trim() === 'Random').click()
  assert.notEqual(patch(), before)
  assert.notEqual(sequence.epoch, epoch)
})

test('changing instruments disconnects the old editor and retains host MIDI assignments', t => {
  const { api, roots: [a] } = fixture(t)
  let rack = {}
  const draw = id => api.render(api.devicePanel(rack, id, next => {
    rack = next
    draw(id)
  }), a)
  draw('foreverfalls')
  const previous = a.querySelector('.power')
  for (const id of ['trailglass', 'gritmill', 'stackshack', 'tinharp', 'cascade8']) {
    for (const channel of [16, 1, 0]) {
      const slot = api.fresh(id)
      slot.channel = channel
      if (id === 'cascade8') slot.patch.noteSource = Number(channel > 0)
      rack = { [id]: slot, millwheel: api.fresh('millwheel') }
      const original = JSON.stringify(rack)
      draw(id)
      assert.equal(a.querySelector('[aria-label="Sequence input"], [aria-label="Trigger source"], input[type="file"]'), null, id)
      previous.click()
      assert.equal(JSON.stringify(rack), original)
      a.querySelector('.patches button').click()
      const saved = api.readRack(rack)
      assert.equal(saved[id].channel, channel)
      assert.equal(saved[id].on, false)
      assert.deepEqual(saved.millwheel, api.fresh('millwheel'))
      if (id === 'cascade8') assert.equal(saved[id].patch.noteSource, Number(channel > 0))
      assert.equal(rack.foreverfalls, undefined)
    }
  }
  api.render(api.nothing, a)
})

test('under a titlebar every illustrated face keeps its artwork and leaves out the power and the programs', t => {
  const { api, roots: [a, b] } = fixture(t)
  const count = (root, selector) => root.querySelectorAll(selector).length
  for (const id of api.ids) {
    const draw = (root, transport) => api.render(api.devicePanel({}, id, () => assert.fail('unexpected edit'), transport), root)
    draw(a)
    draw(b, { titled: true })
    assert.equal(count(a, '.power'), 1, id)
    assert.ok(count(a, '.patches button') > 1, id)
    assert.equal(count(b, '.power, .patches'), 0, id)
    assert.equal(count(b, '.in-titlebar[hidden]'), 2, id + ' draws them in the wrong place')
    for (const kept of ['.instrument-name', '.scope', 'input', 'select'])
      assert.equal(count(b, kept), count(a, kept), id + ' ' + kept)
  }
})

test('a program changes only the settings of its device and leaves undo to the host', t => {
  const { api, roots: [a] } = fixture(t)
  const slot = api.fresh('trailglass')
  slot.patch.transpose = 2
  let rack = { trailglass: { ...slot, channel: 5 } }
  const draw = () => api.render(api.devicePanel(rack, 'trailglass', next => {
    rack = next
    draw()
  }), a)
  draw()
  const keys = () => [...a.querySelectorAll('.patches button')]
  const names = () => keys().map(key => key.textContent.trim())
  const before = names()
  assert.equal(before.at(-1), 'Reset')
  keys()[0].click()
  assert.notDeepEqual(rack.trailglass.patch, slot.patch)
  assert.equal(rack.trailglass.channel, 5)
  assert.deepEqual(names(), before, 'no key for undo appears')
})

test('Millwheel Meltdown shows the value that a program brings to the selected step', t => {
  const { api, roots: [a] } = fixture(t)
  let rack = { millwheel: api.fresh('millwheel') }
  const draw = () => api.render(api.devicePanel(rack, 'millwheel', next => { rack = next; draw() }), a)
  draw()
  const cell = a.querySelector('[aria-label="Cutoff step 1"]')
  const shown = () => a.querySelector('.scope output:not([hidden])')?.textContent
  cell.focus()
  assert.equal(shown(), '01 · ' + cell.getAttribute('aria-valuetext'))
  const before = shown()
  // A key or a controller can recall a program while the step keeps its focus.
  const program = [...a.querySelectorAll('.patches button')].find(b => b.textContent.trim() === 'Brass whistle')
  program.click()
  assert.notEqual(shown(), before)
  assert.equal(shown(), '01 · ' + cell.getAttribute('aria-valuetext'))
  cell.blur()
  draw()
  assert.equal(shown(), undefined)
})

test('Forever Falls keeps its place in the picture when its speed changes', t => {
  const { api, roots: [a] } = fixture(t)
  let rack = { foreverfalls: { ...api.fresh('foreverfalls'), on: true } }
  let tick = 0, running = true
  const draw = () => api.render(
    api.devicePanel(rack, 'foreverfalls', next => { rack = next; draw() }, { running, tick, tempo: 120 }), a)
  const place = () => Number(a.querySelector('.scope svg g[transform]').getAttribute('transform').match(/[\d.]+/)[0])
  const press = name => [...a.querySelectorAll('.scope button')].find(b => b.textContent === name).click()
  const at = next => { tick = next; draw(); return place() }
  const start = at(0)
  press('Rise')
  const moved = at(10)
  assert.ok(moved > start)
  press('Hold')
  assert.equal(place(), moved)
  assert.equal(at(30), moved)
  press('Fall')
  assert.equal(place(), moved)
  assert.ok(at(31) < moved)
  // Stop goes back to the beginning, like the sound.
  running = false
  assert.equal(at(0), start)
})

test('routed dials identify their sender and drop the label when disconnected', t => {
  const { api, roots: [a] } = fixture(t)
  const source = api.fresh('cascade8')
  source.on = true
  source.destinations[1] = 'trailglass/transpose'
  const draw = rack => api.render(api.devicePanel(rack, 'trailglass', () => assert.fail('unexpected edit')), a)
  draw(api.readRack({ cascade8: source }))
  assert.equal(a.querySelectorAll('.sender').length, 1)
  assert.match(a.querySelector('.sender').textContent, / · 2$/)
  draw({})
  assert.equal(a.querySelector('.sender'), null)
  // A host can freeze the rack but still edit individual destinations.
  Object.freeze(source.patch)
  const rack = Object.freeze({ cascade8: Object.freeze(source) })
  draw(rack)
  assert.match(a.querySelector('.sender').textContent, / · 2$/)
  source.destinations[1] = ''
  draw(rack)
  assert.equal(a.querySelector('.sender'), null)
})

test('the public range control speaks a formatted value and still emits numeric edits', t => {
  const { api, roots: [a, b], window } = fixture(t)
  const edits = []
  const field = { label: 'Time', value: 3, min: 0, max: 8, step: 1, unit: 'ms', tip: 'Delay',
    change: value => edits.push(value) }
  api.render(api.rangeInput({ ...field, valueText: 'Dotted eighth' }), a)
  api.render(api.rangeInput(field), b)
  const input = a.querySelector('input')
  assert.equal(input.getAttribute('aria-valuetext'), 'Dotted eighth')
  assert.equal(b.querySelector('input').getAttribute('aria-valuetext'), '3 ms')
  input.value = '5'
  input.dispatchEvent(new window.Event('input', { bubbles: true }))
  assert.deepEqual(edits, [5])
  assert.equal(b.querySelector('input').value, '3')
  // The host may restore the old value in another view before repaint.
  api.render(api.rangeInput(field), a)
  assert.equal(a.querySelector('input'), input)
  assert.equal(input.valueAsNumber, 3)
  assert.equal(input.getAttribute('aria-valuetext'), '3 ms')
  assert.deepEqual(edits, [5])
})

test('Riffle commits a stroke once, follows the host clock and cancels a stale edit', async t => {
  const { api, roots: [root], window } = fixture(t)
  const effect = api.deviceBank.get('riffle')
  const score = { length: 32, bars: 2, tempo: 137, channel: 1, notes: [], controls: [] }
  let patch = api.defaultsFor(effect), tick = -1, edits = 0
  const draw = () => api.render(api.rackPanel(effect, score, patch, (values, expected) => {
    assert.deepEqual(expected, patch)
    patch = api.patchFor(effect, { ...patch, ...values })
    edits++
    draw()
  }, { tick, now: () => tick }), root)
  draw()
  const lane = root.querySelector('music-step-lane')
  await lane.updateComplete
  const grid = lane.shadowRoot.querySelector('[role=group]')
  grid.getBoundingClientRect = () => ({ left: 0, bottom: 80, width: 80, height: 80 })
  grid.setPointerCapture = () => {}
  const paint = (type, x, y) => grid.dispatchEvent(Object.assign(new window.MouseEvent(type,
    { clientX: x, clientY: y, bubbles: true, cancelable: true }), { pointerId: 7, isPrimary: true }))
  paint('pointerdown', 1, 1)
  tick = 22
  draw()
  await lane.updateComplete
  assert.equal(lane.position, 3)
  assert.equal(edits, 0)
  paint('pointerup', 79, 79)
  await lane.updateComplete
  assert.equal(edits, 1)
  assert.deepEqual([...lane.values], [8, 7, 6, 5, 4, 3, 2, 1])
  paint('pointerdown', 1, 79)
  paint('pointercancel', 1, 79)
  paint('pointerup', 1, 79)
  paint('pointerdown', 1, 79)
  patch = api.patchFor(effect, { ...patch, slot: 2 })
  draw()
  await lane.updateComplete
  paint('pointerup', 1, 79)
  assert.equal(edits, 1)
  grid.firstElementChild.focus()
  grid.firstElementChild.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Home', bubbles: true }))
  await lane.updateComplete
  assert.equal(lane.values[0], 1)
  assert.equal(edits, 2)

  // Slice Print folds slice 32 to 8 in the shorter view. Paint only step 2.
  const resize = async steps => {
    patch = api.patchFor(effect, { ...patch, steps })
    draw()
    await lane.updateComplete
  }
  await resize(32)
  grid.firstElementChild.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  assert.equal(lane.values[0], 32)
  await resize(8)
  assert.equal(lane.values[0], 8)
  paint('pointerdown', 15, 79)
  paint('pointerup', 15, 79)
  await resize(32)
  assert.deepEqual([...lane.values.slice(0, 2)], [32, 1])
})

test('a titled chain panel leaves factory matching to its titlebar', t => {
  const { api, roots } = fixture(t)
  const model = api.deviceBank.get('bufferbend')
  let reads = 0
  const device = { ...model, get presets() { reads++; return model.presets } }
  const score = { length: 16, tempo: 120, channel: 1, notes: [], controls: [] }
  const draw = (titled, patch = {}) => api.render(api.rackPanel(device, score, patch, () => {}, { titled }), roots[0])
  draw(true)
  assert.equal(reads, 0)
  assert.equal(roots[0].querySelector('.identity'), null)
  assert.throws(() => draw(true, { unknown: 42 }), /unknown/)
  draw(false)
  assert.ok(reads > 0)
  assert.ok(roots[0].querySelector('.identity'))
})

test('two standalone rack editors isolate gesture lanes without opening a MIDI or audio host', t => {
  const { api, roots: [a, b], window, listeners } = fixture(t)
  const instrument = api.deviceBank.get('abyssal')
  assert.ok(instrument && instrument.panelOnly)
  const score = Object.freeze({ length: 16, tempo: 120, channel: 1, notes: [], controls: [] })
  const original = Object.freeze(api.defaultsFor(instrument))
  const mount = root => {
    api.adoptStyles(root, [api.rackStyles])
    let patch = original
    const update = (values, expected) => {
      if (expected && Object.entries(expected).some(([key, value]) => patch[key] !== value)) return
      patch = api.patchFor(instrument, { ...patch, ...values })
      draw()
    }
    const draw = () => api.render(api.rackPanel(instrument, score, patch, update), root)
    draw()
    assert.equal(root.querySelectorAll('.ab-strip-lane').length, 8)
    assert.equal(root.querySelectorAll('.deviceControls, input[type=file], audio').length, 0)
    return () => patch
  }
  const left = mount(a), right = mount(b)
  const lane = a.querySelector('.ab-strip-lane:not([data-picked])')
  const key = lane.dataset.lane
  lane.querySelector('button').click()
  assert.equal(left().lane, Number(key))
  const input = a.querySelector('input[data-key="v' + key + '"]')
  const next = original['v' + key] === 34 ? 35 : 34
  input.value = String(next)
  input.dispatchEvent(new window.Event('input', {bubbles: true}))
  assert.equal(left()['v' + key], next)
  assert.equal(right(), original)
  assert.equal(window.document.querySelector('audio, button'), null)
  api.render(api.nothing, a)
  api.render(api.nothing, b)
  assert.deepEqual(listeners, [])
})

test('illustrated dials keep numeric IDs and the latest host callback without registering the picker', t => {
  const { api, window, roots: [a, b] } = fixture(t)
  const choices = Object.freeze(['Low pass', 'High pass', 'Band pass', 'Notch'])
  const field = { key: 'filter', label: 'Filter type', min: -2, step: 2, choices }
  const unexpected = () => assert.fail('stale or invalid edit')
  assert.equal(api.illustratedDial(field, 0, unexpected), undefined)
  window.customElements.define('face-picker', class extends window.HTMLElement {})
  assert.equal(api.illustratedDial({ ...field, choices: ['Low pass', 'Custom'] }, 0, unexpected), undefined)
  assert.equal(api.illustratedDial({ ...field, choices: ['Play', 'Hold'] }, 0, unexpected), undefined)
  assert.equal(api.illustratedDial({ ...field, choices: ['Sine', 'High pass'] }, 0, unexpected), undefined)
  assert.equal(api.illustratedDial(field, 1, unexpected), undefined)
  const edits = []
  const draw = (root, value, change) => api.render(api.illustratedDial(field, value, change), root)
  draw(a, 0, unexpected)
  draw(b, -2, unexpected)
  const picker = a.querySelector('face-picker')
  const peer = b.querySelector('face-picker')
  assert.equal(picker.options, peer.options)
  assert.equal(picker.setting, 'filter')
  assert.equal(picker.hasAttribute('compact'), true)
  assert.deepEqual(Array.from(picker.options, o => o.id), ['-2', '0', '2', '4'])
  assert.ok(picker.options.every(o => o.thumbnail && o.diagram))
  draw(a, 2, n => edits.push(n))
  assert.equal(a.querySelector('face-picker'), picker)
  assert.equal(peer.value, '-2')
  for (const detail of ['missing', '', '2', '0']) picker.dispatchEvent(new window.CustomEvent('choose', { detail }))
  assert.deepEqual(edits, [0])
})

test('rack picture menus retain each model’s original code for the same filter', t => {
  const { api, window, roots: [root] } = fixture(t)
  window.customElements.define('face-picker', class extends window.HTMLElement {})
  const score = { notes: [], controls: [], channel: 1, tempo: 120, length: 16 }
  for (const [id, key, code] of [['rushcut', 'kickFilter', 2], ['spectraveil', 'mode', 1], ['ionbath', 'filter', 2], ['rivetroll', 'filter', 1], ['stonejar', 'filter', 2]]) {
    const device = api.deviceBank.get(id)
    const patch = { ...api.defaultsFor(device), [key]: 0 }
    const edits = []
    api.render(api.rackPanel(device, score, patch, value => edits.push(value)), root)
    const selectors = root.querySelectorAll('face-picker[data-setting="' + key + '"]')
    assert.ok(selectors.length, id)
    for (const picker of selectors) {
      const row = picker.options.find(o => o.label === 'Band pass')
      assert.equal(row.id, String(code), id)
      picker.dispatchEvent(new window.CustomEvent('choose', { detail: row.id }))
      assert.deepEqual({ ...edits.pop() }, { [key]: code }, id)
      assert.equal(patch[key], 0)
    }
  }
})

test('controller destinations leave volume, pan and expression to the channel strip', t => {
  const { api, window, roots: [root] } = fixture(t)
  const score = { notes: [], channel: 1, tempo: 120, length: 16,
    controls: [{ at: 0, cc: 74, value: 51 }, { at: 1, cc: 7, value: 90 }] }
  function mount(id, values = {}) {
    const device = api.deviceBank.get(id)
    const edits = []
    const draw = patch => api.render(api.rackPanel(device, score, patch, value => edits.push({ ...value }), { tick: 2 }), root)
    draw({ ...api.defaultsFor(device), ...values })
    return { edits, draw, device }
  }
  const labels = select => Array.from(select.options, o => o.text.trim())
  for (const [id, count, face] of [['tideglass', 8, 0], ['windsock', 5, 1]]) {
    const { edits, device } = mount(id)
    const menus = [...root.querySelectorAll('select')].filter(s => labels(s).includes('CC 74'))
    assert.equal(menus.length, count + face, id)
    for (const menu of menus) {
      assert.equal(menu.options.length, 118)
      for (const cc of [7, 10, 11]) assert.ok(!labels(menu).includes('CC ' + cc), id)
      // The remaining entries keep their saved numbers.
      menu.value = '13'
      assert.equal(menu.selectedOptions[0].text.trim(), 'CC 12')
      menu.dispatchEvent(new window.Event('change', { bubbles: true }))
      assert.deepEqual(Object.values(edits.pop()), [13])
    }
    // A raw editor value for a strip controller displays as Off.
    const key = device.dials.find(f => f.reserved).key
    mount(id, { [key]: 8 })
    const title = device.title + ' ' + device.dials.find(f => f.key === key).label
    assert.equal(root.querySelector(`select[aria-label="${title}"]`).selectedOptions[0].text.trim(), 'Off')
  }
  for (const [id, label, key] of [['foamcurve', 'Target 2', 'cc2'], ['conduit', 'D destination', 'addressD']]) {
    const { edits, draw, device } = mount(id, { [key]: 6 })
    const name = device.title + ' ' + label
    const slide = value => {
      const input = root.querySelector(`input[aria-label="${name}"]`)
      input.value = String(value)
      input.dispatchEvent(new window.Event('input', { bubbles: true }))
      const edit = edits.pop()
      draw({ ...api.defaultsFor(device), ...edit })
      return edit[key]
    }
    // Arrow keys and drags pass over the strip's controllers both ways.
    assert.deepEqual([7, 9, 10, 11, 10, 7].map(slide), [8, 9, 12, 9, 12, 6])
  }
  const { edits } = mount('conduit')
  root.querySelector('button[aria-label="Learn CC for socket D"]').click()
  assert.deepEqual(edits, [{ addressD: 74, valueD: 51 }])
})

test('a control leaves the panel while its mode does not use it, and keeps its value', t => {
  const { api, roots } = fixture(t)
  const dial = (key, label, more) => ({ key, label, min: 0, max: 9, step: 1, value: 4, ...more })
  const device = {
    id: 'test-shown', title: 'Test', help: '', kind: 'effect', accent: '', surface: '', presets: [],
    dials: [
      dial('mode', 'Mode', { value: 0, max: 1, choices: ['Free', 'Song'] }),
      dial('free', 'Free time', { shown: p => p.mode === 0 }),
      dial('beat', 'Beat', { advanced: true, shown: p => p.mode === 1 }),
    ],
    face: () => api.nothing,
  }
  let patch = { mode: 0, free: 7, beat: 4 }
  const change = p => { patch = { ...patch, ...p } }
  const labels = () => {
    const score = { notes: [], controls: [], length: 16, tempo: 120, channel: 1 }
    api.render(api.rackPanel(device, score, patch, change), roots[0])
    return [...roots[0].querySelectorAll('.deviceControls label')].map(el => el.title)
  }
  assert.deepEqual(labels(), ['Test Mode', 'Test Free time'])
  patch = { ...patch, mode: 1 }
  assert.deepEqual(labels(), ['Test Mode', 'Test Beat'])
  patch = { ...patch, mode: 0 }
  assert.deepEqual(labels(), ['Test Mode', 'Test Free time'])
  assert.equal(patch.free, 7)
})

test('a dragged slider stays under the hand while other controls come and go', async t => {
  const { api, window, roots: [root] } = fixture(t)
  const score = { notes: [], controls: [], length: 16, tempo: 120, channel: 1 }
  // Each drag crosses the value that brings or hides another control, and ends on its far side.
  for (const [id, label, drag, program] of [
    ['windsock', 'Fall', [0.0625, 1, 4]],
    ['windsock', 'Rise', [0.0625, 0, 4]],
    ['stillroom', '1 · Smear', [5, 0, 5, 30, 0]],
    ['rockecho', 'Echo limit', [3, 1, 4, 1]],
    ['orbitloom', 'A · path', [2, 12, 3, 12], 'Opal Transit'],
  ]) {
    const device = api.deviceBank.get(id)
    const { key } = device.dials.find(d => d.label === label)
    let patch = { ...api.defaultsFor(device), ...device.presets.find(p => p.name === program)?.patch }
    // Start where the other control is on the near side.
    if (id === 'windsock') patch.rise = patch.fall = 0
    const draw = () => api.render(api.rackPanel(device, score, patch, change), root)
    function change(values) { patch = { ...patch, ...values }; draw() }
    draw()
    const labels = () => [...root.querySelectorAll('.deviceControls label')].map(el => el.title)
    const name = device.title + ' ' + label
    const slider = [...root.querySelectorAll('.deviceControls input')].find(el => el.getAttribute('aria-label') === name)
    const before = labels(), wanted = { ...patch }
    const point = (el, type) => el.dispatchEvent(Object.assign(
      new window.MouseEvent(type, { bubbles: true, composed: true }), { pointerId: 1 }))
    point(slider, 'pointerdown')
    for (const value of drag) {
      slider.value = String(value)
      slider.dispatchEvent(new window.Event('input', { bubbles: true }))
      wanted[key] = value
      assert.deepEqual(patch, wanted, name + ' at ' + value)
      assert.ok(slider.isConnected, name + ' at ' + value)
      assert.equal(slider.getAttribute('aria-label'), name)
      // A control that came or went before the slider would move it away from the pointer.
      assert.deepEqual(labels(), before, name + ' at ' + value)
    }
    point(window, 'pointerup')
    await new Promise(done => window.setTimeout(done, 5))
    assert.notDeepEqual(labels(), before, name + ' let go')
    assert.ok(slider.isConnected)
    api.render(api.nothing, root)
  }
})

test('Cascade Eight shows a supplied MIDI attack', t => {
  const { api, roots: [root] } = fixture(t)
  const slot = { ...api.fresh('cascade8'), channel: 3, on: true }
  slot.patch.noteSource = 1
  const draw = noteEvent => api.render(api.devicePanel({ cascade8: slot }, 'cascade8', () => {}, {
    running: true, tick: 12.5, noteEvent,
  }), root)
  draw({ note: 65, velocity: 93, at: 12.25 })
  assert.match(root.textContent, /MIDI 65/)
  draw()
  assert.match(root.textContent, /Note start preview/)
})

test('Riffle keeps folded slices, hidden dice rules and the side selected before unlinking', async t => {
  const { api, roots: [root], window } = fixture(t)
  const id = 'rifflelive'
  let rack = { [id]: { ...api.fresh(id), on: true } }
  // The host stores each edit immediately but redraws only when asked.
  const draw = async patch => {
    rack[id].patch = { ...rack[id].patch, ...patch }
    api.render(api.devicePanel(rack, id, next => { rack = next }, { titled: true, readRack: () => rack }), root)
    const grid = root.querySelector('music-step-lane, music-step-rules')
    await grid.updateComplete
    return grid
  }
  const lane = await draw({ steps: 32 })
  const keys = (...names) => {
    const grid = lane.shadowRoot.querySelector('.grid')
    for (const key of names) grid.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true }))
  }
  keys('End')
  await draw({ steps: 8 })
  assert.equal(lane.values[0], 7)
  keys('ArrowRight', 'End')
  await draw({ steps: 32 })
  assert.deepEqual([...lane.values.slice(0, 2)], [31, 7])

  await draw({ lane: 1, link: 1 })
  const left = rack[id].patch.left0
  root.querySelector('.rf-link').click()
  root.querySelector('[aria-label="Shift Up"]').click()
  assert.equal(rack[id].patch.link, 0)
  assert.equal(rack[id].patch.left0, left)
  assert.notEqual(rack[id].patch.right0, left)

  const rules = await draw({ lane: 4, rules: 1, rows4: 3, rule4x0: 127 })
  assert.equal(rules.masks[0], 126)
  rules.shadowRoot.querySelector('[aria-label="Allow step 2 row 3"]').click()
  await draw({ rows4: 8 })
  assert.deepEqual([...rules.masks.slice(0, 2)], [127, 4])
  await draw({ rows4: 3 })
  Array.from(root.querySelectorAll('button')).find(el => el.textContent.trim() === 'Allow all').click()
  assert.equal(rack[id].patch.rule4x0, 0)
})

test('a Riffle slider that is held never goes on in another lane or pattern', t => {
  const { api, roots: [root] } = fixture(t)
  const id = 'rifflelive'
  let rack = { [id]: { ...api.fresh(id), on: true } }
  const slider = key => root.querySelector(`.rf-options [data-key="${key}"] input`)
  const draw = patch => {
    rack = { [id]: { ...rack[id], patch: { ...rack[id].patch, ...patch } } }
    api.render(api.devicePanel(rack, id, next => { rack = next }, { titled: true, readRack: () => rack }), root)
  }
  draw({ lane: 5 })
  const gate = slider('gateMin')
  // Its own drag redraws the panel all the time and needs to keep it.
  draw({ gateMin: 30 })
  assert.equal(slider('gateMin'), gate)
  draw({ lane: 6 })
  assert.ok(slider('pitchMin'))
  assert.equal(gate.isConnected, false)
  draw({ lane: 5 })
  const again = slider('gateMin')
  draw({ slot: rack[id].patch.slot ? 0 : 1 })
  assert.equal(again.isConnected, false)
})

test('the Riffle insert edits the host rack through reusable Lit controls, without a file or transport', async t => {
  const { api, roots: [root], window } = fixture(t)
  const id = 'rifflelive'
  let rack = { [id]: { ...api.fresh(id), on:true } }
  const draw = () => api.render(api.devicePanel(rack,id,next=>{ rack=next; draw() },{ titled:true }),root)
  draw()
  const panel = root.querySelector('.rf')
  const press = name => {
    const b=Array.from(panel.querySelectorAll('button')).find(el=>(el.getAttribute('aria-label')??el.textContent.trim())===name)
    assert.ok(b,name)
    b.click()
  }
  assert.equal(panel.querySelector('input[type=file],audio,video'),null)
  assert.equal(panel.querySelector('.rf-status').textContent,'Stopped')
  assert.ok(panel.querySelector('.rf-name .rf-falls'))
  assert.equal(panel.querySelector('.rf-name small').textContent, 'Waterfall Co.')
  const scope = panel.querySelector('music-slice-scope')
  await scope.updateComplete
  assert.deepEqual(Array.from(scope.shadowRoot.querySelectorAll('svg'), svg => svg.getAttribute('aria-label')),
    ['Buffer stereo waveform', 'Output stereo waveform'])
  assert.equal(panel.querySelectorAll('.rf-dir button svg').length, 8)
  assert.equal(panel.querySelectorAll('.rf-nudge button').length, 4)
  assert.equal([...panel.querySelectorAll('music-dropdown')].some(d => d.label === 'Theme'), false)
  assert.equal(rack[id].patch.scope, 1)
  press('Waveform')
  assert.equal(rack[id].patch.scope, 3)
  assert.equal(panel.querySelector('music-slice-scope'), scope)
  press('Scope')
  assert.equal(panel.querySelector('music-slice-scope'), null)
  assert.equal(rack[id].patch.scope, 2)
  press('Waveform')
  assert.equal(rack[id].patch.scope, 0)
  press('Scope')
  assert.equal(rack[id].patch.scope, 1)
  assert.equal(rack[id].level,100)
  const lane=panel.querySelector('music-step-lane')
  await lane.updateComplete
  assert.equal(lane.matrix,true)
  assert.equal(lane.values.length,8)
  const checkMarkers = async (count, first) => {
    await lane.updateComplete
    const icons = lane.shadowRoot.querySelectorAll('[role=slider] b .marker path')
    const directions = panel.querySelectorAll('.rf-dir button svg path')
    assert.equal(icons.length, count)
    assert.equal(directions.length, count)
    for (let i = 0; i < count; i++) {
      assert.equal(icons[i].getAttribute('d'), directions[i].getAttribute('d'))
    }
    if (first) assert.ok(lane.shadowRoot.querySelector('[role=slider]').getAttribute('aria-valuetext').endsWith(first))
  }
  await checkMarkers(8, 'Forward')
  const adjust = label => lane.shadowRoot.querySelector('button[aria-label="' + label + ' value"]').click()
  const initialSlice = lane.values[0]
  adjust('Increase')
  adjust('Increase')
  await lane.updateComplete
  assert.equal(lane.values[0], initialSlice + 2)
  adjust('Decrease')
  adjust('Decrease')
  await lane.updateComplete
  assert.equal(lane.values[0], initialSlice)
  lane.waveform = Float32Array.of(1, 0, .5)
  await lane.updateComplete
  const grid = lane.shadowRoot.querySelector('.grid')
  assert.equal(grid.children[0].getAttribute('role'), 'slider')
  assert.equal(grid.querySelector('.waveform path').getAttribute('d'), 'M2 1v98M10 25v50')
  lane.waveform = undefined
  await lane.updateComplete
  assert.equal(grid.querySelector('.waveform'), null)
  press('Step 1 Forward')
  await checkMarkers(8, 'Reverse')
  press('Step 1 Reverse')
  await checkMarkers(8, 'Mute')
  assert.ok(panel.querySelector('[aria-label="Step 1 Mute"]'))
  press('32 steps')
  await checkMarkers(32)
  press('Shift')
  await checkMarkers(0)
  press('Rules')
  const rules=panel.querySelector('music-step-rules')
  await rules.updateComplete
  assert.equal(rules.masks.length,32)
  rules.shadowRoot.querySelector('button').click()
  assert.equal(rack[id].patch.rule7x0,2**(rules.rows-1))
  await rules.updateComplete
  const surface = rules.shadowRoot.querySelector('[role=group]')
  surface.getBoundingClientRect = () => ({ left: 0, bottom: 10 * rules.rows, width: 320, height: 10 * rules.rows })
  surface.setPointerCapture = () => {}
  const stroke = (type, col, row) => surface.dispatchEvent(Object.assign(new window.MouseEvent(type,
    { clientX: 10 * col + 5, clientY: 10 * (rules.rows - row) - 5, bubbles: true, cancelable: true }),
  { pointerId: 3, isPrimary: true }))
  assert.equal(rules.shadowRoot.querySelector('p'), null)
  stroke('pointerdown', 1, 2)
  const escapeKey = new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true, cancelable: true })
  let escaped = false
  panel.addEventListener('keydown', () => { escaped = true }, { once: true })
  surface.dispatchEvent(escapeKey)
  assert.ok(escapeKey.defaultPrevented && !escaped)
  stroke('pointerup', 1, 2)
  assert.equal(rack[id].patch.rule7x1, 0)
  stroke('pointerdown', 1, 0)
  surface.dispatchEvent(Object.assign(new window.MouseEvent('pointercancel'), { pointerId: 4 }))
  stroke('pointerup', 8, 7)
  for (let i = 0; i < 8; i++) assert.equal(rack[id].patch['rule7x' + (i + 1)], 1 << i)
  press('Rules')
  press('Roll')
  press('Hold')
  press('Freeze')
  press('Copy')
  press('Pattern 10')
  press('Paste')
  assert.equal(rack[id].patch.steps,32)
  assert.equal(rack[id].patch.lock,1)
  assert.equal(rack[id].patch.freeze,1)
  assert.equal(rack[id].patch.shiftOn,1)
  for (const [name, index] of [['Pitch',6], ['Shift',7], ['Pan',8]]) {
    press(name)
    rack[id].patch = { ...rack[id].patch, ['rows' + index]:8 }
    draw()
    const effect = panel.querySelector('music-step-lane')
    await effect.updateComplete
    effect.commit(Array(32).fill(7))
    assert.equal(effect.values[31], 7)
    press('8 steps')
    press('Reset lane')
    press('32 steps')
    // Row 4 of 8 is the exact center of Pitch and Pan, Shift starts at the bottom.
    assert.deepEqual(Array.from(effect.values), Array(32).fill(index === 7 ? 0 : 4))
    if (index === 8) assert.equal(effect.format(4), 'Center')
  }
  press('Shift')
  rack[id].patch = { ...rack[id].patch, rows7: 13, shiftMin: -240, shiftMax: 240 }
  draw()
  press('Reset lane')
  const shift = panel.querySelector('music-step-lane')
  await shift.updateComplete
  assert.ok(shift.values.every(v => shift.format(v) === '0 Hz'))
  press('Left')
  press('Auto')
  const rolling = panel.querySelector('music-step-lane')
  await rolling.updateComplete
  const rollGrid = rolling.shadowRoot.querySelector('.grid')
  rollGrid.getBoundingClientRect = () => ({ left: 0, bottom: 320, width: 320, height: 320 })
  rollGrid.setPointerCapture = () => {}
  const paint = type => rollGrid.dispatchEvent(Object.assign(new window.MouseEvent(type,
    { clientX: 1, clientY: 1, bubbles: true, cancelable: true }), { pointerId: 7, isPrimary: true }))
  paint('pointerdown')
  rolling.values = Array(32).fill(7)
  await rolling.updateComplete
  paint('pointerup')
  await rolling.updateComplete
  assert.equal(rolling.values[0], 31, 'the stroke survives an automatic roll')
  for (const name of ['music-step-rules','music-step-lane','music-slice-scope'])
    assert.ok(window.customElements.get(name))
})

test('a round dial goes on from where it is when Shift goes down or up in a drag', t => {
  const { api, roots: [root], window } = fixture(t)
  let rack = { cinderpool: api.fresh('cinderpool') }
  const draw = () => api.render(api.devicePanel(rack, 'cinderpool', next => { rack = next; draw() }, { readRack: () => rack }), root)
  draw()
  const dial = root.querySelector('.rotor input[aria-label="Pan spread"]')
  assert.deepEqual([dial.min, dial.max, dial.value], ['0', '100', '82'])
  dial.setPointerCapture = () => {}
  const drag = (type, up, shiftKey = false) => {
    dial.dispatchEvent(Object.assign(new window.MouseEvent(type,
      { clientX: 50, clientY: 300 - up, shiftKey, bubbles: true, cancelable: true }), { pointerId: 3, isPrimary: true }))
    // A browser rounds to the step of 1, this page does not.
    return Math.round(dial.valueAsNumber)
  }
  drag('pointerdown', 0)
  // 130 px turn the whole range of 100, with Shift 1300 px.
  assert.deepEqual([drag('pointermove', -13), drag('pointermove', -39)], [72, 52])
  assert.deepEqual([drag('pointermove', -40, true), drag('pointermove', -65, true)], [52, 50])
  assert.deepEqual([drag('pointermove', -65), drag('pointermove', -78)], [50, 40])
  // It turns back at once from the end of its range.
  assert.deepEqual([drag('pointermove', 200), drag('pointermove', 187)], [100, 90])
  drag('lostpointercapture', 187)
  drag('pointermove', 0)
  assert.equal(dial.valueAsNumber, 90)
  assert.equal(root.querySelector('.rotor input[aria-label="Pan spread"]'), dial)
})

test('a dial of an instrument stays under the hand while the one before it comes and goes', t => {
  const { api, window, roots: [root] } = fixture(t)
  // An Interval of 0 leaves nothing for Rate to move. A Crossfade of 250 ms or more leaves
  // Grain size no room, because a grain is at least two fades long and at most 500 ms.
  for (const [id, key, neighbour, turn] of [
    ['foreverfalls', 'toneInterval', 'rate', [4, 0, 6]],
    ['wildrice', 'fade', 'size', [240, 300, 200]],
  ]) {
    let rack = { [id]: api.fresh(id) }
    const draw = () => api.render(api.devicePanel(rack, id, next => { rack = next; draw() }, { readRack: () => rack }), root)
    draw()
    const find = name => root.querySelector(`[data-key="${name}"] input`)
    const dial = find(key)
    const wanted = { ...rack[id].patch }
    const shown = turn.map(value => {
      dial.value = String(value)
      dial.dispatchEvent(new window.Event('input', { bubbles: true }))
      wanted[key] = value
      // No other control of the patch moves with it.
      assert.deepEqual({ ...rack[id].patch }, wanted, `${id} ${key} at ${value}`)
      assert.equal(find(key), dial, `${id} ${key} at ${value}`)
      return !!find(neighbour)
    })
    assert.deepEqual(shown, [true, false, true], `${id} ${neighbour}`)
    api.render(api.nothing, root)
  }
})

test('two panels cannot claim the same modulation target before repaint', t => {
  const { api, roots, window } = fixture(t)
  const ids = ['bendbank', 'cascade8']
  let rack = Object.fromEntries(ids.map(id => [id, api.fresh(id)]))
  let edits = 0
  const change = next => { rack = next; edits++ }
  const menus = roots.map((root, i) => {
    api.render(api.devicePanel(rack, ids[i], change, { readRack: () => rack }), root)
    return root.querySelector('select[aria-label="Output 1"]')
  })
  for (const menu of menus) {
    menu.value = 'foreverfalls/pitch'
    assert.equal(menu.value, 'foreverfalls/pitch')
    menu.dispatchEvent(new window.Event('change', { bubbles: true }))
  }
  assert.equal(edits, 1)
  assert.equal(api.readRack(rack).bendbank.destinations[0], 'foreverfalls/pitch')
  assert.equal(rack.cascade8.destinations[0], '')
})

function deferredPanel(t, id) {
  const { api, roots: [root], window } = fixture(t)
  let rack = { [id]: api.fresh(id) }
  api.render(api.devicePanel(rack, id, next => { rack = next }, { readRack: () => rack }), root)
  const press = (button, key) => {
    button.focus()
    button.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
  }
  return { root, press, patch: () => rack[id].patch }
}

test('Cascade Eight uses the current curve, point and seed between paints', t => {
  const { root, press, patch } = deferredPanel(t, 'cascade8')
  const curve = root.querySelector('button[aria-keyshortcuts]')
  const click = text => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === text).click()
  click('Rotate')
  click('Rotate')
  assert.equal(patch().rotate, 2)
  const seed = patch().roll0
  click('Redraw 1')
  click('Redraw 1')
  assert.equal(patch().roll0, seed + 2)
  press(curve, 'ArrowRight')
  press(curve, 'ArrowRight')
  press(curve, 'End')
  assert.equal(patch().node, 2)
  assert.deepEqual([patch().point0_0, patch().point0_1, patch().point0_2], [-1, -1, 100])
  press(curve, 'ArrowDown')
  press(curve, 'ArrowDown')
  assert.equal(patch().point0_2, 98)
  root.querySelector('[aria-label="Edit curve 2"]').click()
  press(curve, 'Home')
  assert.equal(patch().point1_0, 0)
  curve.click()
  assert.equal(patch().point1_0, -1)
  assert.equal(patch().point0_2, 98)
  const second = patch().roll1
  // Still labelled 1 until the next paint, but the selection is already 2.
  click('Redraw 1')
  assert.deepEqual([patch().roll0, patch().roll1], [seed + 2, second + 1])
  click('Redraw all')
  click('Redraw all')
  assert.deepEqual([patch().roll0, patch().roll1], [seed + 4, second + 3])
})

test('Murmuration accumulates new formations, nest moves and phase switches between paints', t => {
  const { root, press, patch } = deferredPanel(t, 'murmur')
  const { seed, homeX, homeY, revert } = patch()
  const next = root.querySelector('[title="Next formation"]')
  next.click()
  next.click()
  assert.equal(patch().seed, seed + 2)
  const nest = root.querySelector('[aria-label^="Nest position"]')
  press(nest, 'ArrowRight')
  press(nest, 'ArrowUp')
  assert.deepEqual([patch().homeX, patch().homeY], [homeX + 5, homeY + 5])
  const phase = root.querySelector('[title="Phase reset per syllable"]')
  phase.click()
  assert.notEqual(patch().revert, revert)
  phase.click()
  assert.equal(patch().revert, revert)
})

test('playback only advances the chain clock and pad lights until an edit replaces the score', async t => {
  const { outputFiles: [code] } = await bundle(`import '@waterfallmusic/sdk/track-chain'
    export { addTo } from '@waterfallmusic/sdk/chain-place'
    export { MusicProject } from '@waterfallmusic/sdk/project'`)
  const { api, window } = fixture(t, code.text)
  window.ResizeObserver = window.IntersectionObserver
  const project = new api.MusicProject()
  t.after(() => project.close())
  const channel = project.addMidiTrack()
  const { sequence } = project
  const transport = Object.assign(new window.EventTarget(), { project, playing: true, position: .01 })
  const ids = ['legowelt', 'bufferbend'].map(id => api.addTo(project, channel, 'chain:' + id))
  sequence.clock(120, 16)
  sequence.setStep(channel, 1, { note: 36, velocity: 104 })
  sequence.setStep(channel, 2, { note: 37, velocity: 104 })
  const views = ids.map(only => {
    const view = Object.assign(window.document.createElement('music-track-chain'), { project, transport, channel, only })
    window.document.body.append(view)
    return view
  })
  const drawn = async () => { for (const view of views) await view.updateComplete }
  await drawn()
  const drum = views[0].shadowRoot.querySelector('legowelt-drum')
  await drum.updateComplete
  const lit = () => [...drum.shadowRoot.querySelectorAll('[data-hit]')].map(node => Number(node.dataset.pad))
  const gate = () => views[1].shadowRoot.querySelector('.bb-beats [data-now]').textContent.trim()
  const score = t.mock.method(sequence, 'score')
  const chain = t.mock.method(sequence, 'chain')
  const panel = t.mock.method(drum, 'render')
  const warp = t.mock.method(drum.input, 'warp')
  const tick = async time => {
    transport.position = time
    for (const view of views) {
      view.drawn = -Infinity
      view.tick()
    }
    await drum.updateComplete
  }
  const note = drum.shadowRoot.querySelector('[aria-label="Incoming note"]')
  note.focus()
  note.value = '52'
  assert.deepEqual(lit(), [0])
  assert.equal(gate(), '1')
  await tick(.135)
  assert.deepEqual(lit(), [1])
  assert.equal(gate(), '2')
  await tick(.24)
  assert.deepEqual(lit(), [])
  await tick(.01)
  assert.deepEqual(lit(), [0])
  assert.deepEqual([score, chain, panel, warp].map(call => call.mock.callCount()), [0, 0, 0, 0])
  assert.equal(gate(), '1')
  assert.equal(drum.shadowRoot.activeElement, note)
  assert.equal(note.value, '52', 'light updates preserve the draft')
  note.value = '36'
  note.blur()

  // A real edit, including one between paints, still reaches the open editor.
  sequence.editChain(channel, { configure: 'legowelt', patch: { note1: 36 } })
  sequence.setStep(channel, 2, { note: 36, velocity: 104 })
  await drawn()
  await drum.updateComplete
  assert.deepEqual(lit(), [0, 1])
  assert.ok(score.mock.callCount() > 0)
  assert.ok(panel.mock.callCount() > 0)
  await tick(.135)
  assert.deepEqual(lit(), [0, 1])
  transport.playing = false
  transport.dispatchEvent(new window.Event('change'))
  await drawn()
  await drum.updateComplete
  assert.deepEqual(lit(), [])
  for (const view of views) view.remove()
})

/** A new song in a page of its own, and the chains of its tracks. */
async function copies(t) {
  const { outputFiles: [code] } = await bundle(`import '@waterfallmusic/sdk/track-chain'
    export { addTo } from '@waterfallmusic/sdk/chain-place'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { renderDevices } from '@waterfallmusic/sdk/devices/audio'`)
  const { api, window } = fixture(t, code.text)
  window.ResizeObserver = window.IntersectionObserver
  window.AudioBuffer = class {
    constructor({ length }) { this.data = [new window.Float32Array(length), new window.Float32Array(length)] }
    getChannelData(side) { return this.data[side] }
  }
  const project = new api.MusicProject()
  t.after(() => project.close())
  const channel = project.addMidiTrack()
  const show = async (playing, position) => {
    const transport = Object.assign(new window.EventTarget(), { project, playing, position })
    const view = Object.assign(window.document.createElement('music-track-chain'), { project, transport, channel })
    window.document.body.append(view)
    t.after(() => view.remove())
    await view.updateComplete
    return view
  }
  return { api, project, channel, show }
}

test('choosing a page in one copy of a device leaves the other copy on its own page', async t => {
  const { api, project, channel, show } = await copies(t)
  const view = await show(false, 0)
  for (const [model, group] of [['driftbank', '.dbPages'], ['etchbox', '.ebTabs'], ['frostmill', '.panelMode']]) {
    for (let i = 0; i < 2; i++) api.addTo(project, channel, 'chain:' + model)
    await view.updateComplete
    const pages = () => [...view.shadowRoot.querySelectorAll(`[data-model=${model}] ${group}`)]
      .map(tabs => [...tabs.querySelectorAll('input')].findIndex(input => input.checked))
    assert.deepEqual(pages(), [0, 0], model)
    view.shadowRoot.querySelectorAll(`[data-model=${model}] ${group}`)[1].querySelectorAll('input')[1].click()
    assert.deepEqual(pages(), [0, 1], model)
  }
})

test('two One Waves on a track each draw a cursor in their own recording', async t => {
  const { api, project, channel, show } = await copies(t)
  const { sequence } = project
  sequence.clock(120, 16)
  sequence.setStep(channel, 1, { note: 60, velocity: 100, gate: 100 })
  for (const tone of [0, 3]) {
    const uid = api.addTo(project, channel, 'chain:onewave')
    sequence.editChain(channel, { configure: uid.slice(uid.indexOf(':', 2) + 1), patch: { tone } })
  }
  api.renderDevices(project, project, [], true)
  const view = await show(true, .02)
  const heads = [...view.shadowRoot.querySelectorAll('music-one-wave')].map(panel => panel.playhead?.index)
  assert.deepEqual(heads, [0, 0])
  // A coarse device clock can sit at one sample for several screen
  // updates. Both mounted views should use the transport's visual clock.
  const panels = [...view.shadowRoot.querySelectorAll('music-one-wave')]
  let views = 0
  Object.defineProperties(view.transport, {
    displayPosition: { get() { views++; return 0 } },
    position: { get() { assert.fail('One Wave must not sample the coarse clock again') } },
  })
  view.tick()
  assert.equal(views, 2)
  assert.deepEqual(panels.map(panel => panel.playhead?.index), [0, 0])
})

test('an effect panel shows the notes it plays by after Transpose joins the chain', async t => {
  const { api, project, channel, show } = await copies(t)
  const { sequence } = project
  sequence.clock(120, 16)
  sequence.setStep(channel, 1, { note: 60, velocity: 100, gate: 100 })
  for (const id of ['glassfin', 'turnstile']) api.addTo(project, channel, 'chain:' + id)
  // With keys, an even note holds Splice and an odd one holds Glide.
  sequence.editChain(channel, { configure: 'turnstile', patch: { trigger: 1 } })
  const view = await show(true, .02)
  const held = () => [...view.shadowRoot.querySelectorAll('.turnstile-head[data-lit=true]')]
    .map(head => head.getAttribute('aria-label'))
  assert.deepEqual(held(), ['Splice Held'])
  api.addTo(project, channel, 'chain:pitch')
  sequence.editChain(channel, { set: { semitones: 1 } })
  await view.updateComplete
  assert.deepEqual(sequence.score(channel).notes.map(hit => hit.note), [61])
  assert.deepEqual(held(), ['Glide Held'])
})

test('Constellation faces share one score per lap and read live tuning on their own clock', async t => {
  const { outputFiles: [code] } = await bundle(`import '@waterfallmusic/sdk/track-chain'
    export { panelSettings } from '@waterfallmusic/sdk/constellation/faces/host'
    export { addTo } from '@waterfallmusic/sdk/chain-place'
    export { MusicProject } from '@waterfallmusic/sdk/project'`)
  const { api, window } = fixture(t, code.text)
  window.ResizeObserver = window.IntersectionObserver
  const project = new api.MusicProject()
  t.after(() => project.close())
  const channel = project.addMidiTrack()
  const only = api.addTo(project, channel, 'constellation:cascade8')
  const { sequence, receiver } = project
  sequence.setStep(channel, 16, { note: 63, velocity: 100, delayMs: 375 })
  const currentLap = sequence.currentLap.bind(sequence)
  let reads = 0
  sequence.currentLap = (...args) => { reads++; return currentLap(...args) }
  let root = 330
  const song = {
    sequence, receiver, audio: { sampleRate: 48000 },
    settings: new Proxy(project.settings, { ownKeys: () => assert.fail('enumerated the whole scene') }),
    readLive(key) { assert.equal(key, 'audioRoot'); return root },
  }
  const settings = api.panelSettings(song)
  const next = api.panelSettings(song)
  assert.equal(settings.audioRoot, project.settings.audioRoot)
  assert.equal(settings.root, 330)
  receiver.tuneA(432)
  song.audio.sampleRate = 96000
  root = 220
  assert.equal(settings.root, 220 * (432 / 440))
  assert.equal(settings.sampleRate, 96000)
  assert.equal(settings.noteAttackAt, next.noteAttackAt)
  assert.equal(reads, 0, 'constructing a preview never reads notes')
  const slot = project.constellation.cascade8
  assert.equal(settings.noteAttackAt(slot, 15), undefined)
  assert.equal(next.noteAttackAt(slot, 15.5), undefined)
  assert.equal(reads, 1)
  assert.equal(next.noteAttackAt(slot, 17.9), undefined)
  assert.equal(settings.noteAttackAt(slot, 18).note, 63)
  const filtered = { ...slot, patch: { ...slot.patch, noteFilter: 62 } }
  assert.equal(next.noteAttackAt(filtered, 19), undefined)
  assert.equal(reads, 2, 'one plan per lap, including the delayed score')
  sequence.setStep(channel, 16, { note: 62, velocity: 100, delayMs: 375 })
  assert.equal(next.noteAttackAt(filtered, 19).note, 62)
  assert.equal(settings.noteAttackAt(slot, 15), undefined, 'seek back to the silent first pass')

  const transport = Object.assign(new window.EventTarget(), { project, playing: true, position: .26, elapsed: .26 })
  Object.defineProperty(window.document, 'hidden', { value: false })
  const visible = new Map(), timers = new Map()
  window.IntersectionObserver = class {
    constructor(report) { this.report = report }
    observe(target) {
      visible.set(target, shown => this.report([{ target, isIntersecting: shown, intersectionRatio: Number(shown) }]))
    }
    unobserve(target) { visible.delete(target) }
    disconnect() {}
  }
  window.setInterval = (tick, delay) => { timers.set(delay, tick); return delay }
  window.clearInterval = delay => timers.delete(delay)
  const chain = Object.assign(window.document.createElement('music-track-chain'), { project, transport, channel, only })
  window.document.body.append(chain)
  await chain.updateComplete
  const face = chain.shadowRoot.querySelector('music-cascade8-studio')
  await face.updateComplete
  const before = face.settings
  const drawn = reads
  chain.drawn = -Infinity
  chain.tick()
  await face.updateComplete
  assert.equal(face.settings, before, 'chain meter ticks leave this face on its own visible clock')
  visible.get(face)(true)
  timers.get(50)()
  assert.ok(face.isUpdatePending)
  await face.updateComplete
  assert.equal(reads, drawn)
  const cue = () => face.shadowRoot.querySelector('.scope').textContent
  assert.match(cue(), /Start\s+\d+%/)
  transport.elapsed += sequence.seconds
  timers.get(50)()
  await face.updateComplete
  assert.match(cue(), /Now\s+\d+%/)
  visible.get(face)(false)
  assert.ok(!timers.has(50), 'scrolling out stops the clock')
  visible.get(face)(true)
  assert.ok(timers.has(50))
  project.tune({ audioTempo: 135, audioSwing: 15 })
  sequence.setBars(2)
  await chain.updateComplete
  await face.updateComplete
  assert.equal(face.settings.audioTempo, 135)
  assert.equal(face.settings.audioSwing, 15)
  assert.equal(face.settings.loopSteps, 2 * sequence.length)
  // The face can read its clock once more between Stop and the next paint.
  transport.playing = false
  transport.elapsed = undefined
  assert.equal(face.readTick(), undefined)
  chain.remove()
  assert.ok(!timers.has(50), 'detaching stops the clock')
})

test('a rack window edits only the device still on its original track', async t => {
  const { outputFiles: [code] } = await bundle(`import '@waterfallmusic/sdk/track-chain'
    export { addTo, devicesOn } from '@waterfallmusic/sdk/chain-place'
    export { MusicProject } from '@waterfallmusic/sdk/project'
    export { MusicTransport } from '@waterfallmusic/sdk/transport'`)
  const { api, window } = fixture(t, code.text)
  window.ResizeObserver = window.IntersectionObserver
  const project = new api.MusicProject()
  const transport = new api.MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const channel = project.addMidiTrack()
  const other = project.addMidiTrack()
  const mount = async (id, existing) => {
    const key = 'constellation:' + id
    const uid = existing?.uid ?? api.addTo(project, channel, key)
    const chain = Object.assign(window.document.createElement('music-track-chain'), { project, transport, channel, only: uid })
    window.document.body.append(chain)
    await chain.updateComplete
    const rack = chain.shadowRoot.querySelector('rack-device')
    await rack.updateComplete
    const face = rack.querySelector('music-' + id + '-studio')
    await face.updateComplete
    const paint = async () => { await chain.updateComplete; await rack.updateComplete; await face.updateComplete }
    const row = () => api.devicesOn(project, channel).find(d => d.uid === uid)
    const slot = () => project.constellation[id]
    const power = () => rack.shadowRoot.querySelector('button.power').click()
    const send = (type, detail) => rack.dispatchEvent(new window.CustomEvent(type, { detail }))
    const choose = name => send('choose-program', rack.programs.find(program => program.name === name).id)
    return { key, paint, row, slot, power, choose, send, root: face.shadowRoot }
  }

  const cascade = await mount('cascade8')
  cascade.power()
  assert.equal(cascade.slot().on, false)
  cascade.power()
  assert.equal(cascade.slot().on, true)
  await cascade.paint()
  const second = await mount('cascade8', cascade.row())
  const amount = cascade.root.querySelector('[data-key="amount"] input')
  const input = (value, field = amount) => {
    field.value = String(value)
    field.dispatchEvent(new window.Event('input', { bubbles: true, composed: true }))
  }
  input(50)
  assert.equal(cascade.slot().patch.amount, 50)
  input(100, second.root.querySelector('[data-key="amount"] input'))
  await cascade.paint()
  assert.equal(cascade.slot().patch.amount, 100)
  assert.ok(amount.isConnected)
  assert.equal(amount.valueAsNumber, 100)
  assert.equal(amount.getAttribute('aria-valuetext'), '100%')

  input(50)
  api.addTo(project, other, cascade.key)
  const moved = cascade.slot()
  input(-50)
  assert.equal(cascade.slot().patch.amount, 50)
  cascade.choose('Cross current')
  cascade.power()
  assert.deepEqual(cascade.slot(), moved)
  assert.deepEqual([moved.channel, moved.patch.noteSource, moved.patch.amount, moved.on], [other, 1, 50, true])

  // The replacement has the same channel number, model and session device id.
  const owner = project.trackId(channel)
  project.removeMidiTrack(channel)
  assert.equal(project.addMidiTrack(), channel)
  assert.notEqual(project.trackId(channel), owner)
  api.addTo(project, channel, cascade.key)
  const replacement = cascade.slot()
  input(-25)
  cascade.send('step-program', 1)
  cascade.power()
  assert.deepEqual(cascade.slot(), replacement)
  await cascade.paint()

  const murmur = await mount('murmur')
  const original = murmur.row().id
  murmur.choose('Starlings')
  assert.equal(murmur.slot().patch.seed, 73)
  murmur.row().setBypassed(true)
  await murmur.paint()
  murmur.row().remove()
  const removed = murmur.slot()
  murmur.power()
  murmur.choose('Starlings')
  murmur.root.querySelector('[title="Next formation"]').click()
  assert.equal(murmur.row(), undefined)
  assert.deepEqual(murmur.slot(), removed)
  // Re-adding the same model on the same track gives it a new placement.
  api.addTo(project, channel, murmur.key)
  assert.notEqual(murmur.row().id, original)
  const added = murmur.slot()
  murmur.power()
  murmur.choose('Dawn chorus')
  murmur.root.querySelector('[title="Next formation"]').click()
  assert.deepEqual(murmur.slot(), added)
})

function quickStroke(window, surface) {
  surface.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 })
  surface.setPointerCapture = () => {}
  for (const [type, clientX] of [['pointerdown', 0], ['pointerup', 99]]) {
    surface.dispatchEvent(Object.assign(new window.MouseEvent(type, {
      clientX, clientY: 1, bubbles: true, cancelable: true,
    }), { pointerId: 4, isPrimary: true }))
  }
}

test('Trail Glass includes the release point without a move event', t => {
  const { api, roots: [a], window } = fixture(t)
  const trail = api.fresh('trailglass')
  trail.patch.tool = 0
  const paths = []
  api.render(api.devicePanel({ trailglass: trail }, 'trailglass', rack => paths.push(rack.trailglass.patch)), a)
  quickStroke(window, a.querySelector('svg[data-drawing]'))
  assert.equal(paths.length, 1)
  assert.equal(paths[0]['count' + trail.patch.edit], 2)
})

test('Cellarium paints through the release without a move event', t => {
  const { api, roots: [b], window } = fixture(t)

  const effect = api.deviceBank.get('cellarium')
  const seed = { ...api.defaultsFor(effect), seed0: 0 }
  const score = { length: 16, bars: 1, tempo: 120, channel: 1, notes: [], controls: [] }
  const rows = []
  api.render(api.rackPanel(effect, score, seed, patch => rows.push(patch.seed0)), b)
  quickStroke(window, b.querySelector('.cm-pen'))
  assert.deepEqual(rows, [2 ** seed.seedSize - 1])
})

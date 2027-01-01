import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { deferred } from './deferred.mjs'
import { openMenu, popovers } from './music-dropdown.mjs'

// The real Audio Settings panel in a page whose speakers the test controls.
const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: { resolveDir: resolve('examples/mixer'), contents: `
    export { AudioSettings } from '@waterfallmusic/sdk/audio-settings'
    export { AudioPreferences } from '@waterfallsim/studio/scene/audio-preferences'
  ` },
  bundle: true, write: false, format: 'iife', globalName: 'app', target: 'es2022', logLevel: 'error',
  loader: { '.css': 'text', '.svg': 'text' },
  plugins: [{ name: 'studio', setup(b) {
    b.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
  } }],
})
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(done => setImmediate(done)) }
const speaker = id => ({ kind: 'audiooutput', deviceId: id, label: id + ' speaker' })

/** `routes` is whether this browser can send Web Audio to a chosen speaker, `buffers`
 * whether its audio context knows the option for the buffer. */
function world(t, { devices = [], routes = true, buffers = true, timing } = {}) {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://music.test', runScripts: 'outside-only' })
  const { window } = dom, page = { devices, asked: 0, answer: undefined }
  const media = Object.assign(new window.EventTarget(), {
    enumerateDevices: async () => { page.asked++; return page.answer ? page.answer() : page.devices },
  })
  Object.defineProperty(window.navigator, 'mediaDevices', { value: media })
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  popovers(window)
  page.opened = 0
  // A browser reads the options that it knows, in alphabetical order.
  window.AudioContext = class { constructor(options) { if (buffers) void options?.latencyHint; void options?.sampleRate; page.opened++ } }
  if (routes) window.AudioContext.prototype.setSinkId = () => {}
  const app = window.eval(`${outputFiles[0].text}\napp`)
  const preferences = new app.AudioPreferences('test')
  const make = () => Object.assign(window.document.createElement('audio-settings'), { preferences, audio: { state: 'running', timing } })
  t.after(() => window.close())
  return {
    page, media, preferences, make,
    async open() { const panel = make(); window.document.body.append(panel); await settle(); return panel },
    attach(panel) { window.document.body.append(panel) },
    async plug(list) { page.devices = list; media.dispatchEvent(new window.Event('devicechange')); await settle() },
    change: () => media.dispatchEvent(new window.Event('devicechange')),
    /** Pick a row by its id in one of the drop-downs. */
    async choose(panel, label, id) {
      const rows = await openMenu(select(panel, label))
      rows.find(row => row.dataset.id === id).click()
      await settle()
    },
  }
}
const select = (panel, label) => [...panel.shadowRoot.querySelectorAll('music-dropdown')].find(menu => menu.label === label)
const names = async panel => {
  const menu = select(panel, 'Output'), rows = await openMenu(menu)
  const labels = rows.map(row => row.getAttribute('aria-label'))
  // The same button closes it again.
  menu.shadowRoot.querySelector('.field').click()
  await menu.updateComplete
  return labels
}

test('the menus start on Auto, save each choice and follow changes made elsewhere', async t => {
  const w = world(t), panel = await w.open()
  assert.deepEqual([select(panel, 'Buffer size').text, select(panel, 'Sample rate').text], ['Auto', 'Auto'])
  await w.choose(panel, 'Buffer size', '256')
  await w.choose(panel, 'Sample rate', '44100')
  assert.deepEqual([w.preferences.value.buffer, w.preferences.value.rate], [256, 44100])
  w.preferences.set({ buffer: 2048, rate: undefined })
  await settle()
  assert.deepEqual([select(panel, 'Buffer size').text, select(panel, 'Sample rate').text], ['2048 samples · 42.7 ms', 'Auto'])
  await w.choose(panel, 'Buffer size', '')
  assert.equal(w.preferences.value.buffer, undefined)
})

test('Buffer size is left out where the browser has no such option', async t => {
  const w = world(t, { buffers: false }), panel = await w.open()
  assert.equal(select(panel, 'Buffer size'), undefined)
  await w.choose(panel, 'Sample rate', '44100')
  assert.equal(w.preferences.value.rate, 44100)
  const other = world(t)
  assert.ok(select(await other.open(), 'Buffer size'))
  assert.deepEqual([w.page.opened, other.page.opened], [0, 0], 'asking opens no output')
})

test('Output appears only while there is a choice that works', async t => {
  const w = world(t), panel = await w.open()
  assert.equal(select(panel, 'Output'), undefined)
  await w.plug([speaker('default'), { ...speaker('hidden'), label: '' }, speaker('desk')])
  assert.deepEqual(await names(panel), ['System default', 'desk speaker'])
  await w.choose(panel, 'Output', 'desk')
  assert.equal(w.preferences.value.speaker.id, 'desk')
  await w.plug([speaker('phones')])
  assert.deepEqual(await names(panel), ['System default', 'phones speaker', 'desk speaker'], 'an unplugged one stays listed')
  assert.equal(select(panel, 'Output').value, 'desk')
  await w.plug([])
  assert.equal(select(panel, 'Output'), undefined, 'a saved speaker is no menu by itself')

  const fixed = world(t, { devices: [speaker('desk')], routes: false })
  fixed.media.selectAudioOutput = async () => speaker('desk')
  assert.equal(select(await fixed.open(), 'Output'), undefined, 'this browser would ignore the choice')
  fixed.change()
  assert.equal(fixed.page.asked, 0)
})

test("the browser's own list works without names, and a late answer never undoes a newer choice", async t => {
  const w = world(t)
  let answer = deferred()
  w.media.selectAudioOutput = () => answer.promise
  const panel = await w.open()
  assert.deepEqual(await names(panel), ['System default', 'Other…'])
  await w.choose(panel, 'Output', 'browse')
  answer.resolve(speaker('phones'))
  await settle()
  assert.equal(w.preferences.value.speaker.id, 'phones')

  answer = deferred()
  await w.choose(panel, 'Output', 'browse')
  w.preferences.set({ speaker: { id: 'desk', label: 'Desk' } })
  answer.resolve(speaker('phones'))
  await settle()
  assert.equal(w.preferences.value.speaker.id, 'desk', 'changed elsewhere')

  w.preferences.set({ speaker: undefined })
  answer = deferred()
  await w.choose(panel, 'Output', 'browse')
  w.preferences.set({ speaker: { id: 'phones', label: 'Phones' } })
  w.preferences.set({ speaker: undefined })
  answer.resolve(speaker('phones'))
  await settle()
  assert.equal(w.preferences.value.speaker, undefined, 'changed elsewhere and back')

  w.preferences.set({ speaker: { id: 'phones', label: 'Phones' } })
  answer = deferred()
  await w.choose(panel, 'Output', 'browse')
  w.preferences.set({ buffer: 512 })
  answer.resolve(speaker('desk'))
  await settle()
  assert.equal(w.preferences.value.speaker.id, 'desk', 'another buffer size is no other speaker')

  answer = deferred()
  await w.choose(panel, 'Output', 'browse')
  panel.remove()
  answer.resolve(speaker('phones'))
  await settle()
  assert.equal(w.preferences.value.speaker.id, 'desk', 'the panel was closed')

  w.attach(panel)
  await settle()
  answer = deferred()
  await w.choose(panel, 'Output', 'browse')
  answer.resolve(Promise.reject(Error('closed')))
  await settle()
  assert.equal(select(panel, 'Output').value, 'desk', 'a cancelled list keeps the speaker')
})

test('a slow list of speakers does not replace a newer one', async t => {
  const w = world(t), panel = await w.open(), answers = []
  w.page.answer = () => { const next = deferred(); answers.push(next); return next.promise }
  w.change()
  w.change()
  answers[1].resolve([speaker('new')])
  await settle()
  answers[0].resolve([speaker('old')])
  await settle()
  assert.deepEqual(await names(panel), ['System default', 'new speaker'])
})

test('a picker without enumeration cannot save into a replaced settings owner', async t => {
  const w = world(t), answer = deferred()
  delete w.media.enumerateDevices
  w.media.selectAudioOutput = () => answer.promise
  const panel = await w.open()
  await w.choose(panel, 'Output', 'browse')
  answer.resolve(speaker('old'))
  panel.preferences = new w.preferences.constructor('replacement')
  await settle()
  assert.equal(w.preferences.value.speaker, undefined)
  assert.equal(panel.preferences.value.speaker, undefined)
  w.media.selectAudioOutput = async () => speaker('new')
  await w.choose(panel, 'Output', 'browse')
  assert.equal(panel.preferences.value.speaker.id, 'new')
  assert.equal(w.page.opened, 0)
})

test('a burst of device changes leaves room for one fresh scan, even after a rejection', async t => {
  const w = world(t, { devices: [speaker('desk')] }), panel = await w.open(), answers = []
  w.page.answer = () => { const next = deferred(); answers.push(next); return next.promise }
  for (let i = 0; i < 100; i++) w.change()
  assert.equal(answers.length, 2)
  answers[1].resolve(Promise.reject(Error('device busy')))
  await settle()
  assert.equal(answers.length, 3)
  assert.deepEqual(await names(panel), ['System default', 'desk speaker'])
  answers[2].resolve([speaker('phones'), speaker('phones'), { ...speaker('mic'), kind: 'audioinput' }])
  answers[0].resolve([speaker('gone')])
  await settle()
  assert.deepEqual(await names(panel), ['System default', 'phones speaker'])
  assert.equal(w.page.opened, 0)
  assert.equal(w.preferences.value.speaker, undefined)
})

test('closing cancels queued scans and a fresh visit does not show old device names', async t => {
  const w = world(t, { devices: [speaker('old')] }), panel = await w.open(), pending = deferred()
  w.page.answer = () => pending.promise
  for (let i = 0; i < 10; i++) w.change()
  panel.remove()
  const asked = w.page.asked, fresh = deferred()
  w.page.answer = () => fresh.promise
  w.attach(panel)
  pending.resolve([speaker('gone')])
  await settle()
  assert.equal(w.page.asked, asked + 1)
  assert.equal(select(panel, 'Output'), undefined)
  fresh.resolve([speaker('new')])
  await settle()
  assert.deepEqual(await names(panel), ['System default', 'new speaker'])
})

test('meter ticks and unrelated device changes leave the open speaker menu alone', async t => {
  const timing = { rate: 48000, base: 0.01, sources: 0, returns: 0, master: 0, worklets: true }
  const w = world(t, { devices: [speaker('desk')], timing }), panel = await w.open()
  const menu = select(panel, 'Output')
  await openMenu(menu)
  await settle()
  let paints = 0
  menu.addController({ hostUpdated() { paints++ } })
  for (let underruns = 1; underruns <= 20; underruns++) {
    panel.audio.timing = { ...timing, underruns }
    panel.requestUpdate()
    await panel.updateComplete
  }
  await w.plug([speaker('desk'), { ...speaker('cam'), kind: 'videoinput' }])
  assert.equal(paints, 0)
  assert.match(panel.shadowRoot.querySelector('audio-status').shadowRoot.textContent, /Dropouts 20/)
  await w.plug([{ ...speaker('desk'), label: 'USB DAC' }])
  assert.equal(menu.shadowRoot.querySelector('[data-id=desk]').getAttribute('aria-label'), 'USB DAC')
})

test('a closed panel stops listening, even when it closed before its first update', async t => {
  const w = world(t), panel = await w.open()
  assert.equal(w.page.asked, 1, 'opening asks once')
  panel.remove()
  const early = w.make()
  w.attach(early)
  early.remove()
  await settle()
  w.change()
  await settle()
  assert.equal(w.page.asked, 1)
  w.attach(early)
  await settle()
  assert.equal(w.page.asked, 2, 'opened again, it listens again')
  w.change()
  await settle()
  assert.equal(w.page.asked, 3)
})

test('the selected speaker can be chosen again, after it refused', async t => {
  const w = world(t, { devices: [speaker('desk')] }), panel = await w.open(), tried = []
  // One from the browser's own list is not among the named ones.
  w.preferences.set({ speaker: { id: 'phones', label: 'Phones' } })
  await settle()
  w.preferences.addEventListener('speaker', () => tried.push(w.preferences.value.speaker?.id))
  await w.choose(panel, 'Output', 'phones')
  await w.choose(panel, 'Output', 'desk')
  await w.choose(panel, 'Output', 'desk')
  await w.choose(panel, 'Output', '')
  await w.choose(panel, 'Output', '')
  assert.deepEqual(tried, ['phones', 'desk', 'desk', undefined, undefined])
  assert.equal(select(panel, 'Output').text, 'System default')
})

test('buffer times follow the rate that is playing, not one the browser refused', async t => {
  const w = world(t, { timing: { rate: 48000, base: 0.0853, sources: 0, returns: 0, master: 0, worklets: true } }), panel = await w.open()
  w.preferences.set({ rate: 44100, buffer: 4096 })
  await settle()
  assert.equal(select(panel, 'Buffer size').text, '4096 samples · 85.3 ms')
})

test('the readings show the rate and the buffer in use', async t => {
  const timing = { rate: 44100, base: 0.0116, output: undefined, sources: 0, returns: 0, master: 0, worklets: true }
  const w = world(t, { timing }), { shadowRoot } = (await w.open()).shadowRoot.querySelector('audio-status')
  assert.match(shadowRoot.textContent.replace(/\s+/g, ' '), /44\.1 kHz.*11\.6 ms/)
  assert.equal(shadowRoot.querySelector('small'), null)
})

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
    contents: ['catalog-stage', 'documents', 'programs', 'project', 'track-chain', 'track-devices', 'transport']
      .map(name => `export * from '@waterfallmusic/sdk/${name}'`).join('\n') + `\nexport { nothing } from 'lit'`,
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

test('a device has the same presets before and after it is added', t => {
  const { api, project, song } = page(t)
  const before = song()
  let presets = 0
  for (const { key } of api.catalog()) {
    const shown = brief(api.catalogPrograms(key))
    assert.ok(shown.length, key)
    assert.equal(new Set(shown.map(([id]) => id)).size, shown.length, key)
    presets += shown.length
    assert.equal(song(), before, 'reading a bank leaves the song alone')
  }
  assert.ok(presets > 400, String(presets))
  for (const key of ['chain:driftbank', 'chain:pulseforge', 'chain:orbitloom', 'chain:pedal', 'chain:range']) {
    const uid = api.addDevice(project, 1, key)
    const device = api.trackDevices(project, 1).find(d => d.uid === uid)
    assert.deepEqual(brief(api.programSource(device).list()), brief(api.catalogPrograms(key)), key)
    // Saved on one track, it is offered to the next one, with one id.
    const { id } = api.programSource(device).save('Mine')
    assert.deepEqual(brief(api.catalogPrograms(key)).at(-1), [id, 'Mine', 'User'])
    device.remove()
  }
  assert.deepEqual([...api.catalogPrograms('chain:nothing')], [])
})

test('a preset chosen in the picker is the one on the track, folded or open', async t => {
  const { window, api, project, transport, song } = page(t)
  const chain = window.document.createElement('music-track-chain')
  Object.assign(chain, { project, transport, channel: 1 })
  window.document.querySelector('main').append(chain)
  const settle = async (ms = 0) => {
    await new Promise(done => setTimeout(done, ms))
    await chain.updateComplete
  }
  await settle()
  const adder = chain.shadowRoot.querySelector('music-add-device')
  const keys = Array.from(adder.entries, ({ key }) => key)
  assert.deepEqual(keys, Array.from(api.catalog(), ({ key }) => key), 'the real catalog')
  assert.equal(adder.fit('chain:driftbank').reason, 'Needs notes')
  assert.equal(adder.fit('chain:driftbank', adder.programs('chain:driftbank').find(p => p.name === 'Suspended rain')), undefined)
  // Drawing a preset is no edit of the song.
  const before = song()
  assert.notEqual(adder.preview('chain:driftbank', 'factory:Suspended rain'), api.nothing)
  assert.equal(song(), before)

  adder.dispatchEvent(new window.CustomEvent('add-device', { detail: { key: 'chain:driftbank', program: 'factory:Suspended rain' }, bubbles: true, composed: true }))
  await settle(20)
  const bar = () => chain.shadowRoot.querySelector('rack-device[data-device=driftbank]')
  const device = () => api.trackDevices(project, 1).find(({ entry }) => entry.key === 'chain:driftbank')
  assert.equal(bar().program.name, 'Suspended rain')
  assert.equal(bar().program.edited, false)
  assert.deepEqual({ ...api.programSource(device()).current() }, { id: 'factory:Suspended rain', edited: false })
  bar().dispatchEvent(new window.CustomEvent('fold-device', { detail: true }))
  await settle(20)
  assert.equal(bar().program.name, 'Suspended rain')
  bar().dispatchEvent(new window.CustomEvent('choose-program', { detail: 'factory:Default' }))
  await settle(20)
  assert.equal(bar().program.name, 'Default')
  assert.ok(chain.shadowRoot.querySelector('music-add-device').present.has('chain:driftbank'))
})

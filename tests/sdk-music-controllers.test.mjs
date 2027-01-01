import assert from 'node:assert/strict'
import { test as nodeTest } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const result = await build({
  stdin: {
    contents: `export { createMusicControllers } from './waterfallmusic/index.ts'
export { StepSequence } from '@waterfallmusic/sdk/sequence'`,
    resolveDir: resolve('packages/waterfall-core/music'),
  },
  bundle: true, write: false, platform: 'browser', format: 'esm', logLevel: 'silent',
  // Studio names its own files. Ask from there, so no installed copy is needed.
  plugins: [{
    name: 'studio-source',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\// }, ({ path, kind, pluginData }) =>
        pluginData === 'studio' ? undefined : builder.resolve(path, { kind, resolveDir: resolve('packages/waterfall-core/src'), pluginData: 'studio' }))
    },
  }],
})
const store = new Map()
const storage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
}
// Other test files share this worker. Hold the global only while a test of this file
// runs. A beforeEach out here would run before every test of the others, too.
const test = (name, body) => nodeTest(name, async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true })
  store.clear()
  try {
    await body(t)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})
const { createMusicControllers, StepSequence } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

const key = 'waterfallmusic.bindings.v1'
const mix = { playing: false, position: 0, duration: 1, togglePlayback() {}, stop() {}, seek() {}, async exportWave() {} }
const open = (song, apps) => createMusicControllers(mix, () => {}, song, undefined, apps).devices

test('a held control on an absent track cannot set the level of its replacement', () => {
  const score = new StepSequence()
  score.hasTrack = n => n === 1
  const { host } = open(score)
  host.apply(new Map(), new Map([['@midi1.volume', -1], ['@midi2.volume', -1]]))
  assert.equal(score.channel(1).volume, 0)
  score.hasTrack = () => true
  assert.equal(score.channel(2).volume, score.channel(2, false).volume)
})

test('controllers start without a score', () => {
  const devices = open()
  assert.ok(Object.values(devices.routes).flat().every(r => !r.target.includes('midi')))
})

test('the public song commands open the three modulation apps without a host catalog', () => {
  const opened = []
  const controls = createMusicControllers(mix, id => opened.push(id), new StepSequence())
  for (const id of ['lfo', 'octopus', 'sensor']) controls.invoke('@open.' + id)
  assert.throws(() => controls.invoke('@open.sampler'), /Unknown music command/)
  assert.deepEqual(opened, ['lfo', 'octopus', 'sensor'])
})

test('retired instrument shortcuts are removed without losing other assignments or gamepad presets', () => {
  const devices = open(new StepSequence())
  devices.save()
  const old = JSON.parse(store.get(key))
  const [keep] = old.routes['pad:b11']
  const removed = { ...keep, target: '@open.sampler' }
  old.routes['pad:b13'] = [removed]
  const retired = ['rainradarbox', 'junglegymbox', 'darwin', 'eightings', 'foldwater']
    .map(id => ({ ...keep, target: '@open.constellation-' + id }))
  old.routes['key:j'] = [removed, ...retired, keep]
  const program = { ...devices.host.presets[0], routes: { 'pad:b13': [removed, ...retired], 'pad:b11': [keep] } }
  old.controllers.slots = [[1, program]]
  old.controllers.saved = [program]
  store.set(key, JSON.stringify(old))
  const restored = open(new StepSequence())
  assert.equal(restored.saveState, 'saved')
  assert.deepEqual(restored.routes['key:j'], [keep])
  assert.equal(restored.routes['pad:b13'], undefined)
  assert.throws(() => restored.bind('pad:b13', [removed]), /Invalid controller binding/)
  assert.equal(store.get(key), JSON.stringify(old))
  restored.save()
  const saved = JSON.parse(store.get(key))
  assert.doesNotMatch(store.get(key), /@open\.sampler|rainradarbox|junglegymbox|darwin|eightings|foldwater/)
  assert.deepEqual(saved.controllers.slots[0][1].routes, { 'pad:b11': [keep] })
  assert.deepEqual(saved.controllers.saved[0].routes, { 'pad:b11': [keep] })
})

test('a smaller host never overwrites links it does not know', () => {
  open(new StepSequence()).save()
  const before = store.get(key)
  const small = open()
  small.restore()
  small.save()
  assert.equal(small.saveState, 'unreadable')
  assert.equal(store.get(key), before)
})

test('a music dial can be set to whatever it reads, past the travel of a knob', () => {
  // A knob covers the first shapes, engines and warmers. The newer ones come
  // after them, and a script that wrote a value back was refused.
  const values = { audioEqCType: 22, audioEqEngine: 8, audioFxMasterWarmModel: 5 }
  const project = { settings: { ...values }, tune(patch) { Object.assign(this.settings, patch) }, hold() {} }
  const music = createMusicControllers(mix, () => {}, undefined, project)
  for (const [key, value] of Object.entries(values)) {
    const id = `@studio.${key}`
    assert.equal(music.read(id), value)
    music.set(id, value)
    assert.equal(music.read(id), value)
    assert.throws(() => music.set(id, 99), RangeError)
  }
})

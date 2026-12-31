import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const result = await build({
  stdin: {
    contents: `export { createMusicControllers } from './waterfallmusic/index.ts'
export { StepSequence } from '@waterfallmusic/sdk/sequence'`,
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'browser', format: 'esm', logLevel: 'silent',
  // Studio names its own files. Ask from there, so no installed copy is needed.
  plugins: [{
    name: 'studio-source',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\// }, ({ path, kind, pluginData }) =>
        pluginData === 'studio' ? undefined : builder.resolve(path, { kind, resolveDir: resolve('src'), pluginData: 'studio' }))
    },
  }],
})
const store = new Map()
const storage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
}
// Other test files share this worker. Hold the global only while a test runs.
let previous
beforeEach(() => {
  previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true })
  store.clear()
})
afterEach(() => {
  if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
  else delete globalThis.localStorage
})
const { createMusicControllers, StepSequence } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

const key = 'waterfallmusic.bindings.v1'
const mix = { playing: false, position: 0, duration: 1, togglePlayback() {}, stop() {}, seek() {}, async exportWave() {} }
const open = (song, apps) => createMusicControllers(mix, () => {}, song, undefined, apps).devices
const link = target => ({ target, amount: 100, shape: 'Linear', attack: 0, release: 0, mode: 'Hold' })
const targets = routes => Object.fromEntries(Object.entries(routes).map(([id, set]) => [id, set.map(r => r.target)]))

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
  assert.deepEqual(opened, ['lfo', 'octopus', 'sensor'])
})

test('links to removed tracks take the factory link and every other link survives', () => {
  const first = open(new StepSequence())
  first.save()
  const saved = JSON.parse(store.get(key))
  const factory = targets(first.routes)
  const input = Object.keys(saved.routes).find(id => id.startsWith('pad:'))
  saved.routes[input] = [link('+@track1.level')]
  saved.routes['key:e'] = [link('@open.eq')]
  saved.routes['key:q'] = [link('@transport.stop')]
  store.set(key, JSON.stringify(saved))
  const next = open(new StepSequence())
  next.restore()
  assert.equal(next.saveState, 'saved')
  const now = targets(next.routes)
  assert.deepEqual(now[input], factory[input])
  assert.equal(now['key:e'], undefined)
  assert.deepEqual(now['key:q'], ['@transport.stop'])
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

test('a host that still has a retired name keeps its shortcut', () => {
  const apps = [{ id: 'history', title: 'History' }]
  const first = open(new StepSequence(), apps)
  first.save()
  const saved = JSON.parse(store.get(key))
  saved.routes['key:j'] = [link('@open.history')]
  store.set(key, JSON.stringify(saved))
  const next = open(new StepSequence(), apps)
  next.restore()
  assert.deepEqual(targets(next.routes)['key:j'], ['@open.history'])
})

test("the player's own layout keeps its name, and a removed factory layout does not", () => {
  open(new StepSequence()).save()
  const saved = JSON.parse(store.get(key))
  const layout = { ...saved.controllers.base, group: 'WaterfallMusic', zone: 0.16, sense: saved.sense,
    routes: { 'pad:b6': [link('+@track1.level')], 'pad:b0': [link('@transport.stop')] }, edited: false }
  for (const [title, expected, mine] of [['Stage', 'Stage', true], ['Equalizers', 'Two hands', false]]) {
    const named = { ...layout, title }
    saved.controllers.base = { ...saved.controllers.base, title, edited: false }
    saved.controllers.slots = [[0, named]]
    saved.controllers.saved = mine ? [named] : []
    saved.routes['pad:b6'] = [link('+@track1.level')]
    store.set(key, JSON.stringify(saved))
    const next = open(new StepSequence())
    next.restore()
    assert.equal(next.saveState, 'saved')
    assert.equal(next.book.base.title, expected)
    assert.equal(next.book.slots.get(0).title, expected)
    assert.deepEqual(targets(next.book.slots.get(0).routes)['pad:b0'], ['@transport.stop'])
    if (mine) assert.ok(next.book.saved.has('Stage'))
  }
})

test('a host without a score leaves an older layout for one that has it', () => {
  const full = open(new StepSequence())
  full.save()
  const saved = JSON.parse(store.get(key))
  for (const id of ['pad:b6', 'pad:b7']) saved.routes[id] = [link('+@track1.level')]
  store.set(key, JSON.stringify(saved))
  const small = open()
  small.restore()
  small.save()
  const next = open(new StepSequence())
  next.restore()
  assert.deepEqual(targets(next.routes), targets(full.routes))
})

test('a music dial can be set to whatever it reads, past the travel of a knob', () => {
  // A knob covers the shapes, engines and warmers of older songs. The newer ones
  // come after them, and a script that wrote a value back was refused.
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

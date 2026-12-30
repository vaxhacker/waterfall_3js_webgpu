import assert from 'node:assert/strict'
import { test } from 'node:test'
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
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: key => store.delete(key),
}
const { createMusicControllers, StepSequence } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))

const key = 'waterfallmusic.bindings.v1'
const mix = { playing: false, position: 0, duration: 1, togglePlayback() {}, stop() {}, seek() {}, async exportWave() {} }
const open = song => createMusicControllers(mix, () => {}, song).devices
const link = target => ({ target, amount: 100, shape: 'Linear', attack: 0, release: 0, mode: 'Hold' })
const targets = routes => Object.fromEntries(Object.entries(routes).map(([id, set]) => [id, set.map(r => r.target)]))

test('controllers start without a score', () => {
  store.clear()
  const devices = open()
  assert.ok(Object.values(devices.routes).flat().every(r => !r.target.includes('midi')))
})

test('links to removed tracks take the factory link and every other link survives', () => {
  store.clear()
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
  store.clear()
  open(new StepSequence()).save()
  const before = store.get(key)
  const small = open()
  small.restore()
  small.save()
  assert.equal(small.saveState, 'unreadable')
  assert.equal(store.get(key), before)
})

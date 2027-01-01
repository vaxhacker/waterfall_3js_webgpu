import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
const music = Object.entries(manifest('packages/waterfall-core/music').exports)
  .map(([id, file]) => ['@waterfallmusic/sdk' + id.slice(1), resolve('packages/waterfall-core/music', file)])
const { outputFiles } = await build({
  stdin: {
    contents: ['device-windows', 'project', 'track-devices', 'transport']
      .map(name => `export * from '@waterfallmusic/sdk/${name}'`).join('\n'),
    resolveDir: resolve('packages/waterfall-core/music'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]).concat(music)),
  // The windows only need a project. Drawing their elements is a browser check.
  // Lit supplies its own registry in Node. With both element modules stubbed
  // here, a second customElements declaration would conflict with Lit's binding.
  plugins: [{ name: 'no-elements', setup(b) {
    b.onResolve({ filter: /sdk\/(track-chain|track-device-view)$/ }, ({ path }) => ({ path, namespace: 'none' }))
    b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'export const deviceWidth = () => 760' }))
  } }],
  bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
})
const { DeviceWindows, MusicProject, MusicTransport, addDevice, trackDevices } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const find = (project, channel, uid) => trackDevices(project, channel).find(device => device.uid === uid)
function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const open = new Map()
  const launched = []
  const windows = new DeviceWindows({
    desktop: {
      present(app) {
        assert.ok(!open.has(app.id), 'One window for one device')
        assert.match(app.id, /^[a-z][a-z0-9-]*$/)
        open.set(app.id, app)
      },
      close(id) {
        const app = open.get(id)
        open.delete(id)
        app?.closed()
      },
    },
    launch: async id => void launched.push(id),
  }, transport)
  t.after(() => { windows.close(); transport.close?.(); project.close() })
  project.addMidiTrack()
  project.addMidiTrack()
  project.sequence.renameChannel(1, 'Bass')
  return { project, windows, open, launched, titles: () => [...open.values()].map(app => app.title) }
}

test('a device opens once, and asking again brings the same window to the front', t => {
  const { project, windows, open, launched, titles } = desk(t)
  const uid = addDevice(project, 1, 'chain:glassfin')
  let changes = 0
  windows.addEventListener('change', () => changes++)
  windows.open(1, uid)
  windows.open(1, uid)
  assert.equal(open.size, 1)
  assert.equal(changes, 1)
  assert.equal(new Set(launched).size, 1)
  assert.equal(launched.length, 2)
  assert.deepEqual(titles(), ['Glassfin · CH 01 · Bass'])
  project.sequence.renameChannel(1, 'Lead')
  assert.deepEqual(titles(), ['Glassfin · CH 01 · Lead'], 'The title follows the name')
  assert.ok(windows.isOut(1, uid) && !windows.isOut(1) && !windows.isOut(2, '2:chain:glassfin'))
})

test('closing a window leaves the device on its track', t => {
  const { project, windows, open } = desk(t)
  const uid = addDevice(project, 1, 'chain:pitch')
  windows.open(1, uid)
  const [{ closed, id }] = open.values()
  open.delete(id)
  closed()
  assert.equal(windows.isOut(1, uid), false)
  assert.ok(find(project, 1, uid))
})

test('a window goes with its device or its track, and only then', t => {
  const { project, windows, open, titles } = desk(t)
  const pitch = addDevice(project, 1, 'chain:pitch')
  const timing = addDevice(project, 1, 'chain:timing')
  const other = addDevice(project, 2, 'chain:pitch')
  windows.open(1, pitch)
  windows.open(1, timing)
  windows.open(2, other)
  windows.open(2)
  project.sequence.selectChannel(2)
  assert.equal(open.size, 4, 'Selecting a track moves no window')
  find(project, 1, pitch).remove()
  assert.deepEqual(titles(), ['Timing · CH 01 · Bass', 'Transpose · MIDI 2', 'Device chain · MIDI 2'])
  project.removeMidiTrack(2)
  assert.deepEqual(titles(), ['Timing · CH 01 · Bass'])
})

test('the same device keeps its window size on every track', t => {
  const { project, windows, open } = desk(t)
  windows.open(1, addDevice(project, 1, 'chain:pitch'))
  windows.open(2, addDevice(project, 2, 'chain:pitch'))
  const [a, b] = open.values()
  assert.notEqual(a.id, b.id)
  assert.equal(a.size, b.size)
})

test('an audio strip and Master can have their chain in a window as well', t => {
  const { project, windows, open, titles } = desk(t)
  const bus = project.addAudioTrack()
  windows.open(bus)
  windows.open('Master')
  assert.deepEqual(titles(), ['Device chain · Audio 1', 'Device chain · Main'])
  project.removeAudioTrack(bus)
  assert.deepEqual([...open.keys()], ['chain-master'])
  assert.throws(() => windows.open(bus), /No such track/)
  assert.throws(() => windows.open(1, '1:chain:pitch'), /No such device/)
})

/** Tracks 1 and 2 play into the same strip, which holds one equalizer. */
function sharedStrip(t) {
  const all = desk(t)
  const { project } = all
  const strip = project.addAudioTrack()
  project.routeAudio(1, strip)
  project.routeAudio(2, strip)
  const uid = addDevice(project, 1, 'strip:EQ')
  assert.ok(find(project, 2, uid), 'Both tracks list the same device')
  return { ...all, strip, uid, elsewhere: (...args) => [...all.windows.elsewhere(...args)] }
}

test('an effect that tracks share has one window, on its audio strip', t => {
  const { project, windows, open, launched, titles, strip, uid } = sharedStrip(t)
  windows.open(1, uid)
  windows.open(2, uid)
  assert.equal(open.size, 1)
  assert.equal(new Set(launched).size, 1)
  assert.match(titles()[0], / · Audio 1$/)
  // It stays when the track it was opened from goes away.
  project.removeMidiTrack(1)
  assert.equal(open.size, 1)
  project.removeAudioTrack(strip)
  assert.equal(open.size, 0)
})

test('no two views draw the same effect', t => {
  const { windows, elsewhere, uid } = sharedStrip(t)
  assert.deepEqual(elsewhere(1, false), [])
  windows.open(2)
  const id = 'chain-2'
  // The window of track 2 has it, so the mixer on track 1 points there.
  assert.deepEqual(elsewhere(1, false), [[uid, { id, chain: 2 }]])
  assert.deepEqual(elsewhere(2, true), [])
  windows.open(1)
  assert.deepEqual(elsewhere(1, true), [[uid, { id, chain: 2 }]], 'The first window keeps it')
  assert.deepEqual(elsewhere(2, true), [])
  windows.open(1, uid)
  const [[, { chain }]] = elsewhere(2, true)
  assert.equal(chain, undefined, 'A window of its own goes first')
  assert.deepEqual(elsewhere(1, true), elsewhere(2, true))
})

test('a window follows a placed pattern instrument between tracks and closes on removal', t => {
  const { project, windows, open, titles } = desk(t)
  const key = 'constellation:foreverfalls'
  const uid = addDevice(project, 1, key)
  windows.open(1, uid)
  const [window] = open.values()
  const moved = addDevice(project, 2, key)
  assert.ok(!windows.isOut(1, uid))
  assert.ok(windows.isOut(2, moved))
  windows.open(2, moved)
  assert.deepEqual([...open.values()], [window])
  assert.match(titles()[0], /CH 02/)
  find(project, 2, moved).remove()
  assert.equal(open.size, 0)
})

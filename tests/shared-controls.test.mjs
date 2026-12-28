import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import './src/ui/landscape-controls'
      export const LandscapeControls = elements.get('landscape-controls')
      export { observeSize } from './src/ui/observe-size'
      export { videoPreview } from './src/ui/video-preview'
      export { tabIndexFor } from './src/ui/tab-keys'
      export { channelStatus, outputPath } from './src/ui/channel-status'
      export { GestureAxis } from './src/ui/gesture-axis'
      export { defaults } from './src/sim/settings'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
  loader: { '.bin': 'empty', '.webp': 'empty', '.css': 'empty' },
  banner: { js: `
    const elements = new Map(), customElements = { define: (name, element) => elements.set(name, element) }
    export const files = new Map()
    const localStorage = { getItem: key => files.get(key) ?? null }
  ` },
})
const { observeSize, videoPreview, tabIndexFor, channelStatus, outputPath, GestureAxis, defaults, files, LandscapeControls } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('World recalls Waterway app presets without applying a layout or switching on the river', t => {
  t.after(() => files.clear())
  const patch = { waterwaySource: 'Aqueduct', waterwayEntry: 'Roman arch' }
  const legacy = JSON.stringify([{ name: 'Gate', route: { source: 'Hidden', entry: 'Steel floodgate', destination: 'Gorge' } }])
  const presets = JSON.stringify([
    null, { name: 'Invalid', data: { patch: { waterwaySource: 'Hidden' } } },
    { name: 'Too much', data: { patch: { ...patch, resortEnabled: false } } },
    { name: 'Aqueduct', data: { patch } },
    { name: 'Entrance', data: { patch: { waterwayEntry: 'Open air' } } },
  ])
  files.set('waterfallsim.app-presets.v1.waterway', presets)
  for (const layouts of [legacy, 'corrupt']) {
    files.set('cascade.waterways.v1', layouts)
    const controls = new LandscapeControls(), edits = []
    controls.settings = { ...defaults, riverEnabled: false, resortEnabled: true }
    controls.addEventListener('tune', e => edits.push(e.detail))
    const first = layouts === legacy ? 2 : 1
    const currentTarget = { selectedIndex: first }
    controls.recall({ currentTarget })
    assert.equal(currentTarget.selectedIndex, 0)
    controls.recall({ currentTarget: { selectedIndex: first + 1 } })
    assert.deepEqual(edits, [patch, { waterwayEntry: 'Open air' }])
    if (layouts === legacy) {
      controls.recall({ currentTarget: { selectedIndex: 1 } })
      assert.equal(edits[2].waterwayEntry, 'Steel floodgate')
      assert.equal(edits[2].resortEnabled, false)
    }
  }
})

test('a second editor can take an axis before or during a drag', () => {
  const axis = new GestureAxis(12)
  assert.equal(axis.move(12, 22), 22)
  assert.equal(axis.cancel(22), 22)
  assert.equal(axis.move(14, 22), 14)
  assert.equal(axis.cancel(14), 22)
  assert.equal(axis.cancel(30), 30)
  assert.equal(axis.move(15, 30), 15)
  assert.equal(axis.cancel(15), 30)
})

function windowHost() {
  return {
    isConnected: true,
    hasUpdated: false,
    addController(controller) { this.controller = controller },
    renderRoot: { target: null, querySelector() { return this.target } },
    render(target) {
      this.renderRoot.target = target
      this.controller.hostUpdated()
      this.hasUpdated = true
    },
    connect(connected) {
      this.isConnected = connected
      if (connected) this.controller.hostConnected()
      else this.controller.hostDisconnected()
    },
  }
}

test('a preview follows its canvas and feed, including cache detach and reattach without a render', () => {
  const host = windowHost(), log = []
  const feed = id => canvas => {
    log.push(`start ${id}${canvas}`)
    return () => log.push(`stop ${id}${canvas}`)
  }
  host.watchVideo = feed('A')
  videoPreview(host)
  host.connect(true)
  host.render(null)
  host.render(1)
  host.render(1)
  host.render(2)
  host.watchVideo = feed('B')
  host.render(2)
  host.connect(false)
  host.render(3)
  host.connect(true)
  host.watchVideo = undefined
  host.render(3)
  host.connect(false)
  assert.deepEqual(log, ['start A1', 'stop A1', 'start A2', 'stop A2', 'start B2', 'stop B2', 'start B3', 'stop B3'])
})

test('a size observer follows one face, including replacement and a cached return', () => {
  const host = windowHost(), seen = new Set()
  const previous = globalThis.ResizeObserver
  globalThis.ResizeObserver = class {
    observe(target) { seen.add(target) }
    disconnect() { seen.clear() }
  }
  try {
    observeSize(host, () => {}, 'article')
    host.connect(true)
    assert.equal(seen.size, 0)
    host.render('one')
    assert.deepEqual([...seen], ['one'])
    host.render('two')
    assert.deepEqual([...seen], ['two'])
    host.connect(false)
    assert.equal(seen.size, 0)
    host.connect(true)
    assert.deepEqual([...seen], ['two'])
    host.render(null)
    assert.equal(seen.size, 0)
  } finally {
    if (previous) globalThis.ResizeObserver = previous
    else delete globalThis.ResizeObserver
  }
})

test('tabs wrap, keep modifier shortcuts free and only move vertically in a row layout', () => {
  assert.equal(tabIndexFor({ key: 'ArrowLeft' }, 0, 4), 3)
  assert.equal(tabIndexFor({ key: 'ArrowRight' }, 3, 4), 0)
  assert.equal(tabIndexFor({ key: 'Home' }, 3, 4), 0)
  assert.equal(tabIndexFor({ key: 'End' }, 0, 4), 3)
  assert.equal(tabIndexFor({ key: 'ArrowDown' }, 1, 7), undefined)
  assert.equal(tabIndexFor({ key: 'ArrowUp' }, 1, 7, 3), 5)
  assert.equal(tabIndexFor({ key: 'Home' }, 0, 0), undefined)
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey'])
    assert.equal(tabIndexFor({ key: 'ArrowLeft', [modifier]: true }, 2, 4), undefined)
})

test('a strip reports the first silent stage but distinguishes dry mute from muted sends', () => {
  const s = { ...defaults, audioLevel: 1, audioMixChoirMute: 1, audioMixChoirDry: -60, audioMixChoirTapeA: -60, audioMixChoirTapeB: -60 }
  assert.equal(channelStatus(s, false, 'Choir'), 'Audio off or paused')
  assert.equal(channelStatus(s, true, 'Choir', 'No source'), 'Choir muted')
  s.audioMixChoirMute = 0
  assert.equal(channelStatus(s, true, 'Choir', 'No source'), 'No source')
  assert.equal(channelStatus(s, true, 'Choir'), 'Dry and sends off')
  s.audioMixChoirTapeB = -12
  assert.equal(channelStatus(s, true, 'Choir'), '')
  assert.deepEqual(outputPath(s, 'Choir'), { blocked: '', via: 'B', path: 'Dry off · via B' })
  s.audioMixChoirDry = 0
  assert.equal(channelStatus(s, true, 'Choir'), '')
})

test('dry and wet paths follow their own gates, including a soloed return without a send', () => {
  for (const bus of ['Rings', 'Synth', 'Crickets', 'Field']) {
    const path = (patch = {}) => outputPath({
      ...defaults, ['audioMix' + bus + 'Dry']: 0,
      ['audioMix' + bus + 'TapeA']: -60, ['audioMix' + bus + 'TapeB']: -12,
      audioTapeALevel: 0, audioTapeBLevel: 0, audioTapeAMute: 0, audioTapeBMute: 0,
      audioTapeASolo: 0, audioTapeBSolo: 0, ...patch,
    }, bus)
    const wet = { ['audioMix' + bus + 'Dry']: -60 }
    assert.equal(path({ audioTapeASolo: 1 }).blocked, 'Return soloed · A send off')
    assert.equal(path({ audioTapeBSolo: 1 }).blocked, '')
    assert.equal(path({ ...wet, audioTapeBMute: 1 }).blocked, 'Return B off')
    assert.equal(path({ ...wet, audioTapeBLevel: -60 }).blocked, 'Return B off')
    assert.equal(path({ ...wet, audioTapeBLevel: -59.9 }).path, 'Dry off · via B')
    assert.equal(path({ ...wet, ['audioMix' + bus + 'TapeB']: -60 }).blocked, 'Dry and sends off')
    assert.equal(path({ ...wet, ['audioMix' + bus + 'TapeA']: -9 }).path, 'Dry off · via A+B')
    assert.equal(path({ audioTapeBMute: 1 }).blocked, '')
  }
})

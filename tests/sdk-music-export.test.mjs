import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { ownElements } from './midi/shared-process.mjs'

// Exercise the real export snapshot, score rendering and playback clock.
// The device and offline mixer share an in-memory patch bay.
const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    contents: `
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { MusicTransport, renderSong } from '@waterfallmusic/sdk/transport'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
    `,
    resolveDir: resolve('examples/mixer'),
  },
  plugins: [{
    name: 'test-mixer',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\/scene\/sound-morph$/ }, ({ path }) =>
        ({ path, namespace: 'mixer' }))
      builder.onLoad({ filter: /.*/, namespace: 'mixer' }, () => ({
        contents: 'export class SoundMixer { constructor(ctx) { return ctx } }',
      }))
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements,
  footer: { js: '//# sourceURL=music-export.js' },
})
const { MusicProject, MusicTransport, renderSong, generators, generatorDefaults, devices, fresh } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

class Clock {
  currentTime = 0
  constructor(_channels, length, sampleRate) { Object.assign(this, { length, sampleRate }) }
  createGain() {
    return {
      context: this,
      gain: {
        value: 1, cancelScheduledValues() {}, setValueAtTime() {},
        setTargetAtTime(value) { this.value = value },
      },
      connect(node) { this.to = node; return node },
      disconnect() { delete this.to },
    }
  }
  createStereoPanner() { return { ...this.createGain(), pan: this.createGain().gain } }
  inputs = new Map()
  input(bus) {
    if (!this.inputs.has(bus)) this.inputs.set(bus, { bus })
    return this.inputs.get(bus)
  }
  submix() {}
  updateScene() {}
  playbackWindow() {}
  schedule() {}
  close() {}
  async resume() {}
  async suspend(time) { this.currentTime = time }
  async startRendering() {}
}

test('export and Play use the same owner mix and never send MIDI to the autonomous voice', async t => {
  const { song, transport } = desk(t)
  const heard = []
  t.mock.method(devices.foreverfalls, 'create', (_, outlet) => ({
    update() {}, close() {},
    trigger() { assert.fail('owner is not a note subscription') },
    pulse(_patch, frame) {
      let node = outlet, level = 1, pan = 0
      while (node.to) {
        level *= node.gain.value
        if (node.pan) pan = node.pan.value
        node = node.to
      }
      heard.push({ bus: node.bus, level, pan, step: frame.step })
    },
  }))
  song.sequence.setStep(16, 1, { note: 70, velocity: 127 })
  song.sequence.setChannel(16, { pan: 0, expression: 64 })
  song.sequence.hold([{ channel: 16, field: 'volume', value: 40 }])
  song.routeAudio(16, 'Bells')
  song.setConstellation({ foreverfalls: { ...fresh('foreverfalls'), on: true, owner: 16, level: 100 } })
  await renderSong(song, .1)
  assert.deepEqual(heard, [{ bus: 'Bells', level: 40 * 64 / 127 ** 2, pan: -1, step: 0 }])
  const bounce = heard.splice(0)
  await transport.play()
  assert.equal(transport.error, '')
  assert.deepEqual(heard, bounce)
})

function desk(t) {
  const { window, OfflineAudioContext } = globalThis
  globalThis.window = globalThis
  globalThis.OfflineAudioContext = Clock
  t.after(() => {
    if (window) globalThis.window = window
    else delete globalThis.window
    if (OfflineAudioContext) globalThis.OfflineAudioContext = OfflineAudioContext
    else delete globalThis.OfflineAudioContext
  })
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] })
  const song = new MusicProject()
  const ctx = new Clock()
  ctx.context = ctx
  song.audio = ctx
  const transport = new MusicTransport(song)
  t.after(() => { transport.close(); song.close() })
  return { song, transport, ctx }
}

test('export opens on the next Play downbeat after Stop, then turns only later pages', async t => {
  const { song, transport, ctx } = desk(t)
  const s = song.sequence
  s.clock(120, 16)
  const set = (n, id, patch) => s.setGenerator(n, {
    active: id, patches: { [id]: { ...generatorDefaults(generators[id]), ...patch } },
  })
  set(1, 'roadbook', { auto: 1, lock: 0, density: 80 })
  set(2, 'onedrop', {})
  set(3, 'roadbook', { auto: 0 })
  await transport.play()
  assert.equal(transport.error, '')
  ctx.currentTime = .2
  t.mock.timers.tick(16)
  assert.equal(s.generator(1).patches.roadbook.armed, 1)
  set(2, 'onedrop', { cue: 2, armed: 1, boundary: 16 })
  transport.stop()

  const attacks = score => score.messages().filter(e => e.bytes[0] >> 4 === 9)
    .map(e => [e.seconds, ...e.bytes])
  const saved = s.describe()
  const shown = attacks(s)
  const laps = []
  // An export plays a sampler of its own. Listen to that one and to the desk's.
  t.mock.method(Object.getPrototypeOf(song.sampler), 'render', score => { laps.push(attacks(score)) })
  await renderSong(song, s.seconds * 3)
  assert.deepEqual(s.describe(), saved)
  assert.deepEqual(attacks(s), shown)
  const bounce = laps.splice(0)
  assert.equal(bounce.length, 3)
  await transport.play()
  assert.equal(transport.error, '')
  assert.equal(s.generator(2).patches.onedrop.cue, 0)
  const [opening] = laps
  for (const channel of [1, 2, 3]) {
    const part = list => list.filter(([, status]) => status === 143 + channel)
    assert.ok(part(opening).length)
    if (channel === 3) assert.deepEqual(part(opening), part(shown))
    else assert.notDeepEqual(part(opening), part(shown))
  }
  for (const page of bounce) {
    assert.deepEqual(page, attacks(s))
    s.advanceGenerators(.2)
    s.advanceGenerators(0)
  }
})

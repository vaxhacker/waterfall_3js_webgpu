import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/sidechain'
      export { sidechainBankReady } from './src/ui/events'
      export { InputHistory } from './src/ui/input-history'
      export { advanceEnvelope, initialFollower } from './src/sim/route-envelope'
      export { followerReading } from './src/sim/route-followers'
      export { sceneChanges, resetSetting } from './src/sim/scene-changes'
      export { readShare, shareURL } from './src/sim/share'
      export { assignable, carryFeedback, advanceLive } from './src/sim/modulation'
      export { scoreSource } from './src/sim/scene-signals'
      export { editFollower, editRoute, setConnection, sidechainConnection } from './src/sim/routing'
      export * from './src/sim/sidechain-presets'
      export { InputCheck } from './src/sim/input-detector'
      export * from './src/sim/music-motion'
      export { logarithmicDial } from './src/sim/dials'
      export { predict, newConnection, projectRoute, signalName } from './src/ui/input-routing'
      export { CameraRig } from './src/sim/camera'
      export { sceneJSON, restoreScene, validateSettings } from './src/sim/config'
      export { Simulation, halfHeight } from './src/sim/dynamics'
      export { defaults, presets, preset, controls, copySettings, draftFrame, materializeFrame } from './src/sim/settings'
      export { compressorRecipes } from './src/sim/input-compressor'
      export { visualizers } from './src/sim/visualizer'
      export { soundIntoLight } from './src/sim/visualizer-tour'
      export { applyPatch } from './src/sim/recipe'
      export { modulate, liveSettings, renderSettings, retune, retuneEdit } from './src/sim/modulation'
      export { airState } from './src/sim/environment'
    `,
    resolveDir: process.cwd(),
  },
  // Keep fake audio devices local to this bundle, including during npm test.
  banner: { js: 'export const devices = {}' },
  define: {
    AudioContext: 'devices.AudioContext',
    navigator: 'devices.navigator',
    'globalThis.isSecureContext': 'devices.secure',
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  advanceEnvelope, initialFollower, followerReading, editFollower, sceneChanges, resetSetting,
  readShare, shareURL, assignable, carryFeedback, advanceLive, scoreSource,
  InputHistory, sidechainBankReady, editRoute, setConnection, sidechainConnection,
  CameraRig,
  logarithmicDial,
  predict, newConnection, projectRoute, signalName,
  controls,
  ChainFollower,
  InputCheck,
  Sidechain,
  Simulation,
  addChainRoutes,
  airState,
  applyPatch,
  retune,
  retuneEdit,
  chainAdvice,
  chainControls,
  chainDefaults,
  chainPresets,
  MusicAudition,
  musicResponses,
  defaults,
  presets,
  preset,
  visualizers,
  compressorRecipes,
  soundIntoLight,
  detectorDefaults,
  devices,
  follow,
  halfHeight,
  liveSettings,
  copySettings,
  draftFrame,
  renderSettings,
  materializeFrame,
  modulate,
  restoreScene,
  sceneJSON,
  suggestedRoutes,
  validateSettings,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function close(actual, expected, epsilon = 1e-10) {
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≈ ${expected}`)
}

test('saved scenes without peak, transient and hold controls keep their RMS behavior', () => {
  const rig = new CameraRig()
  const sim = new Simulation()
  const scene = JSON.parse(sceneJSON({ ...defaults, chainGain: 10, chainDepth: -20 }, rig, sim, 0))
  const legacy = [
    'chainLow',
    'chainHigh',
    'chainDepth',
    'chainGate',
    'chainGain',
    'chainCurve',
    'chainAttack',
    'chainRelease',
  ]
  for (const key of Object.keys(chainDefaults)) if (!legacy.includes(key)) delete scene.settings[key]
  const { settings: s } = restoreScene(JSON.stringify(scene), rig, sim)
  assert.deepEqual([s.chainPeak, s.chainTransient, s.chainHold, s.chainDepth], [0, 0, 0, -20])
  assert.deepEqual([s.chainAdsr, s.chainEqAGain, s.chainEqMix], [0, 0, 100])
  const f = new ChainFollower()
  let expected = 0
  for (const rms of [0, 1e-6, 0.03, 0.9, 0.4, 0, 0, 0.007, 0]) {
    expected = follow(s, rms, expected, 1 / 60)
    close(f.sample(s, rms, 1, 1 / 60), expected)
  }
})

test('peak blend picks out short spikes and transient focus rejects sustained notes', () => {
  const s = { ...chainDefaults, chainGain: 0, chainAttack: 1, chainRelease: 25 }
  const sample = (chainPeak) => new ChainFollower().sample({ ...s, chainPeak }, 0.01, 0.9, 0.1)
  assert.ok(sample(0) < 0.01 && sample(100) > 0.89)
  close(sample(50), (sample(0) + sample(100)) / 2)
  const f = new ChainFollower()
  const step = (v) => f.sample({ ...s, chainTransient: 100 }, v, v, 1 / 60)
  assert.ok(step(0.2) > 0.19)
  for (let i = 0; i < 120; i++) step(0.2)
  assert.ok(f.level < 1e-8)
  assert.ok(step(0.8) > 0.59)
  const before = f.level
  assert.equal(f.sample(s, 0, 0, -1), before)
})

const recipe = (name) => chainPresets.find((p) => p.name === name)

test('all sidechain presets have complete controls, distinct motion and saveable signed routes', () => {
  const keys = Object.keys(chainDefaults).sort()
  assert.deepEqual(Object.keys(chainAdvice).sort(), keys)
  assert.deepEqual(
    Object.keys(chainControls).sort(),
    keys.filter((key) => key !== 'chainCompress'),
  )
  assert.equal(defaults.chainCompress, false)
  assert.equal(new Set(chainPresets.map((p) => p.name)).size, chainPresets.length)
  const levels = new Set()
  for (const preset of chainPresets) {
    const { name, patch, description } = preset
    assert.ok(description.length > 20 && patch.chainLow < patch.chainHigh, name)
    assert.deepEqual(Object.keys(patch).sort(), Object.keys(detectorDefaults).sort(), name)
    const s = { ...defaults, ...patch, ...addChainRoutes(defaults, preset) }
    assert.deepEqual(validateSettings(s), s, name)
    assert.equal(s.audioLevel, defaults.audioLevel)
    assert.equal(s.routes.audioLevel, undefined)
    assert.ok(Object.keys(s.routes).length > 0)
    const f = new ChainFollower()
    const impulse = f.sample(s, 0.06, 0.22, 1 / 60)
    assert.ok(impulse > 0 && impulse <= 1)
    const motion = (impulse * s.chainDepth) / 100
    levels.add(motion)
    const live = modulate({ ...s, audioPad: 56 }, 0, s.chainDepth / 100)
    for (const { key, amount } of suggestedRoutes(defaults, preset)) {
      assert.equal(s.routes[key], 16)
      assert.equal(s.routeAmounts[key][16], amount)
      const base = key === 'audioPad' ? 56 : s[key]
      assert.ok((live[key] - base) * motion * amount > 0, `${name} · ${key}`)
    }
    assert.ok(f.sample(s, 0, 0, 30) < 0.0001, name)
  }
  assert.equal(levels.size, chainPresets.length)
})

test('suggestions preserve custom sidechains, LFO amounts and unrelated connections', () => {
  const base = {
    ...defaults,
    routes: { flow: 5, mist: 18, spray: 16 },
    routeAmounts: { flow: { 1: 0.15, 4: -0.3 }, mist: { 16: 0.45 }, spray: { 16: -0.21 } },
  }
  const before = structuredClone(base)
  const kick = recipe('Kick')
  assert.deepEqual(suggestedRoutes(base, kick), [{ key: 'flow', amount: 0.78 }])
  const routes = addChainRoutes(base, kick)
  assert.deepEqual(routes.routes, { ...base.routes, flow: 21 })
  assert.deepEqual(routes.routeAmounts, {
    ...base.routeAmounts,
    flow: { 1: 0.15, 4: -0.3, 16: 0.78 },
  })
  assert.deepEqual(suggestedRoutes(routes, kick), [])
  assert.deepEqual(addChainRoutes(routes, kick), routes)
  assert.deepEqual(base, before)
  const s = { ...base, ...kick.patch, ...routes }
  const json = sceneJSON(s, new CameraRig(), new Simulation(), 0)
  assert.deepEqual(restoreScene(json, new CameraRig(), new Simulation()).settings, s)
})

test('talk-over ducks only explicitly added audio routes, bass duck reverses positive routes', () => {
  const talk = recipe('Talk-over')
  const base = { ...defaults, audioPad: 63, audioField: 52, ...talk.patch }
  assert.deepEqual(modulate(base, 0, 0.4), base)
  const mapped = { ...base, ...addChainRoutes(base, talk) }
  const live = modulate(mapped, 0, 0.4)
  assert.equal(live.audioPad, 31)
  assert.equal(live.audioField, 32)
  assert.equal(live.audioLevel, base.audioLevel)
  const bass = recipe('Bass duck')
  const s = { ...defaults, ...bass.patch, ...addChainRoutes(defaults, bass) }
  const dip = modulate(s, 0, s.chainDepth / 100)
  assert.ok(dip.flow < s.flow && dip.foam < s.foam)
})

test('frame sampling applies routes before ice and liquid mixing without changing editable dials', () => {
  const sim = { signalTime: 1.25, time: 0.32 }
  assert.equal(liveSettings(defaults, sim), defaults)
  for (const routes of [{}, { liquidMix: 16, airTemp: 1 }, { liquidMix: 17, rateA: 2 }]) {
    const base = { ...defaults, liquidMix: 47, liquidB: 'Molasses', iceGrowth: 2, airTemp: -4, routes }
    const original = structuredClone(base)
    const sampled = liveSettings(base, sim, 0.23)
    const expected = airState(modulate(original, sim.signalTime, 0.23), sim.time)
    const view = renderSettings(base, sim, 0.23)
    assert.deepEqual(materializeFrame(view), expected)
    assert.deepEqual(sampled, expected)
    assert.notEqual(sampled, base)
    liveSettings(base, { signalTime: 1.5, time: 0.42 }, 0.07)
    assert.deepEqual(sampled, expected)
    assert.deepEqual(copySettings(view), expected)
    assert.deepEqual(base, original)
  }
})

test('a dial edit anchors feedback and audio automation without baking sampled values into the scene', () => {
  const routes = { demoMix: 1, audioToneFallsLow: 1, audioMixFallsDry: 17, rateA: 18, depthB: 1 }
  const base = {
    ...defaults, demo: 'Tunnel', demoMix: .4, audioToneFallsLow: 2, audioMixFallsDry: -24,
    rateA: .54, depthA: 23, depthB: 18, routes,
  }
  const t = .713, input = .31
  const saved = structuredClone(base)
  const sampled = modulate(structuredClone(base), t, input)
  const patch = { demoScale: 1.72, audioToneFallsLow: -2 }
  const next = applyPatch(base, patch)
  const untouched = structuredClone(next)
  const expected = { ...next, lfoClock: sampled.lfoClock }
  assert.notEqual(sampled.audioMixFallsDry, base.audioMixFallsDry)
  assert.notEqual(sampled.demoMix, base.demoMix)
  assert.deepEqual(retune(base, next, t, input), expected)
  assert.deepEqual(next, untouched)
  assert.equal(retuneEdit(base, next, t, input), next)
  assert.deepEqual(next, expected)
  assert.deepEqual(base, saved)
  const used = modulate(next, t + .002, .43)
  assert.deepEqual(used, modulate(expected, t + .002, .43))
  assert.deepEqual(next, expected)
})

test('a live frame preserves every scene field through GPU quality caps, worker transfer and later samples', () => {
  const time = { signalTime: 1.32, time: 1.23 }
  assert.equal(materializeFrame(defaults), defaults)
  for (let i = 0; i < presets.length; i++) {
    const s = preset(i)
    const sampled = renderSettings(s, time, 0.43)
    const expected = liveSettings(s, time, 0.43)
    const cap = draftFrame(sampled)
    cap.foliage = false
    const flat = materializeFrame(cap)
    assert.equal(flat.foliage, false)
    for (const key of Object.keys(expected)) {
      if (sampled[key] !== expected[key]) assert.deepEqual(sampled[key], expected[key], presets[i].name + ' · ' + key)
      if (key !== 'foliage' && flat[key] !== sampled[key]) assert.deepEqual(flat[key], sampled[key], key)
    }
    if (i % 40 === 0) {
      renderSettings(s, { signalTime: 1.57, time: 1.45 }, 0.57)
      assert.deepEqual(structuredClone(flat), { ...expected, foliage: false })
      assert.deepEqual(copySettings(sampled),expected)
    }
  }
  const locked = Object.freeze({...defaults, routes:{flow: 1}})
  assert.deepEqual(renderSettings(locked,time),liveSettings(locked,time))
})

test('hold uses only its remaining time and the release spans any frame boundary', () => {
  const s = { ...chainDefaults, chainHold: 80, chainRelease: 120 }
  for (const fps of [10, 30, 60, 144]) {
    const f = new ChainFollower()
    const high = f.sample(s, 1, 1, 0.05)
    for (let i = 1; i <= fps; i++) {
      const elapsed = Math.max(0, i / fps - 0.08)
      close(f.sample(s, 0, 0, 1 / fps), high * Math.exp(-elapsed / 0.12))
    }
  }
})

// Only the analysis path is available. Any attempt to play or capture an
// input would have to connect another node, which changes the asserted graph.
class TestContext {
  sampleRate = 32000
  currentTime = 1
  state = 'running'
  closed = false
  edges = []
  filters = []
  source = this.node()
  analysers = []
  node() {
    return {
      context: this,
      connect(to) {
        this.context.edges.push([this, to])
        return to
      },
      disconnect(to) {
        this.context.edges = this.context.edges.filter(([a, b]) => a !== this || (to && b !== to))
      },
    }
  }
  parameter() {
    return {
      cancelled: [],
      cancelScheduledValues(t) {
        this.cancelled.push(t)
      },
      changes: [],
      setTargetAtTime(...args) {
        this.changes.push(args)
      },
    }
  }
  createGain() {
    return { ...this.node(), gain: this.parameter() }
  }
  createBiquadFilter() {
    const filter = {
      ...this.node(),
      Q: this.parameter(),
      gain: this.parameter(),
      frequency: this.parameter(),
    }
    this.filters.push(filter)
    return filter
  }
  compressors = []
  createDynamicsCompressor() {
    const node = {
      ...this.node(),
      threshold: this.parameter(),
      knee: this.parameter(),
      ratio: this.parameter(),
      attack: this.parameter(),
      release: this.parameter(),
      reduction: -11.75,
    }
    this.compressors.push(node)
    return node
  }
  createChannelSplitter(count) {
    assert.equal(count, 2)
    return this.node()
  }
  createAnalyser() {
    const analyser = {
      ...this.node(),
      getFloatTimeDomainData(samples) {
        samples.fill(0)
        samples[samples.length - 8] = -0.5
      },
    }
    this.analysers.push(analyser)
    return analyser
  }
  createMediaStreamSource() {
    return this.source
  }
  async decodeAudioData(data) {
    return data
  }
  createBufferSource() {
    return Object.assign(this.source, { start() {} })
  }
  async resume() {}
  async close() {
    this.closed = true
    this.state = 'closed'
  }
  checkGraph(...eq) {
    const [high, low] = this.filters
    assert.deepEqual([high.type, low.type], ['highpass', 'lowpass'])
    const seen = new Set([this.source])
    const sinks = []
    for (const node of seen) {
      const edges = this.edges.filter(([from]) => from === node)
      if (!edges.length) sinks.push(node)
      for (const [, to] of edges) seen.add(to)
    }
    assert.equal(sinks.length, 2)
    assert.deepEqual(sinks, this.analysers)
    // The detector always owns two cuts. A flat EQ has no filter bank.
    assert.deepEqual(this.filters.map((node) => node.type), ['highpass', 'lowpass', ...eq])
    assert.ok(this.filters.every((filter) => seen.has(filter)))
  }
}

test('Mix listens only when enabled, filters track modulation and disconnect keeps the mixer alive', async () => {
  let enabled = false
  const ctx = new TestContext()
  const base = { ...defaults, ...recipe('Hi-hats').patch }
  const chain = new Sidechain(
    () => (enabled ? ctx.source : undefined),
    () => base,
  )
  await chain.connect('Mix')
  assert.equal(chain.mode, undefined)
  assert.match(chain.message, /Enable/)
  assert.equal(ctx.edges.length, 0)
  enabled = true
  await chain.connect('Mix')
  ctx.checkGraph()
  const [high, low] = ctx.filters.map((f) => f.frequency)
  assert.deepEqual([high.value, low.value], [5200, ctx.sampleRate / 2])
  chain.tick(base, 0.1)
  assert.equal(high.changes.length + low.changes.length, 0)
  const s = {
    ...base,
    chainEqAGain: 4,
    chainLow: 500,
    chainHigh: 300,
    chainGain: 0,
    chainPeak: 100,
    chainTransient: 0,
    chainDepth: -25,
  }
  chain.tick(s, 1 / 60)
  chain.tick(s, 1 / 60)
  assert.deepEqual(high.changes, [[300, 1, 0.012]])
  assert.deepEqual(low.changes, [[500, 1, 0.012]])
  ctx.checkGraph('lowshelf')
  const shelf = ctx.filters[2]
  assert.equal(shelf.gain.value, 4)
  chain.tick({ ...s, chainEqAGain: 3.5 }, 1 / 60)
  assert.deepEqual(shelf.gain.changes.at(-1), [3.5, 1, 0.018])
  ctx.checkGraph('lowshelf')
  close(chain.input, 0.5)
  assert.ok(chain.level > 0)
  close(chain.value, -0.25 * chain.level)
  chain.disconnect()
  assert.equal(ctx.closed, false)
  assert.equal(
    ctx.edges.some(([from]) => from === ctx.source),
    false,
  )
  assert.deepEqual([chain.mode, chain.level, chain.input, chain.value], [undefined, 0, 0, 0])
})

test('Mix releases stale blocks on suspension and attaches once to a replacement output', async () => {
  const first = new TestContext()
  let current = first
  const s = { ...defaults, chainPeak: 100, chainGain: 0, chainAttack: 1, chainRelease: 20 }
  const chain = new Sidechain(() => current?.source)
  await chain.connect('Mix')
  chain.tick(s, 0.1)
  close(chain.input, 0.5)
  first.state = 'suspended'
  chain.tick(s, 1)
  close(chain.input, 0)
  close(chain.value, 0)
  first.state = 'running'
  chain.tick(s, 0.1)
  close(chain.input, 0.5)
  await first.close()
  first.source.disconnect = () => assert.fail('closed mixer already detached its outputs')
  current = new TestContext()
  for (let i = 0; i < 10; i++) chain.tick(s, 0.1)
  current.checkGraph()
  close(chain.input, 0.5)
  const second = current
  current = undefined
  chain.tick(s, 0.1)
  assert.equal(second.edges.length, 0)
  assert.equal(second.closed, false)
  assert.equal(chain.mode, undefined)
})

test('only external inputs can insert dynamics, with a real bypass and two silent analysis taps', async () => {
  const contexts = []
  devices.AudioContext = class extends TestContext {
    constructor() {
      super()
      contexts.push(this)
    }
  }
  const mix = new TestContext()
  const base = {
    ...defaults,
    chainCompress: true,
    chainCompThreshold: -37,
    chainCompRatio: 4,
    chainCompAttack: 14,
    chainCompRelease: 360,
    chainCompKnee: 7,
    chainCompTrim: -6,
  }
  const chain = new Sidechain(
    () => mix.source,
    () => base,
  )
  const roundtrip = restoreScene(
    sceneJSON(base, new CameraRig(), new Simulation(), 0),
    new CameraRig(),
    new Simulation(),
  )
  assert.deepEqual(roundtrip.settings, base)
  await chain.connect('Mix')
  chain.tick(base, 0.1)
  mix.checkGraph()
  assert.equal(mix.compressors.length, 0)
  await chain.connect('Water')
  assert.equal(chain.reduction, 0)
  assert.equal(contexts.length, 0)
  const track = new EventTarget()
  track.stop = () => {}
  devices.navigator = { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [track] }) } }
  for (const mode of ['Mic', 'File']) {
    await chain.connect(mode, { name: 'quiet.wav', arrayBuffer: async () => new ArrayBuffer(8) })
    assert.equal(chain.mode, mode)
    const ctx = contexts.at(-1)
    const [node] = ctx.compressors
    ctx.checkGraph()
    assert.deepEqual(
      ['threshold', 'ratio', 'attack', 'release', 'knee'].map((k) => node[k].value),
      [-37, 4, 0.014, 0.36, 7],
    )
    const trim = ctx.edges.find(([from]) => from === node)[1]
    close(trim.gain.value, 10 ** -0.3)
    assert.ok(ctx.edges.some(([a, b]) => a === trim && b === ctx.filters[0]))
    assert.equal(chain.reduction, 11.75)
    const wetCount = ctx.edges.length
    for (let i = 0; i < 4; i++) {
      chain.tick({ ...base, chainCompress: false }, 0.02)
      assert.equal(ctx.edges.length, wetCount - 2)
      assert.ok(!ctx.edges.some(([a, b]) => [node, trim].includes(a) || [node, trim].includes(b)))
      assert.equal(chain.reduction, 0)
      ctx.checkGraph()
      chain.tick(base, 0.02)
      ctx.checkGraph()
      assert.equal(chain.reduction, 11.75)
      assert.equal(ctx.compressors.length, 1)
    }
    for (let i = 0; i < 4; i++) chain.tick({ ...base, chainCompThreshold: -16 }, 0.1)
    assert.deepEqual(node.threshold.changes.at(-1), [-16, 1, 0.012])
    assert.equal(node.threshold.changes.length, 2)
    chain.disconnect()
    assert.equal(chain.reduction, 0)
    assert.equal(ctx.closed, true)
    assert.equal(ctx.edges.length, 0)
  }
})

test('local file and mic stay silent and a late mic grant cannot replace another input', async () => {
  const contexts = []
  devices.AudioContext = class extends TestContext {
    constructor() {
      super()
      contexts.push(this)
    }
  }
  const track = new EventTarget()
  let stopped = 0
  track.stop = () => {
    stopped++
  }
  const stream = { getTracks: () => [track] }
  let grant
  const permissions = []
  devices.navigator = {
    mediaDevices: {
      getUserMedia(options) {
        permissions.push(options)
        return new Promise((resolve) => {
          grant = () => resolve(stream)
        })
      },
    },
  }
  const chain = new Sidechain(() => undefined)
  for (const { patch } of chainPresets) chain.tick(patch, 1 / 60)
  assert.deepEqual([permissions.length, contexts.length, chain.value], [0, 0, 0])
  const waiting = chain.connect('Mic')
  await Promise.resolve()
  assert.equal(permissions.length, 1)
  await chain.connect('File', { name: 'test.wav', arrayBuffer: () => new ArrayBuffer(16) })
  assert.equal(permissions.length, 1)
  contexts[1].checkGraph()
  grant()
  await waiting
  assert.equal(stopped, 1)
  assert.equal(contexts[0].closed, true)
  assert.equal(chain.mode, 'File')
  chain.tick(chainDefaults, 0.1)
  assert.ok(chain.level > 0)
  const connecting = chain.connect('Mic')
  await Promise.resolve()
  assert.ok(chain.level > 0)
  assert.equal(chain.mode, 'File')
  assert.equal(chain.pending, 'Mic')
  assert.equal(contexts[1].closed, false)
  grant()
  await connecting
  assert.equal(contexts[1].closed, true)
  assert.equal(chain.level, 0)
  contexts[2].checkGraph()
  assert.equal(chain.mode, 'Mic')
  track.dispatchEvent(new Event('ended'))
  assert.equal(stopped, 2)
  assert.equal(chain.mode, undefined)
  assert.equal(contexts[2].closed, true)
})

const envelope = {
  ...detectorDefaults,
  chainGain: 0,
  chainGate: -54,
  chainAdsr: 100,
  chainThreshold: -20,
  chainHysteresis: 6,
  chainHold: 50,
  chainAttack: 100,
  chainDecay: 200,
  chainSustain: 40,
  chainRelease: 300,
}

test('ADSR opens above threshold, holds through dips and retriggers smoothly during release', () => {
  const f = new ChainFollower()
  const step = (input, ms) => f.sample(envelope, input, input, ms / 1000)
  close(step(0.09, 500), 0)
  assert.equal(f.envelope.stage, 'Idle')
  close(step(0.2, 50), 0.5)
  assert.equal(f.envelope.stage, 'Attack')
  // Still above the lower closing threshold despite dipping under the trigger.
  close(step(0.07, 150), 0.7)
  assert.equal(f.envelope.stage, 'Decay')
  close(step(0.07, 200), 0.4)
  assert.equal(f.envelope.stage, 'Sustain')
  close(step(0.01, 40), 0.4)
  close(step(0.01, 160), 0.2)
  assert.equal(f.envelope.stage, 'Release')
  close(step(0.2, 50), 0.6)
  assert.equal(f.envelope.stage, 'Attack')
  close(step(0, 500), 0)
  assert.equal(f.envelope.stage, 'Idle')
})

test('ADSR timing survives low frame rates, obeys the noise floor and blends with continuous motion', () => {
  for (const fps of [10, 30, 60, 144]) {
    const f = new ChainFollower()
    for (let i = 0; i < fps / 2; i++) f.sample(envelope, 0.4, 0.4, 1 / fps)
    close(f.level, 0.4)
    for (let i = 0; i < fps / 5; i++) f.sample(envelope, 0, 0, 1 / fps)
    close(f.level, 0.4 * (1 - (Math.ceil(fps / 5) / fps - 0.05) / 0.3))
  }
  const f = new ChainFollower()
  const strict = { ...envelope, chainGate: -12 }
  close(f.sample(strict, 0.2, 0.2, 1), 0)
  const continuous = follow(envelope, 0.2, 0, 0.1)
  const mixed = (amount) => new ChainFollower().sample({ ...envelope, chainAdsr: amount }, 0.2, 0.2, 0.1)
  close(mixed(0), continuous)
  close(mixed(100), 1)
  close(mixed(25), continuous * 0.75 + 0.25)
  f.sample(envelope, 0.2, 0.2, 0.05)
  f.sample({ ...envelope, chainAdsr: 0 }, 0.2, 0.2, 0.05)
  assert.equal(f.envelope.stage, 'Idle')
})

test('mic errors distinguish insecure sites, blocked permission, missing and busy devices', async () => {
  const chain = new Sidechain(() => undefined)
  const contexts = []
  devices.AudioContext = class extends TestContext {
    constructor() {
      super()
      contexts.push(this)
    }
  }
  devices.secure = false
  await chain.connect('Mic')
  assert.match(chain.message, /HTTPS or on localhost/)
  devices.secure = true
  devices.navigator = {}
  await chain.connect('Mic')
  assert.match(chain.message, /cannot request a microphone/)
  assert.equal(contexts.length, 0)
  for (const [name, recovery] of [
    ['NotAllowedError', /address bar.*reset Microphone.*Reload.*Connect mic/],
    ['SecurityError', /system settings/],
    ['NotFoundError', /No microphone found/],
    ['NotReadableError', /Close other apps/],
  ]) {
    devices.navigator.mediaDevices = { getUserMedia: () => Promise.reject({ name }) }
    await chain.connect('Mic')
    assert.match(chain.message, recovery)
    assert.equal(contexts.at(-1).closed, true)
    assert.deepEqual([chain.mode, chain.value], [undefined, 0])
  }
})

test('water impact input uses the existing ADSR and signed mapping path without audio devices', async () => {
  const chain = new Sidechain(() => {
    throw Error('Audio playback not needed')
  })
  const sim = new Simulation()
  sim.waterInput = chain
  const s = {
    ...defaults,
    chainGain: 0,
    chainAttack: 2,
    chainRelease: 20,
    chainThreshold: -30,
    chainAdsr: 100,
    chainDepth: 50,
    senseRadius: 3,
    senseX: 0,
    senseZ: 2,
    routes: { flow: 16 },
  }
  await chain.connect('Water')
  assert.equal(chain.mode, 'Water')
  chain.impact(s, 'senseDrops', 1, 5, 5)
  sim.tick(s)
  assert.equal(chain.level, 0)
  chain.impact({ ...s, senseDrops: 0 }, 'senseDrops', 1, 0, 2)
  sim.tick(s)
  assert.equal(chain.level, 0)
  chain.impact(s, 'senseDrops', 1, 0, 2)
  sim.tick(s)
  assert.ok(chain.level > 0)
  close(chain.value, chain.level * 0.5)
  assert.ok(modulate(s, sim.signalTime, chain.value).flow > s.flow)
  for (let i = 0; i < 40; i++) sim.tick(s)
  close(chain.level, 0)
  chain.impact(s, 'senseSplash', 0.65, 0, 2)
  chain.sampleWater({ ...s, chainDepth: -50 }, 1 / 120)
  assert.ok(chain.value < 0)
  chain.disconnect()
  chain.impact(s, 'senseStone', 1, 0, 2)
  sim.tick(s)
  close(chain.value, 0)
  assert.equal(chain.mode, undefined)
})

test('contact source sees real drops, skip stones, props, splash and rain once at fixed ticks', () => {
  const sim = new Simulation()
  const hits = []
  let ticks = 0
  sim.waterInput = {
    impact: (_, kind, energy) => {
      if (energy > 0) hits.push(kind)
    },
    sampleWater: () => ticks++,
  }
  const s = { ...defaults, weather: 'Rain', rain: 100, riverEnabled: false, spray: 0 }
  const point = new CameraRig().target.set(0, 0, 2)
  sim.splash(point, s)
  for (const kind of ['drop', 'stone', 'Cork']) {
    const body = {
      p: point.clone().set(hits.length, 0, 2),
      v: point.clone().set(0, -2, kind === 'stone' ? 8 : 0),
      radius: 0.04,
      kind,
      angle: 0,
      age: 0,
      skips: 0,
    }
    // Drop each shape from 5 mm above the moving water after the splash.
    body.p.y = sim.poolLevel(s, body.p.x, body.p.z) + halfHeight(body, s) + 0.005
    sim.bodies.push(body)
    sim.tick(s)
    sim.bodies.length = 0
  }
  sim.advance(0.1, s)
  assert.equal(ticks, 15)
  for (const k of ['senseDrops', 'senseStone', 'senseObjects', 'senseSplash', 'senseRain'])
    assert.ok(hits.includes(k), k)
})

test('Signal check reveals −72 dBFS audio, rejects the floor and comes back to rest', () => {
  const { patch } = recipe('Signal check')
  const f = new ChainFollower()
  const input = (db, count) => {
    const rms = 10 ** (db / 20)
    for (let i = 0; i < count; i++) f.sample(patch, rms, rms * Math.SQRT2, 1 / 60)
    return f.level
  }
  assert.equal(input(-90, 60), 0)
  const faint = input(-72, 12)
  assert.ok(faint > 0.17 && faint < 0.29, faint)
  const quiet = input(-54, 12)
  assert.ok(quiet > faint * 2 && quiet < 0.75, quiet)
  assert.ok(input(-30, 4) > 0.99)
  assert.ok(input(-Infinity, 180) < 0.00001)
})

test('Sound into Light scenes move visible controls on the detector without choosing an input', () => {
  const labels = [...chainPresets.map((p) => p.name), ...Object.keys(compressorRecipes)]
  assert.equal(new Set(labels).size, labels.length, 'every visible recipe has a distinct name')
  assert.equal(visualizers.length, 6)
  assert.equal(soundIntoLight.length, visualizers.length)
  for (const [index, scene] of soundIntoLight.entries()) {
    const s = preset(presets.findIndex(({ name }) => name === scene.name))
    const { patch, suggestions } = visualizers[index]
    const f = new ChainFollower()
    for (const [k, v] of Object.entries(patch)) assert.equal(s[k], v, scene.name + ' ' + k)
    const value = f.sample(s, 0.06, 0.18, 0.12) * (s.chainDepth / 100)
    assert.ok(value > 0, scene.name)
    const quiet = modulate(s, 0, 0)
    const loud = modulate(s, 0, value)
    for (const [key, amount] of Object.entries(suggestions)) {
      assert.equal(s.routes[key], 16)
      assert.equal(s.routeAmounts[key][16], amount)
      assert.ok((loud[key] - quiet[key]) * amount > 0, scene.name + ' ' + key)
    }
    assert.equal(loud.audioLevel, s.audioLevel)
    assert.equal(new Sidechain(() => undefined).mode, undefined)
    assert.deepEqual(validateSettings(s), s)
  }
})

test('music buttons switch detector and destinations together without rewriting user connections', () => {
  const stored = {
    ...defaults,
    routes: { flow: 1, mist: 16, spray: 18 },
    routeAmounts: { flow: { 1: 0.19 }, spray: { 2: 0.45, 16: -0.18 } },
    routeRanges: { flow: { 16: { min: 0, max: 0, scale: 1, curve: 1 } } },
  }
  const before = structuredClone(stored)
  const bank = new MusicAudition()
  let s = stored
  for (const response of musicResponses) {
    const audition = bank.apply(s, response)
    s = { ...s, ...audition }
    assert.equal(s.chainAdapt, 100)
    assert.equal(s.routeAmounts.spray[16], -0.18)
    assert.equal(s.routeAmounts.flow[1], 0.19)
    assert.equal(s.routes.spray, 18)
    assert.equal(s.routes.mist, 16)
    assert.equal(s.audioLevel, stored.audioLevel)
    if (response.suggestions.flow) {
      assert.equal(s.routes.flow, 17)
      assert.equal(s.routeRanges.flow?.[16], undefined)
    } else {
      assert.equal(s.routes.flow, 1)
      assert.deepEqual(s.routeRanges.flow, stored.routeRanges.flow)
    }
    assert.equal(s.routes.bloom, response.suggestions.bloom ? 16 : undefined)
    assert.equal(bank.owns(s), true)
  }
  assert.deepEqual({ ...s, ...bank.restore(s) }, before)
  assert.deepEqual(stored, before)
  const live = { ...stored, ...bank.apply(stored, musicResponses[0]) }
  const manual = { ...live, routeAmounts: { ...live.routeAmounts, flow: { 1: 0.19, 16: -0.2 } } }
  assert.equal(bank.restore(manual), undefined)
})

test('music responses reach every scene, survive save and keep low-level noise out', () => {
  for (let index = 0; index < presets.length; index++) {
    const s = preset(index)
    for (const recipe of musicResponses) {
      const row = new MusicAudition().apply(s, recipe)
      const next = { ...s, ...row }
      const idle = modulate(next, 0.4, 0),
        active = modulate(next, 0.4, 0.55)
      const moves = Object.keys(recipe.suggestions).filter((k) => Math.abs(idle[k] - active[k]) > 0.001)
      assert.ok(moves.length >= 1, recipe.name + ' → ' + presets[index].name)
    }
  }
  for (const recipe of musicResponses) {
    const patch = new MusicAudition().apply(defaults, recipe)
    const s = { ...defaults, ...patch, ball: 'Stick' }
    assert.deepEqual(validateSettings(s), s)
    const rig = new CameraRig(),
      sim = new Simulation()
    assert.deepEqual(restoreScene(sceneJSON(s, rig, sim, 0), rig, sim).settings, s)
    const f = new ChainFollower()
    for (let i = 0; i < 280; i++) assert.equal(f.sample(s, 1e-6, 1e-5, 0.008), 0)
  }
})

test('level following recovers between a loud chorus, quiet verse, silence and a second track', () => {
  for (const name of ['Loud playback', 'Sub pressure', 'Kick']) {
    const { patch: s } = recipe(name)
    const f = new ChainFollower()
    function hits(db, count) {
      const peaks = []
      const gain = 10 ** (db / 20)
      for (let k = 0; k < count; k++) {
        let highest = 0
        for (let n = 0; n < 80; n++) {
          const energy = gain * (0.14 + 0.8 * Math.exp(-0.13 * n))
          const value = f.sample(s, energy, energy * 1.3, 0.006)
          highest = Math.max(highest, value)
          assert.ok(value >= 0 && value < 1)
        }
        peaks.push(highest)
      }
      return peaks
    }
    const first = hits(-9, 8)
    const next = hits(-29, 13)
    assert.ok(first.at(-1) > 0.7)
    assert.ok(next.at(-1) > first.at(-1) * 0.64, name + ' ' + next)
    assert.ok(hits(-Infinity, 4).at(-1) < 0.005)
    assert.ok(hits(-10, 1)[0] > 0.65)
  }
})

test('music attacks keep moving right through a loud peak, even on maxed-out dials', () => {
  for (const recipe of musicResponses) {
    for (const key of Object.keys(recipe.suggestions)) {
      const [, low, high, step] = controls[key]
      for (const fraction of [0, 0.46, 0.78, 0.8, 1]) {
        const s = { ...defaults, [key]: low + fraction * (high - low) }
        const fresh = { ...s, ...new MusicAudition().apply(s, recipe) }
        const amount = fresh.routeAmounts[key][16]
        assert.equal(amount < 0, fraction > 0.79)
        const attack = (strength) => modulate(fresh, 0, (strength * fresh.chainDepth) / 100)[key]
        const peak = attack(1)
        assert.ok(peak > low && peak < high, [recipe.name, key, peak, step].join(' '))
        assert.ok(Math.abs(peak - attack(0.88)) > 1e-6, [recipe.name, key].join(' '))
      }
    }
  }
})

test('split EQ settings and routes survive saves without capturing a live monitor', () => {
  const s = {
    ...defaults,
    audioEqMode: 1, audioEqWidth: 114, audioEqSideBType: 3, audioEqSideBQ: 8.5,
    chainEqMode: 2, chainEqSideHOn: 1, chainEqSideHType: 4, chainEqSideHHz: 480,
    depthA: 10, shapeA: 'Sine', phaseA: 90,
    routes: { audioEqSideBHz: 1, chainEqSideHQ: 16 },
  }
  const frame = modulate(s, 0, 0.2)
  assert.ok(frame.audioEqSideBHz > s.audioEqSideBHz && frame.chainEqSideHQ > s.chainEqSideHQ)
  assert.equal(frame.audioEqBHz, s.audioEqBHz)
  assert.equal(frame.chainEqHQ, s.chainEqHQ)
  const encoded = sceneJSON(s, new CameraRig(), new Simulation(), 0)
  assert.deepEqual(restoreScene(encoded, new CameraRig(), new Simulation()).settings, s)
  assert.doesNotMatch(encoded, /(?:audio|chain)Eq(?:Scope|Solo|Monitor)/)
  const old = { ...defaults, audioEqAGain: 2, chainEqCHz: 1100, chainEqCGain: -5 }
  for (const key of Object.keys(old)) {
    if (/^(audio|chain)Eq/.test(key) && !/Eq(Trim|Mix|LowCut|HighCut|[A-F](Hz|Gain)|[B-E]Q)$/.test(key)) delete old[key]
  }
  const legacy = validateSettings(old)
  assert.equal(legacy.audioEqAGain, 2)
  assert.equal(legacy.chainEqCHz, 1100)
  assert.equal(legacy.audioEqMode + legacy.chainEqMode + legacy.chainEqGOn + legacy.audioEqHOn, 0)
})

test('the test boost keeps a reading in a scene drawn through a frame', () => {
  const scene = { ...defaults, chainGain: 6 }
  const read = (settings) => {
    const check = new InputCheck(undefined, settings, false)
    check.boost = 18
    const boosted = check.calibrated(settings)
    for (let i = 0; i < 30; i++) check.follower.sample(boosted, 0.05, 0.1, 1 / 60)
    return [boosted.chainGain, check.level, check.input]
  }
  const flat = read(scene)
  assert.equal(flat[0], 24)
  assert.ok(flat[1] > 0 && Number.isFinite(flat[2]), String(flat))
  // Routes, weather and ice hand over a frame, a preset may be frozen.
  for (const settings of [draftFrame(scene), Object.freeze({ ...scene })]) assert.deepEqual(read(settings), flat)
  assert.equal(scene.chainGain, 6)
})

test('sidechain previews match live motion on all logarithmic destinations', () => {
  for (const key of Object.keys(controls).filter(logarithmicDial)) {
    const [, min, max] = controls[key]
    for (const amount of [.18, -.18]) for (const range of [undefined, { min, max, curve: 2, scale: 1 }]) {
      const s = { ...defaults, [key]: Math.sqrt(min * max), sceneDepth: 60, routes: { [key]: 16 },
        routeAmounts: { [key]: { 16: amount } }, routeRanges: range ? { [key]: { 16: range } } : {},
        chainLanes: { [key]: 5 } }
      const preview = predict(s, key, 5, amount, range)
      const profile = projectRoute(s, key, 5, amount, range)
      for (const [signal, value] of [[0, preview.quiet], [.18, profile(.3)], [.39, profile(.65)], [.6, preview.peak]]) {
        close(value, modulate(s, 0, { value: 0, lane: () => signal })[key])
      }
    }
  }
})

test('the Sens0R response graph follows a reversed, curved and clipped sidechain through its whole range', () => {
  const range = { min:20, max:150, curve:2.5, scale:2 }
  for (const chainDepth of [-80, 0, 80]) for (const amount of [-.4, .4]) {
    const base = { ...defaults, spray:75, chainDepth, routes:{ spray:16 },
      routeAmounts:{spray:{16:amount}}, routeRanges:{spray:{16:range}}, chainLanes:{spray:0} }
    const profile = projectRoute(base, 'spray', 0, amount, range)
    for (const level of [0,.04,.21,.52,.85,1])
      assert.equal(profile(level), modulate(base, 0, level * chainDepth / 100).spray)
  }
})

test('switching sensors releases the old source span and keeps the destination response', () => {
  const output = { min: 0, max: 200, scale: 1, curve: 1 }
  const wind = { ...output, sourceMin: 40, sourceMax: 42 }
  const base = { ...defaults, sceneDepth: 100, routes: { spray: 16, mist: 16 }, chainLanes: { spray: 8, mist: 8 },
    routeAmounts: { spray: { 16: 1 } }, routeRanges: { spray: { 16: wind }, mist: { 16: wind } } }
  const off = { ...base, ...setConnection(base, 'spray', 16, false) }
  assert.deepEqual(newConnection(off, 'spray', 8).range, wind)
  assert.deepEqual(newConnection(off, 'spray', 7).range, output)
  assert.deepEqual(newConnection(base, 'spray', 0).range, output)
  assert.deepEqual(newConnection({ ...base, chainLanes: {} }, 'spray', 0).range, wind)

  const history = new InputHistory()
  const patch = editRoute(base, { ...newConnection(base, 'spray', 7), bit: 16 })
  history.remember('Rain level', base, patch)
  const rain = { ...base, ...patch }
  assert.deepEqual(rain.routeRanges, { spray: { 16: output }, mist: { 16: wind } })
  assert.deepEqual(rain.routeAmounts, base.routeAmounts)
  for (const level of [.05, .10, .15, .70, .75, .80]) {
    const live = modulate(rain, 0, { value: 0, lane: id => id === 7 ? level : .41 })
    close(live.spray, 200 * level)
    close(live.mist, 100)
  }
  const undo = { ...rain, ...history.restore(rain, false) }
  assert.deepEqual(sidechainConnection(undo, 'spray'), sidechainConnection(base, 'spray'))
  const redo = { ...undo, ...history.restore(undo, true) }
  assert.deepEqual(sidechainConnection(redo, 'spray'), sidechainConnection(rain, 'spray'))
})

test('a narrow SC envelope fills one destination without changing the source or its other routes', () => {
  const rig = new CameraRig(), sim = new Simulation()
  const range = { min: 2, max: 22, scale: 2, curve: 1, sourceMin: 40, sourceMax: 42 }
  const base = { ...defaults, sceneDepth: 50, routes: { flow: 16, mist: 16 }, chainLanes: { flow: 8, mist: 8 },
    routeAmounts: {}, routeRanges: { flow: { 16: range }, mist: { 16: { min: 0, max: 100, scale: 2, curve: 1 } } } }
  const { settings } = restoreScene(sceneJSON(base, rig, sim, 0), rig, sim)
  assert.deepEqual(settings.routeRanges, base.routeRanges)
  const preview = projectRoute(settings, 'flow', 8, 1, range)
  for (const [level, expected] of [[0, 2], [.4, 2], [.41, 12], [.42, 22], [.95, 22]]) {
    const live = modulate(settings, 0, { value: 0, lane: () => level * .5 })
    close(live.flow, expected)
    close(preview(level), expected)
    close(live.mist, level * 100)
  }
})

test('sub-percent input changes respect depth, reversal, curve, amount and zero depth', () => {
  const range = { min: 0, max: 20, scale: 4, curve: 2, sourceMin: .03, sourceMax: .05 }
  for (const chainDepth of [-25, 0, 25]) for (const amount of [-.5, .5]) {
    const base = { ...defaults, flow: 10, chainDepth, routes: { flow: 16 }, chainLanes: {},
      routeAmounts: { flow: { 16: amount } }, routeRanges: { flow: { 16: range } } }
    const preview = projectRoute(base, 'flow', 0, amount, range)
    for (const [level, position] of [[0, 0], [.00035, .25], [.0004, .5], [.0006, 1]]) {
      const u = chainDepth ? position : 0
      const expected = 5 + 10 * ((amount < 0) !== (chainDepth < 0) ? 1 - u : u) ** 2
      close(modulate(base, 0, level * chainDepth / 100).flow, expected)
      close(preview(level), expected)
    }
  }
})

test('only SC accepts a complete, increasing source range in edits and saved scenes', () => {
  const range = { min: 1, max: 10, scale: 1, curve: 1, sourceMin: 20, sourceMax: 22 }
  for (const [bit, bad] of [[1, range], ...[
    { sourceMin: -1 }, { sourceMax: 101 }, { sourceMax: 20 }, { sourceMin: 23 }, { sourceMin: '20' },
    { sourceMax: NaN }, { extra: 0 },
  ].map(delta => [16, { ...range, ...delta }]), [16, { min: 1, max: 10, scale: 1, curve: 1, sourceMin: 0 }]]) {
    assert.throws(() => editRoute(defaults, { key: 'flow', bit, range: bad, amount: 1 }), /range/)
    assert.throws(() => validateSettings({ ...defaults, routeRanges: { flow: { [bit]: bad } } }), /range/)
  }
  const history = new InputHistory()
  const add = editRoute(defaults, { key: 'flow', bit: 16, range, amount: 1 })
  history.remember('Range', defaults, add)
  const current = { ...defaults, ...add }
  const newer = { ...current, ...editRoute(current, { key: 'flow', bit: 16, amount: 1, range: { ...range, sourceMin: 21 } }) }
  assert.deepEqual(history.restore(newer, false), {})
  assert.match(history.notice, /Kept 1 later edit/)
})

test('an obsolete redo leaves the neighboring Input edits in order', () => {
  const history = new InputHistory()
  const start = { ...defaults, flow: 12, mist: 44 }
  const after = { ...start, flow: 9 }
  const both = { ...after, mist: 77 }
  history.remember('Flow', start, { flow: 9 })
  history.remember('Mist', after, { mist: 77 })
  assert.deepEqual(history.restore(both, false), { mist: 44 })
  assert.deepEqual(history.restore(after, false), { flow: 12 })
  // The toolbar has already redone Flow.
  assert.equal(history.restore(after, true), undefined)
  assert.equal(history.undo, undefined)
  assert.equal(history.redo, 'Mist')
  assert.deepEqual(history.restore(after, true), { mist: 77 })
  assert.deepEqual(history.restore(both, false), { mist: 44 })
  assert.equal(history.undo, undefined)
})

function linkedDetector() {
  const target = (key, home, low, high) => ({ key, home, low, high, at: 50, curve: 1 })
  return { ...defaults, sceneGain: 0, mist: 40, sceneDepth: 60, macro1: 50,
    routes: { spray: 1 }, chainLanes: {}, routeAmounts: {}, routeRanges: {},
    octopus: { source: 'sceneGain', targets: [target('mist', 40, 0, 120), target('sceneDepth', 60, 20, 100)] },
    macroMap: [{ label: 'Trim', targets: [target('sceneGain', 0, -24, 24)] }] }
}

test('Sens0R remembers the authored arms and pivots, including an arm held throughout a trim edit', () => {
  const history = new InputHistory(), base = linkedDetector(), patch = { sceneGain: 12 }
  history.remember('Trim', base, patch)
  const applied = applyPatch(base, patch, new Map([['sceneDepth', {}]]))
  history.accept(applied)
  assert.equal(applied.mist, 80)
  assert.equal(applied.sceneDepth, 60)
  assert.equal(applied.octopus.targets[1].at, 75)
  assert.equal(applied.macroMap[0].targets[0].home, 12)
  const undo = history.restore(applied, false)
  assert.deepEqual(undo, { sceneGain: 0, mist: 40, octopus: base.octopus, macroMap: base.macroMap })
  const restored = applyPatch(applied, undo)
  assert.deepEqual(restored, base)
  const redo = history.restore(restored, true)
  assert.equal(redo.sceneDepth, undefined)
  assert.deepEqual(applyPatch(restored, redo), applied)
  assert.equal(history.restore(base, false), undefined, 'the toolbar already undid the complete group')
})

test('one Input gesture can edit an arm and then move it with the source', () => {
  const history = new InputHistory(), base = linkedDetector()
  let scene = base
  history.begin()
  for (const detail of [{ sceneDepth: 36 }, { sceneGain: 6 }, { sceneGain: 12 }]) {
    history.remember('Detector', scene, detail)
    scene = applyPatch(scene, detail)
    history.accept(scene)
  }
  history.end()
  assert.notEqual(scene.sceneDepth, 36)
  const restored = applyPatch(scene, history.restore(scene, false))
  assert.deepEqual(restored, base)
  assert.equal(history.undo, undefined)
  assert.deepEqual(applyPatch(restored, history.restore(restored, true)), scene)
})

test('a stale arm skips its group in both directions while independent fields and SC masks still travel', () => {
  const base = linkedDetector(), history = new InputHistory()
  const patch = { sceneGain: 12, sceneAttack: 45, sceneRelease: 900, routes: { spray: 17, mist: 16 } }
  history.remember('Response', base, patch)
  const applied = applyPatch(base, patch)
  history.accept(applied)
  const later = applyPatch(applied, { mist: 73, sceneRelease: 777, routes: { spray: 19, mist: 18 }, chainLanes: { spray: 7 } })
  const undo = history.restore(later, false)
  assert.deepEqual(undo, { sceneAttack: base.sceneAttack, routes: { spray: 19, mist: 2 } })
  assert.match(history.notice, /Kept 3 later edits/)
  const restored = applyPatch(later, undo)
  assert.deepEqual(history.restore(restored, true), { sceneAttack: 45, routes: later.routes })
})

test('a new assignment or revised pivot protects the dial even at the same value', () => {
  const linked = linkedDetector()
  for (const base of [linked, { ...linked, octopus: defaults.octopus, macroMap: [] }]) {
    const history = new InputHistory(), patch = { sceneGain: 12 }
    history.remember('Trim', base, patch)
    const applied = applyPatch(base, patch)
    history.accept(applied)
    const changed = { ...applied, macroMap: linked.macroMap }
    assert.deepEqual(history.restore(changed, false), {})
    assert.deepEqual(history.restore(changed, true), {})
  }
})

test('an older SC undo keeps a newer lane, depth or span as one connection', () => {
  const start = { ...defaults, routes: { flow: 1 }, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
  const add = editRoute(start, { key: 'flow', bit: 16, lane: 5, amount: .65 })
  const on = { ...start, ...add }
  for (const next of [{ lane: 6 }, { amount: .25 }, { range: { min: 5, max: 15, scale: 1, curve: 1 } }]) {
    const history = new InputHistory()
    history.remember('Impact', start, add)
    const newer = { ...on, ...editRoute(on, { key: 'flow', bit: 16, amount: .65, ...next }) }
    assert.deepEqual(history.restore(newer, false), {})
    assert.match(history.notice, /Kept 1 later edit/)
    assert.deepEqual(history.restore(newer, true), {})
  }
})

test('SC history sees later changes even on a mask-only edit and preserves independent LFOs', () => {
  const history = new InputHistory()
  const start = { ...defaults, routes: { flow: 1 }, routeAmounts: {}, routeRanges: {}, chainLanes: { flow: 5 } }
  const patch = { routes: { flow: 17, spray: 16 } }
  history.remember('Two links', start, patch)
  const current = { ...start, ...patch, routes: { flow: 17, spray: 18 }, chainLanes: { flow: 6 } }
  const undo = history.restore(current, false)
  assert.deepEqual(undo, { routes: { flow: 17, spray: 2 } })
  assert.deepEqual(history.restore({ ...current, ...undo }, true), { routes: current.routes })
})

test('SC history coalesces a gesture, tolerates a copied range and restores only sidechain bits', () => {
  const history = new InputHistory()
  const base = { ...defaults, routes: { flow: 1 }, routeAmounts: {}, routeRanges: {}, chainLanes: {} }
  const range = { min: 1, max: 10, scale: 2, curve: 1 }
  history.begin()
  let current = base
  for (const amount of [.2,.35,.55]) {
    const patch = editRoute(current, { key: 'flow', bit: 16, lane: 5, amount, range })
    history.remember('Gain', current, patch)
    current = { ...current, ...patch }
  }
  history.end()
  const live = { ...current, routes: { flow: 19 }, routeRanges: structuredClone(current.routeRanges) }
  const undo = { ...live, ...history.restore(live, false) }
  assert.deepEqual(undo, { ...base, routes: { flow: 3 } })
  assert.deepEqual({ ...undo, ...history.restore(undo, true) }, live)
})

test('every LFO and SC switch preserves its siblings across all 32 starting masks', () => {
  const span = { min: 2, max: 12, scale: 3, curve: .7 }
  for (let mask = 0; mask < 32; mask++) {
    const start = { ...defaults, routes: { ...(mask && { flow: mask }), mist: 9 },
      routeAmounts: { flow: { 1: -.2, 2: .8, 4: -.3, 8: .55, 16: .45 } },
      routeRanges: { flow: { 1: span, 16: span } }, chainLanes: { flow: 8 } }
    const before = structuredClone(start.routes)
    for (const bit of [1, 2, 4, 8, 16]) {
      const added = { ...start, ...setConnection(start, 'flow', bit, true) }
      assert.equal(added.routes.flow, mask | bit)
      const off = { ...added, ...setConnection(added, 'flow', bit, false) }
      assert.equal(off.routes.flow, (mask & ~bit) || undefined)
      assert.equal(off.routes.mist, 9)
      assert.deepEqual(sidechainConnection(off, 'flow'), { key:'flow', lane:8, amount:.45, range:span })
      const edited = { ...off, ...editRoute(off, { key:'flow', bit, amount:-.625, lane:12, range:null }) }
      assert.equal(edited.routes.flow, mask | bit)
      assert.equal(edited.chainLanes.flow, bit === 16 ? 12 : 8)
      assert.equal(edited.routeRanges.flow[bit], undefined)
      for (const other of [1, 2, 4, 8, 16]) if (other !== bit) {
        assert.equal(edited.routeAmounts.flow[other], start.routeAmounts.flow[other])
        assert.deepEqual(edited.routeRanges.flow[other], start.routeRanges.flow[other])
      }
      assert.deepEqual(start.routes,before)
    }
  }
})

test('invalid live assignments are rejected before they can corrupt a save', () => {
  const range = { min: 1, max: 10, curve: 1, scale: 1 }
  for (const delta of [
    { key: 'terrainSeed' }, { key: 'unknown' }, { bit: 3 }, { bit: 0 }, { bit: 32 },
    { amount: NaN }, { amount: Infinity }, { amount: -1.1 }, { amount: 1.01 },
    { lane: 36 }, { lane: 0.5 }, { lane: -1 }, { lane: 99 }, { key: 'audioSynth', lane: 33 },
    ...[{min:-1}, {max:Infinity}, {max:NaN}, {unexpected:42}, {min:11}, {curve:0}, {curve:6}, {scale:101}, {scale:-1}]
      .map(patch => ({ range: { ...range, ...patch } })),
  ]) assert.throws(() => editRoute(defaults, { key:'flow', bit:16, lane:0, amount:.25, ...delta }))
  const patch = editRoute(defaults, { key:'flow', bit:16, lane:8, amount:.25, range })
  range.curve = 3
  assert.equal(patch.routeRanges.flow[16].curve, 1)
})

test('one sensor fans out with opposite amounts, two LFOs and an independent destination range after reload', () => {
  const rig = new CameraRig(), sim = new Simulation()
  let s = { ...defaults, flow:10, mist:70, depthA:0, depthC:0 }
  for (const edit of [
    { key:'mist', bit:1, amount:.15 }, { key:'mist', bit:4, amount:-.15 },
    { key:'mist', bit:16, lane:8, amount:-.25 },
    { key:'flow', bit:16, lane:8, amount:.5, range:{ min:10, max:20, curve:1, scale:1 } },
  ]) s = { ...s, ...editRoute(s,edit) }
  const { settings } = restoreScene(sceneJSON(s,rig,sim,0),rig,sim)
  const signal = { value:0, lane:id => id === 8 ? .5 : 0 }
  assert.equal(settings.routes.mist,21)
  const live = modulate(settings,0,signal)
  close(live.flow,12.5)
  close(live.mist,45)
  const changed = { ...settings, ...editRoute(settings, { key:'mist', bit:16, amount:.4 }) }
  const after = modulate(changed,0,signal)
  close(after.flow,live.flow)
  close(after.mist,110)
  assert.equal(changed.routeAmounts.mist[4],-.15)
})

test('changing the source preserves its range and amount through zero and Combined', () => {
  const range = { min: 3, max: 20, scale: 1.5, curve: .6 }
  const start = { ...defaults, routes:{flow:31}, chainLanes:{ flow:8, mist:5 },
    routeRanges:{ flow:{16:range} }, routeAmounts:{flow:{1:.2,16:-.8}} }
  const muted = { ...start, ...editRoute(start,{key:'flow',bit:16,lane:0,amount:0}) }
  assert.deepEqual(muted.chainLanes,{ mist:5 })
  assert.deepEqual(sidechainConnection(muted,'flow'),{key:'flow',lane:0,amount:0,range})
  assert.equal(muted.routes.flow,31)
  const off = { ...muted, ...setConnection(muted,'flow',16,false) }
  assert.equal(off.routes.flow,15)
  const on = { ...off, ...setConnection(off,'flow',16,true) }
  assert.deepEqual(on,muted)
  assert.equal(start.chainLanes.flow,8)
  assert.equal(start.routeAmounts.flow[16],-.8)
  assert.throws(() => setConnection(start,'flow',17,false))
})

test('mapping Light to two dials leaves their bases alone and preserves each response on reconnect', () => {
  const original = { ...defaults, spray:50, mist:50, routes:{ spray:1 }, routeAmounts:{ spray:{ 1:0 } } }
  const attach = (base,key,lane,amount) => {
    const route = newConnection(base,key,lane)
    return { ...base, ...editRoute(base,{ ...route, bit:16, amount:amount ?? route.amount }) }
  }
  const linked = attach(attach(original,'spray',33,.2),'mist',33,-.2)
  assert.equal(linked.routes.spray,17)
  assert.equal(linked.spray,original.spray)
  assert.equal(linked.mist,original.mist)
  const live = modulate(linked,0,{value:0,lane:id => id === 33 ? .5 : 0})
  assert.ok(live.spray > linked.spray && live.mist < linked.mist)
  const detached = { ...linked, ...setConnection(linked,'spray',16,false) }
  assert.equal(detached.routes.spray,1)
  assert.deepEqual(sidechainConnection(attach(detached,'spray',33),'spray'),sidechainConnection(linked,'spray'))
  assert.equal(attach(linked,'mist',14).routeAmounts.mist[16],-.2)
  assert.throws(() => attach(linked,'audioSynth',33), /Invalid sidechain lane/)
})

test('routing labels pair the three detector bands with the water lanes in the same order', () => {
  assert.equal(signalName(0), 'Full input')
  assert.deepEqual([1,2,3].map(i => signalName(i)), ['Input · Bass or Crest', 'Input · Midrange or Impact', 'Input · Treble or Spray'])
  assert.deepEqual([1,2,3].map(i => signalName(i, 'Water')), ['Water · Crest', 'Water · Impact', 'Water · Spray'])
  assert.deepEqual([1,2,3].map(i => signalName(i, 'Mic')), ['Bass', 'Midrange', 'Treble'])
})

test('a mixer bank can decline a sidechain without blocking the next dial', () => {
  const socket = new EventTarget()
  socket.isConnected = true
  socket.addEventListener('check-sidechain-bank', event => {
    assert.equal(event.bubbles, true)
    assert.equal(event.composed, true)
    event.preventDefault()
  }, { once:true })
  assert.equal(sidechainBankReady(socket), false)
  assert.equal(sidechainBankReady(socket), true)
  socket.isConnected = false
  assert.equal(sidechainBankReady(socket), false)
})

const timing = { enabled: true, attack: 100, hold: 50, release: 200 }
function followed(response = timing, lane = 8, key = 'spray') {
  const scene = { ...defaults, sceneDepth: 100, chainDepth: 100, routes: { [key]: 16 },
    routeAmounts: { [key]: { 16: .4 } }, chainLanes: lane ? { [key]: lane } : {} }
  return { ...scene, ...editFollower(scene, key, response) }
}

test('destination follower time constants include only the post-hold fraction of a falling step', () => {
  for (const count of [1, 3, 7, 12, 24, 120, 144, 1000]) {
    const state = { level: 0, time: 0, lastRise: 0 }
    for (let i = 1; i <= count; ++i) advanceEnvelope(state, timing, 1, .1 * i / count)
    close(state.level, 1 - Math.exp(-1))
    const peak = state.level
    for (let i = 1; i <= count; ++i) advanceEnvelope(state, timing, 0, .1 + .25 * i / count)
    close(state.level, peak / Math.E)
  }
})

test('instant edges, renewed holds and a paused clock handle short peaks', () => {
  const state = { level: 0, time: 0, lastRise: 0 }
  const step = (t, x) => advanceEnvelope(state, { ...timing, attack: 0, release: 0 }, x, t)
  close(step(.01, .6), .6)
  close(step(.04, 0), .6)
  close(step(.045, 1), 1)
  close(step(.09, .2), 1)
  close(step(.096, .2), .2)
  close(step(.096, .8), .2)
})

test('one reading can drive independent fast and slow destinations without changing the shared detector', () => {
  const base = followed(), connection = editRoute(base, { key: 'mist', bit: 16, lane: 8, amount: -.4 })
  const pair = { ...base, ...connection }
  const both = { ...pair, ...editFollower(pair, 'mist', { ...timing, attack: 500 }) }
  modulate(both, 0, 0)
  const actual = modulate(both, .1, 1)
  for (const [key, ms, amount] of [['spray', 100, .4], ['mist', 500, -.4]]) {
    const sample = followerReading(both, key)
    close(sample.input, 1)
    close(sample.level, 1 - Math.exp(-100 / ms))
    close(sample.value, actual[key])
    close(actual[key], projectRoute(both, key, 8, amount)(sample.level))
  }
  assert.equal(both.sceneAttack, defaults.sceneAttack)
  assert.deepEqual(base.chainFollowers, { spray: timing })
})

test('scene, picture, trigger, audio and band signals use the same normalized response', () => {
  for (const lane of [0, 1, 2, 3, 8, 15, 33, 38]) {
    const base = followed(timing, lane)
    const detector = { value: 0, lane(id) { assert.equal(id, lane); return this.value } }
    modulate(base, 0, detector)
    detector.value = .8
    modulate(base, .1, detector)
    close(followerReading(base, 'spray').level, .8 * (1 - Math.exp(-1)))
  }
})

test('written music lanes use the transport position and their own signal, independent of the input device', () => {
  for (const lane of [22, 23, 31]) {
    const s = followed(timing, lane), part = scoreSource(lane)
    const detector = { value: .937, readTick: () => 3.25 }
    modulate(s, .1, detector)
    close(followerReading(s, 'spray').input, part.signal(s, 3.25, lane))
  }
})

test('source span, signed depth, amount, curve and logarithmic endpoints are applied once after following', () => {
  const key = 'viscosity', range = { min: 500, max: 3200, scale: 2, curve: 1.5, sourceMin: 40, sourceMax: 60 }
  assert.ok(logarithmicDial(key))
  for (const depth of [-50, 50]) for (const amount of [-1, -.25, 0, .25, 1]) {
    const s = { ...followed(timing, 0, key), chainDepth: depth, routeAmounts: { [key]: { 16: amount } },
      routeRanges: { [key]: { 16: range } } }
    modulate(s, 0, 0)
    const actual = modulate(s, Math.log(2) / 10, depth / 100)
    close(followerReading(s, key).level, .5)
    close(actual[key], projectRoute(s, key, 0, amount, range)(.5), 1e-8)
  }
})

test('bypass, zero depth and simultaneous A–D agree with the existing mixer and leave base values alone', () => {
  for (const depth of [0, 100]) {
    const base = { ...followed({ ...timing, enabled: false }), sceneDepth: depth, routes: { spray: 31 } }
    const plain = { ...base, chainFollowers: {} }
    const instant = { ...base, ...editFollower(base, 'spray', { enabled: true, attack: 0, hold: 0, release: 0 }) }
    for (let i = 0; i < 32; i++) {
      const t = i / 60, signal = i % 3 * .44 * depth / 100
      const original = renderSettings(plain, { signalTime: t, time: t }, signal).spray
      close(modulate(base, t, signal).spray, original)
      close(modulate(instant, t, signal).spray, original)
      close(followerReading(instant, 'spray').value, original)
    }
    assert.equal(followerReading(base, 'spray'), undefined)
    assert.equal(instant.spray, defaults.spray)
  }
})

test('meter reads, repeated frames and partial control ticks never spend the same time twice', () => {
  const s = followed()
  modulate(s, 0, 0)
  const first = modulate(s, .1, 1)
  for (let i = 0; i < 50; i++) {
    const t = i % 2 ? .1 : .098
    close(renderSettings(carryFeedback(s, { ...s }), { signalTime: t, time: t }, 0).spray, first.spray)
    close(followerReading(s, 'spray').time, .1)
  }
  modulate(s, .02, .3)
  close(followerReading(s, 'spray').level, .3)
})

test('full simulation steps and split draws agree across 30, 60 and 144 Hz playback', () => {
  for (const rate of [30, 60, 144]) {
    const s = followed(), sim = new Simulation()
    const source = { value: 0 }
    renderSettings(s, sim, source)
    source.value = 1
    for (let i = 0; i < rate; ++i) {
      advanceLive(sim, 1 / rate, s, undefined, source)
      renderSettings(s, sim, source)
    }
    close(sim.signalTime, 1)
    close(followerReading(s, 'spray').level, 1 - Math.exp(-10))
    sim.paused = true
    advanceLive(sim, .1, s, undefined, source)
    close(followerReading(s, 'spray').time, 1)
  }
})

test('editing a release continues the current tail, while remapping, disconnect and deck changes start fresh', () => {
  const s = followed()
  modulate(s, 0, 1)
  modulate(s, .25, 0)
  const next = retune(s, { ...s, ...editFollower(s, 'spray', { ...timing, release: 500 }) }, .25)
  modulate(next, .75, 0)
  close(followerReading(next, 'spray').level, Math.exp(-2))
  close(followerReading(s, 'spray').level, Math.exp(-1))
  for (const patch of [{ routes: {} }, { chainLanes: { spray: 15 } }, { chainFollowers: {} }]) {
    const fresh = retune(next, { ...next, ...patch }, .75)
    assert.equal(followerReading(fresh, 'spray'), undefined)
  }
  const other = { ...next }
  modulate(other, .75, .8)
  close(followerReading(other, 'spray').level, .8)
  close(followerReading(next, 'spray').level, Math.exp(-2))
})

test('device identity clears an input tail but leaves the scene follower intact', () => {
  for (const lane of [0, 8]) {
    const s = followed(timing, lane)
    modulate(s, 0, { identity: {}, value: 1 })
    modulate(s, .25, { identity: {}, value: 0 })
    close(followerReading(s, 'spray').level, lane ? Math.exp(-1) : 0)
  }
})

test('exporting a running feedback route cannot look like a new input or alter its state', () => {
  const s = followed(timing, 0, 'rateA')
  const source = { value: 0, identity: {} }
  modulate(s, 0, source)
  source.value = 1
  modulate(s, .1, source)
  const before = { ...followerReading(s, 'rateA') }
  close(before.level, 1 - Math.exp(-1))
  const sim = new Simulation()
  sim.signalTime = .1
  sceneJSON(s, new CameraRig(), sim, 0)
  assert.deepEqual(followerReading(s, 'rateA'), before)
  source.value = 0
  modulate(s, .15, source)
  close(followerReading(s, 'rateA').level, before.level)
})

test('destination timing survives scene and share round trips with no saved history or changes to older scenes', async () => {
  const s = followed(), camera = new CameraRig(), sim = new Simulation()
  const legacy = JSON.parse(sceneJSON(defaults, camera, sim, 0))
  assert.ok(!Object.hasOwn(legacy.settings, 'chainFollowers'))
  assert.deepEqual(restoreScene(JSON.stringify(legacy), camera, sim).settings.chainFollowers, {})
  modulate(s, .1, .65)
  const saved = sceneJSON(s, camera, sim, 0)
  const url = await shareURL(saved, 'https://cascade.test/')
  for (const data of [saved, await readShare(new URL(url).hash)]) {
    const loaded = restoreScene(data, camera, sim).settings
    assert.deepEqual(loaded.chainFollowers, { spray: timing })
    assert.equal(followerReading(loaded, 'spray'), undefined)
  }
})

test('live and file edits reject malformed responses and destinations that rebuild terrain', () => {
  const s = followed()
  for (const invalid of [{}, ...[{ attack: NaN }, { hold: -1 }, { release: 5001 }, { release: .1 },
    { attack: '50' }, { enabled: 1 }, { extra: true }].map(v => ({ ...timing, ...v }))]) {
    assert.throws(() => editFollower(s, 'spray', invalid), /follower/)
    assert.throws(() => validateSettings({ ...s, chainFollowers: { spray: invalid } }), /follower/)
  }
  for (const key of ['noSuchDial', 'terrainSeed', 'constructor']) {
    assert.throws(() => validateSettings({ ...s, chainFollowers: { [key]: timing } }), /destination/)
    assert.throws(() => editFollower(s, key, timing), /destination/)
  }
  assert.throws(() => editFollower(s, 'mist', timing), /Connect/)
})

test('undo coalesces one gesture, preserves other sliders and LFOs and detects a newer local timing edit', () => {
  const s = followed(), history = new InputHistory()
  let current = s
  history.begin()
  for (const attack of [50, 100, 150]) {
    const patch = editFollower(current, 'spray', { ...timing, attack })
    history.remember('Follower', current, patch)
    current = { ...current, ...patch }
  }
  history.end()
  assert.deepEqual(sceneChanges(s, current, ['chainFollowers']), ['spray'])
  const newer = { ...current, routes: { spray: 17, mist: 16 }, chainFollowers: { ...current.chainFollowers, mist: initialFollower } }
  const undo = { ...newer, ...history.restore(newer, false) }
  assert.deepEqual(undo.chainFollowers, { spray: timing, mist: initialFollower })
  assert.deepEqual(undo.routes, newer.routes)
  assert.deepEqual(history.restore(undo, true).chainFollowers, newer.chainFollowers)
  const later = { ...newer, ...editFollower(newer, 'spray', { ...timing, release: 99 }) }
  assert.deepEqual(history.restore(later, false), {})
  assert.match(history.notice, /Kept 1 later edit/)
  assert.deepEqual(resetSetting(s, later, 'spray').chainFollowers, undo.chainFollowers)
})

test('a source change clears only its calibrated percentages and Undo restores the original lane and span', () => {
  const endpoints = { min: 0, max: 200, scale: 1, curve: 1 }
  const wind = { ...endpoints, sourceMin: 40, sourceMax: 42 }
  const base = { ...followed(), routeAmounts: { spray: { 16: 1 } }, routeRanges: { spray: { 16: wind } } }
  const detached = { ...base, ...setConnection(base, 'spray', 16, false) }
  assert.deepEqual(newConnection(detached, 'spray', 8).range, wind)
  assert.deepEqual(newConnection(base, 'spray', 8).range, wind)
  const history = new InputHistory()
  const patch = editRoute(base, { bit: 16, ...newConnection(base, 'spray', 7) })
  history.remember('Rain level', base, patch)
  const rain = { ...base, ...patch }
  assert.deepEqual(rain.routeRanges.spray[16], endpoints)
  assert.deepEqual(rain.chainFollowers, base.chainFollowers)
  assert.deepEqual(rain.routeAmounts, base.routeAmounts)
  for (const level of [.05, .10, .15, .70, .75, .80]) close(modulate({ ...rain }, 0, level).spray, 200 * level)
  const undo = { ...rain, ...history.restore(rain, false) }
  assert.equal(undo.chainLanes.spray, 8)
  assert.deepEqual(undo.routeRanges.spray[16], wind)
  assert.deepEqual(newConnection({ ...base, chainLanes: {} }, 'spray', 0).range, wind)
  assert.deepEqual(newConnection(base, 'spray', 0).range, endpoints)
})

test('every assignable destination can follow Wind simultaneously and stays finite', () => {
  const keys = Object.keys(controls).filter(assignable)
  const table = value => Object.fromEntries(keys.map(key => [key, value]))
  const base = validateSettings({ ...defaults, sceneDepth: 100,
    chainLanes: table(8), routes: table(16), chainFollowers: table(timing) })
  for (const time of [0, .1, .2, .3]) {
    const live = renderSettings(base, { signalTime: time, time }, time * 3)
    for (const key of keys) {
      const sample = followerReading(base, key)
      assert.ok(Number.isFinite(live[key]), key)
      assert.ok(sample && sample.level >= 0 && sample.level <= 1, key)
    }
  }
})

test('ten thousand seeded timing combinations match the closed form without overshoot', () => {
  let seed = 785221
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const ms = () => Math.round(random() * 5000)
  for (let i = 0; i < 10000; ++i) {
    const response = { enabled: true, attack: ms(), hold: ms(), release: ms() }
    const level = random(), input = random(), duration = random() * 7, time = random() * 100
    const state = { level, time, lastRise: time }
    const dt = input >= level ? duration : Math.max(0, duration - response.hold / 1000)
    const tau = input >= level ? response.attack : response.release
    const expected = !dt ? level : tau ? input + (level - input) * Math.exp(-dt * 1000 / tau) : input
    const n = Math.ceil(random() * 120)
    for (let j = 1; j <= n; j++) {
      const v = advanceEnvelope(state, response, input, time + j * duration / n)
      assert.ok(Math.min(input, level) - 1e-12 <= v && v <= Math.max(input, level) + 1e-12)
    }
    close(state.level, expected, 1e-9)
  }
})

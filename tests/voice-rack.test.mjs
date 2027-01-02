import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { voiceGuard } from './src/sim/voice-guard'
      export { createVoiceRack, voiceBuilders } from './src/sim/voice-rack'
      export { PulseClock } from './src/sim/pulse-clock'
      export { audioNodes } from './src/sim/audio-nodes'
      export { scripturePresets } from './src/sim/scripture-design'
      export { eventLog } from './src/sim/event-log'
      export * from './src/sim/strike-design'
      export * from './src/sim/settings'
      export * from './src/sim/modulation'
      export * from './src/sim/config'
      export * from './src/sim/scene-signals'
      export * from './src/sim/input-detector'
      export * from './src/sim/scene-sensors'
      export { mixerBuses } from './src/sim/strip-catalog'
      export { instruments } from './src/ui/instrument-catalog'
      export { fieldRecordings } from './src/sim/field-design'
      export { audioPresets } from './src/sim/audio-design'
      export { soundBank } from './tests/sound-patch-bank.mjs'
    `,
  },
  format: 'esm',
  platform: 'node',
  bundle: true,
  minify: true,
  write: false,
})
const { voiceGuard, createVoiceRack, eventLog, PulseClock, audioNodes, scripturePresets, voiceBuilders, mixerBuses, instruments, fieldRecordings, audioPresets, soundBank, strikes, defaults, assignable, validateSettings, renderSettings, sceneMask, ChainFollower, SceneSensor } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('voice builders, instrument windows and source switches agree on their actual mixer destinations', () => {
  const buses = Object.values(instruments).flatMap(app => app.bus ? [app.bus] : [])
  assert.deepEqual(buses.sort(), mixerBuses.map(strip => strip.id).sort(), 'Every sound app owns exactly one strip')
  const apps = Object.values(instruments).filter(app => app.voice)
  const ids = Object.keys(voiceBuilders())
  assert.deepEqual(apps.map(app => app.voice).sort(), [...ids].sort())
  const inputs = Object.fromEntries(mixerBuses.map(({ id }) => [id, id]))
  const actual = {}
  const probes = Object.fromEntries(ids.map(id => [id, (_, destination) => {
    actual[id] = destination
    return { update() {}, close() {} }
  }]))
  const rack = createVoiceRack({ ctx: { currentTime: 0 } }, inputs, probes)
  rack.update(Object.fromEntries(ids.map(id => [`audio${id}`, 60])), 0)
  rack.close()
  for (const { voice, bus, keys } of apps) {
    const level = `audio${voice}`
    const owners = mixerBuses.filter(strip => strip.sources.includes(level))
    assert.deepEqual(owners.map(strip => strip.id), [bus], level)
    assert.ok(keys.includes(level), level)
    assert.equal(actual[voice], bus, voice)
  }
})

test('the browser listening bank exercises every voice, recording and complete sound program', t => {
  const voices = soundBank('voice')
  const names = voices.map(entry => entry.name)
  assert.equal(new Set(names).size, names.length, 'duplicate voice program')
  // Sequencers and wildlife run outside the voice rack. Some deliberately
  // play several strips together, so check those by bank rather than level.
  for (const group of ['Chant', 'Carrier', 'Synth', 'Rings', 'Birds', 'Drums', 'NoiseMachine'])
    assert.ok(names.some(name => name.startsWith(`${group} / `)), `Missing ${group} bank`)
  const levels = mixerBuses.flatMap(bus => bus.sources)
  for (const id of Object.keys(voiceBuilders())) {
    const examples = voices.filter(entry => entry.name.startsWith(`${id} / `))
    assert.ok(examples.length, `Add ${id} to the listening bank`)
    for (const { settings, name } of examples)
      assert.deepEqual(levels.filter(key => settings[key] > 0), [`audio${id}`], name)
  }
  assert.deepEqual(voices.filter(({ settings }) => settings.audioField > 0)
    .map(({ settings }) => settings.audioFieldTake), fieldRecordings.map((_, i) => i))
  for (const mode of ['mix', 'picker']) {
    assert.deepEqual(soundBank(mode).map(entry => entry.name).sort(), Object.keys(audioPresets).sort(), mode)
  }
  t.diagnostic(`${names.length} voice programs and ${Object.keys(audioPresets).length} full sound programs`)
})

function suite() {
  const history = []
  const ctx = { currentTime: 0 }
  const factory = ({ ctx }, destination) => {
    history.push(['created', destination])
    return {
      update(s, t) {
        history.push(['update', s.audioSteel, t])
      },
      pulse(_s, step, when, tick) {
        history.push(['pulse', step, when, tick])
      },
      schedule(_s, a, b) {
        history.push(['schedule', a, b])
      },
      play(n, v) {
        history.push(['play', n, v])
      },
      read() {
        return { time: ctx.currentTime }
      },
      silence() {
        history.push(['silence'])
      },
      close() {
        history.push(['close'])
      },
    }
  }
  const rack = createVoiceRack(
    { ctx },
    { Steel: 'channel 1', Didgeridoo: 'channel 2' },
    { Steel: factory, Didgeridoo: factory },
  )
  return { rack, ctx, history }
}

test('instrument editors never create sound, new voices enter their own strip and retire on the audio clock', async () => {
  const { rack, ctx, history } = suite()
  const mute = { audioSteel: 0, audioDidgeridoo: 0 }
  rack.update(mute, 2147)
  rack.play('Steel', 0, 1)
  assert.equal(rack.read('Steel'), undefined)
  assert.deepEqual(history, [])
  rack.update({ ...mute, audioDidgeridoo: 3 }, 12)
  rack.update({ ...mute, audioSteel: 9 }, 13)
  await rack.ready
  assert.deepEqual(
    history.filter(([event]) => event === 'created'),
    [
      ['created', 'channel 2'],
      ['created', 'channel 1'],
    ],
  )
  ctx.currentTime = 0.499
  rack.update(mute, 1000)
  assert.deepEqual(rack.read('Didgeridoo'), { time: 0.499 })
  ctx.currentTime = 0.5
  rack.update({ ...mute, audioSteel: 20 }, 0)
  assert.equal(rack.read('Didgeridoo'), undefined)
  assert.equal(rack.read('Steel').time, 0.5)
  assert.equal(history.filter(([ev]) => ev === 'created').length, 2)
  ctx.currentTime = 1.01
  rack.update(mute, 4)
  // More than half a second elapsed before this edit reached the rack.
  // The sounding voice must receive the edit and finish its release.
  assert.deepEqual(history.at(-1), ['update', 0, 4])
  assert.equal(rack.read('Steel').time, 1.01)
  ctx.currentTime = 1.509
  rack.update(mute, 4)
  assert.equal(rack.read('Steel').time, 1.509)
  ctx.currentTime = 1.511
  rack.update(mute, 4)
  assert.equal(history.filter(([ev]) => ev === 'close').length, 2)
  assert.equal(rack.read('Steel'), undefined)
})

test('building an earlier voice cannot spend the next voice’s fade time', () => {
  const ctx = { currentTime: 0 }, fades = [], closed = []
  const rack = createVoiceRack({ ctx }, {}, {
    Steel() {
      // The audio clock advances while a newly enabled voice is constructed.
      ctx.currentTime += .75
      return { update() {}, close() {} }
    },
    Didgeridoo: () => ({
      update(s) { if (!s.audioDidgeridoo) fades.push(ctx.currentTime) },
      close() { closed.push(ctx.currentTime) },
    }),
  })
  rack.update({ audioDidgeridoo: 30 }, 0)
  const swapped = { audioSteel: 30, audioDidgeridoo: 0 }
  rack.update(swapped, 1)
  assert.deepEqual(fades, [.75])
  for (ctx.currentTime of [.751, 1.249]) {
    rack.update(swapped, 2)
    assert.deepEqual(closed, [])
  }
  ctx.currentTime = 1.25
  rack.update(swapped, 3)
  assert.deepEqual(closed, [1.25])
  rack.close()
})

test('deck clocks retain swing timing and exclude late play, schedule and pause calls after disposal', () => {
  const { rack, history } = suite()
  const s = { audioSteel: 21 }
  rack.update(s, 137)
  rack.pulse(s, 16, 2.771, 0.13)
  rack.schedule(s, 2.74, 2.88)
  rack.play('Steel', 3, 2)
  rack.play('Steel', 4, NaN)
  rack.play('Steel', NaN, 1)
  rack.play('Steel', 0, 0)
  rack.play('Didgeridoo', 0, 1)
  rack.silence()
  rack.silence()
  rack.schedule(s, 5, 6)
  rack.pulse(s, 17, 3, 0.12)
  rack.play('Steel', 3, 1)
  assert.equal(rack.read('Steel'), undefined)
  rack.update(s, 139)
  rack.play('Steel', 2, 0.1)
  rack.close()
  rack.close()
  rack.update(s, 170)
  rack.play('Steel', 3, 0.4)
  assert.deepEqual(history, [
    ['created', 'channel 1'],
    ['update', 21, 137],
    ['pulse', 16, 2.771, 0.13],
    ['schedule', 2.74, 2.88],
    ['play', 3, 1],
    ['silence'],
    ['update', 21, 139],
    ['play', 2, 0.1],
    ['close'],
  ])
})

test('a wake request waits for its voice and stops retrying when no opening attack is needed', () => {
  const rack = createVoiceRack({ ctx: { currentTime: 0 } }, {}, {
    Wf33: () => ({ update() {}, silence() {}, close() {} }),
  })
  assert.equal(rack.begin('Wf33'), false)
  rack.update({ audioWf33: 0 }, 0)
  assert.equal(rack.begin('Wf33'), false)
  rack.update({ audioWf33: 50 }, 0)
  assert.equal(rack.begin('Wf33'), true)
  rack.silence()
  assert.equal(rack.begin('Wf33'), false)
  rack.close()
})

test('a voice that fails in any call leaves the others alone and is left out until the next scene', () => {
  const ids = ['Steel', 'Spirit', 'City'], calls = ['update', 'pulse', 'schedule', 'play', 'read', 'begin', 'silence', 'close']
  const s = Object.fromEntries(ids.map(id => [`audio${id}`, 50]))
  for (const broken of ['build', ...calls]) {
    const history = []
    let faulty = true
    const factories = Object.fromEntries(ids.map(id => [id, () => {
      const call = name => {
        history.push(`${id} ${name}`)
        if (faulty && id === 'Spirit' && name === broken) throw Error(`${name} failed`)
      }
      call('build')
      return Object.fromEntries(calls.map(name => [name, () => call(name)]))
    }]))
    const count = text => history.filter(entry => entry === text).length
    const rack = createVoiceRack({ ctx: { currentTime: 0 } }, {}, factories)
    eventLog.clear()
    for (let i = 0; i < 9; i++) {
      rack.update(s, i)
      rack.pulse(s, i, i, 0.1)
      rack.schedule(s, i, i + 1)
      for (const id of ids) {
        rack.play(id, 0, 1)
        rack.read(id)
        rack.begin(id)
      }
    }
    rack.silence()
    rack.close()
    for (const name of ['build', ...calls]) for (const id of ['Steel', 'City'])
      assert.equal(count(`${id} ${name}`), /build|silence|close/.test(name) ? 1 : 9, `${id} ${name} after a fault in ${broken}`)
    // A voice that was never finished has nothing to silence.
    const ends = broken === 'build' ? 0 : 1
    assert.deepEqual([count('Spirit silence'), count('Spirit close')], [ends, ends], broken)
    // A window that cannot be drawn does not cost its voice the sound.
    const display = broken === 'read'
    assert.equal(count(`Spirit ${broken}`), /build|silence|close/.test(broken) ? 1 : display ? 9 : 3, broken)
    if (display) assert.equal(count('Spirit pulse'), 9)
    assert.equal(eventLog.events.length, 1, broken)
    assert.match(eventLog.events[0].detail, new RegExp(`^Spirit\\n[^]*${broken} failed`))
  }
})

test('a player that fails does not get the same step again', () => {
  const clock = new PulseClock(), steps = []
  const play = ({ step }) => {
    steps.push(step)
    if (step === 2) throw Error('failed')
  }
  clock.resume(0)
  for (let i = 0; i < 20; i++) {
    try { clock.schedule(i * 0.04, i * 0.04 + 0.22, 0.1, 0, play) } catch { /* The timer reports it. */ }
  }
  assert.deepEqual(steps, steps.map((_, i) => i))
  assert.ok(steps.length > 8)
})

const playable = {
  ...defaults, audioSteel: 30, audioSankyoku: 25, audioDidgeridoo: 45,
  audioSteelHits: 0, audioDidgeridooAccents: 0, audioSankyokuKotoPulses: 0,
  audioSteelNote: 18, audioSankyokuString: 13,
}
const routes = { audioSteelStrike: 16, audioSankyokuStrike: 16, audioDidgeridooStrike: 16 }

function performanceRack(edge, strips) {
  const hits = []
  const ctx = { currentTime: 0 }
  const inputs = { Steel: 'pan', Didgeridoo: 'drone', Sankyoku: 'strings', ...strips }
  const voice = (_, id) => ({
    update() {}, silence() {}, close() {},
    play(note, velocity) {
      assert.ok(velocity > 0 && velocity <= 1)
      hits.push([id, note])
    },
  })
  const rack = createVoiceRack({ ctx }, inputs, { Steel: voice, Didgeridoo: voice, Sankyoku: voice }, undefined, edge)
  return {
    hits, rack,
    sample(time, s, input = 0, scene = time) {
      ctx.currentTime = time
      rack.update(renderSettings(s, { signalTime: time, time: scene }, input), scene)
    },
  }
}

test('saved strike notes, gates and detector lanes survive reload and default dormant on previous scenes', () => {
  const old = { ...playable }
  for (const key of Object.keys(strikes.defaults)) {
    assert.ok(assignable(key))
    delete old[key]
  }
  const restored = validateSettings(old)
  for (const [key, value] of Object.entries(strikes.defaults)) assert.equal(restored[key], value)
  const saved = {
    ...playable, routes,
    chainLanes: { audioSankyokuStrike: 12, audioSteelStrike: 2 },
    routeAmounts: { audioDidgeridooStrike: { 16: 0.75 } },
  }
  const current = validateSettings(JSON.parse(JSON.stringify(saved)))
  for (const key of [...Object.keys(strikes.defaults), 'routes', 'chainLanes', 'routeAmounts'])
    assert.deepEqual(current[key], saved[key])
  assert.equal(sceneMask(current), 2)
  const { hits, sample } = performanceRack()
  sample(0, current)
  sample(0.1, current, { value: 0, lane: id => id === 12 ? 0.15 : 0 })
  sample(0.2, current, { value: 0, lane: id => id === 2 ? 0.17 : 0 })
  sample(0.3, current, { value: 0.1, lane: () => 0 })
  assert.deepEqual(hits, [['strings', 12], ['pan', 18], ['drone', 0]])
})

test('one combined rising edge per instrument, with hysteresis and a bounded audio-clock retrigger rate', () => {
  const { hits, sample, rack } = performanceRack()
  const s = { ...playable, routes }
  const one = [['pan', 18], ['drone', 0], ['strings', 12]]
  sample(0, s)
  sample(0.01, s, 0.04)
  sample(0.02, s, 0)
  sample(0.03, s, 0.2)
  sample(0.3, s, 0.8)
  sample(0.4, s, 0.68)
  sample(0.5, s, 0.81)
  assert.deepEqual(hits, one)
  sample(0.6, s)
  sample(0.7, s, 0.25)
  assert.deepEqual(hits, [...one, ...one])
  rack.play('Steel', 3, 1)
  assert.deepEqual(hits.at(-1), ['pan', 3])
  const count = hits.length
  for (let i = 0; i < 1000; i++) sample(1 + i / 1000, s, i % 2)
  assert.ok(hits.length - count <= 13 * one.length)
})

test('held signals never strike on startup, pause, scene rewind, rerouting or opening a silent channel', () => {
  const { hits, rack, sample } = performanceRack()
  const s = { ...playable, routes }
  sample(0, s, 1)
  sample(0.1, s)
  rack.silence()
  sample(0.2, s, 1)
  sample(0.3, s)
  sample(0.4, s, 1, 0)
  sample(0.5, s)
  sample(0.6, { ...s, chainLanes: { audioSteelStrike: 2, audioDidgeridooStrike: 12, audioSankyokuStrike: 1 } }, 1)
  sample(0.7, { ...s, routes: {} })
  sample(0.8, s, 1)
  let t = 1
  for (const patch of [
    { audioMixSteelMute: 1, audioMixDidgeridooMute: 1, audioMixSankyokuMute: 1 },
    { audioLevel: 0 }, { audioMixDroneSolo: 1 },
    { audioSteel: 0, audioSankyokuKotoMix: 0, audioDidgeridoo: 0 },
  ]) {
    sample(t, s)
    sample(t + 0.2, { ...s, ...patch }, 0.8)
    sample(t + 0.8, { ...s, ...patch }, 0.8)
    sample(t + 1, s, 0.8)
    t += 1
  }
  assert.deepEqual(hits, [])
  sample(t, s)
  sample(t + 1, s, 1)
  assert.equal(hits.length, 3)
})

test('a hit on the first beat of a song loop strikes on every pass, and a held signal still does not', () => {
  const s = { ...playable, routes }
  const passes = (strips, signal) => {
    const { hits, sample } = performanceRack(undefined, strips)
    // Four passes of a bar of two seconds, a frame every 50 ms.
    for (let i = 0; i < 160; i++) sample(i / 20, s, signal(i % 40), (i % 40) / 20)
    return hits.filter(([id]) => id === 'pan').length
  }
  const beat = frame => Number(frame < 20), held = () => 1
  // The first pass begins with Play, which never strikes.
  assert.equal(passes({ genericStrips: true }, beat), 3)
  assert.equal(passes({ genericStrips: true }, held), 0)
  assert.equal(passes({}, beat), 0, 'a scene that starts over waits for a fresh rise')
})

/** The recorded slices that the real SCRIPTURE starts, as [step, place in the recording]. */
async function reading(t, { beats, strips, seconds = 24, patch }) {
  const globals = { document: globalThis.document, OfflineAudioContext: globalThis.OfflineAudioContext }
  t.after(() => {
    for (const [key, value] of Object.entries(globals)) {
      if (value === undefined) delete globalThis[key]
      else globalThis[key] = value
    }
  })
  globalThis.document = { getElementById: () => null }
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() { return { duration: 90 } }
  }
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) }))
  // A device without sound. Every parameter takes what is written to it.
  const param = () => {
    const quiet = () => {}
    return {
      value: 0, setValueAtTime: quiet, setTargetAtTime: quiet, linearRampToValueAtTime: quiet,
      cancelScheduledValues: quiet, cancelAndHoldAtTime: quiet,
    }
  }
  const node = () => ({
    connect: to => to, disconnect() {}, addEventListener() {}, start() {}, stop() {},
    gain: param(), pan: param(), delayTime: param(), frequency: param(), Q: param(), offset: param(), playbackRate: param(),
  })
  const slices = []
  const ctx = {
    currentTime: 0, sampleRate: 48000, createGain: node, createStereoPanner: node, createBiquadFilter: node,
    createDelay: node, createChannelMerger: node, createChannelSplitter: node, createConstantSource: node, createWaveShaper: node,
    createBufferSource: () => Object.assign(node(), {
      start(at, offset) { slices.push(Object.assign(this, { at, offset })) },
      stop(at) { this.end = Math.min(this.end ?? Infinity, at) },
    }),
  }
  const clock = new PulseClock(), nodes = audioNodes(ctx)
  const { Scripture } = voiceBuilders()
  const rack = createVoiceRack(nodes, { Scripture: node(), ...strips }, { Scripture }, clock)
  clock.resume(0)
  let chosen, s
  for (let i = 0; i < seconds * 25; i++) {
    const now = i / 25
    ctx.currentTime = now
    for (const slice of slices) if (slice.end <= now) slice.onended?.()
    // Copying all settings costs more than the reader does, so copy them only for another preset.
    const preset = patch(now)
    if (preset !== chosen) s = { ...defaults, audioTempo: 120, audioSwing: 0, audioScripture: 48, ...preset }
    chosen = preset
    // At 120 BPM a beat lasts half a second.
    rack.update(s, now % (beats / 2))
    rack.schedule(s, now + .008, now + .25)
    clock.schedule(now, now + .25, .125, 0, p => rack.pulse(s, p.step, p.swung, p.seconds))
    await new Promise(setImmediate)
  }
  rack.close()
  return slices.filter(slice => slice.end > slice.at + .01).map(slice => [Math.round(slice.at * 8), slice.offset.toFixed(2)])
}

test('SCRIPTURE reads on over the passes of a one-bar song with every preset in time', async t => {
  const song = { genericStrips: true }
  for (const { name, patch } of scripturePresets.filter(preset => preset.patch.audioScriptureTiming)) {
    const long = await reading(t, { beats: 400, strips: song, patch: () => patch })
    assert.ok(long.length > 2, name)
    assert.deepEqual(await reading(t, { beats: 4, strips: song, patch: () => patch }), long, name)
  }
  // Chosen while the song plays.
  const [free, timed] = ['Night watch', 'Testimony'].map(name => scripturePresets.find(preset => preset.name === name).patch)
  const change = now => now < 7 ? free : timed
  assert.ok((await reading(t, { beats: 4, strips: song, patch: change })).filter(([step]) => step > 56).length > 4)
})

test('SCRIPTURE starts again when a scene does, and Once reads on every pass of a song', async t => {
  const { patch } = scripturePresets.find(preset => preset.name === 'First light')
  const once = { ...patch, audioScriptureMode: 1 }
  for (const [strips, settings, same] of [[{}, patch, true], [{ genericStrips: true }, once, true], [{ genericStrips: true }, patch, false]]) {
    // Eight bars, 128 steps. The first pass still loads its recording, so compare the next two.
    const slices = await reading(t, { beats: 32, strips, patch: () => settings, seconds: 48 })
    const pass = n => slices.filter(([step]) => step >= 128 * n && step < 128 * n + 120).map(([step, offset]) => [step - 128 * n, offset])
    assert.ok(pass(1).length > 2)
    ;(same ? assert.deepEqual : assert.notDeepEqual)(pass(2), pass(1))
  }
})

test('a retired voice consumes a strike that stays high until it returns', () => {
  const { sample, rack, hits } = performanceRack()
  const on = { ...playable, routes: { audioSteelStrike: 16 } }
  const off = { ...on, audioSteel: 0 }
  sample(0, on)
  sample(.1, off)
  sample(.7, off)
  assert.ok(!rack.loadedVoices.includes('Steel'))
  sample(.8, off, 1)
  sample(.9, on, 1)
  assert.deepEqual(hits, [])
  sample(1, on)
  sample(1.1, on, 1)
  assert.deepEqual(hits, [['pan', 18]])
  rack.close()
})

test('simultaneous square LFO and sidechain crossings share one hand strike and sample pitch at the edge', () => {
  const { sample, hits } = performanceRack()
  const s = {
    ...playable, shapeA: 'Square', rateA: 2, depthA: 100,
    routes: { audioSteelStrike: 17, audioSankyokuStrike: 17, audioDidgeridooStrike: 17, audioSteelNote: 1, audioSankyokuString: 1 },
  }
  for (let i = 0; i < 135; i++) sample(i / 60, s, i === 60 ? 0.2 : 0)
  assert.deepEqual(hits, Array(4).fill([['pan', 24], ['drone', 0], ['strings', 12]]).flat())
})

test('real Input follower catches repeated drum peaks through the default 310 ms release without repeating steady noise', () => {
  for (const rate of [30, 60]) {
    const { sample, hits } = performanceRack()
    const follower = new ChainFollower()
    const s = { ...playable, routes: { audioDidgeridooStrike: 16 } }
    for (let i = 0; i < 4 * rate; i++) {
      const time = i / rate
      const rms = time >= 2 ? 0.35 + 0.02 * Math.sin(i) : time % 0.25 >= 0.2 ? 0.35 : 0
      const input = follower.sample(s, rms, rms, 1 / rate)
      sample(time, s, input * s.chainDepth / 100)
    }
    assert.equal(hits.length, 8, `${rate} Hz`)
  }
})

test('shared Sens0R events clock each deck once through four-second tails and consume stale or muted events', () => {
  const sensor = new SceneSensor()
  const edge = id => id === 12 ? sensor : undefined
  const decks = [performanceRack(edge), performanceRack(edge)]
  const s = { ...playable, sceneDecay: 4000, routes: { audioSteelStrike: 16 }, chainLanes: { audioSteelStrike: 12 } }
  const frame = (time, settings = s) => {
    for (const deck of decks) deck.sample(time, settings, { value: 0, lane: () => sensor.trigger })
  }
  const contact = () => sensor.sample(s, 0.14, 1, 0.1, 0, 1)
  contact()
  frame(0)
  for (let i = 1; i <= 5; i++) {
    contact()
    frame(i * 0.14)
    frame(i * 0.14 + 0.01)
  }
  contact()
  frame(0.9, { ...s, audioMixSteelMute: 1 })
  frame(1)
  contact()
  sensor.sample(s, 0.2, 1, 0.1, 0, 0)
  frame(1.3)
  for (const deck of decks) {
    assert.equal(deck.hits.length, 5)
    deck.rack.silence()
  }
  contact()
  frame(1.5)
  contact()
  contact()
  frame(1.8)
  for (const deck of decks) assert.equal(deck.hits.length, 6)
})

test('playing controls are independent of automatic accents, levels and disabled or flat mappings', () => {
  const sensor = { count: 0, age: 0 }
  const { sample, hits } = performanceRack(() => sensor)
  const s = {
    ...playable,
    routes: { audioDidgeridooAccents: 16, audioSteelStrike: 16, audioSankyokuStrike: 16, audioSankyokuString: 1 },
    chainLanes: { audioSteelStrike: 12, audioSankyokuStrike: 12 },
    routeAmounts: { audioSteelStrike: { 16: 0 } },
    routeRanges: { audioSankyokuStrike: { 16: { min: 0, max: 2, scale: 1, curve: 1 } } },
  }
  sample(0, s)
  sensor.count++
  sample(0.2, s, 1)
  sample(0.3, s)
  sensor.count++
  sample(0.4, s, 1)
  assert.deepEqual(hits, [])
})

test('intermittent faults use a rolling ten second window and only a new scene restores a muted voice', t => {
  let now = 0
  t.mock.method(performance,'now',()=>now)
  const g = voiceGuard()
  const fail = () => { throw Error('sample failed') }
  for (now of [0,9000,18000]) g.run('Steel',fail)
  assert.equal(g.run('Steel',()=>42),42)
  now = 18999
  g.run('Steel',fail)
  assert.equal(g.run('Steel',()=>42),undefined)
  now = 90000
  g.end('Steel', fail)
  assert.equal(g.run('Steel',()=>42),undefined)
  assert.equal(g.run('Forest',()=>42),42)
  g.restart()
  assert.equal(g.run('Steel',()=>42),42)
})

test('meter faults cannot prolong the lifetime of voice faults', t => {
  let now = 0
  t.mock.method(performance,'now',()=>now)
  const g = voiceGuard()
  const fail = () => { throw Error('mixed failure') }
  g.run('Bass',fail)
  now = 1
  g.run('Bass',fail)
  now = 9000
  g.read('Bass',fail)
  now = 10001
  g.run('Bass',fail)
  assert.equal(g.run('Bass',()=>42),42)
  g.build('Broken',fail)
  assert.equal(g.run('Broken',()=>42),undefined)
})

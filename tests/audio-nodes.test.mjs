import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/sim/audio-nodes'
      export { fourier } from './src/audio/fourier'
      export { BarEntry } from './src/sim/bar-entry'
      export { createSoundscape } from './src/sim/soundscape'
      export { audioDefaults } from './src/sim/audio-design'
      export { createChant } from './src/sim/chant'
      export { createNoiseMachine } from './src/sim/noise-machine'
      export { createDidgeridoo } from './src/sim/didgeridoo'
      export { createPanFord } from './src/sim/pan-ford'
      export { createSankyoku } from './src/sim/sankyoku'
      export { createSpirit } from './src/sim/spirit'
      export { createSteelPan } from './src/sim/steel-pan'
      export { createTekher } from './src/sim/tekher'
      export { liveGrains } from './src/sim/live-grains'
      export { insertPath } from './src/sim/insert-path'
      export { createInsert } from './src/sim/insert'
      export { analogKeys } from './src/sim/analog-design'
      export { vintageUnits, starting } from './src/sim/vintage-design'
      export { FallsAudio } from './src/sim/sound'
      export { areaResponse } from './src/sim/environmental-acoustics'
      export { SoundMixer } from './src/sim/sound-morph'
      export { Crossfader } from './src/sim/crossfader'
      export { renderSettings, carryFeedback, modulate } from './src/sim/modulation'
      export { defaults, presets, presetView } from './src/sim/settings'
      export const timers = standInTimers`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
  loader: { '.bin': 'empty', '.webp': 'empty' },
  // Whole decks run on a timer and look for recordings. Only this bundle sees these.
  banner: { js: `
    const standInTimers = new Set()
    const window = Object.assign(new EventTarget(), { setInterval: run => { standInTimers.add(run); return run }, setTimeout: () => 0, clearTimeout() {} })
    const clearInterval = run => standInTimers.delete(run)
    const document = Object.assign(new EventTarget(), { hidden: false, createElement: () => ({ canPlayType: () => '' }) })
    const fetch = async () => { throw Error('offline') }
  ` },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(`${outputFiles[0].text}\n//# sourceURL=audio-nodes.mjs`).toString('base64')}`)
const { audioNodes, afterFade, stereoAnalysers, BarEntry } = m

test('a silent layer leaves the graph only after its fade, and returns at once', () => {
  const ctx = { currentTime: 0 }, cords = new Set(), sink = {}
  const from = { connect: to => cords.add(to), disconnect: to => cords.delete(to) }
  const heard = audioNodes(ctx).layer([from, sink])
  heard(false)
  assert.equal(cords.size, 0, 'a layer that starts silent never joins')
  heard(true)
  assert.ok(cords.has(sink))
  heard(false)
  ctx.currentTime = 0.4
  heard(false)
  assert.ok(cords.has(sink), 'the fade is still sounding')
  heard(true)
  ctx.currentTime = 0.8
  heard(false)
  assert.ok(cords.has(sink), 'coming back restarts the wait')
  ctx.currentTime = 1.3
  heard(false)
  assert.equal(cords.size, 0)
  heard(true)
  assert.ok(cords.has(sink))
})

test('a slow sweep updates once per block, and only where asked', () => {
  const node = { frequency: { automationRate: 'a-rate' }, detune: { automationRate: 'a-rate' } }
  assert.equal(audioNodes({}).slowly(node, 'detune'), node)
  assert.deepEqual([node.frequency.automationRate, node.detune.automationRate], ['a-rate', 'k-rate'])
})

/** Keeps what a browser would be sent, in the order it would play. */
function wire() {
  const events = []
  return {
    events, value: 0,
    get rests() { return events.at(-1)?.value },
    cancelScheduledValues(from) { events.splice(0, Infinity, ...events.filter(e => e.at < from)); return this },
    setValueAtTime(value, at) { this.setTargetAtTime(value, at) },
    setTargetAtTime(value, at) {
      const after = events.findIndex(e => e.at > at)
      events.splice(after < 0 ? events.length : after, 0, { value, at })
    },
  }
}
function browser(t, names) {
  globalThis.AudioParam = class {}
  for (const name of names) globalThis.AudioParam.prototype[name] = () => {}
  t.after(() => { delete globalThis.AudioParam })
}

test('Firefox hears of each move a tenth of a second ahead, and the others at once', t => {
  for (const [names, lead] of [[['cancelAndHoldAtTime'], 0], [[], .1]]) {
    browser(t, names)
    const ctx = { currentTime: 5 }, nodes = audioNodes(ctx), known = wire(), fresh = wire()
    nodes.initialize(known, 1)
    // The deck is there before its scene starts.
    ctx.currentTime = 5.5
    nodes.begin()
    nodes.set(known, .5)
    nodes.set(fresh, .5)
    assert.deepEqual(known.events, [{ value: .5, at: 5.5 + lead }])
    assert.deepEqual(fresh.events, [{ value: .5, at: 5.5 }], 'a scene opens at once and keeps its first note')
    ctx.currentTime = 6
    nodes.set(fresh, 0)
    nodes.set(known, 0)
    assert.equal(fresh.events[1].at, 6 + lead)
    assert.equal(known.events[1].at, 6 + lead, 'two sides of a crossfade start together')
    ctx.currentTime = 6.02
    nodes.set(known, 1)
    assert.equal(known.rests, 1, 'the last move has the last word')
    ctx.currentTime = 9
    nodes.begin()
    nodes.set(fresh, 1)
    assert.equal(fresh.events.at(-1).at, 9, 'a scene that was silent opens at once too')
  }
  // A render is exact in every browser.
  const nodes = audioNodes({ currentTime: 2, startRendering() {} }), param = wire()
  nodes.initialize(param, 0)
  nodes.set(param, 1)
  assert.equal(param.events[0].at, 2)
})

test('a same-block opening supersedes a queued zero on a compatibility device', t => {
  browser(t, [])
  for (const cancel of [true, false]) {
    const ctx = { currentTime: 1, sampleRate: 48000, baseLatency: .01 }
    const nodes = audioNodes(ctx), fader = wire()
    nodes.begin()
    nodes.initialize(fader, 1)
    nodes.manual(fader, 0)
    if (!cancel) fader.cancelScheduledValues = () => { throw Error('Unavailable') }
    nodes.set(fader, 1, .009)
    ctx.currentTime = 1.2
    nodes.set(fader, 1)
    assert.equal(fader.rests, 1)
    if (cancel) assert.deepEqual(fader.events, [{ value: 1, at: 1 }])
  }
})

test('a queued master opening cannot undo the next full frame cut', t => {
  browser(t, [])
  for (const manual of [true, false]) {
    const ctx = { currentTime: 1, sampleRate: 48000, baseLatency: .01 }
    const nodes = audioNodes(ctx), fader = wire()
    nodes.initialize(fader, 0)
    if (manual) nodes.manual(fader, 1, .004, 1.163)
    else nodes.set(fader, 1, .009, 0, 1.163)
    assert.equal(fader.events[0].at, 1.163)
    ctx.currentTime = 1.005
    nodes.set(fader, 0, .009, 0, 0)
    assert.deepEqual(fader.events, [{ value: 0, at: ctx.currentTime + .1 }])
  }
})

test('a second mute moves a deferred opening without cancelling a sounding glide', t => {
  browser(t, [])
  for (const manual of [false, true]) for (const next of [1, .8]) {
    const ctx = { currentTime: 1, sampleRate: 48000, baseLatency: .01 }
    const nodes = audioNodes(ctx), fader = wire()
    nodes.initialize(fader, 0)
    nodes.manual(fader, 1, .004, 1.163)
    ctx.currentTime = 1.06
    if (manual) nodes.manual(fader, next, .004, 1.223)
    else nodes.set(fader, next, .009, 0, 1.223)
    assert.deepEqual(fader.events, [{ value: next, at: 1.223 }])
    ctx.currentTime = 1.224
    nodes.manual(fader, next, .004, 1.32)
    assert.deepEqual(fader.events, [{ value: next, at: 1.223 }])
  }
})

test('manual targets take over pending glides and keep moving during a fast drag', t => {
  browser(t, [])
  const ctx = { currentTime: 2, sampleRate: 48000, baseLatency: .008 }
  const nodes = audioNodes(ctx), fader = wire(), pan = wire()
  const lead = ctx.baseLatency + 128 / ctx.sampleRate
  const moves = [], schedule = fader.setTargetAtTime
  fader.setTargetAtTime = (value, at, time) => {
    moves.push(time)
    schedule(value, at)
  }
  nodes.initialize(fader, 1)
  nodes.manual(fader, 1)
  assert.equal(fader.events.length, 0, 'an untouched control keeps its initial value')
  nodes.set(fader, .5, .009)
  nodes.set(pan, -.2)
  nodes.manual(fader, .5)
  assert.deepEqual(fader.events, [{ value: .5, at: 2 + lead }], 'the same pending target comes forward')
  nodes.manual(fader, 0)
  nodes.manual(fader, 1)
  nodes.manual(fader, 1)
  nodes.set(fader, 1)
  assert.deepEqual(moves, [.009, .004, .004, .004], 'the hand and ordinary frame share one target cache')
  assert.deepEqual(fader.events, [{ value: 1, at: 2 + lead }], 'only the last move in this batch remains')
  ctx.currentTime += .004
  nodes.manual(fader, .3, .006)
  assert.equal(moves.at(-1), .006)
  assert.deepEqual(fader.events, [{ value: 1, at: 2 + lead }, { value: .3, at: ctx.currentTime + lead }])
  nodes.set(fader, 0)
  assert.equal(fader.events.at(-1).at, ctx.currentTime + .1, 'regular updates keep their full lead')
  ctx.currentTime += .02
  nodes.manual(fader, .7)
  assert.equal(fader.rests, .7, 'the queued zero cannot overtake the hand')
  assert.equal(fader.events.length, 3, 'earlier glides still sound')
  assert.deepEqual(pan.events, [{ value: -.2, at: 2.1 }], 'another parameter keeps its schedule')
  nodes.set(pan, -.5, .009, .2)
  nodes.set(pan, .5, .009)
  ctx.currentTime += .15
  nodes.manual(pan, 0)
  assert.equal(pan.rests, 0, 'a delayed edit cannot outlive a more recent gesture')
})

test('manual glides respect startup, actual batch size and browser scheduling support', t => {
  browser(t, [])
  const quantum = 128 / 44100
  for (const [baseLatency, delay] of [[.001, 2 * quantum], [undefined, .010 + quantum],
    [0, .010 + quantum], [.048, .048 + quantum], [.2, .1]]) {
    const ctx = { currentTime: 3, sampleRate: 44100, baseLatency }
    const nodes = audioNodes(ctx), fader = wire()
    nodes.begin()
    nodes.manual(fader, .8)
    assert.equal(fader.events[0].at, 3, 'the first note opens immediately')
    ctx.currentTime++
    nodes.manual(fader, 0)
    assert.equal(fader.events[1].at, 4 + delay)
  }
  const ctx = { currentTime: 3, sampleRate: 44100, baseLatency: .02 }
  for (const cancel of [undefined, () => { throw Error('Cannot cancel') }]) {
    const nodes = audioNodes(ctx), fader = wire()
    fader.cancelScheduledValues = cancel
    nodes.set(fader, .7)
    ctx.currentTime += .01
    nodes.manual(fader, .4)
    assert.deepEqual(fader.events.at(-1), { value: .4, at: ctx.currentTime + .1 })
  }
  const offline = wire()
  audioNodes({ ...ctx, startRendering() {} }).manual(offline, .5)
  assert.equal(offline.events[0].at, ctx.currentTime)
  browser(t, ['cancelAndHoldAtTime'])
  const live = wire()
  live.cancelScheduledValues = () => assert.fail('ordinary engine needs no cancellation')
  audioNodes(ctx).manual(live, 0)
  assert.equal(live.events[0].at, ctx.currentTime)
})

test('a rejected replacement does not leave a cancelled fader target in the cache', t => {
  browser(t, [])
  const nodes = audioNodes({ currentTime: 3, sampleRate: 48000 }), fader = wire()
  nodes.set(fader, 0)
  const schedule = fader.setTargetAtTime
  fader.setTargetAtTime = () => { throw Error('Rejected') }
  assert.throws(() => nodes.manual(fader, 1), /Rejected/)
  fader.setTargetAtTime = schedule
  nodes.set(fader, 0)
  assert.deepEqual(fader.events, [{ value: 0, at: 3.1 }])
})

test('a part is taken away after its fade, with the lead', t => {
  browser(t, [])
  const source = { offset: {}, connect() {}, disconnect() {}, start() {}, stop(at) { this.end = at } }
  const ctx = { currentTime: 3, destination: {}, createConstantSource: () => source, createGain: () => ({ gain: {}, connect() {}, disconnect() {} }) }
  afterFade(ctx, .2, () => {})
  assert.ok(Math.abs(source.end - 3.3) < .01, `${source.end}`)
})

/** Stands in for the browser and keeps when each fade and each source ends. */
function stage() {
  const fades = [], starts = [], stops = [], sources = []
  const param = () => new Proxy({ value: 0, setTargetAtTime: (value, at, slope) => { if (!value) { starts.push(at); fades.push(at + 4 * slope) } } },
    { get: (target, key) => target[key] ?? (() => {}) })
  const node = () => new Proxy({
    connect: to => to, disconnect() {}, start() { sources.push(this) }, addEventListener() {}, setPeriodicWave() {}, copyToChannel() {},
    stop(at) { this.end = at; stops.push(at) }, getChannelData: () => new Float32Array(64), getFloatTimeDomainData() {},
  }, { get: (target, key) => target[key] ??= param() })
  const ctx = new Proxy({ currentTime: 5, sampleRate: 48000, state: 'running', audioWorklet: { addModule: async () => {} } },
    { get: (target, key) => target[key] ?? (String(key).startsWith('create') ? node : undefined), has: (target, key) => key in target })
  return { ctx, node, fades, starts, stops, sources }
}

test('Noise Machine keeps two free-running LFOs across all colors and closes both generators with the deck', () => {
  const { ctx, node, sources, stops } = stage()
  const nodes = audioNodes(ctx)
  ctx.createOscillator = () => Object.assign(node(), { frequency: wire() })
  const machine = m.createNoiseMachine(nodes, node(), node(), node())
  const [a, b] = sources
  assert.equal(sources.length, 2)
  const speed = wire()
  ctx.createBufferSource = () => Object.assign(node(), { playbackRate: speed })
  ctx.createBuffer = (channels, length, rate) => {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { data, length, rate, getChannelData: index => data[index] }
  }
  const set = (audioNoiseMachineColor, audioNoiseMachinePeriod) =>
    machine({ ...m.audioDefaults, audioNoiseMachine: 60, audioNoiseMachineColor, audioNoiseMachinePeriod })
  set(3, 7)
  const waves = sources.at(-1)
  assert.ok(waves.loop)
  const { data, length, rate } = waves.buffer
  const peaks = data.map(band => {
    assert.ok(band.every(level => level > 0 && level <= 1))
    assert.equal(band[0], band.at(-1), 'continuous across the loop point')
    return Array.from(band.keys()).filter(i => band[i] > band[i - 1] && band[i] >= band[i + 1])
  })
  const [swell, breaks, foam] = peaks
  assert.ok(Math.abs(length / (speed.value * rate) - 7 * breaks.length) < 1e-6)
  assert.equal(foam.length, 2 * breaks.length)
  assert.ok(breaks.every((peak, i) => swell[i] < peak && peak < foam[2 * i]), 'rumble, break, foam')
  assert.ok(new Set(breaks.slice(1).map((peak, i) => peak - breaks[i])).size > 4, 'irregular spacing')
  set(3, 14)
  assert.equal(speed.rests, speed.value / 2)
  for (const color of [0, 1, 2, 3, 0, 2]) set(color, 8)
  const free = { ...m.audioDefaults, audioNoiseMachineARate: .61, audioNoiseMachineBRate: .17 }
  machine(free)
  assert.equal(a.type, 'sine')
  assert.equal(b.type, 'triangle')
  assert.equal(a.frequency.rests, .61)
  assert.equal(b.frequency.rests, .17)
  const changes = b.frequency.events.length
  machine({ ...free, audioTempo: 150, audioNoiseMachineARate: 2, audioNoiseMachineAShape: 1 })
  assert.equal(a.frequency.rests, 2)
  assert.equal(a.type, 'triangle')
  assert.equal(b.frequency.events.length, changes, 'no retiming B on a tempo or A edit')
  assert.equal(sources.length, 4, 'two LFOs, one wave envelope, one stereo white source')
  nodes.stop()
  assert.equal(stops.length, sources.length)
})

test('an unknown rack effect cannot silently become a Converter', t => {
  browser(t, [])
  const { ctx, node } = stage()
  const source = Object.assign(node(), { context: ctx })
  assert.throws(() => m.insertPath('Master', ['Unknown'], source, node()), /Unhandled rack effect Unknown/)
  const path = m.insertPath('Master', ['Converter'], source, node())
  path.close()
})

test('instruments stop after their fade, also where the fade has to wait', async t => {
  for (const names of [['cancelAndHoldAtTime'], []]) {
    browser(t, names)
    const { ctx, node, fades, starts, stops } = stage()
    const nodes = audioNodes(ctx), s = { ...m.audioDefaults }
    const voices = {
      audioDidgeridoo: m.createDidgeridoo, audioPanFord: m.createPanFord, audioSpirit: m.createSpirit, audioTekher: m.createTekher,
      audioSteel: m.createSteelPan, audioSankyoku: m.createSankyoku,
      audioChant: (...args) => { const chant = m.createChant(args[0], node(), args[1]); return { update: chant.update, close: chant.stop } },
    }
    for (const [level, create] of Object.entries(voices)) {
      const voice = create(nodes, node())
      const heard = { ...s, [level]: 80, audioSteelHits: 9 }
      voice.update(heard, 0)
      for (let step = 0; step < 16; step++) voice.pulse?.(heard, step, ctx.currentTime + .01, .1)
      voice.schedule?.(heard, ctx.currentTime, ctx.currentTime + .9)
      ctx.currentTime += 1
      fades.length = starts.length = stops.length = 0
      voice.close()
      assert.ok(fades.length && stops.length, `${level} fades and stops`)
      assert.ok(Math.min(...starts) >= ctx.currentTime + nodes.lead, `${level} fades before the browser hears of it`)
      assert.ok(Math.min(...stops) >= Math.max(...fades), `${level} is cut off ${Math.max(...fades) - Math.min(...stops)} s before its fade ends`)
    }
    const held = [], gone = []
    globalThis.AudioWorkletNode = class {
      port = { postMessage() {}, close() {} }
      parameters = { get: name => ({ cancelScheduledValues() { return this }, setValueAtTime(value, at) { if (name === 'paused' && value) held.push(at) } }) }
      connect(to) { return to }
      disconnect() { gone.push(ctx.currentTime) }
    }
    t.after(() => { delete globalThis.AudioWorkletNode })
    const grains = m.liveGrains(nodes, node(), node())
    grains.update({ ...s, audioGrainLive: 60 })
    await grains.ready
    ctx.currentTime += 1
    fades.length = 0
    grains.pause()
    assert.ok(held.length && held.at(-1) >= Math.max(...fades), 'paused grains are cut off')
    ctx.currentTime += 1
    grains.update({ ...s, audioGrainLive: 60 })
    ctx.currentTime += 1
    fades.length = 0
    for (let i = 0; i < 40 && !gone.length; i++) {
      grains.update({ ...s, audioGrainLive: 0 })
      ctx.currentTime += .01
    }
    assert.ok(gone[0] >= Math.max(...fades), 'grains turned off are cut off')
  }
})

test('live grains wait for their processor only where it can answer', async t => {
  browser(t, [])
  const { ctx, node } = stage()
  const port = { posted: [], postMessage(data) { this.posted.push(data) }, close() {} }
  globalThis.AudioWorkletNode = class {
    port = port
    parameters = { get: () => ({ cancelScheduledValues() { return this }, setValueAtTime() {} }) }
    connect(to) { return to }
    disconnect() {}
  }
  t.after(() => { delete globalThis.AudioWorkletNode })
  ctx.startRendering = () => {}
  ctx.currentTime = 0
  const grains = m.liveGrains(audioNodes(ctx), node(), node())
  grains.update({ ...m.audioDefaults, audioGrainLive: 60 })
  // Before the start every browser answers.
  const first = grains.ready
  await new Promise(setImmediate)
  assert.deepEqual(port.posted, ['ready'])
  port.onmessage({ data: 'ready', target: port })
  await first
  // Firefox can't while the render stands. A song with live grains never came out there.
  ctx.currentTime = 1
  assert.equal(grains.ready, undefined)
  assert.deepEqual(port.posted, ['ready'])
  ctx.suspend = () => {}
  assert.ok(grains.ready instanceof Promise)
  assert.deepEqual(port.posted, ['ready', 'ready'])
})

test('observing a unity channel leaves the rack asleep until a real tone edit', () => {
  const { ctx, node } = stage()
  let built = 0
  ctx.createGain = () => { built++; return Object.assign(node(), { context: ctx }) }
  const source = Object.assign(node(), { context: ctx })
  const insert = m.createInsert('Field', source, node())
  insert.update({})
  assert.equal(built, 1, 'one stereo wire')
  for (let frame = 0; frame < 30; frame++) {
    for (const stage of ['Source', 'Channel']) {
      const tap = insert.tap(stage, () => {})
      assert.equal(built, 1, 'a read should never create effects')
      assert.ok(tap === source)
    }
  }
  insert.update({ [m.analogKeys('Field').Mid]: 4 })
  assert.ok(built > 1)
  assert.ok(insert.tap('Channel', () => {}) !== source)
  insert.close()
})

test('a fast run lets the oldest steel note go each time, also where a fade has to wait', t => {
  for (const names of [['cancelAndHoldAtTime'], []]) {
    browser(t, names)
    const { ctx, node, starts, sources } = stage()
    const steel = m.createSteelPan(audioNodes(ctx), node())
    steel.update({ ...m.audioDefaults, audioSteel: 80, audioSteelRing: 4 })
    for (let i = 0; i < 60; i++) {
      steel.play(i % 12, .8)
      ctx.currentTime += .035
    }
    const ringing = sources.filter(({ end }) => !(typeof end === 'number' && end <= ctx.currentTime)).length
    assert.equal(sources.length, 60)
    assert.ok(ringing <= 14, `${ringing} notes still ring`)
    // PAN•FORD lets a held note go for a ninth.
    const nodes = audioNodes(ctx), ford = m.createPanFord(nodes, node()), s = { ...m.audioDefaults, audioPanFord: 80 }
    ford.update(s, 0)
    ctx.currentTime += 1
    starts.length = 0
    for (let i = 0; i < 12; i++) ford.play(i, .8)
    ford.update({ ...s, audioPanFordEcho: 100 }, 1)
    ford.update({ ...s, audioPanFordEcho: 0 }, 1)
    assert.ok(starts.length > 12 && Math.min(...starts) >= ctx.currentTime + nodes.lead, `${starts}`)
  }
})

/** PAN•FORD on a loop of four bars, a sixteenth long `step`. */
function ford(t, echo) {
  browser(t, ['cancelAndHoldAtTime'])
  const { ctx, node } = stage(), ford = m.createPanFord(audioNodes(ctx), node()), gate = wire()
  ford.echo.offset = gate
  const s = { ...m.audioDefaults, audioPanFord: 80, audioPanFordEcho: echo, audioPanFordBars: 4 }
  ford.update(s, 0)
  return { ctx, ford, gate, s, step: 15 / 96 }
}

test('Echo left of PAN•FORD counts on until the echo of a loop note begins', t => {
  const { ctx, ford: voice, s, step } = ford(t, 100), readings = []
  for (let i = 0, next = 0; i < 1000; i++, ctx.currentTime += .04) {
    while (6 + next * step < ctx.currentTime + .22) voice.pulse(s, next, 6 + next++ * step, step)
    const { sent, points } = voice.read()
    if (points) readings.push(sent === points[0][1])
  }
  assert.ok(readings.length > 500 && readings.every(Boolean), `${readings.filter(ok => !ok).length} of ${readings.length} readings without the last note`)
})

test('PAN•FORD keeps the echo of a loop note after one played by hand', t => {
  let checked = 0
  for (const byHand of [false, true]) {
    const { ctx, ford: voice, gate, s, step } = ford(t, 50)
    const open = at => gate.events.findLast(e => e.at <= at)?.value ?? 0
    for (let i = 0; i < 256; i++) {
      // The loop is written a fifth of a second ahead.
      const when = 6 + i * step
      ctx.currentTime = when - .2
      voice.pulse(s, i, when, step)
      const note = gate.events.find(e => e.at > ctx.currentTime && e.value)
      if (!note) continue
      ctx.currentTime += .05
      if (byHand) voice.play(0, .8)
      if (note.at < ctx.currentTime) continue
      checked++
      assert.equal(open(note.at + .05), 1, `${byHand ? 'after a note by hand' : 'alone'}, step ${i}`)
    }
  }
  assert.ok(checked > 8, `${checked}`)
})

/** A real mixer with its decks. `run` plays a scene and says how many notes began. */
function desk(t, sample, ceiling, patchSources, methods = ['cancelAndHoldAtTime']) {
  browser(t, methods)
  m.timers.clear()
  t.after(() => m.timers.clear())
  let begun = 0
  const move = names => Object.fromEntries(names.map(name => [name, function() { return this }]))
  const param = () => ({ value: 0, ...move(['setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime',
    'setValueCurveAtTime', 'cancelScheduledValues', 'cancelAndHoldAtTime']) })
  const params = ['gain', 'frequency', 'Q', 'detune', 'pan', 'delayTime', 'offset', 'playbackRate', 'threshold', 'knee', 'ratio', 'attack', 'release']
  const ctx = Object.assign(new EventTarget(), { currentTime: 5, sampleRate: 48000, state: 'running', createPeriodicWave: () => ({}) })
  const node = () => Object.assign(new EventTarget(), Object.fromEntries(params.map(name => [name, param()])), {
    context: ctx, fftSize: 2048, frequencyBinCount: 1024, connect: to => to, start() { begun++ },
    ...move(['disconnect', 'stop', 'setPeriodicWave', 'getFloatTimeDomainData', 'getFrequencyResponse']),
  })
  ctx.destination = node()
  ctx.createBuffer = (count, length, sampleRate) => {
    const channels = Array.from({ length: count }, () => new Float32Array(length))
    return { numberOfChannels: count, length, sampleRate, duration: length / sampleRate, getChannelData: i => channels[i], copyToChannel: (from, i, at = 0) => channels[i].set(from, at) }
  }
  for (const kind of ['Gain', 'BiquadFilter', 'Oscillator', 'BufferSource', 'ConstantSource', 'StereoPanner', 'Panner', 'WaveShaper', 'Delay', 'Convolver', 'Analyser', 'DynamicsCompressor', 'ChannelSplitter', 'ChannelMerger', 'IIRFilter'])
    ctx[`create${kind}`] = node
  const mixer = new m.SoundMixer(ctx, sample, undefined, undefined, ceiling, undefined, patchSources)
  for (const { gain } of mixer.levels.trims) {
    gain.value = 1
    gain.setValueAtTime = gain.setTargetAtTime = value => { gain.value = value }
  }
  const run = (seconds, scene, mix) => {
    const before = begun
    for (let i = 0; i < seconds * 50; i++) {
      ctx.currentTime += .02
      const now = ctx.currentTime, s = typeof scene === 'function' ? scene(now) : scene
      mixer.update(3, 8, m.renderSettings(s, { time: now, signalTime: now }), now, undefined, mix)
      if (i % 2) for (const tick of m.timers) tick()
    }
    return begun - before
  }
  return { ctx, mixer, run }
}
const silent = Object.fromEntries(['Synth', 'Grains', 'Drops', 'Beat', 'Euclid'].map(name => [`audio${name}`, 0]))

test('Stop cancels a Main opening waiting for a compatibility strip mute', t => {
  // SoundMixer opens the first voice in its constructor and captures its lead there.
  const { ctx, mixer } = desk(t, undefined, undefined, inputs => Object.assign(inputs, { genericStrips: true }), [])
  t.after(() => mixer.close())
  ctx.baseLatency = .01
  const frame = { ...m.defaults, ...silent, audioLevel: 0, audioBeatDevil: 0, audioMixFallsDry: 0,
    audioMixFallsMute: 0, effectChains: { Falls: [], TapeA: [], TapeB: [], Master: [] } }
  mixer.updateScene(frame, ctx.currentTime)
  const gain = mixer.lead.output.gain, events = wire()
  gain.setTargetAtTime = events.setTargetAtTime.bind(events)
  gain.cancelScheduledValues = events.cancelScheduledValues.bind(events)
  ctx.currentTime += .5
  mixer.updateScene({ ...frame, audioMixFallsMute: 1, audioLevel: 80 }, ctx.currentTime)
  assert.ok(events.rests > 0 && events.events[0].at >= ctx.currentTime + .1 + 7 * .009)
  ctx.currentTime += .005
  mixer.silence()
  assert.deepEqual(events.events, [{ value: 0, at: ctx.currentTime + .1 }])
})

test('a host processor runs once per strip and the exported tap clock stops before returns and Main', async t => {
  const { ctx, mixer } = desk(t, undefined, undefined, inputs => inputs)
  ctx.currentTime = 0
  ctx.startRendering = () => {}
  const rate = ctx.sampleRate
  const opened = [], closed = []
  t.after(() => {
    mixer.close()
    assert.deepEqual(closed.sort(), opened.sort())
  })
  const stage = (key, frames) => ({
    key, index: 0, frames: () => frames,
    create(output) {
      const input = ctx.createDelay()
      input.delayTime.value = frames / rate
      input.connect(output)
      opened.push(key)
      return {
        input, processing: true, update() {}, silence() {},
        close() { closed.push(key); input.disconnect() },
      }
    },
  })
  const hostedChains = {
    Falls: [stage('strip', 1024)],
    TapeB: [stage('return', 512)],
    Master: [stage('sum', 16)],
  }
  const scene = {
    ...m.defaults, ...silent, audioLimiterBypass: 1, audioMixFallsTapeB: 0, hostedChains,
    effectChains: { Falls: [], TapeA: [], TapeB: [], Master: [] },
  }
  mixer.updateScene(scene, 0)
  await mixer.ready
  const frames = seconds => Math.round(seconds * rate)
  assert.deepEqual(opened.sort(), ['return', 'strip', 'sum'])
  for (const [stage, expected] of [['pre', 0], ['post', 1024], ['mixer', 1024]]) {
    const tap = mixer.tap('Falls', stage)
    assert.equal(frames(mixer.tapSeconds('Falls', stage)), expected, stage)
    tap.close()
  }
  const { sources, returns, master } = mixer.timing
  assert.deepEqual([sources, returns, master].map(frames), [1024, 512, 16])
  mixer.updateScene(scene, 0)
  assert.equal(opened.length, 3)
})

test('the running mixer and its voices cannot read scene controls behind Sens0R', t => {
  const { ctx, mixer } = desk(t)
  t.after(() => mixer.close())
  // Check every setting read, including computed keys and reads in helpers.
  // The legacy Dive filter dials belong to audio. The camera and immersion do not.
  const musical = new Set(['diveMuffle', 'diveCutoff', 'scriptureWords', 'avenue', 'effectChains', 'vintageEQ', 'vintageFX',
    'routes', 'chainLanes', 'routeAmounts', 'routeRanges', 'sceneDepth'])
  const violations = new Set()
  const visited = new Set()
  for (const [index, { name }] of m.presets.entries()) {
    const base = m.presetView(index)
    const inputs = Object.keys(base.chainLanes).filter(k => k.startsWith('audio') && (base.routes[k] & 16))
    const disconnected = Object.assign(base, { routes: {}, chainLanes: {}, routeAmounts: {}, audioLevel: 50 })
    const guard = new Proxy(disconnected, {
      get(target, key, receiver) {
        if (typeof key === 'string' && Object.hasOwn(m.defaults, key) && !key.startsWith('audio') && !musical.has(key))
          violations.add(key + ' in ' + name)
        return Reflect.get(target, key, receiver)
      },
    })
    for (const key of inputs) visited.add(key)
    for (let frame = 0; frame < 2; frame++) {
      ctx.currentTime += .08
      mixer.updateScene(guard, ctx.currentTime)
      for (const refill of m.timers) refill()
    }
  }
  for (const key of ['audioHammerStrike', 'audioMacawStrike', 'audioDiveInput', 'audioWaterInput'])
    assert.ok(visited.has(key), 'missing exercise for ' + key)
  assert.deepEqual([...violations], [])
})

test('BEAT DEVIL follows the audio refill between pictures and respects a solo monitor', t => {
  const { ctx, mixer } = desk(t)
  const s = { ...m.defaults, ...silent, audioTempo: 120, audioSwing: 0, audioBeat: 76, audioSynth: 50,
    audioBeatDevil: 1, audioBreakPattern: 0, audioBreakShift: 0, audioBreaks: 0, audioMixSynthDry: 0 }
  const start = ctx.currentTime
  mixer.update(3, 8, s, start)
  const gain = mixer.scopeTap('Synth').gain
  gain.setTargetAtTime = value => { gain.value = value }
  const dip = 10 ** (-7 / 20)
  ctx.currentTime = start + .008
  mixer.update(3, 8, s, ctx.currentTime)
  assert.equal(gain.value, dip)
  const refill = seconds => {
    ctx.currentTime = start + .008 + seconds
    for (const tick of m.timers) tick()
  }
  refill(.25)
  assert.equal(gain.value, 1)
  refill(1.25) // Classic kicks again on step ten.
  assert.equal(gain.value, dip)
  const release = mixer.monitor('Drums')
  refill(1.5)
  assert.equal(gain.value, 0)
  release()
  assert.equal(gain.value, 1)
  mixer.close()
})

function vintageBoard() {
  const unit = m.vintageUnits[0]
  return { id: unit.id, on: true, values: m.starting(unit) }
}

test('a Master Glue board keeps the playing sequencer on a cut and an A/B blend', t => {
  const { mixer, run } = desk(t)
  const a = { ...m.defaults, ...silent, audioTempo: 120, audioBeat: 80, audioGlueBypass: 1, routes: {}, vintageFX: null }
  const board = vintageBoard()
  const b = { ...a, vintageFX: { Master: { Glue: board } } }
  run(1, a)
  const step = mixer.readStep()
  assert.ok(step > 4)
  mixer.jump(a, b)
  run(.02, b)
  assert.ok(mixer.readStep() >= step)
  const mix = new m.Crossfader({ index: 0, settings: b }, 1)
  mix.slot('B').settings = a
  mix.seek(.8)
  run(.04, b, mix)
  assert.ok(mixer.readStep() >= step)
  assert.equal(mixer.voices.filter(Boolean).length, 1)
  for (const vintageFX of [{ Master: { Tape: board } }, { Master: { EQ: board } }, { Synth: { Glue: board } }]) {
    mixer.jump(a, { ...a, vintageFX })
    assert.equal(mixer.passage?.kind, 'cut')
  }
  mixer.close()
})

test('a live Master Gate board stays before Tape and EQ at a zero floor', t => {
  const { mixer, ctx } = desk(t)
  ctx.audioWorklet = { addModule: () => new Promise(() => {}) }
  const order = ['Gate', 'Tape', 'EQ']
  const s = { ...m.defaults, ...silent, audioPanFord: 0, audioTapeBypass: 0, audioTapeMix: 100,
    effectChains: { Master: order }, vintageFX: { Master: { Gate: vintageBoard() } } }
  const route = (audioFxMasterGateFloor, audioFxMasterGateBypass = 0, vintageFX = s.vintageFX) => {
    mixer.update(3, 8, { ...s, audioFxMasterGateFloor, audioFxMasterGateBypass, vintageFX }, ctx.currentTime)
    return mixer.route.shared
  }
  assert.deepEqual(route(-1), order)
  assert.deepEqual(route(0), order)
  assert.deepEqual(route(0, 1), ['Gate'])
  assert.deepEqual(route(0, 0, { Master: { Gate: { ...vintageBoard(), on: false } } }), ['Gate'])
  assert.deepEqual(route(0, 0, null), ['Gate'])
  mixer.close()
})

test('Strata tuning cannot change a Choir entrance, phrase length or vowel motion', t => {
  const { ctx } = desk(t)
  const oscillator = ctx.createOscillator
  function sing(patch) {
    const s = { ...m.defaults, audioChoir: 45, audioCalls: 0, audioMacaw: 0,
      audioChoirDrift: 25, audioChoirDetune: 0, ...patch }
    const nodes = audioNodes(ctx)
    const inputs = { Birds: nodes.gain(0), Choir: nodes.gain(0), Drums: nodes.gain(0) }
    const values = {}
    ctx.createOscillator = () => {
      const o = oscillator()
      o.detune.setValueAtTime = cents => { values.cents = cents }
      o.stop = time => { values.length = time - ctx.currentTime }
      return o
    }
    const motion = nodes.oscillator(.033)
    const voice = m.createSoundscape({ ...nodes, oscillator: () => motion,
      set: (param, value) => { if (param === motion.frequency) values.hz = value },
    }, inputs, nodes.gain(0))
    voice.update(s)
    voice.schedule(s, ctx.currentTime, ctx.currentTime + .1)
    return values
  }
  const first = sing({ audioDrift: 2, audioDetune: 40 })
  assert.deepEqual(first, { cents: -13, length: 8, hz: 1.4 / 25 })
  assert.deepEqual(sing({ audioDrift: 90, audioDetune: 0 }), first)
  const changed = sing({ audioChoirDrift: 50, audioChoirDetune: 24 })
  assert.equal(changed.length, 16)
  assert.equal(changed.hz, first.hz / 2)
  assert.ok(changed.cents > first.cents)
})

test('a delayed refill plays only the remaining drums, koto and Tekher strikes', t => {
  const { ctx, mixer } = desk(t)
  const s = {
    ...m.defaults, ...silent, audioTempo: 40, audioSwing: 0, audioBeat: 85,
    audioBreakPattern: 0, audioBreakShift: -2, audioBreaks: 100, audioBreakHats: 100, audioBreakKick: 0, audioBreakSnare: 0,
    audioTekher: 85, audioTekherA: 1, audioTekherGate: 100, audioTekherFills: 0, audioTekherRoll: 100,
    audioSankyoku: 88, audioSankyokuCycle: 2, audioSankyokuKotoPulses: 8, audioSankyokuKotoRests: 0,
    audioSankyokuKotoOffset: 0.5, audioSankyokuKotoMix: 100, audioSankyokuHuman: 0, audioSankyokuMa: 0,
    audioSankyokuFluteMix: 0, audioSankyokuShamisenMix: 0, audioSankyokuDrumMix: 0,
  }
  const start = ctx.currentTime
  mixer.update(3, 8, s, start)
  const attacks = [], create = ctx.createBufferSource
  ctx.createBufferSource = () => {
    const source = create()
    source.start = (when, offset) => attacks.push({ time: when - start, offset })
    return source
  }
  // Step one began at 383 ms. Its roll, burst and pluck are still due.
  ctx.currentTime = start + 0.416
  mixer.schedule(ctx.currentTime)
  mixer.schedule(ctx.currentTime)
  assert.ok(attacks.every(a => a.time >= 0.416))
  const at = time => attacks.filter(a => Math.abs(a.time - time) < 1e-6)
  for (const i of [1, 2]) assert.equal(at(0.383 + i * 0.375 / 7).length, 1)
  assert.deepEqual(at(0.47675).map(a => a.offset), [0.09375])
  assert.ok(at(0.5705).length > 0)
  mixer.close()
})

test('two live decks share one refill timer and release it across interruptions and teardown', t => {
  const { ctx, mixer, run } = desk(t)
  const a = { ...m.defaults, ...silent, audioTempo: 120 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = { ...a, audioTempo: 60 }
  mix.seek(.3)
  run(2, a, mix)
  assert.equal(m.timers.size, 1)
  assert.ok(mixer.readStep() >= 14)
  mix.seek(.7)
  run(.04, a, mix)
  assert.ok(mixer.readStep() >= 7 && mixer.readStep() <= 9)
  const change = state => {
    ctx.state = state
    ctx.dispatchEvent(new Event('statechange'))
  }
  for (let i = 0; i < 10; i++) {
    change('interrupted')
    assert.equal(m.timers.size, 0)
    change('running')
    change('running')
    assert.equal(m.timers.size, 1)
  }
  run(1, a, mix)
  assert.ok(mixer.readStep() >= 11)
  mixer.silence()
  change('running')
  assert.equal(m.timers.size, 0)
  run(.1, a, mix)
  assert.equal(m.timers.size, 1)
  mixer.close()
  change('running')
  assert.equal(m.timers.size, 0)
})

test('stream meters stay connected between one-second reports, sleep with the mix and detach once', t => {
  const { ctx, mixer, run } = desk(t)
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  const scene = { ...m.defaults, ...silent }
  run(.08, scene)
  ctx.createMediaStreamDestination = () => ({ stream: { getAudioTracks: () => [{}] } })
  const analysers = [], make = ctx.createAnalyser
  let removed = 0
  ctx.createAnalyser = () => {
    const node = make(), since = ctx.currentTime
    const sample = analysers.length % 2 === 0 ? -.3 : .3
    node.getFloatTimeDomainData = data => data.fill(ctx.currentTime > since ? sample : 0)
    analysers.push(node)
    return node
  }
  const send = mixer.levels.stream, unlink = send.disconnect
  send.disconnect = target => { if (target?.connect) removed++; return unlink.call(send, target) }
  const live = audio.capture(true)
  assert.equal(analysers.length, 2, 'start both ears before the first stats report')
  for (let second = 0; second < 6; second++) {
    ctx.currentTime += 1
    assert.ok(live.peak() > .29, 'an opposite-polarity stereo mix is audible')
  }
  mixer.silence()
  assert.equal(live.peak(), 0)
  live.detach()
  live.detach()
  assert.equal(removed, 1)
  assert.equal(analysers.length, 2)
})

test('the Master rack reads the limiter before playback protection across mute, bypass and deck swaps', t => {
  const { mixer, run } = desk(t)
  const sound = { ...m.defaults, ...silent, audioLevel: 75 }
  const mix = new m.Crossfader({ index: 0, settings: sound }, 1)
  mix.slot('B').settings = { ...sound, audioTempo: 143 }
  const guard = mixer.fade.limit
  const seen = []
  const get = mixer.meters.get.bind(mixer.meters)
  mixer.meters.get = tap => { seen.push(tap); return get(tap) }
  let atLimiter
  for (const position of [.25, .75, .5, .9]) {
    mix.seek(position)
    const bypass = position > .5
    run(.08, { ...sound, audioLimiterBypass: Number(bypass), audioLevel: position === .5 ? 0 : 75 }, mix)
    mixer.meterLevels('Master', 'Limiter')
    const tap = seen.at(-1)
    assert.ok(tap && tap !== guard, 'the playback guard must not replace the limiter reading')
    atLimiter ??= tap
    assert.equal(tap, atLimiter)
    for (const side of ['A', 'B']) {
      mixer.deckLevels(mix, side, true, 'Master', 'Limiter')
      assert.equal(seen.at(-1), atLimiter)
    }
    mixer.meterLevels('Master', 'Stereoizer')
    assert.equal(seen.at(-1), mixer.fade.image.output)
    assert.notEqual(seen.at(-1), atLimiter)
    mixer.meterLevels('Master')
    assert.equal(seen.at(-1), mixer.output)
    assert.notEqual(seen.at(-1), atLimiter)
    mix.swap()
  }
  mixer.retire()
  const before = seen.length
  assert.deepEqual(mixer.meterLevels('Master', 'Limiter'), [0, 0])
  assert.equal(seen.length, before)
  mixer.close()
})

test('the Master image shares a tap and both decks keep their clocks when width moves', t => {
  const { ctx, mixer, run } = desk(t)
  const a = { ...m.defaults, ...silent, audioLevel: 60, audioBeat: 80 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = { ...a, audioLevel: 40 }
  mix.seek(.42)
  const scene = mix.frame().settings
  run(.1, scene, mix)
  const decks = mixer.voices.slice()
  assert.ok(decks[0] && decks[1])
  let reads = 0, analysers = 0
  const make = ctx.createAnalyser
  ctx.createAnalyser = () => {
    const meter = make(), value = ++analysers === 1 ? .25 : -.25
    meter.getFloatTimeDomainData = data => { reads++; data.fill(value) }
    return meter
  }
  assert.equal(mixer.readImage().sideRms, .25)
  assert.deepEqual(mixer.meterLevels('Master', 'Stereoizer'), [.25, .25])
  assert.equal(reads, 2)
  for (const width of [200, 0, 100]) {
    run(.02, { ...scene, audioImageBypass: 0, audioImageWidth: width, audioImageCreate: 30 }, mix)
    assert.deepEqual(mixer.meterLevels('Master', 'Stereoizer'), [.25, .25])
    assert.equal(mixer.readImage().correlation, -1)
    assert.equal(mixer.readImage().midRms, 0)
    assert.ok(mixer.voices.every((voice, i) => voice === decks[i]))
  }
  assert.equal(analysers, 2)
  assert.equal(reads, 8)
  mixer.retire()
  assert.equal(mixer.readImage(), undefined)
  run(.02, scene)
  assert.equal(mixer.readImage().sideRms, .25)
  assert.equal(analysers, 2)
  mixer.close()
})

test('the master drives the final outputs without another picture or a deck restart', t => {
  const { mixer, run } = desk(t)
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  const { speakers, stream } = mixer.levels
  for (const output of [speakers, stream]) {
    output.gain.setTargetAtTime = value => { output.gain.value = value }
    output.gain.setValueAtTime = value => { output.gain.value = value }
  }
  const gains = () => [speakers.gain.value, stream.gain.value]
  const scene = { ...m.defaults, ...silent, audioLevel: 60, audioBeat: 80 }
  run(1, scene)
  const clock = mixer.readStep()
  audio.setMaster(30)
  assert.deepEqual(gains(), [.5, .5])
  audio.setMaster(0)
  assert.deepEqual(gains(), [0, 0])
  audio.setMaster(0, 40)
  assert.deepEqual(gains(), [0, 0], 'restoring B must not unmute A before the mixer updates')
  audio.setMaster(15)
  assert.deepEqual(gains(), [.25, .25])
  assert.equal(mixer.readStep(), clock)
  run(.2, { ...scene, audioLevel: 15 })
  assert.deepEqual(gains(), [.25, .25])
  audio.routeStream(45, false)
  audio.setMaster(0)
  assert.deepEqual(gains(), [0, .45])
  audio.setMaster(20)
  assert.deepEqual(gains(), [.2, .45])
  audio.routeStream(undefined, false)
  assert.deepEqual(gains(), [.2, .2])
})

test('restoring an unequal mix keeps both authored levels without opening the linked outputs over a tail', t => {
  for (const level of [0, 1, 12]) {
    const { mixer, run } = desk(t)
    const a = { ...m.defaults, ...silent, audioLevel: level }
    const mix = new m.Crossfader({ index: 0, settings: a }, 1)
    mix.slot('B').settings = { ...a, audioLevel: 40 }
    const ports = [mixer.output, mixer.levels.stream].map(node => {
      const gain = wire()
      node.gain = gain
      return gain
    })
    run(.1, { ...a, audioLevel: 60 })
    mixer.levels.adjust(level)
    if (level !== 1) run(.1, a) // Also try without an intervening picture.
    run(.1, a, mix)
    for (const port of ports) {
      assert.equal(port.rests * mixer.levels.trims[mixer.active].gain.value, level / 60)
    }
    mixer.levels.adjust(0)
    mixer.levels.adjust(1)
    for (const port of ports) assert.equal(port.rests, 1 / 60)
    mix.seek(1)
    run(.1, mix.frame().settings, mix)
    for (const port of ports) assert.equal(port.rests * mixer.levels.drive(mixer.other) * mixer.levels.trims[mixer.other].gain.value, 40, 'B still has its own level')
  }
})

test('a muted port stays closed until its next voice takes the new gain', t => {
  const { mixer, run } = desk(t)
  const a = { ...m.defaults, ...silent, audioLevel: 0 }
  const b = { ...a, audioLevel: 40 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = b
  run(.1, { ...a, audioLevel: 60 })
  const old = mixer.active
  mixer.levels.adjust(0)
  mix.seek(.7)
  run(.1, mix.frame().settings, mix)
  run(.2, b)
  assert.equal(mixer.other, old)
  assert.equal(mixer.voices[old], undefined)
  assert.equal(mixer.levels.trims[old].gain.value, 0, 'a disconnect can reach the render thread after a gain change')
  const next = { ...b, audioRoar: b.audioRoar + 1 }
  mixer.jump(b, next)
  run(.1, next)
  assert.equal(mixer.active, old)
  assert.equal(mixer.levels.trims[old].gain.value, 1, 'the next scene can play')
})

test('a skipped picture cannot forget the old drive while both studio ports are busy', t => {
  const { mixer, run } = desk(t)
  const loud = { ...m.defaults, ...silent, audioLevel: 60 }
  const next = { ...loud, audioRoar: 29 }
  const a = { ...next, audioLevel: 0 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = { ...a, audioLevel: 40 }
  mix.seek(.25)
  const gain = wire()
  mixer.output.gain = gain
  run(.1, loud)
  mixer.jump(loud, next)
  run(.02, next)
  mixer.levels.adjust(0)
  run(.02, a, mix)
  assert.equal(gain.rests, 0)
  mixer.levels.adjust(1)
  assert.ok(gain.rests <= 1 / 60, 'both ports still have the old level')
})

test('restoring a silent background follows the audible deck of a video layer', t => {
  const { mixer, run } = desk(t)
  const a = { ...m.defaults, ...silent, audioLevel: 0 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = { ...a, audioLevel: 40 }
  mix.switchTo({ name: 'Inset' })
  mix.seek(1)
  const gain = wire()
  mixer.output.gain = gain
  run(.1, { ...a, audioLevel: 60 })
  mixer.levels.adjust(0)
  run(.1, a)
  run(.1, mix.frame().settings, mix)
  assert.equal(gain.rests * mixer.levels.trims[mixer.active].gain.value, 0, 'the video layer keeps the silent base audio')
  mix.holdBaseAudio = false
  assert.equal(mix.frame().settings.audioLevel, 0, 'A is still the picture being edited')
  run(.1, mix.frame().settings, mix)
  assert.equal(gain.rests * mixer.levels.drive(mixer.other) * mixer.levels.trims[mixer.other].gain.value, 40, 'the audible deck is now B')
})

test('turning speakers down to zero leaves triggered notes in a separate stream', t => {
  const { mixer, run } = desk(t)
  const s = { ...m.defaults, ...silent, audioSteel: 40, audioSteelNote: 18, audioSteelHits: 0, audioSteelStrike: 0 }
  run(.1, s)
  mixer.levels.route(45, false)
  mixer.levels.adjust(0)
  run(.1, { ...s, audioLevel: 0 })
  assert.equal(mixer.readVoice('Steel')?.note, undefined)
  run(.1, { ...s, audioLevel: 0, audioSteelStrike: 90 })
  assert.equal(mixer.readVoice('Steel')?.note, 18)
})

test('a louder independent stream never lifts the listener ceiling on a shared scene', t => {
  let ceiling = 15
  const { mixer, run } = desk(t, undefined, () => ceiling)
  const { levels } = mixer
  for (const output of [levels.speakers, levels.stream]) {
    output.gain.setTargetAtTime = value => { output.gain.value = value }
    output.gain.setValueAtTime = value => { output.gain.value = value }
  }
  const scene = { ...m.defaults, ...silent, audioLevel: 95 }
  run(.1, scene)
  levels.route(80, false)
  const gains = () => [levels.speakers.gain.value, levels.stream.gain.value]
  assert.deepEqual(gains(), [.15, .8])
  ceiling = 0
  run(.1, scene)
  assert.deepEqual(gains(), [0, .8])
  levels.route(undefined, false)
  assert.deepEqual(gains(), [0, 0])
  ceiling = 15
  run(.1, { ...scene, audioLevel: 5 })
  assert.deepEqual(gains(), [.05, .05])
})

test('TOASTER waits for the audible beat even when the base scene keeps the camera', t => {
  const { mixer, run } = desk(t)
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  const a = { ...m.defaults, ...silent, audioTempo: 60 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = { ...a, audioTempo: 120 }
  mix.switchTo({ name: 'Inset', beats: 1 })
  mix.holdBaseAudio = false
  mix.seek(1)
  mix.readBeat = audio.readBeat
  run(.28, a, mix)
  assert.equal(mix.frame().settings.audioTempo, 60)
  const { tick, tempo } = audio.readBeat()
  assert.equal(tick, audio.readTick())
  assert.equal(tempo, 120)
  assert.ok(tick > 1 && tick < 3)
  mix.play()
  assert.equal(mix.passTime, .5)
  const delay = (4 - tick) * 15 / 120
  assert.equal(mix.advance(delay / 2), false)
  mix.advance(delay / 2 + .25)
  assert.ok(Math.abs(mix.position - .5) < 1e-8)
  mix.stop()
  mix.holdBaseAudio = true
  run(.1, a, mix)
  assert.equal(audio.readBeat().tempo, 60)
  mixer.silence()
  assert.equal(audio.readBeat(), undefined)
})

test('real mixer routes the stream separately from a recording during a change of scene', t => {
  const { ctx, mixer, run } = desk(t)
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  const connected = [], detached = []
  const listen = mixer.output, send = mixer.levels.stream
  assert.notEqual(listen, send)
  let serial = 0
  ctx.createMediaStreamDestination = () => {
    const track = { id: ++serial }
    return { id: track.id, stream: { getAudioTracks: () => [track] } }
  }
  for (const node of [listen, send]) {
    node.gain.value = 1
    node.gain.setTargetAtTime = (value) => { node.gain.value = value }
    node.connect = target => { if (target.id) connected.push([target.id, node === listen]); return target }
    node.disconnect = target => { if (target?.id) detached.push(target.id) }
  }
  const clip = audio.capture(), live = audio.capture(true)
  const a = { ...m.defaults, ...silent, audioLevel: 55 }, b = { ...a, audioRoar: a.audioRoar + 5 }
  run(.12, a)
  audio.routeStream(55, false)
  assert.equal(mixer.levels.master, 100)
  assert.deepEqual([listen.gain.value, send.gain.value], [.55, .55])
  run(.3, { ...a, audioLevel: 0 })
  assert.deepEqual([mixer.levels.master, listen.gain.value, send.gain.value], [100, 0, .55])
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = b
  mix.seek(.4)
  run(.3, a, mix)
  audio.routeStream(0, false)
  assert.deepEqual([mixer.levels.master, listen.gain.value, send.gain.value], [100, .55, 0])
  audio.routeStream(90, true)
  assert.deepEqual([mixer.levels.master, listen.gain.value, send.gain.value], [100, 0, .9])
  assert.deepEqual(connected, [[1, true], [2, false]])
  live.detach()
  live.detach()
  clip.detach()
  assert.deepEqual(detached, [2, 1])
  audio.routeStream(undefined, false)
  assert.deepEqual([listen.gain.value, send.gain.value], [.55, .55])
  mixer.retire()
  assert.deepEqual([mixer.levels.master, listen.gain.value, send.gain.value], [undefined, 1, 1])
  assert.equal(mixer.output, listen)
  assert.equal(mixer.levels.stream, send)
})

test('turning Swing in a scene with an LFO keeps the notes', t => {
  const still = { ...m.defaults, ...silent, audioBeat: 80, audioPanFord: 80, audioPanFordNotes: 8, audioPanFordBars: 4, audioPanFordRest: 0, routes: { flow: 1 } }
  const turning = now => ({ ...still, audioSwing: Math.floor(now * 10) % 40 })
  const heard = [still, turning].map(scene => desk(t).run(12, scene))
  assert.ok(heard[0] > 100 && Math.abs(heard[1] - heard[0]) < heard[0] * .05, `${heard}`)
})

test('a part of the sound that failed plays again in the next scene, also one picked by hand', t => {
  const { mixer, run } = desk(t)
  const s = { ...m.defaults, ...silent, audioPanFord: 80, audioPanFordNotes: 8, audioPanFordBars: 4, audioPanFordRest: 0 }
  assert.ok(run(6, s) > 10)
  run(3, { ...s, audioPanFordInterval: NaN })
  assert.equal(run(6, s), 0, 'left out for the rest of the scene')
  // As Lab.clear does for a scene that plays on in the same deck.
  mixer.clearTail()
  assert.ok(run(6, s) > 10)
})

test('a volume that moves before the cut of a tour leaves the old scene in its bar', t => {
  const { ctx, mixer, run } = desk(t)
  const from = { ...m.defaults, ...silent, audioBeat: 80 }, to = { ...from, audioTempo: 140 }
  run(5, from)
  mixer.jump(from, to)
  const step = mixer.readStep()
  mixer.update(3, 8, { ...from, audioLevel: 12 }, ctx.currentTime, undefined, undefined, true)
  for (let i = 0; i < 5; i++) {
    ctx.currentTime += .04
    for (const tick of m.timers) tick()
  }
  assert.ok(step > 16 && mixer.readStep() >= step, `from step ${step} to ${mixer.readStep()}`)
  run(.3, to)
  assert.ok(mixer.readStep() < 8, 'the cut was kept for the next scene')
})

test('PAN•FORD hears a flat Master EQ audition only while the selected band can play', t => {
  const { mixer, run } = desk(t)
  const flat = { ...m.defaults, ...silent, audioPanFord: 80, audioTapeBypass: 1, effectChains: { Master: ['EQ'] } }
  const air = { lane: 0, band: 5 }
  function check(expected, patch = {}) {
    run(.12, { ...flat, ...patch })
    assert.equal(mixer.fade.master.hasEQ, expected)
    assert.equal(mixer.fade.master.processing, expected)
    assert.deepEqual(mixer.route.shared, expected ? ['EQ'] : [])
  }
  check(false)
  mixer.eqScope.monitor(air)
  check(true)
  check(true, { audioEqTrim: -.1 })
  check(true)
  check(false, { audioEqBypass: 1 })
  check(false, { audioEqMix: 0 })
  check(false, { effectChains: { Master: ['Tape'] }, audioEqTrim: -12 })
  assert.deepEqual(mixer.route.deck, ['Tape'])
  mixer.eqScope.monitor({ lane: 1, band: 5 })
  check(false) // No second curve in linked stereo.
  check(true, { audioEqMode: 1 })
  mixer.eqScope.monitor()
  check(false)
  check(false, { audioEqMode: 1 })
  check(false, { audioEqAGain: 2, audioEqAOn: 0 })
  check(true, { audioEqMode: 1, audioEqSideAGain: 2 })
  mixer.close()
})

test('Master EQ solo follows the last PAN•FORD echo on either side of an A/B fade', t => {
  for (const side of ['A', 'B']) {
    const { mixer, run } = desk(t)
    const off = { ...m.defaults, ...silent, audioPanFord: 0, audioPanFordSpace: 80,
      audioPanFordTailDecay: 6, effectChains: { Master: ['EQ'] } }
    const mix = new m.Crossfader({ index: 0, settings: off }, 1)
    mix.slot('B').settings = { ...off, audioTempo: 137 }
    const slot = mix.slot(side), quiet = slot.settings
    slot.settings = { ...quiet, audioPanFord: 80 }
    mix.seek(.3)
    mixer.eqScope.monitor({ lane: 0, band: 5 })
    run(.16, off, mix)
    assert.ok(mixer.fade.master.processing, side)
    slot.settings = quiet
    mix.seek(.7)
    run(.16, off, mix)
    assert.ok(mixer.instrument(slot).bass, `${side} echo remains`)
    assert.ok(mixer.fade.master.processing, `${side} echo reaches solo`)
    mixer.clearTail()
    run(.16, off, mix)
    assert.ok(!mixer.fade.master.hasEQ)
    assert.deepEqual(mixer.route.deck, ['EQ'])
    mixer.close()
  }
})

test('a scene cut drops unplayed strikes but accepts a new strike on the next deck', t => {
  const { mixer, run } = desk(t)
  t.after(() => mixer.close())
  const from = { ...m.defaults, ...silent, audioPanFord: 80, audioLeakyPipe: 0, audioLeakyPipeRate: 0 }
  const to = { ...from, audioLeakyPipe: 70 }
  run(.04, from)
  mixer.beginVoice('LeakyPipe')
  mixer.beginVoice('PanFord')
  run(.04, from)
  mixer.jump(from, to)
  run(.04, to)
  assert.equal(mixer.readVoice('LeakyPipe')?.level, 0)
  mixer.beginVoice('LeakyPipe')
  run(.04, to)
  assert.ok(mixer.readVoice('LeakyPipe')?.level > .8)
})

test('a queued strike cannot follow the lead across the middle of a tour', t => {
  const { mixer, run } = desk(t)
  t.after(() => mixer.close())
  const from = { ...m.defaults, ...silent, audioLeakyPipe: 0, audioLeakyPipeRate: 0 }
  const to = { ...from, audioLeakyPipe: 70 }
  const frame = { mode: 'Soft morph', target: to, complete: false, incoming: false }
  run(.04, from)
  mixer.transition(from, { ...frame, progress: .4 })
  mixer.beginVoice('LeakyPipe')
  run(.04, from)
  mixer.transition(from, { ...frame, progress: .6 })
  run(.04, to)
  assert.equal(mixer.readVoice('LeakyPipe')?.level, 0)
  mixer.beginVoice('LeakyPipe')
  mixer.transition(from, { ...frame, progress: .7 })
  run(.04, to)
  assert.ok(mixer.readVoice('LeakyPipe')?.level > .8)
})

test('two instruments woken between frames each get their first note once', t => {
  const { ctx, mixer, run } = desk(t)
  t.after(() => mixer.close())
  const s = { ...m.defaults, ...silent, audioPanFord: 80, audioPanFordNotes: 1, audioPanFordBars: 24,
    audioLeakyPipe: 70, audioLeakyPipeRate: 0 }
  run(1, s)
  const from = ctx.currentTime
  const begin = t.mock.method(mixer.lead, 'beginVoice')
  assert.equal(mixer.readVoice('LeakyPipe')?.level, 0)
  mixer.beginVoice('LeakyPipe')
  mixer.beginVoice('PanFord')
  mixer.beginVoice('PanFord')
  run(.04, s)
  assert.ok(mixer.readVoice('PanFord')?.points?.[0][1] > from, 'fresh bass')
  assert.ok(mixer.readVoice('LeakyPipe')?.level > .8, 'fresh drip')
  assert.deepEqual(begin.mock.calls.map(call => call.arguments[0]), ['LeakyPipe', 'PanFord'])
})

for (const change of ['cut', 'silence']) {
  test(`a queued note cannot outlive a ${change}, and the next press still plays`, t => {
    const { mixer, run } = desk(t)
    t.after(() => mixer.close())
    const from = { ...m.defaults, ...silent, audioLeakyPipe: 70, audioLeakyPipeRate: 0 }
    const to = change === 'cut' ? { ...from, audioLeakyPipePitch: 1163 } : from
    run(.08, from)
    mixer.beginVoice('LeakyPipe')
    if (change === 'cut') mixer.jump(from, to)
    else mixer.silence()
    run(.04, to)
    assert.equal(mixer.readVoice('LeakyPipe').level, 0)
    mixer.beginVoice('LeakyPipe')
    run(.04, to)
    assert.ok(mixer.readVoice('LeakyPipe').level > .8)
  })
}

test('a note requested after a cut waits through a volume edit on the old scene', t => {
  const { ctx, mixer, run } = desk(t)
  t.after(() => mixer.close())
  const from = { ...m.defaults, ...silent, audioLeakyPipe: 70, audioLeakyPipeRate: 0 }
  const to = { ...from, audioLeakyPipePitch: 1163 }
  run(.08, from)
  mixer.jump(from, to)
  mixer.beginVoice('LeakyPipe')
  mixer.updateScene({ ...from, audioLevel: 15 }, ctx.currentTime, undefined, undefined, true)
  assert.equal(mixer.readVoice('LeakyPipe').level, 0)
  run(.04, to)
  assert.ok(mixer.readVoice('LeakyPipe').level > .8)
})

test('PAN•FORD plays its first note at once in an A/B mix too', t => {
  const off = { ...m.defaults, ...silent, audioPanFordBars: 24, audioPanFordNotes: 1 }, on = { ...off, audioPanFord: 80 }
  for (const position of [undefined, .3, .7]) {
    const { ctx, mixer, run } = desk(t)
    let mix
    if (position !== undefined) {
      mix = new m.Crossfader({ index: 0, settings: off }, 1)
      mix.slot('B').settings = { ...off, audioRoar: off.audioRoar + 9 }
      mix.seek(position)
    }
    run(3, off, mix)
    if (mix) mix.active.settings = on
    const from = ctx.currentTime
    mixer.beginVoice('PanFord')
    run(1, on, mix)
    const at = mixer.readVoice('PanFord')?.points?.[0][1]
    assert.ok(at - from < .2, `first note after ${at - from} s with the fader at ${position}`)
  }
})

// With one note every 24 bars, a fresh note on either deck can only be Begin.
function panDesk(t) {
  const { ctx, mixer, run } = desk(t)
  const a = { ...m.defaults, ...silent, audioPanFord: 80, audioPanFordBars: 24, audioPanFordNotes: 1 }
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = { ...a, audioRoar: a.audioRoar + 9 }
  mix.seek(.3)
  run(3, a, mix)
  const from = ctx.currentTime
  const tick = () => run(.04, a, mix)
  function restarted() {
    // Read each deck separately, without using the midpoint to decide who played.
    if (mix.flipped) mix.swap()
    mix.clearSwitcher()
    delete mix.coverage
    const played = []
    for (const position of [0, 1]) {
      mix.seek(position)
      run(.04, a, mix)
      const at = mixer.readVoice('PanFord')?.points?.[0][1]
      assert.ok(Number.isFinite(at))
      if (at > from) played.push(mix.active)
    }
    return played
  }
  return { mix, mixer, tick, restarted }
}

for (const mode of ['hard Match', 'through', 'zones', 'Inset']) {
  test(`PAN•FORD Begin follows the edited deck in ${mode}`, t => {
    const { mix, mixer, tick, restarted } = panDesk(t)
    if (mode === 'hard Match') {
      mix.mode = 'Match'
      mix.shape.matchBlend = 0
      mix.seek(.5)
    } else {
      if (mode === 'Inset') {
        mix.switchTo({ name: 'Inset' })
        mix.holdBaseAudio = false
      } else mix.coverage = mode
      mix.seek(.7)
    }
    tick()
    const target = mix.active
    mixer.beginVoice('PanFord', target)
    tick()
    const played = restarted()
    assert.equal(played.length, 1)
    assert.ok(played[0] === target)
  })
}

test('PAN•FORD Begin keeps its original deck across a swap and a fader move', t => {
  const { mix, mixer, tick, restarted } = panDesk(t)
  const target = mix.active
  const audio = new m.FallsAudio(undefined, undefined, undefined, () => mix.active)
  audio.studio = mixer
  audio.beginVoice('PanFord')
  mix.swap()
  mix.seek(.1)
  assert.notEqual(mix.active, target)
  tick()
  const played = restarted()
  assert.equal(played.length, 1)
  assert.ok(played[0] === target)
})

test('PAN•FORD Begin never transfers a pending request to a replacement', t => {
  const { mix, mixer, tick, restarted } = panDesk(t)
  const old = mix.active
  mixer.beginVoice('PanFord', old)
  mix.choose('A', 2)
  mix.active.settings = { ...old.settings }
  tick()
  assert.equal(restarted().length, 0)
})

test('PAN•FORD Begin waits for the chosen scene instead of restarting its placeholder', t => {
  const { mix, mixer, tick, restarted } = panDesk(t)
  const original = mix.active
  const first = mixer.readVoice('PanFord').points[0][1]
  mix.choose('A', 2, true)
  const chosen = mix.active
  chosen.settings = { ...original.settings }
  mixer.beginVoice('PanFord', chosen)
  tick()
  assert.equal(mixer.readVoice('PanFord').points[0][1], first)
  mix.arrive(true)
  tick()
  const played = restarted()
  assert.equal(played.length, 1)
  assert.ok(played[0] === chosen)
})

test('bank meters follow the owning slot before a split and reject a waiting replacement', t => {
  const { mixer, run } = desk(t)
  const sound = { ...m.defaults, ...silent }
  const mix = new m.Crossfader({ index: 0, settings: sound }, 1)
  mix.slot('B').settings = sound
  mix.seek(.75)
  run(.08, sound, mix)
  const peaks = [.7, .4]
  mixer.instrument(mix.slot('B')).meterLevels = () => peaks
  const read = (side, contribution = false) => mixer.deckLevels(mix, side, contribution, 'Grains')
  assert.deepEqual(read('B'), peaks)
  assert.deepEqual(read('B', true), peaks)
  assert.deepEqual(read('A'), [0, 0])
  mix.swap()
  assert.deepEqual(read('A'), peaks)
  assert.deepEqual(read('B', true), [0, 0])
  const other = new m.Crossfader({ index: 0, settings: sound }, 1)
  assert.deepEqual(mixer.deckLevels(other, 'A', false, 'Grains'), [0, 0])
  mix.choose('A', 2, true)
  assert.deepEqual(read('A'), [0, 0])
  assert.deepEqual(read('A', true), [0, 0])
})

test('the first A/B split keeps a grain hold on its original deck', t => {
  const { mixer, run } = desk(t)
  const sound = { ...m.defaults, ...silent, audioTempo: 80 }
  const mix = new m.Crossfader({ index: 0, settings: sound }, 1)
  const a = mix.slot('A')
  mix.slot('B').settings = { ...sound, audioTempo: 146 }
  const tick = () => run(.08, sound, mix)
  tick()
  const physical = mixer.instrument(a)
  let releases = 0
  physical.holdGrain = () => () => { releases++ }
  const release = mixer.holdGrain(7, a)
  for (const position of [.2, .8]) {
    mix.seek(position)
    tick()
    assert.equal(mixer.instrument(a), physical)
    assert.equal(releases, 0)
  }
  release()
  release()
  assert.equal(releases, 1)
})

test('a source window owns notes, tail and grain holds on either side of the audio midpoint', t => {
  const { mixer, run } = desk(t)
  const sound = { ...m.defaults, ...silent, audioTempo: 80 }
  const mix = new m.Crossfader({ index: 0, settings: sound }, 1)
  const a = mix.slot('A'), b = mix.slot('B')
  b.settings = { ...sound, audioTempo: 146 }
  mix.seek(.2)
  const tick = () => run(.08, sound, mix)
  tick()
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  const onA = audio.forSlot(a), onB = audio.forSlot(b)
  assert.equal(onB, audio.forSlot(b), 'callbacks survive a settings refresh')
  const calls = []
  for (const [name, deck] of [['A', mixer.instrument(a)], ['B', mixer.instrument(b)]]) {
    deck.playVoice = (_id, note) => calls.push([name, note])
    deck.clearTail = () => calls.push([name, 'clear'])
    deck.holdGrain = pitch => {
      calls.push([name, pitch])
      return () => calls.push([name, 'stop'])
    }
    deck.grainMeter = () => name
    deck.readField = () => name + '-field'
    deck.insert = id => ({
      scope: name + id, hole: name + '-hole', gate: name + id + '-gate', vent: name + id + '-vent',
      warmth: name + id + '-warmth', converter: name + id + '-converter',
    })
    deck.tapMeter = () => name
    deck.tapeMeter = id => name + id
    deck.meterLevels = () => name === 'A' ? [.8, .7] : [.2, .3]
  }
  const meters = (rack, deck) => {
    assert.equal(rack.readField(), deck && deck + '-field')
    for (const id of ['gate', 'vent', 'warmth'])
      assert.equal(rack[id]('Field'), deck && deck + 'Field-' + id, id)
    assert.equal(rack.insert('Field')?.converter, deck && deck + 'Field-converter')
  }
  meters(onA, 'A')
  meters(onB, 'B')
  onB.playVoice('PanFord', 52, .8)
  onB.clearTail()
  const upA = onA.holdGrain(0), upB = onB.holdGrain(7)
  mix.seek(.8)
  tick()
  meters(onA, 'A')
  meters(onB, 'B')
  mix.swap()
  tick()
  meters(audio.forSlot(mix.slot('A')), 'B')
  meters(audio.forSlot(mix.slot('B')), 'A')
  onA.playVoice('PanFord', 53, .8)
  assert.equal(onB.grainMeter(), 'B')
  assert.equal(onA.insert('Grains').scope, 'AGrains')
  assert.equal(onB.hole('Grains'), 'B-hole')
  assert.equal(onB.tapMeter(), 'B')
  assert.equal(onA.tapeMeter('TapeB'), 'ATapeB')
  assert.ok(!('ping' in onA) && !('ping' in onB))
  assert.deepEqual(onA.meterLevels('Grains'), [.8, .7])
  assert.deepEqual(onB.meterLevels('Grains'), [.2, .3])
  upA()
  mix.choose('A', 2, true) // physical B, old scene visible until arrival
  assert.deepEqual(audio.deckLevels(mix, 'A', false, 'Grains'), [0, 0])
  assert.deepEqual(audio.deckLevels(mix, 'A', true, 'Grains'), [0, 0])
  assert.deepEqual(audio.deckLevels(mix, 'B', false, 'Grains'), [.8, .7])
  const next = audio.forSlot(mix.slot('A'))
  next.playVoice('PanFord', 54, .8)
  next.clearTail()
  onB.playVoice('PanFord', 55, .8)
  assert.equal(next.holdGrain(12), undefined)
  assert.equal(next.insert('Grains'), undefined, 'no audition on the waiting scene')
  assert.equal(onB.insert('Grains'), undefined, 'the old rack has lost access too')
  meters(next)
  meters(onB)
  meters(onA, 'A')
  tick()
  upA()
  upB()
  assert.deepEqual(calls, [['B', 52], ['B', 'clear'], ['A', 0], ['B', 7],
    ['A', 53], ['A', 'stop'], ['B', 'stop']])
})

test('each score follower reads its own played tempo across a swap and a midpoint crossing', t => {
  const { mixer, run } = desk(t)
  const slow = { ...m.defaults, ...silent, audioTempo: 72, mist: 0, routes: { mist: 16 },
    chainLanes: { mist: 22 }, routeAmounts: { mist: { 16: .5 } } }
  const fast = { ...slow, audioTempo: 144 }
  const mix = new m.Crossfader({ index: 0, settings: slow }, 1)
  const a = mix.slot('A'), b = mix.slot('B')
  b.settings = fast
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  for (const position of [.25, .75, .5]) {
    mix.seek(position)
    run(2, slow, mix)
    const left = audio.forSlot(a).readTick(), right = audio.forSlot(b).readTick()
    assert.ok(left > 0 && right > left * 1.7, 'the studio clocks run at different tempos')
    for (const [scene, expected] of [[slow, left], [fast, right]]) {
      const frame = m.carryFeedback(scene, { ...scene })
      let read
      m.modulate(frame, 2, { value: 0, readTick(surface) { read = audio.readTick(surface); return read } })
      assert.equal(read, expected)
    }
    assert.equal(audio.readTick(), position > .5 ? right : left)
  }
  mix.swap()
  run(.08, slow, mix)
  assert.equal(audio.readTick(fast), audio.forSlot(mix.slot('A')).readTick())
  assert.equal(audio.readTick(slow), audio.forSlot(mix.slot('B')).readTick())
})

test('score history keeps both played clocks across a tempo edit and anchors a catch-up frame once', t => {
  const { ctx, mixer, run } = desk(t)
  const first = { ...m.defaults, ...silent, audioTempo: 100 }
  const mix = new m.Crossfader({ index: 0, settings: first }, 1)
  const a = mix.slot('A'), b = mix.slot('B')
  b.settings = { ...first, audioTempo: 150 }
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  mix.seek(.25)
  run(1.08, first, mix)
  // The faster deck has queued a pair at the old tempo. Read that pair
  // while it plays, then look it up again once the slower tempo is audible.
  b.settings = { ...b.settings, audioTempo: 75 }
  run(.2, first, mix)
  const then = ctx.currentTime
  const beforeA = audio.forSlot(a).readTick(), beforeB = audio.forSlot(b).readTick()
  assert.ok(beforeB > beforeA && beforeA > 0)
  mix.seek(.75)
  mix.swap()
  run(.32, first, mix)
  const ago = ctx.currentTime - then
  const left = audio.readPulse(a.settings), right = audio.readPulse(b.settings)
  assert.equal(left(ago), beforeA)
  assert.equal(right(ago), beforeB)
  assert.equal(audio.readPulse()(ago), beforeB, 'the unscoped reader follows the new lead')
  const now = audio.readTick(b.settings)
  assert.equal(right(0), now)
  assert.ok(Math.abs(now - right(.04) - .04 * b.settings.audioTempo / 15) < 1e-8, 'the new tempo is playing')
  assert.ok(now - beforeB > ago * b.settings.audioTempo / 15 + .1, 'the old beats ran faster than the final tempo')
  assert.equal(right(3), undefined, 'outside the retained history')
  run(.04, first, mix)
  assert.ok(audio.readTick(b.settings) > now)
  assert.equal(right(0), now, 'the same reader does not drift as time advances')
  ctx.state = 'suspended'
  assert.equal(audio.readPulse(a.settings), undefined)
  ctx.state = 'running'
  mixer.silence()
  assert.equal(audio.readPulse(b.settings), undefined)
})

test('a scene is heard at its own pace beside another one, and the arriving one of a tour as it is seen', t => {
  const a = { ...m.defaults, ...silent }, b = { ...a, audioRoar: a.audioRoar + 9 }, asked = new Map()
  const { mixer, run } = desk(t, (base, _other, beside) => { asked.set(base, beside); return undefined })
  const mix = new m.Crossfader({ index: 0, settings: a }, 1)
  mix.slot('B').settings = b
  mix.seek(.4)
  run(.1, a, mix)
  assert.deepEqual([asked.get(a), asked.get(b)], [true, true])
  mixer.cancelTransition()
  run(1, a)
  asked.clear()
  mixer.transition(a, { settings: a, target: b, mode: 'Soft morph', progress: .4, incoming: false, complete: false, swap: false })
  run(.1, a)
  assert.deepEqual([asked.get(a), asked.get(b)], [true, false])
})

for (const skipped of [false, true]) {
  test(`a Fade keeps the last mapped level after the picture leaves, skipped first half: ${skipped}`, t => {
    const from = { ...m.defaults, ...silent, audioLevel: 60 }
    const to = { ...from, audioRoar: from.audioRoar + 5 }
    const { mixer, run } = desk(t, base => ({
      settings: { ...base, audioLevel: 0 }, distance: 8, time: 0,
    }))
    const gain = wire()
    mixer.output.gain = gain
    run(.1, from)
    mixer.levels.adjust(12)
    const frame = { target: to, mode: 'Fade', complete: false }
    run(.1, { ...from, audioLevel: 0 })
    if (!skipped) {
      mixer.transition(from, { ...frame, progress: .4, incoming: false })
      run(.1, { ...from, audioLevel: 0 })
    }
    assert.equal(gain.rests, 0)
    mixer.transition(from, { ...frame, progress: .6, incoming: true })
    run(.1, { ...to, audioLevel: 0 })
    assert.equal(gain.rests, 0, 'the outgoing stage is gone but its old slider is still at 60%')
  })
}

test('a brief Match plays the selected scene at its own mapped level while the picture still shows A', t => {
  const a = { ...m.defaults, ...silent, audioLevel: 60 }
  const b = { ...a, audioRoar: a.audioRoar + 5 }
  const { mixer, run } = desk(t, base => ({
    settings: { ...base, audioLevel: base === a ? 0 : 40 }, distance: 8, time: 0,
  }))
  const gain = wire()
  mixer.output.gain = gain
  run(.1, a)
  mixer.levels.adjust(0)
  mixer.strained = () => true
  mixer.transition(a, { target: b, mode: 'Match', progress: .7, incoming: true, complete: false })
  run(.3, { ...a, audioLevel: 0 })
  assert.equal(gain.rests * mixer.levels.master, 40)
})

test('hiding a blend cannot unmute its silent deck or undo a more recent mute', t => {
  for (const muted of [false, true]) {
    const a = { ...m.defaults, ...silent, audioLevel: 60 }
    const b = { ...a, audioRoar: a.audioRoar + 5 }
    const { ctx, mixer, run } = desk(t, base => ({
      settings: { ...base, audioLevel: base === a || muted ? 40 : 0 }, distance: 8, time: 0,
    }))
    const gain = wire()
    mixer.output.gain = gain
    run(.1, a)
    mixer.levels.adjust(12)
    mixer.transition(a, { target: b, mode: 'Soft morph', progress: .7, incoming: true, complete: false })
    run(.1, a)
    assert.ok(gain.rests > 0)
    if (muted) mixer.levels.adjust(0)
    ctx.currentTime += .6
    mixer.settleBlend()
    assert.equal(gain.rests * mixer.levels.trims[mixer.active].gain.value, 0)
  }
})

test('the room view follows the physical deck through the midpoint, swap and replacement', t => {
  const first = { ...m.defaults, ...silent, audioArea: 100, airTemp: 2 }
  const second = { ...first, airTemp: 30 }
  const areas = new Map([[first, m.areaResponse(first)], [second, m.areaResponse(second)]])
  const { mixer, run } = desk(t, settings => ({ settings, area: areas.get(settings), time: 1, distance: 8 }))
  const mix = new m.Crossfader({ index: 0, settings: first }, 1)
  mix.slot('B').settings = second
  const audio = new m.FallsAudio()
  audio.studio = mixer
  audio.enabled = true
  const a = audio.forSlot(mix.slot('A')), b = audio.forSlot(mix.slot('B'))
  for (const position of [.25, .75]) {
    mix.seek(position)
    run(.08, first, mix)
    assert.equal(a.area, areas.get(first))
    assert.equal(b.area, areas.get(second))
  }
  mix.swap()
  areas.set(second, m.areaResponse({ ...second, airTemp: 10 }))
  run(.08, first, mix)
  assert.equal(audio.forSlot(mix.slot('A')).area, areas.get(second))
  assert.equal(b.area, areas.get(second), 'the same instrument sees the new survey')
  mix.choose('A', 2, true)
  assert.equal(b.area, undefined, 'a retired slot no longer owns an acoustic response')
  assert.equal(audio.forSlot(mix.slot('A')).area, undefined)
  assert.equal(a.area, areas.get(first))
  mixer.silence()
  assert.equal(a.area, undefined)
})

test('Strata comes back on the bar even when its fall still waits', () => {
  const fader = wire(), entry = new BarEntry(fader, undefined, .035, (_, now) => now + .1)
  entry.update(1, 0, 1)
  entry.update(0, 0, 2)
  entry.update(1, 1, 2.02)
  entry.downbeat(2.05)
  assert.equal(fader.rests, 1)
  entry.pause(2.04)
  assert.equal(fader.rests, 0)
})

test('a scene reads its levels with the analysers of one that has gone', () => {
  const made = [], cord = () => ({ connect() {}, disconnect() {} })
  const ctx = {
    sampleRate: 48000, createChannelSplitter: cord,
    createAnalyser: () => { const meter = {}; made.push(meter); return meter },
  }
  const first = stereoAnalysers(ctx, cord()), second = stereoAnalysers(ctx, cord(), 0.16)
  assert.equal(new Set([...first.meters, ...second.meters]).size, 4, 'nobody shares one that is in use')
  second.disconnect()
  second.disconnect()
  const third = stereoAnalysers(ctx, cord()), fourth = stereoAnalysers(ctx, cord())
  assert.equal(new Set([...first.meters, ...third.meters, ...fourth.meters]).size, 6)
  assert.ok(third.meters.every(meter => meter.fftSize === 2048))
  assert.equal(made.length, 6)
})

test('displays share one stereo scan per audio block and bad readings cannot poison the next block', () => {
  let reads = 0, right = -.75
  const tap = { connect() {}, disconnect() {} }
  const ctx = {
    sampleRate: 48000, currentTime: 0,
    createChannelSplitter: () => tap,
    createAnalyser: () => ({
      getFloatTimeDomainData(data) { data.fill(++reads % 2 ? .25 : right) },
    }),
  }
  const reader = m.peakReader(ctx, tap)
  for (let i = 0; i < 100; i++) assert.deepEqual(reader.peaks(), [.25, .75])
  assert.equal(reads, 2)
  ctx.currentTime += 128 / ctx.sampleRate
  right = NaN
  assert.deepEqual(reader.peaks(), [.25, 0])
  ctx.currentTime += 128 / ctx.sampleRate
  right = -.5
  assert.deepEqual(reader.peaks(), [.25, .5])
  assert.equal(reads, 6)
  reader.disconnect()
})

test('a tap shares stereo samples and one transform across meters and plot widths until the next block', t => {
  let reads = 0, level = .5, ear = 0
  const tap = { connect() {}, disconnect() {} }
  const ctx = {
    sampleRate: 48000, currentTime: 0, createChannelSplitter: () => tap,
    createAnalyser() {
      const gain = ear++ ? -.5 : 1
      return { getFloatTimeDomainData(data) {
        reads++
        for (let i = 0; i < data.length; i++) data[i] = level * gain * Math.cos(2 * Math.PI * i / 64)
      } }
    },
  }
  const reader = m.peakReader(ctx, tap)
  const small = new Float32Array(64), large = new Float32Array(512)
  const db = t.mock.method(Math, 'log10')
  reader.spectrum(small)
  const calls = db.mock.callCount()
  assert.ok(calls > 0)
  assert.deepEqual(reader.peaks(), [.5, .25])
  assert.equal(reader.image().correlation, -1)
  reader.spectrum(large)
  assert.equal(Math.max(...large), Math.max(...small))
  assert.equal(db.mock.callCount(), calls, 'changing the width only regroups existing lines')
  assert.equal(reads, 2)

  ctx.currentTime += 128 / ctx.sampleRate
  level = .25
  assert.deepEqual(reader.peaks(), [.25, .125])
  reader.spectrum(large)
  assert.ok(Math.max(...large) < Math.max(...small))
  assert.equal(reader.image().peakR, .125)
  assert.equal(reads, 4)
  reader.disconnect()
})

test('the shared FFT keeps complex phase across display and room blocks', () => {
  for (const size of [32, 2048, 8192]) {
    const transform = m.fourier(size)
    const re = new Float64Array(size), im = new Float64Array(size)
    const a = size / 4 + 3, b = size / 2 + 1
    re[a] = .5
    im[b] = -.25
    transform(re, im)
    // Each delayed impulse rotates once per sample of delay across the bins.
    for (let k = 0; k < size; k++) {
      const x = 2 * Math.PI * (k * a % size) / size
      const y = 2 * Math.PI * (k * b % size) / size
      assert.ok(Math.abs(re[k] - (.5 * Math.cos(x) - .25 * Math.sin(y))) < 1e-12)
      assert.ok(Math.abs(im[k] + (.5 * Math.sin(x) + .25 * Math.cos(y))) < 1e-12)
    }
    // Room convolution runs the same plan with the buffers swapped to invert it.
    transform(im, re)
    for (let i = 0; i < size; i++) {
      assert.ok(Math.abs(re[i] / size - (i === a ? .5 : 0)) < 1e-12)
      assert.ok(Math.abs(im[i] / size - (i === b ? -.25 : 0)) < 1e-12)
    }
  }
})

test('standalone EQ plots can refill the same sample buffers between transforms', () => {
  const read = m.stereoSpectrum(48000, 2048)
  const samples = new Float32Array(2048), bins = new Float32Array(64)
  samples[1024] = 1
  read(samples, samples, bins)
  assert.ok(Math.max(...bins) > 0)
  samples.fill(0)
  read(samples, samples, bins)
  assert.equal(Math.max(...bins), 0)
})

test('EQ frequency boundaries match the stereo reference across rates and display sizes', () => {
  for (const sampleRate of [16000, 32000, 44100, 48000, 96000]) {
    let ear = 0
    const tap = { connect() {}, disconnect() {} }
    // Bin-centred cosines under a periodic Blackman have just two neighbours
    // per side. Compute the expected line heights without calling the FFT.
    const sample = (i, side) => {
      const distance = Math.abs(i - (side ? 24 : 8))
      const gain = [1, .25 / .42, .04 / .42][distance] ?? 0
      return 20 * Math.log10(gain * (side ? .25 : .5))
    }
    const ctx = {
      currentTime: 0, sampleRate, createChannelSplitter: () => tap,
      createAnalyser() {
        const side = ear++
        return {
          getFloatTimeDomainData(data) {
            for (let i = 0; i < data.length; i++)
              data[i] = (side ? .25 : .5) * Math.cos(2 * Math.PI * i * (side ? 24 : 8) / data.length)
          },
        }
      },
    }
    const reader = m.peakReader(ctx, tap)
    const size = 2 ** Math.ceil(Math.log2(Math.round(sampleRate * 2048 / 48000)))
    for (const length of [80, 512, 512, 0, 80]) {
      const bins = new Float32Array(length).fill(1)
      reader.spectrum(bins)
      const edge = i => Math.round(size / sampleRate * 20 * 1000 ** (i / length))
      for (let i = 0; i < length; i++) {
        const first = Math.max(1, edge(i)), end = Math.min(size / 2, Math.max(first + 1, edge(i + 1)))
        let peak = -Infinity
        for (let j = first; j < end; j++) peak = Math.max(peak, sample(j, 0), sample(j, 1))
        const expected = Math.max(0, Math.min(1, 1 + peak / 96))
        assert.ok(Math.abs(bins[i] - expected) < 1e-5, [sampleRate, length, i, bins[i], expected].join(' '))
      }
    }
    reader.disconnect()
  }
})

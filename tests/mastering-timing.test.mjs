import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deferred } from './deferred.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['equalizer', 'audio-timing', 'converter-kernel', 'insert-design', 'insert', 'insert-path',
      'audiowarmer-processor', 'audiowarmer-catalog', 'riptide-processor', 'riptide-design', 'fumarole-processor', 'fumarole-design']
      .map(name => `export * from './src/sim/${name}'`).join('\n') +
      "\nexport { onAudioKernelFailure } from '@waterfallsim/sdk/audio/kernel'",
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', minify: true,
})
const { createEqualizer, eqPlan, inputEQDefaults, outputEQDefaults, mixTiming, rackSeconds, deviceKeys, immediate, delayBank, localPatch, channelIds, converterDelay, createInsert, insertPath, onAudioKernelFailure,
  makeWarmth, audiowarmer, makeRiptide, riptide, makeVents, fumarole } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('all strips reserve the active EQ kernel exactly once and release it on bypass or removal', () => {
  for (const id of channelIds) {
    const stage = id === 'TapeA' || id === 'TapeB' ? 'returns' : 'sources'
    const patch = localPatch(id, { audioEqEngine: 4 })
    for (const [rate, frames] of [[16000, 8192], [44100, 8192], [48000, 8192], [96000, 16384], [192000, 32768]]) {
      assert.equal(mixTiming(patch, immediate, rate)[stage], frames / rate, id)
    }
    for (const change of [{ audioEqMix: 0 }, { audioEqBypass: 1 }, { audioEqEngine: 1 }, { audioEqEngine: 0 }])
      assert.equal(mixTiming({ ...patch, ...localPatch(id, change) }), immediate, id)
    assert.equal(mixTiming({ ...patch, effectChains: { [id]: [] } }), immediate, id)
    const doubled = localPatch(id, { audioEqEngine: 1, audioEqOversample: 1 })
    assert.equal(mixTiming(doubled)[stage], 64 / 48000, id)
  }
  assert.equal(mixTiming({ audioEqEngine: 4 }), immediate, 'shared Master is downstream')
})

test('series waits add, parallel waits take a maximum and a retiring deck sets the floor', () => {
  const score = {
    ...localPatch('Falls', {
      audioEqEngine: 3, audioGlueMix: 100, audioGlueLookahead: 2,
      audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000, audioConverterClock: 0,
    }),
    ...localPatch('Drone', { audioEqEngine: 2 }),
    ...localPatch('TapeA', { audioEqEngine: 4 }),
    ...localPatch('TapeB', { audioEqEngine: 3 }),
    effectChains: { Falls: ['EQ', 'Glue', 'Converter'] },
  }
  const rate = 44100
  const timing = mixTiming(score, immediate, rate)
  assert.equal(Math.round(timing.sources * rate), 4096 + 441 + converterDelay(rate))
  assert.equal(timing.returns, 8192 / rate)
  assert.equal(mixTiming({}, timing, rate), timing)
  assert.deepEqual(mixTiming(score, immediate, rate, false), { sources: 4096 / rate, returns: 8192 / rate })
})

test('mastering, converter bank and both valve stages add their waits only once', () => {
  for (const [rate, delayed] of [[44100, 402], [48000, 436]]) {
    for (const bank of [0, 1]) for (const clock of [0, 1]) for (const valve of [0, 1, 2]) {
      const wait = !clock && (!bank || rate > 44100) ? delayed : 0
      const converter = wait + (valve ? 128 : 0)
      for (const id of ['Falls', 'TapeB', 'Master']) {
        const keys = deviceKeys(id)
        const frame = localPatch(id, {
          audioEqEngine: 4, audioEqMix: 100, audioEqBypass: 0,
          audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000,
          audioConverterBank: bank, audioConverterClock: clock, audioConverterWideHz: 44100,
          audioConverterValve: valve,
        })
        const chain = ['EQ', 'Converter']
        const timing = (s, available = true) => Math.round(rackSeconds(s, keys, chain, rate, available) * rate)
        assert.equal(timing(frame), 8192 + converter, [id, rate, bank, clock, valve].join('/'))
        assert.equal(timing(frame, false), 8192)
        assert.equal(timing({ ...frame, [keys.audioConverterBypass]: 1 }), 8192)
        assert.equal(timing({ ...frame, [keys.audioEqBypass]: 1 }), converter)
        const stage = mixTiming({ ...frame, effectChains: { [id]: chain } }, immediate, rate)
        assert.equal(Math.round(stage.sources * rate), id === 'Falls' ? 8192 + converter : 0)
        assert.equal(Math.round(stage.returns * rate), id === 'TapeB' ? 8192 + converter : 0)
      }
    }
  }
})

// A small control-thread model. It checks actual tap requests, rack timing
// and scheduled crossfades without interpreting audio samples in JavaScript.
function graph(rate) {
  const delays = [], ramps = [], fades = [], markers = new Set()
  const param = () => ({
    value: 1, setValueAtTime() {},
    setTargetAtTime(value, at) { fades.push({ param: this, value, at }) },
    cancelScheduledValues(at) {
      for (let i = fades.length - 1; i >= 0; i--)
        if (fades[i].param === this && fades[i].at >= at) fades.splice(i, 1)
      for (let i = ramps.length - 1; i >= 0; i--)
        if (ramps[i].param === this && ramps[i].at >= at) ramps.splice(i, 1)
    },
    linearRampToValueAtTime(value, at) { ramps.push({ param: this, value, at }) },
  })
  const node = () => ({
    context: ctx, connect(target) { return target },
    disconnect(target) { if (!target) this.disconnected = true },
  })
  const ctx = {
    sampleRate: rate, currentTime: 0, state: 'running',
    createGain: () => ({ ...node(), gain: param() }),
    createDelay(capacity) {
      const line = { ...node(), delayTime: param(), capacity }
      delays.push(line)
      return line
    },
    createBuffer: (_, frames) => ({ getChannelData: () => new Float32Array(frames) }),
    createConvolver: node,
    createConstantSource: () => ({
      ...node(), offset: param(), start() {},
      stop(at = ctx.currentTime) { this.at = at; markers.add(this) },
    }),
  }
  function advance(time) {
    ctx.currentTime = time
    for (const marker of markers) {
      if (marker.at > time) continue
      markers.delete(marker)
      marker.onended?.()
    }
  }
  ctx.destination = node()
  return { ctx, delays, ramps, fades, node, param, advance }
}

test('Stereo skips the dormant EQ lane and reads its latest edits when splitting a reused frame', () => {
  for (const [bus, defaults] of [['audio', outputEQDefaults], ['chain', inputEQDefaults]]) {
    const { ctx, node, param, advance } = graph(48000)
    const filters = []
    ctx.createChannelSplitter = ctx.createChannelMerger = node
    ctx.createBiquadFilter = () => {
      const stage = { ...node(), gain: param(), frequency: param(), Q: param() }
      filters.push(stage)
      return stage
    }
    let reads = 0, hz = 750
    const eq = createEqualizer(ctx, bus)
    const frame = { ...defaults, get [bus + 'EqSideCHz']() { reads++; return hz } }
    eq.update(frame)
    advance(1)
    frame[bus + 'EqSideCGain'] = 4
    hz = 1520
    eq.update(frame)
    assert.equal(reads, 0)
    assert.equal(filters.length, 0)
    frame[bus + 'EqMode'] = 2
    eq.update(frame)
    assert.equal(filters.length, 1)
    assert.equal(filters[0].frequency.value, hz)
    assert.equal(filters[0].gain.value, 4)
    eq.disconnect()
  }
})

test('filter solo keeps movement in its authored slot and the delay of a hidden spectral band', () => {
  const frame = { ...outputEQDefaults, audioEqMode: 1, audioEqCRange: 3, audioEqCSpectral: 1,
    audioEqSideDRange: -5, audioEqSideDThreshold: -22, audioEqSideDHz: 930 }
  const full = eqPlan('audio', frame)
  const isolated = eqPlan('audio', frame, { lane: 1, filters: [3] })
  assert.equal(full.spectral, true)
  assert.equal(isolated.spectral, true)
  assert.deepEqual(isolated.lanes[0].spectral, [])
  assert.deepEqual(isolated.lanes[1].moving, full.lanes[1].moving)
  assert.equal(isolated.lanes[1].moving[0].id, 'SideD')
  frame.audioEqCRange = 0
  assert.equal(eqPlan('audio', frame).spectral, false)
  assert.equal(full.lanes[0].spectral[0].range, 3)
})

test('long alignment taps finish filling before their fade, including a shorter residual', () => {
  const { ctx, delays, ramps, node } = graph(44100)
  const bank = delayBank(node())
  bank.move(0)
  ctx.currentTime = 1
  const stage = 8192 / ctx.sampleRate
  bank.move(stage)
  assert.ok(delays[0].capacity >= stage)
  assert.equal(delays[0].delayTime.value, stage)
  assert.ok(ramps.find(p => p.value === 1).at >= 1 + stage)
  ctx.currentTime = 2
  ramps.length = 0
  bank.move(.01, stage)
  assert.ok(ramps.find(p => p.value === 1).at >= 2 + stage)
  bank.close()
})

test('reversing a future delay crossfade preserves the first ramp up to the edit', t => {
  const original = globalThis.AudioParam
  globalThis.AudioParam = class {}
  t.after(() => {
    if (original) globalThis.AudioParam = original
    else delete globalThis.AudioParam
  })
  for (const fraction of [0, .5, 1]) {
    const { ctx, node, ramps } = graph(48000)
    const bank = delayBank(node())
    bank.move(0)
    ctx.currentTime = 1
    bank.move(.01)
    const end = ramps[0].at
    // Before the old ramp, halfway through, then at its exact endpoint.
    ctx.currentTime = end - .1 - (fraction ? (1 - fraction) * .008 : .012)
    const at = ctx.currentTime + .1
    bank.move(0)
    const interrupted = ramps.filter(r => r.at === at).map(r => +r.value.toFixed(6))
    assert.deepEqual(interrupted, fraction ? [1 - fraction, fraction] : [])
    assert.deepEqual(ramps.filter(r => r.at > at).map(r => r.value), fraction ? [1, 0] : [])
    bank.close()
  }
})

test('alignment retires unused delay taps after interrupted fades and keeps one path at zero', () => {
  const { ctx, delays, node, advance } = graph(48000)
  const connected = new Set()
  const source = {
    ...node(),
    connect(next) { connected.add(next); return next },
    disconnect(next) { assert.ok(connected.delete(next)) },
  }
  const bank = delayBank(source)
  assert.deepEqual([...connected], [bank.output])
  const live = () => delays.filter(line => !line.disconnected).map(line => line.delayTime.value)
  bank.move(.04)
  advance(1)
  bank.move(.08)
  advance(1.02)
  bank.move(.12)
  advance(1.1)
  assert.deepEqual(live(), [.04, .08, .12], 'a canceled deadline must not prune the new tap')
  advance(1.2)
  assert.deepEqual(live(), [.12])
  for (const wait of [0, .025, .04, .05, 0]) {
    bank.move(wait)
    const direct = wait ? undefined : [...connected].find(tap => tap.gain)
    advance(ctx.currentTime + .2)
    assert.deepEqual(live(), wait ? [wait] : [])
    assert.equal(connected.size, 1)
    if (!wait) assert.ok(direct && connected.has(direct), 'keep the tap that just faded in')
  }
  bank.move(.12)
  bank.close()
  advance(5)
  assert.deepEqual(live(), [])
  assert.equal(connected.size, 0)
})

test('a warming rack follows a shorter sibling deadline through updates and alignment alone', () => {
  for (const alignOnly of [false, true]) {
    const { ctx, node, advance, ramps } = graph(48000)
    const rack = createInsert('Falls', node(), ctx.destination)
    const max = { ...localPatch('Falls', { audioEqEngine: 4 }), effectChains: { Falls: ['EQ'] } }
    const off = { ...max, ...localPatch('Falls', { audioEqBypass: 1 }) }
    const stage = 8192 / ctx.sampleRate
    rack.update(max, stage)
    advance(.24)
    rack.update(off, stage)
    assert.ok(ramps.some(p => p.at > .4))
    advance(.26)
    if (alignOnly) rack.align(0)
    else rack.update(off, 0)
    assert.equal(rack.seconds, 0)
    assert.deepEqual(ramps.map(p => p.value), [0, 1])
    assert.ok(ramps.every(p => Math.abs(p.at - .28) < 1e-8))
    advance(.5)
    rack.close()
  }
})

test('reversing one strip during a stage change preserves its original handoff and only the latest edit', () => {
  for (const revert of [false, true]) {
    const { ctx, node, advance, ramps } = graph(48000)
    const rack = createInsert('Drone', node(), ctx.destination)
    const max = { ...localPatch('Drone', { audioEqEngine: 4 }), effectChains: { Drone: ['EQ'] } }
    const off = { ...max, ...localPatch('Drone', { audioEqBypass: 1 }) }
    const stage = 8192 / ctx.sampleRate
    rack.update(off, 0)
    advance(.24)
    rack.update(max, stage)
    advance(.34)
    rack.update(off, stage) // A sibling still needs Max.
    if (revert) rack.update(max, stage)
    assert.deepEqual(ramps.map(p => p.value), [0, 1])
    assert.ok(ramps.every(p => Math.abs(p.at - (.24 + stage + .016)) < 1e-8))
    advance(.44)
    // No more UI updates. The queued bypass should replace Max with a
    // compensation tap, unless the last edit kept the existing Max.
    assert.deepEqual(ramps.slice(2).map(p => p.value), revert ? [] : [0, 1])
    assert.ok(ramps.slice(2).every(p => p.at > .44 + stage))
    assert.equal(rack.seconds, stage)
    rack.close()
  }
})

test('a replacement cancels an earlier residual tap when the shared delay changes back', () => {
  for (const order of [['EQ'], ['EQ', 'Glue']]) for (const alignOnly of [false, true]) {
    const { ctx, node, advance, ramps, delays } = graph(48000)
    const rack = createInsert('Drone', node(), ctx.destination)
    const frame = engine => ({ ...localPatch('Drone', { audioEqEngine: engine }), effectChains: { Drone: order } })
    const stage = 8192 / ctx.sampleRate
    rack.update(frame(0), stage)
    advance(.24)
    rack.update(frame(0), stage / 2) // A sibling changes Max to High.
    const pending = delays.find(line => line.delayTime.value === stage / 2)
    assert.ok(pending && ramps.some(p => p.at < .35))
    if (alignOnly) {
      advance(.28)
      rack.update(frame(3), stage / 2)
      advance(.30)
      rack.align(stage)
    } else {
      advance(.30)
      rack.update(frame(4), stage)
    }
    assert.deepEqual(ramps.map(p => p.value), [0, 1])
    assert.ok(ramps.every(p => Math.abs(p.at - (.30 + stage + .016)) < 1e-8))
    assert.equal(pending.disconnected, true, 'old half-length tap must be revoked')
    assert.equal(rack.seconds, stage)
    rack.close()
  }
})

test('an empty return leaves its direct feed out of the graph until an insert can use it', async t => {
  const { ctx, node, advance } = graph(48000)
  const input = node(), source = node()
  let joined = 0, dropped = 0, target
  input.connect = direct => {
    direct.connect = next => {
      assert.equal(target, undefined, 'no duplicate parallel feed')
      target = next
      joined++
      return next
    }
    direct.disconnect = next => {
      if (next) assert.equal(next, target)
      target = undefined
      dropped++
    }
    return direct
  }
  const path = insertPath('TapeA', [], source, ctx.destination, undefined, input)
  t.after(() => path.close())
  const loading = deferred()
  const effect = { ready: loading.promise, processing: false }
  const update = (unit, parallel = true) => path.update({}, 0, true, parallel, undefined, 1, unit)
  for (let i = 0; i < 180; i++) {
    advance(i / 30)
    update()
  }
  update(effect)
  assert.equal(joined, 0, 'a held send and a loading device need no dry wire')
  effect.processing = true
  loading.resolve()
  await loading.promise
  assert.equal(joined, 1, 'the last insert can start between mixer frames')
  update(effect, false)
  advance(6.1)
  update(effect)
  advance(7)
  update(effect)
  assert.deepEqual([joined, dropped], [1, 0], 'quick reversals keep the feed')
  update()
  advance(7.05)
  update()
  assert.equal(dropped, 0, 'finish the fade first')
  advance(8)
  update()
  assert.deepEqual([joined, dropped], [1, 1], 'unplug after removing the last effect')
  update(effect)
  assert.deepEqual([joined, dropped], [2, 1], 'reopen on the same rack')
})

test('a flat linear EQ reserves delay without admitting dry sound on a parallel return', () => {
  const { ctx, node } = graph(48000)
  const rack = createInsert('TapeA', node(), ctx.destination, undefined, node())
  const max = { ...localPatch('TapeA', { audioEqEngine: 4 }), effectChains: { TapeA: ['EQ'] } }
  rack.update(max, 8192 / ctx.sampleRate, true, true)
  assert.equal(rack.processing, false)
  assert.equal(rack.seconds, 8192 / ctx.sampleRate)
  rack.update({ ...max, ...localPatch('TapeA', { audioEqBypass: 1 }) }, 0, true, true)
  assert.equal(rack.seconds, 0)
  rack.close()
})

function workletStub(node, param) {
  return class {
    constructor() {
      Object.assign(this, node(), { parameters: { get: param }, port: {
        postMessage(data) { if (data === 'prepare') this.onmessage({ data: 'prepared' }) }, close() {},
      } })
    }
  }
}

test('a return retired during Tape startup stops the processor before closing its port', async t => {
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  for (const remove of [true, false]) {
    const { ctx, node, param } = graph(48000)
    ctx.audioWorklet = { async addModule() {} }
    const preparing = deferred()
    const messages = []
    globalThis.AudioWorkletNode = class extends workletStub(node, param) {
      constructor() {
        super()
        this.port.postMessage = data => {
          messages.push(data)
          if (data === 'prepare') preparing.resolve(this.port)
        }
        this.port.close = () => messages.push('port closed')
      }
    }
    const path = insertPath('TapeA', ['Tape'], node(), ctx.destination, undefined, node())
    const settings = { audioTapeAHeadBypass: 0 }
    path.update(settings, 0, true, false)
    const ready = path.deck.ready
    const port = await Promise.race([preparing.promise, ready])
    assert.ok(port, 'Tape requested its startup reply')
    if (remove) path.close()
    else {
      path.update(settings, 0, false, false)
      port.onmessage({ data: 'prepared' })
    }
    await ready
    if (!remove) path.close()
    assert.deepEqual(messages, ['prepare', 'close', 'port closed'])
  }
})

test('a Tape insert never substitutes dry audio on failed startup or a live processor fault', async t => {
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  const errors = []
  t.after(onAudioKernelFailure(error => errors.push(error.message)))
  for (const startup of [true, false]) {
    const { ctx, node, param } = graph(48000)
    ctx.audioWorklet = { async addModule() {} }
    const units = []
    globalThis.AudioWorkletNode = class extends workletStub(node, param) {
      constructor(_ctx, name, { processorOptions }) {
        super()
        assert.equal(name, 'cascade-tape')
        assert.equal(processorOptions.sumInput, true)
        units.push(this)
        if (startup) this.port.postMessage = () => this.onprocessorerror()
      }
    }
    const source = node(), cue = node()
    const wires = new Set([cue])
    source.connect = target => { wires.add(target); return target }
    source.disconnect = target => assert.ok(wires.delete(target))
    const path = insertPath('Master', ['Tape'], source, ctx.destination)
    const settings = { audioTapeBypass: 0, audioTapeMix: 100, audioTapeMachine: 8 }
    const update = () => path.update(settings, 0, true, false)
    update()
    assert.deepEqual([...wires], [cue], 'no dry copy while loading')
    await path.deck.ready
    assert.equal(units.length, 1)
    if (!startup) {
      assert.equal(path.deck.state, 'active')
      assert.deepEqual([...wires], [cue, units[0]])
      units[0].onprocessorerror()
    }
    assert.deepEqual([...wires], [cue])
    assert.equal(path.deck.state, 'unavailable')
    assert.match(errors.at(-1), startup ? /Tape.*Master.*startup failed/ : /Tape.*Master.*processing failed/)
    update()
    assert.equal(path.deck.ready, undefined, 'a later tick cannot restart a failed processor')
    assert.deepEqual([...wires], [cue])
    path.update({ ...settings, audioTapeBypass: 1 }, 0, true, false)
    assert.equal(wires.size, 2, 'explicit bypass opens the direct wire')
    path.close()
    assert.deepEqual([...wires], [cue])
  }
})

test('a Tape may take as long to start as its program, and a closed one waits for nothing', async t => {
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  const errors = [], limits = [], later = globalThis.setTimeout
  t.after(onAudioKernelFailure(error => errors.push(error.message)))
  // Hold the long limits back, and let them run out by hand.
  t.mock.method(globalThis, 'setTimeout', (run, ms, ...rest) => {
    if (ms >= 1000) limits.push([run, ms])
    else return later(run, ms, ...rest)
  })
  for (const closed of [false, true]) {
    const { ctx, node, param } = graph(48000)
    ctx.audioWorklet = { async addModule() {} }
    // This processor never answers.
    globalThis.AudioWorkletNode = class extends workletStub(node, param) {
      constructor() {
        super()
        this.port.postMessage = () => {}
      }
    }
    limits.length = errors.length = 0
    const path = insertPath('Master', ['Tape'], node(), ctx.destination)
    path.update({ audioTapeBypass: 0, audioTapeMix: 100 }, 0, true, false)
    const { deck } = path, waiting = deck.ready
    // The Tape sets its own limit before that of its program.
    const [[expire, limit]] = limits
    assert.equal(limit, 30_000)
    assert.equal(deck.state, 'loading')
    if (closed) path.close()
    else expire()
    await waiting
    assert.equal(deck.unavailable, !closed)
    assert.equal(errors.length, closed ? 0 : 1)
    if (!closed) path.close()
  }
})

test('a Tape switched on during play keeps the direct wire until the recorder is connected', async t => {
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  for (const denied of [false, true]) {
    const { ctx, node, param, advance } = graph(48000)
    ctx.audioWorklet = { async addModule() { if (denied) throw Error('denied') } }
    const units = []
    globalThis.AudioWorkletNode = class extends workletStub(node, param) {
      constructor() {
        super()
        units.push(this)
      }
    }
    const source = node(), cue = node()
    const wires = new Set([cue])
    source.connect = target => { wires.add(target); return target }
    source.disconnect = target => assert.ok(wires.delete(target))
    const path = insertPath('Master', ['Tape'], source, ctx.destination)
    const update = audioTapeBypass => path.update({ audioTapeBypass, audioTapeMix: 100 }, 0, true, false)
    update(1)
    advance(1)
    update(0)
    assert.equal(path.deck.state, 'loading')
    assert.equal(wires.size, 2, 'the music goes on while the recorder starts')
    await path.deck.ready
    assert.deepEqual([...wires], denied ? [cue] : [cue, units[0]])
    path.close()
  }
})

test('a chain that gains Tape or BLKH0LE during play fades in once its processor runs', async t => {
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  const on = localPatch('Drone', { audioTapeBypass: 0, audioTapeMix: 100, audioHoleBypass: 0, audioHoleMix: 40 })
  for (const name of ['Tape', 'BLKH0LE']) {
    const { ctx, node, advance, ramps, param } = graph(48000)
    const load = deferred()
    ctx.audioWorklet = { addModule: () => load.promise }
    globalThis.AudioWorkletNode = workletStub(node, param)
    const rack = createInsert('Drone', node(), ctx.destination)
    rack.update({ ...on, effectChains: { Drone: [] } }, 0)
    advance(1)
    const added = { ...on, effectChains: { Drone: [name] } }
    rack.update(added, 0)
    // A later tick of the page must not start the fade either.
    advance(1.4)
    rack.update(added, 0)
    assert.equal(ramps.length, 0, name + ': the chain before it plays on')
    load.resolve()
    await rack.ready
    // The fade is set a few microtasks after the processor.
    await new Promise(resolve => setImmediate(resolve))
    assert.deepEqual(ramps.map(p => p.value), [0, 1], name)
    assert.ok(ramps.every(p => p.at > 1.4), name)
    rack.close()
  }
})

test('converter clock and residual tap enter the mix together after loading in either order', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    for (const order of [['Converter'], ['Glue', 'Converter'], ['Converter', 'Glue']]) {
      const { ctx, node, advance, ramps, param } = graph(48000)
      const load = deferred()
      ctx.audioWorklet = { addModule: () => load.promise }
      globalThis.AudioWorkletNode = workletStub(node, param)
      const rack = createInsert('Drone', node(), ctx.destination)
      const effects = { effectChains: { Drone: order } }
      const reduced = { ...effects, ...localPatch('Drone', { audioConverterBypass: 0, audioConverterMix: 1 }) }
      const native = { ...reduced, ...localPatch('Drone', { audioConverterClock: 1 }) }
      const initial = order[0] === 'Glue' ? native : effects
      const stage = 8192 / ctx.sampleRate
      rack.update(initial, stage)
      if (initial === native) {
        load.resolve()
        await rack.ready
      }
      advance(.24)
      rack.update(reduced, stage)
      assert.equal(ramps.length, 0)
      advance(.6)
      load.resolve()
      await rack.ready
      assert.equal(rack.converter.state, 'active')
      assert.equal(Math.round(rack.seconds * ctx.sampleRate), 8192)
      assert.deepEqual(ramps.map(p => p.value), [0, 1])
      assert.ok(ramps.every(p => p.at >= .6 + stage + .008))
      advance(1)
      ramps.length = 0
      rack.update(initial, stage)
      assert.equal(Math.round(rack.seconds * ctx.sampleRate), 8192)
      assert.deepEqual(ramps.map(p => p.value), [0, 1])
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('a cold converter keeps its old path aligned to a changing sibling clock until ready', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    const { ctx, node, advance, ramps, param } = graph(48000)
    const load = deferred()
    ctx.audioWorklet = { addModule: () => load.promise }
    globalThis.AudioWorkletNode = workletStub(node, param)
    const rack = createInsert('Drone', node(), ctx.destination)
    const sibling = createInsert('Falls', node(), ctx.destination)
    const frame = { effectChains: { Drone: ['Converter'], Falls: [] } }
    const reduced = { ...frame, ...localPatch('Drone', { audioConverterBypass: 0, audioConverterMix: 1 }) }
    rack.update(frame, 0)
    sibling.update(frame, 0)
    advance(.24)
    const stage = converterDelay(ctx.sampleRate) / ctx.sampleRate
    rack.update(reduced, stage)
    sibling.update(reduced, stage)
    // The output must stay on the shared clock even if loading takes
    // longer than the whole tap transition and the clock changes again.
    for (const at of [.24, .36]) {
      if (at > .24) {
        advance(at)
        ramps.length = 0
        rack.align(8192 / ctx.sampleRate)
        sibling.align(8192 / ctx.sampleRate)
      }
      assert.deepEqual(ramps.map(p => p.value), [0, 1, 0, 1])
      assert.ok(ramps.every(ramp => ramp.at === ramps[0].at))
    }
    advance(.65)
    ramps.length = 0
    load.resolve()
    await rack.ready
    assert.deepEqual(ramps.map(p => p.value), [0, 1])
    assert.ok(ramps.every(ramp => ramp.at > .65 + 8192 / ctx.sampleRate))
    assert.equal(rack.seconds, sibling.seconds)
    rack.close()
    sibling.close()
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('a failed or canceled converter load cannot leave half a clock change behind', async () => {
  for (const cancel of [true, false]) {
    const { ctx, node, advance, ramps } = graph(48000)
    const load = deferred()
    ctx.audioWorklet = { async addModule() {
      await load.promise
      if (!cancel) throw new Error('unavailable')
    } }
    const rack = createInsert('Drone', node(), ctx.destination)
    const flat = { effectChains: { Drone: ['Converter'] } }
    const reduced = { ...flat, ...localPatch('Drone', { audioConverterBypass: 0 }) }
    const stage = 8192 / ctx.sampleRate
    rack.update(flat, stage)
    advance(.24)
    rack.update(reduced, stage)
    const ready = rack.ready
    if (cancel) rack.update(flat, stage)
    load.resolve()
    await ready
    assert.equal(rack.converter?.state, cancel ? undefined : 'unavailable')
    assert.equal(rack.seconds, stage)
    assert.deepEqual(ramps.map(p => p.value), cancel ? [] : [0, 1])
    advance(1)
    ramps.length = 0
    rack.update(cancel ? flat : reduced, stage)
    assert.equal(ramps.length, 0, 'a failed module must not restart the rack on every tick')
    rack.close()
  }
})

test('native rack subtracts its own EQ from sibling time with and without a Glue slot', () => {
  for (const order of [['EQ'], ['EQ', 'Glue'], ['Glue', 'EQ']]) {
    const { ctx, node } = graph(48000)
    const rack = createInsert('Falls', node(), ctx.destination)
    const patch = { ...localPatch('Falls', { audioEqEngine: 2 }), effectChains: { Falls: order } }
    rack.update(patch, 8192 / ctx.sampleRate)
    assert.equal(Math.round(rack.seconds * ctx.sampleRate), 8192)
    rack.align(4096 / ctx.sampleRate)
    assert.equal(Math.round(rack.seconds * ctx.sampleRate), 4096)
    rack.update({ ...patch, ...localPatch('Falls', { audioEqBypass: 1 }) }, 0)
    assert.equal(rack.seconds, 0)
    rack.close()
  }
})

test('master reports one delay and primes a replacement EQ before a live rack reorder', () => {
  const { ctx, node, ramps } = graph(48000)
  const master = createInsert('Master', node(), ctx.destination)
  const patch = { audioEqEngine: 4 }
  master.updateMaster(patch, ['EQ'])
  const seconds = 8192 / ctx.sampleRate
  assert.equal(master.seconds, seconds)
  ctx.currentTime = 1
  master.updateMaster(patch, ['Glue', 'EQ'])
  assert.equal(master.seconds, seconds)
  assert.ok(ramps.find(p => p.value === 1).at >= 1 + seconds)
  master.close()
})

test('a shared Master primes the full serial EQ, Glue and Converter delay in either order', () => {
  const s = {
    audioEqEngine: 4, audioGlueMix: 100, audioGlueLookahead: 2,
    audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000, audioConverterClock: 0,
  }
  const rate = 48000
  for (const order of [['Glue', 'EQ', 'Converter'], ['Converter', 'EQ', 'Glue']]) {
    const seconds = rackSeconds(s, deviceKeys('Master'), order, rate, true)
    assert.equal(Math.round(seconds * rate), 8192 + 480 + converterDelay(rate))
    assert.equal(rackSeconds(s, deviceKeys('Master'), order, rate, false), 8192 / rate)
  }
})


test('live edits wait for a complete output callback after construction and bypass revokes the pending fade', () => {
  for (const doubled of [0, 1]) {
    const { ctx, node, advance, fades } = graph(44100)
    ctx.baseLatency = .049
    ctx.createIIRFilter = node
    const eq = createEqualizer(ctx, 'audio')
    const saved = { ...outputEQDefaults, audioEqEngine: 1, audioEqOversample: doubled, audioEqCGain: -6 }
    eq.update(saved)
    advance(1)
    // Simulate a renderer that advances while connecting the new nodes.
    ctx.createIIRFilter = () => { ctx.currentTime += .01; return node() }
    eq.update({ ...saved, audioEqCHz: 995 })
    assert.deepEqual(fades.map(f => f.value), [0, 1])
    assert.ok(fades.every(f => f.at >= ctx.currentTime + ctx.baseLatency + eq.seconds))
    const requested = ctx.currentTime
    eq.update({ ...saved, audioEqBypass: 1 })
    assert.equal(eq.processing, false)
    assert.equal(eq.seconds, 0)
    // A disconnected replacement may retain its fade-in. No connected
    // path should be scheduled to mute after the dry wire opens.
    assert.deepEqual(fades.filter(f => !f.value).map(f => f.at), [requested])
    assert.ok(fades.some(f => f.value === 1 && f.at === requested))
    advance(2)
    assert.equal(eq.processing, false)
    eq.disconnect()
  }
})

// The incoming EQ now needs 6,144 fewer frames, while Converter is
// still offline. Never subtract a converter twice, or leave a hole for
// a converter that failed to load. Exercise both serial orders.
for (const failed of [false, true]) {
  test('Max to STD with a cold converter that ' + (failed ? 'fails' : 'starts late'), async () => {
    const previous = globalThis.AudioWorkletNode
    try {
      for (const order of [['EQ', 'Converter'], ['Converter', 'EQ']]) {
        const { ctx, node, advance, ramps, param, delays } = graph(48000)
        const loading = deferred()
        ctx.audioWorklet = { async addModule() {
          await loading.promise
          if (failed) throw Error('simulated load failure')
        } }
        globalThis.AudioWorkletNode = workletStub(node, param)
        const rack = createInsert('Drone', node(), ctx.destination)
        const scene = { effectChains: { Drone: order } }
        const old = { ...scene, ...localPatch('Drone', { audioEqEngine: 4, audioConverterBypass: 1 }) }
        const next = { ...scene, ...localPatch('Drone', {
          audioEqEngine: 2, audioConverterBypass: 0, audioConverterMix: 75, audioConverterRate: 12000,
        }) }
        const stage = 8192 / ctx.sampleRate
        rack.update(old, stage)
        advance(.3)
        rack.update(next, stage)
        assert.equal(rack.converter.state, 'loading')
        advance(.7)
        assert.equal(ramps.length, 0, 'outgoing EQ must play until module resolution')
        loading.resolve()
        await rack.ready
        assert.equal(rack.converter.state, failed ? 'unavailable' : 'active')
        assert.equal(Math.round(rack.seconds * ctx.sampleRate), 8192)
        assert.deepEqual(ramps.map(r => r.value), [0, 1])
        assert.ok(ramps.every(r => r.at >= .7 + stage))
        // Retarget the incoming parallel stage before the fade starts.
        // The original longer schedule must not reappear on a late marker.
        advance(.73)
        rack.align(stage / 2)
        assert.equal(Math.round(rack.seconds * ctx.sampleRate), 4096)
        assert.equal(ramps.length, 2)
        assert.ok(ramps.every(r => r.at > .73 + stage / 2 && r.at < .7 + stage))
        advance(1.2)
        const active = delays.filter(d => !d.disconnected).map(d => Math.round(d.delayTime.value * ctx.sampleRate))
        assert.deepEqual(active.sort((a, b) => a - b), [2048 - (failed ? 0 : converterDelay(ctx.sampleRate)), 2048])
        rack.close()
        advance(2)
        assert.ok(delays.every(d => d.disconnected))
      }
    } finally {
      if (previous) globalThis.AudioWorkletNode = previous
      else delete globalThis.AudioWorkletNode
    }
  })
}

test('a reused mixer frame follows independent source, return and Master clocks through rack automation', () => {
  // Change several controls on the same frame. Derive delays from sample
  // counts and milliseconds so the expected side never calls mixTiming,
  // rackSeconds or the device-specific delay helpers.
  const frame = { effectChains: {} }
  const converterFrames = new Map([[16000, 148], [44100, 402], [48000, 436], [96000, 868]])
  const orders = [['EQ', 'Glue', 'Converter'], ['Converter', 'EQ', 'Glue'], ['Glue', 'EQ'], ['EQ'], []]
  for (const rate of [16000, 44100, 48000, 96000]) {
    for (let tick = 0; tick < 120; tick++) {
      const worklets = tick % 3 !== 0
      const expected = []
      for (const [i, track] of ['Falls', 'Drone', 'TapeA', 'TapeB', 'Master'].entries()) {
        const n = tick + i * 7
        const effects = orders[Math.floor(n / 4) % orders.length]
        frame.effectChains[track] = effects
        const engine = n % 5, doubled = n % 2
        const lookahead = n % 3
        const eqOn = n % 7 !== 0 && n % 11 !== 0
        const converterOn = n % 4 !== 0
        Object.assign(frame, localPatch(track, {
          audioEqEngine: engine, audioEqOversample: doubled, audioEqMix: n % 7 ? 35 : 0,
          audioEqBypass: +(n % 11 === 0), audioGlueMix: 50, audioGlueLookahead: lookahead,
          audioConverterClock: 0, audioConverterRate: 12000, audioConverterMix: 80,
          audioConverterBypass: +!converterOn,
        }))
        let samples = 0
        if (eqOn && effects.includes('EQ')) {
          if (engine === 1 && doubled) samples += rate === 16000 ? 256 : 64
          if (engine >= 2) samples += [0, 0, 2048, 4096, 8192][engine] * (rate > 48000 ? 2 : 1)
        }
        if (worklets && effects.includes('Glue')) samples += [0, .001, .01][lookahead] * rate
        if (worklets && effects.includes('Converter') && converterOn)
          samples += converterFrames.get(rate)
        expected.push(samples)
      }
      const timing = mixTiming(frame, immediate, rate, worklets)
      const master = rackSeconds(frame, deviceKeys('Master'), frame.effectChains.Master, rate, worklets)
      const label = rate + ' Hz, frame ' + tick
      assert.ok(Math.abs(timing.sources * rate - Math.max(expected[0], expected[1])) < 1e-7, label)
      assert.ok(Math.abs(timing.returns * rate - Math.max(expected[2], expected[3])) < 1e-7, label)
      assert.ok(Math.abs(master * rate - expected[4]) < 1e-7, label)
    }
  }
})

test('closing while a replacement warms cancels the queued rebuild and all delayed paths', () => {
  const { ctx, advance, delays } = graph(48000)
  const eq = createEqualizer(ctx, 'audio')
  const frame = { ...outputEQDefaults, audioEqEngine: 4, audioEqCGain: 3 }
  eq.update(frame)
  advance(.5)
  for (let edit = 0; edit < 32; edit++) {
    frame.audioEqCHz += 1
    eq.update(frame)
  }
  assert.equal(delays.length, 2, 'only the playing and warming graphs are required')
  eq.disconnect()
  eq.disconnect()
  advance(2)
  eq.update(frame)
  assert.equal(delays.length, 2, 'late marker must not recreate the graph')
  assert.ok(delays.every(line => line.disconnected))
})

test('Drive counts its resampling filters only where the host asks for both', () => {
  for (const [rate, frames] of [[48000, 4], [96000, 3]]) {
    const frame = { ...localPatch('Drone', { audioBurnBypass: 0, audioBurnMix: 100 }), alignTapeAndUndertow: true,
      extraOversampling: true, effectChains: { Drone: ['Drive'] } }
    const time = state => mixTiming(state, immediate, rate).sources
    assert.equal(time(frame), frames / rate)
    assert.equal(time({ ...frame, extraOversampling: false }), 0)
    assert.equal(time({ ...frame, alignTapeAndUndertow: false }), 0)
    assert.equal(time({ ...frame, ...localPatch('Drone', { audioBurnMix: 0 }) }), 0)
    assert.equal(time({ ...frame, ...localPatch('Drone', { audioBurnBypass: 1 }) }), 0)
  }
})

test('a strip takes the wait of its Drive off its own delay and keeps the worklet on an edit', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    for (const [rate, frames, extraOversampling] of [[48000, 4, true], [48000, 0, false], [96000, 3, true]]) {
      const { ctx, node, param, delays } = graph(rate)
      ctx.audioWorklet = { async addModule() {} }
      let made = 0
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, name) {
          super()
          if (name === 'cascade-strip-Drive') made++
        }
      }
      const rack = createInsert('Drone', node(), ctx.destination)
      const frame = drive => ({ ...localPatch('Drone', { audioBurnBypass: 0, audioBurnMix: 100, audioBurnDrive: drive }),
        alignTapeAndUndertow: true, extraOversampling, effectChains: { Drone: ['Drive'] } })
      rack.update(frame(6), 128 / rate)
      await rack.ready
      assert.equal(Math.round(delays.at(-1).delayTime.value * rate), 128 - frames)
      assert.equal(Math.round(rack.seconds * rate), 128)
      // Once the song runs, an edit must reach the same worklet and not build a new one.
      ctx.currentTime = 1
      for (let i = 0; i < 6; i++) {
        rack.update(frame(6 + i), 128 / rate)
        await rack.ready
        ctx.currentTime += .02
      }
      assert.equal(made, 1, `${rate} Hz made ${made} worklets`)
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('a strip with several waits keeps its worklets on an edit, whatever the order of the sum', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    // Three waits added in two orders can differ in the last digit.
    for (const rate of [44100, 48000, 96000]) {
      const { ctx, node, param } = graph(rate)
      ctx.audioWorklet = { async addModule() {} }
      const made = {}
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, name) {
          super()
          made[name] = (made[name] ?? 0) + 1
        }
      }
      const rack = createInsert('Drone', node(), ctx.destination)
      const frame = drive => ({ ...localPatch('Drone', { audioBurnBypass: 0, audioBurnMix: 100, audioBurnDrive: drive,
        audioTowBypass: 0, audioTowMix: 100, audioTapeBypass: 0, audioTapeMix: 100 }), alignTapeAndUndertow: true,
        extraOversampling: true, effectChains: { Drone: ['Tape', 'UNDERTOW', 'Drive'] } })
      rack.update(frame(6), 512 / rate)
      await rack.ready
      const first = { ...made }
      assert.deepEqual(Object.keys(first).sort(), ['cascade-strip-Drive', 'cascade-tape', 'cascade-undertow'])
      ctx.currentTime = 1
      for (let i = 0; i < 6; i++) {
        rack.update(frame(6 + i), 512 / rate)
        await rack.ready
        ctx.currentTime += .02
      }
      assert.deepEqual(made, first, `${rate} Hz`)
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

// The three that blend their dry sound behind a resampler: how to build the kernel,
// and the frames a host at each rate has to wait for it. Original HD, AUDIOWARMER's
// sixth model, smooths its way and answers one or two frames later than the others.
const lateEffects = [
  ...[0, 1, 2, 3, 4, 5].map(model => ({
    name: 'AUDIOWARMER', processor: 'cascade-audiowarmer', bypass: 'audioWarmBypass', mix: 'audioWarmMix', dials: { audioWarmModel: model },
    make: (rate, dials) => makeWarmth(rate, { ...audiowarmer.defaults, ...dials }),
    frames: model === 5 ? { 44100: 5, 48000: 5, 96000: 4 } : { 44100: 4, 48000: 4, 96000: 2 },
  })),
  {
    name: 'RIPTIDE', processor: 'cascade-riptide', bypass: 'audioRipBypass', mix: 'audioRipMix', dials: {},
    make: (rate, dials) => makeRiptide(rate, { ...riptide.defaults, audioTempo: 96, ...dials }),
    frames: { 44100: 4, 48000: 4, 96000: 3 },
  },
  {
    // From 80 kHz on it runs at the rate of the sound, without a filter.
    name: 'FUMAR0LE', processor: 'cascade-fumar0le', bypass: 'audioVentBypass', mix: 'audioVentMix', dials: {},
    make: (rate, dials) => makeVents(rate, { ...fumarole.defaults, beatStep: 0, beatTime: 0, beatSeconds: .125, ...dials }),
    frames: { 44100: 3, 48000: 3, 96000: 0 },
  },
]

test('AUDIOWARMER, RIPTIDE and FUMAR0LE are counted as late as their sound comes out', () => {
  for (const { name, make, bypass, mix, dials, frames } of lateEffects) for (const rate of [44100, 48000, 96000]) {
    const label = `${name} ${JSON.stringify(dials)} at ${rate} Hz`
    const frame = { ...localPatch('Drone', { ...dials, [bypass]: 0, [mix]: 1 }), alignTapeAndUndertow: true, effectChains: { Drone: [name] } }
    const time = state => mixTiming(state, immediate, rate).sources * rate
    const counted = Math.round(time(frame))
    assert.equal(counted, frames[rate], label)
    for (const change of [{ [mix]: 0 }, { [bypass]: 1 }]) {
      assert.equal(time({ ...frame, ...localPatch('Drone', change) }), 0, label)
    }
    // WaterfallSim does not ask for it and keeps its timing.
    assert.equal(time({ ...frame, alignTapeAndUndertow: false }), 0, label)

    // At 1 % Mix nearly all that leaves is the dry sound behind the filters, so the phase
    // of a quiet 4 kHz tone tells how late it is. Half a frame is the most rounding may miss.
    const kernel = make(rate, { ...dials, [bypass]: 0, [mix]: 1 }), turn = 2 * Math.PI * 4000 / rate
    let re = 0, im = 0
    for (let at = 0; at < rate / 4; at += 128) {
      const tone = Float32Array.from({ length: 128 }, (_, i) => .004 * Math.sin(turn * (at + i)))
      const left = new Float32Array(128)
      kernel.process(at / rate, tone, tone, left, new Float32Array(128))
      if (at > rate / 8) for (let i = 0; i < 128; i++) {
        re += left[i] * Math.sin(turn * (at + i))
        im -= left[i] * Math.cos(turn * (at + i))
      }
    }
    const late = Math.atan2(im, re) / turn
    assert.ok(Math.abs(late - counted) < .5, `${label} is ${late.toFixed(2)} frames late`)
  }
})

test('a strip takes the wait of AUDIOWARMER, RIPTIDE and FUMAR0LE off its own delay, unless the worklet fails', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    for (const { name, processor, bypass, mix, dials, frames } of lateEffects) for (const failed of [false, true]) {
      const { ctx, node, param, delays } = graph(48000)
      ctx.audioWorklet = { async addModule() { if (failed) throw Error('simulated load failure') } }
      let made = 0
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, id) {
          super()
          if (id === processor) made++
        }
      }
      const rack = createInsert('Drone', node(), ctx.destination)
      const frame = share => ({ ...localPatch('Drone', { ...dials, [bypass]: 0, [mix]: share }),
        alignTapeAndUndertow: true, effectChains: { Drone: [name] } })
      rack.update(frame(50), 128 / 48000)
      await rack.ready
      await new Promise(setImmediate)
      const open = delays.filter(line => !line.disconnected)
      assert.equal(Math.round(open.at(-1).delayTime.value * 48000), 128 - (failed ? 0 : frames[48000]), name)
      assert.equal(Math.round(rack.seconds * 48000), 128, name)
      if (!failed) {
        // A turn of a dial must reach the same worklet and not build a new one.
        ctx.currentTime = 1
        for (let i = 0; i < 4; i++) {
          rack.update(frame(51 + i), 128 / 48000)
          await rack.ready
          ctx.currentTime += .02
        }
        assert.equal(made, 1, name)
      }
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('the host sees a later failure inside a second insert with its own private rack', async () => {
  const { ctx, node } = graph(48000)
  let lost
  const copy = {
    key: 'extra-drive', model: 'Drive', index: 1, frames: () => 0,
    create: () => ({
      input: node(), processing: true, update() {}, silence() {}, close() {},
      get lost() { return lost },
    }),
  }
  const rack = createInsert('Drone', node(), ctx.destination)
  try {
    rack.update({ effectChains: { Drone: [] }, hostedChains: { Drone: [copy] } }, 0)
    await rack.ready
    assert.equal(rack.lost, undefined)
    lost = 'Drive'
    assert.equal(rack.lost, 'Drive')
    lost = undefined
    assert.equal(rack.lost, undefined)
  } finally {
    rack.close()
  }
})

test('live playback misses a crashed Gate only while it is switched on and in the chain', async t => {
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  const gate = (bypass, chain = ['Gate']) => ({
    ...localPatch('Drone', { audioGateBypass: bypass, audioGateFloor: -40 }), effectChains: { Drone: chain },
  })
  for (const fading of [false, true]) {
    const { ctx, node, param, advance } = graph(48000)
    ctx.audioWorklet = { async addModule() {} }
    const units = []
    globalThis.AudioWorkletNode = class extends workletStub(node, param) {
      constructor() {
        super()
        units.push(this)
      }
    }
    const rack = createInsert('Drone', node(), ctx.destination)
    rack.update(gate(0), 0)
    await rack.ready
    advance(1)
    assert.deepEqual([units.length, rack.lost, rack.missing], [1, undefined, undefined])
    // A bypassed Gate keeps its processor until the fade is over.
    if (fading) rack.update(gate(1), 0)
    units[0].onprocessorerror()
    assert.deepEqual([rack.lost, rack.missing], ['Gate', fading ? undefined : 'Gate'])
    rack.update(gate(1), 0)
    assert.equal(rack.missing, undefined, 'bypassed')
    rack.update(gate(0), 0)
    assert.equal(rack.missing, 'Gate', 'on again, and still without a processor')
    rack.update(gate(0, []), 0)
    assert.equal(rack.missing, undefined, 'removed')
    rack.close()
  }
})

test('AUDIOWARMER, RIPTIDE and FUMAR0LE go on and off without cutting the echo or the ring beside them', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    const rate = 48000, wait = 128 / rate
    for (const { name, bypass, mix, dials, frames } of lateEffects) for (const [echo, processor, patch] of [
      ['SPACEDUB', 'cascade-spacedub', { audioDubBypass: 0, audioDubMix: 100 }],
      ['Comb', 'cascade-comb', { audioCombBypass: 0, audioCombMix: 100 }],
    ]) for (const further of [false, true]) {
      const label = `${name} ${JSON.stringify(dials)} ${further ? 'as a further copy ' : ''}after ${echo}`
      const { ctx, node, param, advance } = graph(rate)
      ctx.audioWorklet = { async addModule() {} }
      let echoes = 0, copies = 0
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, id, { processorOptions }) {
          super()
          if (id === processor) echoes++
          // A running SPACEDUB acknowledges the compiled program before
          // the strip can crossfade. A missing reply is a real activation fault.
          if (id === 'cascade-spacedub') {
            assert.ok(processorOptions.fourierModule instanceof WebAssembly.Module)
            assert.equal(processorOptions.confirm, true)
            queueMicrotask(() => this.port.onmessage?.({ data: { activated: true } }))
          }
        }
      }
      // The host of a further copy tells its frames anew on each edit.
      const copy = off => ({ key: 'copy', model: name, index: 1, frames: () => off ? 0 : frames[rate], create() {
        copies++
        return { input: node(), processing: !off, update() {}, silence() {}, close() {} }
      } })
      const frame = off => ({ ...localPatch('Drone', { ...patch, ...dials, [bypass]: 0, [mix]: 50, ...off }), alignTapeAndUndertow: true,
        effectChains: { Drone: further ? [echo] : [echo, name] }, ...(further && { hostedChains: { Drone: [copy(off)] } }) })
      const rack = createInsert('Drone', node(), ctx.destination)
      rack.update(frame(), wait)
      await rack.ready
      for (const off of [{ [bypass]: 1 }, undefined, { [mix]: 0 }, undefined]) {
        advance(ctx.currentTime + .5)
        rack.update(frame(off), wait)
        await rack.ready
        // On or off, the strip stays as late as the others.
        assert.equal(Math.round(rack.seconds * rate), 128, label)
      }
      assert.equal(echoes, 1, label)
      assert.equal(copies, +further, label)
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

// A return in a feedback loop waits outside its rack. The mixer asks the rack for its own delay.
test('a rack without a wait keeps the lookahead of Glue and tells its host when an effect has loaded or could not', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    const rate = 48000, glue = { audioGlueBypass: 0, audioGlueMix: 1, audioGlueLookahead: 2 }, lookahead = 480 // the longer of its two, 10 ms
    for (const [name, patch, loads] of [
      ['Converter', { audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000, audioConverterClock: 0 }, true],
      ['Converter', { audioConverterBypass: 0, audioConverterMix: 100, audioConverterRate: 12000, audioConverterClock: 0 }, false],
      ['Tape', { audioTapeBypass: 0, audioTapeMix: 100 }, false],
      ['AUDIOWARMER', { audioWarmBypass: 0, audioWarmMix: 50 }, false],
    ]) {
      const { ctx, node, param } = graph(rate)
      ctx.audioWorklet = { async addModule() {} }
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, processor) {
          super()
          if (!loads && !/glue/i.test(processor)) throw Error('No processor')
        }
      }
      const rack = createInsert('Drone', node(), ctx.destination)
      const frame = { ...localPatch('Drone', { ...patch, ...glue }), alignTapeAndUndertow: true, extraOversampling: true, effectChains: { Drone: [name, 'Glue'] } }
      const own = Math.round(rate * mixTiming(frame, immediate, rate).sources)
      assert.ok(own > lookahead, `${name} adds to the lookahead: ${own}`)
      let told = 0
      rack.whenRetimed(() => told++)
      rack.update(frame)
      await rack.ready
      await new Promise(setImmediate)
      const text = name + (loads ? ' loads' : ' does not load')
      assert.equal(Math.round(rack.seconds * rate), loads ? own : lookahead, text)
      assert.equal(told, 1, text + ' and tells its host')
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('UNDERTOW aligns the resampling filters only where the host asks, on active strips', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    for (const [rate, frames, extraOversampling] of [[48000, 4, true], [48000, 3, false], [96000, 3, true]]) {
      const { ctx, node, param, delays } = graph(rate)
      ctx.audioWorklet = { async addModule() {} }
      const options = []
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, name, config) {
          super()
          if (name === 'cascade-undertow') options.push(config.processorOptions.extraOversampling)
        }
      }
      const rack = createInsert('Drone', node(), ctx.destination)
      const frame = { alignTapeAndUndertow: true, extraOversampling, effectChains: { Drone: ['UNDERTOW'] } }
      const time = state => mixTiming(state, immediate, rate).sources
      assert.equal(time(frame), frames / rate)
      assert.equal(time({ ...frame, alignTapeAndUndertow: false }), 0)
      assert.equal(time({ ...frame, ...localPatch('Drone', { audioTowMix: 0 }) }), 0)
      assert.equal(time({ ...frame, ...localPatch('Drone', { audioTowBypass: 1 }) }), 0)
      rack.update(frame, 128 / rate)
      await rack.ready
      assert.deepEqual(options, [extraOversampling])
      assert.equal(Math.round(delays.at(-1).delayTime.value * rate), 128 - frames)
      assert.equal(Math.round(rack.seconds * rate), 128)
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('Tape reserves its fixed analog filter delay where the host asks', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    const rate = 48000
    const { ctx, node, param, delays } = graph(rate)
    ctx.audioWorklet = { async addModule() {} }
    globalThis.AudioWorkletNode = workletStub(node, param)
    const rack = createInsert('Drone', node(), ctx.destination)
    const frame = {
      ...localPatch('Drone', { audioTapeBypass: 0, audioTapeMix: 100, audioTapeMachine: 4 }),
      alignTapeAndUndertow: true, extraOversampling: true, effectChains: { Drone: ['Tape'] },
    }
    const frames = patch => Math.round(rate * mixTiming({ ...frame, ...patch }, immediate, rate).sources)
    assert.equal(frames({}), 12)
    assert.equal(frames({ alignTapeAndUndertow: false }), 0)
    assert.equal(frames({ extraOversampling: false }), 8)
    assert.equal(frames(localPatch('Drone', { audioTapeMix: 0 })), 0)
    assert.equal(frames(localPatch('Drone', { audioTapeProfile: 1 })), 28)
    assert.equal(frames(localPatch('Drone', { audioTapeQuality: 1 })), 33)
    rack.update(frame, 128 / rate)
    await rack.ready
    assert.equal(Math.round(delays.at(-1).delayTime.value * rate), 116)
    assert.equal(Math.round(rack.seconds * rate), 128)
    rack.close()
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('a strip hands the choices of its host to every worklet that reads them, and keeps them on an edit', async () => {
  const previous = globalThis.AudioWorkletNode
  try {
    const options = {
      'cascade-tape': 'extraOversampling', 'cascade-undertow': 'extraOversampling',
      'cascade-spacedub': 'extraOversampling', 'cascade-strip-Drive': 'extraOversampling', 'cascade-audiowarmer': 'followSteps', 'cascade-gate': 'fromFirstSample',
      'cascade-fumar0le': 'ladderBendsEveryStage',
    }
    const all = { extraOversampling: true, warmthFollowsSteps: true, gateFromFirstSample: true, ladderBendsEveryStage: true }
    for (const [chosen, wanted] of [[{}, false], [all, true]]) {
      const { ctx, node, param } = graph(48000)
      ctx.audioWorklet = { async addModule() {} }
      const seen = new Map()
      globalThis.AudioWorkletNode = class extends workletStub(node, param) {
        constructor(_ctx, name, { processorOptions }) {
          super()
          const history = [processorOptions[options[name]]]
          seen.set(name, history)
          this.port.postMessage = frame => {
            if (frame === 'prepare') return this.port.onmessage({ data: 'prepared' })
            history.push(frame[options[name]])
          }
          // A live strip waits for its selected kernel to confirm activation.
          if (processorOptions.confirm) queueMicrotask(() => this.port.onmessage?.({ data: { activated: true } }))
        }
      }
      const rack = createInsert('Drone', node(), ctx.destination)
      const s = patch => ({
        ...localPatch('Drone', {
          audioWarmBypass: 0, audioWarmMix: 100, audioDubBypass: 0, audioDubMix: 100, audioDubModel: 2,
          audioTapeBypass: 0, audioTapeMix: 100, audioGateBypass: 0, audioBurnBypass: 0, audioBurnMix: 100,
          audioVentBypass: 0, audioVentMix: 100, ...patch,
        }),
        effectChains: { Drone: ['Tape', 'UNDERTOW', 'SPACEDUB', 'AUDIOWARMER', 'FUMAR0LE', 'Drive', 'Gate'] }, ...chosen,
      })
      rack.update(s({}))
      await rack.ready
      rack.update(s({ audioTapeSaturation: 60, audioTowMix: 40, audioDubMix: 40, audioWarmMix: 40, audioBurnMix: 40, audioVentMix: 40, audioGateHold: 40 }))
      for (const name of Object.keys(options)) {
        // The dials of the tape are audio parameters. The others get the whole frame again.
        assert.deepEqual(seen.get(name), name === 'cascade-tape' ? [wanted] : [wanted, wanted], name)
      }
      rack.close()
    }
  } finally {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  }
})

test('two reversals in the same clock step preserve the shortened delay ramp', t => {
  const original = globalThis.AudioParam
  globalThis.AudioParam = class {}
  t.after(() => {
    if (original) globalThis.AudioParam = original
    else delete globalThis.AudioParam
  })
  for (const rate of [44100, 48000, 96000]) {
    const { ctx, node, ramps } = graph(rate)
    const bank = delayBank(node())
    bank.move(0)
    ctx.currentTime = 1
    bank.move(.01)
    ctx.currentTime = ramps[0].at - .1 - .004
    const at = ctx.currentTime + .1
    for (const target of [0, .01, 0]) {
      bank.move(target)
      const interrupted = ramps.filter(r => r.at === at)
      assert.deepEqual(interrupted.map(r => +r.value.toFixed(6)), [.5, .5])
      assert.deepEqual(ramps.filter(r => r.at > at).map(r => r.value), target ? [0, 1] : [1, 0])
    }
    bank.close()
  }
})

test('a short EQ bypass cannot cut or cancel a rack reorder already fading in', () => {
  const { ctx, node, advance, ramps } = graph(48000)
  const rack = createInsert('Falls', node(), ctx.destination)
  const eq = { ...localPatch('Falls', { audioEqEngine: 4 }), effectChains: { Falls: ['EQ', 'Glue'] } }
  const moved = { ...eq, effectChains: { Falls: ['Glue', 'EQ'] } }
  const bypass = { ...moved, ...localPatch('Falls', { audioEqBypass: 1 }) }
  const stage = 8192 / ctx.sampleRate
  rack.update(eq, stage)
  advance(1)
  rack.update(moved, stage)
  const rise = ramps.find(p => p.value === 1)
  advance(rise.at - .015)
  rack.update(bypass, 0)
  const fall = ramps.find(p => p.param === rise.param && p.value === 0)
  assert.ok(fall.at - .008 > rise.at, [rise.at, fall.at - .008].join(' '))
  rack.update(moved, stage)
  assert.ok(ramps.includes(rise))
  assert.ok(!ramps.includes(fall))
  rack.close()
})

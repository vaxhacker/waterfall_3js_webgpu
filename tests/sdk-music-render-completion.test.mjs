import assert from 'node:assert/strict'
import { test } from 'node:test'
import { studio } from './moving-graph.mjs'
import { bundle } from './transport/sound-desk.mjs'

// Use the real file export, Master insert and serialized processors. Only the
// Web Audio device and the rest of the mixer are replaced by the patch bay.
const { MusicProject, exportAudio, createInsert, Tape, Glue, EQ } = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { exportAudio } from '@waterfallmusic/sdk/export-window'
  export { createInsert } from '@waterfallsim/studio/scene/insert'
  export { tapeProcessor as Tape } from '@waterfallsim/studio/scene/tape-processor'
  export { processorName as Glue } from '@waterfallsim/studio/scene/glue-processor'
  export { dynamicProcessor as EQ } from '@waterfallsim/sdk/audio/dynamic-eq'`)
const processors = { Tape, Glue, EQ }

const malformed = ['short', 'long', 'mono', 'rate', 'short-right', 'invalid-right', 'wrong-type']

function offline(chain, probe) {
  // renderDelay probes AudioWorkletNode before constructing the offline
  // context. Install it now so the very first file reserves Tape's latency.
  const { ctx, play } = studio(48000, () => [1, 0, 0, 0, 0])
  return function (_, total, hz) {
    assert.equal(hz, ctx.sampleRate)
    const { device, mode } = probe
    globalThis.AudioWorkletNode = class extends globalThis.AudioWorkletNode {
      constructor(context, name, options) {
        const selected = name === processors[device]
        if (selected) {
          probe.created++
          if (device === 'Tape' && mode === 'clone') {
            const { packet4, packet8, cassetteQuality, renderEnd } = options.processorOptions
            assert.equal(renderEnd, total)
            assert.ok(cassetteQuality === 4 || cassetteQuality === 8)
            if (packet4 || packet8) {
              assert.ok(packet4 instanceof WebAssembly.Module && packet8 instanceof WebAssembly.Module)
              probe.refused = true
              throw new DOMException('Module transfer denied', 'DataCloneError')
            }
          }
          if (mode === 'startup') throw Error('injected construction failure')
        }
        super(context, name, options)
        if (!selected) return
        const process = this.processor.process.bind(this.processor)
        const crash = () => {
          probe.handled = !!this.onprocessorerror
          this.onprocessorerror?.({ type: 'processorerror' })
        }
        this.processor.process = (inputs, outputs, params) => {
          probe.blocks++
          if (probe.blocks === 1) probe.mix = (params.Mix ?? params.audioGlueMix)?.[0]
          const last = Math.round(ctx.currentTime * hz) + outputs[0][0].length >= total
          // These legacy processors expose their failure on the active mixer.
          // Fail after readiness so a startup-only check cannot pass this test.
          if (probe.blocks === 6) {
            if (mode === 'limiter' || mode === 'converter') ctx[mode] = { state: 'unavailable' }
            if (mode === 'gate') ctx.gate = { unavailable: true }
          }
          if (mode === 'sixth' && probe.blocks === 6) {
            crash()
            return false
          }
          if (last && mode === 'final') {
            // startRendering resolves before the browser dispatches processorerror.
            setImmediate(crash)
            return false
          }
          if (last && (mode === 'delay' || mode === 'cancel')) {
            // Deliver the final batch later, without depending on its format
            // or whether a meter reading shares the block.
            const port = this.processor.port, post = port.postMessage.bind(port)
            const queue = []
            port.postMessage = data => queue.push(data)
            setImmediate(() => {
              port.postMessage = post
              probe.queued = queue.length
              if (mode === 'cancel') return probe.controller.abort()
              probe.delivered = true
              for (const data of queue) post(data)
            })
          }
          return process(inputs, outputs, params)
        }
      }
    }
    ctx.createStereoPanner = () => Object.assign(ctx.createGain(), { pan: ctx.createGain().gain })
    ctx.createWaveShaper = () => ctx.createGain()
    const source = ctx.createGain(), output = ctx.createGain()
    const rack = createInsert('Master', source, output, undefined, undefined, undefined, true)
    let stop, advance
    Object.assign(ctx, {
      length: total, output, submix() {}, schedule() {}, input: () => source, close: () => rack.close(),
      updateScene: s => rack.updateMaster(s, chain),
      suspend: when => new Promise(reach => { stop = { frame: Math.round(when * hz), reach } }),
      resume: async () => advance(),
      async startRendering() {
        const x = Float32Array.from({ length: total }, (_, i) => .15 * Math.cos(i * .024) + .04 * Math.sin(i * 1.731) + (i % 4019 ? 0 : .4))
        const y = [new Float32Array(total), new Float32Array(total)]
        for (let at = 0; at < total;) {
          const end = stop?.frame ?? total, part = x.subarray(at, end)
          const pair = play(source, output, [part, part])
          for (const side of [0, 1]) y[side].set(pair[side], at)
          at = end
          if (stop) {
            stop.reach()
            stop = undefined
            await new Promise(done => { advance = done })
          }
        }
        if (mode === 'short-right') y[1] = y[1].subarray(0, -1)
        if (mode === 'invalid-right') y[1][total - 1] = NaN
        if (mode === 'wrong-type') y[1] = Float64Array.from(y[1])
        return {
          length: total + (mode === 'short' ? -1 : mode === 'long' ? 1 : 0),
          sampleRate: mode === 'rate' ? 44100 : hz,
          numberOfChannels: mode === 'mono' ? 1 : 2,
          getChannelData(side) {
            if (!probe.delivered) probe.readBeforeDelivery = true
            return y[side]
          },
        }
      },
    })
    Object.defineProperties(ctx, {
      ready: { get: () => rack.ready },
      timing: { get: () => ({ sources: 0, returns: 0, master: mode === 'delay-overrun' ? (total + 1) / hz : rack.seconds }) },
    })
    return Object.setPrototypeOf(ctx, globalThis.OfflineAudioContext.prototype)
  }
}

function fixture(t, chain) {
  for (const key of ['AudioBuffer', 'AudioWorkletNode', 'OfflineAudioContext']) {
    const before = Object.getOwnPropertyDescriptor(globalThis, key)
    t.after(() => {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    })
  }
  globalThis.AudioBuffer = class {
    constructor(options) {
      Object.assign(this, options)
      this.data = Array.from({ length: this.numberOfChannels }, () => new Float32Array(this.length))
    }
    getChannelData(side) { return this.data[side] }
  }
  return async (device, mode) => {
    const probe = { device, mode, controller: new AbortController(), created: 0, blocks: 0, readBeforeDelivery: false }
    globalThis.OfflineAudioContext = offline(chain, probe)
    const song = new MusicProject()
    const label = [chain.join(' + '), device, mode].join(' / ')
    try {
      song.sequence.clock(240, 4) // A quarter second, with a partial final block.
      song.tune({
        audioLimiterBypass: 1, effectChains: { Master: chain, TapeA: [], TapeB: [] },
        audioTapeBypass: mode === 'dry' && device === 'Tape' ? 1 : 0,
        audioTapeMix: 100, audioTapeMachine: 8, audioTapeShellStock: 4, audioTapeRecord: 5,
        audioGlueBypass: mode === 'dry' && device === 'Glue' ? 1 : 0,
        audioGlueMix: 100, audioGlueRatio: 4, audioGlueAttack: 3, audioGlueKnee: 0, audioGlueRange: 30,
        audioGlueThreshold: -30, audioGlueHPF: 0, audioGlueAuto: 0, audioGlueLookahead: 0,
        audioEqBypass: 0, audioEqMix: 100, audioEqCHz: 750, audioEqCThreshold: -60,
        audioEqCRange: chain.includes('EQ') ? -24 : 0,
      })
      const file = exportAudio(song, { bits: 32, normalize: false, loop: false }, 1, { signal: probe.controller.signal })
      if (malformed.includes(mode)) {
        await assert.rejects(file, /Offline render returned/i, label)
        assert.ok(probe.blocks > 6, label)
        return
      }
      if (['limiter', 'converter', 'gate', 'delay-overrun'].includes(mode)) {
        await assert.rejects(file, mode === 'delay-overrun' ? /processor delay/ : new RegExp(mode, 'i'), label)
        assert.equal(probe.readBeforeDelivery, false, label)
        assert.ok(mode === 'delay-overrun' ? probe.blocks === 0 : probe.blocks >= 6, label)
        return
      }
      if (['startup', 'sixth', 'final', 'cancel', 'clone'].includes(mode)) {
        await assert.rejects(file, mode === 'cancel' ? { name: 'AbortError' } : new RegExp(device, 'i'), label)
        assert.equal(probe.readBeforeDelivery, false, label)
        assert.ok(probe.created, label)
        if (mode === 'startup' || mode === 'clone') assert.equal(probe.blocks, 0, label)
        if (mode === 'clone') {
          assert.ok(probe.refused, label)
          assert.equal(probe.created, 1, label)
        }
        if (mode === 'sixth') assert.equal(probe.blocks, 6, label)
        if (mode === 'sixth' || mode === 'final') assert.ok(probe.handled, label)
        if (mode === 'cancel') assert.ok(probe.queued, label)
        return
      }
      const out = await file
      assert.equal(out.silent, false, label)
      if (mode === 'dry') assert.equal(probe.created, 0, label)
      else {
        assert.ok(probe.blocks > 6, label)
        if (device !== 'EQ') assert.equal(probe.mix, 100, label)
      }
      if (mode === 'delay') {
        assert.ok(probe.queued && probe.delivered, label)
        assert.equal(probe.readBeforeDelivery, false, label)
      }
      return Buffer.from(await out.blob.arrayBuffer())
    } finally {
      song.close()
    }
  }
}

for (const chain of [['Tape'], ['Glue'], ['Tape', 'Glue']]) {
  test(`Master ${chain.join(' + ')} cannot export a dry fallback or a partial WAV`, async t => {
    const render = fixture(t, chain)
    const active = await render(chain[0], 'active')
    if (chain.length === 1 && chain[0] === 'Tape') await render('Tape', 'clone')
    for (const device of chain) {
      assert.ok(!active.equals(await render(device, 'dry')), device)
      for (const mode of ['startup', 'sixth', 'final']) await render(device, mode)
      assert.ok(active.equals(await render(device, 'delay')), device)
      if (chain.length === 1) await render(device, 'cancel')
    }
  })
}

test('one Master waits for Tape, Glue and moving EQ independently', async t => {
  const chain = ['Tape', 'Glue', 'EQ'], render = fixture(t, chain)
  const active = await render('EQ', 'active')
  for (const device of chain) {
    await render(device, 'final')
    assert.ok(active.equals(await render(device, 'delay')), device)
  }
})

test('offline export validates both channels before Tape latency compensation can mask a partial render', async t => {
  const render = fixture(t, ['Tape'])
  for (const mode of [...malformed, 'delay-overrun']) await render('Tape', mode)
  const recovered = await render('Tape', 'active')
  assert.equal(recovered.length, 58 + 12000 * 8)
})

test('offline export rejects required Master processors that fail after startup', async t => {
  const render = fixture(t, ['Glue'])
  for (const mode of ['limiter', 'converter', 'gate']) await render('Glue', mode)
})

import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { random, rounds, seed } from './music-chaos.mjs'
import { still } from './music-devices/abyssal-still.mjs'
import { hit, modules, rate, tone } from './music-dsp.mjs'
import { prepare } from './the-squirts/rack.mjs'
import { Sound } from './transport/sound-desk.mjs'

const { api } = await modules({ api: 'processors' })
const frames = rate / 10
const input = [tone(180, frames), tone(367, frames)]
const sources = Array.from({ length: 16 }, (_, i) => ({
  id: `pad-${i + 1}`, rate, left: input[0], right: input[1],
}))

// Two opposite corners and independent, simultaneous moves. Keep the hidden
// contents of recordings and sequencers intact while moving their controls.
function* changes(device, base, label) {
  const draw = random(label)
  for (let i = 0; i < 2 + rounds; i++) {
    const patch = { ...base }
    for (const { key, min, max, step, actionOnly, hidden } of device.dials) {
      if (actionOnly || hidden) continue
      const index = Math.round(draw() * (max - min) / step)
      patch[key] = i === 0 ? min : i === 1 ? max : Math.min(max, min + index * step)
    }
    yield patch
  }
}

// Same raw peak limit as TheSquirts. Never normalize before measuring.
function checkSamples(sides, label) {
  for (const [channel, samples] of sides.entries()) {
    for (let i = 0; i < samples.length; i++) {
      const value = Math.abs(samples[i])
      if (!(value <= 16)) assert.fail(`${label} channel ${channel} sample ${i} is ${samples[i]}`)
    }
  }
}

// Keep the loudest block RMS on each output. With a reference, measure
// only the difference so an unchanged dry path cannot supply the energy.
function measure(levels, sides, reference) {
  for (const [channel, samples] of sides.entries()) {
    const other = reference?.[channel]
    let energy = 0
    for (let i = 0; i < samples.length; i++) energy += (samples[i] - (other ? other[i] : 0)) ** 2
    levels[channel] = Math.max(levels[channel], Math.sqrt(energy / samples.length))
  }
}

function audible(levels, label) {
  for (const [channel, level] of levels.entries())
    assert.ok(level > 1e-7, `${label} channel ${channel} RMS ${level}`)
}

// Hear the signal inside the probe even on the two long-delay defaults.
const immediate = { frostmill: { read: 0 }, abyssal: { ...still, oscA: 1, v0: 60 } }
for (const device of api.deviceBank.values()) {
  if (!device.render) continue
  const { id } = device
  test(`Audio chaos • ${id} recovers both channels sample for sample • seed ${seed}`, () => {
    // Use the scheduled input after MIDI processing to exercise the audio
    // even when an edit turns off the device's own pattern.
    function play(patch) {
      const sides = input.map(x => device.kind === 'effect' ? x.slice() : new Float32Array(frames))
      device.render(Object.freeze(api.patchFor(device, patch)), {
        tempo: 150, length: 1, channel: 1, root: 440, rate, sources, scheduled: true,
        notes: [hit(36, 1), hit(64, 0.25, 0.375)], controls: [{ at: 0, cc: 1, value: 63 }],
        left: sides[0], right: sides[1],
      })
      return sides
    }
    const base = api.patchFor(device, immediate[id] ?? {})
    const before = play(base)
    checkSamples(before, 'initial')
    const initial = [0, 0], changed = [0, 0]
    measure(initial, before)
    audible(initial, 'reference')
    let edit = 0
    for (const patch of changes(device, base, `render/${id}`)) {
      const after = play(patch)
      checkSamples(after, `edit ${++edit}`)
      measure(changed, after, before)
    }
    audible(changed, 'effect of edits')
    // Equality with the sounding reference proves both channels recover.
    assert.deepEqual(play(base), before)
  })
}

// Instrument the native nodes at the boundary. Their automation must be
// finite. For rendered voices and streaming effects, also inspect the actual
// samples written by the device, upstream of the mixer and limiter.
function finite(...values) {
  for (const value of values) if (!Number.isFinite(value)) assert.fail(`Invalid audio parameter ${value}`)
}

function param(initial) {
  return {
    get value() { return initial },
    set value(n) { finite(n); initial = n },
    setValueAtTime: finite, setTargetAtTime: finite, cancelScheduledValues: finite,
    linearRampToValueAtTime: finite, exponentialRampToValueAtTime: finite,
    setValueCurveAtTime(values, time, duration) {
      finite(time, duration)
      assert.ok(values.length && values.every(Number.isFinite))
    },
  }
}

function context() {
  const ctx = {
    currentTime: 0, sampleRate: rate, scripts: [], buffers: [],
    createBuffer(numberOfChannels, length, sampleRate) {
      const sound = new Sound({ numberOfChannels, length, sampleRate })
      ctx.buffers.push(sound)
      return sound
    },
    createPeriodicWave: (real, imag) => ({ real, imag }),
    createScriptProcessor(size, inputs, outputs) {
      const script = node({ size, inputs, outputs, levels: new Float64Array(outputs) })
      ctx.scripts.push(script)
      return script
    },
    createAnalyser: () => node({ getFloatTimeDomainData(x) { x.set(input[0].subarray(0, x.length)) } }),
  }
  function node(fields) {
    return {
      context: ctx, connect: to => to, disconnect() {}, start: finite, stop: finite, setPeriodicWave() {},
      ...fields,
    }
  }
  const types = {
    Gain: { gain: 1 }, BufferSource: { playbackRate: 1, detune: 0 },
    BiquadFilter: { frequency: 350, Q: 1, gain: 0, detune: 0 }, Oscillator: { frequency: 440, detune: 0 },
    ConstantSource: { offset: 1 }, StereoPanner: { pan: 0 }, Panner: { positionX: 0, positionZ: 0 },
    Delay: { delayTime: 0 }, WaveShaper: {}, Convolver: {}, ChannelMerger: {}, ChannelSplitter: {},
  }
  for (const [type, fields] of Object.entries(types)) {
    ctx[`create${type}`] = () => node(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, param(v)])))
  }
  return ctx
}

// These effects require their Fourier worklet. Run its actual module in
// 128-frame blocks and pass copied messages across the processor boundary.
// Keep the existing ScriptProcessor coverage for the other rack devices.
const spectral = new Set(['opalfall', 'icesieve', 'prismist', 'frosthold', 'fogparlor'])
function spectralContext(t, ctx) {
  const processors = new Map()
  let port
  ctx.audioWorklet = {
    async addModule(url) {
      const source = url.startsWith('data:')
        ? decodeURIComponent(url.slice(url.indexOf(',') + 1))
        : await resolveObjectURL(url).text()
      runInNewContext(source, {
        sampleRate: rate,
        get currentTime() { return ctx.currentTime },
        get currentFrame() { return Math.round(ctx.currentTime * rate) },
        AudioWorkletProcessor: class { port = port },
        registerProcessor(name, processor) { processors.set(name, processor) },
      })
    },
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioWorkletNode')
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'AudioWorkletNode', previous)
    else delete globalThis.AudioWorkletNode
  })
  globalThis.AudioWorkletNode = class {
    constructor(context, name, options) {
      assert.equal(context, ctx)
      assert.ok(options.processorOptions.fourierModule instanceof WebAssembly.Module)
      const inside = { postMessage: data => outside.onmessage?.({ data: structuredClone(data) }) }
      const outside = { close() {}, postMessage: data => inside.onmessage?.({ data: structuredClone(data) }) }
      port = inside
      const processor = new (processors.get(name))(structuredClone(options))
      const block = ctx.createScriptProcessor(128, 2, 2)
      block.onaudioprocess = ({ inputBuffer, outputBuffer }) => {
        assert.equal(processor.process([inputBuffer.sides], [outputBuffer.sides], {}), true, name)
      }
      Object.assign(this, ctx.createGain(), {
        port: outside,
        disconnect() { block.onaudioprocess = null },
      })
    }
  }
}

// Match the clock to whole callbacks per step. A discontinuity in
// either the host clock or the probe would hide lost history between edits.
const span = 4096
const probes = [tone(375, span), tone(937.5, span)]
function callbacks(ctx, time) {
  for (const script of ctx.scripts) {
    const { size, inputs, outputs } = script
    assert.equal(span % size, 0)
    for (let at = 0; at < span; at += size) {
      ctx.currentTime = time + at / rate
      const inputBuffer = new Sound({ numberOfChannels: inputs, length: size })
      for (const [i, side] of inputBuffer.sides.entries()) side.set(probes[i].subarray(at, at + size))
      // Never count a device's scratch buffers as its output.
      const outputBuffer = new Sound({ numberOfChannels: outputs, length: size })
      script.onaudioprocess({ inputBuffer, outputBuffer, playbackTime: ctx.currentTime + size / rate })
      checkSamples(outputBuffer.sides, `callback at ${ctx.currentTime}`)
      measure(script.levels, outputBuffer.sides)
    }
  }
}

for (const [id, device] of Object.entries(api.constellationDevices)) {
  test(`Audio chaos • rack ${id} takes edits during playback and closes • seed ${seed}`, async t => {
    const ctx = context()
    if (spectral.has(id)) spectralContext(t, ctx)
    const unit = device.create?.(ctx, ctx.createGain())
    const base = api.constellationDefaults(device)
    const seconds = span / rate
    let step = 0
    function play(values) {
      const patch = Object.freeze(api.readConstellationPatch(device, values))
      ctx.currentTime = step * seconds
      const frame = { time: ctx.currentTime, seconds, root: 110, step }
      if (device.modulate) {
        const attack = { note: 60, at: step, velocity: 120 }
        for (let i = 0; i < (device.outputs ?? 4); i++) {
          const value = device.modulate(patch, step + 0.25, i, probes[0], 0.5, attack)
          assert.ok(value >= 0 && value <= 1, `step ${step} output ${i} modulation ${value}`)
        }
      }
      if (unit) {
        unit.update(patch, frame.root, 15 / seconds)
        if (unit.trigger) unit.trigger(patch, frame, 60, 120, seconds)
        else if (unit.noteOn) unit.noteOn(patch, 60, 120, frame, seconds)
        else unit.pulse(patch, frame)
        callbacks(ctx, frame.time)
        for (const buffer of ctx.buffers.splice(0)) checkSamples(buffer.sides, `step ${step}`)
      }
      step++
    }
    function reference(label) {
      for (const script of ctx.scripts) script.levels.fill(0)
      play(base)
      // Some streaming effects need a few steps to record the first slice.
      if (ctx.scripts.length) {
        for (let i = 1; i < 6; i++) play(base)
        for (const script of ctx.scripts) audible(script.levels, label)
      }
    }
    try {
      assert.ok(unit || device.modulate)
      await unit?.ready
      if (spectral.has(id)) assert.equal(ctx.scripts.length, 1, 'missing Fourier worklet')
      reference('reference')
      for (const patch of changes(device, base, `rack/${id}`)) play(patch)
      reference('recovery')
    } finally {
      unit?.close()
    }
    for (const script of ctx.scripts) assert.equal(script.onaudioprocess, null, 'callback still attached')
  })
}

// The inserts keep filter, tape and delay history across 128-frame blocks.
// Use the real paired moves for each circuit from the rack measurements.
function exerciseInsert(stage, family, id, label) {
  const draw = random(`insert/${label}`)
  // Request wet-only returns for delays and rooms. The converter, tape
  // and glue processors add a correction to dry, measured below.
  const live = stage(family, id, rate, seed, true)
  const control = stage(family, id, rate, seed, true)
  const output = probes.map(() => new Float32Array(128))
  const stationary = probes.map(() => new Float32Array(128))
  const changed = [0, 0]
  let frame = 0
  function play(position, length, phase) {
    live.move(position)
    control.move(0.5)
    const signal = [0, 0], residual = [0, 0]
    for (let i = 0; i < length; i += 128) {
      const at = frame % span
      const input = probes.map(x => x.subarray(at, at + 128))
      for (const side of output) side.fill(0)
      for (const side of stationary) side.fill(0)
      live.process(...input, ...output, frame)
      control.process(...input, ...stationary, frame)
      checkSamples(output, `${label} frame ${frame}`)
      checkSamples(stationary, `${label} control frame ${frame}`)
      if (phase && i >= length / 2) {
        measure(signal, output)
        measure(residual, output, input)
      }
      measure(changed, output, stationary)
      frame += 128
    }
    if (phase) {
      audible(signal, phase)
      audible(residual, `${phase} difference from dry`)
    }
  }
  // At the midpoint the standard free delay is 200 ms. Allow three head
  // intervals before the end of the window, on both sides of the edits.
  const window = family === 'echo' ? 8 * span : span
  play(0.5, window, 'reference')
  assert.deepEqual(changed, [0, 0], 'matched inserts diverged before the first edit')
  play(1, 512)
  play(0, 512)
  for (let i = 0; i < rounds * 4; i++) play(draw(), 512)
  play(0.5, window, 'recovery')
  audible(changed, 'difference from stationary controls')
}

test(`Audio chaos • moving the shared inserts under load • seed ${seed}`, async t => {
  const { banks, stage } = await prepare()
  let machines = 0
  for (const [family, models] of Object.entries(banks)) {
    for (const [index, model] of models.entries()) {
      const label = `${family}/${model}`
      await t.test(label, () => exerciseInsert(stage, family, index + 1, label))
      machines++
    }
  }
  assert.ok(machines >= 42, 'missing shared insert models')
  t.diagnostic(`${machines} insert models`)
})

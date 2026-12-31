import assert from 'node:assert/strict'
import { test } from 'node:test'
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
function peak(sides, label) {
  let top = 0
  for (const [channel, samples] of sides.entries()) {
    for (let i = 0; i < samples.length; i++) {
      const value = Math.abs(samples[i])
      if (!(value <= 16)) assert.fail(`${label} channel ${channel} sample ${i} is ${samples[i]}`)
      top = Math.max(top, value)
    }
  }
  return top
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
    assert.ok(peak(before, 'initial') > 1e-7, 'silent reference')
    let edit = 0, changed = false
    for (const patch of changes(device, base, `render/${id}`)) {
      const after = play(patch)
      peak(after, `edit ${++edit}`)
      changed ||= after.some((side, i) => side.some((value, j) => Math.abs(value - before[i][j]) > 1e-7))
    }
    assert.ok(changed, 'the controls never affected the signal')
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
      const script = node({ size, inputs, outputs })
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

// Match the clock to four or eight callbacks per step. A discontinuity in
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
      const outputBuffer = ctx.createBuffer(outputs, size, rate)
      script.onaudioprocess({ inputBuffer, outputBuffer, playbackTime: ctx.currentTime + size / rate })
    }
  }
}

for (const [id, device] of Object.entries(api.constellationDevices)) {
  test(`Audio chaos • rack ${id} takes edits during playback and closes • seed ${seed}`, () => {
    const ctx = context()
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
        for (const buffer of ctx.buffers.splice(0)) peak(buffer.sides, `step ${step}`)
      }
      step++
    }
    try {
      assert.ok(unit || device.modulate)
      play(base)
      for (const patch of changes(device, base, `rack/${id}`)) play(patch)
      play(base)
    } finally {
      unit?.close()
    }
    for (const script of ctx.scripts) assert.equal(script.onaudioprocess, null, 'callback still attached')
  })
}

// The inserts keep filter, tape and delay history across 128-frame blocks.
// Use the real paired moves for each circuit from the rack measurements.
test(`Audio chaos • moving the shared inserts under load • seed ${seed}`, async t => {
  const { banks, stage } = await prepare()
  let machines = 0
  for (const [family, models] of Object.entries(banks)) {
    for (const [index, model] of models.entries()) {
      const label = `${family}/${model}`
      const draw = random(`insert/${label}`)
      const live = stage(family, index + 1, rate, seed)
      const output = [new Float32Array(128), new Float32Array(128)]
      const positions = [0.5, 1, 0, ...Array.from({ length: rounds * 4 }, draw), 0.5]
      let frame = 0, level = 0
      for (const position of positions) {
        live.move(position)
        level = 0
        for (let i = 0; i < 512; i += 128) {
          const [left, right] = probes.map(x => x.subarray(i, i + 128))
          for (const side of output) side.fill(0)
          live.process(left, right, output[0], output[1], frame)
          level = Math.max(level, peak(output, `${label} frame ${frame}`))
          frame += 128
        }
      }
      assert.ok(level > 1e-7, `${label} stayed silent on recovery`)
      machines++
    }
  }
  assert.ok(machines >= 42, 'missing shared insert models')
  t.diagnostic(`${machines} insert models`)
})

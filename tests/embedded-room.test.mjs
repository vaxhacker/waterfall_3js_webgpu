import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from './music-dsp.mjs'

const { quarry } = await modules({ quarry: 'constellation/slatequarry' })
const patch = { ...defaults(quarry.device), drive: 0 }
const hit = { lane: 4, seed: 1, power: 1, pitch: 0, bend: 0, tone: 0, shape: 20, decay: 10 }

// Count samples above local RMS, relative to Gaussian noise, in a 20 ms Hann window.
function density(x, start, rate) {
  const width = Math.round(rate * 0.02)
  const weight = i => 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / width)
  let sum = 0
  for (let i = 0; i < width; i++) sum += weight(i) * x[start + i] ** 2
  const rms = Math.sqrt(2 * sum / width)
  let count = 0
  for (let i = 0; i < width; i++) if (Math.abs(x[start + i]) > rms) count += weight(i)
  return 2 * count / (width * 0.3173)
}

test('Silo builds a dense return after the first reflection while preserving onset and wet energy', () => {
  for (const rate of [16000, 22050, 24000]) {
    // One quiet impulse after the attack, no loop before the end of the strike.
    const tape = new Float32Array(rate)
    const at = Math.round(rate * 0.004)
    tape[at] = 0.02
    const strike = room => quarry.renderStrike(hit, 110, rate, tape, { ...patch, room })
    const dry = strike(0)
    const wet = strike(100)
    const first = at + Math.round(0.0293 * rate)
    assert.equal(dry.findIndex(Boolean), at)
    assert.equal(wet.findIndex(Boolean), first)
    assert.ok(wet.every(Number.isFinite))
    assert.equal(Math.abs(wet.at(-1)), 0)
    const ratio = wet.reduce((sum, v) => sum + v * v, 0) / dry[at] ** 2
    assert.ok(ratio > 0.54 && ratio < 0.61, `relative energy at ${rate} Hz was ${ratio}`)
    for (const ms of [20, 50, 100, 200]) {
      const value = density(wet, first + Math.round((ms - 10) * rate / 1000), rate)
      assert.ok(value > 0.7, `density at ${rate} Hz after ${ms} ms was ${value}`)
    }
    assert.deepEqual(strike(100), wet)
  }
})

test('Silo reverb leaves the other Bedrock Beat voices untouched', () => {
  const rate = 24000
  const tape = quarry.stoneReel(rate)
  for (const lane of [0, 1, 2, 3]) {
    const strike = room => quarry.renderStrike({ ...hit, lane }, 110, rate, tape, { ...patch, room })
    assert.deepEqual(strike(0), strike(100))
  }
})

test('a rack strip name is not a collection of Quarry output taps', () => {
  const connections = []
  const node = () => ({ connect(to) { connections.push(to) }, disconnect() {} })
  const ctx = { sampleRate: 48000, createWaveShaper: node, createGain: node }
  const output = node(), tap = node()
  const rack = quarry.device.create(ctx, output, 'Master')
  assert.ok(connections.includes(output))
  assert.ok(connections.every(to => typeof to === 'object'))
  rack.close()
  connections.length = 0
  const embedded = quarry.createQuarry(ctx, output, [tap])
  assert.equal(connections.filter(to => to === tap).length, 1)
  embedded.close()
})

test('direct Quarry withdrawals stop future sources and restore the tape before live or offline replay', () => {
  function render(offline, edit, lane) {
    const sources = []
    const node = () => ({
      gain: {}, pan: {},
      connect(to) { this.output = to },
      disconnect() { this.output = undefined },
    })
    const ctx = {
      currentTime: 0, sampleRate: 48000,
      createGain: node, createWaveShaper: node, createStereoPanner: node,
      createBuffer(_, length) {
        const signal = new Float32Array(length)
        return { getChannelData: () => signal }
      },
      createBufferSource() {
        return {
          ...node(),
          start(time) { this.time = time; sources.push(this) },
          stop() { assert.ok(!this.stopped); this.stopped = true },
        }
      },
    }
    if (offline) ctx.startRendering = () => {}
    const unit = quarry.createQuarry(ctx, node())
    const p = { ...patch, voiceKit: 0, reel: 1, room: 100, shape4: 20, tone4: 0, pitch4: 0 }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 16; j++)
      p[quarry.cellKey(i, j)] = quarry.packCell(quarry.emptyCell)
    const hit = (i, j, power, roll = 1) => {
      p[quarry.cellKey(i, j)] = quarry.packCell({ ...quarry.emptyCell, on: 1, power, roll })
    }
    hit(0, 0, 40, 2)
    hit(0, 1, 90)
    hit(lane, 2, 90)
    const pulse = step => unit.pulse(p, { step, time: step / 8, seconds: 1 / 8, root: 110 })
    pulse(0)
    if (!offline) ctx.currentTime = 0.05
    if (edit) {
      pulse(1)
      pulse(2)
      // Even a stale edit time must preserve the sounding step and its roll.
      unit.cancelPulses(offline ? 0.125 : 0)
      unit.cancelPulses(0.125)
      assert.deepEqual(sources.map(source => source.time), [0, 0.0625, 0.125, 0.25])
      for (const source of sources.slice(0, 2)) assert.ok(source.output && !source.stopped)
      for (const source of sources.slice(2)) assert.ok(source.stopped && !source.output)
    }
    pulse(2)
    const replay = sources.at(-1).buffer.getChannelData(0)
    assert.ok(replay.some(Boolean))
    if (edit) assert.ok(replay.some((x, i) => x !== sources[3].buffer.getChannelData(0)[i]))
    unit.close()
    return replay
  }
  for (const offline of [false, true]) for (const lane of [3, 4])
    assert.deepEqual(render(offline, true, lane), render(offline, false, lane))
})

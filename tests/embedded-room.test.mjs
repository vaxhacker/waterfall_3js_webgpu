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

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modules } from '../music-dsp.mjs'

const { bank, live, map } = await modules({
  bank: 'constellation/bank', live: 'constellation/rifflelive', map: 'constellation/riffle-map',
})

// Drive the insert's fallback callback with one block of stereo buffers. A
// missing output write must fail the same check as a nonfinite sample.
function insert(t, sampleRate) {
  const node = () => ({ connect() {}, disconnect() {} })
  const script = node()
  const ctx = { sampleRate, createGain: node, createScriptProcessor: () => script }
  const unit = live.device.create(ctx, node())
  t.after(() => unit.close())
  const size = live.device.bufferFrames
  const pair = () => [new Float32Array(size), new Float32Array(size)]
  const source = pair(), output = pair()
  let frame = 0, own
  return {
    update(patch, bpm) {
      own = patch
      unit.stream(ctx, patch)
      unit.update(patch, 440, bpm)
    },
    get trace() { return live.readTrace(own) },
    block(level) {
      source[0].fill(level)
      source[1].fill(-level / 2)
      for (const channel of output) channel.fill(NaN)
      frame += size
      script.onaudioprocess({
        inputBuffer: { length: size, getChannelData: i => source[i] },
        outputBuffer: { getChannelData: i => output[i] },
        playbackTime: frame / sampleRate,
      })
      for (const channel of output) assert.ok(channel.every(Number.isFinite), 'invalid sample at block ending ' + frame)
      return output
    },
  }
}

for (const rate of [8000, 44100, 48000]) {
  test('Riffle exits a capped recording and plays 32 repeats per step at ' + rate + ' Hz', t => {
    const deck = insert(t, rate)
    const slot = bank.fresh('rifflelive')
    const patch = {
      ...slot.patch, ...map.resetLive(), steps: 32, rows4: 32, gain: 12,
      smooth: 100, rollFade: 100, pitchOn: 1, shiftOn: 1, pitchMin: -24, pitchMax: 24,
      shiftMin: -10000, shiftMax: 10000, pitchFade: 100, shiftFade: 100,
    }
    Object.assign(patch, map.writeRows(patch, 4, Array(32).fill(31)))
    for (const lane of [6, 7, 8]) {
      const last = map.rowCount(patch, lane) - 1
      Object.assign(patch, map.writeRows(patch, lane, Array.from({ length: 32 }, (_, i) => i % 2 ? last : 0)))
    }
    const checked = beats => bank.readRack({
      rifflelive: { ...slot, on: true, patch: { ...patch, beats } },
    }).rifflelive.patch
    deck.update(checked(24), 30)
    // Cross the full 30-second limit at the lowest sample rate only.
    const size = live.device.bufferFrames
    const blocks = rate === 8000 ? Math.ceil(rate * 30 / size) + 1 : 1
    for (let i = 0; i < blocks; i++) deck.block(0)
    if (rate === 8000) assert.equal(deck.trace.count, 1)
    assert.equal(deck.trace.clipped, true)
    assert.equal(deck.trace.size, rate * 30)

    deck.update(checked(1), 300)
    const period = rate / 5
    const heard = [false, false]
    for (let i = 0; i < 3 * period; i += size) {
      const output = deck.block(i < period ? 0.125 : 0)
      if (i > period && i + size <= 2 * period) {
        output.forEach((channel, side) => { heard[side] ||= channel.some(x => Math.abs(x) > 1e-5) })
      }
    }
    assert.equal(deck.trace.clipped, false)
    assert.equal(deck.trace.size, period)
    assert.ok(deck.trace.count >= 2)
    assert.deepEqual(heard, [true, true])
    assert.deepEqual(deck.trace.rows[4], Array(32).fill(31))
  })
}

test('Riffle ignores nonfinite modulation and clamps extreme edits without stalling capture', t => {
  const sender = bank.fresh('cascade8')
  const receiver = bank.fresh('rifflelive')
  const targets = ['steps', 'smooth', 'gain', 'recall']
  sender.destinations = targets.map(key => 'rifflelive/' + key)
  sender.on = true
  receiver.on = true
  // Set both recalled patterns to one beat so timing changes would be visible as a reset.
  for (const slot of [5, 10]) {
    receiver.patch = { ...receiver.patch, ...map.selectPattern(receiver.patch, slot), beats: 1 }
  }
  const rack = bank.readRack({ cascade8: sender, rifflelive: receiver })
  const saved = structuredClone(rack.rifflelive.patch)
  let raw
  t.mock.method(bank.devices.cascade8, 'modulate', () => raw)
  const deck = insert(t, 8000)
  let count = 0
  const unchanged = targets.map(key => saved[key])
  for (const [value, expected] of [
    [NaN, unchanged], [Infinity, unchanged], [-Infinity, unchanged],
    [1e100, [32, 100, 12, 10]], [-1e100, [2, 0, -24, 0]], [0.5, [17, 50, -6, 5]],
  ]) {
    raw = value
    const patch = bank.routed(rack, 0).rifflelive ?? rack.rifflelive.patch
    assert.deepEqual(targets.map(key => patch[key]), expected, 'modulation ' + value)
    deck.update(patch, 300)
    for (let i = 0; i < 4; i++) deck.block(0.125)
    assert.equal(deck.trace.pattern, patch.recall || saved.slot)
    assert.ok(deck.trace.count > count, 'stalled after modulation ' + value)
    count = deck.trace.count
  }
  assert.deepEqual(rack.rifflelive.patch, saved)
})

test('Riffle rejects invalid stored controls before the processor receives them', () => {
  const slot = bank.fresh('rifflelive')
  for (const change of [{ steps: Infinity }, { smooth: NaN }, { gain: 13 }, { recall: -1 }]) {
    const patch = { ...slot.patch, ...change }
    assert.throws(() => bank.readRack({ rifflelive: { ...slot, patch } }), RangeError)
  }
})

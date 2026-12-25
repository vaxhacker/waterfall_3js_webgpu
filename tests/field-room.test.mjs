import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/sim/field-mic-design'
      export * from './src/sim/field-room-processor'
      export * from './src/sim/field-quad'`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const api = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { capsules, fieldMics, micKey, micKeys, stands, fitMic, placement, moveMic, nudgeMic, wrapAim, arrange,
  fieldFrame, roomDials, fieldRoomProcessor, fieldRoomSource, quadLayout, openQuad } = api
const clean = { ...fieldMics.defaults, audioFieldRigEnable: 1, audioFieldRigWet: 0 }

test('Each of eight stands accepts all thirteen profiles and keeps placement when swapped', () => {
  assert.equal(capsules.filter(m => m.group === 'Vintage').length, 4)
  assert.equal(capsules.filter(m => m.group === 'Modern').length, 4)
  assert.equal(capsules.filter(m => m.pattern === 'sphere').length, 1)
  assert.equal(capsules.length - 1, 13)
  assert.equal(capsules[13].pattern, 'dish')
  assert.equal(new Set(micKeys).size, 106)
  const s = { ...clean }
  for (const n of stands) {
    Object.assign(s, fitMic(s, n, 5))
    const p = placement(s, n)
    for (let model = 1; model < capsules.length; model++) {
      Object.assign(s, fitMic(s, n, model))
      assert.deepEqual(placement(s, n), p)
      assert.equal(fieldFrame(s).mics[n - 1].model.name, capsules[model].name)
    }
  }
  const points = stands.map(n => placement(s, n))
  for (const [i, a] of points.entries()) for (const b of points.slice(i + 1)) {
    assert.ok(Math.hypot(a.x - b.x, a.depth - b.depth) > .18)
  }
})

test('Placement snaps between rails with slack, clamps edges and wraps the aim', () => {
  for (const n of stands) for (const x of [-2, 0, .3, .5, .72, 1, 5]) {
    for (let r = 0; r < 3; r++) for (const depth of [-2, .2, .52, .85, 4]) {
      const patch = moveMic(n, x, depth, r)
      const p = placement({ ...clean, ...patch }, n)
      assert.ok(p.depth >= 0 && p.depth <= 1)
      assert.equal(p.rail, depth < .3 ? 0 : depth > .66 ? 2 : 1)
      assert.equal(p.x, Math.min(1, Math.max(0, x)))
      assert.ok(Math.abs(patch[micKey(n, 'Depth')]) <= 100)
    }
  }
  assert.equal(wrapAim(181), -179)
  assert.equal(wrapAim(-181), 179)
  assert.equal(wrapAim(720), 0)
  assert.equal(moveMic(1, .5, .375, 1).audioFieldMic1Rail, 1)
  assert.equal(moveMic(1, .5, .375, 0).audioFieldMic1Rail, 0)
  for (const x of [0, 15, 33, 50, 65, 80, 100]) {
    const s = { ...clean, audioFieldMic1Across: x, audioFieldMic1Rail: 0 }
    for (const dy of [1, -1]) {
      const seen = new Set()
      for (let i = 0; i < 120; i++) {
        seen.add(placement(s, 1).rail)
        Object.assign(s, nudgeMic(s, 1, 0, dy))
      }
      assert.equal(seen.size, 3, `keys cross both gaps at ${x}%`)
    }
  }
})

test('Solo previews muted stands, deletion clears solo, the last removal returns to tape', () => {
  const s = { ...arrange(2), audioFieldMic1Mute: 1 }
  assert.equal(fieldFrame(s).mics[0], null)
  s.audioFieldRigListen = 1
  assert.equal(fieldFrame(s).mics.filter(Boolean).length, 1)
  assert.ok(fieldFrame(s).mics[0])
  Object.assign(s, fitMic(s, 1, 0))
  assert.equal(s.audioFieldRigListen, 0)
  assert.ok(fieldFrame(s).mics[1])
  s.audioFieldRigReturn = 1
  Object.assign(s, fitMic(s, 2, 0))
  assert.equal(s.audioFieldRigReturn, 0)
  assert.equal(s.audioFieldRigEnable, 0)
  for (let i = 0; i < 6; i++) assert.equal(fieldFrame(arrange(i)).mics.filter(Boolean).length, [1, 1, 2, 1, 2, 8][i])
})

test('Room controls duplicate the current scene or fixed room before manual adjustment', () => {
  const area = { decay: 2.24, cutoff: 4100, scatter: .61, predelay: .042 }
  for (let i = 0; i < 5; i++) {
    const s = { ...clean, audioFieldRigSpace: i }
    const from = fieldFrame(s, area).space
    const custom = fieldFrame({ ...s, ...roomDials(s, area), audioFieldRigSpace: 4 }).space
    assert.equal(from.decay, custom.decay)
    assert.equal(from.diffuse, custom.diffuse)
    assert.ok(Math.abs(from.pre - custom.pre) < .00001)
    assert.ok(Math.abs(from.cutoff - custom.cutoff) / from.cutoff < .016)
    if (i === 0) assert.equal(from.decay, area.decay)
  }
})

function processor(rate, s) {
  let Processor
  const levels = []
  class Worklet {
    constructor() { this.port = { postMessage: data => levels.push(data.slice()) } }
  }
  const register = (id, type) => {
    assert.equal(id, fieldRoomProcessor)
    Processor = type
  }
  // Exercise the same registered worklet as the live scene, including its port.
  new Function('sampleRate', 'AudioWorkletProcessor', 'registerProcessor', fieldRoomSource())(rate, Worklet, register)
  const work = new Processor({ processorOptions: fieldFrame(s) })
  return {
    work, levels,
    tune: next => work.port.onmessage({ data: next && fieldFrame(next) }),
    play(channel, frames = 2048, amplitude = .25, fill = false) {
      const channels = Array.isArray(channel) ? channel : [channel]
      const result = [new Float32Array(frames), new Float32Array(frames)]
      for (let offset = 0; offset < frames; offset += 128) {
        const block = Array.from({ length: 6 }, () => new Float32Array(128))
        if (!offset) for (const ch of channels) if (ch >= 0) block[ch][0] = amplitude
        if (fill) for (const track of block) for (let i = 0; i < 128; i++) track[i] = amplitude * Math.sin((offset + i) / 7)
        assert.ok(work.process([block.slice(0, 2), block.slice(2)], [result.map(a => a.subarray(offset, offset + 128))]))
      }
      return result
    },
  }
}
const energy = track => track.reduce((sum, x) => sum + x * x, 0)
const total = pair => energy(pair[0]) + energy(pair[1])
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`)

test('quarter turns put the front and rear of a quad take in opposite ears on each stereo rig', () => {
  for (const id of [8, 9, 12]) for (const aim of [-90, 90]) {
    const rig = processor(48000, { ...clean, audioFieldMic1Model: id, audioFieldMic1Aim: aim })
    for (const ch of [0, 1, 2, 3, 4, 5]) {
      const pair = rig.play(ch)
      // Both stereo inputs and the first two quad inputs face the waterfall.
      // Facing right puts the waterfall on the left. A half turn exchanges ears.
      const ear = (aim > 0) === (ch < 4) ? 0 : 1
      assert.ok(energy(pair[ear]) > 10 * energy(pair[1 - ear]), `${capsules[id].name} at ${aim}°, input ${ch}`)
    }
  }
})

test('a ribbon reverses polarity at the rear and cancels equal front and rear pressure at the centre', () => {
  // Centre the stand between the four source positions with the axis horizontal.
  const s = { ...clean, audioFieldMic1Model: 1, audioFieldMic1Height: 125,
    audioFieldMic1Depth: -100 * (placement(clean, 1).depth - .5) / .145 }
  const impulse = ch => processor(48000, s).play(ch)
  for (const side of [0, 1]) {
    const front = impulse(2 + side)[side]
    const rear = impulse(4 + side)[side]
    assert.ok(front[0] > 0 && rear[0] < 0)
    assert.ok(total(impulse([2 + side, 4 + side])) < 1e-12)
    const sideways = processor(48000, { ...s, audioFieldMic1Aim: side ? -45 : 45 })
    assert.ok(total(sideways.play(2 + side)) < 1e-12)
  }
})

for (const rate of [44100, 48000, 96000]) {
  test(`${rate} Hz · stereo, four discrete directions, figure eight and independent sphere rotation`, () => {
    const run = (id, aim, ch) => processor(rate, { ...clean, audioFieldMic1Model: id, audioFieldMic1Aim: aim }).play(ch)
    for (let id = 1; id < capsules.length; id++) {
      for (let ch = 0; ch < 6; ch++) {
        const [left, right] = run(id, 0, ch)
        const sum = energy(left) + energy(right)
        assert.ok(Number.isFinite(sum) && sum > 1e-10)
        assert.equal(energy(left) > energy(right), ch % 2 === 0)
      }
    }
    for (let ch = 2; ch <= 5; ch++) {
      const target = [-45, 45, -135, 135][ch - 2]
      const front = total(run(6, target, ch))
      const back = total(run(6, wrapAim(target + 180), ch))
      const difference = 10 * Math.log10(front / back)
      assert.ok(difference > 23, `${ch} rejection ${difference} dB`)
      // The dish should isolate one edge more tightly than the shotgun,
      // while still picking up a source when aimed at it.
      const off = wrapAim(target + 45 * Math.sign(target))
      const aimed = total(run(13, target, ch))
      assert.ok(aimed > .3 * front)
      assert.ok(total(run(13, off, ch)) / aimed < .55 * total(run(6, off, ch)) / front)
      assert.ok(aimed > 500 * total(run(13, wrapAim(target + 180), ch)))
      assert.ok(total(run(1, target, ch)) > 4 * total(run(1, wrapAim(target + 90), ch)))
      close(total(run(7, target, ch)), total(run(7, 0, ch)))
      const [left, right] = run(9, 0, ch)
      const [turnL, turnR] = run(9, 180, ch)
      close(energy(left), energy(turnR))
      close(energy(right), energy(turnL))
    }
    const a = { ...clean, audioFieldMic1Model: 9, audioFieldMic2Model: 9, audioFieldMic2Aim: 180 }
    const [l, r] = processor(rate, a).play(3)
    close(energy(l), energy(r))
  })
  test(`${rate} Hz · the shared return arrives after pre-delay and decays with no new input`, () => {
    const only = { ...clean, audioFieldRigSpace: 4, audioFieldRigReturn: 1, audioFieldRigPre: 37, audioFieldRigDecay: .7 }
    const p = processor(rate, only)
    const out = p.play(0, rate)
    const onset = out[0].findIndex(v => v !== 0)
    assert.ok(Math.abs(onset / rate - .037) <= 1.01 / rate)
    assert.ok(energy(out[0].subarray(Math.round(rate * .06), Math.round(rate * .25))) > 1e-7)
    assert.ok(energy(out[0].subarray(Math.round(rate * .8))) < 1e-9)
    assert.ok(p.levels[0][0] > 0 && p.levels.at(-1)[0] === 0)
    assert.equal(total(processor(rate, { ...only, audioFieldMic1Send: 0 }).play(0)), 0)
    assert.equal(total(processor(rate, { ...clean, audioFieldMic1Mute: 1 }).play(0)), 0)
    assert.equal(total(processor(rate, { ...clean, audioFieldMic1Level: -60 }).play(0)), 0)
    const high = { ...arrange(5), audioFieldRigDecay: 6.2, audioFieldRigWet: 99 }
    for (const n of stands) high[micKey(n, 'Level')] = 6
    p.tune(high)
    for (const ear of p.play(0, rate / 2, 1, true)) assert.ok(ear.every(v => Number.isFinite(v) && Math.abs(v) <= 1))
    p.tune(null)
    assert.equal(p.work.process([], []), false)
  })
}

function wave({ rate = 16000, bits = 24, codec = 1, mask, seconds = 2, channels = 4, invalid = false } = {}) {
  const stride = bits / 8 * channels, size = rate * seconds * stride
  const fmt = mask === undefined ? 16 : 40
  // An unknown, odd-sized metadata chunk before fmt must be skipped with its pad byte.
  const data = Buffer.alloc(38 + fmt + size)
  data.write('RIFF', 0)
  data.writeUInt32LE(data.length - 8, 4)
  data.write('WAVEJUNK', 8)
  data.writeUInt32LE(1, 16)
  data.write('fmt ', 22)
  data.writeUInt32LE(fmt, 26)
  data.writeUInt16LE(mask === undefined ? codec : 65534, 30)
  data.writeUInt16LE(channels, 32)
  data.writeUInt32LE(rate, 34)
  data.writeUInt32LE(rate * stride, 38)
  data.writeUInt16LE(stride, 42)
  data.writeUInt16LE(bits, 44)
  if (mask !== undefined) {
    data.writeUInt16LE(22, 46)
    data.writeUInt16LE(bits, 48)
    data.writeUInt32LE(mask, 50)
    data.writeUInt32LE(codec, 54)
    data.set([0, 0, 16, 0, 128, 0, 0, 170, 0, 56, 155, 113], 58)
  }
  data.write('data', 30 + fmt)
  data.writeUInt32LE(size, 34 + fmt)
  for (let i = 0; i < seconds; i++) for (let c = 0; c < channels; c++) {
    const where = 38 + fmt + i * rate * stride + c * bits / 8
    const sample = (c % 2 ? -1 : 1) * (c + 1) / 8 + i / 256
    if (codec === 3) data.writeFloatLE(invalid ? NaN : sample, where)
    else data.writeIntLE(sample * 2 ** (bits - 1), where, bits / 8)
  }
  return new Blob([data])
}
const ctx = { createBuffer(channels, length, sampleRate) {
  const tracks = Array.from({ length: channels }, () => new Float32Array(length))
  return { numberOfChannels: channels, length, sampleRate, getChannelData(i) { return tracks[i] } }
} }
test('Local quad WAV keeps signs and channel order across PCM and float encodings', async () => {
  for (const options of [{ bits: 16 }, { bits: 24 }, { bits: 32 }, { bits: 32, codec: 3 }, { mask: 0x33 }, { mask: 0x603 }]) {
    const b = await openQuad(ctx, wave(options), 0)
    assert.equal(b.numberOfChannels, 4)
    assert.deepEqual([0, 1, 2, 3].map(i => b.getChannelData(i)[0]), [.125, -.25, .375, -.5])
  }
})
test('Quad reader bounds large recordings and respects the selected start', async () => {
  const file = wave({ seconds: 35 })
  const b = await openQuad(ctx, file, 3)
  assert.equal(b.length, 30 * b.sampleRate)
  assert.equal(b.getChannelData(0)[0], .125 + 3 / 256)
  assert.equal(b.getChannelData(0)[29 * b.sampleRate], .125 + 32 / 256)
  await assert.rejects(openQuad(ctx, file, 34))
  await assert.rejects(openQuad(ctx, file, NaN))
})
test('Rejects mono, stereo, unsupported layout, short and truncated WAV, nonfinite float and compressed files', async () => {
  for (const options of [{ channels: 1 }, { channels: 2 }, { mask: 0xf }, { seconds: 1 }, { codec: 85 }, { rate: 8000 }]) {
    await assert.rejects(quadLayout(wave(options)))
  }
  await assert.rejects(openQuad(ctx, wave({ bits: 32, codec: 3, invalid: true }), 0))
  await assert.rejects(quadLayout(wave().slice(0, 1024)))
  await assert.rejects(quadLayout(new Blob(['not audio'])))
})

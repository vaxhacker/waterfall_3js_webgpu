import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, modules } from './music-dsp.mjs'

const { mist, reed, sieve, inserts } = await modules({
  mist: 'constellation/highmist', reed: 'constellation/bentreed', sieve: 'constellation/icesieve',
  inserts: 'constellation/inserts',
})

test('a hosted High Mist failure after startup invalidates that offline reading', async t => {
  const old = globalThis.AudioWorkletNode
  t.after(() => {
    if (old === undefined) delete globalThis.AudioWorkletNode
    else globalThis.AudioWorkletNode = old
  })
  let worklet
  const node = () => ({
    context: ctx, gain: { cancelScheduledValues() {} },
    connect(to) { return to }, disconnect() {},
  })
  const ctx = {
    sampleRate: 48000, currentTime: 0, createGain: node,
    audioWorklet: { async addModule() {} }, startRendering() {},
  }
  globalThis.AudioWorkletNode = class {
    constructor(context, name) {
      assert.equal(context, ctx)
      assert.equal(name, 'wf-highmist')
      Object.assign(this, node(), { port: { postMessage() {}, close() {} } })
      worklet = this
    }
  }
  const highmist = { strip: 'Master', index: 0, on: true, level: 100, patch: defaults(mist.device) }
  const processors = new inserts.StripProcessors(() => ({ highmist }))
  const clock = processors.clock(ctx)
  clock.update({}, 440, 120)
  clock.begin(0)
  const hosted = processors.order.Master[0].create(node())
  hosted.update(true)
  await hosted.ready
  clock.check()
  worklet.onprocessorerror()
  assert.throws(() => clock.check(), /High Mist Inn processor unavailable/)
  hosted.update(false)
  clock.check()
  hosted.close()
  assert.equal(worklet.onprocessorerror, null)
  assert.equal(clock.listeners.size, 0)
})

test('High Mist records an offline script callback error even when the host catches it', () => {
  const node = () => ({ connect() {}, disconnect() {} })
  const script = node()
  const room = mist.create({ sampleRate: 48000, createGain: node, createScriptProcessor: () => script }, node())
  assert.equal(room.unavailable, false)
  const bad = { getChannelData() { throw Error('Missing render channel') } }
  assert.throws(() => script.onaudioprocess({ inputBuffer: bad }), /Missing render channel/)
  assert.equal(room.unavailable, true)
  room.close()
  assert.equal(script.onaudioprocess, null)
})

// With feedback disabled, the left input reaches the left output via line 6
// alone. The right input does the same via line 5. This isolates each diffuser
// without replacing anything in the production processor.
function reflection(rate, channel, start, end = start) {
  const room = mist.mistKernel(rate)
  function update(diffuse) {
    const plan = mist.roomPlan({
      ...defaults(mist.device), pre: 0, pitch: 0, mod: 0, damp: 0, width: 100,
      hp: 0, bell: 0, lp: 0, limit: 0, diffuse,
    }, rate)
    plan.decay.fill(0)
    room.update(plan)
  }
  const buffers = Array.from({ length: 4 }, () => new Float32Array(rate / 2))
  buffers[channel][0] = 1
  update(start)
  room.process(...buffers.map(x => x.subarray(0, 128)))
  update(end)
  room.process(...buffers.map(x => x.subarray(128)))
  const out = buffers[channel + 2]
  return {
    onset: out.findIndex(Boolean),
    energy: out.reduce((sum, x) => sum + x * x, 0),
    peak: out.reduce((max, x) => Math.max(max, Math.abs(x)), 0),
  }
}

for (const rate of [44100, 48000, 96000]) {
  test(`High Mist Inn spreads a click and preserves its energy through diffusion edits at ${rate} Hz`, () => {
    for (const channel of [0, 1]) {
      const direct = reflection(rate, channel, 0)
      const spread = reflection(rate, channel, 66)
      const ms = channel ? [3.17, 5.09, 7.61] : [2.91, 4.73, 8.29]
      assert.equal(direct.onset - spread.onset, ms.reduce((n, t) => n + Math.round(t * rate / 1000), 0))
      assert.ok(spread.peak < 0.3 * direct.peak)
      for (const response of [spread, reflection(rate, channel, 0, 100), reflection(rate, channel, 100, 0)]) {
        assert.ok(Math.abs(response.energy / direct.energy - 1) < 1e-5)
      }
    }
  })
}

test('High Mist holds the pre-delay of the first frozen hit when a later edit moves the tap', () => {
  const rate = 48000
  function frozen(pre, change, extra) {
    const room = mist.mistKernel(rate)
    const plan = ms => mist.roomPlan({ ...defaults(mist.device), freeze: 1, pre: ms }, rate)
    const input = new Float32Array(rate * 1.25), left = input.slice(), right = input.slice()
    input[512] = .5
    if (extra) input[512 + .08 * rate] = -.7
    const edit = 512 + .005 * rate
    room.update(plan(pre))
    room.process(input.subarray(0, edit), undefined, left.subarray(0, edit), right.subarray(0, edit))
    room.update(plan(change))
    room.process(input.subarray(edit), undefined, left.subarray(edit), right.subarray(edit))
    return [left, right]
  }
  for (const [pre, change] of [[100, 1000], [1000, 0]]) {
    const steady = frozen(pre, pre, false), edited = frozen(pre, change, true)
    for (const [ear, wet] of steady.entries()) {
      assert.ok(wet.some(Boolean))
      assert.ok(wet.every((x, i) => x === edited[ear][i]), 'the first hit stays and the later hit is excluded')
    }
  }
})

// Each of these leaves silence behind when its processor crashes. The song pauses and names
// the device, but only while it is switched on and its Mix is up.
for (const [id, unit] of Object.entries({ highmist: mist, bentreed: reed, icesieve: sieve })) {
  test('live playback misses a crashed rack effect while it is heard: ' + unit.device.title, async t => {
    const old = globalThis.AudioWorkletNode
    t.after(() => {
      if (old === undefined) delete globalThis.AudioWorkletNode
      else globalThis.AudioWorkletNode = old
    })
    const param = () => new Proxy({ value: 0 }, { get: (p, key) => (key in p ? p[key] : () => {}) })
    const node = () => ({
      context: ctx, gain: param(), pan: param(), frequency: param(), Q: param(), delayTime: param(),
      connect(to) { return to }, disconnect() {},
    })
    const ctx = new Proxy({ sampleRate: 48000, currentTime: 1, state: 'running', audioWorklet: { async addModule() {} } }, {
      get: (c, key) => (key in c ? c[key] : String(key).startsWith('create') ? node : undefined),
      has: (c, key) => key in c,
    })
    let worklet
    globalThis.AudioWorkletNode = class {
      constructor() {
        Object.assign(this, node(), { parameters: new Map(), port: { postMessage() {}, close() {} } })
        worklet = this
      }
    }
    const slot = { strip: 'Master', index: 0, on: true, level: 100, patch: defaults(unit.device) }
    const processors = new inserts.StripProcessors(() => ({ [id]: slot }))
    processors.clock(ctx).update({}, 440, 120)
    const hosted = processors.order.Master[0].create(node())
    hosted.update(true)
    await hosted.ready
    assert.equal(hosted.missing, undefined)
    worklet.onprocessorerror()
    assert.equal(hosted.missing, unit.device.title)
    slot.level = 0
    hosted.update(true)
    assert.equal(hosted.missing, undefined, 'nothing of it is in the mix')
    slot.level = 100
    slot.on = false
    assert.equal(hosted.missing, undefined, 'switched off, and the mixer has not run since')
    slot.on = true
    hosted.update(false)
    assert.equal(hosted.missing, undefined, 'switched off')
    hosted.close()
  })
}

for (const rate of [32000, 44100, 48000, 88200, 96000]) {
  test('High Mist keeps a steady frozen tone level across a large cutoff move at ' + rate, () => {
    const room = mist.mistKernel(rate)
    const patch = { ...defaults(mist.device), freeze: 1, hp: 0, bell: 0, lp: 1, lpQ: .71, width: 100, limit: 0, mod: 0, pitch: 0 }
    const plan = mist.roomPlan({ ...patch, lpHz: 12000 }, rate)
    room.update(plan)
    room.load(plan.lengths.map((n, i) => new Float32Array(n).fill(i === 1 ? .25 : 0)))
    const block = n => {
      const left = new Float32Array(n), right = new Float32Array(n)
      room.process(undefined, undefined, left, right)
      return Math.max(...left.map(Math.abs), ...right.map(Math.abs))
    }
    const before = block(128)
    room.update(mist.roomPlan({ ...patch, lpHz: 20 }, rate))
    const after = block(Math.ceil(rate * .015))
    assert.ok(before > .01 && after > .01 && after <= before * 1.1, 'peak ' + before + ' to ' + after)
  })

  test('High Mist freezes the last frame of the first 50 ms and no more at ' + rate, () => {
    for (const pre of [0, 100]) {
      function frozen(at) {
        const room = mist.mistKernel(rate)
        room.update(mist.roomPlan({
          ...defaults(mist.device), freeze: 1, pre, diffuse: 0, hp: 0, bell: 0, lp: 0, limit: 0, mod: 0, pitch: 0,
        }, rate))
        const input = new Float32Array(Math.ceil(rate * .35))
        input[0] = .00002
        if (at) input[at] = .8
        room.process(input, undefined, input.slice(), input.slice())
        return room.held()
      }
      const end = Math.round(rate * .05)
      const inside = frozen(end - 1)
      assert.ok(inside.some(line => line.some(x => Math.abs(x) > .01)), 'last frame lost at pre-delay ' + pre)
      assert.deepEqual(frozen(end), frozen(0))
    }
  })
}

test('High Mist waits for shimmer to settle before saving a frozen room', () => {
  const rate = 48000
  const room = mist.mistKernel(rate)
  const patch = { ...defaults(mist.device), freeze: 0, mod: 0, pitch: 12, shimmer: 100 }
  const pass = frames => room.process(undefined, undefined, new Float32Array(frames), new Float32Array(frames))
  room.update(mist.roomPlan(patch, rate))
  pass(128)
  room.update(mist.roomPlan({ ...patch, freeze: 1 }, rate))
  pass(128)
  assert.equal(room.held(), undefined)
  pass(rate / 4)
  assert.equal(room.held().length, 8)
  assert.equal(room.held(), undefined)
})

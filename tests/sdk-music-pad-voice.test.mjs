import assert from 'node:assert/strict'
import { test } from 'node:test'
import { modules, rate, tone } from './music-dsp.mjs'

const { pads, engine, model, kits } = await modules({
  kits: 'devices/legowelt-pads',
  pads: 'devices/pad-voice', engine: 'devices/one-engine', model: 'devices/one-model',
})
const data = tone(331, rate)
const sound = { rate, left: data, right: data }
const start = (patch, turn = 0, velocity = 103) => new pads.PadVoice(rate, {
  patch, sound, turn, velocity, note: 36, tempo: 127, root: 440,
})

function watchSettings(t) {
  const states = []
  const receive = engine.Reader.prototype.receive
  t.mock.method(engine.Reader.prototype, 'receive', function (message) {
    if (message.type === 'load' || message.type === 'set') states.push(message.s)
    return receive.call(this, message)
  })
  return states
}

test('a quiet banked hit transfers only the layers that pass the gate', () => {
  const patch = { preset: 0 }
  for (let pad = 0; pad < 16; pad++) {
    patch['note' + pad] = 36
    patch['p' + pad + '.sensitivity'] = pad ? 101 : 1
  }
  const sent = new Set()
  const strike = velocity => structuredClone(kits.padStrikeMessage(patch, 52, sent, velocity))
  const soft = strike(100)
  assert.deepEqual(soft.sounds.map(([pad]) => pad), [0])
  assert.equal(sent.size, 1)
  for (let i = 0; i < 16; i++)
    assert.deepEqual(pads.padSettings(soft.patch, i), pads.padSettings(patch, i))
  assert.deepEqual(strike(101).sounds.map(([pad]) => pad), Array.from({ length: 15 }, (_, i) => i + 1))
  assert.equal(sent.size, 16)
  assert.deepEqual(strike(127).sounds, [])
})

test('Drumwelt skips rejected layer settings in preroll and on the audio thread', () => {
  const patch = { preset: 0 }
  for (let pad = 0; pad < 16; pad++) {
    patch['note' + pad] = 36
    patch['p' + pad + '.sensitivity'] = pad ? 101 : 1
  }
  const soft = new Proxy(patch, {
    get(target, key) {
      if (/^p[1-9]/.test(key)) assert.ok(key.endsWith('.sensitivity'), key)
      return target[key]
    },
  })
  const turns = new Uint32Array(16)
  const player = new kits.PadPlayer(rate, 440, turns)
  const hit = { note: 52, at: 0, velocity: 100, length: 1 }
  player.count(soft, hit)
  const voices = player.prepare(soft, 120, 'soft', hit, 1200)
  assert.deepEqual(voices.map(v => v.pad), [0])
  assert.deepEqual([...turns], [2, ...Array(15).fill(0)])
  const loud = player.prepare(patch, 120, 'loud', { ...hit, velocity: 101 }, 1200)
  assert.deepEqual(loud.map(v => v.pad), Array.from({ length: 16 }, (_, i) => i))
})

test('a compact worklet strike reconstructs every factory pad and its banked layers', () => {
  const defaults = Object.fromEntries(kits.pads.dials.map(d => [d.key, d.value]))
  for (const { patch } of kits.pads.presets) {
    const sent = new Set(Array.from({ length: 16 }, (_, i) => patch.preset * 16 + i))
    const kit = { ...defaults, ...patch }
    for (let pad = 0; pad < 16; pad++) {
      const layer = (pad + 3) % 16
      const note = 36 + pad
      const full = { ...kit, ['note' + layer]: note, ['p' + pad + '.level']: pad }
      const message = structuredClone(kits.padStrikeMessage(full, note + 16, sent))
      assert.equal(message.patch.preset, patch.preset)
      assert.deepEqual(message.sounds, [])
      assert.deepEqual(pads.padsFor(message.patch, note + 16), pads.padsFor(full, note + 16))
      for (const i of [pad, layer]) assert.deepEqual(pads.padSettings(message.patch, i), pads.padSettings(full, i))
    }
  }
})

test('live strikes need no whole-pad copies and match full One Wave normalization', t => {
  const states = watchSettings(t)
  for (const fields of [
    {},
    { chop: 16, slice: 4, start: 42.3, end: 43.3, cut2: 92, cut3: 21, jitter: 19.5 },
    { play: 2, pick: 1, chop: 3, loopStart: 12.34, loopEnd: 89.72, seed: 707, drift: 91 },
    { play: 1, pick: 2, chop: 8, pan: -63, route1Source: 2, route1Target: 5, route1Depth: 83 },
    { pick: 3, chop: 6, curve: -12, accent: 710, transpose: 23, fine: 65, warp: 4, warpRatio: 157.3 },
  ]) {
    const patch = Object.freeze({ ...pads.padSettings({}, 0), ...fields })
    const guarded = new Proxy(patch, { ownKeys() { throw Error('copied the full pad') } })
    for (const turn of [0, 1, 7]) {
      const { voice, slice } = pads.strike(patch, 103, turn)
      assert.equal(voice.seed, patch.seed)
      assert.equal(voice.chop, patch.chop)
      const full = {}
      for (const { key } of model.waveDials) if (voice[key] !== undefined) full[key] = voice[key]
      const expected = engine.settingsFor(full, 127)
      for (const key of ['start', 'end', 'loopStart', 'loopEnd']) expected[key] = voice[key]
      assert.equal(start(guarded, turn).slice, slice)
      assert.deepEqual(states.at(-1), expected)
    }
  }
})

test('Warp edits keep independent strikes and preserve non-Warp overrides and trim precision', t => {
  const states = watchSettings(t)
  const patch = { ...pads.padSettings({}, 0), warp: 4, warpRatio: 122.5, filter: 1, cutoff: 4630,
    play: 2, chop: 5, pick: 1, jitter: 7.2, drift: 337, loopStart: 12.34, loopEnd: 78.91 }
  const first = start(patch, 0)
  start(patch, 1)
  const original = structuredClone(states)
  assert.notEqual(states[0].patch, states[1].patch)
  assert.notEqual(states[0].start, states[1].start)
  first.warp({ ...patch, warpRatio: 142.39, cutoff: 570 }, 135)
  assert.equal(states.length, 3)
  assert.deepEqual(states.slice(0, 2), original)
  const next = model.normalizeWave({ ...original[0].patch, warpRatio: 142.39 })
  assert.deepEqual(states[2], { ...original[0], patch: next, tempo: 135 })
  first.warp(next, 135)
  assert.equal(states.length, 3, 'unchanged Warp settings leave the reader alone')
})

test('sparse sampler overrides retain invalid value and tone checks', () => {
  const patch = pads.padSettings({}, 0)
  assert.throws(() => start({ ...patch, tone: -1 }), /Unknown One Wave tone/)
  assert.throws(() => start({ ...patch, lfo1Rate: NaN }), /Invalid/)
  const playing = start(patch)
  assert.throws(() => playing.warp({ ...patch, warpRatio: Infinity }, 120), /Invalid/)
})

test('ringing voices no longer read the strike patch between blocks', () => {
  const patch = { ...pads.padSettings({}, 0), chop: 3, slice: 2, crush: 83, holdFrames: 19, pan: 45 }
  const { proxy, revoke } = Proxy.revocable(patch, {})
  const voice = start(proxy)
  const reference = start(patch)
  revoke()
  const read = (voice, size) => {
    const l = new Float32Array(size), r = new Float32Array(size)
    voice.render(l, r)
    return [l, r]
  }
  for (const size of [29, 128, 63, 512]) {
    const rendered = read(voice, size)
    assert.ok(rendered[0].some(x => x !== 0))
    assert.deepEqual(rendered, read(reference, size))
  }
})

test('the score renderer leaves a cleared rest alone and still protects existing stereo', () => {
  const player = new kits.PadPlayer(rate, 440)
  const plane = new Proxy(new Float32Array(1024), {
    get(target, key) {
      if (key === 'length') return target.length
      assert.fail('read the silent tail at frame ' + key)
    },
  })
  player.render(plane, plane, 29, 900, true)
  assert.equal(player.clockFrame, 871)
  const left = Float32Array.of(2, 2, 2), right = Float32Array.of(1, 1, 1)
  player.render(left, right, 1, 2)
  assert.equal(left[0], 2)
  assert.equal(left[2], 2)
  assert.ok(left[1] <= 1 && left[1] > .95)
  assert.equal(right[1], left[1] / 2)
})

test('a center pad at unity uses the reader output without a second stereo pass', t => {
  let reads = 0
  const watch = plane => new Proxy(plane, {
    get(target, key) {
      if (key !== 'length') reads++
      return target[key]
    },
  })
  t.mock.method(engine.Reader.prototype, 'renderBlock', (l, r, _stop, amp) => {
    l[0] = .25
    r[0] = -.5
    if (amp) amp[0] = .5
    return 1
  })
  for (const edit of [{}, { pan: -33 }, { level: 80 }, { crush: 45 }, { chop: 3 }]) {
    const voice = start({ ...pads.padSettings({}, 0), ...edit })
    const l = Float32Array.of(0), r = Float32Array.of(0)
    reads = 0
    voice.render(watch(l), watch(r))
    if (!Object.keys(edit).length) {
      assert.equal(reads, 0)
      assert.deepEqual([l[0], r[0]], [.25, -.5])
    } else assert.ok(reads > 0)
  }
})

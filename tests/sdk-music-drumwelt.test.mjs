import assert from 'node:assert/strict'
import { sameSamples } from './transport/pcm.mjs'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import {
  MusicDocuments, MusicProject, MusicTransport, catalog, device, deviceBank, names, breaks, constellation, padSound, padVoice, patchFor, prepared, programsFor, renderDevices,
  test, undoOf,
} from './midi/programs.mjs'

const key = 'chain:legowelt'
const kits = [
  'Ruby Dub', 'Miami Laser', 'FM Arcade', 'DX Basement', 'DX Bazaar',
  'FM Parlor', 'FM Toybox', 'Acid Shed', 'Night Shift', 'Laser Mill',
  'DX Furnace', 'Wizard Loft', 'Wolf Room', 'Noise Annex',
]
const model = () => {
  const drum = deviceBank.get('legowelt')
  assert.ok(drum, 'DRUMWELT is always present, even without a document or a private sound pack')
  return drum
}
const hit = (note, at = 0, length = 1, velocity = 111) => ({ note, at, length, velocity })
const sounds = data => data.some(x => Math.abs(x) > 0.00001)
function stereo(notes, patch = {}, controls = [], rate = 12000, opening) {
  const d = model()
  const left = new Float32Array(rate / 2), right = new Float32Array(left.length)
  d.render(Object.freeze(patchFor(d, patch)), {
    rate, root: 440, length: 4, channel: 1, tempo: 120, scheduled: true,
    notes, controls, sources: [], left, right, opening, loop: !!opening,
  })
  for (const data of [left, right]) assert.ok(data.every(x => Number.isFinite(x) && Math.abs(x) <= 1))
  return [left, right]
}
const play = (...args) => stereo(...args)[0]

let processorCode
async function preview(rate, turns = new Uint32Array(16), gain = 1, overrides = {}) {
  if (!processorCode) {
    const { outputFiles } = await build({
      entryPoints: ['examples/mixer/waterfallmusic/devices/pad-processor.ts'],
      bundle: true, write: false, format: 'iife', target: 'es2022', minify: true,
    })
    processorCode = outputFiles[0].text
    assert.ok(processorCode.length < 200000, 'the worklet does not ship a second copy of the drum bank')
  }
  const replies = []
  let Processor
  const scope = {
    // The host structuredClone below creates its buffers in this realm.
    ArrayBuffer, Float32Array,
    ...overrides,
    currentFrame: 0, sampleRate: rate,
    AudioWorkletProcessor: class { port = { postMessage: data => replies.push(structuredClone(data)) } },
    registerProcessor(name, ctor) { assert.equal(name, 'music-pad'); Processor = ctor },
  }
  // Worklet globals do not include a document, timers or an atob decoder.
  runInNewContext(processorCode, scope)
  const node = new Processor({ processorOptions: { root: 440, turns, gain } })
  assert.deepEqual(replies.shift(), { type: 'ready' })
  const post = data => node.port.onmessage({ data: structuredClone(data) })
  const read = (frames = 128, clock = scope.currentFrame) => {
    scope.currentFrame = clock
    const left = new Float32Array(frames), right = new Float32Array(frames)
    const active = node.process([], [[left, right]])
    scope.currentFrame += frames
    assert.ok(left.every(Number.isFinite) && right.every(Number.isFinite))
    return { left, right, active }
  }
  return { replies, post, read }
}

test('fast pad strikes reuse filtered samples until a new recording replaces that pad', async () => {
  // At 120 BPM, 1/16 of a beat is 1500 frames. Reading one second in
  // that time needs exactly one half-rate level before interpolation.
  const rate = 48000
  let levels = 0
  const arrays = new Proxy(Float32Array, {
    construct(target, args) {
      if (args[0] === rate / 2 - 1) levels++
      return Reflect.construct(target, args)
    },
  })
  const cached = await preview(rate, undefined, 1, { Float32Array: arrays })
  const fresh = await preview(rate)
  const patch = { preset: 0, 'p0.warp': 3, 'p0.warpBeats': 0.0625 }
  const left = Float32Array.from({ length: rate }, (_, i) => Math.sin(i / 43) * 0.4)
  const sound = { id: 'pad-1', rate, left, right: left }
  const strike = (rev, replace) => {
    const down = { type: 'down', rev, key: String(rev), at: 0, note: 36, velocity: 111, tempo: 120, patch }
    cached.post({ ...down, sounds: replace ? [[0, sound]] : [] })
    fresh.post({ ...down, sounds: [[0, sound]] })
    const actual = cached.read()
    const reference = fresh.read()
    assert.deepEqual(actual.left, reference.left)
    assert.deepEqual(actual.right, reference.right)
    assert.ok(sounds(actual.left))
  }
  strike(1, true)
  assert.equal(levels, 1)
  for (let rev = 2; rev <= 8; rev++) strike(rev, false)
  assert.equal(levels, 1, 'no new full-recording allocation on a repeated strike')
  left.reverse()
  strike(9, true)
  strike(10, false)
  assert.equal(levels, 2, 'a replacement has its own filtered recording')
})

test('a layered strike and a held banked key only read the settings of sounding pads', () => {
  const drum = model()
  const full = Object.freeze(patchFor(drum, { preset: 1, note1: 36, 'p1.level': 37, 'p3.pan': -25 }))
  const selected = new Set([0, 1, 3])
  const relevant = key => !key.includes('.') || selected.has(Number(key.slice(1, key.indexOf('.'))))
  const patch = new Proxy(full, {
    ownKeys() { throw Error('scanned the entire kit') },
    get(target, key) {
      assert.ok(relevant(key), 'unrelated setting ' + key)
      return target[key]
    },
  })
  const heard = drum.audiblePatch(patch, [{ notes: [hit(36)], held: [hit(55)] }])
  assert.deepEqual(heard, Object.fromEntries(Object.entries(full).filter(([key]) => relevant(key))))
  for (const pad of selected) assert.deepEqual(padVoice.padSettings(heard, pad), padVoice.padSettings(full, pad))
  assert.deepEqual(drum.audiblePatch({ note1: 36, 'p1.level': 0, 'p2.pan': 42 }, [{ notes: [hit(36)] }]),
    { note1: 36, 'p1.level': 0 })
})

test('the worklet reports a failed Warp setup and silences a trapped search', async () => {
  let seed = 113
  const left = Float32Array.from({ length: 12000 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296 - .5
  })
  const trap = {
    Module: WebAssembly.Module, Memory: WebAssembly.Memory,
    Instance: class {
      constructor(module) {
        const { memory } = new WebAssembly.Instance(module).exports
        this.exports = { memory, score() { throw new WebAssembly.RuntimeError('injected search trap') } }
      }
    },
  }
  for (const wasm of [undefined, trap]) {
    const { post, replies, read } = await preview(48000, undefined, .5, { WebAssembly: wasm })
    const patch = { preset: 0, 'p0.play': 2, 'p0.warp': 4, 'p0.warpRatio': 150, 'p0.warpQuality': 2,
      'p0.warpStyle': 0, 'p0.grainMs': 12 }
    post({ type: 'down', key: 'first', rev: 1, at: 0, patch, note: 36, velocity: 110, tempo: 120,
      sounds: [[0, { rate: 48000, left }]] })
    const block = read(4096)
    assert.equal(block.active, false)
    assert.ok(block.left.every(x => x === 0) && block.right.every(x => x === 0))
    assert.equal(read().active, false)
    const failures = replies.filter(r => r.type === 'error')
    assert.equal(failures.length, 1)
    assert.match(failures[0].message, wasm ? /Warp.*SIMD search failed/ : /Warp.*SIMD setup failed/)
    if (!wasm) assert.ok(!replies.some(r => r.type === 'light'))
  }
})

test('superseding a waiting strike retires its queued or late release', async () => {
  for (const late of [false, true]) {
    const { replies, post, read } = await preview(48000)
    const gate = { type: 'down', note: 36, velocity: 110, tempo: 120, sounds: [[0, padSound(0, 0)]],
      patch: { preset: 0, 'p0.play': 1, 'p0.release': 1 } }
    post({ ...gate, key: 'old', at: 2.2, scheduled: true, rev: 1 })
    const release = { type: 'up', key: 'old', at: 2.3 }
    if (!late) post({ ...release, rev: 2 })
    post({ ...gate, key: 'new', at: 0, rev: late ? 2 : 3 })
    if (late) post({ ...release, rev: 3 })
    post({ type: 'up', key: 'new', at: .01, rev: 4 })
    for (let i = 0; i < 100; i++) read()
    assert.deepEqual(replies.filter(event => event.type === 'light').map(event => event.key), ['new'])
    assert.deepEqual(replies.at(-1), { type: 'idle', rev: 4 })
  }
})

test('repeated worklet timestamps keep queued pad strikes at their own sample offsets', async () => {
  const rate = 48000
  const run = async (start, size, clocks, target = 2) => {
    const { post, replies, read } = await preview(rate)
    const sound = padSound(0, 0)
    const strike = (rev, offset) => post({
      type: 'down', rev, at: (start + target * size + offset) / rate, key: String(rev),
      note: 36, velocity: 111, tempo: 120, patch: { preset: 0 }, sounds: [[0, sound]],
    })
    strike(1, 7)
    strike(2, 41)
    return clocks.map(at => {
      const { left, right } = read(size, start + at * size)
      return { left, right, events: replies.splice(0).map(e => [e.type, e.rev]) }
    })
  }
  for (const [start, size] of [[0, 128], [8192, 64], [48000, 256]]) {
    const expected = await run(start, size, [0, 1, 2, 3])
    assert.ok(sounds(expected[2].left))
    assert.deepEqual(expected[2].events, [['light', 1], ['ack', 1], ['light', 2], ['ack', 2]])
    assert.deepEqual(await run(start, size, [0, 1, 1, 3]), expected)
    const skipped = await run(start, size, [0, 1, 3, 4])
    assert.deepEqual(skipped[2].events, expected[2].events, 'a forward jump fires overdue strikes now')
    assert.notDeepEqual(skipped[2].left, expected[2].left)
    // The reference signal stayed continuous while the block labels
    // repeated twice and then caught up by two extra blocks at once.
    const later = await run(start, size, [0, 1, 2, 3, 4], 3)
    assert.deepEqual(later[3].events, expected[2].events)
    for (const stamps of [[0, 1, 1, 1, 4], [0, 1, 1, 2, 4]]) {
      const actual = await run(start, size, stamps, 3)
      assert.deepEqual(actual[3].events, later[3].events)
      assert.deepEqual(actual, later)
    }
    // Persistently stalled input time must not drain the entire queue.
    const stopped = await run(start, size, [0, 1, 1, 1, 1, 1, 1, 7], 5)
    assert.equal(stopped.slice(0, 7).flatMap(block => block.events).length, 0)
    assert.deepEqual(stopped[7].events, expected[2].events)
  }
})

test('a live pad keeps its minimum gate when timestamps lag behind the rendered audio', async () => {
  const run = async stamps => {
    const { post, read } = await preview(48000)
    const blocks = []
    for (const [i, frame] of stamps.entries()) {
      if (i === 3) {
        post({ type: 'down', key: 'tap', at: 0, rev: 1, note: 36, velocity: 110, tempo: 120,
          patch: { preset: 0, 'p0.play': 1, 'p0.release': 1 }, sounds: [[0, padSound(0, 0)]] })
        post({ type: 'up', key: 'tap', at: 0, rev: 2 })
      }
      blocks.push(read([64, 128, 256][i] ?? 128, frame))
    }
    return blocks
  }
  const tail = [576, 704, 832, 960, 1088, 1216]
  const continuous = await run([0, 64, 192, 448, ...tail])
  assert.ok(sounds(continuous[3].left))
  assert.deepEqual(await run([0, 64, 64, 64, ...tail]), continuous)
})

test('the bundled pad worklet plays each hit at its audio frame while the page is stalled', async () => {
  for (const rate of [32000, 44100, 48000, 88200, 96000]) {
    const { replies, post, read } = await preview(rate)
    const patch = { preset: 0, 'p0.warp': 4, 'p0.warpRatio': 140, 'p0.crush': 47, 'p0.pan': 38 }
    const at = 41
    post({ type: 'down', rev: 1, at: at / rate, key: 'x', note: 36, velocity: 111, tempo: 120,
      patch, sounds: [[0, padSound(0, 0)]] })
    const expected = stereo([hit(36)], patch, [], rate)
    // No commands, timers or callbacks from the page for over 116 ms.
    const frames = Math.ceil(rate * .12)
    const received = [new Float32Array(frames), new Float32Array(frames)]
    for (let i = 0; i < frames; i += 128) {
      const { left, right, active } = read(Math.min(frames - i, 128))
      assert.ok(active)
      received[0].set(left, i)
      received[1].set(right, i)
    }
    for (const [side, data] of received.entries()) {
      assert.ok(sounds(data))
      assert.ok(!sounds(data.subarray(0, at)))
      sameSamples(data.subarray(at), expected[side].subarray(0, frames - at))
    }
    assert.deepEqual(replies.slice(0, 2), [
      { type: 'light', rev: 1, key: 'x', pad: 0, slice: 0, turn: 1 },
      { type: 'ack', rev: 1, key: 'x' },
    ])
    post({ type: 'stop' })
    assert.equal(read().active, false)
  }
})

test('a hit below sensitivity cannot silence the first free-LFO attack in the worklet', async () => {
  const patch = {
    preset: 0, 'p0.sensitivity': 40,
    'p0.lfo1Shape': 3, 'p0.lfo1Sync': 1, 'p0.lfo1Division': 3, 'p0.lfo1Retrig': 0,
    'p0.route1Source': 1, 'p0.route1Target': 4, 'p0.route1Depth': 100,
  }
  const listen = async miss => {
    const { post, read } = await preview(48000)
    const down = { type: 'down', note: 36, tempo: 120, patch, sounds: [[0, padSound(0, 0)]] }
    if (miss) post({ ...down, at: 0, rev: 1, key: 'soft', velocity: 20 })
    read(12000)
    post({ ...down, at: .25, rev: 2, key: 'loud', velocity: 127 })
    return read(4000).left
  }
  const first = await listen(false)
  assert.ok(sounds(first))
  assert.deepEqual(await listen(true), first)
})

test('the pad worklet keeps short taps, chokes and slice order across delayed speaker strikes', async () => {
  const { replies, post, read } = await preview(48000)
  const patch = { preset: 0, 'p0.play': 2, 'p0.release': 2, 'p0.chop': 4, 'p0.pick': 1,
    'p0.sensitivity': 40, 'p0.group': 1, 'p1.group': 1, 'p1.level': 0 }
  const down = { type: 'down', note: 36, velocity: 111, tempo: 120, patch, sounds: [], scheduled: true }
  post({ ...down, key: 'tap', rev: 1, at: 0, sounds: [[0, padSound(0, 0)]] })
  post({ type: 'up', key: 'tap', rev: 2, at: 0 })
  post({ ...down, key: 'late', rev: 3, at: .020 })
  post({ ...down, key: 'cancelled', rev: 4, at: .080 })
  post({ ...down, key: 'miss', rev: 5, at: .005, scheduled: false, velocity: 20 })
  assert.ok(sounds(read(384).left))
  assert.ok(!sounds(read(576).left.subarray(120)))
  assert.ok(sounds(read(384).left), 'the quiet miss left the delayed strike intact')
  post({ ...down, key: 'fresh', rev: 6, at: .028, scheduled: false })
  post({ ...down, key: 'hat', rev: 7, at: .035, scheduled: false, note: 37, sounds: [[1, padSound(0, 1)]] })
  assert.ok(sounds(read(336).left))
  assert.ok(!sounds(read(2304).left.subarray(96)), 'the hat chokes the held loop after the fade')
  assert.deepEqual(replies.filter(r => r.type === 'light').map(r => [r.key, r.slice, r.turn]), [
    ['tap', 0, 1], ['late', 1, 2], ['fresh', 2, 3], ['hat', 0, 1],
  ])
  assert.ok(replies.some(r => r.type === 'ack' && r.rev === 4))
  for (let i = 0; i < 300; i++) read()
  assert.deepEqual(replies.filter(r => r.type === 'idle'), [{ type: 'idle', rev: 7 }])
})

test('a burst of layered taps advances the pending slice counters without replaying earlier hits', async () => {
  const rate = 48000
  const turns = new Uint32Array(16)
  turns[0] = 2
  let resets = 0
  class Counters extends Uint32Array {
    set(from, offset) {
      if (from === turns) resets++
      super.set(from, offset)
    }
  }
  const { post, read, replies } = await preview(rate, turns, 1, { Uint32Array: Counters })
  const patch = { preset: 0, note1: 36, 'p0.chop': 4, 'p0.pick': 1, 'p0.voices': 1,
    'p1.chop': 3, 'p1.pick': 1, 'p1.voices': 1 }
  const expected = []
  function taps(from, to) {
    for (let i = from; i < to; i++) {
      const at = Math.floor(i / 4) * 64 / rate
      const key = String(i), rev = 2 * i + 1
      post({ type: 'down', key, rev, at, scheduled: true, note: 36, velocity: 111, patch, tempo: 120,
        sounds: i ? [] : [[0, padSound(0, 0)], [1, padSound(0, 1)]] })
      // Each tap schedules a release 8 ms later, beyond several other strikes.
      post({ type: 'up', key, rev: rev + 1, at })
      expected.push(
        { type: 'light', key, rev, pad: 0, slice: (i + 2) % 4, turn: i + 3 },
        { type: 'light', key, rev, pad: 1, slice: i % 3, turn: i + 1 },
        { type: 'ack', key, rev },
      )
    }
  }
  taps(0, 48)
  assert.equal(turns[0], 2, 'preparing does not start a voice')
  for (let i = 0; i < 6; i++) read()
  assert.deepEqual(replies, expected)
  taps(48, 64)
  for (let i = 0; i < 6; i++) read()
  assert.deepEqual(replies.filter(r => r.type !== 'idle'), expected)
  assert.ok(resets <= 1, 'ordered strikes carry their projection across delayed releases and partial drains')
})

test('a live hit keeps equal-frame strikes and releases while withdrawing later scheduled notes', async () => {
  const rate = 48000
  const busy = await preview(rate), clean = await preview(rate)
  const patch = { preset: 0, 'p0.play': 2, 'p0.sensitivity': 40, 'p0.release': 1, 'p0.voices': 1 }
  const send = (event, extra = false) => {
    busy.post(event)
    if (!extra) clean.post(event)
  }
  const down = (rev, frame, options = {}, extra = false) => send({
    type: 'down', rev, key: String(rev), at: frame / rate, scheduled: true, note: 36, velocity: 111,
    patch, tempo: 120, sounds: rev === 1 ? [[0, padSound(0, 0)], [1, padSound(0, 1)]] : [], ...options,
  }, extra)
  const compare = frames => {
    const a = busy.read(frames), b = clean.read(frames)
    sameSamples(a.left, b.left)
    sameSamples(a.right, b.right)
  }
  down(1, 0)
  down(2, 128)
  down(3, 256)
  compare(128)
  down(4, 128, { scheduled: false, velocity: 10 }, true)
  down(5, 384)
  compare(384)
  down(6, 512)
  down(7, 960, {}, true)
  send({ type: 'up', key: '6', rev: 8, at: 1024 / rate })
  down(9, 1152, {}, true)
  down(10, 512, { scheduled: false, note: 37 })
  assert.deepEqual(busy.replies.slice(-2).map(r => [r.type, r.rev]), [['ack', 9], ['ack', 7]])
  compare(1024)
  down(11, 1536)
  compare(128)
  assert.deepEqual(busy.replies.filter(r => r.type === 'light').map(r => [r.rev, r.turn]),
    [[1, 1], [2, 2], [3, 3], [5, 4], [6, 5], [10, 1], [11, 6]])
  assert.deepEqual(busy.replies.filter(r => ![4, 7, 9].includes(r.rev)), clean.replies)
})

test('the pad worklet retimes a queued strike and a sounding layer without restarting either', async () => {
  const turns = new Uint32Array(16)
  turns[0] = 1
  const { post, read, replies } = await preview(48000, turns, .5)
  const patch = { preset: 0, note1: 36, 'p0.chop': 4, 'p0.pick': 1, 'p0.play': 2, 'p1.level': 0 }
  const sound = padSound(0, 0)
  post({ type: 'down', key: 'both', rev: 1, scheduled: true, at: .01, patch,
    sounds: [[0, sound], [1, padSound(0, 1)]], note: 36, velocity: 111, tempo: 120 })
  const settings = padVoice.padSettings(patch, 0)
  const voice = new padVoice.PadVoice(48000, {
    sound, patch: settings, note: 36, velocity: 111, turn: 1, tempo: 120, root: 440,
  })
  const warp = (ratio, rev, at) => {
    const edit = { ...settings, warp: 4, warpRatio: ratio }
    post({ type: 'warp', rev, at, settings: edit, pad: 0, tempo: 120 })
    voice.warp(edit, 120)
  }
  const compare = () => {
    const left = new Float32Array(1536), right = new Float32Array(1536)
    voice.render(left, right)
    for (const side of [left, right]) for (let i = 0; i < side.length; i++) side[i] *= .5
    assert.ok(sounds(left))
    for (let i = 0; i < left.length; i += 128) {
      const next = read()
      sameSamples(next.left, left.subarray(i, i + 128))
      sameSamples(next.right, right.subarray(i, i + 128))
    }
  }
  warp(125, 2, 0)
  assert.ok(!sounds(read(480).left))
  assert.equal(replies.length, 0)
  compare()
  warp(175, 3, .042)
  compare()
  assert.deepEqual(replies.filter(r => r.type === 'light').map(r => [r.pad, r.slice, r.turn]),
    [[0, 1, 2], [1, 0, 1]])
})

test('DRUMWELT has one track instrument, sixteen notes and fourteen complete Factory kits', t => {
  const drum = model()
  assert.equal(drum.kind, 'instrument')
  const entry = catalog().find(d => d.key === key)
  assert.equal(entry.title, 'DRUMWELT')
  assert.equal(entry.kind, 'instrument')
  assert.ok(entry.tags.includes('drums'))
  assert.deepEqual(drum.presets.map(p => p.name), kits)
  const d = device(key)
  t.after(() => d.project.close())
  const tracks = d.project.tracks
  assert.deepEqual(names(d, 'Factory'), ['Default', ...kits])
  assert.deepEqual(programsFor(1, key), d.source().list())
  for (const [i, name] of kits.entries()) {
    d.source().load('factory:' + name)
    assert.equal(d.read().preset, i)
    assert.deepEqual(d.source().current(), { id: 'factory:' + name, edited: false })
    const original = d.read()
    d.write({ note0: 113, 'p15.transpose': -19, 'p8.warpStyle': 5, 'p4.group': 7 })
    assert.equal(d.source().current().edited, true)
    const saved = d.source().save('Edited ' + name)
    d.source().load('factory:' + name)
    assert.deepEqual(d.read(), original)
    d.source().load(saved.id)
    assert.equal(d.read().note0, 113)
    assert.equal(d.read()['p15.transpose'], -19)
  }
  assert.deepEqual(d.project.tracks, tracks)
  assert.deepEqual(d.project.sequence.chain(1).order, ['legowelt'])
  for (const bad of [{ note0: -1 }, { note16: 64 }, { 'p0.tone': 1 }, { 'p0.file': 1 }, { 'p1.group': 9 },
    { 'p15.warpStyle': 6 }, { 'p16.level': 50 }, { 'p4.start': NaN }, { preset: kits.length }])
    assert.throws(() => d.write(bad), RangeError)
})

test('all 224 pads play, each from a recording of its own', () => {
  const seen = new Set()
  const takes = new Set()
  for (const { name, patch } of model().presets) {
    for (let i = 0; i < 16; i++) {
      const take = padSound(patch.preset, i)
      assert.equal(take, padSound(patch.preset, i), 'each take is decoded once')
      takes.add(take)
      const data = play([hit(36 + i)], patch)
      assert.ok(sounds(data), name + ' pad ' + (i + 1))
      seen.add(Buffer.from(data.buffer).toString('base64'))
    }
  }
  assert.equal(seen.size, 224)
  assert.equal(takes.size, 224)
  for (const { id, rate, left, right } of takes) {
    assert.ok(rate === 32000 && left === right, id)
    // A cut that is not silent clicks at the end of every hit.
    assert.ok(Math.abs(left.at(-1)) < 0.02, id + ' ends in silence')
  }
  // The recordings ship inside the page, so a much larger set needs a decision.
  const samples = [...takes].reduce((sum, take) => sum + 2 * take.left.length, 0)
  assert.ok(samples < 8_000_000, samples + ' bytes of 16-bit PCM')
  const decoded = [...takes].reduce((sum, take) => sum + take.left.byteLength, 0)
  assert.ok(decoded < 16_000_000, decoded + ' bytes of decoded mono Float32 data')
})

test('Chop finds attacks inside trim and picks slices by cycle, velocity or a repeatable seed', () => {
  const { padSettings, cuts, detectCuts, response, strike } = padVoice
  const audio = new Float32Array(12800)
  for (const n of [0, 3200, 6400, 9600]) audio.fill(1, n, n + 120)
  const p = { ...padSettings({}, 0), chop: 4 }
  assert.deepEqual(detectCuts(audio, p), { cut1: 25, cut2: 50, cut3: 75 })
  assert.deepEqual(detectCuts(audio, { ...p, start: 25, end: 75, chop: 2 }), { cut1: 50 })
  assert.deepEqual(cuts({ ...p, cut1: 99, cut2: 14 }), [0, 97, 98, 99, 100])
  assert.deepEqual([0, 1, 2, 3, 4].map(t => strike({ ...p, pick: 1 }, 41, t).slice), [0, 1, 2, 3, 0])
  assert.deepEqual([1, 33, 66, 127].map(v => strike({ ...p, pick: 2 }, v, 0).slice), [0, 1, 2, 3])
  const roll = () => Array.from({ length: 16 }, (_, i) => strike({ ...p, pick: 3, drift: 200, jitter: 12 }, 85, i))
  const hits = roll()
  assert.deepEqual(hits, roll())
  assert.ok(new Set(hits.map(hit => hit.slice)).size > 1)
  assert.ok(hits.every(hit => hit.voice.start >= hit.slice * 25 && hit.voice.start < hit.voice.end))
  assert.equal(response({ ...p, sensitivity: 30 }, 29), 0)
  assert.ok(response({ ...p, curve: 50 }, 60) > 60)
  assert.ok(response({ ...p, curve: -50 }, 60) < 60)
})

test('every chop opens and closes at zero, including the held samples of a crushed slice', () => {
  const { PadVoice, padSettings } = padVoice
  // Cut through a loud, flat signal so neither the waveform nor the filter
  // can hide an edge. At 48 kHz each of these four slices lasts 125 ms.
  const sound = { left: new Float32Array(24000).fill(0.72), rate: 48000 }
  const playSlice = (edit, length, split = length) => {
    const voice = new PadVoice(48000, {
      sound, patch: { ...padSettings({}, 0), chop: 4, slice: 2, ...edit },
      note: 36, velocity: 127, turn: 0, tempo: 120, root: 440,
    })
    const left = new Float32Array(length + 60)
    for (let i = 0; i < left.length; i += split) {
      const part = left.subarray(i, i + split)
      voice.render(part, new Float32Array(part.length))
    }
    assert.equal(left[0], 0)
    assert.ok(sounds(left.subarray(length / 3, 2 * length / 3)))
    assert.ok(left.subarray(length - 1).every(v => v === 0))
    assert.equal(voice.active, false)
    return left
  }
  for (const [edit, length] of [
    [{}, 6000], [{ reverse: 1, transpose: 12 }, 3000],
    [{ warp: 4, warpRatio: 150, warpAnchor: 5, warpTarget: 95 }, 9000],
    [{ warp: 2, warpBeats: 0.25, warpAnchor: 95, warpTarget: 5 }, 6000],
    [{ warp: 3, warpBeats: 0.125 }, 3000],
  ]) {
    const patch = { ...edit, crush: 100, holdFrames: 47 }
    const data = playSlice(patch, length)
    assert.deepEqual(playSlice(patch, length, 113), data)
    assert.ok(data.every((v, i) => !i || Math.abs(v - data[i - 1]) < 0.04))
  }
  const short = playSlice({ release: 2 }, 6000)
  const long = playSlice({ release: 24 }, 6000)
  assert.ok(long[5500] < short[5500] * 0.6)
})

test('a marker edit and Play tail ease into the remaining chop without moving the cut', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = { rate: 48000, left: new Float32Array(19200).fill(0.8) }
  function check(edit, frames, change, end) {
    const patch = { ...padSettings({}, 0), chop: 2, release: 75, warp: 1, snap: 0, ...edit }
    const voice = new PadVoice(48000, { sound, patch, note: 36, velocity: 127, turn: 0, tempo: 120, root: 440 })
    const before = new Float32Array(frames)
    voice.render(before, new Float32Array(frames))
    if (change) voice.warp({ ...patch, ...change }, 120)
    else voice.up()
    const tail = new Float32Array(4800)
    voice.render(tail, new Float32Array(tail.length))
    assert.ok(before.at(-1) > 0.1)
    assert.ok(tail.every((v, i) => Math.abs(v - (i ? tail[i - 1] : before.at(-1))) < 0.02))
    if (end) {
      assert.ok(tail[end - 2] > 0)
      assert.equal(tail[end - 1], 0)
    }
    assert.equal(tail.at(-1), 0)
    assert.equal(voice.active, false)
  }
  check({}, 5760, { warpTarget: 90 }, 768)
  check({ warpTarget: 90 }, 8832, { warpTarget: 50 }, 3840)
  for (const warp of [0, 1, 2, 3, 4])
    check({ play: 2, playTail: 1, loopStart: 80, loopEnd: 98, warp, warpBeats: 0.375 }, 24000)
})

test('Play tail released one frame before the cut fades without borrowing the next chop', () => {
  const { PadVoice, padSettings } = padVoice
  for (const warp of [0, 1, 4]) for (const chop of [1, 2]) {
    const left = new Float32Array(2049 * chop).fill(.8)
    left.fill(-.8, 2049)
    const patch = { ...padSettings({}, 0), chop, release: 10, play: 2, playTail: 1, loopStart: 0,
      loopEnd: 100, seam: 0, snap: 0, warp, warpRatio: 100, crush: 100, holdFrames: 48 }
    const voice = new PadVoice(48000, { sound: { rate: 48000, left }, patch, note: 36, velocity: 127, turn: 0, tempo: 120, root: 440 })
    const read = n => {
      const l = new Float32Array(n)
      voice.render(l, new Float32Array(n))
      return l
    }
    let last = read(2048).at(-1)
    assert.ok(last > .1)
    voice.up()
    for (const x of read(512)) {
      assert.ok(x >= 0 && Math.abs(x - last) < .04, 'Warp ' + warp + ', slices ' + chop)
      last = x
    }
    assert.equal(last, 0)
    assert.equal(voice.active, false)
  }
})

test('reversing a Warp switch before its fade ends keeps the audible grain', () => {
  const { PadVoice, padSettings } = padVoice
  const rate = 48000
  const sound = { rate, left: Float32Array.from({ length: 19200 }, (_, i) => .8 * Math.sin(i * 2 * Math.PI * 220 / rate)) }
  for (const warpStyle of [0, 1, 2, 3, 4, 5]) for (const gap of [0, 32, 128]) {
    const patch = { ...padSettings({}, 0), chop: 2, release: 10, warp: 1, warpStyle, snap: 0,
      warpAnchor: 25, warpTarget: 75, warpBeats: .5, grainMs: 30 }
    const voice = new PadVoice(rate, { sound, patch, note: 36, velocity: 127, turn: 0, tempo: 120, root: 440 })
    const read = n => {
      const l = new Float32Array(n)
      voice.render(l, new Float32Array(n))
      return l
    }
    let last = read(3246).at(-1)
    voice.warp({ ...patch, warp: 0 }, 120)
    if (gap) last = read(gap).at(-1)
    voice.warp(patch, 120)
    for (const x of read(300)) {
      assert.ok(Math.abs(x - last) < .1, 'style ' + warpStyle + ', gap ' + gap)
      last = x
    }
  }
})

test('a marker edit during Play tail keeps the outgoing loop audible until the fade completes', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = { rate: 48000, left: Float32Array.from({ length: 19200 }, (_, i) => 0.8 * Math.sin(i * 2 * Math.PI * 220 / 48000)) }
  for (const warpStyle of [0, 1, 2, 3, 4, 5]) for (const [gap, grainMs, upFirst] of [
    [0, 30, true], [64, 30, true], [128, 30, true], [0, 32, true], [64, 32, false], [128, 32, true],
  ]) {
    const patch = { ...padSettings({}, 0), chop: 2, release: 40, play: 2, playTail: 1, loopStart: 20, loopEnd: 80,
      warp: 1, warpStyle, warpAnchor: 25, warpTarget: 75, grainMs: 30, snap: 0 }
    const voice = new PadVoice(48000, { sound, patch, note: 36, velocity: 127, turn: 0, tempo: 120, root: 440 })
    const block = n => {
      const l = new Float32Array(n)
      voice.render(l, new Float32Array(n))
      return l
    }
    let last = block(14207).at(-1)
    const move = () => voice.warp({ ...patch, warpTarget: 55, grainMs }, 120)
    if (upFirst) voice.up()
    else move()
    if (gap) last = block(gap).at(-1)
    if (upFirst) move()
    else voice.up()
    for (const sample of block(360)) {
      assert.ok(Math.abs(sample - last) < 0.1, `style ${warpStyle} at ${gap}`)
      last = sample
    }
  }
})

test('switching between the Warp and direct readers crossfades both ways', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = { rate: 48000, left: Float32Array.from({ length: 19200 }, (_, i) => 0.8 * Math.sin(i * 2 * Math.PI * 220 / 48000)) }
  for (const [from, to] of [[1, 0], [1, 3], [0, 1], [0, 4], [2, 0], [4, 3]]) {
    for (const warpStyle of [0, 1, 2, 3, 4, 5]) {
      const patch = { ...padSettings({}, 0), chop: 2, release: 10, warp: from, warpStyle, snap: 0,
        warpAnchor: 25, warpTarget: 75, warpBeats: 0.5, grainMs: 30 }
      const voice = new PadVoice(48000, { sound, patch, note: 36, velocity: 127, turn: 0, tempo: 120, root: 440 })
      const before = new Float32Array(3246)
      voice.render(before, new Float32Array(before.length))
      voice.warp({ ...patch, warp: to }, 120)
      let last = before.at(-1)
      for (const size of [33, 64, 128, 67]) {
        const block = new Float32Array(size)
        voice.render(block, new Float32Array(size))
        for (const v of block) {
          assert.ok(Math.abs(v - last) < 0.1, `style ${warpStyle}, ${from} → ${to}, jump ${v - last}`)
          last = v
        }
      }
      assert.equal(voice.active, true)
    }
  }
})

test('interleaved Warp searches keep the pitch of forward and reversed chops independent', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = {
    rate: 48000,
    left: Float32Array.from({ length: 30000 }, (_, i) =>
      .42 * Math.sin(i * .117) + .19 * Math.sin(i * .063 + i * i * .000011)),
  }
  const make = (chop, slice, reverse) => new PadVoice(48000, {
    sound, note: 36, velocity: 127, turn: 1, tempo: 120, root: 440,
    patch: { ...padSettings({}, 0), warp: 4, warpRatio: 230, warpQuality: 2,
      warpAnchor: 35, warpTarget: 60, grainMs: 12, chop, slice, reverse },
  })
  // The first trim fills the analysis window, the other is shorter.
  // Interleave them across more than one pitch search in the longer trim.
  const voices = () => [make(2, 2, 0), make(8, 3, 1)]
  const render = (voice, length) => {
    const out = [new Float32Array(length), new Float32Array(length)]
    voice.render(...out)
    return out
  }
  const expected = voices().map(voice => render(voice, 18000))
  for (const ears of expected) for (const ear of ears) assert.ok(sounds(ear) && ear.every(Number.isFinite))
  const pair = voices()
  for (let at = 0; at < 18000; at += 127) {
    for (const [side, voice] of pair.entries()) {
      const piece = render(voice, Math.min(127, 18000 - at))
      for (let ch = 0; ch < 2; ch++) assert.deepEqual(piece[ch], expected[side][ch].subarray(at, at + 127))
    }
  }
})

test('sweeping both markers across a held chop keeps the waveform continuous in every stretch style', () => {
  const { PadVoice, padSettings } = padVoice
  const rate = 32000
  const sound = {
    rate, left: Float32Array.from({ length: 16000 }, (_, i) => 0.66 * Math.sin(i * 2 * Math.PI * 70 / rate)),
  }
  for (const warpStyle of [0, 1, 2, 3, 4, 5]) {
    const patch = { ...padSettings({}, 0), play: 2, warp: 2, warpStyle, grainMs: 16, warpBeats: 0.5,
      chop: 4, pick: 1, loopStart: 10, loopEnd: 93, seam: 8, release: 3 }
    const voice = new PadVoice(48000, { sound, patch, note: 36, velocity: 127, turn: 1, tempo: 120, root: 440 })
    const l = new Float32Array(384), r = new Float32Array(384)
    let last = 0, jump = 0, peak = 0
    for (let i = 0; i <= 40; i++) {
      const marker = 5 + Math.abs(i % 20 - 10) * 9
      voice.warp({ ...patch, warpAnchor: marker, warpTarget: 100 - marker }, 120)
      voice.render(l, r)
      for (const sample of l) {
        jump = Math.max(jump, Math.abs(sample - last))
        peak = Math.max(peak, Math.abs(sample))
        last = sample
      }
    }
    assert.ok(peak > 0.1 && jump < 0.1, `style ${warpStyle}, peak ${peak}, step ${jump}`)
    assert.equal(voice.slice, 1)
    voice.up()
    voice.render(l, r)
    assert.equal(voice.active, false)
    assert.equal(l.at(-1), 0)
  }
})

test('One Wave reads the native rate, preserves timing and keeps a single sample-and-hold clock', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = padSound(0, 0)
  const make = changes => new PadVoice(48000, {
    sound, patch: { ...padSettings({}, 0), warpBeats: 1, ...changes },
    note: 36, velocity: 127, turn: 0, tempo: 120, root: 440,
  })
  const read = (voice, length) => {
    const left = new Float32Array(length)
    voice.render(left, new Float32Array(length))
    return left
  }
  const crush = { bits: 6, holdFrames: 11, crush: 100, attack: 1, sustain: 100 }
  const split = make(crush)
  const whole = read(make(crush), 1024)
  assert.deepEqual([...read(split, 128), ...read(split, 896)], [...whole])
  // During sustain only the shared hold clock can change the value.
  assert.ok(whole.every((v, i) => i <= 48 || i % 11 === 0 || v === whole[i - 1]))
  const normal = 48000 * sound.left.length / sound.rate
  for (const [warp, transpose, expected] of [
    [0, 12, normal / 2], [0, -12, normal * 2], [1, 12, normal], [2, 12, 24000], [3, 12, 12000],
  ]) {
    const voice = make({ warp, transpose })
    let age = 0
    while (voice.active && age < 60000) age += read(voice, 64).length
    assert.ok(Math.abs(age - expected) <= 64, 'warp ' + warp + ' played ' + age + ' frames')
  }
})

test('mapped notes layer, thresholds ignore soft hits and the hat group chokes across a loop', () => {
  const kick = play([hit(36)])
  assert.deepEqual(play([hit(60)], { note0: 60 }), kick)
  assert.ok(!sounds(play([hit(36)], { note0: 60 })))
  assert.notDeepEqual(play([hit(36)], { note1: 36 }), kick)
  assert.deepEqual(play([hit(36)], { note1: 36, 'p1.sensitivity': 120 }), kick)
  // Notes beyond the pads repeat them in banks of sixteen. A note with a pad of its own never does.
  for (const [note, pad] of [[52, 36], [60, 44], [20, 36], [84, 36], [127, 47], [0, 48]])
    assert.deepEqual(play([hit(note)]), play([hit(pad)]), 'Note ' + note)
  assert.deepEqual(play([hit(52)], { note3: 52 }), play([hit(39)]))
  const hats = [hit(41), hit(40, 0.5)]
  assert.ok(!sounds(play(hats).subarray(4000)))
  assert.ok(sounds(play(hats, { 'p5.group': 0 }).subarray(4000)))
  const opening = { left: new Float32Array(6000), right: new Float32Array(6000) }
  const late = [hit(41, 3.75)]
  const loop = play(late, {}, [], 12000, opening)
  assert.deepEqual(opening.left, play(late))
  assert.ok(sounds(loop.subarray(0, 1000)))
  assert.ok(!sounds(play([hit(40), ...late], {}, [], 12000, opening).subarray(3000, 5000)))
})

test('free pad LFOs follow song time across silence and retriggered LFOs follow their note', () => {
  for (const lfo of [1, 2]) {
    const prefix = 'p0.lfo' + lfo
    const read = (at, retrig) => play([hit(36, at, 1, 127)], {
      [prefix + 'Shape']: 3, [prefix + 'Sync']: 1, [prefix + 'Division']: 3, [prefix + 'Retrig']: retrig,
      'p0.route1Source': lfo, 'p0.route1Target': 4, 'p0.route1Depth': 100,
    }, [], 48000).subarray(6000 * at, 6000 * at + 4000)
    // The second attack falls on the negative half of a quarter-note square.
    assert.ok(sounds(read(0, 0)))
    assert.ok(!sounds(read(2, 0)))
    assert.deepEqual(read(2, 1), read(0, 1))
  }
})

test('whole pads keep the amp moving through Lo-fi Hold on attack, release and natural end', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = { rate: 48000, left: new Float32Array(4800).fill(0.8) }
  for (const play of [0, 1]) {
    const patch = { ...padSettings({}, 0), play, attack: 1, release: 1, crush: 100, holdFrames: 48 }
    const voice = new PadVoice(48000, { sound, patch, note: 36, velocity: 127, turn: 0, tempo: 120, root: 440 })
    const l = new Float32Array(5000), r = new Float32Array(5000)
    voice.render(l.subarray(0, 960), r.subarray(0, 960))
    if (play) voice.up()
    voice.render(l.subarray(960), r.subarray(960))
    assert.ok(l[480] > 0.75)
    assert.equal(l[0], 0)
    assert.ok(l.every((x, i) => !i || Math.abs(x - l[i - 1]) < 0.02))
    assert.equal(l[play ? 1008 : 4800], 0)
  }
})

test('a silent event during the last lo-fi hold cannot shorten a hit', () => {
  const note = hit(36, 0, 0.25, 127)
  const patch = { 'p0.play': 1, 'p0.release': 1, 'p0.crush': 100, 'p0.holdFrames': 48, 'p1.sensitivity': 80 }
  const reference = play([note], patch, [], 48000)
  assert.ok(sounds(reference.subarray(1536, 1547)))
  assert.ok(!sounds(reference.subarray(1548, 1584)))
  for (const frame of [1537, 1546, 1549, 1550, 1567, 1583]) {
    const at = frame / 6000
    assert.deepEqual(play([note], patch, [{ at, cc: 1, value: 0 }], 48000), reference)
    assert.deepEqual(play([note, hit(37, at, 1, 20)], patch, [], 48000), reference)
  }
})

test('chokes and voice stealing fade only the outgoing strike, starting on the exact event frame', () => {
  const kick = hit(36, 0, 1, 127)
  for (const [note, patch] of [[37, { 'p0.group': 1, 'p1.group': 1 }], [36, { 'p0.voices': 1 }]]) {
    const next = hit(note, 0.5, 1, 127)
    const read = notes => play(notes, patch, [], 48000)
    const both = read([kick, next]), single = read([next])
    assert.ok(Math.abs(both[2999]) > 0.05)
    assert.ok(Math.abs(both[3000] - both[2999]) < 0.01, 'no jump at the cut')
    sameSamples(both.subarray(3096), single.subarray(3096), 'incoming note on time after a 2 ms fade')
    // A simultaneous strike that loses the group or the last voice was never audible.
    assert.deepEqual(read([kick, { ...next, at: 0 }]), read([{ ...next, at: 0 }]))
  }
})

test('a pad steals a release before an older held loop', () => {
  const patch = { 'p0.play': 2, 'p0.voices': 2, 'p0.release': 10 }
  const held = hit(36, 0, 3)
  const later = notes => play(notes, patch, [], 48000).subarray(6000, 16000)
  const alone = later([held])
  assert.ok(sounds(alone))
  assert.deepEqual(later([held, hit(36, 0.25, 0.25), hit(36, 0.51, 0.1)]), alone)
})

test('a gate that crosses the loop end releases on the adjacent lap', () => {
  const drum = model()
  const patch = patchFor(drum, { 'p0.play': 2, 'p0.release': 1 })
  const blank = () => ({ left: new Float32Array(24000), right: new Float32Array(24000) })
  const opening = blank(), repeat = blank()
  const score = { tempo: 120, length: 4, channel: 1, controls: [], notes: [] }
  drum.render(patch, {
    ...score, ...repeat, opening, rate: 48000, root: 440, loop: true, scheduled: true, sources: [],
    notes: [hit(36, 3.75, 0.5)], following: score,
  })
  assert.ok(sounds(opening.left.subarray(22500)))
  // A quarter of a sixteenth remains, then 1 ms of release.
  assert.ok(sounds(repeat.left.subarray(0, 1500)))
  assert.ok(!sounds(repeat.left.subarray(1548)))
})

test('a pad that rings over the loop point keeps the level and pan that a controller gave it', () => {
  const drum = model()
  const rate = 48000
  const blank = () => ({ left: new Float32Array(rate / 2), right: new Float32Array(rate / 2) })
  // A kick struck a quarter of a sixteenth before the loop point, so it is loud there.
  for (const [source, cc] of [[11, 74], [8, 1]]) for (const target of [4, 5]) {
    const patch = patchFor(drum, {
      'p0.route1Source': source, 'p0.route1Target': target, 'p0.route1Depth': 100,
    })
    const opening = blank(), repeat = blank()
    drum.render(patch, {
      tempo: 120, length: 4, channel: 1, bars: 1, rate, root: 440, loop: true, scheduled: true, sources: [],
      notes: [hit(36, 3.75, 0.25)], controls: [{ at: 1, cc, value: 127 }], ...repeat, opening,
    })
    // Both ways over the loop point: from the first lap into the repeat, and round again.
    for (const side of ['left', 'right']) for (const lap of [opening, repeat]) {
      const a = lap[side], b = repeat[side]
      let step = 0.004
      for (let i = a.length - 200; i < a.length; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1]))
      assert.ok(Math.abs(b[0] - a.at(-1)) <= step * 1.5,
        ['CC' + cc, 'target ' + target, side, Math.abs(b[0] - a.at(-1)), step].join(' · '))
    }
  }
})

test('chosen bars that go on past the end of the song start the slices and controllers again', () => {
  const drum = model()
  // One bar at 240 BPM is a second. The song has two bars, a pad walks through three slices.
  const rate = 12000
  const bars = (count, first, patch, controls = []) => {
    const left = new Float32Array(count * rate), right = new Float32Array(left.length)
    drum.render(patchFor(drum, patch), {
      tempo: 240, length: 16 * count, bars: count, channel: 1, rate, root: 440, scheduled: true, sources: [],
      notes: Array.from({ length: count }, (_, i) => hit(36, 16 * i)), controls, left, right,
      ...(first !== undefined && { part: { first, cycle: 2 } }),
    })
    return Array.from({ length: count }, (_, i) => [...left.subarray(i * rate, i * rate + 1000)])
  }
  const slices = { 'p0.chop': 3, 'p0.pick': 1 }
  // Without a place in a song every strike takes the next slice.
  const [one, two, three] = bars(3, undefined, slices)
  assert.ok(sounds(one) && sounds(two) && sounds(three))
  assert.notDeepEqual(one, two)
  assert.notDeepEqual(one, three)
  assert.deepEqual(bars(3, 0, slices), [one, two, one])
  assert.deepEqual(bars(5, 0, slices), [one, two, one, two, one])
  // Bars rendered from before the start of the song count back from there.
  assert.deepEqual(bars(4, -2, slices), [one, two, one, two])
  // CC74 from the second bar is over when the song starts again.
  const slide = { 'p0.route1Source': 11, 'p0.route1Target': 5, 'p0.route1Depth': 100 }
  const [plain, moved, again] = bars(3, 0, slide, [{ at: 16, cc: 74, value: 127 }])
  assert.notDeepEqual(plain, moved)
  assert.deepEqual(again, plain)
})

test('Slide follows CC74 before and during a hit unless the key has its own timbre', () => {
  const pad = { 'p0.route1Source': 11, 'p0.route1Target': 5, 'p0.route1Depth': 100 }
  const slide = (value, at = 0) => ({ at, cc: 74, value })
  const left = play([hit(36)], pad, [slide(0)])
  assert.ok(sounds(left))
  assert.ok(!sounds(play([hit(36)], pad, [slide(127)])))
  assert.deepEqual(play([{ ...hit(36), timbre: 0 }], pad, [slide(127)]), left)
  const moved = play([hit(36)], pad, [slide(0), slide(127, 0.25)])
  assert.deepEqual(moved.subarray(0, 375), left.subarray(0, 375))
  assert.ok(sounds(left.subarray(450)) && !sounds(moved.subarray(450)))
})

test('each pad has an independent One Wave reader, gate, modulation, trim, chops and Stretch', () => {
  const short = [hit(36, 0, 0.08)]
  const dry = play(short)
  for (const patch of [
    { 'p0.transpose': 4 }, { 'p0.start': 20 }, { 'p0.filter': 1, 'p0.cutoff': 100 },
    { 'p0.chop': 4, 'p0.slice': 2 }, { 'p0.crush': 80 }, { 'p0.pitchEnv': 1 },
  ]) {
    assert.notDeepEqual(play(short, patch), dry)
    assert.deepEqual(play([hit(37)], patch), play([hit(37)]))
  }
  const gated = play(short, { 'p0.play': 1, 'p0.release': 2 })
  assert.ok(sounds(dry.subarray(250)) && !sounds(gated.subarray(250)))
  const repeat = play([hit(36, 0, 4)], { 'p0.play': 2 })
  assert.ok(sounds(repeat.subarray(3000)))
  const matrix = { 'p0.route1Source': 8, 'p0.route1Target': 1, 'p0.route1Depth': 90 }
  assert.notDeepEqual(play(short, matrix, [{ at: 0, cc: 1, value: 127 }]), play(short, matrix))
  for (let style = 0; style < 6; style++) {
    const stretch = { 'p0.warp': 4, 'p0.warpRatio': 210, 'p0.warpStyle': style }
    const data = play(short, stretch)
    assert.ok(sounds(data))
    assert.notDeepEqual(data, dry)
    assert.deepEqual(play(short, stretch), data)
  }
})

test('the same single stereo part returns after song reopen and remove undo, and obeys power', t => {
  model()
  const initial = globalThis.AudioBuffer
  globalThis.AudioBuffer = class {
    constructor({ length }) { this.data = [new Float32Array(length), new Float32Array(length)] }
    getChannelData(n) { return this.data[n] }
  }
  t.after(() => { if (initial) globalThis.AudioBuffer = initial; else delete globalThis.AudioBuffer })
  const open = () => {
    const project = new MusicProject(), transport = new MusicTransport(project)
    t.after(() => { transport.close(); project.close() })
    const docs = new MusicDocuments(project, transport)
    return { project, docs }
  }
  const { project, docs } = open()
  const d = device(key, project)
  d.source().load('factory:Miami Laser')
  d.write({ note1: 80, 'p1.warp': 4, 'p1.warpRatio': 140, 'p1.filter': 1 })
  project.sequence.setStep(1, 1, { note: 80, velocity: 110, gate: 90 })
  const render = song => {
    const parts = []
    renderDevices(song, song, parts)
    return parts.map(p => p.buffer.getChannelData(0))
  }
  const first = render(project)
  assert.equal(first.length, 1)
  assert.ok(sounds(first[0]))
  const file = docs.save(), opened = open()
  opened.docs.load(file)
  assert.equal(opened.docs.save(), file)
  assert.deepEqual(render(opened.project), first)
  const undo = undoOf(t, docs, () => d.find().remove())
  assert.deepEqual(render(project), [])
  undo()
  assert.deepEqual(render(project), first)
  d.find().setBypassed(true)
  assert.deepEqual(render(project), [])
})

test('a short pad preview cannot release the next held note', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, rack } = await panel(t, 1, key)
  const face = rack.querySelector('legowelt-drum')
  await face.updateComplete
  const pad = face.shadowRoot.querySelector('[data-pad="5"]')
  const released = []
  face.input.up = key => released.push(key)
  pad.click()
  window.dispatchEvent(new window.Event('blur'))
  pad.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' }))
  await new Promise(done => setTimeout(done, 270))
  assert.deepEqual(released, [])
  pad.dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Enter' }))
  assert.equal(released.length, 1)
})

test('dragging the waveform cannot trim another pad under a second finger', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, rack, row, chain } = await panel(t, 1, key)
  const face = rack.querySelector('legowelt-drum')
  await face.updateComplete
  const scope = face.shadowRoot.querySelector('.scope')
  scope.getBoundingClientRect = () => ({ left: 0, width: 100 })
  scope.setPointerCapture = () => {}
  scope.hasPointerCapture = () => true
  const drag = async (type, x, button = 0) => {
    scope.dispatchEvent(Object.assign(new window.MouseEvent(type, { clientX: x, button }), { pointerId: 1 }))
    await chain.updateComplete
    await face.updateComplete
  }
  const before = row().settings.read()
  await drag('pointerdown', 20)
  assert.equal(row().settings.read()['p0.start'], 20)
  face.shadowRoot.querySelector('[data-pad="5"]').click()
  await face.updateComplete
  await drag('pointermove', 30)
  assert.equal(row().settings.read()['p5.start'], before['p5.start'])
  await drag('pointerdown', 40, 2)
  assert.equal(row().settings.read()['p5.start'], before['p5.start'])
})

test('the preview and rack show a waterfall pad face with just the host program bar', async t => {
  model()
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, preview, row, rack, chain, transport } = await panel(t, 1, key)
  const heard = []
  const pending = []
  let closed = 0
  window.AudioContext = class extends EventTarget {
    bufferedInstruments = true
    sampleRate = 24000
    currentTime = 0
    resume = async () => {}
    close = async () => { closed++ }
    createBuffer(n, length, rate) {
      const data = Array.from({ length: n }, () => new Float32Array(length))
      return { duration: length / rate, getChannelData: i => data[i] }
    }
    createBufferSource() {
      return { connect() {}, disconnect() {}, start() {
        heard.push(this.buffer.getChannelData(0))
        pending.push(this.onended)
      } }
    }
  }
  assert.ok(rack.shadowRoot.querySelector('program-bar'))
  for (const host of [preview, rack]) {
    const face = host.querySelector('legowelt-drum')
    await face.updateComplete
    const root = face.shadowRoot
    assert.equal(root.querySelectorAll('[data-pad]').length, 16)
    assert.equal(root.querySelector('input[type=file],program-bar,[aria-label=Preset],[aria-label=Channel]'), null)
    root.querySelector('[data-pad="5"]').click()
    await face.updateComplete
    if (host === preview) {
      assert.equal(heard.length, 0)
      continue
    }
    assert.ok(heard.some(sounds))
    assert.equal(transport.playing, false)
    transport.stop()
    assert.equal(closed, 1)
    const input = root.querySelector('[aria-label="Incoming note"]')
    assert.equal(input.value, '41')
    input.value = '121'
    input.dispatchEvent(new window.Event('change'))
    await chain.updateComplete
    assert.equal(row().settings.read().note5, 121)
    row().settings.write({ 'p5.chop': 2, 'p5.pick': 1 })
    await chain.updateComplete
    await face.updateComplete
    const press = async () => {
      const pad = root.querySelector('[data-pad="5"]')
      const start = heard.length
      for (const type of ['keydown', 'keyup'])
        pad.dispatchEvent(new window.KeyboardEvent(type, { key: 'Enter' }))
      await Promise.resolve()
      assert.ok(heard.length > start, 'a quick tap starts in the same event loop turn')
      while (pending.length && heard.length < start + 100) pending.shift()()
      assert.ok(!pending.length)
      return heard.slice(start)
    }
    const first = await press()
    assert.notDeepEqual(await press(), first, 'a finished preview still advances to the next slice')
    assert.deepEqual(await press(), first)
    for (const title of ['Loop', 'Chop', 'Filter', 'Mod', 'Velocity', 'Warp']) {
      ;[...root.querySelectorAll('nav button')].find(b => b.textContent.startsWith(title)).click()
      await face.updateComplete
    }
    assert.ok(root.querySelector('[aria-label="Warp"]'))
  }
})

test('lowering preview polyphony retires all excess strikes on the next hit', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, rack } = await panel(t, 1, key)
  const face = rack.querySelector('legowelt-drum')
  await face.updateComplete
  const blocks = []
  let closed = 0
  window.AudioContext = class extends window.EventTarget {
    bufferedInstruments = true
    currentTime = 0
    sampleRate = 48000
    resume = async () => {}
    close = async () => { closed++ }
    createBuffer(n, length, rate) {
      const data = Array.from({ length: n }, () => new Float32Array(length))
      return { duration: length / rate, getChannelData: i => data[i] }
    }
    createBufferSource() { return { connect() {}, disconnect() {}, start() { blocks.push(this) } } }
  }
  const strike = (id, voices) => {
    const patch = { ...face.face.patch, 'p0.voices': voices, 'p0.play': 2, 'p0.release': 1 }
    face.input.down({ ...face.face, patch }, 36, 127, id, () => {})
  }
  for (const id of ['a', 'b', 'c', 'd']) strike(id, 8)
  await Promise.resolve()
  blocks.shift().onended()
  strike('e', 1)
  face.input.up('e')
  for (let i = 0; i < 12 && blocks.length; i++) blocks.shift().onended()
  assert.equal(blocks.length, 0, 'the earlier held loops are all gone')
  assert.equal(closed, 1)
})

test('a pad preview abandons a failed or stalled speaker and bounds its waiting gestures', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, rack, api } = await panel(t, 1, key)
  const face = rack.querySelector('legowelt-drum')
  await face.updateComplete
  api.musicOutput.set({ speaker: { id: 'headphones', label: 'Headphones' } })
  t.after(() => api.musicOutput.set({ speaker: undefined }))
  const made = []
  window.AudioContext = class extends window.EventTarget {
    bufferedInstruments = true
    constructor() { super(); made.push(this) }
    state = 'suspended'
    currentTime = 0
    sampleRate = 48000
    setSinkId = async id => { this.sinkId = id }
    resume = () => new Promise(() => {})
    close = async () => { this.state = 'closed'; this.dispatchEvent(new window.Event('statechange')) }
  }
  const timeout = window.setTimeout.bind(window)
  let expire
  t.mock.method(window, 'setTimeout', (fn, ms, ...args) => {
    if (ms === 5000) { expire = fn; return 0 }
    return timeout(fn, ms, ...args)
  })
  const { input } = face
  const down = id => input.down(face.face, 36, 127, id, () => assert.fail('stale strike'))
  for (let i = 0; i < 500; i++) down(String(i))
  assert.equal(input.waiting.size, 128)
  for (let i = 0; i < 500; i++) input.up(String(i))
  assert.equal(input.waiting.size, 256, 'each accepted strike keeps its release')
  await new Promise(done => setImmediate(done))
  made[0].dispatchEvent(new window.Event('error'))
  assert.equal(made[0].state, 'closed')
  assert.equal(input.waiting.size, 0)
  down('new')
  made[0].dispatchEvent(new window.Event('error'))
  assert.equal(input.context, made[1])
  expire()
  assert.equal(made[1].state, 'closed')
  assert.equal(input.held.size, 0)
  down('again')
  await made[2].close()
  assert.equal(input.context, undefined)
})

test('a pad shows its slice when the sound had to wait for the chosen speaker', async t => {
  model()
  const { panel } = await import('./midi/device-panel.mjs')
  const { window, row, rack, api } = await panel(t, 1, key)
  let open
  const ready = new Promise(done => { open = done })
  window.AudioContext = class extends window.EventTarget {
    bufferedInstruments = true
    state = 'running'
    sampleRate = 24000
    currentTime = 0
    sinkId = ''
    setSinkId = async id => { await ready; this.sinkId = id }
    resume = async () => {}
    close = async () => {}
    createBuffer(n, length, rate) {
      const data = Array.from({ length: n }, () => new Float32Array(length))
      return { duration: length / rate, getChannelData: i => data[i] }
    }
    createBufferSource() { return { connect() {}, disconnect() {}, start() { blocks.push(this) } } }
  }
  const blocks = []
  const settle = () => new Promise(done => setTimeout(done))
  const face = rack.querySelector('legowelt-drum'), root = face.shadowRoot
  // Two slices, picked by how hard the pad is struck.
  row().settings.write({ 'p5.chop': 2, 'p5.pick': 2 })
  await settle()
  ;[...root.querySelectorAll('nav button')].find(b => b.textContent.startsWith('Chop')).click()
  api.musicOutput.set({ speaker: { id: 'headphones', label: 'Headphones' } })
  t.after(() => api.musicOutput.set({ speaker: undefined }))
  await settle()
  const shown = () => root.querySelector('header output').textContent
  root.querySelector('[data-pad="5"]').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' }))
  await settle()
  assert.match(shown(), /NOTE 41/)
  assert.doesNotMatch(shown(), /SLICE/)
  // A second strike before the first one is heard.
  root.querySelector('[data-pad="5"]').dispatchEvent(new window.KeyboardEvent('keyup', { key: 'Enter' }))
  root.querySelector('[data-pad="5"]').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter' }))
  open()
  await settle()
  // The blocks run out one by one until both are heard.
  for (let i = 0; i < 40 && blocks.length; i++) blocks.shift().onended()
  await face.updateComplete
  assert.match(shown(), /SLICE 2$/)
  assert.equal(shown().match(/SLICE/g).length, 1)
})

test('the Constellation instruments play the same kits and twelve held notes, in tune', () => {
  const { held, heldNames, kitNames, padCard, preparedSample, sampleNames, tunedCount } = prepared
  assert.deepEqual(kitNames, kits)
  assert.equal(heldNames.length, 12)
  // Songs store the place in this menu. The synthesized voices keep theirs.
  assert.deepEqual(sampleNames.slice(0, 8), ['Round', 'Braid', 'Glass', 'Reed', 'Bell', 'Hush', 'Tine', 'Wire'])
  assert.equal(sampleNames[16], 'Legowelt · FM bass')
  assert.equal(preparedSample(16).root, 35.99)
  assert.equal(sampleNames.length, tunedCount + 16 * kits.length + 16 + 12)
  assert.equal(sampleNames[padCard(17)], 'Miami Laser · Whip snare')
  assert.equal(preparedSample(padCard(17)).signal, padSound(1, 1).left)
  for (const [i, name] of heldNames.entries()) {
    const { signal, rate, root } = preparedSample(held(i))
    // Compare a second of the note with itself one period later. A true root
    // lines up with itself; a wrong octave above it, or a semitone off, does not.
    const at = Math.round(0.3 * rate), span = Math.round(0.6 * rate)
    const match = note => {
      const lag = rate / (440 * 2 ** ((note - 69) / 12)), whole = Math.floor(lag), part = lag - whole
      let xy = 0, xx = 0, yy = 0
      for (let n = at; n < at + span; n++) {
        const x = signal[n], y = signal[n + whole] * (1 - part) + signal[n + whole + 1] * part
        xy += x * y; xx += x * x; yy += y * y
      }
      return xy / Math.sqrt(xx * yy)
    }
    const right = match(root)
    assert.ok(right > 0.6, name + ' lines up at its root: ' + right.toFixed(2))
    assert.ok(right > match(root - 1) && right > match(root + 1), name + ' is in tune')
    assert.ok(Math.abs(signal.at(-1)) < 0.02, name + ' ends in silence')
  }
})

test('kits play in the instruments with drums, and note generators still only send notes', () => {
  const spec = id => constellation[id]
  for (const id of ['beaconrock', 'slatequarry']) {
    const dial = spec(id).dials.find(d => d.key === 'voiceKit')
    assert.deepEqual(dial.choices, ['Synthesis', ...kits], id)
    assert.ok(spec(id).presets.every(p => p.patch.voiceKit > 0), id)
  }
  for (const d of deviceBank.values()) if (d.kind === 'generator') assert.ok(!d.dials.some(x => x.key === 'voiceKit'), d.id)
})

test('sixteen drum breaks are whole bars that loop without a click', () => {
  const { breakLoop, breakNames, breakRate } = breaks
  assert.equal(new Set(breakNames).size, 16)
  for (const [i, name] of breakNames.entries()) {
    const { left } = breakLoop(i)
    const seconds = left.length / breakRate
    assert.ok(seconds > 1.6 && seconds < 3.5, name + ' is one bar: ' + seconds.toFixed(2) + ' s')
    const top = left.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
    assert.ok(top > 0.85 && top < 0.92, name + ' peaks at ' + top.toFixed(2))
    // The first stroke is right at the start, so a chop lands on the beat.
    assert.ok(left.findIndex(x => Math.abs(x) > 0.02) < 0.003 * breakRate, name + ' starts at once')
    assert.ok(Math.abs(left[0]) < 0.01 && Math.abs(left.at(-1)) < 0.01, name + ' meets itself in silence')
    // Its place in the loop players' menu.
    assert.equal(prepared.preparedSample(prepared.breakCard(i)).signal, left)
    assert.equal(prepared.sampleNames[prepared.breakCard(i)], 'Break · ' + name)
  }
  assert.throws(() => breakLoop(28), RangeError)
})

test('twelve sequences repeat without a seam', () => {
  const { breakLoop, breakRate, loopNames } = breaks
  assert.equal(new Set(loopNames).size, 12)
  for (const [i, name] of loopNames.entries()) {
    const { left } = breakLoop(16 + i)
    assert.ok(left.length > 1.3 * breakRate && left.length < 4.1 * breakRate, name)
    // Going around is no bigger a step than the music makes by itself.
    let most = 0
    for (let n = 1; n < left.length; n++) most = Math.max(most, Math.abs(left[n] - left[n - 1]))
    assert.ok(Math.abs(left[0] - left.at(-1)) <= most * 0.5, name + ' joins its beginning')
    assert.equal(prepared.preparedSample(prepared.loopCard(i)).signal, left)
    assert.equal(prepared.sampleNames[prepared.loopCard(i)], 'Loop · ' + name)
  }
})

test('Break Deck plays each recorded break in time with the song', () => {
  const deck = deviceBank.get('breakdeck')
  const own = deck.presets.filter(p => p.patch.bank === 2)
  assert.deepEqual(own.map(p => p.name), breaks.breakNames)
  for (const [slot, { name, patch }] of own.entries()) {
    const rate = 24000, tempo = 100, size = (16 * rate * 15) / tempo
    const render = values => {
      const frame = { rate, tempo, length: 16, channel: 1, notes: [], controls: [], sources: [], root: 440,
        left: new Float32Array(size), right: new Float32Array(size) }
      deck.render({ ...patch, ...values }, frame)
      return frame.left
    }
    const out = render({})
    assert.ok(out.every(Number.isFinite), name)
    const level = 20 * Math.log10(Math.hypot(...[0, 1, 2, 3].map(q => {
      let sum = 0
      for (let i = q; i < size; i += 4) sum += out[i] ** 2
      return Math.sqrt(sum)
    })) / Math.sqrt(size))
    assert.ok(level > -30 && level < -8, name + ' plays at ' + level.toFixed(1) + ' dB')
    // Dry and unchopped, the bar is the recording stretched to the song's bar.
    const dry = render({ mix: 0, level: 100, cueCount: 1, cue0: 0 })
    const { left } = breaks.breakLoop(slot)
    let xy = 0, xx = 0, yy = 0
    for (let i = 0; i < size; i++) {
      const at = (i * left.length) / size, n = Math.floor(at)
      const y = left[n] + ((left[n + 1] ?? 0) - left[n]) * (at - n)
      xy += dry[i] * y; xx += dry[i] ** 2; yy += y * y
    }
    assert.ok(xy / Math.sqrt(xx * yy) > 0.9, name + ' matches its recording: ' + (xy / Math.sqrt(xx * yy)).toFixed(3))
  }
})

test('short pad renders reuse large planes without touching the next quantum', () => {
  const { PadVoice, padSettings } = padVoice
  const sound = padSound(0, 1)
  for (const rate of [44100, 48000, 96000]) for (const crush of [0, 82]) {
    const make = () => new PadVoice(rate, {
      sound, note: 37, velocity: 115, turn: 7, tempo: 127, root: 440, clockFrame: 831,
      patch: { ...padSettings({}, 1), play: 2, crush, holdFrames: 11, chop: crush ? 2 : 1,
        route1Source: 10, route1Target: 5, route1Depth: 73 },
    })
    const direct = make(), split = make()
    const left = new Float32Array(512), right = new Float32Array(512)
    for (const n of [1, 63, 128, 512, 13, 255, 0, 96, 127, 15]) {
      if (n === 255) { direct.up(); split.up() }
      left.fill(7)
      right.fill(8)
      const a = new Float32Array(n), b = new Float32Array(n)
      direct.render(a, b)
      split.render(left, right, n)
      sameSamples(left.subarray(0, n), a)
      sameSamples(right.subarray(0, n), b)
      assert.ok(left.subarray(n).every(x => x === 7))
      assert.ok(right.subarray(n).every(x => x === 8))
      assert.equal(direct.active, split.active)
    }
  }
})

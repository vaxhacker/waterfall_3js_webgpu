import assert from 'node:assert/strict'
import { sameBuffer, sameSamples } from './transport/pcm.mjs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const studio = createRequire(resolve('src/package.json'))
const studioExports = {
  name: 'studio-exports',
  setup(builder) {
    builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
  },
}
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { device as bufferBend } from '@waterfallmusic/sdk/devices/bufferbend'
      export { renderDevices, renderLaps, channelJobs, channelRenderer, acceptChannel } from '@waterfallmusic/sdk/devices/audio'
      export { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
      export { editMidiChain } from '@waterfallmusic/sdk/midi-effects'
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
    `,
  },
  plugins: [studioExports],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const {
  bufferBend, deviceBank, defaultsFor, renderDevices, renderLaps, channelJobs,
  channelRenderer, acceptChannel, StepSequence, editMidiChain,
} = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('live controls edit just the addressed device with the same validation as a full chain', () => {
  const s = new StepSequence()
  for (const add of ['legowelt', 'bufferbend', 'legowelt~2']) s.editChain(1, { add })
  const edit = { configure: 'legowelt~2', patch: { 'p0.level': 35, note1: 36 } }
  const before = s.chain(1)
  const expected = editMidiChain(before, edit)
  const other = s.chains[0].patches.legowelt
  s.editChain(1, edit)
  assert.equal(s.chains[0].patches.legowelt === other, true)
  edit.patch.note1 = 42
  const copy = s.chain(1)
  copy.patches['legowelt~2'].note1 = 55
  assert.deepEqual(s.chain(1), expected)
  for (const patch of [{ 'p0.level': NaN }, { note1: 4.5 }, { 'p16.level': 23 }]) {
    assert.throws(() => s.editChain(1, { ...edit, patch }), RangeError)
    assert.deepEqual(s.chain(1), expected)
  }
  s.editChain(1, { remove: 'legowelt' })
  assert.throws(() => s.editChain(1, { ...edit, configure: 'legowelt' }), RangeError)
})

function mockAudioBuffer(t) {
  const original = globalThis.AudioBuffer
  globalThis.AudioBuffer = class {
    constructor({ length, sampleRate, numberOfChannels }) {
      Object.assign(this, { length, sampleRate, numberOfChannels })
      this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(n) { return this.data[n] }
  }
  t.after(() => { if (original) globalThis.AudioBuffer = original; else delete globalThis.AudioBuffer })
}

test('an effect processes identical drum passes once but hears a tail on the return', t => {
  mockAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(120, 16)
  sequence.editChain(1, { add: 'legowelt' })
  sequence.editChain(1, { add: 'bufferbend' })
  sequence.editChain(1, { configure: 'bufferbend', patch: { amount: 62 } })
  const song = { sequence, receiver: { tuning: 440 } }
  const effect = t.mock.method(bufferBend, 'render')
  sequence.setStep(1, 1, { note: 36, velocity: 100 })
  const play = () => renderDevices(song, song, [], true)[0].buffer.data
  const early = play()
  assert.equal(effect.mock.callCount(), 1)
  for (const ear of early) {
    assert.ok(ear.some(x => x !== 0))
    sameSamples(ear.subarray(0, 96000), ear.subarray(96000))
  }
  sequence.editChain(1, { configure: 'legowelt', patch: { 'p1.play': 2, 'p1.release': 500 } })
  sequence.setStep(1, 16, { note: 37, velocity: 100, gate: 100 })
  const late = play()
  assert.equal(effect.mock.callCount(), 3)
  assert.notDeepEqual(late[0].subarray(0, 96000), late[0].subarray(96000))
})

test('a worker effect reuses only an unbroken stereo output and keeps its dry source after transfer', t => {
  const original = globalThis.AudioBuffer
  globalThis.AudioBuffer = class {
    constructor({ length }) { this.data = [new Float32Array(length), new Float32Array(length)] }
    getChannelData(n) { return this.data[n] }
  }
  const voice = 'test-dry', effect = 'test-wet'
  t.after(() => {
    deviceBank.delete(voice)
    deviceBank.delete(effect)
    if (original) globalThis.AudioBuffer = original
    else delete globalThis.AudioBuffer
  })
  let calls = 0, sides, wait = 0
  const common = { dials: [], presets: [], title: 'Test' }
  deviceBank.set(voice, {
    ...common, id: voice, kind: 'instrument', continuous: () => true,
    render(_, { left, right }) {
      calls++
      for (let i = 0; i < left.length; i++) {
        left[i] = (i % 47) / 100
        right[i] = -(i % 29) / 100
      }
    },
  })
  deviceBank.set(effect, {
    ...common, id: effect, kind: 'effect', carries: () => .01, due: () => 0, settles: () => wait,
    render(_, frame) {
      sides = [frame.left, frame.right]
      for (const side of sides) for (let i = 41; i < side.length; i++) side[i] += side[i - 41] * .3
    },
  })
  const sequence = new StepSequence()
  sequence.clock(179, 16)
  sequence.setChain(1, { ...sequence.chain(1), order: [voice, effect] })
  const song = { sequence, receiver: { tuning: 440, channel: 0 } }
  const render = channelRenderer()
  for (const expression of [35, 92, 64]) {
    wait = expression === 64 ? 3 : 0
    sequence.hold([{ channel: 1, field: 'expression', value: expression }])
    const [job] = channelJobs(song, true, [])
    const prior = calls
    const part = render(job)
    assert.equal(calls, prior || 1, 'the worker owns one dry pass')
    for (const [i, side] of [part.left, part.right].entries())
      assert.equal(sides[i].buffer === side.buffer, !wait, 'reuse requires no unheard gap')
    const copy = structuredClone(part, { transfer: [part.left.buffer, part.right.buffer] })
    const local = renderDevices({ ...song }, song, [], true)[0].buffer
    for (const [i, side] of [copy.left, copy.right].entries())
      sameSamples(side, local.getChannelData(i), 'carried insert')
  }
})

test('note edits reuse Phase Well while the next instrument hears the new score', t => {
  mockAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(180, 8)
  for (const add of ['phasewell', 'legowelt']) sequence.editChain(1, { add })
  const song = { sequence, receiver: { tuning: 440 } }
  const well = t.mock.method(deviceBank.get('phasewell'), 'render')
  const drums = t.mock.method(deviceBank.get('legowelt'), 'render')
  const play = (project = song, previous = []) => renderDevices(project, project, [], true, undefined, previous)
  sequence.setStep(1, 1, { note: 36, velocity: 105 })
  const first = play()
  const calls = well.mock.callCount()
  const strikes = drums.mock.callCount()
  assert.ok(calls > 0 && strikes > 0)
  // Keep the same drum mapping so only the note data changes the full channel key.
  sequence.setStep(1, 1, { velocity: 74 })
  const [changed] = play(song, first)
  assert.equal(well.mock.callCount(), calls)
  assert.ok(drums.mock.callCount() > strikes)
  assert.ok(changed.buffer.data[0].some((sample, i) => sample !== first[0].buffer.data[0][i]))
  sameBuffer(changed.buffer, play({ ...song })[0].buffer)
  for (const edit of [
    () => { song.receiver.tuning = 442 },
    () => sequence.clock(179, 8),
    () => sequence.editChain(1, { configure: 'phasewell', patch: { repeats: 0 } }),
  ]) {
    const before = well.mock.callCount()
    edit()
    const result = play()
    assert.ok(well.mock.callCount() > before)
    sameBuffer(result[0].buffer, play({ ...song })[0].buffer)
  }
})

test('Phase Well reuses a delayed performance until the number of laps changes', t => {
  mockAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(240, 4)
  sequence.setBars(1)
  for (const add of ['phasewell', 'legowelt']) sequence.editChain(1, { add })
  const song = { sequence, receiver: { tuning: 440 } }
  const well = t.mock.method(deviceBank.get('phasewell'), 'render')
  const delayed = project => {
    const laps = sequence.laps(() => new Map())
    assert.equal(laps.length, 2)
    let index = 0
    sequence.laps(() => {
      const lap = { takes: laps[index], index, last: index === laps.length - 1 }
      index++
      renderDevices(project, project, [], true, lap)
    })
    return renderLaps(project, laps)[0]
  }
  sequence.setStep(1, 4, { note: 36, velocity: 104, delayMs: 125 })
  const first = delayed(song)
  const calls = well.mock.callCount()
  assert.ok(calls > 0)
  sequence.setStep(1, 4, { velocity: 63 })
  const next = delayed(song)
  assert.equal(well.mock.callCount(), calls)
  assert.ok(next.buffer.data[0].some((sample, i) => sample !== first.buffer.data[0][i]))
  const reference = delayed({ ...song })
  assert.equal(next.opening, reference.opening)
  assert.equal(next.prefix, reference.prefix)
  sameBuffer(next.buffer, reference.buffer)

  const before = well.mock.callCount()
  sequence.setStep(1, 4, { delayMs: 0 })
  assert.equal(sequence.laps(() => null).length, 1)
  const [single] = renderDevices(song, song, [], true)
  assert.ok(well.mock.callCount() > before)
  const cold = { ...song }
  sameBuffer(single.buffer, renderDevices(cold, cold, [], true)[0].buffer)
})

/** Hold expression down, as a controller does. The part is mixed at another level, and the
 * notes in the score stay the same, so the dry sound of its instruments is still valid. */
const press = (sequence, value) => sequence.hold([{ channel: 1, field: 'expression', value }])
/** What Play asks a worker for, when the desk last heard these parts. Only Play lets
 * one prepare an instrument with a panel, because it can set the panel's clock. */
const startJobs = (song, heard) => channelJobs(song, true, heard, [])

test('Play seeds its worker with the dry sound of the desk, also after a score edit', t => {
  mockAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(240, 4)
  for (const add of ['driftbank', 'driftbank~2', 'legowelt']) sequence.editChain(1, { add })
  sequence.editChain(1, { configure: 'driftbank~2', patch: { repeats: 0 } })
  sequence.setStep(1, 1, { note: 36, velocity: 105 })
  const song = { sequence, receiver: { tuning: 440, channel: 0 }, clips: { events: new EventTarget() } }
  const renders = ['driftbank', 'legowelt'].map(id => t.mock.method(deviceBank.get(id), 'render'))
  const calls = () => renders.map(render => render.mock.callCount())
  const worker = channelRenderer()
  const start = (heard, expression) => {
    press(sequence, expression)
    const jobs = startJobs(song, heard)
    assert.equal(jobs.length, 1)
    assert.deepEqual(jobs[0].dry.map(([slot]) => slot).sort(), ['1/driftbank', '1/driftbank~2', '1/legowelt'])
    const before = calls()
    const result = worker(structuredClone(jobs[0]))
    const transfer = [result.left.buffer, result.right.buffer]
    const part = acceptChannel(structuredClone(result, { transfer }))
    assert.deepEqual(calls(), before, 'the worker only mixes')
    return part
  }

  const quiet = start(renderDevices(song, song, [], true, undefined, []), 27)
  const before = calls()
  sequence.setStep(1, 1, { note: 37, velocity: 79 })
  assert.equal(channelJobs(song, true, [quiet]).length, 0, 'refresh the edited panel on the desk')
  const updated = renderDevices(song, song, [], true, undefined, [quiet])
  assert.ok(calls().every((n, i) => n > before[i]))

  const final = start(updated, 97)
  const cold = { ...song }
  const [reference] = renderDevices(cold, cold, [], true)
  assert.equal(final.opening, reference.opening)
  assert.equal(final.prefix, reference.prefix)
  sameBuffer(final.buffer, reference.buffer)
})

test('a worker uses a valid seed once even when too large to retain, and rejects a stale seed', t => {
  mockAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(240, 4)
  sequence.editChain(1, { add: 'driftbank' })
  sequence.setStep(1, 1, { note: 60, velocity: 100 })
  const song = { sequence, receiver: { tuning: 440, channel: 0 }, clips: { events: new EventTarget() } }
  const live = renderDevices(song, song, [], true, undefined, [])
  press(sequence, 39)
  const [job] = startJobs(song, live)
  const small = channelRenderer(4096)
  assert.ok(job.dry[0][1].bytes > 192 * 1024 * 1024 / 4096)
  const bank = t.mock.method(deviceBank.get('driftbank'), 'render')
  const seeded = small(structuredClone(job))
  assert.equal(bank.mock.callCount(), 0, 'the received samples work without a cache slot')
  const unseeded = small({ ...job, dry: undefined })
  const once = bank.mock.callCount()
  assert.ok(once > 0, 'the oversized pass was not retained')
  for (const side of ['left', 'right']) sameSamples(seeded[side], unseeded[side])

  // A newly tuned render must ignore the old PCM even when the desk
  // supplies it again after the worker has already made the new one.
  song.receiver.tuning = 442
  const [next] = startJobs(song, live)
  assert.equal(next.dry[0][1], job.dry[0][1])
  const keep = channelRenderer()
  const current = keep(structuredClone(next))
  assert.equal(bank.mock.callCount(), 2 * once)
  const again = keep(structuredClone(next))
  assert.equal(bank.mock.callCount(), 2 * once, 'the stale seed did not evict a fresh pass')
  for (const side of ['left', 'right']) sameSamples(again[side], current[side])
  const cold = { ...song }
  sameBuffer(acceptChannel(current).buffer, renderDevices(cold, cold, [], true)[0].buffer)
})

test('transferred channel passes preserve dry caches and cannot replace newer edits', t => {
  mockAudioBuffer(t)
  const sequence = new StepSequence()
  sequence.clock(183, 8)
  sequence.setBars(2)
  const song = { sequence, receiver: { tuning: 442, channel: 0 } }
  const edit = patch => sequence.editChain(1, { configure: 'legowelt', patch })
  sequence.editChain(1, { add: 'legowelt' })
  sequence.editChain(1, { add: 'bufferbend' })
  sequence.editChain(1, { configure: 'bufferbend', patch: { amount: 62 } })
  edit({ 'p0.warp': 4, 'p0.warpRatio': 140, 'p1.play': 2, 'p1.release': 500 })
  sequence.setStep(1, 1, { note: 36, velocity: 108 })
  sequence.setStep(1, 8, { note: 37, velocity: 92, gate: 100 })
  sequence.setChannel(1, { pan: 20, volume: 92 })
  sequence.editChain(2, { add: 'glassfin' })
  sequence.setStep(2, 3, { note: 60, velocity: 100 })
  sequence.editChain(3, { add: 'pulseforge' })
  const jobs = previous => channelJobs(song, true, previous)
  const render = channelRenderer()
  const request = jobs => {
    const results = structuredClone(jobs).map(render)
    const transfer = results.flatMap(({ left, right }) => [left.buffer, right.buffer])
    return structuredClone(results, { transfer }).map(acceptChannel)
  }
  const initial = jobs([])
  assert.deepEqual(initial.map(job => job.channel), [1, 2, 3])
  const fresh = () => renderDevices(song, song, [], true)
  const expected = fresh()
  edit({ 'p0.level': 22 })
  const first = request(initial)
  assert.ok(first[0].opening > 0)
  assert.ok(first[0].buffer.data[0].some(n => n !== 0))
  const sameParts = (parts, reference) => {
    assert.equal(parts.length, reference.length)
    parts.forEach(({ buffer, ...meta }, index) => {
      const { buffer: referenceBuffer, ...referenceMeta } = reference[index]
      assert.deepEqual(meta, referenceMeta)
      sameBuffer(buffer, referenceBuffer)
    })
  }
  sameParts(first, expected)
  assert.deepEqual(jobs(first).map(job => job.channel), [1])
  const current = renderDevices(song, song, [], true, undefined, first)
  assert.notEqual(current[0], first[0])
  assert.equal(current[1], first[1])
  sameParts(current, fresh())
  const [updated] = request(jobs(first))
  sameParts([updated], [current[0]])
  edit({ 'p2.level': 17 })
  const active = [updated, ...first.slice(1)]
  assert.deepEqual(jobs(active), [])
  assert.equal(renderDevices(song, song, [], true, undefined, active)[0], updated)
  // A new expression reuses the worker's dry audio after the output arrays
  // from the previous request have been transferred to the desk.
  press(sequence, 90)
  const drums = t.mock.method(deviceBank.get('legowelt'), 'render')
  const [quiet] = request(jobs(active))
  assert.equal(drums.mock.callCount(), 0)
  sameParts([quiet], [fresh()[0]])
})

test('a long song stays local and malformed channel replies cannot reach a player', () => {
  const sequence = new StepSequence()
  sequence.editChain(1, { add: 'legowelt' })
  const song = { sequence, receiver: { tuning: 440, channel: 0 } }
  assert.equal(channelJobs(song, true, []).length, 1)
  Object.defineProperty(sequence, 'seconds', { value: 300 })
  assert.deepEqual(channelJobs(song, true, []), [])
  const right = new Float32Array(2)
  for (const left of [new Float32Array(0), new Float32Array(1), [1, 2]])
    assert.throws(() => acceptChannel({ left, right }), /Invalid channel samples/)
})

test('channel jobs leave receiver, monitored and cut channels with the project', () => {
  const sequence = new StepSequence()
  const song = { sequence, receiver: { tuning: 440, channel: 1 } }
  for (const n of [1, 3]) sequence.editChain(n, { add: 'legowelt' })
  sequence.editChain(4, { add: 'onewave' })
  sequence.editChain(6, { add: 'bufferbend' })
  const jobs = () => channelJobs(song, true, []).map(job => job.channel)
  assert.deepEqual(jobs(), [3])
  sequence.setChannel(3, { mute: true })
  assert.deepEqual(jobs(), [])
  sequence.setChannel(3, { mute: false })
  sequence.setStep(3, 16, { note: 36, velocity: 108, delayMs: 250 })
  assert.deepEqual(jobs(), [], 'a later lap has a different score')
  sequence.setStep(3, 16, { delayMs: 0 })
  assert.deepEqual(jobs(), [3])
  sequence.setBars(2)
  sequence.loopBars(sequence.seconds / 2, sequence.seconds / 2)
  assert.deepEqual(jobs(), [])
})

test('Break Deck follows its source lane through identical and empty MIDI bars', () => {
  const sequence = new StepSequence()
  sequence.clock(120, 16)
  sequence.editChain(1, { add: 'breakdeck' })
  assert.equal(sequence.bars, 1, 'the instrument leaves Auto Bars alone')
  sequence.setBars(2)
  const song = { sequence, receiver: { tuning: 440, channel: 0 } }
  const render = channelRenderer()
  for (const withNotes of [false, true]) {
    if (withNotes) sequence.setStep(1, 1, { note: 60, velocity: 100 })
    const [job] = channelJobs(song, true, [])
    assert.equal(job.rounds, 1)
    assert.equal(job.scores[0].bars, 2)
    const { left, right } = render(job)
    for (const side of [left, right]) {
      assert.equal(side.length, 192000)
      assert(side.subarray(24000, 72000).some((v, i) => Math.abs(v - side[i + 120000]) > .01))
    }
  }
})

test('a device whose panel follows its own render never goes to the worker', () => {
  const size = 9600
  const follows = [...deviceBank.values()].filter(d => {
    if (!d.render) return false
    // Only a render that leaves something for the panel asks which player it is for.
    let asked = false
    const frame = {
      left: new Float32Array(size), right: new Float32Array(size),
      channel: 1, length: 2, tempo: 150, rate: 48000, root: 440, scheduled: true,
      controls: [], notes: [{ at: 0, note: 48, length: 1, velocity: 100 }], sources: [],
      get player() { asked = true; return undefined },
    }
    d.render(defaultsFor(d), frame)
    return asked
  })
  assert.ok(follows.length >= 4)
  const worker = follows.filter(({ id, kind }) => {
    const sequence = new StepSequence()
    if (kind === 'effect') sequence.editChain(1, { add: 'legowelt' })
    sequence.editChain(1, { add: id })
    return channelJobs({ sequence, receiver: { tuning: 440, channel: 0 } }, true, []).length
  })
  assert.deepEqual(worker.map(d => d.id), [])
})

const silence = side => side.every(n => n === 0)
const peak = side => side.reduce((high, n) => Math.max(high, Math.abs(n)), 0)
function bend(patch, options = {}) {
  const frame = {
    left: new Float32Array(512),
    right: new Float32Array(512),
    channel: 1, length: 1, tempo: 120, rate: 8000, root: 440, scheduled: true,
    controls: [], notes: [],
    sources: [{ id: 'pad-3', rate: 8000, left: Float32Array.of(0.5), right: Float32Array.of(-0.25) }],
    ...options,
  }
  bufferBend.render({ source: 2, pad: 3, steps: 0, amount: 100, ...patch }, frame)
  return frame
}

test('Buffer Bend follows each side of the insert and keeps the SDK standalone pad player', () => {
  const preview = bend({}, { scheduled: false })
  assert.equal(preview.left[0], 0.5)
  assert.equal(preview.right[0], -0.25)
  for (const source of [1, 2]) {
    const idle = bend({ source })
    assert.ok(silence(idle.left) && silence(idle.right))
    const hit = new Float32Array(512)
    hit[42] = 0.25
    const active = bend({ source }, { left: hit })
    assert.ok(silence(active.left.subarray(0, 42)) && peak(active.left) > 0)
    assert.ok(silence(active.right))
    const dry = Float32Array.of(0.25, 0, -0.5, 0.125)
    assert.deepEqual(bend({ source, amount: 0 }, { left: dry.slice() }).left, dry)
    assert.ok(silence(bend({ source, mode: 1, amount: 0 }, { left: dry.slice() }).left))
  }
  const left = () => new Float32Array(512).fill(0.25)
  assert.equal(bend({ amount: 50 }, { left: left() }).left[0], 0.1875)
  assert.equal(bend({ amount: 100 }, { left: left() }).left[0], 0.125)
})

test('Buffer Bend treats zero-velocity MIDI as a release, even with input on the strip', () => {
  const play = velocity => bend({ mode: 1 }, {
    left: new Float32Array(512).fill(0.5),
    notes: [{ note: 60, velocity, at: 0, length: 1 }],
  })
  assert.ok(silence(play(0).left))
  assert.ok(peak(play(96).left) > 0)
})

test('Buffer Bend in the Music rack hears expression but not the fader, and leaves a silent second bus silent', t => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'AudioBuffer', saved)
    else delete globalThis.AudioBuffer
  })
  globalThis.AudioBuffer = class {
    constructor({ length, numberOfChannels }) {
      this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(side) { return this.data[side] }
  }
  const sequence = new StepSequence()
  sequence.clock(240, 2)
  sequence.editChain(1, { add: 'glassfin' })
  sequence.editChain(1, { add: 'bufferbend' })
  const patch = { ...sequence.chain(1).patches.bufferbend, source: 2, pad: 1, amount: 100, steps: 0, midi: 0 }
  sequence.editChain(1, { configure: 'bufferbend', patch })
  const song = { sequence, receiver: { tuning: 440 } }
  const render = (loop, channel = {}) => {
    sequence.setChannel(1, { volume: 127, expression: 127, pan: 64, ...channel })
    const buffer = new AudioBuffer({ length: Math.ceil(48000 * sequence.seconds), numberOfChannels: 2 })
    const parts = renderDevices(song, song, [{ channel: 1, source: 'Wf33', buffer }], loop)
    const wf = parts.find(part => part.source === 'Wf33').buffer
    assert.ok(silence(wf.getChannelData(0)) && silence(wf.getChannelData(1)))
    return parts.find(part => part.source === 'Synth').buffer.data
  }
  sequence.editChain(1, { configure: 'bufferbend', patch: { mode: 0, amount: 0 } })
  const dry = new AudioBuffer({ length: 6000, numberOfChannels: 2 })
  dry.getChannelData(0).fill(0.27)
  const original = { channel: 1, source: 'Wf33', buffer: dry }
  assert.ok(renderDevices(song, song, [original], true).includes(original))
  sequence.editChain(1, { configure: 'bufferbend', patch })
  for (const loop of [false, true]) {
    sequence.setStep(1, 1, { note: 60, velocity: 0, gate: 90 })
    assert.ok(render(loop).every(silence))
    sequence.setStep(1, 1, { note: 60, velocity: 100, gate: 90 })
    assert.ok(render(loop, { expression: 0 }).every(silence))
    const loud = render(loop)
    const highest = sides => Math.max(...sides.map(peak))
    assert.ok(highest(loud) > 0)
    const quiet = highest(render(loop, { expression: 32 }))
    assert.ok(quiet > 0 && quiet < highest(loud) / 2)
    for (const mix of [{ volume: 0 }, { pan: 0 }, { pan: 127, volume: 32 }])
      render(loop, mix).forEach((side, i) => sameSamples(side, loud[i], JSON.stringify(mix)))
  }
})

test('Escape while composing a channel name cancels the text and leaves the window open', async t => {
  const { JSDOM } = await import('jsdom')
  const { Script } = await import('node:vm')
  const { outputFiles: [bundle] } = await build({
    stdin: {
      resolveDir: resolve('examples/mixer'),
      contents: `export { DuetDesktop } from '@waterfallmusic/sdk/desktop'
        import '@waterfallsim/studio/ui/channel-controls'`,
    },
    plugins: [studioExports],
    loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'text' },
    bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'desk',
  })
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const { DuetDesktop } = new Script(bundle.text + '\ndesk').runInContext(dom.getInternalVMContext())
  const { document, KeyboardEvent, customElements } = dom.window
  const closed = []
  // Only the key handling is under test. The windows are a stand-in.
  class Desk extends DuetDesktop {
    get desktop() { return { active: 'mixer', close: id => closed.push(id) } }
    get renderRoot() { return { querySelector: () => null } }
    set renderRoot(_) {}
    connectedCallback() {}
  }
  customElements.define('test-desk', Desk)
  const desk = new Desk()
  const name = document.createElement('mixer-channel-name')
  Object.assign(name, { kind: 'MIDI', channel: 1, value: 'Bass' })
  const page = document.body.appendChild(document.createElement('div'))
  page.append(name)
  await name.updateComplete
  const input = name.shadowRoot.querySelector('input')
  // Hand the field's own event path to the desk, as a window inside it would.
  page.addEventListener('keydown', event => desk.dispatchEvent(new KeyboardEvent('keydown', {
    key: event.key, isComposing: event.isComposing, keyCode: event.keyCode, cancelable: true,
  })))
  const press = options => input.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Escape', bubbles: true, composed: true, cancelable: true, ...options,
  }))
  press({ isComposing: true })
  press({ keyCode: 229 })
  assert.deepEqual(closed, [], 'composition')
  press({})
  assert.deepEqual(closed, [], 'the field itself takes a plain Escape')
  const changes = []
  name.addEventListener('channel-name-change', e => changes.push(e.detail.name))
  Object.assign(name, { value: '', fallback: 'Bass' })
  await name.updateComplete
  input.focus()
  input.value = 'Draft'
  name.fallback = 'Lead'
  await name.updateComplete
  press({})
  await name.updateComplete
  assert.equal(input.value, 'Lead')
  assert.deepEqual(changes, [], 'Escape never saves a changing fallback as a typed name')
  desk.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
  assert.deepEqual(closed, ['mixer'], 'Escape elsewhere still closes the window')
})

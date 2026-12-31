import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { deferred } from './deferred.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: "export * from '@waterfallmusic/sdk/sequence'; export * from '@waterfallmusic/sdk/midi-output'; export { LoopClock } from '@waterfallmusic/sdk/loop-clock'",
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { StepSequence, MidiOutput, MidiQueue, LoopClock } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

function port(id) {
  return {
    id, state: 'connected', log: [],
    async open() { this.log.push('open') },
    async close() { this.log.push('close') },
    send(bytes) { this.log.push([...bytes]) },
  }
}

function access(...ports) {
  return Object.assign(new EventTarget(), { outputs: new Map(ports.map(p => [p.id, p])) })
}

test('replacing a still-connected MIDI port under the same ID releases its note and revokes grants', async () => {
  const old = port('usb')
  const replacement = port('usb')
  const devices = access(old)
  const score = new StepSequence()
  score.clock(60)
  score.setStep(16, 1, { note: 61, velocity: 79, gate: 100 })
  const out = new MidiOutput(score)
  const clock = { origin: 0, start: 0, end: 1 }
  await out.connect(async () => devices)
  await out.select(old.id)
  out.arm(16, true)
  out.schedule(clock, 0, 0)
  devices.outputs.set(old.id, replacement)
  devices.dispatchEvent(new Event('statechange'))
  assert.deepEqual(old.log.slice(-3), [[0x9f, 61, 79], [0x8f, 61, 0], 'close'])
  assert.deepEqual(out.describe(), { connected: false, armed: [] })
  assert.deepEqual(replacement.log, [])
  await out.select(replacement.id)
  out.schedule(clock, 0, 0)
  assert.deepEqual(replacement.log, ['open'])
  out.arm(16, true)
  out.schedule(clock, 0, 0)
  assert.deepEqual(replacement.log.at(-1), [0x9f, 61, 79])
  out.disconnect()
})

test('late MIDI opens and failures cannot displace the newer armed port', async () => {
  for (const failed of [false, true]) {
    const slow = port('slow')
    const ready = port('ready')
    let finish
    slow.open = () => new Promise((resolve, reject) => {
      finish = failed ? () => reject(Error('unavailable')) : resolve
    })
    const out = new MidiOutput(new StepSequence())
    await out.connect(async () => access(slow, ready))
    const opening = out.select(slow.id)
    assert.equal(out.pending, true)
    await out.select(ready.id)
    out.arm(2, true)
    finish()
    await opening
    assert.equal(out.selected, ready.id)
    assert.equal(out.pending, false)
    assert.equal(out.error, '')
    assert.deepEqual(out.describe(), { connected: true, armed: [2] })
    assert.deepEqual(ready.log, ['open'])
    if (!failed) assert.deepEqual(slow.log, ['close'])
    out.disconnect()
  }
})

test('overlapping selections of the same MIDI port leave the shared connection open', async () => {
  for (const order of [[0, 1], [1, 0]]) {
    const shared = port('shared')
    const out = new MidiOutput(new StepSequence())
    await out.connect(async () => access(shared))
    const requests = [deferred(), deferred()]
    let next = 0
    shared.open = () => requests[next++].promise
    const selections = [out.select(shared.id), out.select(shared.id)]
    for (const i of order) {
      requests[i].resolve()
      await requests[i].promise
      assert.deepEqual(shared.log, [])
    }
    await Promise.all(selections)
    assert.deepEqual(shared.log, [])
    assert.equal(out.selected, shared.id)
    out.disconnect()
    assert.deepEqual(shared.log, ['close'])
  }
})

test('an earlier successful open is released if its replacement fails or is abandoned', async () => {
  for (const action of ['reject', 'disconnect', 'switch', 'cancel']) {
    const shared = port('shared')
    const other = port('other')
    const out = new MidiOutput(new StepSequence())
    await out.connect(async () => access(shared, other))
    const requests = [deferred(), deferred()]
    let next = 0
    shared.open = () => requests[next++].promise
    const first = out.select(shared.id)
    const second = out.select(shared.id)
    requests[0].resolve()
    await first
    assert.deepEqual(shared.log, [])
    if (action === 'disconnect') out.disconnect()
    if (action === 'switch') await out.select(other.id)
    if (action === 'cancel') await out.select()
    if (action !== 'reject') assert.deepEqual(shared.log, ['close'], action)
    requests[1].resolve(Promise.reject(new Error('busy')))
    await second
    assert.deepEqual(shared.log, ['close'], action)
    assert.deepEqual(out.describe(), { connected: action === 'switch', armed: [] })
    assert.deepEqual(other.log, action === 'switch' ? ['open'] : [])
    out.disconnect()
  }
})

test('a pending output cannot transfer its selection to a replacement with the same ID', async () => {
  const old = port('usb')
  const replacement = port('usb')
  const devices = access(old)
  const out = new MidiOutput(new StepSequence())
  await out.connect(async () => devices)
  const opening = deferred()
  old.open = () => opening.promise
  const selection = out.select(old.id)
  devices.outputs.set(old.id, replacement)
  devices.dispatchEvent(new Event('statechange'))
  opening.resolve()
  await selection
  assert.deepEqual(old.log, ['close'])
  assert.deepEqual(replacement.log, [])
  assert.equal(out.pending, false)
  assert.ok(out.error)
  assert.throws(() => out.arm(1, true))
  await out.select(replacement.id)
  assert.equal(out.error, '')
  assert.deepEqual(out.describe(), { connected: true, armed: [] })
  out.disconnect()
})

test('denied MIDI access and a failed open allow a clean, unarmed retry', async () => {
  const out = new MidiOutput(new StepSequence())
  await out.connect(async () => { throw Error('denied') })
  assert.equal(out.hasAccess, false)
  assert.equal(out.pending, false)
  assert.ok(out.error)
  const usb = port('usb')
  await out.connect(async () => access(usb))
  const open = usb.open
  usb.open = async () => { throw Error('busy') }
  await out.select(usb.id)
  assert.equal(out.pending, false)
  assert.ok(out.error)
  assert.throws(() => out.arm(1, true))
  usb.open = open
  await out.select(usb.id)
  assert.equal(out.error, '')
  assert.deepEqual(out.describe(), { connected: true, armed: [] })
  out.disconnect()
})

// Two 100 ms cells retrigger the same key with opposite velocity extremes.
function pattern() {
  const score = new StepSequence()
  score.clock(150, 2)
  score.setChannel(16, { program: 33, volume: 92, pan: 21, expression: 78 })
  score.setStep(16, 1, { note: 60, velocity: 1, gate: 100 })
  score.setStep(16, 2, { note: 60, velocity: 127, gate: 100 })
  return score
}

function wire(score, seekMs, durationMs, cadence, loop) {
  // AudioContext seconds and performance milliseconds have different origins.
  const start = 17.625
  const epoch = 9123.75
  const clock = { start, origin: start - seekMs / 1000, end: start + durationMs / 1000, loop }
  const sent = []
  let previous = -Infinity
  const port = {
    clear() { assert.fail('An uninterrupted performance must not cancel scheduled events') },
    send(bytes, at) {
      assert.ok(at >= previous, 'MIDI timestamps must be monotonic')
      previous = at
      sent.push([at, ...bytes])
    },
  }
  const queue = new MidiQueue(port, score, clock, new Set([16]))
  for (let ms = -200, i = 0; ms < durationMs; ms += cadence[i++ % cadence.length]) {
    queue.schedule(start + ms / 1000, epoch + ms)
  }
  queue.stop(epoch + durationMs + 1)
  // Round to microseconds in dispatch order so swapping tied packets still fails.
  const rows = sent.map(([ms, ...bytes]) => [Math.round(ms * 1000) - epoch * 1000, ...bytes])
  assert.deepEqual(rows.slice(0, 4), [
    [0, 0xcf, 33], [0, 0xbf, 7, 92], [0, 0xbf, 10, 21], [0, 0xbf, 11, 78],
  ])
  return rows.slice(4)
}

test('MIDI refills preserve exact wire order from a mid-note seek through a partial last lap', () => {
  const score = pattern()
  score.setStep(1, 1, { velocity: 55 }) // unarmed
  score.setTrack(2, { channel: 16 })
  score.setStep(2, 1, { note: 127, velocity: 74, gate: 50 })
  score.setEffects(2, { offsetMs: 13 })

  // Seek 50 ms into cell two. The second track plays from 13–63 ms of each lap.
  for (const cadence of [[17], [120], [31, 0, 119, 3, 87]]) {
    assert.deepEqual(wire(score, 350, 367, cadence), [
      [0, 0x9f, 60, 127],
      [50_000, 0x8f, 60, 0], [50_000, 0x9f, 60, 1],
      [63_000, 0x9f, 127, 74], [113_000, 0x8f, 127, 0],
      [150_000, 0x8f, 60, 0], [150_000, 0x9f, 60, 127],
      [250_000, 0x8f, 60, 0], [250_000, 0x9f, 60, 1],
      [263_000, 0x9f, 127, 74], [313_000, 0x8f, 127, 0],
      [350_000, 0x8f, 60, 0], [350_000, 0x9f, 60, 127],
      [367_000, 0x8f, 60, 0],
    ], 'Refill intervals in ms ' + cadence)
  }
})

test('a seek one sample either side of a loop edge chases only the currently held voice', () => {
  const score = pattern()
  const sampleMs = 1000 / 48000
  const seek = frames => wire(score, 7400 + frames * sampleMs, 5 * sampleMs, [100])
  assert.deepEqual(seek(-1), [
    [0, 0x9f, 60, 127], [21, 0x8f, 60, 0], [21, 0x9f, 60, 1], [104, 0x8f, 60, 0],
  ])
  for (const frames of [0, 1]) {
    assert.deepEqual(seek(frames), [[0, 0x9f, 60, 1], [104, 0x8f, 60, 0]])
  }
})

test('a loop retrigger at the playback cutoff belongs only to a longer performance', () => {
  const score = pattern()
  score.setStep(16, 2, { releaseVelocity: 95 })
  const through = frames => wire(score, 150, 50 + frames * 1000 / 48000, [50])
  const attack = [0, 0x9f, 60, 127]
  const release = [50_000, 0x8f, 60, 95]
  assert.deepEqual(through(-1), [attack, [49_979, 0x8f, 60, 0]])
  assert.deepEqual(through(0), [attack, release])
  assert.deepEqual(through(1), [attack, release, [50_000, 0x9f, 60, 1], [50_021, 0x8f, 60, 0]])
})

test('a range jump preserves Lift at the edge without starting a new note at the cutoff', () => {
  const score = pattern()
  score.setStep(16, 1, { releaseVelocity: 79 })
  for (const cadence of [[17], [120]]) {
    const loop = new LoopClock({ start: 0, length: 1 }, 2, 0)
    assert.deepEqual(wire(score, 0, 200, cadence, loop), [
      [0, 0x9f, 60, 1], [100_000, 0x8f, 60, 79],
      [100_000, 0x9f, 60, 1], [200_000, 0x8f, 60, 79],
    ])
  }
})

// Only packets that have reached the virtual hardware survive a whole-port clear.
function performanceRig(start = 0) {
  const score = new StepSequence()
  score.clock(150, 4) // One step every 100 ms
  score.setStep(1, 1, { note: 60, velocity: 90, gate: 100 })
  score.setStep(1, 2, { note: 62, velocity: 70, gate: 100 })
  const armed = new Set([1, 16])
  let now = 0
  const heard = []
  const pending = []
  const port = {
    send(bytes, at = now) {
      const event = [Math.round(at * 1000) / 1000, ...bytes]
      if (at <= now) heard.push(event)
      else pending.push(event)
    },
    clear() {
      pending.length = 0
    },
  }
  const queue = new MidiQueue(port, score, { origin: start, start, end: Infinity }, armed)
  function advance(ms) {
    now = ms
    pending.sort((a, b) => a[0] - b[0])
    while (pending.length && pending[0][0] <= now) heard.push(pending.shift())
    return now
  }
  const tick = ms => queue.schedule(ms / 1000, advance(ms))
  return { score, queue, armed, heard, pending, advance, tick }
}

test('the MIDI queue forgets strikes after their releases reach the port', () => {
  const { queue, tick, advance } = performanceRig()
  for (let ms = 0; ms <= 4000; ms += 20) tick(ms)
  // The first note is held and the second is scheduled.
  assert.equal(queue.struck.size, 2)
  queue.stop(advance(4010))
  assert.equal(queue.struck.size, 0)
})

test('a live track move releases the old channel and a pan edit preserves the replacement notes', () => {
  const { score, queue, heard, pending, advance, tick } = performanceRig()
  tick(0)
  assert.deepEqual(heard.at(-1), [0, 0x90, 60, 90])
  assert.deepEqual(pending, [[100, 0x80, 60, 0], [100, 0x90, 62, 70]])
  heard.length = 0
  score.setTrack(1, { channel: 16, transpose: 12 })
  score.setChannel(16, { program: 9, expression: 43 })
  tick(25)
  score.setChannel(16, { pan: 5 })
  tick(90)
  queue.stop(advance(135))
  queue.stop(advance(140))
  advance(500)
  assert.deepEqual(heard, [
    [25, 0x80, 60, 0], [25, 0xcf, 9], [25, 0xbf, 11, 43], [25, 0x9f, 72, 90],
    [90, 0xbf, 10, 5],
    [100, 0x8f, 72, 0], [100, 0x9f, 74, 70],
    [135, 0x8f, 74, 0],
  ])
})

test('rearming chases the current note with fresh setup while preserving neighbor timestamps', () => {
  const { score, queue, armed, heard, advance, tick } = performanceRig()
  score.setStep(16, 1, { note: 60, velocity: 80, gate: 100 })
  score.setStep(16, 2, { note: 62, velocity: 75, gate: 100 })
  score.setChannel(1, { program: 37 })
  tick(0)
  assert.deepEqual(heard.slice(-2), [[0, 0x90, 60, 90], [0, 0x9f, 60, 80]])
  heard.length = 0
  // No intervening refill can repair a dropped release on channel 16.
  armed.delete(1)
  queue.disarm(1, advance(30))
  advance(110)
  armed.add(1)
  queue.invalidate()
  tick(110)
  advance(205)
  queue.stop(205)
  advance(500)
  assert.deepEqual(heard, [
    [30, 0x80, 60, 0],
    [100, 0x8f, 60, 0], [100, 0x9f, 62, 75],
    [110, 0xc0, 37], [110, 0xb0, 7, 100], [110, 0xb0, 10, 64], [110, 0xb0, 11, 127],
    [110, 0x90, 62, 70],
    [200, 0x80, 62, 0], [200, 0x8f, 62, 0],
  ])
})

test('replacing a score before start cancels even pending program and controller changes', () => {
  const { score, queue, heard, pending, advance, tick } = performanceRig(0.05)
  tick(0)
  assert.equal(pending.length, 9)
  const next = new StepSequence()
  next.setChannel(16, { solo: true, program: 51, volume: 85 })
  next.setStep(16, 1, { note: 42, velocity: 77 })
  score.replaceFrom(next)
  tick(20)
  assert.deepEqual(heard, [])
  queue.stop(advance(75))
  advance(500)
  assert.deepEqual(heard, [
    [50, 0xcf, 51], [50, 0xbf, 7, 85], [50, 0xbf, 10, 64], [50, 0xbf, 11, 127],
    [50, 0x9f, 42, 77], [75, 0x8f, 42, 0],
  ])
})

test('Stop during preroll cancels channel setup without releasing any unplayed notes', () => {
  const { queue, heard, pending, advance, tick } = performanceRig(0.05)
  tick(0)
  assert.equal(pending.length, 9)
  queue.stop(advance(49))
  advance(500)
  assert.deepEqual(heard, [])
})

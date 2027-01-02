import { MidiQueue } from './midi/score-queue.mjs'
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { test } from 'node:test'
import { random, rounds, seed } from './music-chaos.mjs'
import { defaults, modules } from './music-dsp.mjs'
import { reaches, withGains } from './transport/plain-wires.mjs'

const {
  sequence: { StepSequence, channelNumbers },
  bank: { deviceBank },
  sources: { generators },
  effects: { midiDevices },
  gates: { MidiGates },
} = await modules({
  sequence: 'sequence',
  bank: 'devices/bank',
  sources: 'generators/bank',
  effects: 'midi-effects',
  gates: 'gates',
})

const channel = ([status]) => (status & 15) + 1
const note = ([status]) => status >> 4 === 8 || status >> 4 === 9

// A score reader with its own millisecond clock. Count each unison separately.
// Only packets already delivered can require an immediate release on Stop.
function receiver(score, channels) {
  let now = 0
  const held = [], pending = [], immediate = []
  function deliver([status, key, velocity]) {
    const address = (status & 15) * 128 + key
    if (status >> 4 === 9) {
      assert.ok(velocity > 0)
      held.push(address)
    } else if (status >> 4 === 8) {
      const index = held.indexOf(address)
      assert.notEqual(index, -1, `unmatched release on channel ${(status & 15) + 1}, note ${key}`)
      held.splice(index, 1)
    }
  }
  const port = {
    clear() { pending.length = 0 },
    send(bytes, at = now) {
      assert.ok(channels.has(channel(bytes)), 'note on an unrelated channel')
      assert.ok(bytes.slice(1).every(n => Number.isInteger(n) && n >= 0 && n <= 127))
      assert.ok(at >= now)
      if (at === now) {
        immediate.push(bytes)
        deliver(bytes)
      } else {
        assert.ok(at >= (pending.at(-1)?.at ?? now), 'packets out of timestamp order')
        pending.push({ at, bytes })
      }
    },
  }
  const queue = new MidiQueue(port, score, { start: 0, origin: 0, end: Infinity }, channels)
  return {
    pending,
    keys: () => held.toSorted((a, b) => a - b),
    refill(ms) {
      now = ms
      while (pending.length && pending[0].at <= now) deliver(pending.shift().bytes)
      immediate.length = 0
      queue.schedule(ms / 1000, now)
      return immediate
    },
    stop() {
      queue.stop(now)
      assert.deepEqual(pending, [])
      assert.deepEqual(held, [])
      queue.stop(now)
    },
  }
}

function checkPending(next, due, label) {
  assert.equal(next.length, due.length, `${label} next 120 ms`)
  for (const [i, event] of next.entries()) {
    assert.deepEqual(event.bytes, due[i].bytes, `${label} at ${due[i].at} ms`)
    assert.ok(Math.abs(event.at - due[i].at) < 1e-6, `${label} timestamp changed`)
  }
}

const processors = [...deviceBank.values()].filter(d => d.process || d.kind === 'monitor')
for (const device of [...Object.values(generators), ...processors]) {
  const { id, dials } = device
  test(`MIDI chaos • ${id} replaces queued notes during edits and gives back PX • seed ${seed}`, () => {
    const draw = random(`midi/${id}`)
    const n = 1 + Math.floor(draw() * 16)
    const score = new StepSequence()
    score.clock(300, 24)
    score.setStep(17 - n, 1, { note: 0, velocity: 127 }) // A neighbour on another channel.
    for (let i = 1; i <= 24; i++)
      score.setStep(n, i, { note: 48 + i % 3, velocity: i % 2 ? 127 : 1, gate: 100 })
    const wire = () => score.laps(() => score.messages(), 0, 0)[0]
      .filter(e => e.voice !== undefined && channel(e.bytes) === n)
    const dry = wire()
    assert.equal(dry.length, 48, 'PX must play every step')
    const player = receiver(score, new Set([n]))
    function check(ms, label) {
      player.refill(ms)
      const open = new Map(), keys = [], due = []
      for (const { seconds, bytes, voice } of wire()) {
        const at = seconds * 1000
        assert.ok(at >= 0 && at <= score.seconds * 1000 + 1e-6, label)
        if (bytes[0] >> 4 === 9) {
          assert.ok(!open.has(voice), label)
          open.set(voice, { at, key: bytes[1] })
        } else {
          const hit = open.get(voice)
          assert.ok(hit && hit.key === bytes[1] && hit.at < at, label)
          if (hit.at <= ms && ms < at) keys.push((n - 1) * 128 + hit.key)
          open.delete(voice)
        }
        if (ms < at && at <= ms + 120 + 1e-6) due.push({ at, bytes })
      }
      assert.equal(open.size, 0, label)
      assert.deepEqual(player.keys(), keys.sort((a, b) => a - b), `${label} held`)
      checkPending(player.pending.filter(e => note(e.bytes)), due, label)
    }
    for (let run = 1; run <= rounds; run++) {
      if (generators[id]) score.setGenerator(n, { active: id, patches: {} })
      else {
        score.editChain(n, { add: id })
        if (run > 1) score.editChain(n, { configure: id, patch: defaults(device) })
      }
      assert.ok(wire().length, 'initial pattern is silent')
      check(0, 'default')
      // Two quick edits inside one lookahead, then a stall well beyond it.
      for (const [i, ms] of [3.125, 32.125, 883.125].entries()) {
        const patch = Object.fromEntries(dials.map(d =>
          [d.key, draw() < 0.5 ? d.value : draw() < 0.5 ? d.min : d.max]))
        if (generators[id]) score.setGenerator(n, { active: id, patches: { [id]: patch } })
        else score.editChain(n, { configure: id, patch })
        check(ms, `round ${run}, edit ${i + 1}`)
      }
      if (generators[id]) score.setGenerator(n, { active: null, patches: {} })
      else score.editChain(n, { remove: id })
      assert.deepEqual(wire(), dry, 'PX changed after removal')
      check(889.125, 'removed')
      player.stop()
    }
  })
}

test(`MIDI chaos • mute and repitch 16-channel unisons • seed ${seed}`, () => {
  const score = new StepSequence()
  score.clock(300, 2) // 50 ms per step, 100 ms per lap, shorter than one refill.
  const channels = new Set(channelNumbers)
  const player = receiver(score, channels)
  for (const n of channelNumbers) {
    score.setStep(n, 1, { note: 60, velocity: 1, gate: 100 })
    score.setStep(n, 2, { note: 60, velocity: 127, gate: 100 })
    for (const add of Object.keys(midiDevices)) score.editChain(n, { add })
  }
  const draw = random('midi/unisons')
  for (let i = 0; i < 32 * rounds; i++) {
    const ms = i * 37 + 0.375
    const sounding = [], due = []
    for (const n of channelNumbers) {
      const semitones = draw() < 0.5 ? -48 : 48
      score.editChain(n, { set: {
        semitones, lowNote: 12, highNote: 108, curve: 100, gateScale: 200, offsetMs: 1,
      } })
      // Both attacks pass exactly on the edges of the pitch window. The
      // doubled gate overlaps the second attack, then both end at the lap.
      const pitch = 60 + semitones
      for (let lap = ms - ms % 100; lap <= ms + 120; lap += 100) {
        for (const [onset, velocity] of [[1, 11], [51, 127]]) {
          const at = lap + onset
          const bytes = [0x90 + n - 1, pitch, velocity]
          if (at <= ms) sounding.push(bytes)
          else if (at <= ms + 120) due.push({ at, bytes })
          if (lap + 100 <= ms + 120) due.push({ at: lap + 100, bytes: [0x80 + n - 1, pitch, 0] })
        }
      }
    }
    due.sort((a, b) => a.at - b.at)
    const keys = notes => notes.map(bytes => (channel(bytes) - 1) * 128 + bytes[1])
    player.refill(ms)
    assert.deepEqual(player.keys(), keys(sounding), `sounding at ${ms}`)
    checkPending(player.pending, due, `repitch at ${ms}`)
    const n = i % 16 + 1
    const muted = sounding.filter(bytes => channel(bytes) === n)
    score.setChannel(n, { mute: true })
    assert.deepEqual(player.refill(ms), muted.map(([status, key]) => [status - 16, key, 0]), `mute ${n}`)
    assert.deepEqual(player.keys(), keys(sounding.filter(bytes => channel(bytes) !== n)))
    checkPending(player.pending, due.filter(e => channel(e.bytes) !== n), `mute ${n} at ${ms}`)
    score.setChannel(n, { mute: false })
    assert.deepEqual(player.refill(ms), muted, `unmute ${n}`)
    assert.deepEqual(player.keys(), keys(sounding))
    checkPending(player.pending, due, `unmute ${n} at ${ms}`)
  }
  player.stop()
})

test('MIDI chaos • muting one channel leaves pitch bend, slide and pressure on the other', () => {
  const score = new StepSequence()
  score.clock(120, 4)
  for (const n of [1, 16]) {
    score.setStep(n, 1, { note: 60, velocity: 127, gate: 100 })
    score.setStep(n, 2, { note: 72, velocity: 127, gate: 100 })
    score.editChain(n, { add: 'driftwood' })
    score.editChain(n, { configure: 'driftwood', patch: { start: 0 } })
    score.editChain(n, { add: 'ribbonbend' })
    score.editChain(n, { configure: 'ribbonbend', patch: { slideDefault: 127 } })
  }
  const expression = () => score.messages()
    .filter(e => e.automation && (e.bytes[0] >> 4 !== 11 || e.bytes[1] === 74))
    .map(e => [e.seconds, ...e.bytes])
  const before = expression()
  assert.deepEqual(new Set(before.map(([, status]) => status)), new Set([0xb0, 0xd0, 0xe0, 0xbf, 0xdf, 0xef]))
  for (const n of [1, 16]) {
    const values = status => before.filter(([, s]) => s === status + n - 1)
      .map(([at, , ...bytes]) => [at, ...bytes])
    assert.deepEqual(values(0xb0), [[0, 74, 127], [0.25, 74, 64]])
    assert.deepEqual(values(0xd0), [[0, 127], [0.25, 0]])
    const bend = values(0xe0).map(([at, low, high]) => [at, low + 128 * high])
    assert.deepEqual(bend[0], [0, 8192])
    assert.ok(bend.some(([at, value]) => at > 0 && at < 0.125 && value !== 8192))
    assert.deepEqual(bend.at(-1), [0.125, 8192])
  }
  score.setChannel(16, { mute: true })
  assert.deepEqual(expression(), before.filter(([, status]) => (status & 15) === 0))
})

test('MIDI chaos • strip gates cancel muted steps, recover after a stall and disconnect on close', () => {
  const sequence = new StepSequence()
  sequence.clock(120, 4) // Half-second loop. One quiet step, one loud step, then silence.
  sequence.setChannel(1, { volume: 127 })
  sequence.setStep(1, 1, { velocity: 64, gate: 100 })
  sequence.setStep(1, 2, { velocity: 127, gate: 100 })
  const clock = withGains({ currentTime: 0 })
  const events = new Map()
  const future = () => [...events].filter(([at]) => at >= clock.currentTime)
  const gain = {
    cancelScheduledValues(at) { for (const t of events.keys()) if (t >= at) events.delete(t) },
    setValueAtTime(value, at) { events.set(at, value) },
  }
  const strip = {}
  let destination
  const project = Object.assign(new EventTarget(), {
    sequence,
    gateRouting: () => new Map([['Field', 1]]),
    destination: () => 'Field',
    tracks: { midi: [1] },
    instruments: { connect(source, to) {
      assert.equal(source, strip)
      destination = to
      return gain
    } },
  })
  const quiet = 64 / 127
  const gates = new MidiGates(project, { input: () => strip }, clock, 0, 0, 1.6875)
  assert.notEqual(destination, strip, 'the fader of the track comes in between')
  assert.ok(reaches(destination, strip))
  const steps = [[0.125, 1], [0.25, 0], [0.5, quiet], [0.625, 1], [0.75, 0]]
  assert.deepEqual(future(), [[0, quiet], ...steps])
  clock.currentTime = 0.0625
  sequence.setChannel(1, { mute: true })
  gates.schedule()
  assert.equal(events.get(clock.currentTime), 0)
  assert.ok(future().every(([, level]) => level === 0), 'queued attacks survived mute')
  sequence.setChannel(1, { mute: false })
  gates.schedule()
  assert.deepEqual(future(), [[clock.currentTime, quiet], ...steps])
  clock.currentTime = 1.0625 // Beyond the 800 ms lookahead, halfway through the quiet step.
  gates.schedule()
  assert.deepEqual(future(), [
    [1.0625, quiet], [1.125, 1], [1.25, 0], [1.5, quiet], [1.625, 1], [1.6875, 0],
  ])
  clock.currentTime = 1.5625
  gates.close()
  assert.deepEqual(future(), [[clock.currentTime, 1]])
  assert.equal(destination, undefined)
  assert.equal(getEventListeners(sequence, 'change').length, 0)
  assert.equal(getEventListeners(project, 'change').length, 0)
  assert.equal(getEventListeners(sequence, 'generator-recall').length, 0)
  assert.equal(getEventListeners(project, 'gate-change').length, 0)
})

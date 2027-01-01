import { MidiQueue } from './midi/score-queue.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { random, rounds, seed } from './music-chaos.mjs'
import { defaults, modules } from './music-dsp.mjs'

const {
  sequence: { StepSequence, channelNumbers },
  bank: { deviceBank },
  sources: { generators },
  effects: { midiDevices },
} = await modules({
  sequence: 'sequence',
  bank: 'devices/bank',
  sources: 'generators/bank',
  effects: 'midi-effects',
})

const channel = ([status]) => (status & 15) + 1
const note = ([status]) => status >> 4 === 8 || status >> 4 === 9

// A score reader with its own millisecond clock. Count each unison separately.
// Only packets already delivered can require an immediate release on Stop.
function receiver(score, channels) {
  let now = 0
  const held = [], pending = []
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
      if (at === now) deliver(bytes)
      else {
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
      queue.schedule(ms / 1000, now)
    },
    stop() {
      queue.stop(now)
      assert.deepEqual(pending, [])
      assert.deepEqual(held, [])
      queue.stop(now)
    },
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
      const next = player.pending.filter(e => note(e.bytes))
      assert.equal(next.length, due.length, `${label} next 120 ms`)
      for (const [i, event] of next.entries()) {
        assert.deepEqual(event.bytes, due[i].bytes, label)
        assert.ok(Math.abs(event.at - due[i].at) < 1e-6, `${label} timestamp changed`)
      }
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
    const expected = []
    for (const n of channelNumbers) {
      const semitones = draw() < 0.5 ? -48 : 48
      score.editChain(n, { set: {
        semitones, lowNote: 12, highNote: 108, curve: 100, gateScale: 200, offsetMs: 1,
      } })
      // Both attacks pass exactly on the edges of the pitch window. The
      // doubled gate overlaps the second attack, then both end at the lap.
      for (const onset of [1, 51])
        if (ms % 100 >= onset) expected.push((n - 1) * 128 + 60 + semitones)
    }
    player.refill(ms)
    assert.deepEqual(player.keys(), expected, `sounding at ${ms}`)
    const attacks = player.pending.filter(e => e.bytes[0] >> 4 === 9)
    assert.ok(attacks.length >= 32)
    for (const { at, bytes } of attacks) {
      const phase = Math.round(at) % 100
      assert.ok(phase === 1 || phase === 51)
      assert.equal(bytes[2], phase === 1 ? 11 : 127)
    }
    const n = i % 16 + 1
    const keep = player.pending.filter(e => channel(e.bytes) !== n)
    score.setChannel(n, { mute: true })
    player.refill(ms)
    assert.deepEqual(player.keys(), expected.filter(key => (key >> 7) !== n - 1), `immediate release ${n}`)
    assert.deepEqual(player.pending, keep, 'other channels retained their original timestamps')
    score.setChannel(n, { mute: false })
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
  const expression = () => new Set(score.messages()
    .filter(e => e.automation && (e.bytes[0] >> 4 !== 11 || e.bytes[1] === 74))
    .map(e => e.bytes[0]))
  assert.deepEqual(expression(), new Set([0xb0, 0xd0, 0xe0, 0xbf, 0xdf, 0xef]))
  score.setChannel(16, { mute: true })
  assert.deepEqual(expression(), new Set([0xb0, 0xd0, 0xe0]))
})

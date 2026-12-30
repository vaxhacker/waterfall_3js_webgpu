import assert from 'node:assert/strict'
import { block } from './probes.mjs'
import { bank, generator, rate, turn, variants } from './jog-signals.mjs'

// One writer, identical engine and timeline for the original and the
// candidate. A collector can save short excerpts for a blind comparison.
export function audition(make, name, seed, full, collect) {
  const slap = name === 'faceslap' || name === 'mudslap'
  const seconds = slap ? variants / 4 : !full ? 1.5 : name === 'long zipzap' ? 36 :
    name === 'ultralong zoopwoop' || name === 'vuvuzela' ? 125 : 3
  const tape = make(rate, seconds > 120 ? 120 : 1)
  const sample = generator(name, seed)
  const a = new Float32Array(block), b = a.slice(), l = a.slice(), r = a.slice()
  tape.command({ type: 'start' })
  let power = 0, peak = 0, maxStep = 0, prev = 0, turns = 0, restores = 0, reverse = false
  const hits = new Set()
  for (let start = 0; start < seconds * rate; start += block) {
    const i = start / block % 375
    // Interrupt a reverse sweep, resume it, wind forward and brake.
    // Exercise a fresh seek while Live is still fading.
    if (i >= 100 && i < 136) {
      tape.command({ type: 'turn', seconds: -.012 })
      turns++
    } else if (i === 136) tape.command({ type: 'release', inertia: .24 })
    else if (i === 189) tape.command({ type: 'live' })
    else if (i === 198) {
      assert.ok(tape.position().returnDelay > 0, name)
      tape.command({ type: 'back' })
      restores++
    } else if (i >= 230 && i < 259) tape.command({ type: 'turn', seconds: .009 })
    else if (i === 259) tape.command({ type: 'brake', strength: .86 })
    else if (i === 292) tape.command({ type: 'live' })
    else if (i === 293) tape.command({ type: 'step', seconds: -.1 })
    else if (i === 327) tape.command({ type: 'live' })
    for (let j = 0; j < block; j++) {
      const index = start + j
      a[j] = index < rate * seconds ? sample(index, seconds) : 0
      b[j] = -a[j] * .5
      if (slap && Math.abs(a[j]) > .1) hits.add(Math.floor(index * 4 / rate))
    }
    tape.process(a, b, l, r)
    if (i === 199) assert.ok(tape.position().behind > .1, name)
    if (i === 340) assert.equal(tape.position().behind, 0, name)
    reverse ||= tape.position().speed < 0
    for (let j = 0; j < block; j++) {
      const v = l[j]
      if (v !== -2 * r[j]) assert.fail(name + ' stereo mismatch at ' + (start + j))
      if (i < 100 && v !== a[j]) assert.fail(name + ' altered live audio at ' + (start + j))
      power += v * v
      peak = Math.max(peak, Math.abs(v))
      maxStep = Math.max(maxStep, Math.abs(v - prev))
      prev = v
    }
    collect?.(l, r)
  }
  if (slap) assert.equal(hits.size, variants, name)
  assert.ok(power > 0 && peak <= .901 && reverse && restores, name)
  tape.command({ type: 'sleep' })
  tape.process(undefined, undefined, l, r)
  assert.ok(l.every(v => v === 0) && r.every(v => v === 0), name + ' mute')
  return { name, seconds, hits: hits.size, peak, maxStep, rms: Math.sqrt(power / (Math.ceil(seconds * rate / block) * block)), turns, restores }
}

// The 197 Hz tone follows the motor. The higher tones are above the
// 3 kHz input limit at 8x. Measuring only Nyquist misses sidelobes.
export function monitorLevel(make, frequency, wind) {
  const tape = make(rate, 5)
  tape.command({ type: 'start' })
  const a = new Float32Array(block), l = a.slice(), r = a.slice()
  let power = 0, count = 0, previous = 0, maxStep = 0
  for (let i = 0; i < 2050; i++) {
    for (let j = 0; j < block; j++) a[j] = .5 * Math.sin((i * block + j) * turn * frequency / rate)
    if (wind && i >= 1875) tape.command({ type: 'turn', seconds: -8 * block / rate })
    if (!wind && i === 1875) tape.command({ type: 'step', seconds: -1 })
    tape.process(a, a, l, r)
    for (const v of l) {
      if (i >= (wind ? 1950 : 1875)) {
        count++
        power += v * v
        maxStep = Math.max(maxStep, Math.abs(v - previous))
      }
      previous = v
    }
  }
  return { frequency, wind, dbfs: 10 * Math.log10(power / count), maxStep, speed: tape.position().speed }
}

export function jogSounds(make, seed, full) {
  const sounds = bank.map(name => audition(make, name, seed, full))
  const seek = monitorLevel(make, 197, false)
  assert.ok(seek.maxStep < .014 && seek.dbfs > -10, JSON.stringify(seek))
  const shuttle = [197, 3600, 6500, 7000, 12100].map(hz => monitorLevel(make, hz, true))
  for (const row of shuttle) {
    assert.ok(row.speed < -7.8 && row.speed > -8.2, JSON.stringify(row))
    assert.ok(row.frequency === 197 ? row.dbfs > -24 && row.dbfs < -17 : row.dbfs < -55, JSON.stringify(row))
  }
  return { rate, sounds, seek, shuttle }
}

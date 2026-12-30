import assert from 'node:assert/strict'
import { jogSounds } from './jog-sounds.mjs'
import { block, random } from './probes.mjs'

const left = i => (i % 251 - 125) / 512
const right = i => (i % 239 - 119) / 512

// Write distinguishable, exactly representable samples. Reconstruct the
// expected audio independently of the ring, including after it wraps.
function rewind(make, rate, seconds) {
  const tape = make(rate, seconds)
  const a = new Float32Array(block), b = a.slice(), l = a.slice(), r = a.slice()
  let frame = 0
  function play(time) {
    const until = frame + time * rate
    while (frame < until) {
      for (let i = 0; i < block; i++) {
        a[i] = left(frame + i)
        b[i] = right(frame + i)
      }
      tape.process(a, b, l, r)
      frame += block
    }
  }
  function check(delay) {
    const position = tape.position()
    assert.equal(position.available, seconds)
    assert.equal(position.behind, delay)
    assert.equal(position.speed, 1)
    const start = frame - block - delay * rate
    for (let i = 0; i < block; i++) {
      assert.equal(l[i], left(start + i), 'left history at ' + start)
      assert.equal(r[i], right(start + i), 'right history at ' + start)
    }
  }
  tape.command({ type: 'start' })
  play(seconds + .25)
  check(0)
  tape.command({ type: 'step', seconds: -999 })
  play(seconds / 47 + .6)
  check(seconds)
  tape.command({ type: 'step', seconds: seconds - .375 })
  tape.command({ type: 'step', seconds: -.125 })
  play(seconds / 47 + .6)
  check(.5)
  tape.command({ type: 'level', value: 0 })
  play(.3)
  assert.ok(l.every(x => Math.abs(x) < 1e-7) && r.every(x => Math.abs(x) < 1e-7))
  tape.command({ type: 'level', value: 1 })
  tape.command({ type: 'live' })
  play(.1)
  check(0)
  assert.ok(tape.position().returnDelay)
  tape.command({ type: 'scene' })
  play(.1) // The outgoing scene is still fading on the live speakers.
  tape.command({ type: 'back' })
  assert.deepEqual(tape.position(), { behind: 0, available: 0, speed: 1 })
  tape.command({ type: 'start' })
  a.fill(0)
  b.fill(0)
  for (let i = 0; i < 64; i++) {
    if (i === 2) tape.command({ type: 'step', seconds: -999 })
    if (i === 9) tape.command({ type: 'turn', seconds: -999 })
    tape.process(a, b, l, r)
    assert.ok(l.every(v => v === 0) && r.every(v => v === 0), 'no samples from the old scene')
    assert.equal(tape.position().available, Math.min(seconds, block * (i + 1) / rate))
  }
  return { rate, seconds, frame }
}

// Each gesture hits two identical heads. Reverse the channels and split
// the render quantum on the second one. Neither should change the motion
// or even one sample. Keep a separate source copy to catch in-place writes.
function gestures(make, rate, seed, count) {
  const rng = random(seed), sizes = [32, 64, 127, block, 257, 512, 1024]
  const main = make(rate, 1), twin = make(rate, 1)
  const move = command => {
    main.command(command)
    twin.command(command)
  }
  const buffers = sizes.map(n => Array.from({ length: 8 }, () => new Float32Array(n)))
  move({ type: 'start' })
  let frames = 0, peak = 0, reversals = 0
  for (let i = 0; i < count; i++) {
    const [a, b, x, y, l, r, u, v] = buffers[i % sizes.length]
    const n = a.length, split = 1 + Math.floor(rng() * (n - 1))
    const control = Math.floor(rng() * 3) / 2
    const which = rng()
    if (which < .45) move({ type: 'turn', seconds: rng() * .6 - .36, torque: control })
    else if (which < .6) move({ type: 'release', inertia: control })
    else if (which < .7) move({ type: 'brake', strength: control })
    else if (which < .8) move({ type: 'step', seconds: rng() - .5 })
    else if (which < .9) move({ type: 'level', value: control })
    else if (which < .97) move({ type: 'live' })
    else {
      move({ type: 'sleep' })
      main.process(undefined, undefined, l, r)
      twin.process(undefined, undefined, v, u)
      assert.ok(l.every(x => x === 0) && r.every(x => x === 0), 'history leaked while asleep')
      move({ type: 'start' })
    }
    const silent = i < count / 8, mono = i % 5 === 0
    for (let j = 0; j < n; j++) {
      a[j] = silent ? 0 : left(frames + j)
      b[j] = silent ? 0 : right(frames + j)
    }
    x.set(a)
    y.set(b)
    main.process(a, mono ? undefined : b, l, r)
    for (const [from, to] of [[0, split], [split, n]]) {
      twin.process((mono ? x : y).subarray(from, to), x.subarray(from, to), v.subarray(from, to), u.subarray(from, to))
    }
    const label = rate + ' Hz, gesture ' + i
    const p = main.position()
    assert.deepEqual(p, twin.position(), label)
    assert.equal(p.available, Math.min(1, (frames + n) / rate), label)
    assert.ok(p.behind >= 0 && p.behind <= p.available && Math.abs(p.speed) <= 48, label)
    if (p.speed < 0) reversals++
    for (let j = 0; j < n; j++) {
      if (a[j] !== x[j] || b[j] !== y[j] || l[j] !== u[j] || r[j] !== v[j]) assert.fail(label + ', sample ' + j)
      peak = Math.max(peak, Math.abs(l[j]), Math.abs(r[j]))
    }
    assert.ok(peak <= (silent ? 0 : .900001), label)
    frames += n
  }
  assert.ok(peak > 0 && reversals > 0, 'missing audio or reverse motion at ' + rate)
  return { rate, count, frames, peak, reversals }
}

export function jogChecks({ jogKernel }, seed, full) {
  const rates = full ? [8000, 32000, 44100, 48000, 88200, 96000, 192000] : [48000]
  const motion = rates.map(rate => gestures(jogKernel, rate, seed, full ? 1024 : 128))
  const history = rates.map(rate => rewind(jogKernel, rate,
    full && [44100, 48000, 96000].includes(rate) ? 120 : 1))
  return { seed, motion, history, monitor: jogSounds(jogKernel, seed, full) }
}

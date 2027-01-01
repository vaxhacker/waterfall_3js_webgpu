// Flip between the sounds, faster and faster: 250 ms each down to 3 ms.
// Shows whether a device keeps up, stays under control and comes back.
import { block, random } from './probes.mjs'
import { bank, names, render } from './sounds.mjs'

const { abs, max, min, round, log10, sin, PI } = Math
export const speeds = [250, 120, 60, 30, 15, 7, 3]
// Seconds: each speed, the beat before the flipping, and the rest after it.
const stage = 1,
  opening = 1.2,
  rest = 2.5
// Same small helpers as in exact.mjs.
const tidy = x => (Number.isFinite(x) ? Number(x.toPrecision(4)) : null)
const level = power => 10 * log10(power + 1e-14)
const power = ({ l, r }, a, b) => {
  let p = 0
  for (let i = a; i < b; i++) p += l[i] ** 2 + r[i] ** 2
  return p / max(1, 2 * (b - a))
}
// A silent stereo buffer, rounded up to whole blocks.
const empty = (seconds, rate) => {
  const n = Math.ceil((seconds * rate) / block) * block
  return { l: new Float32Array(n), r: new Float32Array(n), stop: n }
}

// Half a millisecond of fade on each side, so that the input has no clicks
// of its own and a click in the output belongs to the device.
function slices(rate, from, visit) {
  const fade = round(0.0005 * rate)
  let at = from,
    turn = 0
  for (const [k, ms] of speeds.entries()) {
    const end = from + round((k + 1) * stage * rate),
      length = round((ms / 1000) * rate)
    for (; at < end; at += length, turn++) {
      const n = min(length, end - at),
        start = at
      visit({ turn, start, n, k, fade: i => min(1, (i + 0.5) / fade, (n - i - 0.5) / fade) })
    }
    at = end
  }
  return at
}

/** The sounds that flip when no others are given. Test signals stay out: a
 * jump between two of those says nothing about music. */
const generated = rate => names.filter(name => bank[name].family !== 'test').map(name => render(name, { rate }))

/** Every sound in a shuffled order. `deck` holds rendered sounds, such as the
 * real recordings. Each picks up where it last stopped, so
 * the later, faster turns still move through the whole sound. A breakbeat
 * plays before the flipping and again after a rest. */
export function flipping(rate, seed = 1973, given = generated(rate)) {
  const rng = random(seed),
    deck = [...given]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)),
      held = deck[i]
    deck[i] = deck[j]
    deck[j] = held
  }
  // Every sound keeps its own place, `at`, between turns.
  const sounds = deck.map(sound => ({ ...sound, at: 0 }))
  const beat = render('breakbeat', { rate }),
    n = min(beat.stop, round(opening * rate))
  // Frames where the flipping starts, where it stops, and where the beat returns.
  const from = round((opening + 0.3) * rate),
    until = from + round(speeds.length * stage * rate),
    again = until + round(rest * rate)
  const x = empty((again + n) / rate + 0.1, rate),
    still = empty((again + n) / rate + 0.1, rate)
  // `still` is the control: the same two beats with silence where the flipping goes.
  for (const out of [x, still])
    for (const at of [0, again]) for (const side of ['l', 'r']) out[side].set(beat[side].subarray(0, n), at)
  slices(rate, from, ({ turn, start, n, fade }) => {
    const sound = sounds[turn % sounds.length]
    for (let i = 0; i < n; i++) {
      const g = fade(i)
      x.l[start + i] = sound.l[sound.at] * g
      x.r[start + i] = sound.r[sound.at] * g
      if (++sound.at >= sound.stop) sound.at = 0
    }
  })
  return { x, still, from, until, again, end: again + n }
}

/** A loud 997 Hz tone against a 3 kHz tone 20 dB below it. */
export function pairing(rate) {
  const x = empty(speeds.length * stage + 0.1, rate),
    parts = []
  slices(rate, 0, ({ turn, start, n, k, fade }) => {
    // Loud on even turns, quiet on odd ones.
    const loud = turn % 2 === 0
    for (let i = 0; i < n; i++) {
      const t = (start + i) / rate
      x.l[start + i] = x.r[start + i] = (loud ? 0.8 * sin(2 * PI * 997 * t) : 0.08 * sin(2 * PI * 3000 * t)) * fade(i)
    }
    // Read only the middle half of each turn, clear of the fades.
    parts.push({ loud, k, a: start + round(n * 0.25), b: start + round(n * 0.75) })
  })
  return { x, parts }
}

/** `run` plays a signal through a fresh device and returns its output. */
export function flip(run, { flipped, paired }) {
  const { x, still, from, until, again, end } = flipped
  const y = run(x),
    calm = run(still)
  let peak = 0,
    difference = 0
  for (const side of [y.l, y.r])
    for (let i = 0; i < side.length; i++) {
      if (!Number.isFinite(side[i]))
        throw Error(`nonfinite sample ${tidy(i / (from / (opening + 0.3)))} s into the flipping`)
      if (i >= from && i < until) peak = max(peak, abs(side[i]))
    }
  for (let i = again; i < end; i++) difference += (y.l[i] - calm.l[i]) ** 2 + (y.r[i] - calm.r[i]) ** 2
  // Level of the returning beat in the control run. Null results when the device
  // plays nothing there at all.
  const back = power(calm, again, end),
    size = round((until - from) / speeds.length)
  // Add up power in and out per speed, loud and quiet apart, then compare.
  const z = run(paired.x),
    sums = speeds.map(() => ({ loud: [0, 0], quiet: [0, 0] }))
  for (const { loud, k, a, b } of paired.parts) {
    const sum = sums[k][loud ? 'loud' : 'quiet']
    sum[0] += power(paired.x, a, b)
    sum[1] += power(z, a, b)
  }
  const gain = ([p, q]) => tidy(level(q) - level(p))
  return {
    peak: tidy(20 * log10(max(peak, 1e-9))),
    // Level against the input at each speed.
    speeds: speeds.map((ms, k) => ({
      ms,
      all: gain([power(x, from + k * size, from + (k + 1) * size), power(y, from + k * size, from + (k + 1) * size)]),
      loud: gain(sums[k].loud),
      quiet: gain(sums[k].quiet),
    })),
    // The same beat after flipping and after silence. Only the flipping can
    // make them differ, since both runs start fresh and last as long.
    comeback: back < 1e-12 ? null : tidy(level(power(y, again, end)) - level(back)),
    left: back < 1e-12 ? null : tidy(10 * log10(max(1e-14, difference / (2 * (end - again)) / back))),
  }
}

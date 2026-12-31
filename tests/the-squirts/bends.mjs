// Eleven ways to bend a sound, and one that leaves it raw. Each takes a sound
// and returns `n` frames of it as [left, right]. Sounds repeat when they are
// shorter than that. Everything is worked out from t, so it never varies.
const TAU = 2 * Math.PI,
  { sin, abs, floor, round, min, max } = Math

// Read between two samples, going round at the end of the sound.
const at = (c, stop, i) => {
  const p = ((i % stop) + stop) % stop,
    a = floor(p),
    f = p - a
  return c[a] * (1 - f) + c[(a + 1) % stop] * f
}
// Play at a changing speed. speed(u) gets 0 to 1 over the length: 1 is normal.
// first(stop, n) is the frame to start from.
const varispeed =
  (speed, first = () => 0) =>
  (x, n) => {
    const l = new Float32Array(n),
      r = new Float32Array(n)
    let p = first(x.stop, n)
    for (let i = 0; i < n; i++) {
      l[i] = at(x.l, x.stop, p)
      r[i] = at(x.r, x.stop, p)
      p += speed(i / n)
    }
    return [l, r]
  }
// Multiply each side by a gain that depends on time in seconds and on 0 to 1.
const shape =
  (left, right = left) =>
  (x, n, rate) => {
    const l = new Float32Array(n),
      r = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      l[i] = x.l[i % x.stop] * left(i / rate, i / n)
      r[i] = x.r[i % x.stop] * right(i / rate, i / n)
    }
    return [l, r]
  }

export const bends = {
  raw: shape(() => 1),
  // Tape with a bent spindle: three and a half wobbles, 40 % up and down.
  wobble: varispeed(u => 1 + 0.4 * sin(TAU * 3.5 * u)),
  // From double speed down to a crawl, three octaves lower.
  dive: varispeed(u => 2 * 2 ** (-3 * u)),
  backwards: varispeed(
    () => -1,
    (stop, n) => min(stop, n) - 1,
  ),
  // The first slice again and again, each time shorter: 100 ms down to 6 ms.
  // The shrinking takes four fifths of the time, whatever the length. Slices
  // that shrink by `ratio` add up to (100 - 6) / (1 - ratio) ms.
  chop(x, n, rate) {
    const l = new Float32Array(n),
      r = new Float32Array(n)
    const ratio = min(0.97, max(0.3, 1 - 0.094 / (0.8 * (n / rate))))
    let length = 0.1 * rate,
      start = 0
    for (let i = 0; i < n; i++) {
      if (i - start >= length) {
        start = i
        length = max(0.006 * rate, length * ratio)
      }
      // Half a millisecond of fade per slice, so the edges do not click.
      const g = min(1, (i - start) / (0.0005 * rate), (length - i + start) / (0.0005 * rate))
      l[i] = x.l[(i - start) % x.stop] * max(0, g)
      r[i] = x.r[(i - start) % x.stop] * max(0, g)
    }
    return [l, r]
  },
  // Times a sine that climbs from 40 Hz to 2.5 kHz. Every pitch turns into two.
  ring: shape((t, u) => sin((TAU * 40 * t * (64 ** u - 1)) / max(1e-9, u * Math.log(64)))),
  // A sharp filter that opens to 12 kHz and closes again.
  sweep(x, n, rate) {
    const out = [new Float32Array(n), new Float32Array(n)]
    for (const [side, c] of [x.l, x.r].entries()) {
      let a = 0,
        b = 0
      for (let i = 0; i < n; i++) {
        const hz = min(0.45 * rate, 100 * 120 ** sin((Math.PI * i) / n)),
          g = Math.tan((Math.PI * hz) / rate)
        const v = (a + g * (c[i % x.stop] - b)) / (1 + g * (g + 0.2)),
          w = b + g * v
        a = 2 * v - a
        b = 2 * w - b
        out[side][i] = w
      }
    }
    return out
  },
  // Fully on and off, 14 times a second, with rounded corners.
  tremolo: shape(t => 0.5 + (0.5 * Math.tanh(4 * sin(TAU * 14 * t))) / Math.tanh(4)),
  // One and a half times round the head. The far side comes back upside down,
  // which is hard on anything that sums left and right.
  spin: shape(
    (_, u) => sin(TAU * 1.5 * u + 0.8),
    (_, u) => Math.cos(TAU * 1.5 * u + 0.8),
  ),
  // Six jumps between a whisper and full level: -40, 0, -20, 0, -30, 0 dB.
  surge: shape((_, u) => [0.01, 1, 0.1, 1, 0.032, 1][min(5, floor(u * 6))]),
  // Held at 4 kHz and rounded to eighths of its own peak, about 4 bits. Against
  // a fixed step, quiet sounds would vanish.
  crush(x, n, rate) {
    // Counting held samples keeps 4 kHz exact at 44.1 kHz too.
    const from = i => Math.floor((Math.floor((i * 4000) / rate) * rate) / 4000)
    let peak = 1e-9
    for (let i = 0; i < x.stop; i++) peak = max(peak, abs(x.l[i]), abs(x.r[i]))
    const side = c => Float32Array.from({ length: n }, (_, i) => (round((8 * c[from(i) % x.stop]) / peak) / 8) * peak)
    return [side(x.l), side(x.r)]
  },
  // The sound pushes its own playback position by up to 3 ms: FM by itself.
  selfFm(x, n, rate) {
    const depth = 0.003 * rate,
      bend = c => Float32Array.from({ length: n }, (_, i) => at(c, x.stop, i + depth * c[i % x.stop]))
    return [bend(x.l), bend(x.r)]
  },
}
export const bendNames = Object.keys(bends)

/** One bent copy with 2 ms fades and the same peak as the sound itself, so
 * that a bend tests its shape and not just its level. Silence stays silent. */
export function bend(name, x, n, rate) {
  const [l, r] = bends[name](x, n, rate),
    fade = 0.002 * rate
  let wanted = 0,
    peak = 1e-9
  for (let i = 0; i < x.stop; i++) wanted = max(wanted, abs(x.l[i]), abs(x.r[i]))
  for (let i = 0; i < n; i++) peak = max(peak, abs(l[i]), abs(r[i]))
  const gain = peak < 1e-6 ? 1 : wanted / peak
  for (let i = 0; i < n; i++) {
    const g = gain * min(1, i / fade, (n - 1 - i) / fade)
    l[i] *= g
    r[i] *= g
  }
  return { l, r }
}

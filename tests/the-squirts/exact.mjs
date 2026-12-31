// Exact readings. Each signal has an answer that can be worked out on paper,
// so a reading says what a device does and not only that it changed. The
// checks in tests/squirts-exact.test.mjs prove every reading on such a box.
const turn = 2 * Math.PI
const { abs, max, min, floor, round, log10, sqrt } = Math
export const db = x => 20 * log10(max(x, 1e-9))
// Decibels from a power, where db() takes an amplitude. The tiny floor makes
// silence read -140 dB instead of minus infinity.
const level = power => 10 * log10(power + 1e-14)
// Four digits are plenty, keep the files small, and hide rounding noise
// between machines. Anything not finite becomes null in the JSON.
const tidy = x => (Number.isFinite(x) ? Number(x.toPrecision(4)) : null)

// Plain radix-2 FFT, in place. The length has to be a power of two. The first
// loop puts the samples in bit-reversed order, the second does the butterflies.
function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      let t = re[i]
      re[i] = re[j]
      re[j] = t
      t = im[i]
      im[i] = im[j]
      im[j] = t
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1,
      step = -turn / size
    for (let k = 0; k < half; k++) {
      const c = Math.cos(step * k),
        s = Math.sin(step * k)
      for (let i = k; i < n; i += size) {
        const j = i + half,
          x = re[j] * c - im[j] * s,
          y = re[j] * s + im[j] * c
        re[j] = re[i] - x
        im[j] = im[i] - y
        re[i] += x
        im[i] += y
      }
    }
  }
}

/** Magnitudes under a four-term Blackman-Harris window. A full-scale sine
 * reads 1 at its own bin. */
export function spectrum(x, at, size) {
  const re = new Float64Array(size),
    im = new Float64Array(size),
    w = turn / size
  for (let i = 0; i < size; i++) {
    const shape = 0.35875 - 0.48829 * Math.cos(w * i) + 0.14128 * Math.cos(2 * w * i) - 0.01168 * Math.cos(3 * w * i)
    re[i] = (x[at + i] ?? 0) * shape
  }
  fft(re, im)
  return Float64Array.from({ length: size / 2 }, (_, i) => (Math.hypot(re[i], im[i]) * 2) / (0.35875 * size))
}
// Add the powers under the window's main lobe. 2.0044 is its noise bandwidth.
const near = (m, bin, width = 4) => {
  let p = 0
  const centre = round(bin)
  for (let i = max(0, centre - width); i <= centre + width && i < m.length; i++) p += m[i] ** 2
  return sqrt(p / 2.0044)
}
// Left and right averaged. The tones are equal on both sides, so nothing is lost.
const mid = x => Float64Array.from(x.l, (v, i) => (v + x.r[i]) / 2)
// Mean power of the frames from a up to b.
const power = (x, a, b) => {
  let p = 0
  for (let i = max(0, a); i < min(b, x.length); i++) p += x[i] ** 2
  return p / max(1, b - a)
}

// Three short filters that read the curve a quarter, a half and three quarters
// of the way between two samples: a sinc under a raised cosine, 24 taps each.
const phases = [1, 2, 3].map(q =>
  Array.from({ length: 24 }, (_, i) => {
    const d = i - 11 - q / 4
    return (Math.sin(Math.PI * d) / (Math.PI * d)) * (0.5 + 0.5 * Math.cos((Math.PI * d) / 12.5))
  }),
)
// The most that a filter can raise its loudest sample: all taps pulling one way.
const reach = max(...phases.map(taps => taps.reduce((sum, v) => sum + abs(v), 0)))
// The same with 64 taps at every sixteenth, under a Blackman window. Up to 0.45 of
// the rate these are right to 0.01 dB. The short filters are off by up to 1 dB there,
// and a quarter of a sample is too coarse for a tone that high.
const fine = Array.from({ length: 15 }, (_, q) => {
  const taps = Array.from({ length: 64 }, (_, i) => {
      const d = i - 31 - (q + 1) / 16
      return (
        (Math.sin(Math.PI * d) / (Math.PI * d)) *
        (0.42 + 0.5 * Math.cos((Math.PI * d) / 32.5) + 0.08 * Math.cos((2 * Math.PI * d) / 32.5))
      )
    }),
    sum = taps.reduce((a, b) => a + b)
  return taps.map(v => v / sum)
})
/** The loudest point of the curve through the samples. Never below the loudest
 * sample itself. The short filters only find the places worth a look, within 3 dB
 * of the loudest. The long ones measure there. The first and last 32 frames count as
 * samples only, since the curve there depends on sound that was cut off. */
export function truePeak({ l, r }) {
  let top = 0
  for (const x of [l, r]) for (const v of x) top = max(top, abs(v))
  // The loudest place so far by the short filters, and all that came close to it.
  let guess = top
  const places = []
  for (const x of [l, r])
    for (let from = 0; from + 24 <= x.length; from += 64) {
      const to = min(from + 64, x.length - 23)
      let near = 0
      for (let i = from; i < to + 23; i++) near = max(near, abs(x[i]))
      // Safe to skip: even the worst case in this stretch stays 3 dB below.
      if (near * reach <= guess * 0.7) continue
      for (let i = from; i < to; i++) {
        let here = max(abs(x[i + 11]), abs(x[i + 12]))
        for (const taps of phases) {
          let y = 0
          for (let k = 0; k < 24; k++) y += taps[k] * x[i + k]
          here = max(here, abs(y))
        }
        guess = max(guess, here)
        if (here > guess * 0.7) places.push({ x, i, here })
      }
    }
  for (const { x, i, here } of places) {
    // The long filters begin 20 frames earlier to stand around the same place.
    if (here < guess * 0.7 || i < 20 || i + 44 > x.length) continue
    for (const taps of fine) {
      let y = 0
      for (let k = 0; k < 64; k++) y += taps[k] * x[i - 20 + k]
      top = max(top, abs(y))
    }
  }
  return top
}

// FFT length for every spectrum: 16384 at 44.1 and 48 kHz, longer at higher rates.
// That keeps a bin near 2.9 Hz, narrow enough to tell a note from what is 60 Hz
// beside it.
const length = rate => 16384 * 2 ** round(Math.log2(rate / 48000))
// Input levels in dBFS, half a second each. Closer together near the top, where
// devices start to bend.
export const ladder = [-60, -50, -40, -34, -28, -24, -20, -17, -14, -12, -10, -8, -6, -4, -2, 0]
// Notes high enough that their harmonics pass half the rate and fold back down.
const foldTones = [5000, 9000, 13000]
// How long each loud burst lasts, in ms.
export const burstLengths = [1, 4, 16, 64, 256]
/** Test tones sit exactly on FFT bins, so nothing leaks between readings. */
export function signals(rate) {
  const bin = rate / length(rate),
    on = hz => round(hz / bin) * bin
  const tone = hz => {
    const w = turn * on(hz)
    return t => Math.sin(w * t)
  }
  function make(seconds, left, right) {
    const n = Math.ceil((seconds * rate) / 128) * 128,
      l = new Float32Array(n),
      r = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      l[i] = left(i / rate, i)
      r[i] = right ? right(i / rate, i) : l[i]
    }
    return { l, r, stop: n }
  }
  // One steady sound with about 40 partials. Odd bins only, so that second-order
  // distortion lands on even bins, beside the partials and not on them.
  const comb = []
  for (let hz = 30; hz < rate * 0.44; hz *= 1.17) {
    const k = 2 * round(hz / bin / 2) + 1
    if (!comb.includes(k)) comb.push(k)
  }
  const out = {}
  for (const hz of [100, 1000, 6000]) {
    const x = tone(hz)
    out['ladder' + hz] = make(
      ladder.length * 0.5,
      t => 10 ** (ladder[min(ladder.length - 1, floor(t / 0.5))] / 20) * x(t),
    )
  }
  // Shared parts of the signals below.
  const low = tone(60),
    high = tone(7000),
    hit = tone(997),
    carrier = tone(3000)
  // A loud bass note with a quiet treble note on top, 12 dB apart. A device that
  // bends puts copies of the bass around the treble.
  out.pair = make(1.2, t => 0.4 * low(t) + 0.1 * high(t))
  // Three high notes. Each is a signal of its own, so each gets a fresh device.
  // In one signal, an echo of the 5 kHz note counts as a false tone of the next.
  for (const hz of foldTones) {
    const x = tone(hz)
    out['fold' + hz] = make(1.2, t => 0.9 * x(t))
  }
  // Quiet, one loud second, quiet again. 0.8 against 0.03 is a step of 28.5 dB.
  out.jump = make(4, t => (t >= 1 && t < 2 ? 0.8 : 0.03) * hit(t))
  // Quiet tone with loud bursts of rising length, one every 1.2 s.
  out.bursts = make(burstLengths.length * 1.2, t => {
    const k = min(burstLengths.length - 1, floor(t / 1.2)),
      u = t - k * 1.2 - 0.2
    return (u >= 0 && u < burstLengths[k] / 1000 ? 0.8 : 0.03) * carrier(t)
  })
  // A constant with a single loud sample. The constant works as a ruler: output
  // over input is the gain, sample by sample.
  out.spike = make(1, (_, i) => (i === round(rate / 2) ? 0.9 : 0.05))
  // The phase j * j * 2.4 spreads the partials in time, which keeps the peak low.
  out.comb = make(
    2.4,
    t => (comb.reduce((sum, k, j) => sum + Math.sin(turn * k * bin * t + j * j * 2.4), 0) * 0.35) / sqrt(comb.length),
  )
  // Sound on the left only.
  out.left = make(1.2, tone(440), () => 0)
  // A tone at a quarter of the rate, offset by 45 degrees. Every sample misses the
  // peak by the same 3 dB, so sample peak and true peak differ as much as they can.
  out.quarter = make(1, (t, i) => 0.9 * Math.sin((Math.PI * i) / 2 + Math.PI / 4) * min(1, t * 20))
  // Nothing at all.
  out.hush = make(2, () => 0)
  return out
}

const readers = {
  // Gain and harmonics 2 to 5 at each level. Each reading starts 0.13 s into its
  // step, so slower devices have mostly settled. At 44.1 kHz it starts a little
  // sooner, to end before the next step. Harmonics are against the note.
  ladder(_x, y, rate, hz) {
    const size = length(rate),
      k = round((hz * size) / rate),
      m = mid(y),
      wait = min(0.13, 0.5 - size / rate)
    return ladder.map((input, i) => {
      const s = spectrum(m, floor((i * 0.5 + wait) * rate), size),
        h = [1, 2, 3, 4, 5].map(j => (k * j < s.length - 5 ? db(near(s, k * j)) : null))
      return { input, gain: tidy(h[0] - input), harmonics: h.slice(1).map(v => (v === null ? null : tidy(v - h[0]))) }
    })
  },
  // Sidebands at one, two and three times 60 Hz around the 7 kHz note, taking the
  // louder side of each.
  pair(_x, y, rate) {
    const size = length(rate),
      s = spectrum(mid(y), round(0.4 * rate), size),
      a = round((60 * size) / rate),
      c = round((7000 * size) / rate),
      top = db(near(s, c))
    return { sidebands: [1, 2, 3].map(k => tidy(max(db(near(s, c - k * a)), db(near(s, c + k * a))) - top)) }
  },
  // Anything between the harmonics came back down from above half the rate.
  // Within 175 Hz of one it is wobble, as from a chorus or a tape. Levels are
  // against the tone that went in, since a filter may remove the tone itself.
  fold(_x, y, rate, hz) {
    const size = length(rate),
      s = spectrum(mid(y), round(0.4 * rate), size),
      k = round((hz * size) / rate),
      clear = round((175 * size) / rate)
    let worst = 0,
      at = 0
    for (let i = 20; i < s.length - 8; i++)
      if (i % k > clear && k - (i % k) > clear && s[i] > worst) {
        worst = s[i]
        at = i
      }
    return { hz, worst: tidy(db(worst) - db(0.9)), at: tidy((at * rate) / size) }
  },
  // Gain against the input before, during and after one second of a loud tone.
  jump(x, y, rate) {
    const a = mid(x),
      b = mid(y),
      w = round((rate / 997) * 2)
    const gain = seconds => {
      const i = round(seconds * rate)
      return level(power(b, i, i + w)) - level(power(a, i, i + w))
    }
    const steps = (from, to) => Array.from({ length: round((to - from) * 1000) }, (_, i) => gain(from + i / 1000))
    const mean = v => v.reduce((p, q) => p + q, 0) / v.length
    const quiet = mean(steps(0.9, 0.98)),
      held = mean(steps(1.9, 1.98)),
      start = steps(1.004, 1.12),
      back = steps(2.006, 3.9)
    // The gain through the hit and after it, for drawing: every 4 ms at first, where
    // things move fast, then every 20 ms. Times are in ms from the start of the hit.
    const times = [
      ...Array.from({ length: 60 }, (_, i) => 4 * i - 40),
      ...Array.from({ length: 90 }, (_, i) => 200 + 20 * i),
    ]
    const target = held + (quiet - held) * 0.63,
      recovered = back.findIndex(v => (quiet > held ? v >= target : v <= target))
    return {
      quiet: tidy(quiet),
      held: tidy(held),
      over: tidy(max(...start) - held),
      dip: tidy(held - min(...start)),
      releaseMs: abs(quiet - held) < 0.5 || recovered < 0 ? null : recovered + 6,
      curve: times.map(ms => [ms, tidy(gain(1 + ms / 1000))]),
    }
  },
  // Cut left 10 ms after bursts of rising length: how a slow stage builds up.
  bursts(x, y, rate) {
    const a = mid(x),
      b = mid(y),
      gain = i => level(power(b, i, i + round(0.004 * rate))) - level(power(a, i, i + round(0.004 * rate)))
    return burstLengths.map((ms, k) => {
      const start = round((k * 1.2 + 0.2) * rate)
      return { ms, left: tidy(gain(start + round((ms / 1000 + 0.01) * rate)) - gain(start - round(0.01 * rate))) }
    })
  },
  // One loud sample on a steady level. Output over input is then the gain,
  // sample by sample. Null when the device does not pass a steady level.
  spike(_x, y, rate) {
    const b = mid(y),
      at = round(rate / 2),
      rest = b[at - round(0.2 * rate)]
    if (!(abs(rest) > 0.001)) return null
    let first = 0,
      last = 0,
      low = 1
    for (let i = -round(0.01 * rate); i < round(0.3 * rate); i++) {
      if (!i) continue
      const g = b[at + i] / rest
      low = min(low, g)
      if (abs(g - 1) > 0.01) {
        first = min(first, i)
        last = max(last, i)
      }
    }
    return { before: -first, after: last, deepest: tidy(db(max(low, 1e-9))) }
  },
  // Response against the input at each partial, as [Hz, dB].
  comb(x, y, rate) {
    const size = length(rate),
      p = spectrum(mid(x), rate, size),
      q = spectrum(mid(y), rate, size),
      rows = []
    let last = 0
    for (let hz = 30; hz < rate * 0.44; hz *= 1.17) {
      const k = 2 * round((hz * size) / rate / 2) + 1
      if (k !== last) rows.push([tidy((k * rate) / size), tidy(db(near(q, k)) - db(near(p, k)))])
      last = k
    }
    return rows
  },
  // Level on each side when only the left has sound. Right shows the crosstalk.
  left(_x, y, rate) {
    const a = round(0.3 * rate)
    return { left: tidy(level(power(y.l, a, rate))), right: tidy(level(power(y.r, a, rate))) }
  },
  // Highest sample and highest point between samples, away from the fades.
  quarter: (_x, y, rate) => {
    const cut = c => c.subarray(round(0.3 * rate), round(0.9 * rate)),
      part = { l: cut(y.l), r: cut(y.r) }
    return {
      sample: tidy(db(part.l.reduce((p, v, i) => max(p, abs(v), abs(part.r[i])), 0))),
      between: tidy(db(truePeak(part))),
    }
  },
  // Noise with nothing playing, after 0.4 s to let any start-up settle.
  hush: (_x, y, rate) => ({
    noise: tidy(level(max(power(y.l, round(0.4 * rate), y.l.length), power(y.r, round(0.4 * rate), y.r.length)))),
  }),
}
// Pick the reader by signal name. Ladders and folds end in their pitch.
export function read(name, x, y, rate) {
  const [, kind, hz] = name.match(/^([a-z]+)(\d*)$/)
  return readers[kind](x, y, rate, Number(hz))
}

/** One sound through a device: what it did to level, width, tone and tail. */
export function hear(x, y) {
  let xx = 0,
    yy = 0,
    xy = 0,
    sideIn = 0,
    sideOut = 0,
    peak = 0,
    tail = 0
  // Offsets for left and right apart. Opposite ones would cancel in one sum.
  const dcIn = [0, 0],
    dcOut = [0, 0]
  const n = y.l.length
  for (let i = 0; i < n; i++) {
    const a = x.l[i],
      b = x.r[i],
      c = y.l[i],
      d = y.r[i]
    if (!Number.isFinite(c + d)) throw Error(`nonfinite sample at frame ${i}`)
    xx += a * a + b * b
    yy += c * c + d * d
    xy += a * c + b * d
    sideIn += (a - b) ** 2 / 2
    sideOut += (c - d) ** 2 / 2
    peak = max(peak, abs(c), abs(d))
    dcIn[0] += a
    dcIn[1] += b
    dcOut[0] += c
    dcOut[1] += d
    if (i >= x.stop) tail += c * c + d * d
  }
  return {
    in: tidy(level(xx / (2 * n))),
    gain: tidy(level(yy / n) - level(xx / n)),
    peak: tidy(db(peak)),
    between: tidy(db(truePeak(y))),
    changed: tidy(xx && yy ? 10 * log10(max(1e-12, 1 - (xy * xy) / (xx * yy))) : 0),
    sideIn: tidy(xx ? sideIn / xx : 0),
    sideOut: tidy(yy ? sideOut / yy : 0),
    // Only the offset that the device added. Turning a sound up also turns up an
    // offset it already had, so allow for that. A device that makes the sound
    // quieter may still pass the offset whole, so never scale it down.
    dc: tidy(max(0, ...dcOut.map((v, k) => abs(v) - abs(dcIn[k]) * max(1, sqrt(xx ? yy / xx : 1)))) / n),
    tail: tidy(level(tail / max(1, 2 * (n - x.stop)))),
  }
}

import type { LimiterDesign } from '@waterfallsim/studio/scene/limiter-design'
import {
  limiterAhead,
  limiterKernel,
  type LimiterOptions,
} from '@waterfallsim/studio/scene/limiter-processor'
import {
  decibels,
  delta,
  impulseDecay,
  levels,
  sampleAt,
  type StereoSignal,
} from '@waterfallmusic/sdk/dsp-analysis'

/** A host supplies a fresh offline path per call. No signal is routed to speakers. */
export type OfflinePath = (signal: StereoSignal) => Promise<StereoSignal & { latencyFrames?: number }>

/** Isolate the main limiter with its current controls. Enable it only in this
 * snapshot, using the worklet's processor, block size and start state. */
export function isolatedLimiter(settings: LimiterDesign & LimiterOptions, cancel: AbortSignal): OfflinePath {
  const frame = { ...settings, audioLimiterBypass: 0 }
  return async ({ rate, left, right }) => {
    cancel.throwIfAborted()
    const dsp = limiterKernel(rate)
    const l = new Float32Array(left.length)
    const r = new Float32Array(right.length)
    for (let i = 0; i < left.length; i += 128) {
      if (i && i % 32768 === 0) {
        await new Promise<void>(resolve => setTimeout(resolve, 0))
        cancel.throwIfAborted()
      }
      const end = i + 128
      dsp.process(
        frame,
        left.subarray(i, end),
        right.subarray(i, end),
        l.subarray(i, end),
        r.subarray(i, end),
      )
    }
    return { left: l, right: r, rate, latencyFrames: Math.round(limiterAhead * rate) }
  }
}

const rate = 48000
const pre = rate / 4
const span = rate / 4
const read = rate / 10
const angles = (2 * Math.PI) / rate
const pair = (n: number): StereoSignal => ({ left: new Float32Array(n), right: new Float32Array(n), rate })
const powerDb = (p: number) => decibels(Math.sqrt(p))

async function capture(path: OfflinePath, input: StereoSignal) {
  const out = await path(input)
  if (out.rate !== input.rate || out.left.length !== input.left.length)
    throw Error('The response changed length or sample rate.')
  levels(out)
  return out
}

async function alignment(path: OfflinePath, declared?: number) {
  if (declared !== undefined) {
    if (!Number.isSafeInteger(declared) || declared < 0 || declared > pre)
      throw Error('Path delay leaves too little audio to measure the response.')
    return { latencyFrames: declared, estimated: false }
  }
  // Paths without latency metadata get a separate opposite-polarity probe.
  // Prefer the first significant arrival to a louder, later reflection.
  const timing = pair(3 * pre)
  timing.left[pre] = timing.right[pre] = 0.125
  timing.left[2 * pre] = timing.right[2 * pre] = -0.125
  const pulse = await capture(path, timing)
  const arrivals = new Float32Array(pre)
  let peak = 0
  for (const ear of [pulse.left, pulse.right]) {
    for (let i = 0; i < pre; i++) {
      const level = Math.abs(sampleAt(ear, pre + i) - sampleAt(ear, 2 * pre + i))
      arrivals[i] = Math.max(arrivals[i]!, level)
      peak = Math.max(peak, level)
    }
  }
  const threshold = Math.max(1e-6, peak * 0.1)
  const latencyFrames = Math.max(
    0,
    arrivals.findIndex(value => value >= threshold),
  )
  return { latencyFrames, estimated: true }
}

// Exact coherent bins at integer multiples of 10 Hz. Combine the channel powers.
// Omit harmonics at or above Nyquist. A weak carrier cannot establish a ratio.
function line(signal: StereoSignal, end: number, hz: number) {
  let lr = 0,
    li = 0,
    rr = 0,
    ri = 0
  for (let i = 0; i < read; i++) {
    const j = end - read + i,
      c = Math.cos(angles * hz * i),
      s = Math.sin(angles * hz * i)
    lr += sampleAt(signal.left, j) * c
    li += sampleAt(signal.left, j) * s
    rr += sampleAt(signal.right, j) * c
    ri += sampleAt(signal.right, j) * s
  }
  return (Math.SQRT2 * Math.hypot(lr, li, rr, ri)) / read
}
function ratio(value: number, carrier: number) {
  return carrier > 1e-6 ? decibels(value / carrier) : null
}

export async function response(path: OfflinePath) {
  const frequencies = [60, 120, 250, 500, 1000, 2000, 4000, 7900, 11900, 15900]
  const inputs = [-36, -18, -6, -18]
  // Leave a quarter second to flush the last two-tone step.
  const input = pair(2 * pre + span * (frequencies.length + 1) * inputs.length)
  const steps: { hz: number; db: number; end: number }[] = []
  let at = pre
  for (const hz of [...frequencies, 0]) {
    for (const db of inputs) {
      const peak = 10 ** (db / 20)
      for (let i = 0; i < span; i++) {
        const w = i * angles
        const x = hz ? Math.sin(hz * w) : (Math.sin(700 * w) + Math.sin(1900 * w)) * 0.5
        input.left[at] = input.right[at] = peak * x
        at++
      }
      steps.push({ hz, db, end: at })
    }
  }
  const raw = await capture(path, input)
  const { latencyFrames, estimated } = await alignment(path, raw.latencyFrames)
  const signal = {
    rate,
    left: raw.left.subarray(latencyFrames, at + latencyFrames),
    right: raw.right.subarray(latencyFrames, at + latencyFrames),
  }
  const grid = steps
    .filter(s => s.hz)
    .map(({ hz, db, end }) => {
      const h1 = line(signal, end, hz)
      const harmonic = (n: number) => (hz * n >= rate / 2 ? null : ratio(line(signal, end, hz * n), h1))
      return { hz, db, gain: delta(decibels(h1), db), h2: harmonic(2), h3: harmonic(3) }
    })
  const products = [1200, 2600, 500, 3300, 3100, 4500]
  const intermodulation = steps
    .filter(s => !s.hz)
    .map(({ db, end }) => {
      const carrier = Math.hypot(line(signal, end, 700), line(signal, end, 1900))
      return { db, imd: ratio(Math.hypot(...products.map(hz => line(signal, end, hz))), carrier) }
    })
  return { signal, latencyFrames, estimated, grid, intermodulation, inputs }
}

export async function bursts(path: OfflinePath) {
  const input = pair(rate * 3)
  for (let i = 0; i < input.left.length; i++) {
    const seconds = i / rate
    const loud = (seconds >= 0.5 && seconds < 0.51) || (seconds >= 1.5 && seconds < 1.8)
    input.left[i] = input.right[i] = Math.sin(angles * 1000 * i) * 10 ** ((loud ? -3 : -36) / 20)
  }
  const signal = await capture(path, input)
  // Compare the same cycle on both sides. A delayed unity path would
  // otherwise appear to compress the leading edge of the burst by 33 dB.
  const { latencyFrames: delay, estimated } = await alignment(path, signal.latencyFrames)
  const gain = Array.from({ length: 3000 }, (_, ms) => {
    if ((ms + 1) * 48 + delay > signal.left.length) return null
    let x = 0,
      y = 0
    for (let i = ms * 48; i < (ms + 1) * 48; i++) {
      x += 2 * sampleAt(input.left, i) ** 2
      y += sampleAt(signal.left, i + delay) ** 2 + sampleAt(signal.right, i + delay) ** 2
    }
    return delta(powerDb(y), powerDb(x))
  })
  const changes = [
    { at: 500, duration: 10 },
    { at: 1500, duration: 300 },
  ].map(({ at, duration }) => {
    const end = at + duration
    // Leave room for lookahead before taking the quiet reference.
    const lead = Math.ceil(delay / 48)
    const before = gain[at - Math.max(20, lead + 1)] ?? null,
      after = gain[end - 1] ?? null
    const cut = delta(before, after)
    // Keep the signed cut in the readout. A boost crosses the midpoint
    // on the way up, then drops back through it during recovery.
    const falling = cut !== null && cut > 0
    const mid =
      before !== null && after !== null && cut !== null && Math.abs(cut) > 0.25 ? (before + after) / 2 : null
    function first(start: number, stop: number, attack: boolean) {
      if (mid === null) return null
      const down = attack === falling
      // Lookahead can put the attack before the aligned input edge.
      for (let i = attack ? start - lead : start; i < stop; i++) {
        const g = gain[i]
        if (g != null && (down ? g <= mid : g >= mid)) return i - start
      }
      return null
    }
    const recovery = first(end, end + 900, false)
    return {
      duration,
      cut,
      attack: first(at, end, true),
      recovery,
      unfinished: mid !== null && recovery === null,
    }
  })
  return { signal, changes, gain, estimated, latencyFrames: delay, delayMs: (delay * 1000) / rate }
}

const tailFrames = rate / 10
const hasTail = (power: number, tail: number) => power > 1e-12 && tail > power * 0.001

/** Paths retain the delay from the input hit. Decays combine both output
 * powers for each quiet input. Arrival includes processing delay and any dry
 * tap. Center is the mean time after arrival of the captured energy. T20
 * extrapolates a 60 dB decay only when the measured tail supports a fit. */
export async function impulses(path: OfflinePath) {
  const n = rate * 2
  const empty = await capture(path, pair(n + pre))
  const paths = []
  const decays = []
  const energy = new Float64Array(n)
  let representative: StereoSignal | undefined
  for (const source of ['left', 'right'] as const) {
    const send = async (peak: number) => {
      const input = pair(n + pre)
      input[source][pre] = peak
      const out = await capture(path, input)
      if (!representative) representative = out
      return out
    }
    const quiet = await send(0.03125),
      firm = await send(0.25)
    energy.fill(0)
    for (const dest of ['left', 'right'] as const) {
      let peak = 0,
        at = 0,
        power = 0,
        error = 0,
        late = 0,
        tail = 0,
        firmPower = 0,
        firmTail = 0
      for (let i = 0; i < n; i++) {
        const j = i + pre
        const a = (sampleAt(quiet[dest], j) - sampleAt(empty[dest], j)) * 32
        const b = (sampleAt(firm[dest], j) - sampleAt(empty[dest], j)) * 4
        if (Math.abs(a) > peak) {
          peak = Math.abs(a)
          at = i
        }
        power += a * a
        firmPower += b * b
        energy[i] = sampleAt(energy, i) + a * a
        error += (a - b) ** 2
        if (i >= rate * 0.08) late += a * a
        if (i >= n - tailFrames) {
          tail += a * a
          firmTail += b * b
        }
      }
      paths.push({
        source,
        dest,
        peak: decibels(peak),
        peakMs: peak > 1e-6 ? (at * 1000) / rate : null,
        scaleError: power > 1e-12 ? powerDb(Math.max(1e-24, error / power)) : null,
        latePercent: power > 1e-12 ? (100 * late) / power : null,
        unfinished: hasTail(power, tail) || hasTail(firmPower, firmTail),
      })
    }
    const { arrivalMs, centerMs, seconds } = impulseDecay(energy, rate)
    decays.push({ source, arrivalMs, centerMs, t20Seconds: seconds })
  }
  if (!representative) throw Error('No impulse response.')
  return { signal: representative, paths, decays }
}

export async function modulation(path: OfflinePath) {
  const input = pair(pre + rate * 5)
  for (let i = 0; i < input.left.length; i++)
    input.left[i] = input.right[i] = 0.1 * Math.sin(1000 * angles * i)
  const signal = await capture(path, input)
  const measure = (x: Float32Array) => {
    let prev = 0,
      valid = false
    const trace = Array.from({ length: 500 }, (_, step) => {
      let re = 0,
        im = 0
      for (let i = 0; i < 480; i++) {
        const sample = sampleAt(x, pre + 480 * step + i)
        re += sample * Math.cos(angles * 1000 * i)
        im -= sample * Math.sin(angles * 1000 * i)
      }
      const magnitude = Math.hypot(re, im) / 240
      const angle = Math.atan2(im, re),
        turn = angle - prev
      const hz =
        valid && magnitude > 1e-5 ? (Math.atan2(Math.sin(turn), Math.cos(turn)) * 100) / (2 * Math.PI) : null
      prev = angle
      valid = magnitude > 1e-5
      return { db: decibels(magnitude), hz }
    })
    const shifts = trace.flatMap(v => (v.hz === null ? [] : [v.hz]))
    const range = shifts.length ? Math.max(...shifts) - Math.min(...shifts) : null
    return { trace, range }
  }
  return { signal, channels: [measure(signal.left), measure(signal.right)] as const }
}

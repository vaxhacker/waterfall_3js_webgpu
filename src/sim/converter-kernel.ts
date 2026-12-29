import { softRail } from '@waterfallsim/studio/audio/headroom'
import { valveDelay, valveTable, quadValve } from '@waterfallsim/studio/audio/quad-valve'
import { triode } from '@waterfallsim/studio/audio/triode'
import { crossover } from '@waterfallsim/studio/audio/crossover'
import { variableClock } from '@waterfallsim/studio/audio/variable-clock'
import type { ConverterDesign } from '@waterfallsim/studio/scene/converter-design'

export interface ConverterMeter {
  input: number
  output: number
  overload: number
  valves?: Float32Array | undefined
}

// Two equal windows around capture and reconstruction. Keep the delay
// fixed while sweeping Rate. The lowest clock still fits four periods on
// either side plus a jitter excursion and cubic interpolation guard.
export const converterDelay = (rate: number) => 2 * (Math.ceil(rate * 0.0045) + 2)

export function converterLatency(host: number, clock = 0, rate = 12000, bank = 0, wide = 12000, valve = 0) {
  const delayed = clock < .5 && (bank < .5 ? rate : wide) < host
  return (delayed ? converterDelay(host) : 0) + (valve >= .5 ? valveDelay(host) * 2 : 0)
}

// Build interpolation tables on the control thread, once per worklet.
// The window scales separately below 3 kHz to fit the fixed time budget.
export function converterTables(rate: number) {
  const sinc = new Float32Array(12 * 256 + 2)
  const blackman = new Float32Array(12 * 256 + 2)
  for (let i = 0; i < sinc.length; i++) {
    const a = Math.PI * i / 256
    sinc[i] = i ? Math.sin(a) / a : 1
    blackman[i] = 0.42 + 0.5 * Math.cos(a / 12) + 0.08 * Math.cos(a / 6)
  }
  return { sinc, blackman, delay: converterDelay(rate), taps: valveTable(rate) }
}
export type ConverterTables = ReturnType<typeof converterTables>

/** One fractional stereo clock. Capture through a windowed sinc, then
 * overlap-add the coded ticks onto the host timeline. Only crossings do
 * convolution, so even a 1 kHz clock costs at most 24 taps per host frame
 * per direction on average. No allocations or coefficient builds in process. */
export function converterKernel(
  host: number, tables: ConverterTables, immediate = true,
  valve = triode, oversample = quadValve, clock = variableClock, split = crossover, rail = softRail,
) {
  const { delay, sinc, blackman } = tables
  // At 48 kHz each wing spans 218 frames. With Original at 50% mix and
  // valves off, a pulse peaks 436 frames late at both 11025 and 23001 Hz.
  // The dry path waits for the same sample between ticks. Turning on the
  // valves adds two 64-frame stages at this host rate.
  const wing = delay / 2
  const pad = tables.taps.length / 3
  const size = 2 ** Math.ceil(Math.log2(delay + 2 * pad + 8))
  const mask = size - 1
  const ring = () => new Float32Array(size)
  const dryL = ring(), dryR = ring(), preL = ring(), preR = ring()
  const outL = ring(), outR = ring(), weight = ring(), holdL = ring(), holdR = ring()
  const lowL = ring(), lowR = ring()
  const protectL = split(), protectR = split()
  const recordL = oversample(host, tables.taps, valve), recordR = oversample(host, tables.taps, valve)
  const playL = oversample(host, tables.taps, valve), playR = oversample(host, tables.taps, valve)
  const wide = clock(host, delay)
  let sockets = 0, bass = 0, protection = 0, studio = 0, originalReady = 0, wideReady = 0
  let rectangular = false, selected = false
  const panel = new Float32Array(8)
  const meter: ConverterMeter = {
    input: 0, output: 0, overload: 0,
    get valves() {
      if (!(recordL.active || playL.active)) return undefined
      recordL.probe(recordR.meter, panel)
      return playL.probe(playR.meter, panel, 4)
    },
  }
  const decay = Math.exp(-1 / (host * 0.28))
  const slew = -Math.expm1(-1 / (host * 0.005))
  const transition = 1 / (host * 0.008)
  const change = 1 / (host * 0.003)
  const db = Math.LN10 / 20
  let frame = 0, phase = 0, ticks = 0, warm = 0
  let first = true, active = 0, reduced = 0, rate = 0
  let drive = 1, trim = 1, mix = 0, fold = 0, images = 0, jitter = 0, dither = 0

  // A topology-preserving state variable filter per ear at both insertion
  // points. Crossfade modes and position without switching filter history.
  let g = 0, damping = 1, inverse = 1, post = 0
  let low = 0, high = 0, band = 0, notch = 0
  function filter() {
    let memory1 = 0, memory2 = 0
    return (x: number, gain: number) => {
      const v1 = (memory1 + g * (x - memory2)) * inverse
      const v2 = memory2 + g * v1
      memory1 = 2 * v1 - memory1
      memory2 = 2 * v2 - memory2
      const b = damping * v1
      return x + gain * (low * (v2 - x) - high * (v2 + b) + band * (b - x) - notch * b)
    }
  }
  const beforeL = filter(), beforeR = filter(), afterL = filter(), afterR = filter()

  // Signed code counts encode mid-tread (+), mid-rise (−) and Off (0).
  // A short transition between quantizers avoids a hard bit-depth switch.
  let previous = 0, codes = 0, morph = 1, noiseSeed = 4932163, clockSeed = 972391
  let lastL = -host, lastR = -host, codedL = 0, codedR = 0
  function random() {
    noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0
    return noiseSeed / 4294967296
  }
  function code(x: number, count: number, noise: number) {
    if (!count) return x
    // |count| is the number of codes per half range. At two bits with no dither,
    // mid-tread gives −1, −.5, 0, .5. Mid-rise shifts all four up by .25. A zero
    // input then rounds to +.25 until the silence fade below takes over.
    const half = Math.abs(count)
    const offset = count < 0 ? 0.5 : 0
    const value = Math.floor(x * half + noise + 0.5 - offset)
    return (Math.max(-half, Math.min(half - 1, value)) + offset) / half
  }
  const samplePair = { l: 0, r: 0 }
  function capture(l: number, r: number) {
    quantize(l, r)
    samplePair.l = codedL
    samplePair.r = codedR
    return samplePair
  }
  function quantize(l: number, r: number) {
    codedL = l
    codedR = r
    if (!codes && morph === 1) return
    if (Math.abs(l) > 1e-7) lastL = frame
    if (Math.abs(r) > 1e-7) lastR = frame
    if (Math.max(Math.abs(l), Math.abs(r)) >= 1) meter.overload = 1
    // A uniform draw minus one half gives rectangular dither with variance
    // 1/12. Subtracting an independent draw instead gives a triangular
    // distribution with variance 1/6. Both ears and both quantizers share
    // the same noise during a fade so mono stays centered.
    const noise = dither * (random() - (rectangular ? .5 : random()))
    codedL = code(l, codes, noise)
    codedR = code(r, codes, noise)
    if (morph < 1) {
      codedL += (code(l, previous, noise) - codedL) * (1 - morph)
      codedR += (code(r, previous, noise) - codedR) * (1 - morph)
    }
    // Preserve quiet tails and stereo nulls. Fade the noise floor and
    // mid-rise offset over 10 ms only after 40 ms of sustained silence.
    codedL *= Math.max(0, Math.min(1, 5 - 100 * (frame - lastL) / host))
    codedR *= Math.max(0, Math.min(1, 5 - 100 * (frame - lastR) / host))
  }

  function lookup(table: Float32Array, x: number) {
    const i = x | 0
    return table[i]! + (table[i + 1]! - table[i]!) * (x - i)
  }
  function cubic(buffer: Float32Array, at: number) {
    const i = Math.floor(at), t = at - i
    const a = buffer[(i - 1) & mask]!, b = buffer[i & mask]!
    const c = buffer[(i + 1) & mask]!, d = buffer[(i + 2) & mask]!
    return b + 0.5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a)))
  }

  let prior = -1, start = 0, heldL = 0, heldR = 0
  function tick(at: number) {
    ticks++
    // One converter tick spans host / rate input frames, often fractional. Gather input
    // around the capture time, quantize once, then distribute that value over a second
    // window of future output frames.
    const period = host / rate
    const span = Math.min(12 * period, wing - 2 - 0.35 * period)
    const step = 256 / period, windowStep = 12 * 256 / span
    clockSeed = (Math.imul(clockSeed, 1664525) + 1013904223) >>> 0
    const sample = at + jitter * period * (clockSeed / 2147483648 - 1)
    let l = 0, r = 0, sum = 0
    for (let j = Math.ceil(sample - span); j <= sample + span; j++) {
      const dx = Math.abs(j - sample)
      const w = lookup(sinc, step * dx) * lookup(blackman, windowStep * dx)
      const index = j & mask
      l += preL[index]! * w
      r += preR[index]! * w
      sum += w
    }
    // At 48 kHz into 12 kHz without jitter, capture lands on n = 4k + 2 because
    // wing is 218. Here sin(3πn/8) = sin(πn/8). Subtracting equal 9 and 3 kHz
    // sines starting at phase zero gives silence at full Fold. At zero Fold the
    // sinc rejects 9 kHz first, so the 3 kHz tone survives.
    l = l / sum * (1 - fold) + fold * cubic(preL, sample)
    r = r / sum * (1 - fold) + fold * cubic(preR, sample)
    quantize(l, r)

    // Jitter moves only capture. Regular reconstruction keeps the pitch
    // and timing of the clean, held and delayed dry branches together.
    const center = at + delay
    for (let j = Math.ceil(center - span); j <= center + span; j++) {
      const dx = Math.abs(j - center)
      const w = lookup(sinc, step * dx) * lookup(blackman, windowStep * dx)
      const index = j & mask
      outL[index] = outL[index]! + codedL * w
      outR[index] = outR[index]! + codedR * w
      weight[index] = weight[index]! + w
    }
    // Switch holds at the midpoint between ticks, even across clock edits.
    // The window provides enough lookahead to know the next tick exactly.
    // The reverse trip can put 9 kHz back. At 48 kHz a 12 kHz clock holds four
    // identical samples. Their phase sum has magnitude |sin(4θ/2)/sin(θ/2)| for θ
    // = 2πf/48000. With Images full, a 3 kHz tone has a 9 kHz copy at
    // sin(π/16)/sin(3π/16) of its amplitude, about −9.09 dB.
    const end = Math.ceil((prior + center) * 0.5)
    if (prior >= 0) {
      for (let j = start; j < end; j++) {
        holdL[j & mask] = heldL
        holdR[j & mask] = heldR
      }
    }
    start = prior < 0 ? Math.ceil(center - 0.5 * period) : end
    prior = center
    heldL = codedL
    heldR = codedR
  }

  function tap(buffer: Float32Array, j: number, now: number) {
    return now + reduced * (buffer[(j - delay) & mask]! - now)
  }
  function reference(buffer: Float32Array, now: number) {
    if (!sockets) return tap(buffer, frame, now)
    const both = tap(buffer, frame - 2 * pad, buffer[(frame - 2 * pad) & mask]!)
    if (sockets === 1) return both
    // The same pair of fades used on the two socket paths.
    const one = tap(buffer, frame - pad, buffer[(frame - pad) & mask]!)
    const direct = tap(buffer, frame, now)
    return direct * (1 - sockets) ** 2 + 2 * one * sockets * (1 - sockets) + both * sockets ** 2
  }

  function process(
    s: ConverterDesign, left: Float32Array, right: Float32Array,
    deltaL: Float32Array, deltaR: Float32Array,
  ) {
    const target = Math.min(host, s.audioConverterRate), hz = Math.min(host, s.audioConverterWideHz)
    selected = s.audioConverterBank >= .5
    const sample = s.audioConverterClock < 0.5 && (selected ? hz : target) < host
    const kind = Math.round(s.audioConverterValve), where = Math.round(s.audioConverterSockets)
    const grid = s.audioConverterGrid, bias = s.audioConverterCathode * .01, sag = s.audioConverterSag * .01
    recordL.set(where === 1 ? 0 : kind, grid, bias, sag)
    recordR.set(where === 1 ? 0 : kind, grid, bias, sag)
    playL.set(where === 0 ? 0 : kind, grid, bias, sag)
    playR.set(where === 0 ? 0 : kind, grid, bias, sag)
    rectangular = s.audioConverterNoise >= .5
    const edge = Math.tan(Math.PI * Math.max(1, s.audioConverterProtect) / host)
    const enabled = s.audioConverterProtect > 0
    const guarded = selected || kind || s.audioConverterBoost > 0 || enabled
    const restore = s.audioConverterRestore < .5 || s.audioConverterImages >= 100
    const mode = Math.round(s.audioConverterQuantizer)
    const next = (mode === 2 ? -1 : mode) * 2 ** (Math.round(s.audioConverterBits) - 1)
    const input = Math.exp((s.audioConverterDrive + s.audioConverterBoost) * db)
    const output = Math.exp(s.audioConverterTrim * db)
    const type = Math.round(s.audioConverterFilter)
    // Once neutral, remove even the residual of a previous filter tail.
    const unity = !sample && !mode && !type && !kind &&
      s.audioConverterDrive + s.audioConverterBoost + s.audioConverterTrim === 0
    const on = !unity && s.audioConverterBypass < 0.5 && s.audioConverterMix > 0
    const cutoff = Math.tan(Math.PI * Math.min(0.46, s.audioConverterCutoff / host))
    if (codes !== next) {
      if (morph >= 0.5) previous = codes
      codes = next
      morph = first ? 1 : 0
    }
    if (first) {
      rate = target
      phase = host - rate
      warm = immediate ? delay : 0
      active = +(immediate && on)
      reduced = +sample
      studio = +selected
      originalReady = selected ? 0 : delay
      wideReady = selected ? delay : 0
      sockets = +!!kind
      protection = +enabled
    }
    for (let i = 0; i < left.length; i++, frame++) {
      const k = first ? 1 : slew
      first = false
      rate += Math.max(-rate, Math.min(rate, target - rate)) * k
      if (Math.abs(target - rate) < 1e-6) rate = target
      sockets = kind ? Math.min(1, sockets + transition) : Math.max(0, sockets - transition)
      protection = enabled ? Math.min(1, protection + transition) : Math.max(0, protection - transition)
      bass += (edge / (1 + edge) - bass) * k
      drive += (input - drive) * k
      trim += (output - trim) * k
      mix += (s.audioConverterMix * 0.01 - mix) * k
      fold += (s.audioConverterFold * 0.01 - fold) * k
      images += (s.audioConverterImages * 0.01 - images) * k
      jitter += (s.audioConverterJitter * 0.0035 - jitter) * k
      dither += (s.audioConverterDither * 0.01 - dither) * k
      morph = Math.min(1, morph + change)
      g += (cutoff - g) * k
      damping += (1 / s.audioConverterResonance - damping) * k
      inverse = 1 / (1 + g * (g + damping))
      low += (+(type === 1) - low) * k
      high += (+(type === 2) - high) * k
      band += (+(type === 3) - band) * k
      notch += (+(type === 4) - notch) * k
      post += (Math.round(s.audioConverterPosition) - post) * k

      const index = frame & mask
      const l = left[i]!, r = right[i]!
      const subL = protectL(l, bass) * protection, subR = protectR(r, bass) * protection
      const a = (l - subL) * drive, b = (r - subR) * drive
      const recL = recordL.tick(a), recR = recordR.tick(b)
      const beforeLeft = beforeL(a + sockets * (recL - a), 1 - post)
      const beforeRight = beforeR(b + sockets * (recR - b), 1 - post)
      dryL[index] = l
      dryR[index] = r
      lowL[index] = subL
      lowR[index] = subR
      preL[index] = beforeLeft
      preR[index] = beforeRight
      let wideL = 0, wideR = 0
      if (sample || reduced > 0) {
        // Prime a new clock before crossing over. The two banks have
        // separate phases and never bend the pitch of the direct path.
        if (!selected || studio < 1) {
          // Each host frame advances the slower clock by rate / host of a cycle. At a
          // crossing the remainder divided by rate measures how far back within this
          // frame the tick occurred. wing leaves room for the filter on both sides.
          phase += rate
          if (phase >= host) {
            phase -= host
            tick(frame - wing - phase / rate)
          }
          originalReady = Math.min(delay, originalReady + 1)
        } else {
          originalReady = 0
          prior = -1
        }
        if (selected || studio > 0) {
          const y = wide.tick(frame, beforeLeft, beforeRight, hz, 1 + s.audioConverterDeviation * .01,
            images, s.audioConverterCapture < .5 ? 1 : fold, +restore, jitter, capture)
          wideL = y.l
          wideR = y.r
          wideReady = Math.min(delay, wideReady + 1)
        } else if (wideReady) {
          wideReady = 0
          wide.clear()
        }
        if (selected && wideReady === delay) studio = Math.min(1, studio + transition)
        if (!selected && originalReady === delay) studio = Math.max(0, studio - transition)
        warm = Math.min(delay, warm + 1)
      } else {
        if (wideReady) wide.clear()
        wideReady = originalReady = 0
        studio = +selected
        prior = -1
        warm = 0
      }
      // Let the rings fill before fading in a new processor or leaving
      // Native. All topology changes use fixed taps, never a pitch bend.
      if (sample && warm >= delay) reduced = Math.min(1, reduced + transition)
      else if (!sample) reduced = Math.max(0, reduced - transition)
      if (on && (!sample || warm >= delay || !reduced)) active = Math.min(1, active + transition)
      else if (!on) active = Math.max(0, active - transition)
      if (reduced < 1) quantize(beforeLeft, beforeRight)
      // Overlapping reconstruction windows can have different total weights at each
      // output frame. Normalize their sum before mixing in the held sample. Clear each
      // consumed slot so it contributes only once per ring traversal.
      const clean = (1 - images) / Math.max(0.5, weight[index]!)
      const wetL = (outL[index]! * clean + images * holdL[index]!) * (1 - studio) + studio * wideL
      const wetR = (outR[index]! * clean + images * holdR[index]!) * (1 - studio) + studio * wideR
      weight[index] = outL[index] = outR[index] = holdL[index] = holdR[index] = 0
      const refL = reference(dryL, l), refR = reference(dryR, r)
      const u = afterL(codedL * (1 - reduced) + reduced * wetL, post)
      const v = afterR(codedR * (1 - reduced) + reduced * wetR, post)
      let convertedL = (u + sockets * (playL.tick(u) - u)) * trim + reference(lowL, subL)
      let convertedR = (v + sockets * (playR.tick(v) - v)) * trim + reference(lowR, subR)
      if (guarded || sockets || studio || protection || drive > 16) {
        if (Math.max(Math.abs(convertedL), Math.abs(convertedR)) > 1) meter.overload = 1
        convertedL = rail(convertedL)
        convertedR = rail(convertedR)
      }
      // Return a correction to a permanently connected, failure-safe wire.
      const dl = active * (refL - l + mix * (convertedL - refL))
      const dr = active * (refR - r + mix * (convertedR - refR))
      deltaL[i] = dl
      deltaR[i] = dr
      meter.input = Math.max(Math.abs(l), Math.abs(r), meter.input * decay)
      meter.output = Math.max(Math.abs(l + dl), Math.abs(r + dr), meter.output * decay)
      meter.overload *= decay
    }
  }
  return {
    process, meter,
    get ticks() { return selected ? wide.ticks : ticks },
    get faults() { return recordL.meter.faults + recordR.meter.faults + playL.meter.faults + playR.meter.faults },
  }
}

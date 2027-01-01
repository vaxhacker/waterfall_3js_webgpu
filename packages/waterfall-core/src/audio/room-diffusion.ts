import type { delayLine } from '@waterfallsim/studio/audio/delay-line'
import type { variableClock } from '@waterfallsim/studio/audio/variable-clock'
import type { platePickup } from '@waterfallsim/studio/audio/plate-modes'

/** A stretched, lossless allpass cascade. One delay cell per sample of
 * spacing in each section. Positive and negative gains disperse opposite ends. */
export function dispersion(stages: number, spacing: number, gain: number) {
  const z = new Float64Array(spacing * stages)
  let phase = 0
  function tick(x: number) {
    for (let i = phase; i < z.length; i += spacing) {
      const next = z[i]! + gain * x
      z[i] = x - gain * next
      x = next
    }
    if (++phase === spacing) phase = 0
    return x
  }
  return Object.assign(tick, { clear() { z.fill(0); phase = 0 } })
}

/**
 * Eight coupled delay paths. Clock hall has early walls and a reduced
 * word length. The plate uses a much closer spacing, dispersive reflections
 * and explicit velocity pickups for the low modes.
 */
export function diffusionTank(
  host: number, sheet: boolean, modes: Float64Array, pickup: typeof platePickup, line: typeof delayLine,
  converter: typeof variableClock, scatter: typeof dispersion,
) {
  const rate = sheet ? host : Math.min(24000, host)
  const modal = sheet ? pickup(host, modes, converter) : undefined
  const clock = sheet ? undefined : converter(host, 1)
  const pole = (hz: number) => -Math.expm1(-2 * Math.PI * hz / rate)
  const frames = (ms: number) => Math.max(1, Math.round(ms * rate / 1000))
  const dc = pole(sheet ? 63 : 19), reject = pole(sheet ? 155 : 48)
  const depths = sheet ? [4.3, 5.1, 6.2, 7.6, 9.3, 10.9, 13.7, 17.6] : [28.9, 31.3, 36.2, 42.7, 48.4, 53.9, 59.7, 67.3]
  const lengths = depths.map(ms => frames(ms) | 1)
  const rings = lengths.map(n => line(n + frames(2), 1))
  const reflections = sheet ? [] : [11, 14, 18, 23, 29, 35, 41, 51].map(frames)
  const walls = [line(frames(52), 1), line(frames(52), 1)]
  const delays = sheet ? [.9, 1.7, 2.6, 3.8, 5.2] : [3.7, 5.2, 7.1, 9.4]
  const diffusers = [0, 1].map(ear => delays.map((ms, i) => scatter(1, frames(ms * (1 + ear * .13)), i & 1 ? .63 : -.71)))
  const plates = sheet ? lengths.map((_, i) => scatter(9, 1, -.68 - .026 * i)) : undefined
  const hp = new Float64Array(8), lp = new Float64Array(8), a = new Float64Array(8)
  const gains = new Float64Array(8), targets = new Float64Array(8)
  const offset = new Float64Array(8), delta = new Float64Array(8)
  const left = [1, -1, -1, 1, -1, 1, -1, 1], right = [1, 1, -1, -1, 1, 1, -1, -1]
  const out = { l: 0, r: 0 }
  const smoothing = -Math.expm1(-32 / (.035 * rate))
  let time = 0, frame = 0, scale = 1
  let lowL = 0, lowR = 0, highL = 0, highR = 0
  let damp = 0, roll = 0, swing = 0, nextDamp = 0, nextRoll = 0, nextSwing = 0
  function tune(decay: number, dark: number, motion: number) {
    for (let k = 0; k < 8; k++) targets[k] = Math.exp(-Math.log(1000) * lengths[k]! / (rate * decay))
    nextDamp = pole((sheet ? 15500 : 9200) * .19 ** dark)
    nextRoll = pole(sheet ? rate * .45 : 11300 * .18 ** dark)
    nextSwing = rate * motion * (sheet ? .00012 : .0011)
    modal?.tune(decay, dark)
  }
  function move() {
    const ratio = time ? smoothing : 1
    damp += ratio * (nextDamp - damp)
    roll += ratio * (nextRoll - roll)
    swing += ratio * (nextSwing - swing)
    for (let k = 0; k < 8; k++) {
      gains[k] = gains[k]! + ratio * (targets[k]! - gains[k]!)
      const frequency = 2 * Math.PI * (.19 + .089 * k) / rate
      if (!time) offset[k] = swing * Math.sin(2.61 * k)
      const next = swing * Math.sin(frequency * (time + 32) + 2.61 * k)
      delta[k] = (next - offset[k]!) / 32
    }
  }
  function step(x: number, y: number) {
    if (!(time & 31)) move()
    lowL += reject * (x - lowL)
    lowR += reject * (y - lowR)
    highL += roll * (x - lowL - highL)
    highR += roll * (y - lowR - highR)
    let l = highL, r = highR
    for (let j = 0; j < delays.length; j++) {
      l = diffusers[0]![j]!(l)
      r = diffusers[1]![j]!(r)
    }
    let sumL = 0, sumR = 0
    if (!sheet) {
      for (let i = 0; i < 8; i++) {
        const hit = walls[i & 1]!.read(reflections[i]!) * (.16 - .011 * i)
        sumL += hit * left[i]!
        sumR += hit * right[i]!
      }
      walls[0]!.push(.76 * highL + .24 * highR)
      walls[1]!.push(.76 * highR + .24 * highL)
    }
    for (let k = 0; k < 8; k++) {
      let v = rings[k]!.read(lengths[k]! - offset[k]!)
      offset[k] = offset[k]! + delta[k]!
      if (plates) v = plates[k]!(v)
      hp[k] = hp[k]! + dc * (v - hp[k]!)
      lp[k] = lp[k]! + damp * (v - hp[k]! - lp[k]!)
      const value = lp[k]! * gains[k]!
      a[k] = value
      sumL += value * left[k]! * .31
      sumR += value * right[k]! * .31
    }
    // Normalized Walsh-Hadamard transform followed by a permutation.
    for (let n = 1; n <= 4; n *= 2) {
      for (let j = 0; j < 8; j += 2 * n) for (let k = j; k < j + n; k++) {
        const v = a[k]!, w = a[k + n]!
        a[k] = v + w
        a[k + n] = v - w
      }
    }
    let peak = 0
    for (let k = 0; k < 8; k++) {
      const feed = (k & 1 ? l : r) * (k & 2 ? .39 : -.39)
      a[k] = a[k]! * Math.SQRT1_2 * .5 + feed
      peak = Math.max(peak, Math.abs(a[k]!))
    }
    // Signed 14-bit mantissas. A block shares the exponent, with
    // immediate rescaling if the next transient exceeds its range.
    if (!sheet && (!(time & 31) || peak * scale > 8191)) {
      scale = 8192 * 2 ** Math.floor(-Math.log2(Math.max(1.001 * peak, 1e-7)))
    }
    for (let k = 0; k < 8; k++) {
      const value = a[(k + 3) & 7]!
      rings[k]!.push(sheet ? value : Math.round(value * scale) / scale)
    }
    time++
    out.l = sumL
    out.r = sumR
    return out
  }
  function tick(l: number, r: number) {
    if (clock) return clock.tick(frame++, l, r, rate, .83, 0, 0, 0, 0, step)
    const v = step(l, r), low = modal!.tick(l, r)
    v.l += low.l
    v.r += low.r
    return v
  }
  return { tune, tick }
}

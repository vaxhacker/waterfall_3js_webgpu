import type { ColorFrame } from '@waterfallsim/studio/scene/color-kernel'
import type { halfBand } from '@waterfallsim/studio/scene/half-band'
import type { towFactor } from '@waterfallsim/studio/scene/undertow-design'

/** The Drive effect for hosts that ask for extraOversampling. It has the curve,
 * low pass, dials and fades of Drive in colorKernel, but bends the wave at 192 kHz
 * and more. A 5 kHz tone at 30 dB of drive then folds false tones at -73 dB,
 * against -18 dB at the host rate. Both sides of Mix take the same way through the
 * filters. The output comes as late as that of UNDERTOW, see driveSeconds.
 *
 * Sent to the audio thread as text, so it uses nothing from outside. */
export function driveKernel(rate: number, first: ColorFrame, half: typeof halfBand,
  narrow: Float64Array, wide: Float64Array, factor: typeof towFactor) {
  const times = factor(rate, true), fast = times * rate, span = 64
  const meter = new Float32Array(1)
  const ease = 1 - Math.exp(-1 / (.004 * fast))
  // 8 ms from one drive to the next, 12 ms from one cutoff to the next.
  const gainFrames = Math.round(.008 * fast), glide = Math.round(.012 * fast)
  let gain = 1, currentGain = 0, nextGain = 0, gainLeft = 0
  let corner = 0, targetCorner = 0, ratio = 1, remaining = 0
  let wet = 1

  function update(s: ColorFrame) {
    wet = (s.audioBurnMix ?? 100) / 100
    gain = 10 ** ((s.audioBurnDrive ?? 0) / 20)
    const next = Math.tan(Math.PI * Math.min(.44 * rate, s.audioBurnCutoff!) / fast)
    if (!corner) corner = targetCorner = next
    else if (next !== targetCorner) {
      targetCorner = next
      ratio = (next / corner) ** (1 / glide)
      remaining = glide
    }
    if (!currentGain) currentGain = gain
    // Reverse a move back to its start without changing the mix.
    if (gainLeft && gain === currentGain) {
      currentGain = nextGain
      nextGain = gain
      gainLeft = gainFrames - gainLeft
    }
  }
  update(first)
  let blend = wet

  // The area under tanh, ln(cosh u), written so that it cannot overflow.
  const area = (u: number) => {
    const size = Math.abs(u)
    return size + Math.log1p(Math.exp(-2 * size)) - Math.LN2
  }
  /** The mean of tanh between two samples, whose areas are known. A plain tanh reads
   * the curve at points, and what lies between them folds. Below 1e-4 the quotient
   * loses its digits. */
  const bend = (from: number, to: number, amount: number, areaFrom: number, areaTo: number) => {
    const a = from * amount, b = to * amount, step = b - a
    return (Math.abs(step) < 1e-4 ? Math.tanh((a + b) / 2) : (areaTo - areaFrom) / step) / Math.sqrt(amount)
  }

  const ears = [0, 1].map(() => ({
    outer: half(narrow), inner: half(wide), last: 0, band: 0, low: 0,
    sound: new Float64Array(span * times), middle: times === 4 ? new Float64Array(span * 2) : undefined,
  }))
  const entry = new Float64Array(span)

  function process(_time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    for (let start = 0; start < outL.length; start += span) {
      const frames = Math.min(span, outL.length - start), many = frames * times
      // Both ears follow the same moves, so each starts from the same place.
      const blendWas = blend, cornerWas = corner, remainingWas = remaining
      const currentWas = currentGain, nextWas = nextGain, leftWas = gainLeft
      for (let side = 0; side < 2; side++) {
        const ear = ears[side]!
        const from = side ? right ?? left : left
        const { sound, middle } = ear
        for (let i = 0; i < frames; i++) {
          // One broken sample would stay in the filters for good.
          const x = from ? from[start + i]! : 0
          entry[i] = Math.abs(x) < 1e6 ? x : 0
        }
        if (middle) {
          ear.outer.up(entry, 0, frames, middle)
          ear.inner.up(middle, 0, frames * 2, sound)
        } else ear.outer.up(entry, 0, frames, sound)

        blend = blendWas
        corner = cornerWas
        remaining = remainingWas
        currentGain = currentWas
        nextGain = nextWas
        gainLeft = leftWas
        let h = 1 / (1 + corner * (corner + 1.42))
        let { last, band, low } = ear
        // The end of one step is the start of the next, so each area is worked out once.
        let areaNow = area(last * currentGain), areaNext = gainLeft ? area(last * nextGain) : 0
        for (let i = 0; i < many; i++) {
          const x = sound[i]!
          blend += (wet - blend) * ease
          if (remaining) {
            corner = --remaining ? corner * ratio : targetCorner
            h = 1 / (1 + corner * (corner + 1.42))
          }
          // A gain between two settings can be louder than either end of this
          // curve. So fade between the two outputs, and finish one fade before
          // the next begins.
          if (!gainLeft && gain !== currentGain) {
            nextGain = gain
            gainLeft = gainFrames
            areaNext = area(last * nextGain)
          }
          const reached = area(x * currentGain)
          let bent = bend(last, x, currentGain, areaNow, reached)
          areaNow = reached
          if (gainLeft) {
            const other = area(x * nextGain)
            bent += (bend(last, x, nextGain, areaNext, other) - bent) * (1 - gainLeft / gainFrames)
            areaNext = other
            if (!--gainLeft) {
              currentGain = nextGain
              areaNow = areaNext
            }
          }
          last = x
          const v = (band + corner * (bent - low)) * h
          const pass = low + corner * v
          band = 2 * v - band
          low = 2 * pass - low
          sound[i] = x + blend * (pass - x)
        }
        ear.last = last
        ear.band = band
        ear.low = low

        const out = side ? outR : outL
        if (middle) {
          ear.inner.down(sound, frames * 2, middle, 0)
          ear.outer.down(middle, frames, out, start)
        } else ear.outer.down(sound, frames, out, start)
      }
    }
  }
  return { process, update, meter }
}

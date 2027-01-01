import type { ColorFrame } from '@waterfallsim/studio/scene/color-kernel'

export const foldPresets = {
  'Round trip': { audioFoldMultiply: 48, audioFoldOvertone: 20, audioFoldContour: 18, audioFoldTrim: -4, audioFoldMix: 55 },
  'Odd steps': { audioFoldMultiply: 60, audioFoldOvertone: 0, audioFoldContour: 0, audioFoldTrim: -4, audioFoldMix: 86 },
  'Brass bloom': { audioFoldMultiply: 38, audioFoldOvertone: 68, audioFoldContour: 82, audioFoldTrim: -7, audioFoldMix: 70 },
  'Soft attack': { audioFoldMultiply: 65, audioFoldOvertone: 22, audioFoldContour: -78, audioFoldTrim: -6, audioFoldMix: 57 },
  'Bent wire': { audioFoldMultiply: 86, audioFoldOvertone: 44, audioFoldContour: 12, audioFoldTrim: -6, audioFoldMix: 80 },
}

// Round each turn of a four-unit triangle with a cubic. The second form
// is its continuous integral, including the falling half of the period.
export function foldCurve(x: number, integral = false) {
  const t = x - 4 * Math.floor((x + 1) / 4)
  const u = t <= 1 ? t : 2 - t
  if (!integral) return u * (1.5 - .5 * u * u)
  const a = u * u * (.75 - .125 * u * u)
  return t <= 1 ? a : 1.25 - a
}

/** Stereo wavefolder. Only the contour detector is shared between ears.
 * Average the transfer along each input segment to soften aliasing at
 * the turns. Ease the dials independently of the incoming envelope. */
export function wavefolderKernel(rate: number, first: ColorFrame, curve: typeof foldCurve) {
  const meter = new Float32Array(1)
  const ease = -Math.expm1(-1 / (.006 * rate))
  const release = -Math.expm1(-1 / (.085 * rate))
  const blockDC = -Math.expm1(-2 * Math.PI * 12 / rate)
  let multiply = 0, bias = 0, contour = 0, trim = 1, mix = 0
  function update(s: ColorFrame) {
    multiply = s.audioFoldMultiply! * .05
    bias = s.audioFoldOvertone! * .009
    contour = s.audioFoldContour! * .025
    trim = 10 ** (s.audioFoldTrim! / 20)
    mix = s.audioFoldMix! * .01
  }
  update(first)
  let amount = multiply, offset = bias, follow = contour, level = trim, wet = mix, envelope = 0
  function channel() {
    let previous = 0, dc = 0
    return (x: number, gain: number, scale: number, zero: number) => {
      // Use the current bias at both ends, so modulating it cannot make
      // sound by itself. Subtract its resting voltage before DC removal.
      const a = previous * gain + offset, b = x * gain + offset
      previous = x
      const y = Math.abs(b - a) < 1e-5 ? curve((a + b) * .5) : (curve(b, true) - curve(a, true)) / (b - a)
      const folded = y - zero
      dc += (folded - dc) * blockDC
      return x + wet * ((folded - dc) * scale - x)
    }
  }
  const left = channel(), right = channel()
  function process(_time: number, inL: Float32Array | undefined, inR: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    for (let i = 0; i < outL.length; i++) {
      const l = inL?.[i] ?? 0, r = inR?.[i] ?? l
      const peak = Math.min(1, 3 * Math.max(Math.abs(l), Math.abs(r)))
      envelope += (peak - envelope) * (peak > envelope ? ease : release)
      amount += (multiply - amount) * ease
      offset += (bias - offset) * ease
      follow += (contour - follow) * ease
      level += (trim - level) * ease
      wet += (mix - wet) * ease
      const gain = 2 ** Math.min(5, Math.max(0, amount + follow * envelope))
      const scale = level / Math.sqrt(gain), zero = curve(offset)
      outL[i] = left(l, gain, scale, zero)
      outR[i] = right(r, gain, scale, zero)
    }
    meter[0] = envelope
  }
  return { process, update, meter }
}

export const wavefolderSource = () =>
  `(rate,s)=>(${wavefolderKernel.toString()})(rate,s,${foldCurve.toString()})`

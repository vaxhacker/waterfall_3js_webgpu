import { morphTravel, type SlideOptions } from '../../../simulation/tours/transitions/slides'
import { transitionClock, transitionDefaults, transitionUniforms } from '../../../simulation/tours/transitions/transition'

const mix = (a: number, b: number, weight: number) => a + (b - a) * weight
function smooth(lo: number, hi: number, v: number) {
  const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}

/** Horizontal axis is cue time. The solid curves use the player's actual
 * automation. The fine traces are a reference waterfall, sampled from
 * crest to pool. It approximates post.wgsl's transitionUV without needing
 * either scene's material buffers or a second render pass in the editor. */
export function morphTraces(options: SlideOptions) {
  const shape = { ...transitionDefaults, ...options }
  const cascade = options.mode === 'Cascade morph'
  const lag = cascade ? shape.stagger / 100 : 0
  const [scale, rate, bias, reveal] = transitionUniforms(shape, options.mode)
  const f = shape.feather / 100
  const feather = 0.055 + f * (cascade ? 0.53 : 0.86)
  const edge = (cascade ? 0.495 : 0.115) + feather
  const softness = cascade ? 0 : smooth(0.02, 0.64, f)
  const duration = options.out + options.in
  const clock = Array.from({ length: 101 }, (_, i) => {
    const t = duration ? transitionClock(options, (i / 100) * duration).progress : i / 100
    const eased = mix(smooth(0, 1, t), t, softness * 0.76)
    const travel = mix(t, eased, 0.25)
    return { t, k: eased + bias * eased * (1 - eased), arrival: travel + bias * travel * (1 - travel) }
  })
  type Sample = (typeof clock)[number]
  function trace(value: (sample: Sample) => number) {
    return 'M' + clock.map((sample, i) => `${i * 3},${(56 - 48 * value(sample)).toFixed(2)}`).join(' ')
  }
  const lanes = cascade ? ([0, 0.5, 1] as const) : ([0] as const)
  const curves = lanes.map((lane) => trace(({ t }) => morphTravel(t, lag, lane)))
  const streams = Array.from({ length: 13 }, (_, i) => {
    const y = i / 12 - 0.5
    const x = Math.sin(i * 11) * 0.43
    const lead = 1 - smooth(0.04, 0.39, Math.abs(x))
    const spin = (shape.swirl / 100) * x * Math.exp(-5 * (x * x + y * y))
    const contour = (y + 0.06) * (cascade ? 0.45 : 0.26) + (Math.abs(x) - 0.23) * 0.49
    const width = 0.045 + 0.365 * f
    return trace(({ t, k, arrival }) => {
      const motion = t * rate
      const ripple = ((x + 0.5) * 19) / scale
      const wave =
        0.21 * Math.sin(ripple + (4 * y) / scale - 3 * motion) + 0.09 * Math.sin(2.07 * ripple - 6 * motion)
      const seam = y * (cascade ? 0.82 : 0.17) + wave * (cascade ? 0.17 : 0.06)
      const front = smooth(seam - feather, seam + feather, (2 * k - 1) * edge)
      const dissolve = k - (1 - f) * seam * (4 * k * (1 - k))
      const centre = Math.max(0.035, Math.min(0.965, 0.66 + contour + 0.37 * wave - 0.46 * lead))
      const keyed = smooth(centre - width, centre + width, mix(-width, 1 + width, arrival))
      const blend = mix(mix(front, dissolve, softness), keyed, reveal)
      const lens = 4 * blend * (1 - blend)
      const bend = (0.24 * Math.sin(ripple + motion * 6) + wave) * (cascade ? 0.21 : 0.085)
      return blend + (spin + ((bend * shape.warp) / 100) * (1 + reveal * lens * lens)) * Math.sin(Math.PI * t)
    })
  })
  return { curves, streams, light: shape.edgeLight / 100, spread: shape.prism / 100 }
}

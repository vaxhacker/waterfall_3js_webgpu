import { readShape, transitionDefaults, transitionDuration, type TransitionShape } from './transition'
import { controls, preset, presets, type Settings, type Parameter } from './settings'

export const transitions = {
  Cut: 'Switch to the next scene in one frame.',
  Fade: 'Fade through black with independent timings.',
  Bitshift: 'Lose a few bits per channel as horizontal strips slide apart, then recover the picture.',
  'Ring mod': 'Ripple through a circular carrier wave that shifts color and luminance.',
  Iris: 'Close and reopen a circular aperture.',
  Wipe: 'Sweep a shutter across the frame from left to right.',
  'Soft morph': 'Blend two live worlds as their controls move together.',
  'Cascade morph': 'Change the water first, then the light, then the camera.',
} as const
export type Transition = keyof typeof transitions
const { feather, warp, swirl } = transitionDefaults
export const morphDefaults = { feather, warp, swirl }
export type MorphShape = typeof morphDefaults
export type { TransitionShape } from './transition'
export function minHold(options: Pick<SlideOptions, 'mode' | 'in' | 'out'>) {
  return options.mode.endsWith('morph') && options.in + options.out > 0 ? 0 : 1
}
export interface SlideOptions extends Partial<TransitionShape> {
  shuffle?: boolean
  mode: Transition
  hold: number
  out: number
  in: number
}
export const defaultSlides: SlideOptions = { shuffle: false, mode: 'Fade', hold: 14, out: 0.6, in: 0.9 }
const keys = Object.keys(controls) as Parameter[]
const terrain = new Set<Parameter>([
  'basin',
  'depth',
  'opening',
  'bankStart',
  'rockHeight',
  'rockWidth',
  'rockTilt',
  'monumentHeight',
  'monumentSpacing',
  'tiers',
  'caveHeight',
  'stackHeight',
])
const water = new Set<Parameter>([
  'flow',
  'ripple',
  'tension',
  'travel',
  'foam',
  'spray',
  'lip',
  'reach',
  'beads',
  'gravity',
  'fluidity',
  'viscosity',
  'density',
  'absorption',
  'ior',
  'freeze',
  'waveK',
])
const lens = new Set<Parameter>([
  'focus',
  'aperture',
  'fov',
  'roll',
  'sway',
  'drift',
  'glassTint',
  'accentHue',
  'glassOpacity',
  'glassBlur',
])
const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

// Discrete properties and terrain dimensions change once when the new stage takes over.
// Continually rebuilding the height field would stall both physics and rendering.
export function morph(from: Settings, to: Settings, t: number, stagger: boolean, lag = 0.36) {
  if (t <= 0) return from
  if (t >= 1) return to
  const s = { ...from }
  for (const key of keys) {
    if (terrain.has(key) || from[key] === to[key]) continue
    const delay = water.has(key) ? 0 : lens.has(key) ? lag : lag / 2
    const f = smooth(stagger ? (t - delay) / (1 - lag) : t)
    const a = from[key],
      b = to[key]
    const hue =
      (key.startsWith('tint') && key.endsWith('Hue')) ||
      key === 'glassTint' ||
      key === 'accentHue' ||
      key === 'skipHue' ||
      key === 'alienHue' ||
      key === 'seaHue'
    const value = hue
      ? (a + (((b - a + 540) % 360) - 180) * f + 360) % 360
      : key === 'viscosity' || key === 'density' || key === 'iso'
        ? a * (b / a) ** f
        : a + (b - a) * f
    s[key] = controls[key][3] === 1 ? Math.round(value) : value
  }
  return s
}

export interface SlideFrame {
  shape: TransitionShape
  progress: number
  target: Settings
  settings: Settings
  index: number
  swap: boolean
  complete: boolean
  mode: Transition
  visibility: number
  incoming: boolean
}

interface Passage {
  shape: TransitionShape
  from: Settings
  to: Settings
  next: number
  swapped: boolean
}
// Fisher-Yates bag. Every other scene appears once before refilling.
export class SceneOrder {
  private remaining: number[] = []
  constructor(private readonly random: () => number = Math.random) {}
  clear() {
    this.remaining = []
  }
  next(current: number, size: number) {
    if (size <= 1) return 0
    if (!this.remaining.length) {
      this.remaining = Array.from({ length: size }, (_, i) => i).filter((i) => i !== current)
      for (let j = this.remaining.length - 1; j > 0; j--) {
        const i = Math.floor(this.random() * (j + 1))
        const tmp = this.remaining[j]!
        this.remaining[j] = this.remaining[i]!
        this.remaining[i] = tmp
      }
    }
    return this.remaining.pop()!
  }
}
export class SlideTrack {
  private readonly order = new SceneOrder()
  private elapsed = 0
  private passage: Passage | null = null
  get active() {
    return this.passage !== null
  }
  reset() {
    this.order.clear()
    this.finish()
  }
  private finish() {
    this.elapsed = 0
    this.passage = null
  }
  advance(
    dt: number,
    index: number,
    settings: Settings,
    options: SlideOptions,
    destination?: number,
    arrival?: Settings,
  ): SlideFrame | undefined {
    this.elapsed += dt
    if (this.elapsed < options.hold) return
    const { mode } = options
    const next =
      (this.passage?.next ??
        destination ??
        (options.shuffle ? this.order.next(index, presets.length) : index + 1)) % presets.length
    const pass = (this.passage ??= {
      shape: { ...transitionDefaults, ...readShape(options) },
      from: settings,
      to: arrival ?? preset(next, settings),
      next,
      swapped: false,
    })
    const time = this.elapsed - options.hold
    const duration = transitionDuration(options)
    const complete = time >= duration
    const blending = mode === 'Soft morph' || mode === 'Cascade morph'
    const incoming = mode === 'Cut' || complete || time >= options.out
    const swap = (blending ? complete : incoming) && !pass.swapped
    if (swap) pass.swapped = true
    const phase = complete
      ? 1
      : mode === 'Cut'
        ? time / duration
        : incoming
          ? (time - options.out) / options.in
          : time / options.out
    const t = complete
      ? 1
      : mode === 'Cut' || options.in === 0 || options.out === 0
        ? phase
        : (Number(incoming) + phase) * 0.5
    const visibility = blending || mode === 'Cut' ? 1 : smooth(incoming ? phase : 1 - phase)
    const state = blending
      ? morph(pass.from, pass.to, t, mode === 'Cascade morph', pass.shape.stagger / 100)
      : incoming
        ? pass.to
        : pass.from
    if (complete) this.finish()
    return {
      shape: pass.shape,
      progress: t,
      target: pass.to,
      settings: state,
      index: pass.swapped ? pass.next : index,
      swap,
      complete,
      mode,
      visibility,
      incoming,
    }
  }
}

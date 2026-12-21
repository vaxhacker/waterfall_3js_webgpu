import { logarithmicDial } from './dials'
import { gradeAngle } from './zones'
import { macroKeys } from './macro-dials'
import { macros } from './macros'
import { baseFocalLength, glassDials } from './lens-profiles'
import { assignable, carryFeedback } from './modulation'
import { readShape, transitionDefaults, transitionDuration, type TransitionShape } from './transition'
import { controls, copySettings, preset, presets, type Settings, type Parameter } from './settings'

export const transitions = {
  Match: 'Align a pair of details before cutting or dissolving. Choose the lip, the impact or a point from Probe.',
  Cut: 'Switch to the next scene in one frame.',
  Fade: 'Fade through black, white or a tint with independent curves and timing.',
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
export function isBlend(mode: Transition) {
  return mode === 'Match' || mode.endsWith('morph')
}
export function minHold(options: Pick<SlideOptions, 'mode' | 'in' | 'out'>) {
  return isBlend(options.mode) && options.in + options.out > 0 ? 0 : 1
}
export interface SlideOptions extends Partial<TransitionShape> {
  shuffle?: boolean
  /** Listen for the first new attack during the last part of the hold. */
  accentWindow?: number
  mode: Transition
  hold: number
  out: number
  in: number
}
export const defaultSlides: SlideOptions = { shuffle: false, mode: 'Fade', hold: 14, out: 0.6, in: 0.9 }
// A wet field belongs to its deck. Morphing the seed would erase its
// history on every frame. A direct seed edit or explicit route still works.
const keys = (Object.keys(controls) as Parameter[]).filter(key => key !== 'patternSeed')
const water = new Set<Parameter>([
  'fallDelay',
  'fallSmoothing',
  'fallSpread',
  'fallFlutter',
  'fallDirection',
  'flow',
  'liquidMix',
  'mixBias',
  'mixPattern',
  'mixScale',
  'mixSwirl',
  'mixStretch',
  'mixSpeed',
  'mixBoundary',
  'mixFoam',
  'mixDrag',
  'mixSurface',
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
  'lensMm',
  ...Object.keys(glassDials.controls) as Parameter[],
  'macroRatio',
  'macroRail',
  'macroFocus',
  'macroSweep',
  'macroStack',
  'macroComp',
  'macroVignette',
  'sensor',
  'fStop',
  'exposureTime',
  'exposureLink',
  'neutralDensity',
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

function morphSurface(surface: Settings) {
  const s = copySettings(surface)
  // A change in the visible subjects can select another automatic bank.
  // Keep routed faders attached to the targets on their own deck.
  if (!s.macroMap.length && macroKeys.some(k => s.routes[k])) s.macroMap = macros(surface)
  return s
}

// Discrete properties and terrain dimensions change once when the new stage takes over.
// Continually rebuilding the height field would stall both physics and rendering.
export function morph(from: Settings, to: Settings, t: number, stagger: boolean, lag = 0.36, surface = from) {
  if (t <= 0) return from
  if (t >= 1) return to
  // A scrub can run in either direction. Keep each simulation's own discrete
  // controls and terrain while giving both the same interpolated numeric dials.
  const s = morphSurface(surface)
  interpolate(from, to, t, stagger, lag, s, keys)
  return carryFeedback(surface, s)
}

// A long A/B performance uses the same two endpoints for thousands of
// frames. Discover the interpolated controls once, then evaluate once per
// frame, even though each landscape keeps its own identity and routes.
export function pairedMorph(from: Settings, to: Settings) {
  const changed = keys.filter((key) => from[key] !== to[key] && assignable(key))
  return {
    from,
    to,
    at(t: number, stagger: boolean, lag: number) {
      if (t <= 0 || t >= 1) return [from, to] as const
      const a = morphSurface(from)
      const b = morphSurface(to)
      interpolate(from, to, t, stagger, lag, a, changed, b)
      return [carryFeedback(from, a), carryFeedback(to, b)] as const
    },
  }
}

function interpolate(
  from: Settings,
  to: Settings,
  t: number,
  stagger: boolean,
  lag: number,
  s: Settings,
  dials: Parameter[],
  other?: Settings,
) {
  for (const key of dials) {
    if (!other && (from[key] === to[key] || !assignable(key))) continue
    const delay = water.has(key) ? 0 : lens.has(key) ? lag : lag / 2
    const f = smooth(stagger ? (t - delay) / (1 - lag) : t)
    const a = key === 'lensMm' ? baseFocalLength(from) : from[key],
      b = key === 'lensMm' ? baseFocalLength(to) : to[key]
    const [, min, max, step, unit] = controls[key]
    const hue =
      key === 'patternRim' ||
      key==='vrSailDye' ||
      gradeAngle(key) ||
      (key.endsWith('Hue') && min === 0 && max === 360) ||
      key === 'glassTint' ||
      key === 'accentHue' ||
      key === 'signalHue' ||
      key === 'skipHue' ||
      key === 'alienHue' ||
      key === 'seaHue' ||
      (max - min === 360 &&
        (key.startsWith('orrery') ||
          key.endsWith('Azimuth') ||
          key.endsWith('Yaw') ||
          key === 'bearing' ||
          key === 'roll' ||
          key === 'stormLongitude' ||
          key === 'filterAngle' ||
          key === 'irisAngle'))
    const value = hue
      ? min + ((a - min + (((b - a + 540) % 360) - 180) * f + 360) % 360)
      : logarithmicDial(key) ||
          key === 'density' ||
          key === 'iso' ||
          key === 'lensMm' ||
          key === 'fStop' ||
          key === 'exposureTime'
        ? a * (b / a) ** f
        : a + (b - a) * f
    // Stagger can reach an endpoint before its peers. Avoid carrying a
    // one-ulp undershoot into validation, serialized scenes or a GPU pass.
    // A slider step of one percent, degree or millimetre is an editing
    // increment. Applying it to animation makes light and focus visibly hop.
    const discrete = step === 1 && unit !== '%' && unit !== '°' && unit !== 'mm'
    s[key] = Math.max(min, Math.min(max, discrete ? Math.round(value) : value))
    if (other) other[key] = s[key]
  }
}

export interface SlideFrame {
  coverage?: import('./zone-effects').Coverage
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
  editVisible(edit: (settings: Settings) => Settings | undefined) {
    const p = this.passage
    if (!p) return
    const key = p.swapped ? 'to' : 'from'
    const next = edit(p[key])
    if (next) p[key] = next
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
    this.passage ??= {
      shape: { ...transitionDefaults, ...readShape(options) },
      from: settings,
      to: arrival ?? preset(next, settings),
      next,
      swapped: false,
    }
    const pass = this.passage
    const time = this.elapsed - options.hold
    const duration = transitionDuration(options)
    const complete = time + 1e-10 >= duration
    const blending = isBlend(mode)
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
    const level = blending || mode === 'Cut' ? 1 : smooth(incoming ? phase : 1 - phase)
    const curve = pass.shape.fadeCurve * (incoming ? pass.shape.fadeInEase : pass.shape.fadeOutEase)
    const visibility = mode === 'Fade' ? level ** curve : level
    const state = mode === 'Match' ? (complete ? pass.to : pass.from) : blending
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

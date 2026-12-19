import { controls, preset, presets, type Settings, type Parameter } from './settings'

export const transitions = {
  Cut: 'Switch to the next scene in one frame.',
  Fade: 'Fade through black with independent timings.',
  Iris: 'Close and reopen a circular aperture.',
  Wipe: 'Sweep a shutter across the frame from left to right.',
  'Soft morph': 'Ease sliders together as the lens slips out of focus.',
  'Cascade morph': 'Change the water first, then the light, then the camera.',
} as const
export type Transition = keyof typeof transitions
export interface SlideOptions {
  mode: Transition
  hold: number
  out: number
  in: number
}
export const defaultSlides: SlideOptions = { mode: 'Fade', hold: 14, out: 0.6, in: 0.9 }
const keys = Object.keys(controls) as Parameter[]
const terrain = new Set<Parameter>(['basin', 'depth', 'opening', 'bankStart'])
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

// Discrete properties and terrain dimensions change once at the shutter.
// Continually rebuilding the height field would stall both physics and rendering.
export function morph(from: Settings, to: Settings, t: number, stagger: boolean) {
  if (t <= 0) return from
  if (t >= 1) return to
  const s = { ...(t < 0.5 ? from : to) }
  for (const key of keys) {
    if (terrain.has(key) || from[key] === to[key]) continue
    const delay = water.has(key) ? 0 : lens.has(key) ? 0.36 : 0.18
    const f = smooth(stagger ? (t - delay) / 0.64 : t)
    const a = from[key],
      b = to[key]
    const value =
      key === 'viscosity' || key === 'density' || key === 'iso' ? a * (b / a) ** f : a + (b - a) * f
    s[key] = controls[key][3] === 1 ? Math.round(value) : value
  }
  return s
}

export interface SlideFrame {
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
  from: Settings
  to: Settings
  next: number
  swapped: boolean
}
export class SlideTrack {
  private elapsed = 0
  private passage: Passage | null = null
  get active() {
    return this.passage !== null
  }
  reset() {
    this.elapsed = 0
    this.passage = null
  }
  advance(
    dt: number,
    index: number,
    settings: Settings,
    options: SlideOptions,
    next = index + 1,
  ): SlideFrame | undefined {
    this.elapsed += dt
    if (this.elapsed < options.hold) return
    const { mode } = options
    next %= presets.length
    const pass = (this.passage ??= { from: settings, to: preset(next, settings), next, swapped: false })
    const time = this.elapsed - options.hold
    const complete = mode === 'Cut' || time >= options.out + options.in
    const incoming = complete || time >= options.out
    const swap = incoming && !pass.swapped
    if (swap) pass.swapped = true
    const phase = complete ? 1 : incoming ? (time - options.out) / options.in : time / options.out
    const t = complete ? 1 : (Number(incoming) + phase) * 0.5
    const visibility = smooth(incoming ? phase : 1 - phase)
    const blending = mode === 'Soft morph' || mode === 'Cascade morph'
    const state = blending
      ? morph(pass.from, pass.to, t, mode === 'Cascade morph')
      : incoming
        ? pass.to
        : pass.from
    if (complete) this.reset()
    return {
      target: pass.to,
      settings: state,
      index: incoming ? pass.next : index,
      swap,
      complete,
      mode,
      visibility,
      incoming,
    }
  }
}

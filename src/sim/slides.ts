import { switcherFor, type VideoTransition } from '@waterfallsim/studio/scene/switcher'
import { appearanceKeys } from '@waterfallsim/studio/scene/appearance'
import { works } from '@waterfallsim/studio/scene/headworks-design'
import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { slideHolds } from '@waterfallsim/studio/scene/rock-slide'
import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { shaftPower, particleAmount } from '@waterfallsim/studio/scene/underwater'
import { gradeAngle } from '@waterfallsim/studio/scene/zones'
import { routedMacros } from '@waterfallsim/studio/scene/macros'
import { baseFocalLength, glassDials } from '@waterfallsim/studio/scene/lens-profiles'
import { assignable, carryFeedback } from '@waterfallsim/studio/scene/modulation'
import { isBlend, readShape, transitionDefaults, transitionClock, type TransitionShape } from '@waterfallsim/studio/scene/transition'
import { channels, lettering, lfoDials } from '@waterfallsim/studio/scene/setting-options'
import { copySettings, draftFrame } from '@waterfallsim/studio/scene/frames'
import { turnIce } from '@waterfallsim/studio/scene/ice-cone'
import { patternPicks } from '@waterfallsim/studio/scene/pattern-picks'
import { controls, preset, presets, type Settings, type Parameter } from '@waterfallsim/studio/scene/settings'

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
// Only the tour editor can supply a video recipe. Quick Morph, Follow and
// WebMCP still offer the self-contained entries in transitions.
export type Transition = keyof typeof transitions | 'Video transition'
const { feather, warp, swirl } = transitionDefaults
export const morphDefaults = { feather, warp, swirl }
export type MorphShape = typeof morphDefaults
export type { TransitionShape } from '@waterfallsim/studio/scene/transition'
export { isBlend } from '@waterfallsim/studio/scene/transition'
export function minHold(options: Pick<SlideOptions, 'mode' | 'in' | 'out'>) {
  return isBlend(options.mode) && options.in + options.out > 0 ? 0 : 1
}
export interface SlideOptions extends Partial<TransitionShape> {
  /** Listen for the first new attack during the last part of the hold. */
  accentWindow?: number
  video?: VideoTransition
  mode: Transition
  hold: number
  out: number
  in: number
}
export const defaultSlides: SlideOptions = { mode: 'Fade', hold: 14, out: 0.6, in: 0.9 }
// A pattern belongs to its scene through a morph, see pattern-picks.ts. An edit,
// a macro or a modulation route still changes it. So do the scales of the folds,
// ridges and threads in the water, of its bright patches, and of the bubbles in
// syrup. They are drawn as far down as the water has fallen since the scene
// began, in units of this scale. Moving it would move all of them past in a rush,
// faster the longer the scene was open. The sky, the planet, its clouds and its
// moon have turned by their rates times that same time, and so has the clock of
// the orrery.
const travelling = new Set<Parameter>(['fallScale', 'frothSize', 'syrupBubble', 'skyDrift', 'orbitSpeed', 'moonSpeed', 'rotation',
  'cloudSpeed', 'orreryRate', 'orrerySpin'])
// Whatever else moves at a rate of its own keeps the rate of its scene as well,
// unless pace-clocks.ts or another clock adds up its way. A rate that someone
// sets during a blend still goes along, like any other slider.
const rates = new Set<Parameter>([
  // Signs, the city in the sky, light and what lies over the whole picture
  'neonDrift', 'neonTravel', 'cityCloudSpeed', 'cityMotion', 'codeSpeed', 'veilSpeed', 'bowTravel', 'shimmerRate',
  'detailDrift', 'pulseRate', 'bandClock', 'diagramSpeed', 'pullRate',
  // Screen savers, old monitors and VRML worlds
  'saverRate', 'saverSpin', 'toastSpeed', 'toastFlap', 'hyperXW', 'hyperYZ', 'hyperWY', 'interfereTravel', 'soapDrift',
  'crtRoll', 'vrSpin', 'vrSpeed', 'floorScroll',
  // Plants and animals
  'palmTempo', 'twirl', 'swimSpeed', 'shoalTurn', 'finBeat', 'batSpeed', 'flight', 'wingbeat', 'pondDrift', 'frogHops',
  // Machines, and what floats, hangs or drips
  'machinePulse', 'machineCycle', 'tideDrive', 'fanHz', 'orbOrbit', 'orbRate', 'orbTempo', 'orbBandTurn', 'orbBandRoll', 'orbMorphHz',
  'orbShimmerHz', 'shardSpeed', 'dropHertz', 'sputterHz', 'floodPeriod', 'skipCycle', 'slickRate', 'flocTravel', 'wasteRate',
  // Monolith scan and pulse phase both use time since the scene began.
  'slabSpeed', 'slabRate',
  // The way that marbled liquids have come is measured in ribbons of this size
  'mixScale', 'mixStretch',
  // Plants that grow up, or grow and shrink in turn
  'growSeconds', 'growStart', 'growCycle',
])
const kept = (key: Parameter) => patternPicks.has(key) || travelling.has(key)
const moved = (Object.keys(controls) as Parameter[]).filter(key => !kept(key))
const keys = moved.filter(key => !rates.has(key))
const windows = new Set<string>(appearanceKeys)
const pictureKeys = keys.filter(key => !windows.has(key))
const oscillators = new Set<string>(channels.flatMap(id => Object.keys(lfoDials).map(dial => dial + id)))
/** What goes along into the next scene of a blend once someone moved it: every
 * slider, and the look of the windows. Rock, framing and patterns belong to
 * their scene. So do the dials of an LFO, because its shape and what it moves
 * stay there too. */
const lasting = new Set<string>([...moved.filter(key => assignable(key) && !oscillators.has(key)), ...appearanceKeys])
/** Whether a setting that someone moved goes along into the next scene. */
export const goesAlong = (key: string) => lasting.has(key)
/** Whether a value that moves by itself can only mean that another scene came.
 * A mix, a morph and other LFOs also move the dials of an LFO. */
export const onlyMovesWithScene = (key: string) => !lasting.has(key) && !oscillators.has(key)
/** A scene that is changed in a blend. A lake cliff is cut for its falls, and a
 * blend moves the water and not the rock, whoever moves it. */
export const editUnderway = (s: Settings, patch: Partial<Settings>): Settings =>
  hasLakeCliff(s) ? Object.assign(copySettings(s), patch) : { ...s, ...patch }
/** These belong to the person watching, whatever scene comes. */
export const personalKeys = ['audioLevel', 'quality', 'hdr', 'size'] as const
const personal = new Set<string>(personalKeys)
const water = new Set<Parameter>([
  'fallDelay',
  'fallSmoothing',
  'fallSpread',
  'fallFlutter',
  'fallDirection',
  'flow',
  ...Object.keys(works.controls) as (keyof typeof works.controls)[],
  'liquidMix',
  'mixDoseC',
  'mixDoseD',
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

/** Cascade places light halfway between the water and lens. */
export function morphTravel(t: number, lag: number, lane: 0 | 0.5 | 1) {
  return smooth((t - lane * lag) / (1 - lag))
}
const waterTravel = (t: number, stagger: boolean, lag: number) => stagger ? morphTravel(t, lag, 0) : smooth(t)

/** Share the player's actual opacity curve with the timing editor. */
export function fadeVisibility(shape: TransitionShape, incoming: boolean, phase: number) {
  const curve = shape.fadeCurve * (incoming ? shape.fadeInEase : shape.fadeOutEase)
  return smooth(incoming ? phase : 1 - phase) ** curve
}

let pair: { from: Settings, to: Settings, dials: Parameter[] } | undefined
/** The dials that a blend moves. It asks with every picture, for the same two scenes.
 * Only the latest pair is kept: a tour goes from scene to scene, and a longer
 * memory would hold all of them. */
function moving(from: Settings, to: Settings) {
  if (pair?.from !== from || pair.to !== to) pair = { from, to, dials: pictureKeys.filter((key) => from[key] !== to[key] && assignable(key)) }
  return pair.dials
}

function morphSurface(surface: Settings) {
  const s = copySettings(surface)
  // A change in the visible subjects can select another automatic bank.
  // Keep routed faders attached to the targets on their own deck.
  s.macroMap = routedMacros(surface)
  return s
}

const defaultLag = 0.36

// Discrete properties and terrain dimensions change once when the new stage takes over.
// Continually rebuilding the height field would stall both physics and rendering.
export function morph(from: Settings, to: Settings, t: number, stagger: boolean, lag = defaultLag, surface = from) {
  if (t <= 0) return from
  if (t >= 1) return to
  // A scrub can run in either direction. Keep each simulation's own discrete
  // controls and terrain while giving both the same interpolated numeric dials.
  return sampleMorph(from, to, t, stagger, lag, surface, morphSurface(surface))
}

// A transition asks what its intermediate pictures will need before it can
// start. Snapshot the outgoing controls once so an edit cannot change the
// queued terrain, and keep only each sample's differences until worker upload.
export function morphHints(from: Settings, to: Settings, times: readonly number[], stagger: boolean) {
  const base = morphSurface(from)
  return times.map(t => sampleMorph(from, to, t, stagger, defaultLag, from, draftFrame(base)))
}

function sampleMorph(from: Settings, to: Settings, t: number, stagger: boolean, lag: number, surface: Settings, s: Settings) {
  interpolate(from, to, t, stagger, lag, s, moving(from, to))
  const way = waterTravel(t, stagger, lag)
  turnIce(s, surface, surface === to ? from : to, surface === to ? 1 - way : way, water)
  // Every open window is drawn again for each new colour, which holds up the
  // waterfall. The windows change their look once, all together, halfway.
  const side = t < 0.5 ? from : to
  Object.assign(s, Object.fromEntries(appearanceKeys.map(key => [key, side[key]])))
  // Lettering can follow the look of the scene, which changes at the very end.
  if (side.lettering === 'Match texture' && side.look !== s.look)
    s.lettering = lettering.find(face => face === side.look) ?? 'Standard'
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
      const way = waterTravel(t, stagger, lag)
      turnIce(a, from, to, way, water)
      turnIce(b, to, from, 1 - way, water)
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
    const f = stagger ? morphTravel(t, lag, water.has(key) ? 0 : lens.has(key) ? 1 : 0.5) : smooth(t)
    let a = key === 'lensMm' ? baseFocalLength(from) : from[key],
      b = key === 'lensMm' ? baseFocalLength(to) : to[key]
    // A linked dial is stored as -1. Fade from the light or density it
    // actually shows, retaining the link at either exact endpoint.
    if (f > 0 && f < 1 && (a < 0) !== (b < 0)) {
      if (key === 'diveShafts') {
        a = shaftPower(from) * 100
        b = shaftPower(to) * 100
      } else if (key === 'diveParticles') {
        a = particleAmount(from)
        b = particleAmount(to)
      }
    }
    const [, min, max, step, unit] = controls[key]
    const hue =
      key === 'patternRim' ||
      key==='vrSailDye' ||
      gradeAngle(key) ||
      (key.endsWith('Hue') && min === 0 && max === 360) ||
      key === 'glassTint' ||
      key === 'accentHue' ||
      key === 'signalHue' ||
      key === 'vtHue' ||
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
    const next = Math.max(min, Math.min(max, discrete ? Math.round(value) : value))
    if (!slideHolds(key, s)) s[key] = next
    if (other && !slideHolds(key, other)) other[key] = next
  }
}

export interface SlideFrame {
  coverage?: import('@waterfallsim/studio/scene/zone-effects').Coverage
  /** How the TOASTER puts the two pictures together. */
  switcher?: import('@waterfallsim/studio/scene/switcher').Switcher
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
  /** The arriving scene without what someone took from it on the way. */
  authored?: Settings
}

const hurrySeconds = 0.5
interface Passage {
  shape: TransitionShape
  from: Settings
  to: Settings
  next: number
  swapped: boolean
  /** Both scenes are on screen and their controls move together. */
  blend: boolean
  switcher?: import('@waterfallsim/studio/scene/switcher').Switcher
  authored?: Settings
  wearing?: Wearing
  /** Dials of an LFO that someone changed. A blend leaves these alone. */
  stays: Set<Parameter>
}
/** What someone holds goes along into another scene as it is now. Returns
 * nothing if all of these have it there already. */
export function carried(held: Iterable<Parameter>, now: Settings, ...scenes: readonly Settings[]) {
  const patch: Partial<Settings> = {}
  for (const key of held) if (lasting.has(key) && scenes.some(scene => scene[key] !== now[key])) patch[key] = now[key]
  return Object.keys(patch).length ? patch : undefined
}
/** A scene whose look the windows already have, while its fade still runs. */
export interface Wearing {
  readonly scene: string
  readonly settings: Settings
}
/** Whether a transition still shows the scene it leaves, or a blend of both,
 * or already the next one. */
export type Passing = 'leaving' | 'arriving'
export class SlideTrack {
  private elapsed = 0
  private passage: Passage | null = null
  private pace = 1
  private hurried = false
  /** Told when a running transition goes on between other settings. */
  constructor(private readonly changed?: (from: Settings, to: Settings) => void) {}
  get active() {
    return this.passage !== null
  }
  reset() {
    this.finish()
  }
  /** Land the running transition in about half a second. It gathers speed
   * from wherever it is, so nothing on screen jumps. */
  hurry() {
    this.hurried = this.active
  }
  private paced(dt: number, left: number) {
    if (!this.hurried) return dt
    const brisk = Math.max(1, left / hurrySeconds)
    this.pace = Math.max(this.pace, 1 + (brisk - 1) * Math.min(1, (this.pace - 1) / brisk + dt * 9))
    return dt * this.pace
  }
  /** Someone changed these on the way. The scene on screen keeps them all. In
   * a blend the next scene is on its way in already, so they last through that
   * one too. Anything else starts fresh with the next scene. Outside a blend
   * this returns the scene on screen, which stays the same one from here on.
   * `along` leaves out what only came with a choice. */
  take(change: Partial<Settings>, along: (key: keyof Settings) => boolean) {
    const p = this.passage
    if (!p) return
    if (p.swapped) this.put(p, {}, change)
    else {
      this.stay(p, change)
      this.put(p, change, Object.fromEntries(Object.entries(change)
        .filter(([key]) => personal.has(key) || (p.blend && lasting.has(key) && along(key as keyof Settings)))))
    }
    return p.blend ? undefined : p.swapped ? p.to : p.from
  }
  /** What of this belongs to an LFO stops blending. Returns that, if it is new. */
  private stay(p: Passage, taken: Partial<Settings>) {
    if (!p.blend) return
    const own = Object.entries(taken).filter(([key]) => oscillators.has(key) && !p.stays.has(key as Parameter))
    for (const [key] of own) p.stays.add(key as Parameter)
    return own.length ? Object.fromEntries(own) as Partial<Settings> : undefined
  }
  private put(p: Passage, from: Partial<Settings>, to: Partial<Settings>) {
    // An edit that moved the oscillators' clock starts their feedback again.
    const edit = (s: Settings, patch: Partial<Settings>) => {
      if (!Object.keys(patch).length) return s
      const next = p.blend ? editUnderway(s, patch) : { ...s, ...patch }
      return patch.lfoClock ? next : carryFeedback(s, next)
    }
    if (Object.keys(to).some(key => key !== 'lfoClock' && !personal.has(key))) p.authored ??= p.to
    p.from = edit(p.from, from)
    p.to = edit(p.to, to)
    if (p.wearing) p.wearing = { ...p.wearing, settings: p.to }
    this.changed?.(p.from, p.to)
  }
  /** The destination is on screen, though its entrance is still running. */
  get arriving() {
    return !!this.passage?.swapped
  }
  get passing(): Passing | undefined {
    return this.passage ? (this.passage.swapped ? 'arriving' : 'leaving') : undefined
  }
  /** The two scenes of a running blend. */
  get blend(): { readonly from: Settings; readonly to: Settings } | undefined {
    return this.passage?.blend ? this.passage : undefined
  }
  /** The arriving scene without what someone changed on the way, if they did. */
  get authored() {
    return this.passage?.authored
  }
  get wearing() {
    return this.passage?.wearing
  }
  private finish() {
    this.elapsed = 0
    this.pace = 1
    this.hurried = false
    this.passage = null
  }
  advance(
    dt: number,
    index: number,
    settings: Settings,
    options: SlideOptions,
    destination?: number,
    arrival?: Settings,
    /** Settings that someone holds. They keep their value in the next scene. */
    held?: readonly Parameter[],
  ): SlideFrame | undefined {
    this.elapsed += this.paced(dt, options.hold + options.out + options.in - this.elapsed)
    if (this.elapsed < options.hold) return
    const { mode } = options
    const next = (this.passage?.next ?? destination ?? index + 1) % presets.length
    this.passage ??= {
      shape: { ...transitionDefaults, ...readShape(options) },
      from: settings,
      to: arrival ?? preset(next, settings),
      next,
      swapped: false,
      blend: isBlend(mode),
      ...(mode === 'Video transition' && options.video && { switcher: switcherFor(options.video) }),
      stays: new Set(),
    }
    const pass = this.passage
    const time = this.elapsed - options.hold
    const { complete, incoming, phase, progress: t } = transitionClock(options, time)
    const blending = isBlend(mode)
    const swap = (blending ? complete : incoming) && !pass.swapped
    const keep = held && !pass.swapped && (blending || swap) ? carried(held, settings, pass.from, pass.to) : undefined
    if (keep) this.put(pass, keep, keep)
    // It stands where the blend had it when the hand came.
    const still = held && !pass.swapped ? this.stay(pass, Object.fromEntries(held.map(key => [key, settings[key]]))) : undefined
    if (still) this.put(pass, still, {})
    if (swap) pass.swapped = true
    if (mode.endsWith('morph') && t >= 0.5) pass.wearing ??= { scene: presets[next]!.name, settings: pass.to }
    const visibility = mode === 'Fade' ? fadeVisibility(pass.shape, incoming, phase)
      : blending || mode === 'Cut' ? 1 : smooth(incoming ? phase : 1 - phase)
    // A video switch, like Match, needs two intact pictures right up to
    // promotion. Only a morph interpolates the dials of the outgoing world.
    const state = mode === 'Match' || mode === 'Video transition' ? (complete ? pass.to : pass.from) : blending
      ? morph(pass.from, pass.to, t, mode === 'Cascade morph', pass.shape.stagger / 100)
      : incoming
        ? pass.to
        : pass.from
    if (state !== pass.from && state !== pass.to)
      for (const key of pass.stays) Object.assign(state, { [key]: pass.from[key] })
    if (complete) this.finish()
    return {
      shape: pass.shape,
      ...(pass.switcher && { switcher: pass.switcher }),
      progress: t,
      target: pass.to,
      settings: state,
      index: pass.swapped ? pass.next : index,
      swap,
      complete,
      mode,
      visibility,
      incoming,
      ...(pass.authored ? { authored: pass.authored } : {}),
    }
  }
}

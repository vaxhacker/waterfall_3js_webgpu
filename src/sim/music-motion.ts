import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { ChainDesign } from '@waterfallsim/studio/scene/sidechain'
import { addChainRoutes, type ChainPreset } from '@waterfallsim/studio/scene/sidechain-presets'
import { mastered, slowly, subTest, topTest } from '@waterfallsim/studio/scene/visualizer'
import type { MusicLook } from '@waterfallsim/studio/scene/music-looks'

// Shortcuts combine the ordinary detector and ordinary editable routes. A
// kick should still read in a daylight scene with no glow or material tint.
export const musicResponses: readonly ChainPreset[] = [
  {
    name: 'Whole track',
    patch: mastered.patch,
    description:
      'Bring out the beat with a surge of water, spray, bloom and richer colour. Works on a full song or video.',
    suggestions: { flow: 0.72, spray: 0.81, bloom: 0.45, vibrance: 0.41 },
  },
  {
    name: 'Bass hits',
    patch: subTest.patch,
    description: 'Listen below 114 Hz. Push water over the lip and send rings and foam across the basin.',
    suggestions: { flow: 0.92, foam: 0.58, ripple: 0.72, spray: 0.56 },
  },
  {
    name: 'Cymbals',
    patch: topTest.patch,
    description: 'Pull short treble accents out of a dense mix and turn them into fine drops and glints.',
    suggestions: { spray: 0.84, rippleGlint: 0.48, bloom: 0.35, glitterGain: 0.6 },
  },
  {
    name: 'Long swells',
    description: 'Let chords and pads build a soft veil of mist and move the colour of the water.',
    patch: {
      ...slowly.patch,
      chainAdapt: 100,
      chainGain: 0,
      chainGate: -64,
      chainMemory: 5,
      chainWindow: 72,
      chainAttack: 280,
      chainRelease: 1320,
      chainTransient: 20,
      chainCurve: 1.2,
    },
    suggestions: { mist: 0.56, tintWaterAmount: 0.79, tintWaterHue: 0.46, bloom: 0.29 },
  },
]

type Routing = Pick<Settings, 'routes' | 'routeAmounts' | 'routeRanges' | 'chainLanes'>
type Picture = Partial<Record<Parameter, number>>
type Patch = Routing & ChainDesign & Picture

// Replacing an audition must not pile up destinations. Keep the original
// patch only while the exact route objects still belong to this audition.
// An intervening hand edit, scene load or restored link starts a new one.
export class MusicAudition {
  private original: Patch | undefined
  private current: Patch | undefined
  private previous: Picture = {}
  private picture: Picture = {}
  // A read-only proposal can release the previous look without modifying
  // the installed audition. Only Apply adopts the returned copy.
  fork() {
    return Object.assign(new MusicAudition(), this, { previous: { ...this.previous }, picture: { ...this.picture } }) as MusicAudition
  }
  owns(s: Routing) {
    return (
      this.current?.routes === s.routes &&
      this.current.routeAmounts === s.routeAmounts &&
      this.current.chainLanes === s.chainLanes &&
      this.current.routeRanges === s.routeRanges
    )
  }
  // Return only dials this look still owns. A subsequent manual colour or
  // lens change stays in the scene when replacing or undoing the audition.
  private release(s: Settings) {
    const patch: Picture = {}
    for (const key of Object.keys(this.picture) as Parameter[]) {
      if (this.picture[key] === s[key]) patch[key] = this.previous[key]!
    }
    this.previous = {}
    this.picture = {}
    return patch
  }
  apply(s: Settings, recipe: MusicLook): Patch {
    const picture = this.owns(s) ? this.release(s) : {}
    if (!this.original || !this.owns(s)) {
      this.previous = {}
      this.picture = {}
      const detector = { ...recipe.patch }
      for (const key of Object.keys(detector) as (keyof ChainDesign)[]) detector[key] = s[key]
      this.original = {
        ...detector,
        routes: s.routes,
        routeAmounts: s.routeAmounts,
        routeRanges: s.routeRanges,
        chainLanes: s.chainLanes,
      }
    }
    const source = this.original
    for (const key of Object.keys(recipe.picture ?? {}) as Parameter[]) {
      if (source.routes[key]) continue
      this.previous[key] = picture[key] ?? s[key]
      this.picture[key] = picture[key] = recipe.picture![key]!
    }
    const range = { ...source.routeRanges }
    const suggestions = { ...recipe.suggestions }
    const depth = Math.max(0.01, Math.abs(recipe.patch.chainDepth) / 100)
    for (const key of Object.keys(suggestions) as Parameter[]) {
      if ((source.routes[key] ?? 0) & 16) continue
      // Leave room for a full-scale transient. A dial close to the top
      // ducks on the beat so loud playback can still move it.
      const [, low, high] = controls[key]
      const position = ((picture[key] ?? s[key]) - low) / (high - low)
      const down = position > 0.79
      const headroom = down ? position : 1 - position
      // The amount editor works in hundredths. Keep the exact authored
      // percentage available when reconstructing an edited tour cue.
      // At full depth a dial at 79% has 21% left above it. The cap is .94 × .21 ≈
      // .20. At 80% the preferred direction flips and the cap becomes .94 × .80 ≈
      // .75 down. Rounding comes after reserving 6% of that remaining travel.
      const amount = Math.min(suggestions[key]!, (headroom * 0.94) / depth)
      suggestions[key] = (down ? -1 : 1) * Math.round(100 * amount) / 100
      // A user can detach a route and leave its last range for later. A new
      // music connection should be relative unless the user already routed it.
      if (range[key]?.[16]) {
        const entry = { ...range[key] }
        delete entry[16]
        range[key] = entry
      }
    }
    this.current = {
      ...picture,
      ...recipe.patch,
      ...addChainRoutes(source, { ...recipe, suggestions }),
      routeRanges: range,
    }
    return this.current
  }
  restore(s: Settings) {
    const patch = this.owns(s) ? { ...this.original!, ...this.release(s) } : undefined
    this.original = this.current = undefined
    return patch
  }
}

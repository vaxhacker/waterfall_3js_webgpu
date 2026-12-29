import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { addChainRoutes, suggestedRoutes, type Suggestions } from '@waterfallsim/studio/scene/sidechain-presets'
import { wetPatterns } from '@waterfallsim/studio/scene/wet-patterns'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

function study(
  name: string, description: string, look: string, film: Partial<typeof wetPatterns.defaults>,
  music: Partial<AudioDesign>, links: Suggestions,
) {
  const picture = { ...wetPatterns.defaults, ...film }
  const patch = { ...picture, ...music }
  const routes = addChainRoutes({ routes: {}, routeAmounts: {} }, links)
  return { name, description, look, picture, patch, links, routes }
}

export const wetStudies = [
  study(
    'Tide lace',
    'Water impacts seed new cells. Wet growth opens the filter and fresh spots pluck a bass note.',
    'Dividing cells',
    { patternMix: 88 },
    {
      audioRoot: 98, audioTempo: 78,
      audioSynth: 8, audioSynthPattern: 2, audioSynthKeys: 6, audioSynthTone: 1240, audioSynthLength: 0.75,
      audioMixSynthTapeA: -10, audioTapeBLevel: -0.3,
    },
    {
      suggestions: { patternGlow: 0.19, patternPulse: 0.51, audioSynthTone: 0.19, audioSynth: 0.42 },
      lanes: { patternGlow: 5, patternPulse: 12, audioSynthTone: 24, audioSynth: 25 },
    },
  ),
  study(
    'Orchid ink',
    'Reversed grains light purple and gold contours. Growth moves the playhead. Each new front sends notes into the echo.',
    'Fine outlines',
    {
      patternMix: 91, patternSeed: 897, patternFeed: 0.055, patternKill: 0.062, patternScale: 2.7,
      patternHue: 282, patternRim: 42, patternContour: 94, patternRelief: 28, patternGlow: 1.08,
    },
    {
      audioRoot: 147, audioTempo: 105, audioGrains: 61, audioGrainBurst: 82, audioGrainFigure: 2,
      audioGrainRoll: 1, audioGrainStride: 2, audioGrainSize: 254, audioPlayhead: 19, audioSpread: 33,
      audioPitch: 0, audioReverse: 96, audioResonance: 77, audioGrainQ: 43, audioMixGrainsTapeA: -14, audioTapeBLevel: -2.7,
    },
    {
      suggestions: { patternGlow: 0.26, patternFeed: 0.07, patternRim: 0.08, audioPlayhead: 0.71, audioMixGrainsTapeA: 0.23 },
      lanes: { patternGlow: 22, patternFeed: 22, patternRim: 23, audioPlayhead: 24, audioMixGrainsTapeA: 25 },
    },
  ),
  study(
    'Kiln glaze',
    'Splash to seed orange channels. Growth lengthens percussion and steps the bass. Connect a bass band in Audio input to push the feed.',
    'Lava channels',
    {
      patternMix: 88, patternSeed: 163, patternFeed: 0.035, patternKill: 0.06, patternScale: 1.9,
      patternHue: 24, patternRim: 224, patternContour: 14, patternRelief: 91, patternGlow: 0.91, patternMasonry: 100,
    },
    {
      audioRoot: 82, audioTempo: 122, audioEuclid: 46, audioRhythmDecay: 0.65, audioAccent: 63, audioMixRingsTapeA: -8,
      audioSynth: 6, audioSynthPattern: 3, audioSynthKeys: 21, audioSynthTone: 1780,
      audioSynthPeak: 6, audioSynthGlide: 40, audioSynthLength: 0.55, audioTapeBLevel: -7.2,
    },
    {
      suggestions: { patternGlow: 0.17, patternPulse: 0.86, patternFeed: 0.09, audioRhythmDecay: 0.64, audioSynth: 0.47 },
      lanes: { patternGlow: 12, patternPulse: 12, patternFeed: 1, audioRhythmDecay: 24, audioSynth: 25 },
    },
  ),
] as const
export type WetStudy = (typeof wetStudies)[number]

/** A repeat audition can replace its own links, never an existing sidechain route.
 * Any manual routing edit or scene switch ends that ownership. Undo only
 * the scalar values still at their auditioned positions. */
export class WetAudition {
  // Route identity survives panel unmounts. A second deck has a separate
  // entry, and an abandoned scene takes its audition history with it.
  private readonly sessions = new WeakMap<Settings['routes'], {
    before: Settings
    patch: Partial<Settings>
    name: string
  }>()

  active(s: Settings) {
    const session = this.sessions.get(s.routes)
    const patch = session?.patch
    if (patch && s.routeAmounts === patch.routeAmounts &&
      s.routeRanges === patch.routeRanges && s.chainLanes === patch.chainLanes) return session?.name
  }

  restore(s: Settings) {
    const session = this.sessions.get(s.routes)
    if (!session || !this.active(s)) return
    const { before, patch } = session
    const undo: Partial<Settings> = {
      routes: before.routes, routeAmounts: before.routeAmounts,
      routeRanges: before.routeRanges, chainLanes: before.chainLanes,
    }
    for (const key of Object.keys(patch) as Parameter[]) {
      if (typeof patch[key] === 'number' && s[key] === patch[key]) undo[key] = before[key]
    }
    this.sessions.delete(s.routes)
    return undo
  }

  apply(s: Settings, study: WetStudy) {
    const undo = this.restore(s)
    const before = undo ? { ...s, ...undo } : s
    const routeRanges = { ...before.routeRanges }
    for (const { key } of suggestedRoutes(before, study.links)) {
      if (!routeRanges[key]?.[16]) continue
      const ranges = { ...routeRanges[key] }
      delete ranges[16]
      routeRanges[key] = ranges
    }
    const patch = { ...study.patch, ...addChainRoutes(before, study.links), routeRanges }
    this.sessions.set(patch.routes, { before, patch, name: study.name })
    return { ...undo, ...patch }
  }
}

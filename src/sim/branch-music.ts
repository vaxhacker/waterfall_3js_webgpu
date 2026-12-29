import { addChainRoutes, suggestedRoutes, type Suggestions } from '@waterfallsim/studio/scene/sidechain-presets'
import { sceneDials, sceneMask } from '@waterfallsim/studio/scene/scene-signals'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const links: Suggestions = {
  suggestions: { audioSynth: 0.44, audioSynthTone: 0.21, vineGlow: 0.19 },
  lanes: { audioSynth: 27, audioSynthTone: 26, vineGlow: 27 },
}

// The positive trigger on Synth level clocks Firefly keys one note at a
// time. Nothing connects an input or changes the master, sends or strips.
export function branchMusic(s: Settings): Partial<Settings> {
  if ((s.routes.audioSynth ?? 0) & 16) return {}
  // Space out dense germination bursts when this is the first scene
  // follower. Leave a shared or manually tuned retrigger delay intact.
  const space = !sceneMask(s) && !s.routes.sceneCooldown && s.sceneCooldown === sceneDials.defaults.sceneCooldown
  const routeRanges = { ...s.routeRanges }
  for (const { key } of suggestedRoutes(s, links)) {
    if (!routeRanges[key]?.[16]) continue
    const range = { ...routeRanges[key] }
    delete range[16]
    routeRanges[key] = range
  }
  return {
    audioSynth: 0, audioSynthPattern: 5, audioSynthTune: 12, audioSynthSweep: 48,
    audioSynthPeak: 3.4, audioSynthFM: 39, audioSynthWow: 2, audioSynthGlide: 0, audioSynthLength: 0.45,
    ...(space ? { sceneCooldown: 260 } : {}),
    ...((s.routes.audioSynthTone ?? 0) & 16 ? {} : { audioSynthTone: 920 }),
    ...addChainRoutes(s, links), routeRanges,
  }
}

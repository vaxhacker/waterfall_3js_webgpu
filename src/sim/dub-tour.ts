import { once } from '@waterfallsim/studio/scene/once'
import { sessionPresets } from '@waterfallsim/studio/scene/audio-design'
import type { dubNotes } from '@waterfallsim/studio/scene/dub-sessions'
import { presets, preset } from '@waterfallsim/studio/scene/settings'
import type { Cue, Tour } from '@waterfallsim/studio/scene/tours'

// The incoming deck plays from the start of the dissolve. Each two-bar
// phrase therefore meets the next cue on a downbeat after sixteen bars.
function side(scene: string, mix: keyof typeof dubNotes): Cue {
  const index = presets.findIndex((p) => p.name === scene)
  if (index < 0) throw Error(`Unknown dub tour scene ${scene}`)
  const patch = sessionPresets[mix]
  const bar = 240 / patch.audioTempo
  const resolved = once(() => {
    const base = preset(index)
    return {
      ...base,
      ...patch,
      intro: 0,
      tempo: patch.audioTempo,
      routes: {
        ...base.routes,
        audioPlayhead: 2,
        audioWidth: 4,
        audioSynthTone: 8,
      },
      routeAmounts: { ...base.routeAmounts, audioSynthTone: { 8: 0.22 } },
    }
  })
  return {
    scene,
    keepVolume: true,
    mode: 'Soft morph',
    hold: 14 * bar,
    out: bar,
    in: bar,
    feather: 95,
    warp: 5,
    get settings() {
      return resolved()
    },
  }
}

export const dubTour: Tour = {
  name: 'Dub at Low Water',
  loop: true,
  cues: [
    side('Parallax at Dam Seven', 'Quay at dusk'),
    side('Blackwater Exchange', 'Offshore current'),
    side('Nothing on Channel Three', 'Magnetic splice'),
    side('After Midnight', 'Oxide dust'),
    side('Blue Hour at the Spill', 'Last ferry home'),
  ],
}

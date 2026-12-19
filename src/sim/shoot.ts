import { audioPresets } from './audio-design'
import { withLiquid } from './liquids'
import type { ReelScene } from './reels'
import type { Settings } from './settings'
import type { SlideOptions } from './slides'

// A shot resolves to the same flat control values as a hand-built scene.
// Only timing and transitions belong to the player.
type Patch = Partial<Settings>
export function shoot(base: Patch, tags: string[]) {
  return (
    name: string,
    description: string,
    note: string,
    sound: keyof typeof audioPresets,
    patch: Patch,
    exit: SlideOptions,
    labels: string[] = [],
  ): ReelScene => {
    const material = patch.liquid ?? base.liquid ?? 'Water'
    return {
      name,
      description,
      note,
      tags: [...tags, ...labels],
      exit,
      options: {
        ...audioPresets[sound],
        tempo: audioPresets[sound].audioTempo,
        ...withLiquid(material),
        look: 'Ultra photorealistic',
        intro: 0,
        zoomRise: 0,
        foreground: 0,
        leafFall: 0,
        path: 'Drift',
        drift: 0.14,
        push: 0.05,
        aperture: 0,
        ...base,
        ...patch,
      },
    }
  }
}

export const dissolve = (hold: number, seconds = 3, swirl = 0): SlideOptions => ({
  mode: 'Soft morph',
  hold,
  in: seconds * 0.5,
  out: seconds * 0.5,
  feather: 100,
  warp: 6,
  swirl,
})
export const cascade = (hold: number, seconds = 3, warp = 27, swirl = 0): SlideOptions => ({
  mode: 'Cascade morph',
  hold,
  in: seconds * 0.55,
  out: seconds * 0.45,
  feather: 87,
  warp,
  swirl,
  stagger: 48,
})

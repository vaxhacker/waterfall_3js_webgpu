import type { Settings } from '@waterfallsim/studio/scene/settings'

// Shared by the first mist pipelines and the full scene without importing the scene catalog.
export function photographic(s: Settings) {
  return s.look === 'Photorealistic' || s.look === 'Ultra photorealistic'
}

// Frame writers, target sizes and the geometry passes must agree on the
// numeric tier. Keep the mapping exhaustive when the settings change.
type Tier = Settings['quality']
export const qualityLevel = { Low: 0, High: 1, Ultra: 2 } as const satisfies Record<Tier, number>
export type QualityLevel = (typeof qualityLevel)[Tier]

export const gridSizes = [
  { wave: 128, dye: 384, mirror: 44, sky: 256 },
  { wave: 256, dye: 768, mirror: 88, sky: 512 },
  { wave: 512, dye: 1024, mirror: 152, sky: 1024 },
] as const

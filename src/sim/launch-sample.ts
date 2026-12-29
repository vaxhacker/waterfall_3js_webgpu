import type { Settings } from '@waterfallsim/studio/scene/settings'
import { dropletRadius } from '@waterfallsim/studio/scene/drop-profile'

// Keep the random state private to the simulation or the preview. Both
// consume one radius sample after the velocity for each emitted droplet.
export const initialDropSeed = 32
export const nextDropSeed = (seed: number) => (Math.imul(seed, 1664525) + 1013904223) >>> 0
export const sampleValue = (seed: number) => seed / 4294967296

export function pourRadius(s: Settings, sample: number) {
  return Math.min(0.3, dropletRadius(s, Math.sqrt(sample)) * 3.6 * s.pourSize)
}

export function splashRadius(s: Settings, cohesion: number, sample: number, aimed = false) {
  return dropletRadius(s, aimed ? sample : sample ** 2) * 1.07 * s.splashSize * cohesion
}

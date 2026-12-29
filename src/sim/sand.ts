import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const sandDefaults = { sandGrain: 1, sandWet: 0.06, sandGlint: 0.58, sandRidges: 1, sandRelease: 0.78 }
export const sandControls = {
  sandGrain: ['Grain scale', 0.25, 4, 0.01, '×'],
  sandWet: ['Sand moisture', 0, 1, 0.01, ''],
  sandGlint: ['Mica glints', 0, 2, 0.01, '×'],
  sandRidges: ['Dune relief', 0, 2, 0.01, '×'],
  sandRelease: ['Grain rebound', 0, 1, 0.01, ''],
} as const
export const sandAdvice: Record<keyof typeof sandDefaults, string> = {
  sandGrain: 'Vary the size of grains across the bed and falling veils.',
  sandWet: 'Dampen the sand for a deeper colour, tighter clumps and shorter bounces.',
  sandGlint: 'Catch small points of direct sun on mineral facets.',
  sandRidges: 'Raise the wind ripples in the surface of the sand.',
  sandRelease: 'Make thrown and poured grains scatter on impact. Wet sand quickly comes to rest.',
}
export function sandUniforms(s: Settings) {
  return [s.sandGrain, s.sandWet, s.sandGlint, s.sandRidges]
}
export function grainRestitution(s: Settings) {
  return shareOf(s, 'Sand') * 0.53 * s.sandRelease * (1 - 0.92 * s.sandWet)
}

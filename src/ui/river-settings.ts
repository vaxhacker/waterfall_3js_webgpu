import { riverProfiles } from '@waterfallsim/studio/scene/environment'

/** The settings Upstream River owns. Flow belongs to Waterfall Designer.
 * Turbulence, chop and foam are shared with the pool. */
export const riverKeys = [
  'riverEnabled', 'riverLinked', 'riverSpeed', 'riverWidth', 'riverDepth', 'riverLength', 'meander', 'riverGrade',
  'rapids', 'riverRiffles', 'riverShear', 'riverSilt', 'riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam',
] as const

export const riverRecipes = Object.entries(riverProfiles).map(([name, profile]) => ({
  name,
  patch: { ...profile, riverEnabled: true, riverLinked: true },
  description: `${profile.riverWidth} m across · ${profile.riverLength} m long · also sets Flow rate to ${profile.flow} m³/s`,
}))

import { sphereRecipes, suspension } from '../sim/suspended'
import type { ParameterBankSpec } from './parameter-bank'

export const sphereBank: ParameterBankSpec = {
  title: 'suspended spheres',
  help: 'These lenses hover over the pool. Use Drop for objects you can throw. Pin a sphere with Probe to focus on its surface.',
  base: suspension.defaults,
  recipes: sphereRecipes,
  fields: ['orbCount', 'orbRadius', 'orbSpread', 'orbSatellites', 'orbSeed'],
  groups: [
    {
      title: 'Place the group',
      fields: ['orbX', 'orbY', 'orbZ', 'orbYaw', 'orbRoll', 'orbWidth', 'orbHeight', 'orbDepth'],
    },
    { title: 'Arrange the beads', fields: ['orbLead', 'orbRing', 'orbBead', 'orbGap', 'orbMerge'] },
    {
      title: 'Motion and shape',
      fields: [
        'orbPhase',
        'orbOrbit',
        'orbDrift',
        'orbRate',
        'orbPulse',
        'orbTempo',
        'orbStretch',
        'orbElastic',
        'orbTension',
        'orbRipple',
      ],
    },
    {
      title: 'Refraction and finish',
      fields: [
        'orbMaterial',
        'orbIOR',
        'orbRefraction',
        'orbDispersion',
        'orbMirror',
        'orbRough',
        'orbFilm',
        'orbFilmDepth',
      ],
    },
    {
      title: 'Dye and light',
      fields: ['orbHue', 'orbShift', 'orbTint', 'orbAbsorb', 'orbGlow', 'orbLight', 'orbCaustic'],
    },
  ],
}

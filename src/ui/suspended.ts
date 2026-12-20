import { sphereRecipes, suspension } from '../sim/suspended'
import type { ParameterBankSpec } from './parameter-bank'

export const sphereBank: ParameterBankSpec = {
  title: 'suspended spheres',
  help: 'Use Pour, Drop, Splash or Skip to strike a lens. Pin it with Probe to focus the camera.',
  base: suspension.defaults,
  recipes: sphereRecipes,
  fields: ['orbCount', 'orbRadius', 'orbSpread', 'orbSatellites', 'orbSeed'],
  groups: [
    {
      title: 'Lip & river',
      recipes: [
        {
          name: 'Pool',
          patch: { orbAnchor: 0 },
          description: 'Return to the pool X, Y and Z coordinates. Keep all appearance settings.',
        },
        {
          name: 'Lip',
          patch: { orbAnchor: 1 },
          description: 'Follow the shape of the brink without switching the river on.',
        },
        {
          name: 'River',
          patch: { orbAnchor: 2, riverEnabled: true },
          description:
            'Enable the river and move the group upstream. Use Distance upstream to choose the bend.',
        },
      ],
      fields: ['orbAnchor', 'orbAlong', 'orbAcross', 'orbClear', 'orbBend', 'orbRide'],
    },
    {
      title: 'Impact & recovery',
      fields: [
        'orbContact',
        'orbTether',
        'orbSettle',
        'orbPush',
        'orbRebound',
        'orbPierce',
        'orbWaves',
        'orbCapture',
        'orbDrain',
        'orbSplash',
      ],
    },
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

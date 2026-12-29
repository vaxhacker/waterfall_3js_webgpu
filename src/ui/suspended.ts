import { sphereRecipes, suspension } from '@waterfallsim/studio/scene/suspended'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const sphereBank: ParameterBankSpec = {
  title: 'suspended spheres and ribbons',
  instant:true,
  help: 'Ribbon count turns the first spheres into hoops. Set one half twist for a Möbius band. Aim through its opening or strike the edge.',
  base: suspension.defaults,
  recipes: sphereRecipes,
  fields: ['orbCount', 'orbRibbons', 'orbRadius', 'orbDrip', 'orbSpread', 'orbSatellites', 'orbSeed'],
  groups: [
    {title:'Ribbons and Möbius bands', fields:['orbHalfTurns','orbBandWidth','orbBandDepth','orbBandTilt','orbBandYaw','orbBandPhase','orbBandTurn','orbBandRoll']},
    {title:'Dripping',fields:['orbDripRadius','orbDripSites','orbDripLength','orbDripVar','orbDripSpread','orbDripKick']},
    {title:'Surface shimmer',fields:['orbShimmer','orbShimmerSize','orbShimmerHz']},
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
        'orbLocal',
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

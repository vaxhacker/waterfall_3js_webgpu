import { webRecipes, webWorld } from '@waterfallsim/studio/scene/vr-world'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const webBank: ParameterBankSpec = {
  title: 'VRML worlds',
  help: 'Combine models with the SGI VRML look or keep your own lighting. Model rotation under Flight & primitives also turns the orb and rings.',
  base: webWorld.defaults,
  recipes: webRecipes,
  fields: ['vrTemple', 'vrMill', 'vrTowers', 'vrShips', 'vrShapes'],
  groups: [
    {
      title: 'Temple & windmill',
      fields: ['vrShrineX', 'vrShrineZ', 'vrOrb', 'vrOrbLight', 'vrMillX', 'vrMillZ', 'vrSails', 'vrMachYaw'],
    },
    {
      title: 'Canvas & masonry',
      fields: [
        'vrSailStart',
        'vrSailCloth',
        'vrSailBelly',
        'vrSailDye',
        'vrMillBrick',
        'vrMillAge',
        'vrMillRoof',
        'vrMillReach',
      ],
    },
    { title: 'Tower row', fields: ['vrFloors', 'vrSetback', 'vrDeck', 'vrRowZ', 'vrRepeat'] },
    {
      title: 'Flight & primitives',
      fields: ['vrOrbit', 'vrSpeed', 'vrAltitude', 'vrShipSize', 'vrShapesY', 'vrShapesZ', 'vrSpin'],
    },
    {
      title: 'Materials',
      fields: [
        'vrTempleForm', 'vrMillForm', 'vrTowerForm', 'vrShipForm', 'vrStudyForm',
        'vrTempleFinish', 'vrMillFinish', 'vrTowerFinish', 'vrShipFinish', 'vrStudyFinish',
        'vrInlay', 'vrGrain', 'vrTrim', 'vrMachHue', 'vrMachLamp', 'vrMachGloss',
      ],
    },
  ],
}

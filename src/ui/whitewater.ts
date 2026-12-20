import { waterRecipes, whitewater } from '../sim/whitewater'
import type { ParameterBankSpec } from './parameter-bank'

export const sprayBank: ParameterBankSpec = {
  title: 'whitewater',
  help: 'Choose a starting point for the fall and plunge pool. Foam and mist controls stay where you set them.',
  recipes: waterRecipes,
  base: whitewater.defaults,
  fields: ['airPath', 'airPockets', 'frothSize', 'sideJets', 'sheetTessellation'],
  groups: [
    {
      title: 'Crest & light',
      fields: ['crestRoll', 'crestClarity', 'crestRefract', 'crestGlint', 'fallThickness', 'fallScatter'],
    },
    {
      title: 'Breakup & aeration',
      fields: ['fallChunks', 'fallLace', 'fallGrain', 'fallRoll', 'fallBells', 'fallScale'],
    },
    { title: 'Pooling foam', fields: ['foamDrift', 'foamCurl', 'foamRaft', 'impactSurge', 'foamLife'] },
    { title: 'Rebound spray', fields: ['toeLift', 'toeReach', 'sprayGrain', 'plumeDensity'] },
    { title: 'Moving threads', fields: ['threadScale', 'fallShear', 'threadSoftness', 'rollWater'] },
    { title: 'Impact & plume', fields: ['plumeHeight', 'plumeSpread', 'impactWidth', 'foamVeins'] },
  ],
}

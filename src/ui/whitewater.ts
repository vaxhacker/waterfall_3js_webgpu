import { waterRecipes, whitewater } from '../sim/whitewater'
import type { ParameterBankSpec } from './parameter-bank'

export const sprayBank: ParameterBankSpec = {
  title: 'whitewater',
  instant: true,
  help: 'Choose a starting point for the fall and plunge pool. Recipes adjust bubble structure and lifetime. The main Foam and Mist levels stay where you set them.',
  recipes: waterRecipes,
  base: { ...whitewater.defaults, foamLife: 1 },
  fields: ['airPath', 'airPockets', 'frothSize', 'sideJets', 'sheetTessellation'],
  groups: [
    {
      title: 'Crest & light',
      fields: ['crestRoll', 'crestClarity', 'crestRefract', 'crestGlint', 'fallThickness', 'fallScatter'],
    },
    {
      title: 'Local reflections',
      fields: ['sheetLocal', 'sheetBlur', 'sheetRipple', 'sheetHaze', 'sheetLuster'],
    },
    {
      title: 'Backlit water',
      fields: ['sheetBeam', 'beamFog', 'beamFocus', 'beamRibs'],
    },
    {
      title: 'Breakup & aeration',
      fields: ['fallChunks', 'fallLace', 'fallGrain', 'fallRoll', 'fallBells', 'fallScale'],
    },
    { title: 'Pooling foam', fields: ['foamDrift', 'foamCurl', 'foamRaft', 'impactSurge', 'foamLife'] },
    {
      title: 'Air & drainage',
      fields: ['foamFilm', 'foamFeed', 'foamDrain', 'foamRenew', 'foamBreak', 'foamBurst'],
    },
    {
      title: 'Bubble structure',
      fields: ['foamCell', 'foamSpread', 'foamGrowth', 'foamStretch', 'foamCluster', 'foamRise'],
    },
    {
      title: 'Film detail',
      fields: ['foamSort', 'foamPores', 'foamThickness', 'foamChop'],
    },
    {
      title: 'Foam boundaries',
      fields: ['foamJoin', 'foamJets', 'foamImpact', 'foamLace', 'foamShear', 'foamCoast'],
    },
    {
      title: 'Light in foam',
      fields: ['foamScatter', 'foamWall', 'foamGlint', 'foamShade', 'foamUnder', 'foamCool'],
    },
    { title: 'Rebound spray', fields: ['toeLift', 'toeReach', 'sprayGrain', 'plumeDensity'] },
    { title: 'Moving threads', fields: ['threadScale', 'fallShear', 'threadSoftness', 'rollWater'] },
    { title: 'Impact & plume', fields: ['plumeHeight', 'plumeSpread', 'impactWidth', 'foamVeins'] },
  ],
}

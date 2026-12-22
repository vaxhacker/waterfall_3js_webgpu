import { curtainRecipes, foamRecipes } from '../sim/whitewater'
import type { Field } from './fields'
import type { ParameterBankSpec } from './parameter-bank'

const help = 'Choose a starting point for the falls or for the pool foam. Each leaves the other alone. The main Foam and Mist levels stay where you set them.'
const fields: readonly Field[] = ['airPath', 'airPockets', 'frothSize', 'sideJets', 'sheetTessellation']
const groups: NonNullable<ParameterBankSpec['groups']> = [
  {
    title: 'Crest & light',
    fields: ['crestRoll', 'crestClarity', 'crestRefract', 'crestGlint', 'fallThickness', 'fallScatter'],
  },
  {
    title: 'Local reflections',
    fields: ['sheetLocal', 'sheetBlur', 'sheetRipple', 'sheetHaze', 'sheetLuster'],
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
  { title: 'Rebound spray', fields: ['toeLift', 'rockSpray', 'toeReach', 'sprayGrain', 'plumeDensity'] },
  { title: 'Moving threads', fields: ['threadScale', 'fallShear', 'threadSoftness', 'rollWater'] },
  { title: 'Impact & plume', fields: ['plumeHeight', 'plumeSpread', 'impactWidth', 'foamVeins'] },
]

export const sprayBank: ParameterBankSpec = {
  title: 'whitewater',
  instant: true,
  help,
  recipes: curtainRecipes,
  fields,
  groups,
}

/** The Simulation folder: a choice for the falls and one for the pool foam,
 * then every setting of both. */
export const whitewaterFolder: readonly ParameterBankSpec[] = [
  { title: 'whitewater', help, instant: true, recipes: curtainRecipes },
  { title: 'pool foam', instant: true, recipes: foamRecipes },
  { title: 'whitewater', fields, groups },
]

/** The sliders in the WHITEWATER window. The first five stay in the open,
 * as they do in the folder. */
export const curtainBank: ParameterBankSpec = {
  title: 'whitewater',
  fields,
  groups: [
    { title: 'Impact & plume', open: true, fields: ['plumeHeight', 'plumeSpread', 'impactWidth', 'impactSurge'] },
    { title: 'Rebound spray', open: true, fields: ['toeLift', 'rockSpray', 'toeReach', 'sprayGrain', 'plumeDensity'] },
    { title: 'Breakup & aeration', fields: ['fallChunks', 'fallLace', 'fallGrain', 'fallRoll', 'fallBells', 'fallScale', 'foamJoin'] },
    { title: 'Moving threads', fields: ['threadScale', 'fallShear', 'threadSoftness', 'rollWater'] },
    { title: 'Crest & light', fields: ['crestRoll', 'crestClarity', 'crestRefract', 'crestGlint', 'fallThickness', 'fallScatter'] },
    { title: 'Local reflections', fields: ['sheetLocal', 'sheetBlur', 'sheetRipple', 'sheetHaze', 'sheetLuster'] },
  ],
}

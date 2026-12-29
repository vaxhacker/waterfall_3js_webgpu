import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const palmBank: ParameterBankSpec = {
  title: 'palms',
  fields: ['palms', 'palmKind', 'palmOther', 'palmShare', 'palmUnder', 'palmWind'],
  groups: [
    { title: 'Placement', fields: ['palmPlace', 'palmSide', 'palmDistance', 'palmSpread', 'palmSeed'] },
    { title: 'Trunk', fields: ['palmHeight', 'palmLean', 'palmGirth', 'palmTaper', 'palmCurve', 'palmBark', 'palmRoots'] },
    { title: 'Crown', fields: ['palmFronds', 'palmReach', 'palmWidth', 'palmDroop', 'palmTwist', 'palmSkirt', 'palmFruit', 'palmShade', 'palmSnow'] },
    { title: 'Leaflets', fields: ['palmRibs', 'palmSplits', 'palmTint', 'palmDry', 'palmLight'] },
    { title: 'Still air', fields: ['palmSway', 'palmTempo'] },
  ],
}

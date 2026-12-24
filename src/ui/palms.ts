import type { ParameterBankSpec } from './parameter-bank'

export const palmBank: ParameterBankSpec = {
  title: 'palms',
  fields: ['palms', 'palmKind', 'palmOther', 'palmShare', 'palmPlace', 'palmUnder', 'palmWind'],
  groups: [
    { title: 'Trunk', fields: ['palmHeight', 'palmLean', 'palmGirth', 'palmTaper', 'palmCurve', 'palmBark', 'palmRoots'] },
    { title: 'Crown', fields: ['palmFronds', 'palmReach', 'palmWidth', 'palmDroop', 'palmTwist', 'palmSkirt', 'palmFruit', 'palmShade', 'palmSnow'] },
    { title: 'Leaflets', fields: ['palmRibs', 'palmSplits', 'palmTint', 'palmDry', 'palmLight'] },
    { title: 'Still air', fields: ['palmSway', 'palmTempo'] },
  ],
}

import { foundry, foundryRecipes } from '../sim/foundry'
import type { ParameterBankSpec } from './parameter-bank'

export const foundryBank: ParameterBankSpec = {
  title: 'foundry',
  help: 'Arrange the quays independently of the skyline. Drain outlets use the current scene liquid. Raise the floating foundations above a moving cloud sea.',
  recipes: foundryRecipes,
  base: foundry.defaults,
  fields: ['cityTowers', 'cityWorks', 'citySigns', 'outfallCount', 'barrelCount', 'cityLift', 'cityClouds'],
  groups: [
    {
      title: 'Skyline & canals',
      open: true,
      fields: [
        'citySeed',
        'cityHeight',
        'citySpread',
        'citySetback',
        'cityChannel',
        'cityPipes',
        'outfallWidth',
        'outfallHeight',
        'outfallFlow',
        'cityBridge',
        'cityTraffic',
        'cityMotion',
      ],
    },
    {
      title: 'Neon & windows',
      fields: [
        'neonHue',
        'neonAccent',
        'neonPower',
        'neonDrift',
        'citySpill',
        'cityWindows',
        'cityWindowPower',
        'cityBeacon',
      ],
    },
    {
      title: 'Burning drums',
      fields: [
        'barrelScale',
        'barrelX',
        'barrelSpread',
        'barrelZ',
        'barrelSpacing',
        'barrelDeck',
        'barrelFlame',
        'barrelPower',
        'barrelHeat',
        'barrelSmoke',
        'barrelSway',
        'barrelSparks',
      ],
    },
    {
      title: 'Sky city & weathering',
      fields: [
        'cityCloudHeight',
        'cityCloudSize',
        'cityCloudSpeed',
        'cityFog',
        'cityFogHue',
        'cityRust',
        'cityWeathering',
        'cityGrime',
        'cityPuddles',
      ],
    },
  ],
}

import { syrup, syrupRecipes } from '../../../simulation/water/liquids/syrup'

// Keep the established one-material syrup recalls. The five calibrated
// properties of A are included so a dial edit clears the preset name.
export const syrupBank = {
  recipes: syrupRecipes,
  base: { ...syrup.defaults, liquidMix: 0, mixDoseC: 0, mixDoseD: 0 },
  fields: ['temperature', 'syrupHeat', 'syrupResistance', 'syrupPull', 'syrupWidth'],
  groups: [
    { title: 'Landing', fields: ['syrupCreep', 'syrupBead', 'syrupFold', 'syrupCoils', 'syrupRise'] },
    { title: 'Light & trapped air', fields: [
      'syrupTransmission', 'syrupGloss', 'syrupLight', 'syrupAir', 'syrupBubble', 'syrupScatter', 'syrupPearls', 'syrupLens',
    ] },
    { title: 'Splash & shared controls', fields: [
      'syrupSpray', 'viscosity', 'fluidity', 'ior', 'absorption', 'fallThickness', 'crestRefract', 'crestClarity',
    ] },
  ],
} as const

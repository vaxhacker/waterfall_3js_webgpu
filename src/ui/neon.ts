import { neon, neonRecipes } from '@waterfallsim/studio/scene/neon'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const neonBank: ParameterBankSpec = {
  title: 'neon contours',
  instant: true,
  help: 'Light the mountain skyline, banks, falling water or pool separately. The preset only changes these contours. Natural surfaces clears them.',
  recipes: neonRecipes,
  base: neon.defaults,
  fields: ['neonRidge', 'neonStone', 'neonFall', 'neonPool', 'neonSun'],
  groups: [
    { title: 'Ink & glow', fields: ['neonGain', 'neonWidth', 'neonGlow', 'neonShade', 'neonSpacing'] },
    { title: 'Streamlines', fields: ['neonStreams', 'neonTrace', 'neonCross', 'neonJet', 'neonTail'] },
    {
      title: 'Horizon',
      fields: ['neonAltitude', 'neonTeeth', 'neonRows', 'neonTravel', 'neonLow', 'neonPeak'],
    },
    { title: 'Palm outlines', fields: ['neonPalm', 'neonPalmHue', 'neonPalmRibs', 'neonPalmWidth'] },
    { title: 'Sunset', fields: ['neonRadius', 'neonCuts', 'neonSunHue'] },
  ],
}

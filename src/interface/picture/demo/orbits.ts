import { orbitBase } from '../../../simulation/picture/demo/post-programs'
import { orbitRecipes } from '../../../simulation/picture/demo/orbits'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

export const orbitBank: ParameterBankSpec = {
  title: 'fractal orbit',
  help: 'Raise Julia mix to start. The map works with Demo effect off. Slow modulation of the imaginary part can split a spiral into islands.',
  recipes: orbitRecipes,
  base: orbitBase,
  fields: ['julia', 'juliaX', 'juliaY', 'juliaZoom', 'orbitPlane'],
  groups: [
    { title: 'Orbit equation', fields: ['orbitFold', 'orbitConjugate', 'orbitCubic', 'orbitBudget'] },
    { title: 'Frame the orbit', fields: ['orbitX', 'orbitY', 'orbitZoom', 'orbitTurn', 'detailDrift'] },
    {
      title: 'Trap, light & lens',
      fields: ['orbitTrap', 'orbitWidth', 'orbitBands', 'orbitHue', 'orbitLight', 'orbitHold', 'orbitLens'],
    },
  ],
}

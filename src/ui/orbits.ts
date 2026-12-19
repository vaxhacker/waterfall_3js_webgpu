import { orbits, orbitRecipes } from '../sim/orbits'
import type { ParameterBankSpec } from './parameter-bank'

export const orbitBank: ParameterBankSpec = {
  title: 'fractal orbit',
  help: 'Raise Julia mix to start. The map works with Demo effect off. Slow modulation of the imaginary part can split a spiral into islands.',
  recipes: orbitRecipes,
  base: { ...orbits.defaults, julia: 0, juliaX: -0.745, juliaY: 0.113, juliaZoom: 1 },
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

import { machineRecipes, machines } from '../sim/machines'
import type { ParameterBankSpec } from './parameter-bank'
export const machineBank: ParameterBankSpec = {
  title: 'machine garden',
  recipes: machineRecipes,
  base: machines.defaults,
  help: 'Add a vault, resonator or workshop to the pool. Use Replace natural banks to build a new spillway behind the machines.',
  fields: ['machineWidth', 'machineZ', 'machineCut'],
  groups: [
    {
      title: 'Bone & tendon',
      fields: [
        'machineRibs',
        'machineHeight',
        'machineJoints',
        'machineSweep',
        'machinePods',
        'machineScale',
        'machineIris',
      ],
      open: true,
    },
    {
      title: 'Salvage yard',
      fields: [
        'machineArms',
        'machineReach',
        'machineLift',
        'machineGrip',
        'machineBays',
        'machineHoist',
        'machineCrew',
      ],
      open: true,
    },
    { title: 'Metal & oil', fields: ['machinePaintHue', 'machinePatina', 'machineOil', 'machineFlutes'] },
    { title: 'Inspection lamps', fields: ['machineLightHue', 'machineGlow', 'machineSpill', 'machinePulse'] },
  ],
}

import { machineRecipes, machines } from '../../../simulation/buildings/machines/machines'
import type { ParameterBankSpec } from '../../settings/parameter-bank'
export const machineBank: ParameterBankSpec = {
  title: 'machine garden',
  recipes: machineRecipes,
  base: machines.defaults,
  help: 'Add a vault, pump lab, salvage robot or shipyard to the pool. Use Replace natural banks to build a new spillway behind the machines.',
  fields: ['machineWidth', 'machineZ', 'machineCut'],
  groups: [
    {
      title: 'Bone & tendon',
      fields: [
        'machineRibs',
        'machineHeight',
        'machineJoints',
        'machineSweep',
        'machineRibStep',
        'machineNerves',
        'machinePods',
        'machineScale',
        'machineIris',
        'machineArmor',
      ],
      open: true,
    },
    {
      title: 'Power station',
      fields: ['machinePylons', 'machineLab', 'machineCables'],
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
    {
      title: 'Salvage crew',
      fields: ['machineRobot', 'machineRobotZ', 'machineWeld', 'machineCycle'],
      open: true,
    },
    {
      title: 'Dry dock',
      fields: ['machineHull', 'machineBreach', 'machineCranes'],
    },
    { title: 'Metal & oil', fields: ['machinePaintHue', 'machinePatina', 'machineOil', 'machineFlutes'] },
    { title: 'Inspection lamps', fields: ['machineLightHue', 'machineGlow', 'machineSpill', 'machinePulse'] },
  ],
}

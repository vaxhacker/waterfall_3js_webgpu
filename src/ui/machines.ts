import { machineRecipes, machines } from '@waterfallsim/studio/scene/machines'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
export const machineBank: ParameterBankSpec = {
  title: 'machine garden',
  recipes: machineRecipes,
  base: machines.defaults,
  help: 'Add a vault, pump lab or shipyard to the pool. Use Replace natural banks to build a new spillway behind the machines.',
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
      title: 'Welding',
      fields: ['machineWeld', 'machineCycle'],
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

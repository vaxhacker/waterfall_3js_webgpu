import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const poppyBank: ParameterBankSpec = {
  title: 'poppies',
  fields: [
    'poppies', 'poppyKind', 'poppyOther', 'poppyShare', 'poppySide', 'poppyHeight', 'poppySize', 'poppyStage', 'poppyAges',
  ],
  groups: [
    { title: 'Petals', fields: ['poppyCrumple', 'poppyFringe', 'poppyGlow', 'poppySatin'] },
    { title: 'Pods', fields: ['poppyWax', 'poppyDew', 'poppyCuts', 'poppyCutShare', 'poppyBeads'] },
    { title: 'Poppy movement', fields: ['poppySway', 'poppyNod'] },
  ],
}

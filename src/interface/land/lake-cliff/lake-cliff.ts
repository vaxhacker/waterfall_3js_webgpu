import { lakeCliff } from '../../../simulation/land/lake-cliff/lake-cliff'
import type { ParameterBankSpec } from '../../settings/parameter-bank'

export const lakeCliffBank = {
  title: 'Lake cliff',
  help: 'Stand a sandstone cliff in open water.',
  base: { ...lakeCliff.defaults, region: 'Lake cliff' },
  recipes: [
    { name: 'Headland', description: 'A bulging slope that bends away on one side to open lake.', patch: {} },
    {
      name: 'Sheer wall',
      description: 'An upright cliff with dark stripes and one long shoreline.',
      patch: { cliffBelly: 4, cliffShore: -18, cliffSeeps: 78, cliffCaves: 70 },
    },
    {
      name: 'Bowl',
      description: 'A hollow under a wide gray cap. The falls drop clear of the rock.',
      patch: { cliffBelly: -80, cliffShore: 45, cliffCap: 0.95, cliffSeeps: 42, cliffCaves: 15 },
    },
    {
      name: 'Corner',
      description: 'High walls on both sides, with the falls where they meet.',
      patch: { cliffBelly: -12, cliffShore: 90, cliffLedges: 66, cliffCaves: 25 },
    },
  ],
  fields: ['cliffBelly', 'cliffShore', 'cliffCap', 'cliffLedges', 'cliffSeeps', 'cliffCaves', 'cliffTrees', 'cliffShallows'],
} as const satisfies ParameterBankSpec

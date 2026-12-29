import { coast, lakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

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

export const coastBank = {
  title: 'Beach & ocean',
  help: 'Choose a coast and press Apply to expose the Lake cliff landscape and turn off Hard floor. Set Beach width to zero for open water or Ocean swell to zero for a sheltered beach.',
  base: {
    ...coast.defaults, region: 'Lake cliff', hardFloor: false,
    hallBypass: true, resortEnabled: false, cityBasin: 0, citySluice: 0, machineCut: 0,
  },
  recipes: [
    {
      name: 'Sandy beach',
      description: 'A broad strand with a gentle wash on both sides of the falls.',
      patch: { beachWidth: 6.8, oceanSwell: 0.13, cliffShallows: 9, cliffBelly: 12, cliffShore: 12 },
    },
    {
      name: 'Open ocean',
      description: 'Waves reach the rock below a headland with deep water beside it.',
      patch: { oceanSwell: 0.32, cliffShallows: 1.2, cliffBelly: -58, cliffShore: -82 },
    },
    {
      name: 'Surf cove',
      description: 'A curving beach with white crests breaking in the shallows.',
      patch: { beachWidth: 4.8, oceanSwell: 0.29, cliffShallows: 7, cliffBelly: -18, cliffShore: 56 },
    },
    {
      name: 'Still beach',
      description: 'A wide sweep of sand with only the original pool ripples.',
      patch: { beachWidth: 8.4, cliffShallows: 12, cliffBelly: -12, cliffShore: -24 },
    },
  ],
  fields: ['beachWidth', 'oceanSwell'],
} as const satisfies ParameterBankSpec

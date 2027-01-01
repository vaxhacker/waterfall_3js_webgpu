import { cliffSurface, coast, lakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'

export const lakeCliffBank = {
  title: 'Lake cliff',
  help: 'Choose a shoreline and press Apply. Shape the sandstone, then add grain, mineral stripes and lichen.',
  base: { ...lakeCliff.defaults, ...cliffSurface.defaults, region: 'Lake cliff' },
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
    {
      name: 'Split headland',
      description: 'Bare blocks jut out above deep water. Waves have hollowed out the foot of the cliff.',
      patch: {
        cliffBelly: 12, cliffShore: -77, cliffCap: 1.1, cliffLedges: 81, cliffCaves: 79,
        cliffTrees: 8, cliffShallows: 0.6, cliffSeeps: 18, cliffFracture: 95, cliffGrain: 92, cliffLichen: 3,
      },
    },
    {
      name: 'Lichen cove',
      description: 'Lichen spreads over broad ledges around a sheltered inlet.',
      patch: {
        cliffBelly: 32, cliffShore: 75, cliffCap: 0.36, cliffLedges: 72, cliffCaves: 12,
        cliffTrees: 91, cliffShallows: 8, cliffSeeps: 24, cliffFracture: 38, cliffGrain: 74, cliffLichen: 94,
      },
    },
    {
      name: 'Mineral ribbons',
      description: 'Long streaks of iron and manganese run down a smooth, overhanging wall.',
      patch: {
        cliffBelly: -48, cliffShore: 18, cliffCap: 0.72, cliffLedges: 16, cliffCaves: 32,
        cliffTrees: 34, cliffShallows: 2, cliffSeeps: 98, cliffFracture: 9, cliffGrain: 32, cliffLichen: 6,
      },
    },
  ],
  fields: [
    'cliffBelly', 'cliffShore', 'cliffCap', 'cliffLedges', 'cliffSeeps', 'cliffCaves', 'cliffTrees', 'cliffShallows',
    'cliffFracture', 'cliffGrain', 'cliffLichen',
  ],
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

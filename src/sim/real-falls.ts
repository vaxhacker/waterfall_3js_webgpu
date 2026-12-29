import { fallsParted } from '@waterfallsim/studio/scene/designer'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { surgesArePlain } from '@waterfallsim/studio/scene/surge-kinds'

/** Every amount starts at zero, so a scene keeps its present look until one is raised. */
export const realFalls = defineDials({
  realLight: [0, 'White water', 0, 1, .01, '×',
    'Light the falls as thick water full of air. Heavy streams turn white, folds get a sunny and a shaded side, and thin water shows the rock behind. Leave it at zero for glassy close-ups.'],
  realAir: [1, 'Trapped air', .1, 4, .01, '×',
    'Set how much air whitens the water. Less air leaves a clear, darker sheet. More turns it solid white. Needs White water.'],
  realShade: [1, 'Fold shading', 0, 2, .01, '×',
    'Set the difference between the sunny and the shaded side of each fold. Needs White water.'],
  realCoarsen: [0, 'Strand growth', 0, 2, .01, '×',
    'Give tall falls broader strands. Falls of a few metres keep fine ones, so raise the height first.'],
  realGaps: [0, 'Open columns', 0, 1, .01, '×',
    'Part the falls into uneven columns with darker water or rock between them. Works best on tall, wide falls.'],
  realClumps: [0, 'Falling clumps', 0, 1, .01, '×',
    'Gather the water into ragged clumps that fall with it. Falls of a few metres have none, so raise the height first.'],
  realClumpSize: [1, 'Clump size', .3, 3, .01, '×',
    'Make the falling clumps smaller or larger. Easiest to see close up.'],
  realSurges: [0, 'Surges', 0, 1, .01, '×',
    'Send heavy surges over the lip now and then. They come down stacked over each other, each with a crisp, ragged lower edge. Falls of a few metres have none, so raise the height first.'],
  surgeSize: [1, 'Surge size', .5, 2, .01, '×',
    'Make each surge wider and deeper, or break them into smaller ones. Needs Surges.'],
  surgeRate: [1, 'Surge pace', .25, 3, .01, '×',
    'Set how often a surge comes over the lip. Slow leaves room between them. Fast piles them up. Needs Surges.'],
  realFootLine: [0, 'Landing line', 0, 1, .01, '×',
    'Draw a thin, broken white line where the falls meet the pool, with darker water in front. Best on small falls. Try half when the camera is close.'],
  realHeight: [LIP, 'Height to suggest', LIP, 500, .1, 'm',
    'Make the falls behave like taller ones. Tall falls gather into clumps and throw a higher plume of mist, which hides the landing line. The rocks stay the same size.'],
  realPlume: [0, 'Rising plume', 0, 2, .01, '×',
    'Lift a widening column of mist from the landing. Taller falls lift it higher.'],
  realVeil: [0, 'Shed mist', 0, 2, .01, '×',
    'Let mist peel off the lower falls as well as rise from the pool.'],
  realPuffs: [.6, 'Mist puffs', 0, 1, .01, '×',
    'Send the mist up in uneven bursts along the landing. At zero it rises steadily.'],
  realGlow: [0, 'Drop glow', 0, 1, .01, '×',
    'Light spray and mist the way real drops scatter. They glow when you look toward the sun and fade from the side.'],
  realPace: [0, 'True fall time', 0, 1, .01, '×',
    'Let the water take as long as it would from the height to suggest. A fall of 60 m takes three times as long as one of 6. Spray and floating things keep their speed. Heavy white water never falls so fast that it flickers.'],
})
export const realFallsSettings = settingGroup({ lock: 'Falls & river', dials: realFalls, rolls: true })

/** The falls shader a scene needs. Each leaves out the settings it does not
 * carry, so that they cost nothing. Falls that come down as separate jets take
 * the one with all kinds, because only that keeps surges out of the gaps. */
export type FallsLook = '' | 'Real' | 'Surge' | 'Kinds'

export function fallsLook(s: Settings): FallsLook {
  if (s.realSurges > 0 && s.realHeight > LIP) return surgesArePlain(s) && !fallsParted(s) ? 'Surge' : 'Kinds'
  return s.realFootLine > 0 || s.realLight > 0 || s.realCoarsen > 0 || s.realGaps > 0 || s.realClumps > 0
    ? 'Real' : ''
}

export function realFallsUniforms(s: Settings) {
  return [
    s.realFootLine, s.realHeight, s.realVeil, s.realPlume,
    s.realPuffs, s.realGlow, 0, 0,
    s.realLight, s.realAir, s.realShade, s.realCoarsen,
    s.realGaps, s.realClumps, s.realClumpSize, s.realSurges,
  ] as const
}

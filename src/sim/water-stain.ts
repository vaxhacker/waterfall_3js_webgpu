/**
 * Color that the water itself carries, from bogs and from clay, and what it
 * does to the look of each liquid.
 */
import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { hasLakeCliff } from '@waterfallsim/studio/scene/coastal-water'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { liquids, type Liquid } from '@waterfallsim/studio/scene/liquids'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Color that the water itself carries. Both amounts start at zero, so a scene keeps its present look until one is raised. */
export const waterStain = defineDials({
  stainTannin: [0, 'Tannin', 0, 1, .01, '×',
    'Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it.'],
  stainSilt: [0, 'Silt', 0, 1, .01, '×',
    'Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water.'],
  stainClay: [.5, 'Clay color', 0, 1, .01, '',
    'Go from gray through yellow to red clay. Needs Silt.'],
  stainStreaks: [.5, 'Clear streaks', 0, 1, .01, '×',
    'Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt.'],
})
export const stainSettings = settingGroup({ lock: 'Falls & river', dials: waterStain })

type Rgb = readonly [red: number, green: number, blue: number]
const map = (f: (channel: 0 | 1 | 2) => number): Rgb => [f(0), f(1), f(2)]

// Dissolved plant matter takes out light by exp(−.013 λ) with λ in nm: here at
// 625, 540 and 450 nm, against the blue band. Bog rivers have .012 to .018.
const tannin: Rgb = [.1, .31, 1]
/** Blue light taken out per metre with Tannin at 1. Strong tea has about 30. */
const strongest = 26
/** Light that clay turns back per metre with Silt at 1. */
const thickest = 14
/** What a deep, muddy river of gray, yellow and red clay returns of white light. */
const clays: readonly Rgb[] = [[.44, .43, .39], [.6, .42, .19], [.5, .22, .1]]

function clay(at: number): Rgb {
  const first = clays[at < .5 ? 0 : 1]!, second = clays[at < .5 ? 1 : 2]!, mix = at < .5 ? 2 * at : 2 * at - 1
  return map((i) => first[i] + mix * (second[i] - first[i]))
}

export const stainActive = (s: Settings) => (s.stainTannin > 0 || s.stainSilt > 0) && shareOf(s, 'Water') > 0

/** The stain per metre of the poured liquid: light taken out of each band and
 * light turned back. Another liquid in the mix dilutes it. */
export function stainOf(s: Settings) {
  const water = s.stainTannin > 0 || s.stainSilt > 0 ? shareOf(s, 'Water') : 0
  const scatter = thickest * s.stainSilt ** 2 * water
  const color = clay(s.stainClay)
  // Kubelka and Munk: a deep layer returns R when it takes out (1 − R)² / 2R of what it turns back.
  const absorb = map((i) => strongest * s.stainTannin ** 2 * water * tannin[i] + scatter * (1 - color[i]) ** 2 / (2 * color[i]))
  // The look of clean water gives way over the first tenth of either slider.
  const share = Math.min(1, 10 * Math.max(s.stainTannin, s.stainSilt)) * water
  return { water, absorb, scatter, share }
}

const gorgeWater: Rgb = [.012, .02, .016]
/** A liquid's pigment. That of stained water is the light left after a hand's
 * breadth of it, the color of water with some air in it. */
export function liquidTint(s: Settings, liquid: Liquid): Rgb {
  if (liquid !== 'Water') return liquids[liquid].tint
  // Little light gets down between the walls of a gorge, so its pool is nearly black.
  const clean = hasGorge(s) ? gorgeWater : liquids[liquid].tint
  const { water, absorb, share } = stainOf(s)
  return water ? map((i) => clean[i] + share / water * (Math.exp(-.12 * absorb[i] / water) - clean[i])) : clean
}

/** How much of the stain the water at the foot keeps. An open lake keeps its
 * own color. A cliff that closes into a cove holds the color of its stream. */
function stainKept(s: Settings) {
  if (!hasLakeCliff(s)) return 1
  const t = Math.min(1, Math.max(0, (s.cliffShore - 20) / 40))
  return t * t * (3 - 2 * t)
}

export function stainUniforms(s: Settings) {
  const { water, absorb, scatter, share } = stainOf(s)
  return [...absorb, scatter, water, s.stainStreaks, share, water && stainKept(s)]
}

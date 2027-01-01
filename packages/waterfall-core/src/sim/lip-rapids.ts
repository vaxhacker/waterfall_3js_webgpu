import { channelZ, lipRun } from '@waterfallsim/studio/scene/channel'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { readLipPlan, type LipRock } from '@waterfallsim/studio/scene/lip-plan'
import { crestReach, riverSection, shaped, shift } from '@waterfallsim/studio/scene/river-line'
import type { RockShape } from '@waterfallsim/studio/scene/rock-shapes'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const lipSettings = settingGroup({
  lock: 'Falls & river',
  words: 'rapids boulders crest brink whitewater foam',
  dials: defineDials({
    lipRocks: [0, 'Lip rocks', 0, 100, 1, '%',
      'Raise rocks through the current just before the drop. The flow splits around them and carries foam over the lip. Zero clears the channel.'],
  }),
})

/** Only a natural run or an upstream channel has a bed for the rocks. */
export function lipBlocked(s: Settings) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return 'No gorge'
  if (s.region === 'Power station' || s.cityBasin || s.citySluice) return 'Built channel'
  return s.riverEnabled || lipRun(s) ? '' : 'No open lip'
}

// The cut and depth of each slot stay with it through changes of layout.
// The long wedge and the shorter block stand proud of the lower debris.
const cuts: readonly [RockShape, number, number][] = [
  ['low Wedge', .36, .45], ['low Block', .28, .23], ['low Block', .4, .33],
  ['low Round', .24, .19], ['low Tooth', .3, .25], ['low Wedge', .36, .29],
]

/** The direct feed follows runSection and siteCrest in channel.wgsl.
 * Use the bed grade, never the travelling height of the water. */
function station(s: Settings, d: number, u: number) {
  const span = s.riverEnabled ? Math.min(5, s.riverLength) : 5
  const bend = (lane: number) => shift(s, d, lane, span)
  const extra = (bend(u + .01) - bend(u - .01)) / .02
  if (s.riverEnabled) {
    const { x: center, y, half } = riverSection(s, d)
    const x = center + 2 * half * u + bend(u)
    return { x, y, z: channelZ(s, x, d), width: 2 * half + extra }
  }
  // In a built channel the editor can show the dormant plan on the standard run.
  const back = d / (lipRun(s) || 3.3)
  const taper = back * back * (3 - 2 * back)
  const width = 3.9 * s.lip - Math.min(2.73 * s.lip, 3.4) * taper
  const fade = 1 - (d / 5) ** 2 * (3 - 2 * d / 5)
  const x = -.72 - 1.2 * back * back + width * u + bend(u)
  const z = -3.26 - d + (shaped(s) ? crestReach(s, u) * fade : 0)
  return { x, y: 6.48 + .1 * d + .095 * d * d, z, width: width + extra }
}

/** A slot remains selectable even when its crown is under water. */
export function lipSite(s: Settings, rock: LipRock, i: number) {
  const [shape, depth, height] = cuts[i]!
  const u = rock.across / 1000, d = rock.back / 100
  const { x, y, z, width } = station(s, d, u)
  const amount = s.lipRocks * rock.height / 10000
  const spread = Math.sqrt(Math.min(1, amount))
  const scale = Math.min(1.24, Math.sqrt(width / 4.3))
  const wide = Math.min(.94, rock.width / 1000 * width) * spread
  const deep = depth * scale * spread
  const top = height * scale * amount - .13 * (1 - amount)
  return { slot: i, x, y, z, wide, deep, top, shape, yaw: rock.yaw, u, d, lane: wide / width }
}
export type LipSite = ReturnType<typeof lipSite>

/** The mesh, the standing wave and the Designer use the same footprint. */
export function lipSites(s: Settings) {
  if (!s.lipRocks || lipBlocked(s)) return []
  return readLipPlan(s.lipPlan).flatMap((rock, i) => rock.height ? [lipSite(s, rock, i)] : [])
}

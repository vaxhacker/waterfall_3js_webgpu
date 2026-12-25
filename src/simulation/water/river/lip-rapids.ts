import { channelZ, lipRun } from './channel'
import { defineDials } from '../../settings/dials'
import { crestReach, riverSection, shaped, shift } from './river-line'
import type { RockShape } from '../../land/rocks/rock-shapes'
import { settingGroup } from '../../settings/setting-group'
import type { Settings } from '../../settings/settings'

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

// Across the channel from -.5 to .5, metres back from the bend, half width
// in lanes, half length and exposed crown in metres. Keep the two shoulders
// unequal and a clear chute between them. The smaller stones sit in their lee.
const sites: readonly [number, number, number, number, number, RockShape, number][] = [
  [-.235, .16, .088, .39, .45, 'low Wedge', 157],
  [-.341, .38, .057, .26, .19, 'low Dome', 36],
  [ .197, .49, .081, .38, .32, 'low Block', 19],
  [ .286, .08, .048, .24, .17, 'low Round', 124],
  [-.026, .98, .056, .29, .23, 'low Tooth', 59],
  [ .353, 1.37, .069, .37, .29, 'low Wedge', 78],
]
export const lipStoneCount = sites.length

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
  const back = d / lipRun(s)
  const taper = back * back * (3 - 2 * back)
  const width = 3.9 * s.lip - Math.min(2.73 * s.lip, 3.4) * taper
  const fade = 1 - (d / 5) ** 2 * (3 - 2 * d / 5)
  const x = -.72 - 1.2 * back * back + width * u + bend(u)
  const z = -3.26 - d + (shaped(s) ? crestReach(s, u) * fade : 0)
  return { x, y: 6.48 + .1 * d + .095 * d * d, z, width: width + extra }
}

/** One footprint for the stone, the standing wave and the Designer. The
 * outer rocks emerge last. A narrow fall gets smaller stones, not a dam. */
export function lipSites(s: Settings) {
  if (!s.lipRocks || lipBlocked(s)) return []
  const amount = s.lipRocks / 100
  const spread = Math.sqrt(amount)
  return sites.map(([u, d, lane, depth, height, shape, yaw]) => {
    const { x, y, z, width } = station(s, d, u)
    const scale = Math.min(1.24, Math.sqrt(width / 4.3))
    const wide = Math.min(.62, lane * width) * spread
    const deep = depth * scale * spread
    const top = height * scale * amount - .13 * (1 - amount)
    return { x, y, z, wide, deep, top, shape, yaw, u, d, lane: wide / width }
  })
}
export type LipSite = ReturnType<typeof lipSites>[number]

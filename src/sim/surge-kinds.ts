import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import { airTime, clockSpeed, LIP } from '@waterfallsim/studio/scene/nappe'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** What a heavy push of water looks like on its way down. The first is the
 * look of Skógafoss, and the one a scene has unless it says otherwise. The
 * place in the list is the number the shader knows a kind by. */
export const surgeKinds = ['Tongues', 'Rockets', 'Billows', 'Rolls', 'Tears', 'Smoke', 'Beads'] as const
export type SurgeKind = (typeof surgeKinds)[number]

/** They bend whatever kind is chosen. At their defaults it comes as it is. */
export const surgeShape = defineDials({
  surgeWidth: [1, 'Surge width', .3, 4, .01, '×',
    'Make surges narrower or wider without making them longer. Narrow gives thin spears. Wide lets the whole lip come down as one curtain. Needs Surges.'],
  surgeEdge: [1, 'Surge edge', 0, 2, .01, '×',
    'Set the lower edge of each surge. At zero it is smooth and level. Higher values tear it into long points. Needs Surges.'],
  surgeTail: [1, 'Surge tail', .3, 3, .01, '×',
    'Set how far the water trails above each surge. Needs Surges.'],
  surgeBetween: [1, 'Water between', 0, 2, .01, '×',
    'Set how much water falls between the surges. At zero only the surges are left, with bare rock behind them. At two the whole curtain stays. Needs Surges.'],
  surgeBreak: [0, 'Break-up', 0, 1, .01, '×',
    'Let surges come apart on the way down. At one they turn to drifting dust before they land. Needs Surges.'],
  surgeSway: [0, 'Sway', 0, 1, .01, '×',
    'Bend the whole stream from side to side as it falls. Clearest on narrow falls. Needs Surges.'],
})
export const surgeSettings = settingGroup({
  lock: 'Falls & river',
  dials: surgeShape,
  choices: {
    surgeKind: ['Tongues', 'Kind of surge', surgeKinds, 'Choose what the surges look like. Tongues are torn and pointed, as at Skógafoss. Needs Surges.'],
  },
  words: 'stacked surges pushes waterfall falls curtain comet cauliflower weir nappe roll waves glass sheet mist dust',
})
export const surgeChoices = surgeSettings.starts

/** Two sizes of push: flights between them, lanes per metre of lip, points
 * per metre of edge and how far the sides hang back, in spacings. */
type Size = readonly [spacing: number, lanes: number, points: number, deep: number]
interface Look {
  small: Size
  large: Size
  /** Least heavy water that makes a small and a large one. Lower gives more. */
  least: readonly [number, number]
  /** 0 for a V, 1 for a round front, then the size of its points and its teeth. */
  front: readonly [round: number, points: number, teeth: number]
  /** Spacings a trail lasts in the middle, and how much shorter it is at the sides. */
  tail: readonly [number, number]
  /** Softness of a front, in flights. */
  soft?: number
  /** Age at which the first ones gather and at which the last are gone, then
   * the ages between which all of it fades in. In flights. */
  life: readonly [first: number, last: number, from: number, to: number]
  /** Share of the water between them that stays. */
  between: number
  /** How far Surge width goes. Strings that are too wide look like bones. */
  spread?: number
  /** 0 falls freely, 1 slides down at a steady speed. */
  slide?: number
  /** How far it comes apart by itself. */
  dust?: number
  /** Least time a push takes from lip to pool, on screen. Without one it always
   * falls with the water. More than about three clear fronts a second past one
   * spot flicker. */
  seconds?: number
  /** Metres a second it soon settles at in a true fall time. Upper Yosemite's
   * rockets fall at 23 to 30 nearly all the way, where free fall gives 85. */
  steady?: number
  /** Fronts that pass one spot halfway down while the water falls once, at Surge pace 1. */
  fronts: number
}
const tongues: Look = {
  small: [.06, 2.6, 23, .65], large: [.14, .95, 15, .85], least: [.1, 0], front: [0, .5, .2], tail: [1.15, .4],
  life: [.31, 9, .22, .62], between: 1, fronts: 6.6,
}
export const surgeLooks: Record<SurgeKind, Look> = {
  Tongues: tongues,
  Rockets: {
    small: [.13, 5.2, 34, .8], large: [.27, 2.7, 26, .8], least: [-.12, -.22], front: [0, .16, .12], tail: [2.6, 2.4],
    life: [.06, 1, .08, .3], between: .25, slide: .85, seconds: 4.2, steady: 25, fronts: 5.2,
  },
  Billows: {
    small: [.12, 1.7, 6, .42], large: [.25, .85, 4, .46], least: [-.45, -.5], front: [1, .32, .04], tail: [1.5, .2],
    life: [-.2, 9, .04, .22], between: 1, soft: .02, seconds: 3.6, fronts: 15.4,
  },
  Rolls: {
    small: [.08, 2.2, 7, .45], large: [.17, 1.1, 6, .45], least: [-.35, -.35], front: [1, .2, .08], tail: [1.5, .2],
    life: [.02, 9, .04, .2], between: .4, slide: 1, seconds: 4.6, fronts: 17.8,
  },
  Tears: { ...tongues, small: [1 / 24, 11, 3, 1], large: [.25, .9, 3, 1], tail: [1, 0], life: [.04, 9, .02, .12], between: .55, spread: .5, seconds: 3.6, fronts: 24 },
  Smoke: {
    soft: .035, small: [.12, 2.2, 7, .9], large: [.24, 1.1, 5, 1], least: [-.05, -.15], front: [.3, .4, .15], tail: [2, 1.2],
    life: [.1, 1.05, .08, .35], between: .3, slide: .35, dust: .7, seconds: 4.6, fronts: 3.5,
  },
  Beads: { ...tongues, small: [.035, 8, 3, .4], large: [.07, 1.3, 3, .4], tail: [1, 0], life: [.05, 9, .02, .14], between: .12, spread: .5, seconds: 3.6, fronts: 28.6 },
}

/** Seconds a push takes from lip to pool, on the clock of the falls. Slower water
 * takes it along. */
export function surgeSeconds(s: Settings) {
  const { seconds = 0, steady } = surgeLooks[s.surgeKind]
  return Math.max(airTime(s), seconds * clockSpeed(s), steady ? s.realPace * s.realHeight / steady : 0)
}

/** The fastest Surge pace that does not flicker. No more than three clear fronts
 * a second may pass one spot on screen. Tongues fall with the water, so in fast
 * water only a slow pace is calm, slower than the slider goes where it is thin
 * as well. The other kinds take a time of their own. Their fronts hide each
 * other or stay faint, which measured calm to the end of the slider. */
export function calmPace(s: Settings) {
  const { seconds, fronts } = surgeLooks[s.surgeKind]
  return seconds ? 3 : Math.min(3, 3 * airTime(s) / clockSpeed(s) / fronts)
}

const { log, exp, sqrt, abs, min, max } = Math
/** Percent of the worst part of the picture that may flicker. More than 25 is
 * too much. Pace, Repeat and little water between add to it, most in billows. */
const calm = { Billows: log(15), Tears: log(19) }
const [, shortest, longest] = surgeShape.controls.surgeTail
/** The nearest tail that does not flicker. Long tails of billows lie over each
 * other, and tears with a short one come and go all at once. Where no tail of
 * billows is short enough, their size stops too. Fitted to 55 and 26 measured
 * scenes on the phone shape. Pushes among billows flicker sooner where the
 * falls between them are bare, so there the tail is shorter. The other kinds
 * are calm with every tail. */
export function calmShape(s: Settings): Pick<Settings, 'surgeTail' | 'surgeSize'> {
  const { surgeSize, surgeTail } = s, size = log(surgeSize), low = log(s.realHeight / 60)
  if (s.surgeKind === 'Billows') {
    const rest = 2.678 + .221 * (s.surgeEdge - 1) + .207 * abs(log(s.surgeWidth)) - (low < 0 ? .39 : .304) * low
    const most = (.6 + .4 * min(1, s.surgeBetween)) * exp((calm.Billows - rest - .529 * size) / (.684 - .41 * size))
    if (most >= shortest) return { surgeTail: min(surgeTail, most), surgeSize }
    const largest = exp((calm.Billows - rest - .684 * log(shortest)) / (.529 - .41 * log(shortest)))
    return { surgeTail: shortest, surgeSize: min(surgeSize, largest) }
  }
  if (s.surgeKind === 'Tears') {
    const least = exp((2.121 + .731 * log(surgeSize * sqrt(s.surgeWidth)) - (low < 0 ? .38 : .256) * low - calm.Tears) / .799)
    return { surgeTail: max(surgeTail, min(longest, least)), surgeSize }
  }
  return { surgeTail, surgeSize }
}

/** What the falls show of these sliders, wherever a scene got its values: the
 * nearest ones that do not flicker. The scene keeps what was asked for. */
export const calmSurges = (s: Settings) => ({ surgeRate: min(s.surgeRate, calmPace(s)), ...calmShape(s) })

const dials = Object.keys(surgeShape.defaults) as (keyof typeof surgeShape.defaults)[]
/** Whether a scene has the surges it had before there were kinds. */
export const surgesArePlain = (s: Settings) => s.surgeKind === surgeChoices.surgeKind && dials.every((key) => s[key] === surgeShape.defaults[key])
/** The same scene with those surges. Its falls show them while the shader for another kind is compiled.
 * The settings of a frame are a view of the scene, and a spread would lose what the view inherits. */
export const plainSurges = (s: Settings): Settings => surgesArePlain(s) ? s : Object.assign(Object.create(s) as Settings, surgeChoices, surgeShape.defaults)
/** The chosen kind with the sliders applied, as surge.wgsl reads it. */
export function surgeLook(s: Settings, tail = s.surgeTail) {
  const kind = surgeLooks[s.surgeKind]
  const { surgeWidth: width, surgeEdge: edge } = s
  const { dust = 0 } = kind
  const size = ([spacing, lanes, points, deep]: Size) => [spacing, lanes / width ** (kind.spread ?? 1), points, deep * edge]
  const between = kind.between * Math.min(1, s.surgeBetween) + (1 - kind.between) * Math.max(0, s.surgeBetween - 1)
  return [
    surgeKinds.indexOf(s.surgeKind), between, dust + (1 - dust) * s.surgeBreak,
    s.realHeight > LIP ? s.surgeSway * Math.min(1, 4 * s.realSurges) : 0,
    ...size(kind.small),
    ...size(kind.large),
    kind.front[0], kind.front[1] * edge, kind.front[2] * edge, kind.slide ?? 0,
    kind.tail[0] * tail, kind.tail[1] * tail, kind.soft ?? 0, width ** -.5,
    ...kind.life,
    ...kind.least, reach(kind, edge, tail), edge,
  ]
}
/** How many spacings below a point a push can start and still reach it. */
function reach({ large, tail }: Look, edge: number, trail: number) {
  return Math.min(8, Math.max(4, Math.round(2 * (tail[0] * trail + 1.2 * large[3] * edge))))
}

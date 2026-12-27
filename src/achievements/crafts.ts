import type { WorksReadout } from '../sim/headworks'
import { blendFractions, blendNames } from '../sim/liquid-mix'
import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { anySolo, busAudible, mixerBuses, mixKey } from '../sim/mixer'
import { orreryAt } from '../sim/orrery'
import { sceneChanges } from '../sim/scene-changes'
import { frequency } from '../sim/modulation'
import { firstSceneLane, isPictureLane, isTrigger, pictureTarget, sceneSensors, sensorIndex } from '../sim/scene-detectors'
import type { Source } from '../sim/input-source'
import { lipBlocked } from '../sim/lip-rapids'
import { lipName, readLipPlan } from '../sim/lip-plan'
import { lichenGrows, mossGrows } from '../sim/moss'
import type { Parameter, Settings } from '../sim/settings'
import { bandEnabled, bands, zones } from '../sim/zones'

/** What the running scene shows beyond its settings. */
export interface Readings {
  readonly time: number
  readonly apps?: number
  /** The sidechain is connected. */
  readonly input: boolean
  /** Only the connected detector, never an audition or a pending request. */
  readonly source?: Source | undefined
  readonly level?: number
  readonly sound: boolean
  readonly works: Readonly<Pick<WorksReadout, 'active' | 'head' | 'supply' | 'release' | 'bypass' | 'level'>>
}
type Measure = (now: Settings, start: Settings, live: Readings) => number

/** How much more of something there is than in the scene as it was given. */
const added = (count: (s: Settings, live: Readings) => number): Measure =>
  (now, start, live) => count(now, live) - count(start, live)

const sidechain = 16
const everySource = 31
const masks = (s: Settings) => Object.values(s.routes).map((mask) => mask ?? 0)
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

function coloredLamps(s: Settings) {
  const hues = ([['keyPower', 'keyColor', 'keyHue'], ['fillPower', 'fillColor', 'fillHue'], ['rimPower', 'rimColor', 'rimHue']] as const)
    .filter(([power, color]) => s[power] > 0 && s[color] >= 0.5).map(([, , hue]) => s[hue])
  return hues.filter((hue, i) => hues.every((other, j) => j >= i || apart(hue, other) >= 60)).length
}
function sky(s: Settings, time: number) {
  const { star, moon, planet, solarGap, planetGap, behindSun } = orreryAt(s, time)
  const between = moon.axis[0] * planet.axis[0] + moon.axis[1] * planet.axis[1] + moon.axis[2] * planet.axis[2]
  const gap = (Math.acos(Math.max(-1, Math.min(1, between))) * 180) / Math.PI
  return { star, moon: { radius: moon.radius, gap }, planet, solarGap, planetGap, planetBehind: behindSun }
}
const mixDials = ['Dry', 'Pan', 'TapeA', 'TapeB'] as const

/** Each mirrored pan position counts once. The pair must be in the direct
 * mix, and both pans must have moved since this scene loaded. */
function stereoPairs(now: Settings, start: Settings, { sound }: Readings) {
  if (!sound || !now.audioLevel) return 0
  const solo = anySolo(now)
  const channels = mixerBuses.flatMap(({ id, sources }) => {
    const pan = mixKey(id, 'Pan'), dry = now[mixKey(id, 'Dry')]
    if (now[pan] === start[pan] || dry <= -60 || !busAudible(now, id, solo) || !sources.some(key => now[key] > 0)) return []
    return [{ pan: now[pan], dry }]
  })
  return [25, 50, 75].filter(width => channels.some(left =>
    left.pan === -width && channels.some(right => right.pan === width && right.dry === left.dry))).length
}

const lfos = [['A', 1], ['B', 2], ['C', 4], ['D', 8]] as const
type Lfo = (typeof lfos)[number]
const amountOf = (s: Settings, key: Parameter, bit: number) => (s.routes[key] ?? 0) & bit ? s.routeAmounts[key]?.[bit] ?? 1 : 0
const routed = (s: Settings) => Object.keys(s.routes) as Parameter[]
/** Oscillators that move something. */
const busy = (s: Settings) => lfos.filter(([id, bit]) => s[`depth${id}`] > 0 && routed(s).some((key) => amountOf(s, key, bit)))
/** The one oscillator that moves this setting, if only one source does. */
const soleLfo = (s: Settings, key: Parameter): Lfo | undefined =>
  lfos.find(([id, bit]) => s.routes[key] === bit && s[`depth${id}`] > 0 && amountOf(s, key, bit))
const near = (a: number, b: number, part: number) => Math.abs(a - b) <= part * Math.abs(b)

const lamps = ['key', 'fill', 'rim'] as const
const figures = [1, 2, 3, 4, 5].flatMap((p) => [1, 2, 3, 4, 5].filter((q) => p !== q).map((q) => p / q))
function lissajous(s: Settings) {
  return lamps.filter((lamp) => {
    const x = soleLfo(s, `${lamp}X`), y = soleLfo(s, `${lamp}Y`)
    if (!s[`${lamp}Power`] || !x || !y || x === y) return false
    const plain = [x, y].every(([id]) => s[`shape${id}`] === 'Sine' && !s[`envelope${id}`])
    const ratio = frequency(s, x[0]) / frequency(s, y[0])
    return plain && figures.some((figure) => near(ratio, figure, 0.005))
  }).length
}
function threePhase(s: Settings) {
  const [a, b, c] = lamps.map((lamp) => s[`${lamp}Power`] > 0 ? soleLfo(s, `${lamp}Power`)?.[0] : undefined)
  if (!a || !b || !c) return 0
  const pairs = [[a, b], [b, c], [c, a]] as const
  return Number(pairs.every(([p, q]) => s[`shape${p}`] === s[`shape${q}`] && near(frequency(s, p), frequency(s, q), 0.001) &&
    Math.abs(apart(s[`phase${p}`], s[`phase${q}`]) - 120) <= 5))
}
/** The most synced oscillators whose cycles never fit inside one another. */
function crossRhythm(s: Settings) {
  const beats = busy(s).filter(([id]) => s[`sync${id}`]).map(([id]) => s[`division${id}`])
  const fits = (a: number, b: number) => Math.max(a, b) % Math.min(a, b) === 0
  let most = 0
  for (let pick = 1; pick < 1 << beats.length; pick++) {
    const chosen = beats.filter((_, i) => pick & (1 << i))
    if (chosen.every((a, i) => chosen.every((b, j) => i === j || !fits(a, b)))) most = Math.max(most, chosen.length)
  }
  return most
}
/** How many times over one oscillator bends the rate of the next. */
function clockChain(s: Settings) {
  const from = (at: Lfo, seen: readonly Lfo[]): number => Math.max(0, ...lfos
    .filter((next) => !seen.includes(next) && !s[`sync${next[0]}`] && s[`depth${at[0]}`] > 0 && amountOf(s, `rate${next[0]}`, at[1]))
    .map((next) => 1 + from(next, [...seen, next])))
  return Math.max(...lfos.map((one) => from(one, [one])))
}
const sourceDials = new Set<string>(mixerBuses.flatMap(({ sources }) => sources))

/** The sidechain socket is shared with scene sensors and score lanes.
 * A saved wire with no amount or a disabled detector cannot drive a test. */
function signals(s: Settings, live: Readings) {
  const inputs = new Set<number>(), triggers = new Set<number>()
  const targets = new Set<Parameter>()
  const lampBands = new Set<number>()
  let feedsFalls = false
  const levelTargets = new Map<number, number>()
  let positive = false, negative = false, curved = false, layered = false
  let bassUp = false, trebleDown = false, pictureTrigger = false
  const connected = live.input && (live.source !== 'Mix' || live.sound) && (live.level ?? 0) > .001 && s.chainDepth !== 0
  for (const key in s.routes) {
    const target = key as Parameter, amount = amountOf(s, target, sidechain)
    if (!amount) continue
    const lane = s.chainLanes[target] ?? 0, range = s.routeRanges[target]?.[sidechain]
    if (range && range.min === range.max) continue
    if (lane < firstSceneLane) {
      if (!connected || (live.source === 'Water' && !s.senseFalls && (lane === 1 || lane === 3))) continue
      inputs.add(lane)
      // River Radio calls for a Continuous, Combined connection.
      if (live.source !== 'Water' || (s.senseFalls > 0 && lane === 0)) targets.add(target)
      if (target === 'flow' || target === 'spray' || target === 'mist') feedsFalls = true
      if (lane && lamps.some(lamp => target === `${lamp}Hue` && s[`${lamp}Power`] > 0 && s[`${lamp}Color`] > 0)) lampBands.add(lane)
      if (lane === 1 && amount > 0) bassUp = true
      if (lane === 3 && amount < 0) trebleDown = true
    } else {
      const index = sensorIndex(lane)
      if (index < 0 || !s.sceneDepth || (isPictureLane(lane) && !pictureTarget(target))) continue
      if (isTrigger(lane)) {
        triggers.add(index)
        if (isPictureLane(lane)) pictureTrigger = true
      } else {
        levelTargets.set(index, (levelTargets.get(index) ?? 0) + 1)
      }
    }
    if (lfos.some(([id, bit]) => {
      const map = s.routeRanges[target]?.[bit]
      return s[`depth${id}`] > 0 && amountOf(s, target, bit) && (!map || map.min !== map.max)
    })) layered = true
    if (amount > 0) positive = true
    else negative = true
    if (range && range.curve !== 1) curved = true
  }
  const scenes = new Set([...levelTargets.keys(), ...triggers])
  const uses = (name: (typeof sceneSensors)[number]['name']) => Number(sceneSensors.some((row, i) => row.name === name && scenes.has(i)))
  const audio = !!live.source && live.source !== 'Water' && (live.source !== 'Mix' || live.sound)
  const split = inputs.size - Number(inputs.has(0))
  return {
    targets,
    waterSplit: live.source === 'Water' ? split : 0,
    audioSplit: audio ? split : 0,
    colorOrgan: audio ? lampBands.size : 0,
    feedbackLoop: Number(feedsFalls && live.source === 'Mix' && live.sound && s.audioLevel > 0 &&
      busAudible(s, 'Falls') && (s.audioRoar > 0 || s.audioSpray > 0 || s.audioDrops > 0)),
    bandBalance: Number(audio && bassUp && trebleDown),
    layered: Number(layered),
    fanOut: Math.max(0, ...levelTargets.values()),
    pictureTrigger: Number(pictureTrigger),
    growthSensors: uses('Pattern') + uses('Branching') + uses('Pigment'),
    opposite: Number(positive && negative), rangeCurve: Number(curved),
    triggerPair: Number([...triggers].some(i => levelTargets.has(i))),
    weather: uses('Rain') + uses('Wind') + uses('Lightning'),
    river: uses('Crest') + uses('Impact') + uses('Spray'),
    pictureWires: sceneSensors.filter((row, i) => scenes.has(i) && isPictureLane(row.level)).length,
    hybrid: Number(inputs.size > 0 && scenes.size > 0),
  }
}

const routingGoals = [
  'waterSplit', 'audioSplit', 'opposite', 'rangeCurve',
  'colorOrgan', 'feedbackLoop', 'bandBalance', 'layered', 'fanOut', 'pictureTrigger', 'growthSensors',
  'triggerPair', 'weather', 'river', 'pictureWires', 'hybrid',
] as const
export const signalGoals = ['waterInput', 'mixInput', 'externalInput', ...routingGoals] as const

/** Compare both patches against the same live input, once per measurement. */
export function signalProgress(now: Settings, start: Settings, live: Readings) {
  const { targets, ...score } = signals(now, live), before = signals(start, live)
  for (const name of routingGoals) score[name] -= before[name]
  // A preset or a previous round can already have a live input. Identify
  // a new destination even if it replaced another one on the same band.
  const added = [...targets].some(key => !before.targets.has(key))
  return {
    ...score,
    waterInput: Number(added && live.source === 'Water'),
    mixInput: Number(added && live.source === 'Mix'),
    externalInput: Number(added && (live.source === 'File' || live.source === 'Mic' || live.source === 'Tab')),
  }
}

export function inputTargets(s: Settings, source: Source) {
  if (!s.chainDepth) return []
  return routed(s).filter(key => {
    const lane = s.chainLanes[key] ?? 0, range = s.routeRanges[key]?.[sidechain]
    if (source === 'Water' && !s.senseFalls && (lane === 1 || lane === 3)) return false
    return lane < firstSceneLane && amountOf(s, key, sidechain) && (!range || range.min !== range.max)
  })
}

// Compare only the actual sidechain assignments. LFO edits on the same
// dial do not change what was unplugged.
export function inputWires(s: Settings, source: Source) {
  return inputTargets(s, source).sort().map(key => JSON.stringify([
    key, s.chainLanes[key] ?? 0, amountOf(s, key, sidechain), s.routeRanges[key]?.[sidechain],
  ])).join('|')
}

export function impactTargets(s: Settings) {
  if (!s.sceneDepth) return 0
  const impact = sceneSensors[1]
  return routed(s).filter(key => {
    const map = s.routeRanges[key]?.[sidechain]
    return s.chainLanes[key] === impact.trigger && amountOf(s, key, sidechain) && (!map || map.min !== map.max)
  }).length
}

/** A macro is one edit, no matter how many dials follow it. */
export function movedTargets(now: Settings, start: Settings) {
  if (!macroKeys.some(key => now[key] !== start[key])) return []
  return macros(now).flatMap(({ targets }, i) => {
    const key = macroKeys[i]
    return key && now[key] !== start[key] ? targets.map(target => target.key) : []
  })
}

// Only hand-edited, continuous measurement lanes count. A trigger on
// the same sensor or a route supplied by a preset earns nothing.
function microphones(now: Settings, start: Settings, live: Readings) {
  const lanes = new Map<number, number>()
  if (!live.sound || !now.audioLevel || !now.sceneDepth) return lanes
  for (const key of routed(now)) {
    const id = now.chainLanes[key] ?? 0
    const amount = amountOf(now, key, sidechain)
    if (!key.startsWith('audio') || !amount || sensorIndex(id) < 0 || isTrigger(id)) continue
    const range = now.routeRanges[key]?.[sidechain]
    if ((range && range.min === range.max) || (isPictureLane(id) && !pictureTarget(key))) continue
    if (start.chainLanes[key] === id && amountOf(start, key, sidechain) === amount) continue
    lanes.set(id, (lanes.get(id) ?? 0) | (amount > 0 ? 1 : 2))
  }
  return lanes
}

/** Things to build in one scene. Each is measured against the scene as it was
 * loaded, plus any preset applied since, so only a person's own work counts. */
export const crafts = {
  multiApps: (_s, _start, live) => live.apps ?? 0,
  cathedral: added(s => Number(s.space === 'Gorge' && s.redwoods >= 18 && s.redwoodHeight >= 100)),
  goldenGorge: (s, start) => Number(s.space === 'Gorge' && s.bankLightmap > 0 && s.ambient > 0 && s.sunlight > 0 &&
    !s.orreryEnabled && s.elevation <= 15 && apart(s.sun, start.sun) >= 45),
  wildGarden: added(s => Number(s.space === 'Gorge' && s.mossKind === 'Wild mix' && s.lichenKind === 'Wild mix' &&
    s.mossCover >= 1.5 && s.lichen >= .5 && s.mossSpread > 0)),
  rapids(now, start) {
    if (!now.lipRocks || lipBlocked(now) || now.lipPlan === start.lipPlan || lipName(now.lipPlan) !== 'Custom') return 0
    const rocks = readLipPlan(now.lipPlan), original = readLipPlan(start.lipPlan)
    return rocks.filter(({ across, back, height }, i) => height && (across !== original[i]?.across || back !== original[i]?.back)).length
  },
  bankLight: (s, start) => Number(s.space === 'Gorge' && s.ambient > 0 && s.bankLightmap === 100 && start.bankLightmap < 100),
  tallGrove: (s, start) => Number(s.space === 'Gorge' && s.redwoods > 0 && s.redwoodHeight >= 100 &&
    s.redwoodHeight !== start.redwoodHeight && s.redwoods !== start.redwoods),
  mossGarden: (s, start) => Number(mossGrows(s) && lichenGrows(s) && s.mossPlacement !== start.mossPlacement &&
    s.mossPlacement !== 'Natural' && s.mossKind !== start.mossKind && s.lichenKind !== start.lichenKind),
  fieldMics: (now, start, live) => microphones(now, start, live).size,
  counterCurrent: (now, start, live) => Number([...microphones(now, start, live).values()].includes(3)),
  openCarrier: (s, start, { sound }) => Number(sound && s.audioLevel > 0 && s.audioApollo > 0 && busAudible(s, 'Apollo') && !s.audioApolloGenesis &&
    s.audioApolloScan && s.audioApolloGap >= 10 && s.audioApolloGap !== start.audioApolloGap &&
    (s.audioApolloCall !== start.audioApolloCall || s.audioApolloReel !== start.audioApolloReel)),
  twoAisles(s, start, { sound }) {
    const a = s.audioScriptureLeft, b = s.audioScriptureRight
    return Number(sound && s.audioLevel > 0 && s.audioScripture > 0 && busAudible(s, 'Scripture') &&
      !s.audioScriptureTiming && s.audioScriptureWet > 0 &&
      a !== start.audioScriptureLeft && b !== start.audioScriptureRight && Math.max(a, b) === 2 * Math.min(a, b))
  },
  changes(now, start) {
    const moved = new Set<string>(movedTargets(now, start))
    return sceneChanges(start, now).filter((key) => !moved.has(key)).length
  },
  liquids: added((s) => blendNames(s).length),
  // Judge the final volume shares to the same decimal place as Liquid Love.
  tenParts: added((s) => Number(blendNames(s).length === 4 &&
    blendFractions(s).every((share, i) => (share * 100).toFixed(1) === `${(i + 1) * 10}.0`))),
  lamps: added(coloredLamps),
  annular: added((s, { time }) => {
    if (!s.orreryEnabled || !s.sunlight) return 0
    const { star, moon, planet, solarGap, planetGap, behindSun, hidden } = orreryAt(s, time)
    const clear = behindSun || !planet.radius || planetGap >= star.radius + planet.radius
    return Number(clear && star.altitude > star.radius && solarGap + moon.radius < star.radius &&
      hidden >= 0.9 && hidden <= 0.95)
  }),
  transits: added((s, { time }) => {
    if (!s.orreryEnabled) return 0
    const { star, moon, planet, solarGap, planetGap, planetBehind } = sky(s, time)
    const inside = (radius: number, gap: number) => radius >= 0.05 && gap + radius <= star.radius
    return Number(star.altitude > star.radius && !planetBehind &&
      inside(moon.radius, solarGap) && inside(planet.radius, planetGap) && moon.gap >= moon.radius + planet.radius)
  }),
  bands: added((s) => bands.filter((n) => bandEnabled(s, n) && s[`eq${n}Amount`] &&
    (s[`eq${n}Shift`] || s[`eq${n}Brightness`] || s[`eq${n}Saturation`] || s[`eq${n}Vibrance`])).length),
  materials: added((s) => zones.filter((id) => s[`zone${id}Shift`] || s[`zone${id}Brightness`] || s[`zone${id}Saturation`]).length),
  sources: added((s, { sound }) => !sound ? 0 : mixerBuses.filter(({ id, sources }) => busAudible(s, id) && sources.some((key) => s[key] > 0)).length),
  strips: (now, start) => mixerBuses.filter(({ id }) => mixDials.some((dial) => now[mixKey(id, dial)] !== start[mixKey(id, dial)])).length,
  stereoPairs,
  listeners: added((s, { input }) => input ? masks(s).filter((mask) => mask & sidechain).length : 0),
  routes: added((s) => masks(s).filter(Boolean).length),
  /** What the least busy of the four oscillators moves. */
  oscillators: added((s) => Math.min(...[1, 2, 4, 8].map((bit) => masks(s).filter((mask) => mask & bit).length))),
  stacked: added((s) => masks(s).filter((mask) => (mask & everySource) === everySource).length),
  macros(now, start) {
    // Without a map of its own, a scene has automatic macros.
    if (!now.macroMap.length) return 0
    const before = macros(start).map(({ targets }) => new Set(targets.map(({ key }) => key)))
    return macros(now).filter(({ targets }, i) => targets.filter(({ key }) => !before[i]?.has(key)).length >= 8).length
  },
  lissajous: added(lissajous),
  threePhase: added(threePhase),
  crossRhythm: added(crossRhythm),
  clockChain: added(clockChain),
  /** One oscillator that raises some settings while it lowers as many. */
  seesaw: added((s) => Math.max(0, ...busy(s).map(([, bit]) => {
    const amounts = routed(s).map((key) => amountOf(s, key, bit))
    return Math.min(amounts.filter((n) => n > 0).length, amounts.filter((n) => n < 0).length)
  }))),
  macroRider(now, start) {
    if (!now.macroMap.length) return 0
    const before = macros(start).map(({ targets }) => new Set(targets.map(({ key }) => key)))
    return macros(now).filter(({ targets }, i) => {
      const knob = macroKeys[i]
      return knob && busy(now).some(([, bit]) => amountOf(now, knob, bit)) &&
        targets.filter(({ key }) => !before[i]?.has(key)).length >= 8
    }).length
  },
  /** Kinds of thing in the scene that move a setting. */
  senses: added((s) => new Set(routed(s).filter((key) => amountOf(s, key, sidechain))
    .map((key) => sensorIndex(s.chainLanes[key] ?? 0)).filter((index) => index >= 0)).size),
  curves: added((s) => routed(s).flatMap((key) => [1, 2, 4, 8, 16].filter((bit) =>
    amountOf(s, key, bit) && (s.routeRanges[key]?.[bit]?.curve ?? 1) !== 1)).length),
  ducking: added((s, { input, sound }) => !input || !sound ? 0
    : routed(s).filter((key) => sourceDials.has(key) && s[key] !== 0 && amountOf(s, key, sidechain) < 0).length),
} satisfies Record<string, Measure>
export type Craft = keyof typeof crafts
export const craftNames = Object.keys(crafts) as Craft[]

/** A strong river held level by its gate, where the loaded scene had none. */
export function gateHolds(now: Settings, start: Settings, { works }: Readings) {
  const strong = (s: Settings) => s.worksEnabled && s.flow >= 16
  return strong(now) && !strong(start) && works.active && Math.abs(works.head - 1) <= 0.1 &&
    Math.abs(works.release - works.supply) <= 0.03 * works.supply
}

/** Both paths have to carry half the actual supply. Two equal trickles
 * while the reservoir is filling do not qualify. */
export function splitHolds(now: Settings, start: Settings, { works }: Readings) {
  if (!now.worksEnabled || !now.worksDivider || now.hardFloor || !works.active || works.supply < 18) return false
  const adjusted = !start.worksEnabled || !start.worksDivider || start.worksGate !== now.worksGate ||
    start.worksWidth !== now.worksWidth || start.worksCd !== now.worksCd || start.worksCrest !== now.worksCrest ||
    start.worksSpill !== now.worksSpill || start.worksOutlet !== now.worksOutlet || start.worksSill !== now.worksSill ||
    start.flow !== now.flow
  const half = works.supply / 2
  return adjusted && near(works.release, half, 0.01) && near(works.bypass, half, 0.01) &&
    works.level >= 0.48 && works.level <= 0.52
}

const entries = (value: object | undefined) => new Map(Object.entries(value ?? {}).map(([key, one]) => [key, JSON.stringify(one)]))
function differences(before: object | undefined, after: object | undefined) {
  const a = entries(before), b = entries(after)
  return [...new Set([...a.keys(), ...b.keys()])].filter((key) => a.get(key) !== b.get(key)).length
}
const byTarget = (targets: readonly { key: string }[] = []) => Object.fromEntries(targets.map((one) => [one.key, one]))
/** How many separate choices one edit makes. A recipe makes many at once. */
export function choices(base: Settings, patch: Partial<Settings>) {
  let count = 0
  for (const key of Object.keys(patch) as (keyof Settings)[]) {
    if (key === 'macroMap') {
      const before = macros(base)
      for (const [i, { targets }] of macros({ ...base, macroMap: patch.macroMap ?? [] }).entries())
        count += differences(byTarget(before[i]?.targets), byTarget(targets))
    } else if (typeof patch[key] === 'object') count += differences(base[key] as object, patch[key] as object)
    else count++
  }
  return count
}

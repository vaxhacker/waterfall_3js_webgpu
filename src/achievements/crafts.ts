import { blendNames } from '../sim/liquid-mix'
import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { busAudible, mixerBuses, mixKey } from '../sim/mixer'
import { orreryAt } from '../sim/orrery'
import { sceneChanges } from '../sim/scene-changes'
import type { Settings } from '../sim/settings'
import { bandEnabled, bands, zones } from '../sim/zones'

/** What the running scene shows beyond its settings. */
export interface Readings {
  readonly time: number
  /** The sidechain is connected. */
  readonly input: boolean
  readonly sound: boolean
  readonly works: { readonly active: boolean; readonly head: number; readonly supply: number; readonly release: number }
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

/** Things to build in one scene. Each is measured against the scene as it was
 * loaded, plus any preset applied since, so only a person's own work counts. */
export const crafts = {
  changes(now, start) {
    // One turn of a macro moves all of its targets.
    const moved = new Set<string>(macros(now).flatMap(({ targets }, i) =>
      now[macroKeys[i]!] === start[macroKeys[i]!] ? [] : targets.map(({ key }) => key)))
    return sceneChanges(start, now).filter((key) => !moved.has(key)).length
  },
  liquids: added((s) => blendNames(s).length),
  lamps: added(coloredLamps),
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
} satisfies Record<string, Measure>
export type Craft = keyof typeof crafts
export const craftNames = Object.keys(crafts) as Craft[]

/** A strong river held level by its gate, where the loaded scene had none. */
export function gateHolds(now: Settings, start: Settings, { works }: Readings) {
  const strong = (s: Settings) => s.worksEnabled && s.flow >= 16
  return strong(now) && !strong(start) && works.active && Math.abs(works.head - 1) <= 0.1 &&
    Math.abs(works.release - works.supply) <= 0.03 * works.supply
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

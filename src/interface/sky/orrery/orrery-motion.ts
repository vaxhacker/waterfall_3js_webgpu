import { macroKeys } from '../../../simulation/modulation/macros/macro-dials'
import { macros } from '../../../simulation/modulation/macros/macros'
import { channels } from '../../../simulation/modulation/modulation'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import { type Body, heights } from '../../../simulation/sky/orrery/sky-edit'
import { skyAt } from '../../../simulation/sky/orrery/sky-state'
import { settingLabel } from '../../settings/catalog'
import { clockwork, mechanics } from './orrery-banks'
import { bearings, orreryKeys } from './sky-bodies'

export type Place = 'azimuth' | 'altitude'
/** What moves a body while nobody touches it, apart from the orbits. */
export interface Motion {
  /** All of it in a few words, first a drift. A setting that moves more than
   * this reading is named too. */
  by: string
  /** What let go, once it is stopped. Empty for a drift alone. */
  freed: string
  /** A drift moves the place itself on. Anything mapped swings the body around it. */
  carried: boolean
  /** The bits of the mapped sources. */
  sources: number
  /** The settings that leave the body where it is set. */
  release: Partial<Settings>
}

/** One clock turns every orbit, so an orbit is held and never let go. */
export function orbitOf(s: Settings, id: Body): 'running' | 'held' | undefined {
  const follows = id === 'B' ? s.sunBTrack : id === 'C' ? s.sunCTrack : id === 'lunar' ? s.orreryLunarTrack : 1
  return !s.orreryEnabled || !follows ? undefined : s.orreryRate ? 'running' : 'held'
}

/** What the console calls a setting that moves this body. */
function called(s: Settings, id: Body, key: Parameter) {
  if (key === bearings[id]) return 'Azimuth'
  if (key === heights[id]) return 'Altitude'
  const entries = [...mechanics(id, s, () => 0), ...clockwork].flatMap(bank => bank.entries ?? [])
  return entries.find(entry => entry.key === key)?.label ?? settingLabel(key)
}

/** Find everything that moves one reading of a body and can be let go. */
export function motionOf(s: Settings, id: Body, of: Place, seconds: number): Motion | undefined {
  const read = (sky: Settings) => skyAt(sky, seconds).bodies[id][of], now = read(s)
  // Each kind of motion rests on settings of its own. A nudge finds out
  // whether one of them reaches this reading.
  const reaches = (key: Parameter) => {
    if (!orreryKeys.includes(key)) return false
    const [, min, max] = controls[key]
    return Math.abs(read({ ...s, [key]: s[key] + (max - min) * (s[key] > 0 ? -.01 : .01) }) - now) > 1e-4
  }
  const by: string[] = [], release: Partial<Settings> = {}
  const speed = s.orreryEnabled || of === 'altitude' ? undefined
    : id === 'planet' && s.planet ? 'orbitSpeed' as const : id === 'moon' && s.moon ? 'moonSpeed' as const : undefined
  const carried = !!speed && !!s[speed]
  if (carried) Object.assign(release, { [speed]: 0, [bearings[id]]: Number(now.toFixed(3)) })

  const routes = Object.entries(s.routes) as [Parameter, number][], mapped = routes.filter(([key, mask]) => mask && reaches(key))
  const direct = mapped.reduce((bits, [, mask]) => bits | mask, 0), letters = channels.filter((_, i) => direct & 1 << i)
  if (letters.length) by.push(`LFO ${letters.join('+')}`)
  if (direct & 16) by.push('Sidechain')
  if (direct) release.routes = Object.fromEntries(routes.filter(route => !mapped.includes(route)))

  // A macro stands still until a mapping of its own turns it.
  const bank = macros(s), masks = macroKeys.map(key => s.routes[key] ?? 0)
  const turned = bank.filter(({ targets }, i) => masks[i] && targets.some(({ key }) => reaches(key)))
  if (turned.length) {
    by.push(...turned.map(({ label }) => label))
    release.macroMap = bank.map(macro => turned.includes(macro) ? { ...macro, targets: macro.targets.filter(({ key }) => !reaches(key)) } : macro)
  }
  if (!by.length && !carried) return

  const keys = new Set([...mapped.map(([key]) => key), ...turned.flatMap(({ targets }) => targets.map(({ key }) => key).filter(reaches))])
  const movers = by.join(' + '), names = [...keys].map(key => called(s, id, key)).join(' + ')
  const own = of === 'azimuth' ? bearings[id] : heights[id], elsewhere = [...keys].some(key => key !== own)
  return {
    by: (carried ? movers ? `Drift + ${movers}` : 'Drifting' : movers) + (elsewhere ? ` on ${names}` : ''),
    freed: movers && `${movers} let go of ${names}.`,
    carried, release, sources: turned.reduce((bits, macro) => bits | (masks[bank.indexOf(macro)] ?? 0), direct),
  }
}

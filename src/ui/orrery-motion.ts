import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { channels } from '../sim/modulation'
import { controls, type Parameter, type Settings } from '../sim/settings'
import type { Body } from '../sim/sky-edit'
import { skyAt } from '../sim/sky-state'
import { bearings, orreryKeys } from './sky-bodies'

export type Place = 'azimuth' | 'altitude'
/** What moves a body while nobody touches it. */
export interface Motion {
  /** All of it in a few words, first what carries the body on. */
  by: string
  /** The place itself moves on. Anything mapped swings the body around it. */
  carried: boolean
  /** One clock turns every orbit, so an orbit is held and never let go. */
  orbit?: 'running' | 'held' | undefined
  /** The bits of the mapped sources. */
  sources: number
  /** The settings that leave the body where it is set. */
  release: Partial<Settings>
}

/** Find everything that moves one reading of a body. */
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
  const follows = id === 'B' ? s.sunBTrack : id === 'C' ? s.sunCTrack : id === 'lunar' ? s.orreryLunarTrack : 1
  const orbit = !s.orreryEnabled || !follows ? undefined : s.orreryRate ? 'running' : 'held'
  const speed = s.orreryEnabled || of === 'altitude' ? undefined
    : id === 'planet' && s.planet ? 'orbitSpeed' as const : id === 'moon' && s.moon ? 'moonSpeed' as const : undefined
  const drifts = !!speed && !!s[speed], carried = drifts || orbit === 'running'
  if (drifts) Object.assign(release, { [speed]: 0, [bearings[id]]: Number(now.toFixed(3)) })

  const routes = Object.entries(s.routes) as [Parameter, number][], mapped = routes.filter(([key, mask]) => mask && reaches(key))
  const sources = mapped.reduce((bits, [, mask]) => bits | mask, 0), letters = channels.filter((_, i) => sources & 1 << i)
  if (letters.length) by.push(`LFO ${letters.join('+')}`)
  if (sources & 16) by.push('Sidechain')
  if (sources) release.routes = Object.fromEntries(routes.filter(route => !mapped.includes(route)))

  // A macro stands still until a mapping of its own turns it.
  const bank = macros(s), turned = bank.filter(({ targets }, i) => {
    const master = macroKeys[i]
    return master && s.routes[master] && targets.some(({ key }) => reaches(key))
  })
  if (turned.length) {
    by.push(...turned.map(({ label }) => label))
    release.macroMap = bank.map(macro => turned.includes(macro) ? { ...macro, targets: macro.targets.filter(({ key }) => !reaches(key)) } : macro)
  }
  if (carried) by.unshift(by.length ? drifts ? 'Drift' : 'Orbit' : drifts ? 'Drifting' : 'In orbit')
  if (!by.length && !orbit) return
  return { by: by.join(' + ') || 'Sky held', carried, orbit: by.length && orbit === 'held' ? undefined : orbit, sources, release }
}

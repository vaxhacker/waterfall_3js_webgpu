import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { macroKeys, type SceneMacro } from '@waterfallsim/studio/scene/macro-dials'
import { routedMacros } from '@waterfallsim/studio/scene/macros'
import { lfoBit, lfoMask, lfosIn, sidechainBit } from '@waterfallsim/studio/scene/lfo-sources'
import { pictureBlocked, readsPicture } from '@waterfallsim/studio/scene/octopus'
import { pictureTarget } from '@waterfallsim/studio/scene/scene-detectors'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { type Body, heights } from '@waterfallsim/studio/scene/sky-edit'
import { skyAt } from '@waterfallsim/studio/scene/sky-state'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { clockwork, mechanics } from '@waterfallsim/studio/ui/orrery-banks'
import { bearings, orreryKeys } from '@waterfallsim/studio/ui/sky-bodies'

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

function sourcesOf(s: Settings, key: Parameter) {
  const mask = s.routes[key] ?? 0
  return readsPicture(s, key) && !pictureTarget(key) ? mask & lfoMask : mask
}

/** Find everything that moves one reading of a body and can be let go. */
export function motionOf(s: Settings, id: Body, of: Place, seconds: number): Motion | undefined {
  const read = (sky: Settings) => skyAt(sky, seconds).bodies[id][of], now = read(s)
  // Each kind of motion rests on settings of its own. A nudge finds out
  // whether one of them reaches this reading.
  const reaches = (key: Parameter) => {
    if (!orreryKeys.includes(key)) return false
    const [, min, max] = controls[key]
    const probe = draftFrame(s)
    probe[key] = s[key] + (max - min) * (s[key] > 0 ? -.01 : .01)
    return Math.abs(read(probe) - now) > 1e-4
  }
  const by: string[] = [], release: Partial<Settings> = {}
  const speed = s.orreryEnabled || of === 'altitude' ? undefined
    : id === 'planet' && s.planet ? 'orbitSpeed' as const : id === 'moon' && s.moon ? 'moonSpeed' as const : undefined
  const carried = !!speed && !!s[speed]
  if (carried) Object.assign(release, { [speed]: 0, [bearings[id]]: Number(now.toFixed(3)) })

  const routes = Object.entries(s.routes) as [Parameter, number][], mapped = routes.filter(([key, mask]) => mask && reaches(key))
  const direct = mapped.reduce((bits, [, mask]) => bits | mask, 0), letters = lfosIn(direct)
  if (letters.length) by.push(`LFO ${letters.join('+')}`)
  if (direct & sidechainBit) by.push('Sidechain')
  if (direct) release.routes = Object.fromEntries(routes.filter(route => !mapped.includes(route)))

  const keys = new Set(mapped.map(([key]) => key))
  const { source, targets, mix } = s.octopus
  // A macro can move this reading directly, through Octopus, or both.
  const bank = routedMacros(s)
  let sources = direct, viaMacro = 0, remaining: SceneMacro[] | undefined
  for (const [i, macro] of bank.entries()) {
    const mask = sourcesOf(s, macroKeys[i]!)
    if (!mask) continue
    const kept = macro.targets.filter(({ key }) => {
      if (!mix && key === source) viaMacro |= mask
      if (!keys.has(key) && !reaches(key)) return true
      keys.add(key)
      return false
    })
    if (kept.length === macro.targets.length) continue
    sources |= mask
    by.push(macro.label)
    remaining ??= bank.slice()
    remaining[i] = { ...macro, targets: kept }
  }
  if (remaining) release.macroMap = remaining

  // The lamp follows the input. Stop detaches only the arms reaching
  // this reading, leaving that input available to every other arm.
  const input = mix ? mix.bypass ? 0 : mix.sources.reduce((mask, { lane }) =>
    mask | (typeof lane === 'number' || lane === 'Manual' ? sidechainBit : lfoBit(lane)), 0) : sourcesOf(s, source)
  if (targets.length && (input || viaMacro)) {
    const kept = targets.filter(({ key }) => {
      const mask = viaMacro | (pictureBlocked(s, key) ? input & lfoMask : input)
      if (!mask || (!keys.has(key) && !reaches(key))) return true
      sources |= mask
      keys.add(key)
      return false
    })
    if (kept.length !== targets.length) {
      by.push('Octopus')
      release.octopus = { ...s.octopus, targets: kept }
    }
  }
  if (!by.length && !carried) return

  const movers = by.join(' + '), names = [...keys].map(key => called(s, id, key)).join(' + ')
  const own = of === 'azimuth' ? bearings[id] : heights[id], elsewhere = [...keys].some(key => key !== own)
  return {
    by: (carried ? movers ? `Drift + ${movers}` : 'Drifting' : movers) + (elsewhere ? ` on ${names}` : ''),
    freed: movers && `${movers} let go of ${names}.`,
    carried, release, sources,
  }
}
